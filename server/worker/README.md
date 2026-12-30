# OneAI Smart Import — Local Worker & Engine Guide

## Engine Selection & Licenses

| Component | Purpose | License | Runtime |
|---|---|---|---|
| **RapidOCR (`rapidocr-onnxruntime`)** | General printed text & layout anchors | Apache-2.0 | Server + Local Mac |
| **Tesseract 5 (`eng+hin`)** | Hindi, English & multilingual text (TSV boxes + real confidences) | Apache-2.0 | Server + Local Mac |
| **RapidLaTeXOCR (`rapid-latex-ocr`)** | CPU ONNX port of Pix2Tex / LaTeX-OCR (39 MB + 89 MB + 51 MB models, ~399 MB peak RSS, 10–100 ms/formula) | Apache-2.0 | Server + Local Mac |
| **Pix2Tex (`pix2tex`)** | Optional native PyTorch math OCR on local Mac (`ONEAI_MATH_ENGINE=pix2tex`) | MIT | Optional Local Mac only (too heavy for free HF Docker Space) |
| **Apple Vision (`scanVision.swift`)** | Fast macOS-native independent OCR reader with bounding boxes | Apple OS framework | Local Mac only |
| **SymPy** | Safe symbolic equivalence verification | BSD | Server + Local Mac |
| **KaTeX** | Self-hosted web math rendering (PaperAdmin + Student Website) | MIT | Browser (`/katex/*`) |
| **flutter_math_fork** | Native Flutter math rendering (`MathText` / `MathContentBlocks`) | Apache-2.0 | Mobile app |
| **LibreOffice Math (`.mml` / MathML)** | Optional desktop formula editor interoperability via MathML import/export in PaperAdmin Formula Editor (not used as OCR) | MPL-2.0 | Optional Desktop |
| **OneAI / OpenRouter** | Optional independent vision verification & fallback | Free-tier quota | Server |

> **Why MathML + KaTeX + custom Formula Editor instead of MathLive?**
> KaTeX is 592 KB self-hosted with MIT license and zero external dependencies. PaperAdmin's built-in visual Formula Editor provides a full toolbar (fractions, roots, sub/superscripts, Greek, trig, geometry, chemistry, integrals, summations, limits, vectors, matrix builder), live KaTeX preview, and safe MathML (`.mml`) import/export for LibreOffice Math interoperability.

## Optional Local Mac Worker (Outbound-Only)

Your Mac never needs to be exposed to the internet. The worker polls your PaperOne server outbound over HTTPS with a shared secret token (`ONEAI_WORKER_TOKEN`, at least 16 characters).

### 1. Set the secret on your server / Hugging Face Space
Set `ONEAI_WORKER_TOKEN` to a strong random value (16+ characters).

### 2. Install worker environment on macOS
```bash
python3 -m venv server/worker/.venv
server/worker/.venv/bin/pip install \
  "numpy==1.26.4" "onnxruntime==1.19.2" "opencv-python-headless==4.10.0.84" \
  "Pillow>=10.0" "rapidocr-onnxruntime==1.4.4" "rapid-latex-ocr==0.0.9" \
  "sympy>=1.13" "openpyxl>=3.1" "requests>=2.31"
```

### 3. Start the worker
```bash
ONEAI_SERVER_URL=https://punepcmc-vp.hf.space \
ONEAI_WORKER_TOKEN="<same-secret>" \
server/worker/.venv/bin/python server/worker/local_worker.py
```

In PaperAdmin → Create test → OneAI Smart Import, select **Local Mac worker**. The green indicator lights up once the worker sends its heartbeat.
