"""CPU-only second reader. Input and output stay on the worker pipes."""
import base64
import io
import json
import sys

import cv2
from PIL import Image
from rapidocr_onnxruntime import RapidOCR

cv2.setNumThreads(1)
reader = RapidOCR(intra_op_num_threads=1, inter_op_num_threads=1, text_score=0.0)


def read(scan):
    if not scan:
        return ""
    raw = base64.b64decode(scan.split(",", 1)[1], validate=True)
    with Image.open(io.BytesIO(raw)) as image:
        if image.width * image.height > 16000000 or max(image.size) > 10000:
            raise ValueError("oversized scan")
    lines, _ = reader(raw, use_cls=False)
    if not lines or any(score < 0.85 for _, _, score in lines):
        return ""
    return "\n".join(text for _, text, _ in lines)


if __name__ == "__main__":
    print(json.dumps([read(scan) for scan in json.load(sys.stdin)]))
