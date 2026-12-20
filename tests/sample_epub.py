"""Small in-memory EPUB with two chapters in reading order, independent of ZIP order."""
from io import BytesIO
from sys import stdout
from zipfile import ZipFile, ZIP_DEFLATED

buf = BytesIO()
with ZipFile(buf, 'w', compression=ZIP_DEFLATED) as z:
    z.writestr('mimetype', 'application/epub+zip', compress_type=0)
    z.writestr('META-INF/container.xml', '<container xmlns="urn:oasis:names:tc:opendocument:xmlns:container"><rootfiles><rootfile full-path="Book/main.opf"/></rootfiles></container>')
    z.writestr('Book/main.opf', '''<package xmlns="http://www.idpf.org/2007/opf"><manifest>
      <item id="a" href="first.xhtml"/><item id="b" href="chapter%202.xhtml"/>
      </manifest><spine><itemref idref="a"/><itemref idref="b"/></spine></package>''')
    z.writestr('Book/chapter 2.xhtml', '<html xmlns="http://www.w3.org/1999/xhtml"><body><p>Better late than never.</p></body></html>')
    z.writestr('Book/first.xhtml', '<html xmlns="http://www.w3.org/1999/xhtml"><body><script>NO_SCRIPT</script><p>A <b>piece</b> of cake.</p></body></html>')
stdout.buffer.write(buf.getvalue())
