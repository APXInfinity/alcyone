# Development status

Baseline before this work: dc44ec60d5647032bd82757bdf356d4509f30281. The static Alcyone page, field guide, Pleiades 3D exhibit, sky finder and cards were deployed and verified. Existing tests use desktop and mobile-emulated Chromium.

The Immersive Universe uses the existing Three.js version, native scroll, OrbitControls and plain JavaScript. The reference portfolio's React, R3F, Drei, GSAP and Lenis stack suits its bespoke models and timeline. Alcyone's small procedural scenes do not require the added runtime or model pipeline. The reference code and artwork are not included.

The opening observatory leads to planetary orbits, Pleiades, an observer-dependent sky and deep-space displays. Explorer, cinematic and planetarium controls share one state and render target. Boundary polygons are credited to d3-celestial.
