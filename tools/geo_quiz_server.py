"""Serves the app folder read-only, reachable from other devices in the network (phones, tablets).

Usage:  py tools/geo_quiz_server.py [port]      (default 8009)

Unlike `py -m http.server`, it tells browsers not to cache, so changed files show up on the next reload.
Editing cities (admin.html) needs tools/geo_quiz_admin_server.py instead.
"""

import sys
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent


class NoCacheHandler(SimpleHTTPRequestHandler):
    def end_headers(self):
        self.send_header("Cache-Control", "no-store")
        super().end_headers()


def main(port):
    server = ThreadingHTTPServer(("0.0.0.0", port), partial(NoCacheHandler, directory=str(ROOT)))
    print(f"Serving {ROOT} at http://localhost:{port}/ (Ctrl+C to stop)")
    try:
        server.serve_forever()
    except KeyboardInterrupt:
        pass


if __name__ == "__main__":
    main(int(sys.argv[1]) if len(sys.argv) > 1 else 8009)
