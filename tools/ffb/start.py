"""Install dependencies beside this launcher, then run the wheel helper."""
from pathlib import Path
import os
import subprocess
import sys
import venv


def start():
    if sys.version_info < (3, 9):
        raise SystemExit("Install Python 3.9 or newer from https://www.python.org/downloads/ and try again.")
    folder = Path(__file__).resolve().parent
    env = folder / ".venv"
    python = env / ("Scripts/python.exe" if os.name == "nt" else "bin/python")
    requirements = folder / "requirements-wheel.txt"
    installed = env / "installed.txt"
    if not python.is_file() or not installed.is_file() or installed.read_bytes() != requirements.read_bytes():
        print("Installing Rallye 98 FFB in", env, flush=True)
        venv.create(env, with_pip=True)
        subprocess.run([str(python), "-m", "pip", "install", "--disable-pip-version-check",
                        "--only-binary=:all:", "-r", str(requirements)], check=True)
        installed.write_bytes(requirements.read_bytes())
    # Stay attached to this terminal. Closing it should stop the helper.
    os.execv(str(python), [str(python), "-u", str(folder / "wheel.py"), "--website"])


if __name__ == "__main__":
    try:
        start()
    except (OSError, subprocess.CalledProcessError) as error:
        raise SystemExit(f"Could not start Rallye 98 FFB. Check Python, internet access and folder permissions.\n{error}")
