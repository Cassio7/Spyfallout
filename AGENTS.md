# AGENTS.md

Spyfallout is a single-page, fully client-side party game (Astro 7 + one React island + Tailwind 4). The site is built statically; there is no backend, storage, or network call. Keep it that way: all game state lives in React state for the lifetime of the tab.

See `README.md` for the run commands and project layout.

## Conventions

- **UI copy is Italian** (buttons, labels, error messages, location and role names). Code identifiers are English; existing comments are Italian, either language is fine for new ones.
- **Game logic is pure.** `createGame` and `startRound` in `src/lib/game/gameLogic.ts` take a `GameState` and return a new one, never mutating the input. Keep randomness and rules there; keep `src/components/Welcome.tsx` to UI and state wiring.
- **Import with the `@/` alias** (maps to `src/`), as the existing files do.
- **Tailwind is v4**: configured via `@import "tailwindcss"` in `src/styles/global.css` and the Vite plugin; there is no `tailwind.config.*`. Use v4 syntax, e.g. opacity modifiers like `bg-black/75`.
- **Locations** live in `src/lib/data/locations.ts`. Every non-spy player gets a distinct role until the pool runs out; after that only `isRepeatable: true` roles are reused. Give each location at least one repeatable role.
- **Spies**: `startRound` always leaves at least one non-spy, and every player has the same chance of being a spy.
## Verifying a change

There are no tests or linter. A change is done when:

1. `npm run build` completes without errors, and
2. for gameplay or UI changes, you have played a game in `npm run dev` (http://localhost:4321): start a game, run a round, reveal each player's role, and confirm the change behaves as intended, including on a phone-width viewport.

## Commits

Conventional Commits (`feat:`, `fix:`, `docs:`, `build(deps):`, …), imperative and lowercase.
