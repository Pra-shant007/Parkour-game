# Delhi Dash

Open **index.html** in a WebGL 2 browser to play offline. Keep the JavaScript bundles beside the HTML file. Press **G** to switch between High and Lite graphics.

![Old Delhi gameplay](runner.png)

Follow the mint marker through seven missions. Move with WASD, drag to look around, hold Shift to sprint, press Space twice for a double jump, and hold E beside walls or striped poles to climb. In the air, use F for a front flip, B for a backflip or X for a corkscrew. Use 1–5 to change outfits, R to retry and P to pause.

## Development

Run `npm ci` to install the pinned Three.js dependency. Run `node test3d.cjs` to check traversal, missions, animations and cloth. See [rendering notes](rendering.md) for asset sources and build steps.

The original 2D version is available in [classic.html](classic.html).
