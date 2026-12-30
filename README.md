# 3D Nature Scene with Dynamic Weather & Day-Night Cycle

[![Build and render](https://github.com/Musfiq53062/3D-Nature-Scene/actions/workflows/ci.yml/badge.svg)](https://github.com/Musfiq53062/3D-Nature-Scene/actions/workflows/ci.yml)

Interactive outdoor 3D graphics scene built with **C++17, OpenGL 3.3 Core, GLFW, GLEW, GLM and GLSL**. Developed as an AIUB computer graphics group coursework project (Spring 2025–26, Group 05), with Md. Musfiqur Rahman as a team member. This repository restores the supplied group source into a reproducible buildable project. Source publication has been authorized; private student records and reports are excluded.

[**Open live 3D browser demo ↗**](https://musfiq53062.github.io/3D-Nature-Scene/)

The WebGL browser companion independently adapts the original project concepts with a procedural landscape, six weather presets, day-night lighting, animated water, particles, camera interaction, optional aurora and scenic objects, four camera viewpoints, auto-orbit, selectable rendering quality and PNG snapshot export. It uses Three.js and is not the native C++ executable or a byte-identical port. The native OpenGL source and build workflow remain unchanged.

## Browser development

```sh
cd demo
npm ci
npm test
npm run build
python3 -m http.server 8000 --directory dist
```

Visit `http://localhost:8000`; WebGL2 is preferred; a CPU perspective renderer provides an interactive Canvas fallback when WebGL2 is unavailable. GitHub Pages deployment runs model and actual WebGL browser tests before publication, then verifies production files. The dependency is pinned; the distributed Three.js license is included in the built demo. Versioned asset paths prevent stale module cache conflicts. See [browser design references](demo/DESIGN.md).

## Scene features

- Procedurally generated terrain and mountain geometry with height-based coloring and fog.
- Trees composed of cylinder/cone meshes, vertex-shader wind animation, instanced grass.
- Animated water surface, lighting, day-night sky, sun, crescent moon and stars.
- Six weather presets: clear, cloudy, rain, storm, fog and snow.
- Rain/snow point particles, animated birds and aircraft, optional aurora, shooting stars and hot-air balloons.
- Orbit camera and zoom using GLFW input; multiple GLSL programs, VAOs/VBOs and indexed terrain rendering.

## Build

Install a C++17 compiler, CMake, OpenGL, GLFW, GLEW and GLM development libraries. On Ubuntu/Debian:

```sh
sudo apt-get install cmake g++ libglfw3-dev libglew-dev libglm-dev libgl1-mesa-dev
git clone https://github.com/Musfiq53062/3D-Nature-Scene.git
cd 3D-Nature-Scene
cmake -S . -B build -DCMAKE_BUILD_TYPE=Release
cmake --build build -j 2
./build/nature_scene
```

Windows users can install compatible GLFW, GLEW and GLM development packages and configure CMake with their toolchain. Requires an OpenGL 3.3-capable context.

## Controls

| Control | Action |
|---|---|
| Left mouse drag | Orbit camera |
| Scroll | Zoom |
| Up / Down | Increase / decrease simulation time speed |
| 1–6 | Clear, cloudy, rain, storm, fog, snow |
| A | Toggle aurora |
| B | Toggle birds |
| P | Toggle aircraft |
| G | Toggle grass |
| 8 / 9 | Toggle shooting stars / balloons |
| Escape | Exit |

## Reproducible renders

Capture a frame at a fixed hour/weather preset:

```sh
./build/nature_scene --time 12 --weather 1 --snapshot day.ppm
./build/nature_scene --time 22 --weather 1 --snapshot night.ppm
```

The automated workflow builds the source and renders day, night and snow frames in a virtual X11 display via Mesa, verifies framebuffer dimensions, pixel variation and distinct outputs, and publishes PPM images as workflow artifacts.

## Attribution and maintenance

Original work: AIUB Computer Graphics Group 05, May 2026. Repository maintained by Md. Musfiqur Rahman as a contributing team member. This publication does not claim sole authorship or an unverified open-source license.

The source was recovered from the supplied code document and received focused portability and validation fixes. See [source recovery notes](docs/RECOVERY.md).

[Portfolio](https://musfiq53062.github.io/Portfolio/) · [GitHub profile](https://github.com/Musfiq53062)

The web companion also has four one-click atmosphere presets, a visible build identifier, and automatic CPU rendering recovery if GPU context is lost. [Open the northern lights scene](https://musfiq53062.github.io/3D-Nature-Scene/?scene=aurora).
