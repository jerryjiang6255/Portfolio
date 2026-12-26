"""Runs the site on your own computer, and lets its file drawer save pictures and videos.

    python3 serve.py        then open http://localhost:8000

With this running, every page in the drawer has an "Add pictures or videos" button. They are copied into
photos/ and listed in photos/list.json. Commit that folder and they are on the real site too,
where the button doesn't exist.
"""
import http.server, json, os, re, sys, threading
from urllib.parse import urlsplit, parse_qs

ROOT = os.path.dirname(os.path.abspath(__file__))
LIST = os.path.join(ROOT, "photos", "list.json")
PORT = int(sys.argv[1]) if len(sys.argv) > 1 else 8000
HOSTS = {f"localhost:{PORT}", f"127.0.0.1:{PORT}"}
LOCK = threading.Lock()
# Phones write where a video was filmed into it, like +42.3601-071.0589+010.000/. The digits are zeroed.
PLACE = re.compile(rb"[+-]\d{2}\.\d{3,}[+-]\d{3}\.\d{3,}(?:[+-]\d+\.\d+)?/")
src = lambda f: f["src"] if isinstance(f, dict) else f


class Handler(http.server.SimpleHTTPRequestHandler):
    def __init__(self, *a, **k):
        super().__init__(*a, directory=ROOT, **k)

    def end_headers(self):
        self.send_header("Cache-Control", "no-cache")
        super().end_headers()

    def do_GET(self):
        """Sends part of a file when asked: Safari won't play a video without it, and skipping ahead needs it."""
        want, path = re.fullmatch(r"bytes=(\d+)-(\d*)", self.headers.get("Range", "")), self.translate_path(self.path)
        if not want or not os.path.isfile(path):
            return super().do_GET()
        size = os.path.getsize(path)
        a, b = int(want[1]), min(int(want[2] or size), size - 1)
        if a > b:
            return self.send_error(416)
        self.send_response(206)
        self.send_header("Content-Type", self.guess_type(path))
        self.send_header("Content-Range", f"bytes {a}-{b}/{size}")
        self.send_header("Content-Length", str(b - a + 1))
        self.end_headers()
        with open(path, "rb") as f:
            f.seek(a)
            left = b - a + 1
            try:
                while left > 0 and (chunk := f.read(min(left, 1 << 16))):
                    self.wfile.write(chunk)
                    left -= len(chunk)
            except (BrokenPipeError, ConnectionResetError):
                pass                                # the browser had enough

    def reply(self, code, data):
        body = json.dumps(data).encode()
        self.send_response(code)
        self.send_header("Content-Type", "application/json")
        self.send_header("Content-Length", str(len(body)))
        self.end_headers()
        self.wfile.write(body)

    def asked(self):
        """The query, but only for requests made by this site itself."""
        url, host = urlsplit(self.path), self.headers.get("Host")
        if host not in HOSTS or self.headers.get("Origin") != f"http://{host}" or url.path != "/photos":
            self.close_connection = True
            return self.reply(403, {"error": "not allowed"})
        return {k: v[0] for k, v in parse_qs(url.query).items()}

    def change(self, edit):
        with LOCK:
            try:
                with open(LIST) as f:
                    photos = json.load(f)
            except FileNotFoundError:
                photos = {}
            edit(photos)
            with open(LIST + ".new", "w") as f:
                json.dump(photos, f, indent=2)
                f.write("\n")
            os.replace(LIST + ".new", LIST)
        self.reply(200, photos)

    def do_POST(self):
        q = self.asked()
        if q is None:
            return
        page, size = q.get("page", ""), int(self.headers.get("Content-Length") or 0)
        if not re.fullmatch(r"[a-z0-9-]+(/[a-z0-9-]+){1,2}", page) or not 0 < size < 95_000_000:
            self.close_connection = True
            return self.reply(400, {"error": "bad request"})
        data = self.rfile.read(size)
        if data[:3] == b"\xff\xd8\xff":
            kind = "jpg"
        elif data[4:8] == b"ftyp":
            kind = "mov" if data[8:10] == b"qt" else "mp4"
            data = PLACE.sub(lambda m: re.sub(rb"\d", b"0", m[0]), data)
        elif data[:4] == b"\x1a\x45\xdf\xa3":
            kind = "webm"
        else:
            return self.reply(400, {"error": "not a picture or video"})

        def add(photos):
            os.makedirs(os.path.dirname(LIST), exist_ok=True)
            n, stem = 1, page.replace("/", "-")
            while any(os.path.exists(os.path.join(ROOT, "photos", f"{stem}-{n}.{k}")) for k in ("jpg", "mp4", "mov", "webm")):
                n += 1
            with open(os.path.join(ROOT, "photos", f"{stem}-{n}.{kind}"), "wb") as f:
                f.write(data)
            photos.setdefault(page, []).append(f"photos/{stem}-{n}.{kind}")
        self.change(add)

    def do_DELETE(self):
        q = self.asked()
        if q is None:
            return
        page, name = q.get("page", ""), q.get("src", "")

        def drop(photos):
            if name not in map(src, photos.get(page, [])):
                return
            photos[page] = [f for f in photos[page] if src(f) != name]
            if not photos[page]:
                del photos[page]
            file = os.path.join(ROOT, "photos", os.path.basename(name))
            if not any(src(f) == name for fs in photos.values() for f in fs) and os.path.exists(file):
                os.remove(file)
        self.change(drop)


if __name__ == "__main__":
    print(f"Open http://localhost:{PORT}")
    http.server.ThreadingHTTPServer(("127.0.0.1", PORT), Handler).serve_forever()
