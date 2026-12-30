"""Optional authenticated outbound-only Local Mac Worker for OneAI Smart Import.

Security model:
  - Never opens any listening port or exposes your Mac to the public internet.
  - Polls PaperOne server outbound over HTTPS using ONEAI_WORKER_TOKEN (minimum 16 chars).
  - Runs Apple Vision + RapidOCR + Tesseract + RapidLaTeXOCR/Pix2Tex + SymPy locally on CPU.
  - Detects LibreOffice Math (soffice) if installed for optional MathML/ODF conversion.

Usage:
  ONEAI_SERVER_URL=https://punepcmc-vp.hf.space \
  ONEAI_WORKER_TOKEN=<token-from-space-secret> \
  server/worker/.venv/bin/python server/worker/local_worker.py
"""
from __future__ import annotations

import json
import os
import platform
import shutil
import subprocess
import sys
import time
from pathlib import Path
from typing import Any, Dict, List

import requests

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT / "src"))

import smart_ocr  # noqa: E402


def detect_libreoffice() -> str | None:
    for candidate in ("soffice", "libreoffice", "/Applications/LibreOffice.app/Contents/MacOS/soffice"):
        found = shutil.which(candidate) if "/" not in candidate else (candidate if Path(candidate).exists() else None)
        if found:
            return found
    return None


def read_apple_vision(scans: List[str]) -> List[Dict[str, Any]] | None:
    if platform.system() != "Darwin" or not scans:
        return None
    swift_script = ROOT / "src" / "scanVision.swift"
    if not swift_script.exists():
        return None
    try:
        proc = subprocess.run(
            ["/usr/bin/swift", str(swift_script), "--boxes"],
            input=json.dumps(scans).encode("utf-8"),
            stdout=subprocess.PIPE,
            stderr=subprocess.DEVNULL,
            timeout=35,
            check=False,
        )
        if proc.returncode != 0:
            return None
        return json.loads(proc.stdout.decode("utf-8"))
    except Exception:
        return None


def overlap_y(a: List[float], b: List[float]) -> bool:
    cy_a = a[1] + a[3] / 2.0
    cy_b = b[1] + b[3] / 2.0
    return cy_a >= b[1] - 6 and cy_a <= b[1] + b[3] + 6 and abs(cy_a - cy_b) <= max(14.0, max(a[3], b[3]) * 0.75)


def vision_in_box(vision: Dict[str, Any] | None, box: List[int]) -> tuple[str, float | None]:
    if not vision or not vision.get("lines"):
        return "", None
    hits = [ln for ln in vision["lines"] if overlap_y(ln["box"], box)]
    if not hits:
        return "", None
    hits.sort(key=lambda ln: ln["box"][0])
    text = " ".join(ln["text"] for ln in hits).strip()
    conf = sum(ln["confidence"] for ln in hits) / len(hits)
    return text, round(conf, 4)


def process_item(item: Dict[str, Any]) -> Dict[str, Any]:
    t0 = time.perf_counter()
    q_scan = item.get("questionScan") or ""
    s_scan = item.get("solutionScan") or ""
    opt_count = int(item.get("optionCount") or 4)
    math_ocr = bool(item.get("mathOcr", True))
    lang = str(item.get("language") or "auto")

    py_q = smart_ocr.analyze_image(q_scan, "question", opt_count, math_ocr, lang) if q_scan else None
    py_s = smart_ocr.analyze_image(s_scan, "solution", 0, math_ocr, lang) if s_scan else None
    vis = read_apple_vision([q_scan, s_scan]) if platform.system() == "Darwin" else None
    vis_q = vis[0] if vis and len(vis) > 0 else None
    vis_s = vis[1] if vis and len(vis) > 1 else None

    engines = set()
    confs: List[float] = []
    content_blocks: List[Dict[str, Any]] = []
    stem_parts: List[str] = []
    reasons: List[str] = []
    diagram_url = None
    diagram_crop = None
    solution_diagram_url = None
    has_diag = False
    has_table = False

    if py_q and py_q.get("ok"):
        engines.update(py_q.get("engines", []))
        has_diag = bool(py_q.get("hasDiagram"))
        has_table = bool(py_q.get("hasTable"))
        for blk in py_q.get("blocks", []):
            if blk["type"] in ("diagram", "table"):
                if blk.get("dataUrl") and not diagram_url:
                    diagram_url = blk["dataUrl"]
                    diagram_crop = blk.get("crop")
                content_blocks.append({
                    "type": blk["type"],
                    "url": blk.get("dataUrl", ""),
                    "crop": blk.get("crop"),
                    "alt": blk.get("alt", blk["type"].title()),
                    "status": "needs_review" if blk["type"] == "diagram" else "original_image_required",
                })
                reasons.append(f"{blk['type'].title()} preserved as image crop")
                continue
            vt, vc = vision_in_box(vis_q, blk.get("box", [0, 0, 0, 0]))
            if vc is not None:
                confs.append(vc)
            if blk.get("rapidConf") is not None:
                confs.append(blk["rapidConf"])
            if blk.get("tesseractConf") is not None:
                confs.append(blk["tesseractConf"])
            if blk["type"] == "math" and blk.get("latex"):
                content_blocks.append({"type": "math", "latex": blk["latex"], "text": blk.get("text") or vt, "display": False})
                stem_parts.append(blk.get("text") or vt or f"${blk['latex']}$")
            else:
                val = blk.get("rapidText") or vt or blk.get("tesseractText") or ""
                if val:
                    content_blocks.append({"type": "text", "value": val, "confidence": blk.get("rapidConf") or vc})
                    stem_parts.append(val)

    if vis_q and vis_q.get("lines"):
        engines.add("apple-vision")
    if vis_s and vis_s.get("lines"):
        engines.add("apple-vision")

    options_plain: List[str] = []
    option_blocks: List[Dict[str, Any]] = []
    option_crops: List[str | None] = []
    if py_q and len(py_q.get("options", [])) == opt_count:
        for opt in py_q["options"]:
            vt, vc = vision_in_box(vis_q, opt.get("valueBox", [0, 0, 0, 0]))
            if opt.get("rapidConf") is not None:
                confs.append(opt["rapidConf"])
            if vc is not None:
                confs.append(vc)
            latex = opt.get("latex") or ""
            txt = opt.get("rapidText") or vt or opt.get("tesseractText") or ""
            if opt.get("isMath") and latex:
                option_blocks.append({"id": opt["id"], "content": [{"type": "math", "latex": latex, "text": txt, "display": False}]})
                options_plain.append(f"${latex}$")
            else:
                option_blocks.append({"id": opt["id"], "content": [{"type": "text", "value": txt}]})
                options_plain.append(txt)
            option_crops.append(opt.get("cropDataUrl"))

    solution_blocks: List[Dict[str, Any]] = []
    sol_parts: List[str] = []
    if py_s and py_s.get("ok"):
        engines.update(py_s.get("engines", []))
        for blk in py_s.get("blocks", []):
            if blk["type"] in ("diagram", "table"):
                if blk.get("dataUrl") and not solution_diagram_url:
                    solution_diagram_url = blk["dataUrl"]
                solution_blocks.append({"type": blk["type"], "url": blk.get("dataUrl", ""), "crop": blk.get("crop"), "alt": "Solution diagram"})
                reasons.append(f"Solution {blk['type']} preserved as image crop")
                continue
            vt, vc = vision_in_box(vis_s, blk.get("box", [0, 0, 0, 0]))
            if blk["type"] == "math" and blk.get("latex"):
                solution_blocks.append({"type": "math", "latex": blk["latex"], "text": blk.get("text") or vt, "display": True})
                sol_parts.append(f"\\[{blk['latex']}\\]")
            else:
                val = blk.get("rapidText") or vt or blk.get("tesseractText") or ""
                if val:
                    solution_blocks.append({"type": "text", "value": val})
                    sol_parts.append(val)

    mean_conf = round(sum(confs) / len(confs), 4) if confs else None
    status = "needs_review" if (reasons or (mean_conf is not None and mean_conf < 0.88)) else "matched"
    if q_scan and len(options_plain) != opt_count:
        status = "original_image_required"
        reasons.append("Could not isolate all options cleanly")

    elapsed_ms = round((time.perf_counter() - t0) * 1000, 1)
    return {
        "ok": True,
        "question": " ".join(stem_parts).strip(),
        "options": options_plain,
        "solution": "\n".join(sol_parts).strip(),
        "contentBlocks": content_blocks,
        "optionBlocks": option_blocks,
        "solutionBlocks": solution_blocks,
        "diagramUrl": diagram_url,
        "diagramCrop": diagram_crop,
        "solutionDiagramUrl": solution_diagram_url,
        "detectedRegions": (py_q or {}).get("detectedRegions", []),
        "solutionRegions": (py_s or {}).get("detectedRegions", []),
        "verificationStatus": status,
        "verificationMeta": {
            "confidence": mean_conf,
            "engines": sorted(engines),
            "fallbackUsed": False,
            "warnings": reasons,
            "confusionFlags": [],
            "processingMs": elapsed_ms,
            "engineMode": "local_mac",
        },
        "readings": {"question": {}, "options": {}, "solution": {}},
        "reasons": reasons,
        "optionCropUrls": option_crops,
        "hasDiagram": has_diag,
        "hasTable": has_table,
        "hasSolutionDiagram": bool(solution_diagram_url),
    }


def main() -> None:
    server = os.environ.get("ONEAI_SERVER_URL", "http://localhost:3000").rstrip("/")
    token = os.environ.get("ONEAI_WORKER_TOKEN", "").strip()
    worker_id = os.environ.get("ONEAI_WORKER_ID", f"mac-{platform.node()}"[:60])
    if len(token) < 16:
        sys.exit("Set ONEAI_WORKER_TOKEN (at least 16 chars) matching the PaperOne server.")

    headers = {"x-worker-token": token, "Content-Type": "application/json"}
    _, math_name = smart_ocr.get_latex_ocr(True)
    capabilities = {
        "appleVision": platform.system() == "Darwin",
        "rapidOcr": smart_ocr.get_rapid_ocr() is not None,
        "tesseract": smart_ocr.available_tesseract_langs(),
        "mathEngine": math_name or None,
        "sympy": smart_ocr.get_sympy() is not None,
        "libreOfficeMath": detect_libreoffice() is not None,
    }
    print(f"OneAI Local Worker '{worker_id}' -> {server} | {capabilities}", flush=True)
    last_hb = 0.0
    while True:
        try:
            now = time.time()
            if now - last_hb >= 15:
                requests.post(
                    f"{server}/api/admin/import/worker/heartbeat",
                    headers=headers,
                    json={"workerId": worker_id, "platform": platform.system(), "capabilities": capabilities, "status": "idle"},
                    timeout=10,
                )
                last_hb = now
            claim = requests.post(
                f"{server}/api/admin/import/worker/claim",
                headers=headers,
                json={"workerId": worker_id},
                timeout=15,
            )
            if claim.status_code == 401:
                sys.exit("Worker token rejected by server.")
            if not claim.ok:
                time.sleep(5)
                continue
            item = (claim.json() or {}).get("item")
            if not item:
                time.sleep(3)
                continue
            print(f"Processing {item['itemId']} (Q{item.get('sourceOrder', '?')})...", flush=True)
            t0 = time.perf_counter()
            try:
                res = process_item(item)
                requests.post(
                    f"{server}/api/admin/import/worker/complete",
                    headers=headers,
                    json={"workerId": worker_id, "itemId": item["itemId"], "ok": True, "result": res, "processingMs": round((time.perf_counter() - t0) * 1000, 1)},
                    timeout=30,
                )
            except Exception as err:
                requests.post(
                    f"{server}/api/admin/import/worker/complete",
                    headers=headers,
                    json={"workerId": worker_id, "itemId": item["itemId"], "ok": False, "error": type(err).__name__, "processingMs": round((time.perf_counter() - t0) * 1000, 1)},
                    timeout=15,
                )
        except KeyboardInterrupt:
            print("Worker stopped.", flush=True)
            break
        except requests.RequestException:
            time.sleep(5)


if __name__ == "__main__":
    main()
