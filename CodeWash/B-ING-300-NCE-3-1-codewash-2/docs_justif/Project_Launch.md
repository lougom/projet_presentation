# CodeWash (Level-Up RPG)

> First description of the project. The up-to-date instructions are in the [README](../README.md).

CodeWash is an educational role-playing game with a pixel/Minecraft style. The player earns experience in several skills (reading, math, writing, cleaning, memory, patterns), fights mobs, and unlocks badges, achievements and cosmetics.

The application runs in the browser and can also be packaged as a desktop application (portable Windows executable) using Electron.

## Screenshots

![Screenshot 1](../CodeWashGame/screenshots/image1.png)
![Screenshot 2](../CodeWashGame/screenshots/image2.png)
![Screenshot 3](../CodeWashGame/screenshots/image3.png)

## Features

- **6 skills**: Reading, Math, Writing, Cleaning, Memory, Patterns
- **Read aloud** with speech recognition (Web Speech API), see [MICROPHONE_FEATURE.md](../CodeWashGame/docs/MICROPHONE_FEATURE.md)
- **Mobs**: friendly, hostile and boss mobs, plus axolotls in several colors
- Progression **badges** (Wood, Stone, Iron, Gold, Diamond, Emerald, Netherite, Obsidian, Legendary)
- **Achievements**, themes and customizable cosmetics
- **Parental check** for sensitive actions, bug reporting, progress reset
- **Desktop version** via Electron

## Technologies

- [React 19](https://react.dev/)
- [Vite](https://vitejs.dev/)
- [Tailwind CSS 4](https://tailwindcss.com/)
- [Electron](https://www.electronjs.org/) and electron-builder
- [lucide-react](https://lucide.dev/) for icons
- ESLint

## Requirements

- [Node.js](https://nodejs.org/) 22.12 or newer
- npm

## Installation and usage

The project is located in the `CodeWashGame` folder.

```bash
cd CodeWashGame
npm install
```

| Command                 | Description                                           |
| ----------------------- | ----------------------------------------------------- |
| `npm run dev`           | Runs the game in the browser (Vite dev server)        |
| `npm run build`         | Builds the production version into `dist/`            |
| `npm run preview`       | Previews the production build                         |
| `npm test`              | Runs the tests                                        |
| `npm run test:coverage` | Tests and coverage of the code changed since `main`   |
| `npm run check`         | Lint, build and coverage, as in the CI                |
| `npm run lint`          | Checks the code with ESLint                           |
| `npm run electron:dev`  | Builds, then launches the desktop application         |
| `npm run electron:build`| Builds, then generates the executable with electron-builder |

## Project structure

```
CodeWashGame/
├── electron/            # Electron entry point (main.cjs)
├── docs/                # Feature documentation
├── public/assets/       # Images, sounds, mobs, badges, themes
├── screenshots/         # Screenshots
├── src/
│   ├── App.jsx          # Main game component
│   ├── components/
│   │   ├── drawers/     # Side menus (menu, settings, cosmetics)
│   │   ├── modals/      # Modal windows (bug report, reset)
│   │   ├── profile/     # Profile card
│   │   ├── skills/      # Skill cards
│   │   └── ui/          # Reusable UI elements
│   ├── constants/       # Game data (assets, achievements, mobs)
│   └── utils/           # Utility functions (sounds, achievements, mob display)
└── scripts/             # CI tools and measurements
```

The CI workflows are in `.github/workflows/`, at the root of the repository.

## Building the Windows executable

The GitHub Actions workflow [build-exe.yml](../.github/workflows/build-exe.yml) builds the portable Windows executable when started by hand (`workflow_dispatch`), and publishes a release when a tag `v*` is pushed. The resulting artifact is named `LevelUpRPG-Windows-Portable`.

To build it locally:

```bash
cd CodeWashGame
npm run electron:build
```

## Contributing

1. Update `main`: `git checkout main && git pull`
2. Create a branch: `feat/...`, `fix/...`, `docs/...` or `chore/...`
3. Write clear commits (`feat: ...`, `fix: ...`, `docs: ...`)
4. Open a Pull Request to `main`
