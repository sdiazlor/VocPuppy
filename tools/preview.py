"""Bundle the same local assets used by the APK for desktop and mobile browsers."""
from pathlib import Path

root = Path(__file__).resolve().parents[1]
src = root / 'app/src/main/assets'
html = (src / 'index.html').read_text()
html = html.replace('<link rel="stylesheet" href="app.css">', '<style>' + (src / 'app.css').read_text() + '</style>')
for script in src.glob('*.js'):
    html = html.replace(f'<script src="{script.name}"></script>', '<script>\n' + script.read_text() + '\n</script>')
(root / 'dist').mkdir(exist_ok=True)
(root / 'dist/VocPuppy.html').write_text(html)
