"""Local server for editing the portfolio in the browser.

    python tools/edit_server.py            (then open http://localhost:5518/?edit)
    python tools/edit_server.py 5600       (another port)

Serves the site like `python -m http.server`, plus a few endpoints the editor (editor/editor.js) uses:
    POST /__edit/text      text edits  -> written into index.html, in place
    POST /__edit/projects  project sheet content -> written to projects.js
    GET/POST /__edit/comments  comments -> comments.json
Every save first copies the old file into .edit-backups/ (the newest 30 are kept).
Only listens on 127.0.0.1, so nothing outside this computer can reach it. Standard library only.
"""
import html
import json
import re
import shutil
import sys
import time
from functools import partial
from html.parser import HTMLParser
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
INDEX, PROJECTS, COMMENTS = ROOT / 'index.html', ROOT / 'projects.js', ROOT / 'comments.json'
BACKUPS = ROOT / '.edit-backups'
VOID = {'area', 'base', 'br', 'col', 'embed', 'hr', 'img', 'input', 'link', 'meta', 'source', 'track', 'wbr'}
MAX_BODY = 5 * 1024 * 1024


class Tree(HTMLParser):
    """Element tree of the raw source with character offsets, so edits can be spliced in
    without touching anything else in the file (formatting, entities, comments all stay)."""

    def __init__(self, src):
        super().__init__(convert_charrefs=False)
        self.src = src
        self.line_starts = [0] + [m.end() for m in re.finditer('\n', src)]
        self.root = {'tag': '#root', 'children': []}
        self.stack = [self.root]
        self.feed(src)
        self.close()

    def off(self):
        line, col = self.getpos()
        return self.line_starts[line - 1] + col

    def _open(self, tag, attrs, closes):
        s = self.off()
        node = {'tag': tag, 's': s, 'se': s + len(self.get_starttag_text()), 'children': []}
        self.stack[-1]['children'].append(node)
        if not closes:
            self.stack.append(node)

    def handle_starttag(self, tag, attrs):
        self._open(tag, attrs, tag in VOID)

    def handle_startendtag(self, tag, attrs):
        self._open(tag, attrs, True)

    def handle_endtag(self, tag):
        if tag in VOID:
            return
        for i in range(len(self.stack) - 1, 0, -1):  # close back to the matching open tag
            if self.stack[i]['tag'] == tag:
                e = self.off()
                self.stack[i]['e'] = e
                del self.stack[i:]
                return

    def find(self, path):
        """path = element-child indices from <html> down, the same way the browser counts them."""
        node = self.root['children'][0] if self.root['children'] else None
        for i in path:
            if node is None or i >= len(node['children']):
                return None
            node = node['children'][i]
        return node


def plain(fragment):
    """Visible text of an HTML fragment, whitespace collapsed (to check we're editing the right element)."""
    text = re.sub(r'<script\b.*?</script>|<style\b.*?</style>', '', fragment, flags=re.S | re.I)
    text = html.unescape(re.sub(r'<[^>]+>', '', text))
    return ' '.join(text.split())


def backup(path):
    if not path.exists():
        return
    BACKUPS.mkdir(exist_ok=True)
    shutil.copy2(path, BACKUPS / f'{path.stem}-{time.strftime("%Y%m%d-%H%M%S")}{path.suffix}')
    olds = sorted(BACKUPS.glob(f'{path.stem}-*{path.suffix}'))
    for old in olds[:-30]:
        old.unlink()


SVG_EMPTY = re.compile(r'<(path|rect|circle|ellipse|line|polyline|polygon|stop|use|image)(\s[^<>]*?)?></\1>')


def tidy(fragment, newline):
    """Browsers write <path .../> back as <path ...></path>; put the short form back, and match the file's line endings."""
    fragment = SVG_EMPTY.sub(lambda m: f'<{m.group(1)}{m.group(2) or ""}/>', fragment)
    return fragment.replace('\r\n', '\n').replace('\n', newline)


def save_text(payload):
    with open(INDEX, encoding='utf-8', newline='') as f:  # newline='' keeps the file's own (Windows) line endings
        src = f.read()
    newline = '\r\n' if '\r\n' in src else '\n'
    tree = Tree(src)
    splices, problems = [], []
    for ed in payload.get('edits', []):
        node = tree.find(ed['path'])
        where = ed.get('label') or str(ed['path'])
        if not node or node['tag'] != ed.get('tag'):
            problems.append(f'{where}: could not find that element in index.html')
            continue
        if 'attr' in ed:  # e.g. data-text on the pixel-word canvases
            start_tag = src[node['s']:node['se']]
            name = re.escape(ed['attr'])
            value = html.escape(ed['value'], quote=True)
            new_tag, n = re.subn(rf'(\s{name}=)"[^"]*"', lambda m: f'{m.group(1)}"{value}"', start_tag, count=1)
            if not n:
                problems.append(f'{where}: no {ed["attr"]} attribute')
                continue
            splices.append((node['s'], node['se'], new_tag))
        else:
            if 'e' not in node:
                problems.append(f'{where}: element has no closing tag')
                continue
            if plain(src[node['se']:node['e']]) != ' '.join(ed.get('before', '').split()):
                problems.append(f'{where}: index.html changed since the page loaded; reload and redo this one')
                continue
            splices.append((node['se'], node['e'], tidy(ed['html'], newline)))
    if splices:
        splices.sort(key=lambda t: t[0], reverse=True)
        for a, b, text in splices:
            src = src[:a] + text + src[b:]
        backup(INDEX)
        with open(INDEX, 'w', encoding='utf-8', newline='') as f:
            f.write(src)
    return {'saved': len(splices), 'problems': problems}


def save_projects(payload):
    data = payload.get('projects')
    if not isinstance(data, dict) or not data:
        raise ValueError('no projects in request')
    head = ('/* Project sheet content (the panel that opens when you click a project card).\n'
            '   Plain data: edit it here, or in edit mode (index.html?edit with tools/edit_server.py running). */\n')
    backup(PROJECTS)
    PROJECTS.write_text(head + 'window.PROJECTS = ' + json.dumps(data, indent=2, ensure_ascii=False) + ';\n',
                        encoding='utf-8', newline='\n')
    return {'saved': len(data)}


class Handler(SimpleHTTPRequestHandler):
    def end_headers(self):
        self.send_header('Cache-Control', 'no-store')  # always show the newest files while editing
        super().end_headers()

    def _json(self, code, obj):
        body = json.dumps(obj, ensure_ascii=False).encode('utf-8')
        self.send_response(code)
        self.send_header('Content-Type', 'application/json; charset=utf-8')
        self.send_header('Content-Length', str(len(body)))
        self.end_headers()
        self.wfile.write(body)

    def do_GET(self):
        if self.path.split('?')[0] == '/__edit/ping':
            return self._json(200, {'ok': True})
        if self.path.split('?')[0] == '/__edit/comments':
            data = json.loads(COMMENTS.read_text(encoding='utf-8')) if COMMENTS.exists() else []
            return self._json(200, data)
        return super().do_GET()

    def do_POST(self):
        route = self.path.split('?')[0]
        try:
            n = int(self.headers.get('Content-Length', 0))
            if n > MAX_BODY:
                return self._json(413, {'error': 'too large'})
            payload = json.loads(self.rfile.read(n) or b'{}')
            if route == '/__edit/text':
                return self._json(200, save_text(payload))
            if route == '/__edit/projects':
                return self._json(200, save_projects(payload))
            if route == '/__edit/comments':
                if not isinstance(payload, list):
                    raise ValueError('comments must be a list')
                backup(COMMENTS)
                COMMENTS.write_text(json.dumps(payload, indent=2, ensure_ascii=False) + '\n', encoding='utf-8')
                return self._json(200, {'saved': len(payload)})
            return self._json(404, {'error': 'unknown endpoint'})
        except Exception as e:  # report back to the editor instead of dropping the connection
            return self._json(400, {'error': str(e)})


def main():
    port = int(sys.argv[1]) if len(sys.argv) > 1 else 5518
    server = ThreadingHTTPServer(('127.0.0.1', port), partial(Handler, directory=str(ROOT)))
    print(f'Editing server on http://localhost:{port}/?edit  (Ctrl+C to stop)')
    server.serve_forever()


if __name__ == '__main__':
    main()
