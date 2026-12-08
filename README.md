# Copperloop Tramways — T3 Line Simulator

A browser-based, interactive Three.js tram-line simulator for the fictional Copperloop T3. Operate an articulated tram around a three-station loop, switch between automatic and manual driving, manage speed and dwell time, and explore the procedural city with configurable cameras, lighting, haze, passenger flow, and sound.

## Project links

- **Live simulator:** https://mtsletterbox.github.io/t3-tram-line/
- **Public GitHub repository:** https://github.com/mtsletterbox/t3-tram-line

## Run locally

Open `index.html` in a modern browser with WebGL and an internet connection. Three.js and its add-ons are loaded from jsDelivr CDN. If your browser restricts ES modules for local files, serve this directory with a simple static web server (for example, `python3 -m http.server 8000`) and open `http://localhost:8000`.

## Controls

- Drag to orbit; scroll or pinch to zoom.
- Space: pause or resume.
- M: switch between automatic and manual driving.
- D: open or close doors.
- Hold B: brake; use the arrow keys for throttle in manual mode.
- Keys 1–4: switch camera views; H: open help.

## Files

- `index.html` — GitHub Pages entry point.
- `tram_line.html` — original project file, preserved unchanged.
