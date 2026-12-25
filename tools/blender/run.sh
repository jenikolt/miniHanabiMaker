#!/bin/sh
# Фоновая сборка: sh tools/blender/run.sh devices [--only=…] [--sheet=имя]. Путь к Blender — переменная BLENDER.
"${BLENDER:-/g/Blender Foundation/Blender 5.0/blender.exe}" --background --factory-startup --threads 4 \
  --python "$(dirname "$0")/build.py" -- "$@" 2>&1 | grep -vE "^$|^Blender (5|quit)|^Fra:|Saved: |^Time"
