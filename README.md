# Ride Les Crosets

[Play in your browser](https://chuwyler.github.io/ridelescrosets/)

Explore Les Crosets, Switzerland on skis, snowboard, speed wing or paraglider. Start at Pointe de Ripaille, Chaudron, Croix de Culet, Chavanette or Talabfahrt. Look for the kicker below Cabane de Planachaux, 14 additional hand-modelled landmarks and the full moon at midnight.

## Riding

Use the arrow keys to turn, tuck and brake. Space jumps. On skis or snowboard hold Page Up for repeated 360s or tap Page Down to switch stance. H raises a fist and A calls out “Arr Harr!”

## Local build

Use Node.js 24 and npm. Run `npm ci`, then `npm run build`. Open `dist/index.html` locally in a WebGL 2 browser. Run `npm test` for the five starts on skis and snowboard.

Cabin music is optional. For a local build with your own licensed audio, run `LOCAL_CABIN_AUDIO=/path/to/track.mp3 npm run build` in a POSIX shell. This embeds the file locally and enables proximity playback and dancing. Keep that build private.

## Publishing

Run `npm run pages` and commit the updated docs directory alongside source changes. This command excludes local music. GitHub Pages serves docs on main.

## Credits

Based on [OpenSki](https://github.com/michaelbaeriswyl/OpenSki). See [LICENSE](LICENSE) and [NOTICES.md](NOTICES.md). Terrain and geographic data © swisstopo. Map features © [OpenStreetMap contributors](https://www.openstreetmap.org/copyright) under ODbL. Building models are artistic approximations. This simulation is unsuitable for navigation.
