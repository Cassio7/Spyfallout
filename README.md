# Spyfallout

A Spyfall-inspired party game rebuilt from scratch with Astro, React and TypeScript.

The goal is a simple, fast, fully client-side game you can play immediately: no accounts, no server, no database. Players enter their names on one device, pass it around to see their role, and play. Nothing is stored, nothing persists.

## How the game works

At the start of each round:

- Every player receives the same secret location and a role tied to that location
- One or more players are spies and do not know the location

Through turn-based questions and answers, players try to identify the spy, while the spy tries to guess the location without being discovered.

In the app:

1. Choose the number of players (2–10) and spies, enter every name and press **Inizia partita**.
2. Press **Avvia il round 1** to draw a location and assign roles.
3. Each player taps their own name, checks it is their card, taps **Gira la carta** to see location and role, then **Fatto, passa il telefono** and hands the device on. A card counts as seen only once it has been flipped, and each card can be flipped only once per round. Spy and non-spy cards look the same, so a glance from across the table gives nothing away.
4. Once everyone has seen their card, the **Presentatevi** step starts: going clockwise from the player the app names (a different one each round), everyone says one thing about their role without naming the location. Press **Tutti hanno parlato** when the last player has spoken.
5. Set the question time (1–15 minutes, 5 by default) and press **Avvia il timer**. Players take turns asking each other questions; the timer can be paused or reset. When it runs out the phone beeps and vibrates, and the group votes out loud on who the spy is (the vote happens in real life, not in the app).
6. Press **Nuovo round** for the next round. Locations are not repeated until every location has been played.

## Running the project

Requirements: Node.js 22.23.4 or newer (Astro 7 requirement) and npm.

```bash
npm install
```

```bash
npm run dev
```

The dev server runs at <http://localhost:4321>. To test from a phone on the same Wi-Fi network, expose it on your LAN:

```bash
npm run dev -- --host
```

### Production build

```bash
npm run build
```

```bash
npm run preview
```

`npm run build` writes a fully static site to `dist/`, which can be deployed to any static host (GitHub Pages, Netlify, Vercel, Cloudflare Pages, …). `npm run preview` serves that build locally.

### Scripts

| Command           | What it does                             |
| ----------------- | ---------------------------------------- |
| `npm run dev`     | Start the dev server with hot reload     |
| `npm run build`   | Build the static site into `dist/`       |
| `npm run preview` | Serve the production build locally       |
| `npm run astro`   | Run the Astro CLI (`npm run astro -- …`) |

## Project structure

```
src/
├── components/
│   ├── Welcome.tsx          # Game UI: setup, rounds, role cards (React island)
│   ├── QuestionTimer.tsx    # Countdown for the question phase
│   └── controls.tsx         # Shared stepper and arrow
├── layouts/Layout.astro     # Page shell and navbar
├── lib/
│   ├── data/locations.ts    # Locations and their roles
│   ├── game/gameLogic.ts    # createGame / startRound (pure functions)
│   └── types.ts             # Player, Job, Location, GameState
├── pages/index.astro        # Single page that mounts the game
└── styles/global.css        # Tailwind entry point
public/                      # Logo and favicon
```

## Adding a location

Add an entry to `LOCATIONS` in `src/lib/data/locations.ts`:

```ts
{
  name: "Pizzeria",
  jobs: [
    { name: "Pizzaiolo", isRepeatable: false },
    { name: "Cameriere", isRepeatable: true },
    { name: "Cliente", isRepeatable: true },
  ],
},
```

Each non-spy player gets a distinct role while unused roles remain. Once they run out, roles marked `isRepeatable: true` are handed out again, so give every location at least one repeatable role to support large groups.

## Design choices

- Fully client-side logic, statically built
- No backend, no database, no sessions
- Game state exists only in memory
- Locations are never repeated within the same game until all have been used
- Custom, meme-oriented locations and roles

## Tech stack

- [Astro](https://astro.build) 7
- [React](https://react.dev) 19
- TypeScript
- [Tailwind CSS](https://tailwindcss.com) 4
- Mona Sans and Geist Mono, self-hosted through Fontsource (no font requests to third parties)

## Disclaimer

This project is not affiliated with the original Spyfall game.
It is intended for personal use, experimentation, and entertainment only.
