"""Serveur de démo : portfolio + explorateur de fichiers + CodeWash + jeu 2D."""
import http.server
import socketserver
import os
import html
import urllib.parse

ROOT = r"C:\Users\pro974\Desktop\Epitech\Entretien\projet_presentation"
PORT = 8090

CODE_EXTS = {".java", ".js", ".py", ".ts", ".html", ".css", ".json", ".md", ".xml", ".yml", ".yaml", ".sh", ".sql", ".c", ".h", ".cpp", ".hpp", ".cs", ".go", ".rs", ".rb", ".php", ".txt", ".properties", ".gradle", ".kt"}

PAGE = """<!DOCTYPE html>
<html lang="fr"><head><meta charset="utf-8">
<title>Explorateur — {path}</title>
<style>
body {{ font-family: 'Segoe UI', sans-serif; background: #0d1117; color: #e6edf3; margin: 0; padding: 24px; }}
a {{ color: #58a6ff; text-decoration: none; }} a:hover {{ text-decoration: underline; }}
.crumb {{ margin-bottom: 16px; font-size: 14px; }}
table {{ border-collapse: collapse; width: 100%; }}
td, th {{ padding: 6px 10px; border-bottom: 1px solid #21262d; text-align: left; font-size: 14px; }}
th {{ color: #8b949e; font-weight: 600; }}
.size {{ color: #8b949e; white-space: nowrap; }}
.icon {{ margin-right: 8px; }}
tr:hover {{ background: #161b22; }}
</style></head><body>
<div class="crumb"><a href="/">🏠 Portfolio</a> {crumbs}</div>
<table><tr><th>Nom</th><th>Taille</th></tr>{rows}</table>
</body></html>"""


def human(n):
    for unit in ["o", "Ko", "Mo", "Go"]:
        if n < 1024:
            return f"{n:.0f} {unit}"
        n /= 1024
    return f"{n:.1f} To"


class Handler(http.server.SimpleHTTPRequestHandler):
    def __init__(self, *args, **kwargs):
        super().__init__(*args, directory=ROOT, **kwargs)

    def do_GET(self):
        parsed = urllib.parse.urlparse(self.path)
        rel = urllib.parse.unquote(parsed.path).lstrip("/")
        full = os.path.normpath(os.path.join(ROOT, rel))
        if not full.startswith(ROOT):
            self.send_error(403)
            return
        if os.path.isdir(full):
            index = os.path.join(full, "index.html")
            if os.path.isfile(index) and rel != "":
                return super().do_GET()
            self.list_dir(full, rel)
        elif os.path.isfile(full):
            ext = os.path.splitext(full)[1].lower()
            if ext in CODE_EXTS:
                self.serve_code(full, rel)
            else:
                super().do_GET()
        else:
            self.send_error(404)

    def serve_code(self, full, rel):
        with open(full, "rb") as f:
            data = f.read()
        try:
            text = data.decode("utf-8")
        except UnicodeDecodeError:
            text = data.decode("latin-1", errors="replace")
        esc = html.escape(text)
        lines = "".join(f'<tr><td style="color:#8b949e;text-align:right;user-select:none;padding-right:12px">{i+1}</td><td><pre style="margin:0;white-space:pre-wrap">{html.escape(l)}</pre></td></tr>' for i, l in enumerate(text.splitlines()))
        crumbs = ""
        parts = rel.split("/")
        for i in range(1, len(parts)):
            crumbs += f' → <a href="/{"/".join(parts[:i])}/">{html.escape(parts[i-1])}</a>'
        page = f"""<!DOCTYPE html>
<html><head><meta charset="utf-8"><title>{html.escape(parts[-1])}</title>
<style>body{{font-family:'Segoe UI',sans-serif;background:#0d1117;color:#e6edf3;margin:0;padding:16px}}
a{{color:#58a6ff;text-decoration:none}}pre{{font-family:Consolas,monospace;font-size:13px;margin:0}}
table{{border-collapse:collapse}}td{{vertical-align:top;padding:0 4px}}
.crumb{{margin-bottom:12px;font-size:14px}}</style></head><body>
<div class="crumb"><a href="/">🏠 Portfolio</a>{crumbs} → <b>{html.escape(parts[-1])}</b></div>
<table>{lines}</table></body></html>"""
        out = page.encode("utf-8")
        self.send_response(200)
        self.send_header("Content-Type", "text/html; charset=utf-8")
        self.send_header("Content-Length", str(len(out)))
        self.end_headers()
        self.wfile.write(out)

    def list_dir(self, full, rel):
        entries = sorted(os.scandir(full), key=lambda e: (not e.is_dir(), e.name.lower()))
        rows = ""
        if rel:
            rows += '<tr><td><a href="../">📁 ..</a></td><td class="size"></td></tr>'
        for e in entries:
            if e.is_dir():
                rows += f'<tr><td><span class="icon">📁</span><a href="/{html.escape(rel + e.name)}/">{html.escape(e.name)}</a></td><td class="size"></td></tr>'
            else:
                size = human(e.stat().st_size)
                rows += f'<tr><td><span class="icon">📄</span><a href="/{html.escape(rel + e.name)}">{html.escape(e.name)}</a></td><td class="size">{size}</td></tr>'
        crumbs = ""
        parts = [p for p in rel.split("/") if p]
        for i in range(1, len(parts) + 1):
            crumbs += f' → <a href="/{"/".join(parts[:i])}/">{html.escape(parts[i-1])}</a>'
        page = PAGE.format(path=rel or "/", crumbs=crumbs, rows=rows)
        out = page.encode("utf-8")
        self.send_response(200)
        self.send_header("Content-Type", "text/html; charset=utf-8")
        self.send_header("Content-Length", str(len(out)))
        self.end_headers()
        self.wfile.write(out)

    def log_message(self, *args):
        pass


if __name__ == "__main__":
    socketserver.TCPServer.allow_reuse_address = True
    with socketserver.ThreadingTCPServer(("0.0.0.0", PORT), Handler) as httpd:
        print(f"Serveur démo sur http://localhost:{PORT}/")
        httpd.serve_forever()