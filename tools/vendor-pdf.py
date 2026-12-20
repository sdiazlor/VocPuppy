"""Rebuild the offline browser/WebView bundle from the official pdfjs-dist tarball."""
import base64, gzip, hashlib, io, json, pathlib, sys, tarfile

version = '6.5.438'
integrity = 'vg8Pw1x+AFKy4AMDvhuWl5cOYV8d698UoEANoFFhc79hqXDnZQqnOXoxw3HG907WHOg1JYOvLhP756boddFxpA=='
source = pathlib.Path(sys.argv[1]).read_bytes()
if base64.b64encode(hashlib.sha512(source).digest()).decode() != integrity:
    sys.exit(f'Expected the npm pdfjs-dist-{version}.tgz package')
assets = pathlib.Path(__file__).resolve().parents[1] / 'app/src/main/assets'
files = ['legacy/build/pdf.min.mjs', 'legacy/build/pdf.worker.min.mjs',
         'wasm/jbig2.wasm', 'wasm/openjpeg.wasm', 'wasm/qcms_bg.wasm']
notices = ['LICENSE', 'standard_fonts/LICENSE_FOXIT', 'standard_fonts/LICENSE_LIBERATION',
           'cmaps/LICENSE', 'wasm/LICENSE_JBIG2', 'wasm/LICENSE_OPENJPEG', 'wasm/LICENSE_QCMS',
           'wasm/LICENSE_PDFJS_JBIG2', 'wasm/LICENSE_PDFJS_OPENJPEG', 'wasm/LICENSE_PDFJS_QCMS']
with tarfile.open(fileobj=io.BytesIO(source)) as archive:
    def read(name):
        return archive.extractfile('package/' + name).read()

    files += sorted(name[8:] for name in archive.getnames()
                    if name.startswith(('package/standard_fonts/', 'package/cmaps/'))
                    and name.endswith(('.ttf', '.pfb', '.bcmap')))
    with (assets / 'pdf-assets.js').open('w', encoding='utf-8') as out:
        out.write(f'// PDF.js {version} from Mozilla. Rebuild with tools/vendor-pdf.py.\n')
        for path in notices:
            out.write('// ' + path + '\n')
            for line in read(path).decode().splitlines():
                out.write('// ' + line.rstrip().replace('</', '<\\/') + '\n' if line.strip() else '//\n')
        out.write('const pdfAssets={\n')
        for path in files:
            compressed = gzip.compress(read(path), compresslevel=9, mtime=0)
            encoded = base64.b64encode(compressed).decode()
            out.write(json.dumps(path.split('/')[-1]) + ':\n' +
                      '+\n'.join(json.dumps(encoded[i:i+4096]) for i in range(0,len(encoded),4096)) + ',\n')
        out.write('}\n')
