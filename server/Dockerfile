FROM oven/bun:1 AS runtime
FROM python:3.11-slim-bookworm AS base
COPY --from=runtime /usr/local/bin/bun /usr/local/bin/bun
RUN apt-get update && apt-get install -y --no-install-recommends \
      tesseract-ocr-eng tesseract-ocr-hin tesseract-ocr libgl1 libglib2.0-0 libgomp1 wget \
    && rm -rf /var/lib/apt/lists/* \
    && useradd -m -u 1000 bun
RUN pip install --no-cache-dir --only-binary=:all: rapidocr-onnxruntime==1.4.4 \
      rapid-latex-ocr==0.0.9 "tokenizers==0.22.2" "requests>=2.31" numpy==1.26.4 onnxruntime==1.19.2 opencv-python==4.10.0.84 \
      sympy==1.14.0
# Pre-warm ONNX LaTeX-OCR weights as root and make readable to the non-root bun user.
RUN python3 -c "from rapid_latex_ocr import LaTeXOCR; import pathlib, rapid_latex_ocr; LaTeXOCR(); m = pathlib.Path(rapid_latex_ocr.__file__).parent / 'models'; assert (m / 'decoder.onnx').exists()" \
    && python3 -c "import pathlib, rapid_latex_ocr, os; m = pathlib.Path(rapid_latex_ocr.__file__).parent / 'models'; [os.chmod(p, 0o644) for p in m.rglob('*') if p.is_file()]" || true
ENV PYTHONDONTWRITEBYTECODE=1
WORKDIR /app

# Install dependencies first for better layer caching
COPY package.json bun.lock* ./
RUN bun install --frozen-lockfile --production

# Copy source and static web bundles
COPY tsconfig.json ./
COPY src ./src
COPY public ./public

# Persistent SQLite directory (mount a volume here in production)
RUN mkdir -p /app/data && chown bun:bun /app/data
USER bun
RUN tesseract --version && echo '["",""]' | python3 src/scanOCR.py

ENV NODE_ENV=production
ENV PORT=3000
ENV DB_PATH=/app/data/softprep.sqlite

EXPOSE 3000

HEALTHCHECK --interval=30s --timeout=5s --start-period=5s --retries=3 \
  CMD wget -qO- http://127.0.0.1:${PORT}/api/health >/dev/null || exit 1

CMD ["bun", "src/index.ts"]
