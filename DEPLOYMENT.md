# Deployment

GitHub Pages publishes from main. Open a PR and run the Browser smoke tests before merging. The viewer lives under /alcyone/universe.html and uses relative asset paths. Serve the repository with `python -m http.server 8000` for a local preview.

After merge, inspect the Pages deployment job and visit the homepage and universe page. Check the canvas, a celestial selection and the linked classic exhibit.

If a release is defective, revert its merge commit through a new PR. The baseline before the immersive universe work is dc44ec60d5647032bd82757bdf356d4509f30281.
