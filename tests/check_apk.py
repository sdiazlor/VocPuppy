"""Verifica la firma v2 RSA-SHA256 del APK de producción y la integridad de sus archivos."""
from pathlib import Path
import re, sys, zipfile, struct, hashlib, zlib
from cryptography import x509
from cryptography.hazmat.primitives import hashes,serialization
from cryptography.hazmat.primitives.asymmetric import padding

version=re.search(r'versionName\s*=\s*"([^"]+)"',Path("app/build.gradle").read_text())[1]
path=Path(sys.argv[1] if len(sys.argv)>1 else f'dist/VocPuppy-{version}.apk')
apk=path.read_bytes()
def i(buf,n=0):return struct.unpack_from('<I',buf,n)[0]
def q(buf,n=0):return struct.unpack_from('<Q',buf,n)[0]
def enc(n):return struct.pack('<I',n)
def records(buf):
    while buf:
        n=i(buf)
        assert len(buf)>=4+n
        yield buf[4:4+n]
        buf=buf[4+n:]

eocd=apk[-22:]
assert eocd[:4]==b'PK\x05\x06'
directory=i(eocd,16)
assert apk[directory-16:directory]==b'APK Sig Block 42'
size=q(apk,directory-24)
start=directory-size-8
assert q(apk,start)==size
assert i(apk,start+16)==0x7109871a
block=apk[start+20:start+16+q(apk,start+8)]
assert q(apk,start+8)==len(block)+4
signers,=records(block)
signer,=records(signers)
data,signatures,pub=records(signer)
signature,=records(signatures)
assert i(signature)==0x103
sig,=records(signature[4:])
digests,certs,attrs,*extra=records(data)
assert not any(extra)
cert,=records(certs)
assert hashlib.sha256(cert).hexdigest()=='a3555a74eb6052202ba0d5229a9257e77e9ec7d3008417f51b5bd35639196509', 'Unexpected release signer'
key=x509.load_der_x509_certificate(cert).public_key()
assert key.public_bytes(serialization.Encoding.DER,serialization.PublicFormat.SubjectPublicKeyInfo)==pub
key.verify(sig,data,padding.PKCS1v15(),hashes.SHA256())
digest,=records(digests)
assert i(digest)==0x103
expected,=records(digest[4:])
hashes_list=[]
for region in (apk[:start],apk[directory:-22],eocd[:16]+enc(start)+eocd[20:]):
    for offset in range(0,len(region),1<<20):
        chunk=region[offset:offset+(1<<20)]
        hashes_list.append(hashlib.sha256(bytes([165])+enc(len(chunk))+chunk).digest())
assert expected==hashlib.sha256(bytes([90])+enc(len(hashes_list))+b''.join(hashes_list)).digest()
print('Firma APK v2 RSA-SHA256 e integridad verificadas')
with zipfile.ZipFile(path) as archive:
    assert archive.testzip() is None
    for item in archive.infolist():
        if not item.compress_type:
            a,b=struct.unpack_from('<HH',apk,item.header_offset+26)
            assert (item.header_offset+30+a+b)%4==0
        if item.filename.startswith('assets/'):
            assert archive.read(item)==(Path('app/src/main')/item.filename).read_bytes()
    dex=archive.read('classes.dex')
    assert i(dex,8)==zlib.adler32(dex[12:]) and dex[12:32]==hashlib.sha1(dex[32:]).digest()
    assert len(dex)==i(dex,32) and i(dex,96)>=4
    for name in ['MainActivity','Bridge','Reminder','WordWidget']:
        assert ('Les/huellitas/vocab/'+name+';').encode() in dex
    for name in ['AndroidManifest.xml','resources.arsc','res/xml/word_widget.xml','res/xml/data_extraction_rules.xml']:
        b=archive.read(name)
        assert i(b,4)==len(b)
print('ZIP, alineación, recursos y sumas de comprobación DEX correctos')
