"""Bundle the same local assets used by the APK for desktop and mobile browsers."""
from pathlib import Path
from base64 import b64encode
from hashlib import sha256

root = Path(__file__).resolve().parents[1]
src = root / 'app/src/main/assets'
html = (src / 'index.html').read_text()
html = html.replace('<link rel="stylesheet" href="app.css">', '<style>' + (src / 'app.css').read_text() + '</style>')
hashes = []
for script in sorted(src.glob('*.js')):
    source = '\n' + script.read_text() + '\n'
    hashes.append("'sha256-" + b64encode(sha256(source.encode()).digest()).decode() + "'")
    html = html.replace(f'<script src="{script.name}"></script>', '<script>' + source + '</script>')
html = html.replace("script-src 'self'", 'script-src ' + ' '.join(hashes))
(root / 'dist').mkdir(exist_ok=True)
(root / 'dist/VocPuppy.html').write_text(html)
