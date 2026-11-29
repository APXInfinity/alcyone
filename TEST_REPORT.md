# Test report

The existing Alcyone browser suite is the regression baseline. The universe suite exercises cinematic chapter navigation, solar selection and simulation, sky coordinates and boundaries, scene changes, shared object views, viewport overflow and fallback with WebGL disabled.

See the [workflow run history](https://github.com/APXInfinity/alcyone/actions/workflows/browser-smoke.yml) for executed test results. Physical-device performance and compatibility require measurements on actual devices.

The baseline [immersive browser run](https://github.com/APXInfinity/alcyone/actions/runs/46240437014) passed. Its low-quality Solar System scene reported a 16.7 ms average animation interval in desktop and mobile-emulated Chromium on the CI runner. These measurements describe animation scheduling in CI, not hardware GPU throughput.
