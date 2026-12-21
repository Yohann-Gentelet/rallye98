#!/bin/sh
cd "$(dirname "$0")" || exit 1
if ! command -v python3 >/dev/null; then
  echo 'Install Python 3.9 or newer from https://www.python.org/downloads/ and try again.'
  exit 1
fi
exec python3 start.py
