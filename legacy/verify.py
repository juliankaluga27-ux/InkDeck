"""Check the package and Mach-O that will be installed on the iPad."""
import plistlib
import struct
import sys
import zipfile

with zipfile.ZipFile(sys.argv[1]) as ipa:
    root = 'Payload/InkDeckLegacy.app/'
    assert ipa.testzip() is None
    info = plistlib.loads(ipa.read(root + 'Info.plist'))
    assert info['MinimumOSVersion'] == '9.0' and info['UIDeviceFamily'] == [2]
    assert info['CFBundleIdentifier'] == 'pl.inkdeck.legacy'
    assert all(root + p in ipa.namelist() for p in ['Web/index.html','Web/app.js','AppIcon76.png','LaunchPortrait.png','LaunchLandscape.png'])
    binary = ipa.read(root + info['CFBundleExecutable'])
    magic, cpu, subtype, kind, ncmds = struct.unpack_from('<5I', binary)
    assert (magic, cpu, subtype & 0xFFFFFF, kind) == (0xfeedface, 12, 9, 2)
    cursor = 28
    versions, libs = [], []
    for _ in range(ncmds):
        cmd, size = struct.unpack_from('<2I', binary, cursor)
        if cmd == 0x25:
            versions.append(struct.unpack_from('<I', binary, cursor + 8)[0])
        if cmd == 0xc:
            offset = struct.unpack_from('<I', binary, cursor + 8)[0]
            libs.append(binary[cursor + offset:cursor + size].split(b'\0')[0].decode())
        cursor += size
    assert versions == [0x90000], versions
    assert '/usr/lib/libSystem.B.dylib' in libs and any(x.endswith('/UIKit') for x in libs), libs
    assert all(x.startswith(('/usr/lib/', '/System/Library/Frameworks/')) for x in libs), libs
    print('IPA OK: ARMv7, iPad, iOS 9.0 minimum, offline assets and system frameworks')
