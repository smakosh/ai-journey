#!/bin/sh
set -e
cd "$(dirname "$0")"
python3 github.py
python3 usage.py
python3 empryo_sessions.py
python3 prompts.py
python3 collect.py
