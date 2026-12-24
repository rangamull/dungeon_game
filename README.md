# Dungeon Depth Delver

Turn-based dungeon-crawler roguelike demo in React. No backend; the run is saved in the browser's `localStorage`.

## Setup

Needs Node 20.19+ or 22.12+.

```bash
npm install
npm run dev
```

Open the address Vite prints (normally http://localhost:5173). In development, the title screen also has buttons to start at a later tier.

## Commands

| Command           | Does                                                      |
| ----------------- | --------------------------------------------------------- |
| `npm run dev`     | Start the development server                              |
| `npm test`        | Run the rules tests                                       |
| `npm run build`   | Build the static site into `dist/`                        |
| `npm run preview` | Serve the built site                                      |
| `npm run sim`     | Simulate many runs and report win rates                   |
| `npm run lint`    | Lint and format with Biome (rewrites files where it can)  |
