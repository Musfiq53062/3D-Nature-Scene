#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")/../.."
: "${GLM_INCLUDE:?Set GLM_INCLUDE to the root of the GLM checkout}"
mkdir -p demo/native/dist
python3 demo/native/port.py src/main.cpp demo/native/dist/nature.cpp
em++ demo/native/dist/nature.cpp -std=c++17 -I"$GLM_INCLUDE" -O2 -Wno-implicit-const-int-float-conversion -fexceptions -sDISABLE_EXCEPTION_CATCHING=0 -sUSE_GLFW=3 -sMIN_WEBGL_VERSION=2 -sMAX_WEBGL_VERSION=2 -sALLOW_MEMORY_GROWTH=1 -sINITIAL_MEMORY=67108864 -sMODULARIZE=1 -sEXPORT_ES6=1 -sEXPORT_NAME=createNature -sEXPORTED_RUNTIME_METHODS='["ccall"]' -o demo/native/dist/nature.mjs
rm demo/native/dist/nature.cpp
cp demo/native/{index.html,style.css,viewer.mjs} demo/native/dist/
