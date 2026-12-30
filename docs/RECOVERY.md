# Source recovery and portability

The source is recovered from the team's supplied Code.pdf, not from an original Git checkout. PDF text extraction sometimes combines or wraps statements; whitespace was normalized. The original coursework was submitted in May 2026. The team is credited as a group; no original report, student identifiers or assessment files are included.

Targeted maintenance changes:
- Portable C++17 CMake setup, windowed mode, framebuffer-size projection and bounded capture mode.
- Fail-fast GLSL compile/link diagnostics and corrected mountain-to-terrain shader varying.
- Consistent CPU terrain geometry, corrected normal transforms, aligned sun direction, well-defined smoothstep and visible procedural cloud blending.
- Corrected bird vertex count, camera zoom/time-speed ranges and snow initial value.
- Removed duplicate water draw; initialized missing mountain lighting uniforms.
- Added deterministic-weather/time framebuffer checks with Mesa software rendering.
- Original shaders, meshes, weather/particle logic and scene architecture retained; no claim that the recovered file is byte-identical to the original project source.

This is an educational desktop application. No real meteorological data, physical weather model, benchmark, or production game-engine capability is implied. Not all original controls or scene features are independently exercised by screenshot checks. No browser port is included.
