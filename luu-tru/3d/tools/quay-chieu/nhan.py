"""Nhận tờ ảnh từ trang quay, nén webp, ghi vào src/assets/art/skills. Chỉ nghe trên máy này."""
import io, json, re, sys
from http.server import BaseHTTPRequestHandler, HTTPServer
from pathlib import Path
from PIL import Image
OUT = Path(__file__).resolve().parents[4] / "src/assets/art/skills"
OUT.mkdir(parents=True, exist_ok=True)
QUALITY = int(sys.argv[1]) if len(sys.argv) > 1 else 45
class H(BaseHTTPRequestHandler):
    def _ok(self, body=b""):
        self.send_response(200)
        for k, v in (("Access-Control-Allow-Origin", "http://127.0.0.1:5199"), ("Access-Control-Allow-Headers", "*")): self.send_header(k, v)
        self.end_headers(); self.wfile.write(body)
    def do_OPTIONS(self): self._ok()
    def do_POST(self):
        name = self.path.strip("/"); data = self.rfile.read(int(self.headers["Content-Length"]))
        if not re.fullmatch(r"(fx/)?[a-z0-9-]+\.(webp|json)", name): return self.send_error(400)
        out = OUT.parent / name if name.startswith("fx/") else OUT / name
        if name.endswith("json"): json.loads(data); out.write_bytes(data)
        else: Image.open(io.BytesIO(data)).save(out, quality=80 if name.startswith("fx/") else QUALITY, alpha_quality=70, method=6)
        size = out.stat().st_size; print(name, round(size / 1024), "kB", flush=True); self._ok(str(size).encode())
    def log_message(self, *a): pass
HTTPServer(("127.0.0.1", 5198), H).serve_forever()
