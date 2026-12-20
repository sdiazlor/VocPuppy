"""Serve only the bundled preview on the original local browser origin."""
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from urllib.parse import urlsplit

bundle = Path(__file__).resolve().parents[1] / 'dist/VocPuppy.html'

class Preview(BaseHTTPRequestHandler):
    def do_GET(self):
        if urlsplit(self.path).path not in ('/', '/VocPuppy.html'):
            return self.send_error(404)
        data = bundle.read_bytes()
        self.send_response(200)
        self.send_header('Content-Type', 'text/html; charset=utf-8')
        self.send_header('Content-Length', str(len(data)))
        self.send_header('Cache-Control', 'no-store')
        self.end_headers()
        self.wfile.write(data)

if __name__ == '__main__':
    with ThreadingHTTPServer(('127.0.0.1', 8765), Preview) as server:
        print('VocPuppy is available at http://127.0.0.1:8765/', flush=True)
        server.serve_forever()
