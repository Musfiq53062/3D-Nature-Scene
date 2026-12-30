# 3D Nature Scene with Dynamic Weather & Day-Night Cycle

[![Build and render](https://github.com/Musfiq53062/3D-Nature-Scene/actions/workflows/ci.yml/badge.svg)](https://github.com/Musfiq53062/3D-Nature-Scene/actions/workflows/ci.yml)

Interactive outdoor 3D graphics scene built with **C++17, OpenGL 3.3 Core, GLFW, GLEW, GLM and GLSL**. Developed as an AIUB computer graphics group coursework project (Spring 2025–26, Group 05), with Md. Musfiqur Rahman as a team member. This repository restores the supplied group source into a reproducible buildable project. Source publication has been authorized; private student records and reports are excluded.

[**Open live 3D browser demo ↗**](https://musfiq53062.github.io/3D-Nature-Scene/)

The live site uses an **original-source WebAssembly port**, built directly from `src/main.cpp`. The native OpenGL source, geometry, shader math, and desktop build remain unchanged; the web-specific build adapts the API and event loop to WebGL 2. On devices without WebGL 2, the demo displays actual native executable captures, not an alternate landscape.

> **Recommended for the best visual experience:** Run the original C++/OpenGL application directly on your own PC rather than relying solely on the browser demo. The native application provides the full real-time scene, rendering effects, animations and interactive camera controls without browser graphics limitations.
>
> **Recommended software and platforms:** On Windows, use Microsoft Visual Studio with the Desktop development with C++ workload and CMake, or Visual Studio Code configured with a C++17 compiler (MSVC or MinGW-w64) and CMake. On Ubuntu/Linux, use GCC (g++) and CMake. Install the GLFW, GLEW and GLM development libraries and use an up-to-date graphics driver supporting OpenGL 3.3 Core or newer. Follow the [native build instructions](#build) below. A GPU supporting hardware-accelerated OpenGL is recommended for smoother rendering.

## Browser development

See [the original-source port instructions](demo/native/README.md). The earlier independent Three.js adaptation is retained separately in `demo/` for history, not deployed as the original project. GitHub Actions validates the native and browser builds and automatically publishes the original-source viewer.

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
