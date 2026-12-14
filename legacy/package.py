"""Build the resource-only update using the verified ARMv7 Legacy executable."""
import pathlib
import plistlib
import subprocess
import sys
import tempfile
import zipfile

base, output = map(pathlib.Path, sys.argv[1:])
root = 'Payload/InkDeckLegacy.app/'
with tempfile.TemporaryDirectory() as work:
    web = pathlib.Path(work) / 'Web'
    subprocess.run(['node', str(pathlib.Path(__file__).with_name('prepare.js')), str(web)], check=True)
    with zipfile.ZipFile(base) as original, zipfile.ZipFile(output, 'w', zipfile.ZIP_DEFLATED) as result:
        for entry in original.infolist():
            if not entry.filename.startswith(root) or entry.filename.startswith(root + 'Web/'):
                continue
            if '/_CodeSignature/' in entry.filename or entry.filename.endswith('/embedded.mobileprovision'):
                continue
            data = original.read(entry)
            if entry.filename == root + 'Info.plist':
                info = plistlib.loads(data)
                info.update(CFBundleShortVersionString='1.1.0', CFBundleVersion='2')
                data = plistlib.dumps(info)
            result.writestr(entry, data)
        for file in sorted(web.rglob('*')):
            if file.is_file():
                result.write(file, root + 'Web/' + file.relative_to(web).as_posix())
subprocess.run([sys.executable, str(pathlib.Path(__file__).with_name('verify.py')), str(output)], check=True)
