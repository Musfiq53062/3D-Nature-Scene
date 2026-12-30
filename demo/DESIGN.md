# Browser companion design

The native C++/GLSL source and CMake workflow are intentionally separate and remain intact. The browser version is an original adaptation using the same project concepts, not a claim of a byte-identical Emscripten port.

Design and engineering references reviewed:
- [Three.js terrain and fog example](https://threejs.org/examples/webgl_geometry_terrain.html): clear landscape framing and depth cues.
- [Three.js ocean shader](https://threejs.org/examples/webgl_shaders_ocean.html) and [sky/sun shader](https://threejs.org/examples/webgl_shaders_sky.html): procedural animated water and sky as core environmental effects.
- [Three.js OrbitControls documentation](https://threejs.org/docs/pages/OrbitControls.html): constrained camera orbit, target and zoom.
- [Three.js rendering on demand](https://threejs.org/manual/pages/rendering-on-demand.html): avoid unnecessary draws when motion is paused.
- [MDN WebGL best practices](https://developer.mozilla.org/en-US/docs/Web/API/WebGL_API/WebGL_best_practices): responsive canvas sizing, controlled pixel ratio and efficient rendering.

The browser uses independently implemented shaders, deterministic procedural terrain, instanced tree meshes, a CPU-rendered perspective fallback, four curated viewpoints, orbit/zoom and quality settings. An optional camera tour and snapshot export make the demo suitable for recruiter review. Reduced-motion preference is respected, animation pauses when the tab is hidden, and no external runtime CDN or private data is required.

These are design references, not copied artwork or code. Three.js is a pinned MIT-licensed dependency and the license is included in the deployment artifact.

The four director's-pick scenes provide a single-click visual showcase, with `?scene=alpine`, `?scene=golden`, `?scene=aurora` or `?scene=winter` deep links. The footer identifies the deployed asset build. GPU context loss falls back to the software renderer in-place, following [MDN's context-loss guidance](https://developer.mozilla.org/en-US/docs/Web/API/HTMLCanvasElement/webglcontextlost_event). GitHub Pages can temporarily serve a cached entry document; each build uses a versioned asset directory and the displayed build hash makes freshness visible.
