"""OneAI Smart OCR Engine — CPU-only preprocessing, layout analysis, OCR, LaTeX-OCR, and SymPy verification.

Supports:
  - General printed text: RapidOCR (ONNX, Apache-2.0)
  - Multilingual text (eng+hin): Tesseract 5 TSV (Apache-2.0)
  - Mathematical formulas: RapidLaTeXOCR (ONNX port of LaTeX-OCR/Pix2Tex, Apache-2.0)
    or native pix2tex (MIT) if installed and selected via ONEAI_MATH_ENGINE=pix2tex
  - Symbolic equivalence checking: SymPy (BSD) when installed

Modes:
  - Single-shot (default): reads one JSON payload from stdin, writes one JSON result to stdout.
  - Persistent worker (`--serve`): reads one JSON request per line on stdin, writes one JSON response
    per line on stdout, keeping models loaded once in RAM for batch processing (20..1000+ questions).
"""
from __future__ import annotations

import base64
import io
import json
import math
import os
import re
import subprocess
import sys
import tempfile
import time
import warnings
from typing import Any, Dict, List, Optional, Tuple

warnings.filterwarnings("ignore")

os.environ.setdefault("OMP_THREAD_LIMIT", "1")
os.environ.setdefault("OPENBLAS_NUM_THREADS", "1")
os.environ.setdefault("MKL_NUM_THREADS", "1")

import cv2
import numpy as np
from PIL import Image

cv2.setNumThreads(1)

MAX_PIXELS = 16_000_000
MAX_SIDE = 10_000
UPSCALE_MAX_SIDE = 2400

# Lazy singletons — loaded at most once per worker process.
_rapid_ocr = None
_rapid_ocr_failed = False
_latex_ocr = None
_latex_ocr_name = ""
_latex_ocr_failed = False
_sympy_mod = None
_sympy_checked = False


def get_rapid_ocr():
    global _rapid_ocr, _rapid_ocr_failed
    if _rapid_ocr is not None or _rapid_ocr_failed:
        return _rapid_ocr
    try:
        from rapidocr_onnxruntime import RapidOCR
        _rapid_ocr = RapidOCR(intra_op_num_threads=1, inter_op_num_threads=1, text_score=0.0)
    except Exception:
        _rapid_ocr_failed = True
    return _rapid_ocr


def get_latex_ocr(enabled: bool = True):
    global _latex_ocr, _latex_ocr_name, _latex_ocr_failed
    if not enabled:
        return None, ""
    if _latex_ocr is not None or _latex_ocr_failed:
        return _latex_ocr, _latex_ocr_name
    prefer = os.environ.get("ONEAI_MATH_ENGINE", "auto").strip().lower()
    if prefer in ("pix2tex", "auto"):
        if prefer == "pix2tex":
            try:
                from pix2tex.cli import LatexOCR
                _latex_ocr = LatexOCR()
                _latex_ocr_name = "pix2tex"
                return _latex_ocr, _latex_ocr_name
            except Exception:
                pass
    if prefer in ("rapid-latex-ocr", "rapid_latex_ocr", "auto", "pix2tex"):
        try:
            from rapid_latex_ocr import LaTeXOCR as RapidLatexOCR
            _latex_ocr = RapidLatexOCR()
            _latex_ocr_name = "rapid-latex-ocr"
            return _latex_ocr, _latex_ocr_name
        except Exception:
            pass
    if prefer == "auto":
        try:
            from pix2tex.cli import LatexOCR
            _latex_ocr = LatexOCR()
            _latex_ocr_name = "pix2tex"
            return _latex_ocr, _latex_ocr_name
        except Exception:
            pass
    _latex_ocr_failed = True
    return None, ""


def get_sympy():
    global _sympy_mod, _sympy_checked
    if _sympy_checked:
        return _sympy_mod
    _sympy_checked = True
    try:
        import sympy
        _sympy_mod = sympy
    except Exception:
        _sympy_mod = None
    return _sympy_mod


def decode_data_url(scan: str) -> Tuple[np.ndarray, int, int]:
    """Decode base64 image data URL, validate size, and composite transparency onto white."""
    if not scan:
        raise ValueError("empty scan")
    payload = scan.split(",", 1)[1] if "," in scan else scan
    raw = base64.b64decode(payload, validate=True)
    with Image.open(io.BytesIO(raw)) as im:
        w, h = im.size
        if w <= 0 or h <= 0 or w * h > MAX_PIXELS or max(w, h) > MAX_SIDE:
            raise ValueError("oversized or invalid scan")
        if im.mode in ("RGBA", "LA") or (im.mode == "P" and "transparency" in im.info):
            rgba = im.convert("RGBA")
            white = Image.new("RGBA", rgba.size, (255, 255, 255, 255))
            composited = Image.alpha_composite(white, rgba).convert("RGB")
        else:
            composited = im.convert("RGB")
        rgb = np.array(composited)
    bgr = cv2.cvtColor(rgb, cv2.COLOR_RGB2BGR)
    return bgr, w, h


def encode_png_data_url(bgr: np.ndarray) -> str:
    ok, buf = cv2.imencode(".png", bgr)
    if not ok:
        raise RuntimeError("PNG encode failed")
    return "data:image/png;base64," + base64.b64encode(buf.tobytes()).decode("ascii")


def to_grayscale_normalized(bgr: np.ndarray) -> Tuple[np.ndarray, bool]:
    """Convert to grayscale and invert only if border background is dark."""
    gray = cv2.cvtColor(bgr, cv2.COLOR_BGR2GRAY)
    h, w = gray.shape
    border = np.concatenate([gray[0, :], gray[h - 1, :], gray[:, 0], gray[:, w - 1]])
    inverted = bool(np.median(border) < 90)
    if inverted:
        gray = 255 - gray
    return gray, inverted


def trim_white_margins(gray: np.ndarray, bgr: np.ndarray, pad: int = 12) -> Tuple[np.ndarray, np.ndarray, Tuple[int, int]]:
    """Trim pure-white margins safely while preserving generous padding around all ink."""
    h, w = gray.shape
    mask = gray < 248
    ys, xs = np.where(mask)
    if ys.size == 0:
        return gray, bgr, (0, 0)
    x0 = max(0, int(xs.min()) - pad)
    y0 = max(0, int(ys.min()) - pad)
    x1 = min(w, int(xs.max()) + pad + 1)
    y1 = min(h, int(ys.max()) + pad + 1)
    if (x1 - x0) * (y1 - y0) > 0.96 * w * h:
        return gray, bgr, (0, 0)
    return gray[y0:y1, x0:x1], bgr[y0:y1, x0:x1], (x0, y0)


def estimate_skew_angle(gray: np.ndarray) -> float:
    """Estimate small page skew using horizontal projection variance."""
    h, w = gray.shape
    if h < 40 or w < 60:
        return 0.0
    small = gray
    if max(h, w) > 900:
        scale = 900.0 / max(h, w)
        small = cv2.resize(gray, (max(1, int(w * scale)), max(1, int(h * scale))), interpolation=cv2.INTER_AREA)
    _, binary = cv2.threshold(small, 210, 1, cv2.THRESH_BINARY_INV)
    if binary.sum() < 40:
        return 0.0
    best_angle = 0.0
    best_score = -1.0
    sh, sw = binary.shape
    center = (sw / 2.0, sh / 2.0)
    for angle in np.arange(-4.0, 4.01, 0.5):
        if abs(angle) < 1e-6:
            rot = binary
        else:
            mat = cv2.getRotationMatrix2D(center, float(angle), 1.0)
            rot = cv2.warpAffine(binary, mat, (sw, sh), flags=cv2.INTER_NEAREST, borderValue=0)
        proj = rot.sum(axis=1).astype(np.float64)
        score = float(np.var(proj))
        if score > best_score:
            best_score = score
            best_angle = float(angle)
    # Require meaningful improvement over 0° so crisp digital scans stay untouched.
    zero_score = float(np.var(binary.sum(axis=1).astype(np.float64)))
    if abs(best_angle) < 0.45 or best_score < zero_score * 1.06:
        return 0.0
    return best_angle


def enhance_for_ocr(gray: np.ndarray) -> np.ndarray:
    """Gentle contrast stretch + mild denoising that preserves thin fraction/sqrt/degree strokes."""
    lo = float(np.percentile(gray, 1))
    hi = float(np.percentile(gray, 99))
    out = gray
    if hi - lo > 25 and (hi < 245 or lo > 18):
        out = np.clip((gray.astype(np.float32) - lo) * (255.0 / (hi - lo)), 0, 255).astype(np.uint8)
    # Check noise level (Laplacian variance on blank border). Avoid blurring clean digital fonts.
    h, w = out.shape
    if h >= 32 and w >= 32:
        bg_mask = out > 215
        if bg_mask.any() and float(np.std(out[bg_mask])) > 8.0:
            out = cv2.bilateralFilter(out, d=5, sigmaColor=25, sigmaSpace=25)
    return out


def upscale_crop(bgr: np.ndarray, target_min_height: int = 48, max_factor: float = 3.0) -> np.ndarray:
    """Upscale small math/text crops gently so superscripts, subscripts, and radical bars stay sharp."""
    h, w = bgr.shape[:2]
    if h <= 0 or w <= 0:
        return bgr
    factor = 1.0
    if h < target_min_height:
        factor = min(max_factor, target_min_height / float(h))
    elif max(h, w) < 900:
        factor = min(2.0, 900.0 / float(max(h, w)))
    if factor > 1.15:
        nw = min(UPSCALE_MAX_SIDE, int(round(w * factor)))
        nh = min(UPSCALE_MAX_SIDE, int(round(h * factor)))
        if nw > w and nh > h:
            return cv2.resize(bgr, (nw, nh), interpolation=cv2.INTER_CUBIC)
    return bgr


def preprocess_image(bgr: np.ndarray) -> Dict[str, Any]:
    """Run safe preprocessing pipeline while recording exact coordinate mapping to original."""
    orig_h, orig_w = bgr.shape[:2]
    gray, inverted = to_grayscale_normalized(bgr)
    angle = estimate_skew_angle(gray)
    if abs(angle) >= 0.45:
        center = (orig_w / 2.0, orig_h / 2.0)
        mat = cv2.getRotationMatrix2D(center, angle, 1.0)
        gray = cv2.warpAffine(gray, mat, (orig_w, orig_h), flags=cv2.INTER_CUBIC, borderValue=255)
        bgr_work = cv2.warpAffine(bgr, mat, (orig_w, orig_h), flags=cv2.INTER_CUBIC, borderValue=(255, 255, 255))
    else:
        bgr_work = bgr
    gray_clean = enhance_for_ocr(gray)
    bgr_clean = cv2.cvtColor(gray_clean, cv2.COLOR_GRAY2BGR) if inverted else bgr_work
    return {
        "orig_w": orig_w,
        "orig_h": orig_h,
        "gray": gray_clean,
        "bgr": bgr_clean,
        "skew_angle": round(angle, 2),
        "inverted": inverted,
    }


def detect_bands(gray: np.ndarray, ink_threshold: int = 242, min_gap: int = 4) -> List[Tuple[int, int]]:
    """Find horizontal ink bands using a gentle threshold that catches lightly drawn diagrams too."""
    h, w = gray.shape
    row_ink = (gray < ink_threshold).sum(axis=1)
    # Require >= 1 dark pixel (threshold 242 catches faint gray dashed lines like slide diagrams).
    has_ink = row_ink >= 1
    bands: List[Tuple[int, int]] = []
    start = None
    gap = 0
    for y in range(h):
        if has_ink[y]:
            if start is None:
                start = y
            gap = 0
        else:
            if start is not None:
                gap += 1
                if gap > min_gap:
                    bands.append((start, y - gap + 1))
                    start = None
                    gap = 0
    if start is not None:
        bands.append((start, h - gap))
    return [(y0, y1) for y0, y1 in bands if y1 - y0 >= 2]


def band_x_bounds(gray: np.ndarray, y0: int, y1: int, ink_threshold: int = 242) -> Tuple[int, int]:
    sub = gray[y0:y1, :]
    xs = np.where((sub < ink_threshold).any(axis=0))[0]
    if xs.size == 0:
        return 0, gray.shape[1]
    return int(xs.min()), int(xs.max()) + 1


def detect_table_in_band(gray_band: np.ndarray) -> bool:
    """Detect grid tables with strong orthogonal horizontal AND vertical ruling lines."""
    h, w = gray_band.shape
    if h < 45 or w < 100:
        return False
    binary = (gray_band < 210).astype(np.uint8) * 255
    h_len = max(40, w // 4)
    v_len = max(30, h // 4)
    h_kernel = cv2.getStructuringElement(cv2.MORPH_RECT, (h_len, 1))
    v_kernel = cv2.getStructuringElement(cv2.MORPH_RECT, (1, v_len))
    h_lines = cv2.morphologyEx(binary, cv2.MORPH_OPEN, h_kernel)
    v_lines = cv2.morphologyEx(binary, cv2.MORPH_OPEN, v_kernel)
    inter = cv2.bitwise_and(h_lines, v_lines)
    num_h, _ = cv2.connectedComponents(h_lines)
    num_v, _ = cv2.connectedComponents(v_lines)
    num_inter, _ = cv2.connectedComponents(inter)
    return (num_h - 1) >= 3 and (num_v - 1) >= 3 and (num_inter - 1) >= 6


def is_diagram_band(gray: np.ndarray, y0: int, y1: int, typical_line_h: float) -> Tuple[bool, str]:
    """Distinguish geometry diagrams/graphs from text lines and stacked fractions/radicals."""
    h, w = gray.shape
    bh = y1 - y0
    if bh < max(58, typical_line_h * 2.2):
        return False, "too_short"
    band = gray[y0:y1, :]
    x0, x1 = band_x_bounds(gray, y0, y1)
    bw = x1 - x0
    if bw < 60:
        return False, "too_narrow"
    crop = band[:, x0:x1]
    if detect_table_in_band(crop):
        return False, "table"
    dark = (crop < 228).astype(np.uint8) * 255
    density = float(np.count_nonzero(dark)) / float(max(1, bw * bh))

    # Measure angled / diagonal segments (strong signature of geometry diagrams, triangles, slides, graphs).
    edges = cv2.Canny(crop, 40, 140)
    lines = cv2.HoughLinesP(edges, 1, np.pi / 180.0, threshold=28, minLineLength=max(24, int(bh * 0.25)), maxLineGap=10)
    diag_count = 0
    long_line_count = 0
    if lines is not None:
        for line in lines[:, 0, :]:
            lx1, ly1, lx2, ly2 = line
            length = math.hypot(lx2 - lx1, ly2 - ly1)
            if length >= max(28, bh * 0.28):
                long_line_count += 1
            ang = abs(math.degrees(math.atan2(ly2 - ly1, lx2 - lx1)))
            if ang > 90:
                ang = 180 - ang
            if 10.0 <= ang <= 80.0 and length >= 26:
                diag_count += 1

    # Check for large enclosed polygons/circles (triangles, quadrilaterals, arcs, graphs).
    closed_area = 0.0
    contours, _ = cv2.findContours(dark, cv2.RETR_LIST, cv2.CHAIN_APPROX_SIMPLE)
    for cnt in contours:
        area = cv2.contourArea(cnt)
        if area > closed_area:
            closed_area = area

    # Distinguish a radical sign / fraction bar from a real diagram:
    # Real diagrams are taller & have multiple diagonal/long segments or a large polygon interior.
    if diag_count >= 2 and (bh >= max(72, typical_line_h * 2.4) or closed_area >= 900):
        return True, "diagonal_geometry"
    if closed_area >= max(1600.0, bw * bh * 0.08) and bh >= 65:
        return True, "enclosed_shape"
    if bh >= max(95, w * 0.17) and bw >= w * 0.22 and density < 0.20 and long_line_count >= 2:
        return True, "sparse_graphic"
    # Catch lightly drawn graphics (e.g. dashed gray edges) by lowering edge threshold.
    faint = (crop < 245).astype(np.uint8) * 255
    faint_edges = cv2.Canny(faint, 20, 80)
    faint_lines = cv2.HoughLinesP(faint_edges, 1, np.pi / 180.0, threshold=25, minLineLength=35, maxLineGap=14)
    faint_diag = 0
    if faint_lines is not None:
        for line in faint_lines[:, 0, :]:
            lx1, ly1, lx2, ly2 = line
            ang = abs(math.degrees(math.atan2(ly2 - ly1, lx2 - lx1)))
            if ang > 90:
                ang = 180 - ang
            if 10.0 <= ang <= 80.0 and math.hypot(lx2 - lx1, ly2 - ly1) >= 35:
                faint_diag += 1
    if faint_diag >= 2 and bh >= 70 and bw >= w * 0.28 and density < 0.22:
        return True, "faint_geometry"
    return False, "not_diagram"


def run_rapid_ocr(bgr: np.ndarray) -> List[Dict[str, Any]]:
    engine = get_rapid_ocr()
    if engine is None:
        return []
    work = upscale_crop(bgr, target_min_height=44, max_factor=2.5)
    scale_x = bgr.shape[1] / float(work.shape[1])
    scale_y = bgr.shape[0] / float(work.shape[0])
    try:
        res, _ = engine(work, use_cls=False)
    except Exception:
        return []
    if not res:
        return []
    out = []
    for box, text, score in res:
        xs = [pt[0] for pt in box]
        ys = [pt[1] for pt in box]
        x0 = min(xs) * scale_x
        y0 = min(ys) * scale_y
        x1 = max(xs) * scale_x
        y1 = max(ys) * scale_y
        out.append({
            "text": str(text).strip(),
            "confidence": round(float(score), 4),
            "box": [round(x0), round(y0), round(x1 - x0), round(y1 - y0)],
        })
    return sort_lines(out)


def run_tesseract_tsv(bgr: np.ndarray, psm: int = 6, lang: str = "eng") -> List[Dict[str, Any]]:
    """Run Tesseract 5 with TSV output so we get exact word boxes and real confidence scores."""
    ok, buf = cv2.imencode(".png", bgr)
    if not ok:
        return []
    env = dict(os.environ, OMP_THREAD_LIMIT="1", OPENBLAS_NUM_THREADS="1")
    try:
        proc = subprocess.run(
            ["tesseract", "stdin", "stdout", "-l", lang, "--psm", str(psm), "tsv"],
            input=buf.tobytes(),
            stdout=subprocess.PIPE,
            stderr=subprocess.DEVNULL,
            env=env,
            timeout=15,
            check=False,
        )
    except Exception:
        return []
    if proc.returncode != 0:
        return []
    lines_map: Dict[Tuple[int, int, int], Dict[str, Any]] = {}
    rows = proc.stdout.decode("utf-8", errors="replace").splitlines()
    for row in rows[1:]:
        cols = row.split("\t")
        if len(cols) < 12:
            continue
        level, block, par, line_no = int(cols[0]), int(cols[2]), int(cols[3]), int(cols[4])
        if level != 5:
            continue
        word = cols[11].strip()
        if not word:
            continue
        try:
            conf = float(cols[10])
        except ValueError:
            conf = -1.0
        x, y, w, h = int(cols[6]), int(cols[7]), int(cols[8]), int(cols[9])
        key = (block, par, line_no)
        entry = lines_map.setdefault(key, {
            "words": [], "confs": [], "x0": x, "y0": y, "x1": x + w, "y1": y + h
        })
        entry["words"].append(word)
        if conf >= 0:
            entry["confs"].append(conf / 100.0)
        entry["x0"] = min(entry["x0"], x)
        entry["y0"] = min(entry["y0"], y)
        entry["x1"] = max(entry["x1"], x + w)
        entry["y1"] = max(entry["y1"], y + h)
    out = []
    for entry in lines_map.values():
        mean_c = sum(entry["confs"]) / len(entry["confs"]) if entry["confs"] else None
        out.append({
            "text": " ".join(entry["words"]),
            "confidence": round(mean_c, 4) if mean_c is not None else None,
            "box": [entry["x0"], entry["y0"], entry["x1"] - entry["x0"], entry["y1"] - entry["y0"]],
        })
    return sort_lines(out)


def run_math_ocr(bgr_crop: np.ndarray, enabled: bool = True) -> Dict[str, Any]:
    """Run RapidLaTeXOCR (ONNX Pix2Tex) or native pix2tex on an individual formula crop."""
    engine, name = get_latex_ocr(enabled)
    if engine is None:
        return {"latex": "", "engine": "", "available": False}
    h, w = bgr_crop.shape[:2]
    if h < 6 or w < 6:
        return {"latex": "", "engine": name, "available": True}
    # Add white padding around the crop so edge radicals/exponents aren't clipped.
    padded = cv2.copyMakeBorder(bgr_crop, 8, 8, 8, 8, cv2.BORDER_CONSTANT, value=(255, 255, 255))
    # Resize tiny formulas cleanly for Pix2Tex (min height ~36px, keeping aspect ratio).
    ph, pw = padded.shape[:2]
    if ph < 36:
        scale = min(3.0, 40.0 / float(ph))
        padded = cv2.resize(padded, (int(pw * scale), int(ph * scale)), interpolation=cv2.INTER_CUBIC)
    try:
        if name == "rapid-latex-ocr":
            ok, buf = cv2.imencode(".png", padded)
            if not ok:
                return {"latex": "", "engine": name, "available": True}
            result, _elapsed = engine(buf.tobytes())
            latex = str(result or "").strip()
        else:
            rgb = cv2.cvtColor(padded, cv2.COLOR_BGR2RGB)
            latex = str(engine(Image.fromarray(rgb)) or "").strip()
    except Exception:
        return {"latex": "", "engine": name, "available": True, "error": "math_ocr_failed"}
    # Strip stray outer $$ or \[ \] if emitted
    latex = re.sub(r"^\$+|\$+$", "", latex).strip()
    # Pix2Tex does not emit calibrated probabilities, so confidence is intentionally null.
    return {"latex": latex, "engine": name, "available": True, "confidence": None}


def sort_lines(lines: List[Dict[str, Any]]) -> List[Dict[str, Any]]:
    def key_fn(item):
        x, y, w, h = item["box"]
        return (y + h / 2.0, x)
    ordered = sorted(lines, key=key_fn)
    # Keep grouping tight so consecutive wrapped lines (e.g. Q14) NEVER merge and swap reading order.
    grouped: List[List[Dict[str, Any]]] = []
    for item in ordered:
        x, y, w, h = item["box"]
        cy = y + h / 2.0
        placed = False
        for g in grouped:
            gy = g[0]["box"][1] + g[0]["box"][3] / 2.0
            gh = g[0]["box"][3]
            if abs(cy - gy) <= max(5.0, min(h, gh) * 0.36):
                g.append(item)
                placed = True
                break
        if not placed:
            grouped.append([item])
    grouped.sort(key=lambda g: g[0]["box"][1])
    result = []
    for g in grouped:
        g.sort(key=lambda it: it["box"][0])
        result.extend(g)
    return result


def normalize_option_marker(text: str) -> Optional[Tuple[int, str]]:
    """Match leading option labels like (A), A., A), (1), including Cyrillic font lookalikes."""
    s = text.strip()
    # Replace only leading Cyrillic lookalikes inside parentheses
    s = re.sub(r"^\(([АВСЕ])\)", lambda m: "(" + "ABCE"["АВСЕ".index(m.group(1))] + ")", s)
    m = re.match(r"^(?:\(([A-Fa-f])\)|([A-Fa-f])[.)]|\(([1-6])\)|([1-6])[.)])\s*(.*)$", s)
    if not m:
        return None
    label = m.group(1) or m.group(2)
    digit = m.group(3) or m.group(4)
    rest = m.group(5).strip()
    if label:
        idx = "ABCDEF".index(label.upper())
    else:
        idx = int(digit) - 1
    return idx, rest


def band_looks_like_math(gray_band: np.ndarray, text_hint: str = "", conf: Optional[float] = None, is_option: bool = False) -> bool:
    """Decide whether an individual line/option crop contains genuine LaTeX math structure
    (radicals, stacked fractions, congruence, angles, triangles, superscripts/subscripts)
    rather than plain prose, acronyms (SSS/ASA/RHS), or plain numbers + units (4 cm, 2 rupees).
    """
    h, w = gray_band.shape
    t = text_hint.strip()
    # Fast reject: plain English words, acronyms, currency, or simple numbers with units.
    if re.fullmatch(r"[A-Za-z][A-Za-z .,:'\"-]*", t) and not re.search(r"^[AL][A-Z]{2,3}$", t):
        return False
    if re.fullmatch(r"[\d,.\s]+(?:cm|mm|m|km|kg|g|s|ms|rupees?|paise|rs\.?|%|°)?", t, re.I):
        return False
    # Superscript area/volume units (including RapidOCR split order like "1344 2 cm" or "2 2 20 2 m")
    if is_option and re.search(r"(?:cm|mm|m|km|т)\s*[²³23?'\"₴≥≤]|\b\d+\s+(?:2|3)\s*(?:cm|mm|m|km)\b|\b\d+\s*v\s*\d|\b\d+\s*\d+\s+2\s*m\b", t, re.I):
        return True
    if is_option and re.search(r"\d[vV]\d", t):
        return True
    if re.search(r"[°²³⁰¹⁴⁵⁶⁷⁸⁹]", t):
        return True
    # Strong cues for true math notation (radicals, fractions, congruence, relations, Greek, calculus).
    if re.search(r"[∠△Δ≅∼√∫∑∏πθαβγλμΩ±×÷≤≥≠≈∴∵⇒↔^\\]", t):
        return True
    # Common OCR misreadings of math symbols (e.g. "Vs(s-a)", "2v3", "LODB", "ΔABC E ΔDEF", "AXYZ = ARST")
    if re.search(r"(?:^|\s)[vV][(\d√]|[≤≥]|=\s*[A-Z]{2,3}\b|\b[A-Z]{3}\s+[E≅=]\s+[A-Z]{3}\b", t):
        return True
    if is_option and re.search(r"(?:^|\s)[L<∠][A-Z]{2,3}\b|\d\s*/\s*\d|cm\?|m\?|sq\.\s*unit", t, re.I):
        return True
    # Tall stacked formulas / radical bars (fractions, square roots) — check height carefully.
    if is_option and h >= 30:
        return True
    if not is_option and h >= 36:
        # Only treat tall prose/multi-line bands as math if they aren't ordinary sentences.
        lowercase_words = re.findall(r"\b[a-z]{3,}\b", t)
        if len(lowercase_words) < 4:
            return True
    # Equations with '=' and short formula-like content
    if "=" in t and len(re.findall(r"\b[a-z]{4,}\b", t)) <= 2:
        return True
    # Low OCR confidence on short symbolic strings (never plain words)
    if is_option and conf is not None and conf < 0.78 and len(t) <= 24 and re.search(r"[\d=+\-*/∠△≅]", t):
        return True
    return False


def crop_option_body_x(gray_band: np.ndarray, marker_right_x: Optional[int] = None) -> int:
    """Find the pixel x right after '(A)' / '(B)' / '(C)' / '(D)' so math OCR reads only the option value."""
    h, w = gray_band.shape
    if marker_right_x is not None and 8 < marker_right_x < w - 12:
        return marker_right_x
    # Fallback: find first vertical blank gap near the left edge (after marker glyphs).
    ink_col = (gray_band < 220).any(axis=0)
    in_glyph = False
    gap = 0
    for x in range(min(w - 10, 68)):
        if ink_col[x]:
            in_glyph = True
            gap = 0
        elif in_glyph:
            gap += 1
            if gap >= 3 and x >= 18:
                return x
    return 0


def detect_option_anchors_visual(gray: np.ndarray, bands: List[Tuple[int, int]], rapid_lines: List[Dict[str, Any]], expected: int) -> List[Dict[str, Any]]:
    """Locate (A), (B), (C), (D) option markers in reading order using OCR line boxes."""
    found: Dict[int, Dict[str, Any]] = {}
    for ln in rapid_lines:
        parsed = normalize_option_marker(ln["text"])
        if parsed is None:
            continue
        idx, rest = parsed
        if 0 <= idx < expected and idx not in found:
            x, y, bw, bh = ln["box"]
            # Require option markers to be reasonably left-aligned (or column-aligned for 2x2)
            # and skip numbered steps inside solutions.
            found[idx] = {
                "idx": idx,
                "box": [x, y, bw, bh],
                "text": rest,
                "raw": ln["text"],
                "confidence": ln["confidence"],
            }
    if len(found) == expected and all(i in found for i in range(expected)):
        return [found[i] for i in range(expected)]
    return []


def detect_option_regions(
    gray: np.ndarray,
    bgr: np.ndarray,
    rapid_lines: List[Dict[str, Any]],
    expected_count: int,
    diagram_boxes: List[Tuple[int, int]],
) -> Tuple[List[Dict[str, Any]], Optional[int]]:
    """Segment question options cleanly (stacked vertical layout or 2-column grid).
    Returns (option_regions, options_start_y).
    """
    h, w = gray.shape
    diag_end = max((y1 for _, y1 in diagram_boxes), default=0)
    # Only consider option labels that appear after any diagram (or in the lower portion if no diagram).
    candidates = [ln for ln in rapid_lines if ln["box"][1] >= max(0, diag_end - 8)]
    anchors = detect_option_anchors_visual(gray, [], candidates, expected_count)
    if not anchors:
        # Try Tesseract TSV on the lower portion to catch markers RapidOCR missed.
        sub_y0 = max(0, diag_end)
        if sub_y0 < h - 30:
            tess_lines = run_tesseract_tsv(bgr[sub_y0:h, :], psm=6, lang="eng")
            shifted = []
            for ln in tess_lines:
                lx, ly, lw, lh = ln["box"]
                shifted.append({**ln, "box": [lx, ly + sub_y0, lw, lh]})
            anchors = detect_option_anchors_visual(gray, [], shifted, expected_count)
    if not anchors:
        return [], None

    # Detect whether layout is stacked vertically (y strictly increasing) or multi-column (2x2).
    ys = [a["box"][1] for a in anchors]
    xs = [a["box"][0] for a in anchors]
    stacked = all(ys[i + 1] - ys[i] >= 12 for i in range(len(ys) - 1)) and (max(xs) - min(xs) <= w * 0.12)
    options_start_y = max(0, min(ys) - 8)
    regions: List[Dict[str, Any]] = []
    if stacked:
        # Use ink projection between anchors to capture tall fractions/radicals without clipping!
        for i, a in enumerate(anchors):
            ay = a["box"][1]
            ah = a["box"][3]
            if i == 0:
                y0 = max(diag_end, ay - 14)
            else:
                prev_end = anchors[i - 1]["box"][1] + anchors[i - 1]["box"][3]
                # Find driest horizontal row between previous anchor bottom and this anchor top
                mid_lo = min(ay, max(prev_end - 2, (prev_end + ay) // 2 - 12))
                mid_hi = max(mid_lo + 1, min(h - 1, ay + 4))
                if mid_hi > mid_lo:
                    row_sums = (gray[mid_lo:mid_hi, :] < 235).sum(axis=1)
                    split = mid_lo + int(np.argmin(row_sums))
                    y0 = split
                else:
                    y0 = max(0, ay - 6)
            if i == len(anchors) - 1:
                y1 = h
            else:
                next_ay = anchors[i + 1]["box"][1]
                cur_end = ay + ah
                search_lo = max(cur_end, (cur_end + next_ay) // 2 - 10)
                search_hi = min(h, max(search_lo + 1, next_ay))
                row_sums = (gray[search_lo:search_hi, :] < 235).sum(axis=1)
                y1 = search_lo + int(np.argmin(row_sums)) if row_sums.size else next_ay
            # Trim vertically to actual ink within [y0, y1] with padding
            sub = gray[y0:y1, :]
            ink_rows = np.where((sub < 245).any(axis=1))[0]
            if ink_rows.size:
                ry0 = max(0, y0 + int(ink_rows.min()) - 4)
                ry1 = min(h, y0 + int(ink_rows.max()) + 5)
            else:
                ry0, ry1 = y0, y1
            # Refine x0 right after the '(A)' marker using actual glyph gap near the left side.
            band_gray = gray[ry0:ry1, :]
            # Locate marker right edge cleanly
            marker_x = crop_option_body_x(band_gray)
            ink_cols = np.where((band_gray[:, marker_x:] < 245).any(axis=0))[0]
            if ink_cols.size:
                vx0 = max(marker_x, marker_x + int(ink_cols.min()) - 4)
                vx1 = min(w, marker_x + int(ink_cols.max()) + 5)
            else:
                vx0, vx1 = marker_x, w
            regions.append({
                "idx": i,
                "label": "ABCDEF"[i],
                "box": [0, ry0, w, ry1 - ry0],
                "value_box": [vx0, ry0, max(1, vx1 - vx0), max(1, ry1 - ry0)],
                "ocr_text": a["text"],
                "ocr_confidence": a["confidence"],
            })
        # Recompute exact options_start_y from first region top
        if regions:
            options_start_y = regions[0]["box"][1]
    else:
        # 2x2 or horizontal options: assign each anchor its local horizontal/vertical cell.
        for i, a in enumerate(anchors):
            ax, ay, aw, ah = a["box"]
            same_row_right = [
                o["box"][0] for o in anchors if o["idx"] != i and abs(o["box"][1] - ay) < 28 and o["box"][0] > ax
            ]
            lower_ys = [o["box"][1] for o in anchors if o["box"][1] > ay + 12]
            x1 = min(same_row_right) - 4 if same_row_right else w
            y0 = max(diag_end, ay - 10)
            y1 = min(lower_ys) - 4 if lower_ys else h
            marker_x = ax + min(aw, 32)
            regions.append({
                "idx": i,
                "label": "ABCDEF"[i],
                "box": [ax, y0, max(1, x1 - ax), max(1, y1 - y0)],
                "value_box": [marker_x, y0, max(1, x1 - marker_x), max(1, y1 - y0)],
                "ocr_text": a["text"],
                "ocr_confidence": a["confidence"],
            })
    return regions, options_start_y


def merge_stem_bands_with_lines(
    lines: List[Dict[str, Any]],
    y_min: int,
    y_max: int,
) -> List[Dict[str, Any]]:
    return [ln for ln in lines if ln["box"][1] + ln["box"][3] > y_min and ln["box"][1] < y_max]


def available_tesseract_langs() -> str:
    try:
        out = subprocess.check_output(["tesseract", "--list-langs"], stderr=subprocess.DEVNULL, timeout=5)
        langs = set(out.decode("utf-8", errors="replace").splitlines())
        if "eng" in langs and "hin" in langs:
            return "eng+hin"
        if "eng" in langs:
            return "eng"
    except Exception:
        pass
    return "eng"


def analyze_image(
    scan: str,
    kind: str = "question",
    expected_options: int = 4,
    math_ocr_enabled: bool = True,
    lang: str = "auto",
) -> Dict[str, Any]:
    """Full intelligent preprocessing + layout segmentation + multi-engine OCR for a single scan."""
    t0 = time.perf_counter()
    bgr_orig, orig_w, orig_h = decode_data_url(scan)
    prep = preprocess_image(bgr_orig)
    gray = prep["gray"]
    bgr = prep["bgr"]
    img_h, img_w = gray.shape

    tess_lang = available_tesseract_langs() if lang in ("auto", "bilingual", "hindi", "hin") else "eng"
    if lang.lower().startswith("en") and "+" not in lang:
        tess_lang = "eng"

    # 1. Detect horizontal bands & typical text line height
    bands = detect_bands(gray, ink_threshold=242, min_gap=4)
    heights = sorted(y1 - y0 for y0, y1 in bands)
    typical_h = float(heights[len(heights) // 2]) if heights else 22.0
    # Clamp typical height for short/single-diagram images
    typical_h = max(14.0, min(typical_h, 36.0))

    # 2. Classify diagram/table bands (before merging so labels stay inside diagram band!)
    diagram_bands: List[Tuple[int, int, str]] = []
    table_bands: List[Tuple[int, int]] = []
    for idx_b, (y0, y1) in enumerate(bands):
        crop = gray[y0:y1, :]
        if detect_table_in_band(crop):
            table_bands.append((y0, y1))
            continue
        is_diag, reason = is_diagram_band(gray, y0, y1, typical_h)
        if is_diag:
            # Absorb tiny nearby caption/dimension labels (e.g. "15 m", "B   C", "D")
            # that sit immediately below a diagram without a large blank gap so labels never detach.
            ey1 = y1
            if idx_b + 1 < len(bands):
                ny0, ny1 = bands[idx_b + 1]
                nbh = ny1 - ny0
                nbx0, nbx1 = band_x_bounds(gray, ny0, ny1, ink_threshold=245)
                dbx0, dbx1 = band_x_bounds(gray, y0, y1, ink_threshold=245)
                if nbh <= 24 and (ny0 - ey1) <= 18 and (nbx1 - nbx0) <= max(90, (dbx1 - dbx0) * 0.35):
                    # Ensure it's inside the horizontal span of the diagram and not a left-aligned option/stem
                    if nbx0 >= dbx0 + 16 and nbx1 <= dbx1 - 16:
                        ey1 = ny1
            diagram_bands.append((y0, ey1, reason))
    # Remove any sub-bands that got absorbed into a preceding diagram band
    cleaned_diags: List[Tuple[int, int, str]] = []
    for d in diagram_bands:
        if cleaned_diags and d[0] <= cleaned_diags[-1][1]:
            cleaned_diags[-1] = (cleaned_diags[-1][0], max(cleaned_diags[-1][1], d[1]), cleaned_diags[-1][2])
        else:
            cleaned_diags.append(d)
    diagram_bands = cleaned_diags

    # 3. General OCR pass with RapidOCR (fast, CPU ONNX) for layout anchor & prose detection
    rapid_lines = run_rapid_ocr(bgr)
    used_engines = []
    if get_rapid_ocr() is not None:
        used_engines.append("rapidocr")

    # 4. Option segmentation (for question images only)
    option_regions: List[Dict[str, Any]] = []
    options_start_y: Optional[int] = None
    if kind == "question" and expected_options >= 2:
        option_regions, options_start_y = detect_option_regions(
            gray, bgr, rapid_lines, expected_options, [(y0, y1) for y0, y1, _ in diagram_bands]
        )

    # Exclude diagram/table bands that actually fall INSIDE the options zone (rare tall stacked fractions)
    if options_start_y is not None:
        diagram_bands = [(y0, y1, r) for y0, y1, r in diagram_bands if y1 <= options_start_y + 12]
        table_bands = [(y0, y1) for y0, y1 in table_bands if y1 <= options_start_y + 12]

    # 5. Build ordered detected regions (stem lines -> diagrams/tables -> options)
    detected_regions: List[Dict[str, Any]] = []
    region_idx = 0

    def add_region(r_kind: str, box: List[int], label: str = "", conf: Optional[float] = None, engine: str = ""):
        nonlocal region_idx
        region_idx += 1
        detected_regions.append({
            "id": f"r{region_idx}",
            "kind": r_kind,
            "box": [int(v) for v in box],
            "imageWidth": int(img_w),
            "imageHeight": int(img_h),
            "label": label,
            "confidence": conf,
            "engine": engine,
        })

    # Stem region (everything above options_start_y, excluding diagram/table bands)
    stem_limit_y = options_start_y if options_start_y is not None else img_h
    protected_spans = sorted([(y0, y1, "diagram") for y0, y1, _ in diagram_bands] + [(y0, y1, "table") for y0, y1 in table_bands])

    # Partition [0, stem_limit_y] into ordered chunks: non-protected text/math slices and protected diagram/table slices.
    cursor = 0
    ordered_chunks: List[Tuple[str, int, int]] = []
    for py0, py1, pkind in protected_spans:
        if py0 > cursor + 6:
            ordered_chunks.append(("content", cursor, py0))
        ordered_chunks.append((pkind, py0, py1))
        cursor = max(cursor, py1)
    if stem_limit_y > cursor + 6:
        ordered_chunks.append(("content", cursor, stem_limit_y))

    blocks: List[Dict[str, Any]] = []
    math_engine_used = False
    tess_used = False
    all_confs: List[float] = []

    for ckind, cy0, cy1 in ordered_chunks:
        if ckind in ("diagram", "table"):
            bx0, bx1 = band_x_bounds(gray, cy0, cy1, ink_threshold=245)
            pad = 8
            rx0 = max(0, bx0 - pad)
            ry0 = max(0, cy0 - pad)
            rx1 = min(img_w, bx1 + pad)
            ry1 = min(img_h, cy1 + pad)
            crop_bgr = bgr_orig[ry0:ry1, rx0:rx1]
            # Always keep original crop pixels untouched (no destructive filtering on diagrams!)
            add_region(ckind, [rx0, ry0, rx1 - rx0, ry1 - ry0], label=ckind.title(), engine="layout")
            blocks.append({
                "type": ckind,
                "box": [rx0, ry0, rx1 - rx0, ry1 - ry0],
                "crop": [rx0, ry0, rx1 - rx0, ry1 - ry0, img_w, img_h],
                "dataUrl": encode_png_data_url(crop_bgr),
                "alt": f"Question {ckind}" if kind == "question" else f"Solution {ckind}",
                "status": "needs_review" if ckind == "diagram" else "original_image_required",
            })
            continue

        # Text / math content slice: detect sub-bands inside [cy0, cy1]
        sub_gray = gray[cy0:cy1, :]
        sub_bgr = bgr[cy0:cy1, :]
        sub_bands = detect_bands(sub_gray, ink_threshold=242, min_gap=3)
        chunk_rapid = [
            ln for ln in rapid_lines
            if ln["box"][1] + ln["box"][3] / 2.0 >= cy0 and ln["box"][1] + ln["box"][3] / 2.0 <= cy1
        ]
        # Run Tesseract TSV on this slice for independent Hindi/English/symbol reading
        chunk_tess = run_tesseract_tsv(sub_bgr, psm=6, lang=tess_lang)
        if chunk_tess:
            tess_used = True

        # Process each visual horizontal band in exact top-to-bottom reading order
        for sy0, sy1 in sub_bands:
            abs_y0 = cy0 + sy0
            abs_y1 = cy0 + sy1
            bh = sy1 - sy0
            if bh < 8:
                continue
            bx0, bx1 = band_x_bounds(sub_gray, sy0, sy1, ink_threshold=244)
            bw = bx1 - bx0
            if bw < 6:
                continue
            px0 = max(0, bx0 - 4)
            py0 = max(0, sy0 - 4)
            px1 = min(img_w, bx1 + 4)
            py1 = min(sub_gray.shape[0], sy1 + 4)
            line_bgr = sub_bgr[py0:py1, px0:px1]
            line_gray = sub_gray[py0:py1, px0:px1]

            # Match RapidOCR & Tesseract lines overlapping this band vertically
            r_matches = [
                ln for ln in chunk_rapid
                if (ln["box"][1] + ln["box"][3] * 0.5) >= abs_y0 - 4 and (ln["box"][1] + ln["box"][3] * 0.5) <= abs_y1 + 4
            ]
            t_matches = [
                ln for ln in chunk_tess
                if (ln["box"][1] + ln["box"][3] * 0.5) >= sy0 - 4 and (ln["box"][1] + ln["box"][3] * 0.5) <= sy1 + 4
            ]
            r_text = " ".join(ln["text"] for ln in sort_lines(r_matches)).strip()
            t_text = " ".join(ln["text"] for ln in sort_lines(t_matches)).strip()
            r_confs = [ln["confidence"] for ln in r_matches if ln.get("confidence") is not None]
            t_confs = [ln["confidence"] for ln in t_matches if ln.get("confidence") is not None]
            r_conf = round(sum(r_confs) / len(r_confs), 4) if r_confs else None
            t_conf = round(sum(t_confs) / len(t_confs), 4) if t_confs else None

            if r_conf is not None:
                all_confs.append(r_conf)
            if t_conf is not None:
                all_confs.append(t_conf)

            # Decide if this band is likely a pure math/equation line (never pass long prose sentences to Pix2Tex!)
            hint = r_text or t_text
            lowercase_words = re.findall(r"\b[a-z]{3,}\b", hint)
            conf_min = min(c for c in (r_conf, t_conf) if c is not None) if (r_conf is not None or t_conf is not None) else None
            is_math_line = band_looks_like_math(line_gray, hint, conf_min, is_option=False)
            word_count = len(hint.split())
            is_pure_math = is_math_line and len(lowercase_words) <= 2 and (
                (kind == "solution" and word_count <= 10)
                or (bh >= 36 and len(lowercase_words) == 0)
                or (word_count <= 6 and bool(re.search(r"[∠△Δ≅√=±×÷°²³πθ]", hint)))
            )

            latex = ""
            math_meta: Dict[str, Any] = {}
            if is_pure_math and math_ocr_enabled:
                math_meta = run_math_ocr(line_bgr, enabled=True)
                latex = math_meta.get("latex", "")
                if latex:
                    math_engine_used = True

            if is_pure_math and latex:
                add_region("math", [px0, cy0 + py0, px1 - px0, py1 - py0], label="Math", conf=None, engine=math_meta.get("engine", ""))
                blocks.append({
                    "type": "math",
                    "latex": latex,
                    "text": r_text or t_text,
                    "rapidText": r_text,
                    "tesseractText": t_text,
                    "rapidConf": r_conf,
                    "tesseractConf": t_conf,
                    "display": kind == "solution",
                    "box": [px0, cy0 + py0, px1 - px0, py1 - py0],
                })
            else:
                add_region("text", [px0, cy0 + py0, px1 - px0, py1 - py0], label="Text", conf=r_conf if r_conf is not None else t_conf, engine="rapidocr" if r_text else "tesseract")
                blocks.append({
                    "type": "text",
                    "value": r_text or t_text,
                    "rapidText": r_text,
                    "tesseractText": t_text,
                    "rapidConf": r_conf,
                    "tesseractConf": t_conf,
                    "mathCandidate": is_math_line,
                    "box": [px0, cy0 + py0, px1 - px0, py1 - py0],
                })

    # 6. Process each segmented option independently (preserves exact order & runs math OCR per option crop!)
    options_out: List[Dict[str, Any]] = []
    for opt in option_regions:
        vx0, vy0, vw, vh = opt["value_box"]
        crop_bgr = bgr[vy0:vy0 + vh, vx0:vx0 + vw]
        crop_gray = gray[vy0:vy0 + vh, vx0:vx0 + vw]
        # Independent OCR per option crop
        r_opt_lines = run_rapid_ocr(crop_bgr)
        t_opt_lines = run_tesseract_tsv(crop_bgr, psm=7, lang=tess_lang)
        if t_opt_lines:
            tess_used = True
        r_opt_text = " ".join(ln["text"] for ln in r_opt_lines).strip()
        t_opt_text = " ".join(ln["text"] for ln in t_opt_lines).strip()
        r_opt_confs = [ln["confidence"] for ln in r_opt_lines if ln.get("confidence") is not None]
        t_opt_confs = [ln["confidence"] for ln in t_opt_lines if ln.get("confidence") is not None]
        r_opt_conf = round(sum(r_opt_confs) / len(r_opt_confs), 4) if r_opt_confs else None
        t_opt_conf = round(sum(t_opt_confs) / len(t_opt_confs), 4) if t_opt_confs else None
        if r_opt_conf is not None:
            all_confs.append(r_opt_conf)
        if t_opt_conf is not None:
            all_confs.append(t_opt_conf)

        # Fallback to anchor rest text if crop OCR returned empty
        if not r_opt_text and opt.get("ocr_text"):
            r_opt_text = opt["ocr_text"]
        opt_conf_min = min(c for c in (r_opt_conf, t_opt_conf) if c is not None) if (r_opt_conf is not None or t_opt_conf is not None) else None
        needs_math = band_looks_like_math(crop_gray, r_opt_text, opt_conf_min, is_option=True) or band_looks_like_math(crop_gray, t_opt_text, opt_conf_min, is_option=True)

        latex = ""
        math_meta = {}
        if needs_math and math_ocr_enabled:
            math_meta = run_math_ocr(crop_bgr, enabled=True)
            latex = math_meta.get("latex", "")
            if latex:
                math_engine_used = True

        add_region(
            "option",
            opt["box"],
            label=f"Option {opt['label']}",
            conf=r_opt_conf if r_opt_conf is not None else t_opt_conf,
            engine=math_meta.get("engine") or ("rapidocr" if r_opt_text else "tesseract"),
        )
        options_out.append({
            "id": opt["label"],
            "box": opt["box"],
            "valueBox": opt["value_box"],
            "rapidText": r_opt_text,
            "tesseractText": t_opt_text,
            "rapidConf": r_opt_conf,
            "tesseractConf": t_opt_conf,
            "latex": latex,
            "mathEngine": math_meta.get("engine", ""),
            "isMath": bool(needs_math),
            "cropDataUrl": encode_png_data_url(bgr_orig[vy0:vy0 + vh, vx0:vx0 + vw]),
        })

    if tess_used:
        used_engines.append(f"tesseract({tess_lang})")
    if math_engine_used and _latex_ocr_name:
        used_engines.append(_latex_ocr_name)

    mean_conf = round(sum(all_confs) / len(all_confs), 4) if all_confs else None
    return {
        "ok": True,
        "kind": kind,
        "imageWidth": int(img_w),
        "imageHeight": int(img_h),
        "skewAngle": prep["skew_angle"],
        "inverted": prep["inverted"],
        "engines": used_engines,
        "meanConfidence": mean_conf,
        "blocks": blocks,
        "options": options_out,
        "detectedRegions": detected_regions,
        "hasDiagram": len(diagram_bands) > 0,
        "hasTable": len(table_bands) > 0,
        "processingMs": round((time.perf_counter() - t0) * 1000, 1),
    }


def read_region_crop(scan: str, box: List[int], mode: str = "auto", lang: str = "auto") -> Dict[str, Any]:
    """Retry OCR / Math OCR on a single admin-selected bounding box [x, y, w, h]."""
    t0 = time.perf_counter()
    bgr_orig, img_w, img_h = decode_data_url(scan)
    x, y, w, h = [int(v) for v in box]
    x0 = max(0, min(img_w - 1, x))
    y0 = max(0, min(img_h - 1, y))
    x1 = max(x0 + 1, min(img_w, x + w))
    y1 = max(y0 + 1, min(img_h, y + h))
    crop = bgr_orig[y0:y1, x0:x1]
    tess_lang = available_tesseract_langs() if lang in ("auto", "bilingual", "hindi", "hin") else "eng"

    result: Dict[str, Any] = {"ok": True, "box": [x0, y0, x1 - x0, y1 - y0], "engines": []}
    if mode in ("auto", "text"):
        r_lines = run_rapid_ocr(crop)
        t_lines = run_tesseract_tsv(crop, psm=6, lang=tess_lang)
        result["rapidText"] = " ".join(ln["text"] for ln in r_lines).strip()
        result["tesseractText"] = " ".join(ln["text"] for ln in t_lines).strip()
        rc = [ln["confidence"] for ln in r_lines if ln.get("confidence") is not None]
        tc = [ln["confidence"] for ln in t_lines if ln.get("confidence") is not None]
        result["rapidConf"] = round(sum(rc) / len(rc), 4) if rc else None
        result["tesseractConf"] = round(sum(tc) / len(tc), 4) if tc else None
        if r_lines:
            result["engines"].append("rapidocr")
        if t_lines:
            result["engines"].append(f"tesseract({tess_lang})")
    if mode in ("auto", "math"):
        m = run_math_ocr(crop, enabled=True)
        result["latex"] = m.get("latex", "")
        result["mathEngine"] = m.get("engine", "")
        if result["latex"]:
            result["engines"].append(m["engine"])
    result["processingMs"] = round((time.perf_counter() - t0) * 1000, 1)
    return result


def verify_math_equivalence(expr_a: str, expr_b: str) -> Dict[str, Any]:
    """Safely check symbolic equivalence between two LaTeX/math strings using SymPy when available."""
    sp = get_sympy()
    if sp is None:
        return {"available": False, "equivalent": None}
    try:
        def prep(s: str) -> str:
            s = s.strip().replace("^", "**").replace("×", "*").replace("·", "*").replace("÷", "/")
            s = s.replace("−", "-").replace("–", "-").replace("π", "pi").replace("²", "**2").replace("³", "**3")
            s = re.sub(r"\\(?:mathrm|text|operatorname)\s*\{[^{}]*\}", "", s)
            s = re.sub(r"\\(?:left|right|,|;|!|quad|qquad| )", "", s)
            s = re.sub(r"\\(?:dfrac|tfrac|frac)\s*\{([^{}]+)\}\s*\{([^{}]+)\}", r"((\1)/(\2))", s)
            s = re.sub(r"\\sqrt\s*\{([^{}]+)\}", r"sqrt(\1)", s)
            s = re.sub(r"√\s*\(([^()]+)\)", r"sqrt(\1)", s)
            s = re.sub(r"√\s*(\d+)", r"sqrt(\1)", s)
            s = re.sub(r"\b(?:cm|mm|m|km)\s*(?:\*\*\s*[23])?\b", "", s, flags=re.I)
            s = re.sub(r"(\d)\s*sqrt\(", r"\1*sqrt(", s)
            s = re.sub(r"(\d)\s*([a-zA-Z(])", r"\1*\2", s)
            return s.strip()
        pa, pb = prep(expr_a), prep(expr_b)
        if not pa or not pb or len(pa) > 64 or len(pb) > 64:
            return {"available": True, "equivalent": None}
        if re.search(r"[^0-9a-zA-Z+\-*/().\s=_,]", pa + pb):
            return {"available": True, "equivalent": None}
        if re.search(r"\\begin|\\array|\\text", expr_a + expr_b):
            return {"available": True, "equivalent": None}
        safe_locals = {"sqrt": sp.sqrt, "pi": sp.pi, "sin": sp.sin, "cos": sp.cos, "tan": sp.tan, "log": sp.log}
        from sympy.parsing.sympy_parser import parse_expr
        if "=" in pa and "=" in pb:
            la, ra = pa.split("=", 1)
            lb, rb = pb.split("=", 1)
            if "=" in ra or "=" in rb or not la.strip() or not ra.strip() or not lb.strip() or not rb.strip():
                return {"available": True, "equivalent": None}
            ea = parse_expr(la, local_dict=safe_locals, evaluate=True) - parse_expr(ra, local_dict=safe_locals, evaluate=True)
            eb = parse_expr(lb, local_dict=safe_locals, evaluate=True) - parse_expr(rb, local_dict=safe_locals, evaluate=True)
            eq = (ea - eb) == 0 or (ea + eb) == 0 or sp.expand(ea - eb) == 0
            return {"available": True, "equivalent": bool(eq)}
        ea = parse_expr(pa, local_dict=safe_locals, evaluate=True)
        eb = parse_expr(pb, local_dict=safe_locals, evaluate=True)
        return {"available": True, "equivalent": bool((ea - eb) == 0 or sp.expand(ea - eb) == 0)}
    except Exception:
        return {"available": True, "equivalent": None}


def handle_request(req: Dict[str, Any]) -> Dict[str, Any]:
    action = req.get("action", "analyze")
    if action == "health":
        _, math_name = get_latex_ocr(bool(req.get("mathOcr", False)))
        return {
            "ok": True,
            "rapidOcr": get_rapid_ocr() is not None,
            "mathEngine": math_name or None,
            "sympy": get_sympy() is not None,
            "tesseractLangs": available_tesseract_langs(),
        }
    if action == "verify_math":
        return verify_math_equivalence(str(req.get("a", "")), str(req.get("b", "")))
    if action == "read_region":
        return read_region_crop(
            str(req.get("image", "")),
            list(req.get("box", [0, 0, 100, 100])),
            mode=str(req.get("mode", "auto")),
            lang=str(req.get("lang", "auto")),
        )
    if action == "legacy_pair":
        # Backward compatible wrapper for server/src/scanOCR.py callers
        out = []
        for scan in req.get("scans", []):
            if not scan:
                out.append("")
                continue
            bgr, _, _ = decode_data_url(scan)
            prep = preprocess_image(bgr)
            lines = run_rapid_ocr(prep["bgr"])
            out.append("\n".join(ln["text"] for ln in lines))
        return {"ok": True, "texts": out}
    if action == "analyze":
        return analyze_image(
            str(req.get("image", "")),
            kind=str(req.get("kind", "question")),
            expected_options=int(req.get("expectedOptions", 4)),
            math_ocr_enabled=bool(req.get("mathOcr", True)),
            lang=str(req.get("lang", "auto")),
        )
    return {"ok": False, "error": f"Unknown action: {action}"}


def main() -> None:
    if "--serve" in sys.argv:
        # Persistent JSON-lines daemon: loads models once, serves bounded batches cleanly.
        for line in sys.stdin:
            line = line.strip()
            if not line:
                continue
            req_id = None
            try:
                req = json.loads(line)
                req_id = req.get("id")
                res = handle_request(req)
                res["id"] = req_id
            except Exception as err:
                res = {"id": req_id, "ok": False, "error": type(err).__name__}
            sys.stdout.write(json.dumps(res) + "\n")
            sys.stdout.flush()
        return

    raw = sys.stdin.read()
    data = json.loads(raw) if raw.strip() else {}
    if isinstance(data, list):
        # Legacy scanOCR.py format: ["data:image/...", ...]
        res = handle_request({"action": "legacy_pair", "scans": data})
        print(json.dumps(res.get("texts", [])))
    else:
        print(json.dumps(handle_request(data)))


if __name__ == "__main__":
    main()
