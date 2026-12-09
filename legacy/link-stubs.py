"""Build temporary link-only objects from the iOS 9.3 SDK for ld64 without TAPI."""
import pathlib
import subprocess
import sys

import yaml

sdk, work = map(pathlib.Path, sys.argv[1:3])
clang, ld, nm, obj = sys.argv[3:]
libraries = [
    ('System/Library/Frameworks/UIKit.framework/UIKit.tbd', ()),
    ('System/Library/Frameworks/Foundation.framework/Foundation.tbd', ()),
    ('System/Library/Frameworks/CFNetwork.framework/CFNetwork.tbd', ()),
    ('System/Library/Frameworks/CoreFoundation.framework/CoreFoundation.tbd', ()),
    ('usr/lib/libobjc.A.tbd', ()),
    ('usr/lib/libSystem.B.tbd', ('usr/lib/system/libdyld.tbd',)),
]
required = set(subprocess.check_output([nm, '-u', obj], text=True).split())
required.add('dyld_stub_binder')

def read(path):
    return yaml.safe_load((sdk / path).read_text())

def exports(tbd):
    result = set()
    for entry in tbd['exports']:
        if 'armv7' in entry['archs']:
            result.update(entry.get('symbols', []))
            result.update(entry.get('weak-def-symbols', []))
            for name in entry.get('objc-classes', []):
                result.update(['_OBJC_CLASS_$' + name, '_OBJC_METACLASS_$' + name])
    return result

stubs = []
for number, (path, reexports) in enumerate(libraries):
    tbd = read(path)
    matches = required & set.union(exports(tbd), *(exports(read(p)) for p in reexports))
    required -= matches
    if not matches:
        continue
    asm, stub_obj, dylib = [str(work / f'link{number}.{ext}') for ext in ('s','o','dylib')]
    pathlib.Path(asm).write_text('.data\n.p2align 2\n' + ''.join(
        f'.globl "{name}"\n"{name}":\n.long 0\n' for name in sorted(matches)))
    subprocess.run([clang, '-target', 'armv7-apple-ios9.0', '-c', asm, '-o', stub_obj], check=True)
    subprocess.run([ld, '-syslibroot', str(sdk), '-arch', 'armv7', '-ios_version_min', '9.0', '-dylib',
                    '-install_name', tbd['install-name'], '-current_version', str(tbd['current-version']),
                    '-compatibility_version', str(tbd['compatibility-version']), stub_obj, '-o', dylib], check=True)
    stubs.append(dylib)
if required:
    raise SystemExit('Missing ARMv7 SDK symbols: ' + ', '.join(sorted(required)))
subprocess.run([ld, '-syslibroot', str(sdk), '-arch', 'armv7', '-ios_version_min', '9.0', '-sdk_version', '9.3',
                '-pie', obj, *stubs, '-o', str(work / 'InkDeckLegacy')], check=True)
