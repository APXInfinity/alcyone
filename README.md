# Alcyone

A static GitHub Pages exhibit about Alcyone and the Seven Sisters. Serve the checkout with `python -m http.server 8000` and open `http://localhost:8000` for development.

- `index.html` preserves the original essay and defines the exhibit markup and Three.js import map.
- `pleiades.mjs` owns the catalogue, source-coordinate projection, accessible star picker, modes and tour.
- `cluster.mjs` renders the scene with Three.js 0.179.1 and OrbitControls from jsDelivr. It loads when the exhibit approaches the viewport or the visitor selects Enable 3D.
- `pleiades.css` styles the exhibit and its responsive layout.

The fallback keeps the sky map and star details available without WebGL or the CDN. Standard buttons provide keyboard access to all star facts. The guided tour runs only when started and stops on manual selection, orbit interaction or backgrounding the tab.

J2000 right ascension and declination set the front-view geometry. Depth values are artistic, and the scale of star markers and nebula is illustrative. The 445-light-year figure describes the cluster, not any individual star. References are linked beneath the exhibit. See also [SEDS cluster objects](https://messier.seds.org/more/m045_tab.html) for spectral classifications and [NASA's Merope image](https://science.nasa.gov/image-detail/interstellar_cloud_in_pleiades/) for the reflection nebula.
