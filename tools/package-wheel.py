"""Build the FFB website downloads. Use --check for an offline freshness check."""
import argparse
import hashlib
from pathlib import Path
from zipfile import ZIP_DEFLATED, ZipFile, ZipInfo

tools = Path(__file__).resolve().parent
prefix = "Rallye 98 FFB/"
# These exact files are listed in the README build instructions.
windows = {
    "python-3.13.13-embed-amd64.zip": "8766a8775746235e23cf5aee5027ab1060bb981d93110577adcf3508aa0cbd55",
    "PySDL2-0.9.17-py3-none-any.whl": "fe923dbf5c7b27bbc1eb2bf58abfa793f8f13fd7ae8b27b1bc2de49920bcbd41",
    "pysdl2_dll-2.32.10-py2.py3-none-win_amd64.whl": "65eba83d68c33b22aa5eca6c9a8521cff5044435ecd5b49521068df82674de6a",
    "websockets-15.0.1-cp313-cp313-win_amd64.whl": "e09473f095a819042ecb2ab9465aee615bd9c2028e4ef7d933600a8401c79561",
}


def runtime(directory):
    for filename, digest in windows.items():
        path = directory / filename
        if hashlib.sha256(path.read_bytes()).hexdigest() != digest:
            raise SystemExit(f"Unexpected checksum for {filename}")
        with ZipFile(path) as source:
            for name in source.namelist():
                # Only the SDL2 core library and its accompanying notice are needed.
                if filename.startswith("pysdl2_dll"):
                    if name == "sdl2dll/dll/SDL2.dll" or name.endswith("/SDL2/README-SDL.txt"):
                        yield "runtime/" + Path(name).name, source.read(name)
                elif not name.startswith("sdl2/test/"):
                    yield "runtime/" + name, source.read(name)


def package(filename, files, windows_build=False):
    output = tools.parent / filename
    sources = {}
    for path in [tools / "wheel.py", tools / "ffb/README.txt", *files]:
        data = path.read_text(encoding="utf-8")
        if path.suffix == ".cmd":
            data = data.replace("\n", "\r\n")
        sources[path.name] = data.encode("utf-8")
    if args.check:
        with ZipFile(output) as archive:
            if archive.testzip() or any(archive.read(prefix + n) != d for n, d in sources.items()):
                raise SystemExit(f"Corrupt or stale archive: {filename}")
            if windows_build:
                for name in ("python.exe", "python313.zip", "SDL2.dll", "websockets/__init__.py", "sdl2/__init__.py"):
                    archive.getinfo(prefix + "runtime/" + name)
        return
    if windows_build:
        sources.update(runtime(args.windows_from))
    with ZipFile(output, "w") as archive:
        for name, data in sources.items():
            entry = ZipInfo(prefix + name)
            entry.create_system = 3
            entry.external_attr = (0o100755 if name.endswith(".command") else 0o100644) << 16
            archive.writestr(entry, data, compress_type=ZIP_DEFLATED)
    print(output)


parser = argparse.ArgumentParser(description=__doc__)
parser.add_argument("--check", action="store_true")
parser.add_argument("--windows-from", type=Path, help="directory with the embedded Python ZIP and pinned wheels")
args = parser.parse_args()
package("rallye98-ffb.zip", [tools / "requirements-wheel.txt", tools / "ffb/start.py", tools / "ffb/Start Mac.command"])
if args.check or args.windows_from:
    package("rallye98-ffb-windows-x64.zip", [tools / "ffb/Start Windows.cmd"], windows_build=True)
