# Polashi (পলাশী)

A browser version of Playground Inc.'s hidden-role game Polashi, for 5–10 players and private play with friends. There are no accounts: enter a name, create a room, and share the 4-letter code or link.

- **Frontend:** React + Vite + Tailwind, served as static assets by the Worker.
- **Server:** a Cloudflare Worker with one Durable Object per room (`src/server/room.ts`). It holds the authoritative state and sends each player only what they're allowed to see (`src/shared/view.ts`).
- **Rules:** a pure engine in `src/shared/engine.ts` and `src/shared/rules.ts`, with tests in `tests/`. Internally the Nawab side is `fleet` and the East India Company is `mutiny`.
- **Names:** every character name and on-screen term is in `src/shared/theme.ts`.

## Run locally

```bash
npm install
npm run dev
```

Open http://localhost:5173. To fill seats with bots while you play one seat yourself:

```bash
npm run bots -- --room ABCD --n 5
```

Replace `ABCD` with the code your browser shows. For a fully automatic game, add `--create --start --exit` and use a new code.

```bash
npm test
```

## Deploy (Cloudflare, free tier)

```bash
npx wrangler login
```

```bash
npm run deploy
```

The game is then live at `https://polashi.<your-subdomain>.workers.dev`.

## Rules summary

- **Factions:** Nawab (green) against the East India Company (red). The split and team sizes follow the rulebook's Appendix A tables.
- **Characters:** every game has the 5-player set: Nawab Siraj-ud-Daulah, Mir Madan and Mohan Lal (Nawab), plus Mir Jafor and Ghoseti Begum (EIC). Each extra player adds a character at random from Lutfunnisa Begum, Sinfray and Debshi (Nawab) or Rai Durlabh and Omichand (EIC), keeping the faction split. At 10 players all ten characters are in.
- **Information:** EIC players see each other and which one is Omichand. Omichand sees nobody. Mir Madan sees the EIC except Rai Durlabh. Mohan Lal sees Mir Madan and Ghoseti Begum without knowing which is which.
- **Chapters:** the captain proposes a team and everyone votes. A team needs a strict majority, so a tie rejects it. After a rejected team or a finished chapter, the next player becomes captain. Team members secretly play Success or Betrayal, and Nawabs can only play Success. Any Betrayal wins the chapter for the EIC, except Chapter 4 with 7+ players, which needs two (a host toggle).
- **End:** three EIC chapters and the Company wins. Three Nawab chapters and Mir Jafor names one player: if it's Mir Madan, the Company wins anyway.
- **Guptochor** (optional): it goes to the Chapter 2 captain. From Chapter 3 on, the holder privately checks one player's side, then passes the Guptochor to that player. You can't check yourself or a previous holder.
