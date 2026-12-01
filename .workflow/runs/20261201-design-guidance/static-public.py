import json
from pathlib import Path
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from urllib.parse import unquote, urlparse
run = Path(__file__).resolve().parent
root = run.parents[2]
build = run / 'public-build'
class Handler(SimpleHTTPRequestHandler):
    def log_message(self, *_): pass
    def translate_path(self, raw):
        relative = unquote(urlparse(raw).path).lstrip('/')
        candidate = (build / relative).resolve()
        if not candidate.is_relative_to(build): return str(build / '__denied__')
        if candidate.is_file(): return str(candidate)
        public = (root / 'public' / relative).resolve()
        if public.is_relative_to(root / 'public') and public.suffix.lower() in {'.png','.jpg','.jpeg','.webp','.svg','.ico','.ttf','.woff','.woff2'} and public.is_file(): return str(public)
        if relative.startswith(('api/', 'staff-api/', 'customer-api/')): return str(build / '__not_served__')
        return str(build / 'index.html')
server = ThreadingHTTPServer(('127.0.0.1', 0), Handler)
(run / 'origin-public.json').write_text(json.dumps(f'http://127.0.0.1:{server.server_port}'))
print('Serving fresh public production build locally', flush=True)
server.serve_forever()
