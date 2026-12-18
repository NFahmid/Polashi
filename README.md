# Polashi (পলাশী)

A free, browser-based version of **Polashi**, the hidden-role game set during the Battle of Polashi (Plassey) in 1757. Play with 5–10 friends on any phone or laptop. Nobody needs an account or an app: one person creates a room and shares the link.

**[▶ Play now: polashi.pouulashi.workers.dev](https://polashi.pouulashi.workers.dev)**

https://github.com/user-attachments/assets/fdf3e268-c76c-4d39-9fc6-1920b48a1821

<sub>How to play in 45 seconds (sound on). The paintings in the video are public-domain works from the period, via Wikimedia Commons: James Rennell's map of Bengal (1776), a plan of the Battle of Plassey (c. 1760), Francis Hayman's *Robert Clive and Mir Jafar* (c. 1760), a Murshidabad court painting (1748), Nathaniel Dance's portrait of Clive, and Robert Dodd's East Indiaman (1787).</sub>

> Unofficial fan project for private, non-commercial play. It isn't affiliated with or endorsed by Playground Inc., the publisher of the board game. The in-game artwork is original.

---

## Contents

- [Features](#features)
- [How to play](#how-to-play)
- [Characters](#characters)
- [Rules](#rules)
- [Getting started](#getting-started)
- [Deploying your own copy](#deploying-your-own-copy)
- [Project structure](#project-structure)
- [Customising](#customising)
- [Contributing](#contributing)

---

## Features

- **No sign-up.** Enter a name, create a room, and share a 4-letter code or link.
- **Real-time play.** Every player's screen updates within moments of each move.
- **Private information stays private.** The server sends each player only what their character is allowed to know.
- **Reconnects automatically.** Reloading the page or losing signal puts you back in your seat.
- **Made for phones.** The layout is built for portrait screens and also works on desktop.
- **Briefing at the start.** Each player sees their goal, which characters are in the game, and what each one can see.
- **Campaign map.** The five chapters follow the 1757 route from Kolkata to Murshidabad.
- **Cheap to host.** It runs on Cloudflare's free tier.

## How to play

1. **Create a room.** Enter your name and tap **Create a room**.
2. **Invite friends.** Share the invite link, or read out the 4-letter room code.
3. **Pick the rules.** The host can turn on the optional rules, then taps **Start game** once 5–10 players have joined.
4. **See your character.** Tap your card to reveal it privately, read the briefing, then tap **I'm ready**.
5. **Play the chapters.** Each chapter, the captain proposes a team and everyone votes. Team members then secretly play **Success** or **Betrayal**.
6. **Win.** The first side to win three chapters wins. If that's the Nawabs, Mir Jafor gets one last chance to steal the game.

Talk it out over a voice call or around a table. The app has no chat on purpose.

## Characters

Every game has the same five core characters. Each extra player adds one more, picked at random, while keeping the correct balance between the two sides.

| Character | Side | In play | What they know |
|---|---|---|---|
| Nawab Siraj-ud-Daulah | Nawab | Always | Nothing secret |
| Mir Madan | Nawab | Always | Every EIC player except Rai Durlabh. Mir Jafor's final target. |
| Mohan Lal | Nawab | Always | Mir Madan and Ghoseti Begum, but not which is which |
| Lutfunnisa Begum | Nawab | 6+ players | Nothing secret |
| Sinfray | Nawab | 6+ players | Nothing secret |
| Debshi | Nawab | 6+ players | Nothing secret |
| Mir Jafor | East India Company | Always | The other EIC players. Makes the final guess. |
| Ghoseti Begum | East India Company | Always | The other EIC players. Looks like Mir Madan to Mohan Lal. |
| Rai Durlabh | East India Company | 7+ players | The other EIC players. Hidden from Mir Madan. |
| Omichand | East India Company | 7+ players | Nobody, but the other EIC players know him |

**Team sizes per player count**

| Players | Nawab | EIC | Chapter 1 | Chapter 2 | Chapter 3 | Chapter 4 | Chapter 5 |
|---|---|---|---|---|---|---|---|
| 5 | 3 | 2 | 2 | 3 | 2 | 3 | 3 |
| 6 | 4 | 2 | 2 | 3 | 4 | 3 | 4 |
| 7 | 4 | 3 | 2 | 3 | 3 | 4\* | 4 |
| 8 | 5 | 3 | 3 | 4 | 4 | 5\* | 5 |
| 9 | 6 | 3 | 3 | 4 | 4 | 5\* | 5 |
| 10 | 6 | 4 | 3 | 4 | 4 | 5\* | 5 |

\* The EIC needs two Betrayals to win this chapter (optional rule, on by default).

## Rules

- **Captain:** a random player is captain first. Captaincy passes to the next player after every chapter and after every rejected team.
- **Team vote:** everyone votes at the same time. A team needs a strict majority to go ahead, so a tie means rejection.
- **Chapter:** team members secretly choose a card. Nawab players can only play **Success**; EIC players can play either. The cards are shuffled, so only the totals are shown. A single Betrayal wins the chapter for the EIC.
- **End of game:**
  - Three EIC chapter wins: the East India Company wins.
  - Three Nawab chapter wins: Mir Jafor names one player. If that player is Mir Madan, the Company wins anyway. Otherwise, the Nawabs win.
- **Guptochor (optional):** the captain of the Chapter 2 team receives the Guptochor. After Chapters 2, 3 and 4, the holder privately checks one player's side, then passes the Guptochor to that player. You can't check yourself or a previous holder.

## Getting started

### Requirements

- [Node.js](https://nodejs.org/) 20 or newer
- npm, which comes with Node.js

### Run locally

```bash
git clone https://github.com/NFahmid/Polashi.git
```

```bash
cd Polashi
```

```bash
npm install
```

```bash
npm run dev
```

Open http://localhost:5173. To try it with several players, open the room link in more browser tabs, using private windows so each tab gets its own seat. You can also use the bot script below.

### Test with bots

Bots join a room and play on their own. They vote, pick teams and play cards at random.

```bash
npm run bots -- --room ABCD --n 5
```

| Option | Description |
|---|---|
| `--room CODE` | The room to join (required) |
| `--n 5` | How many bots to add |
| `--create` | The first bot creates the room |
| `--start` | Start the game once every bot has joined |
| `--exit` | Quit when the game ends |
| `--settings spyglass` | Turn on optional rules (comma-separated) |
| `--host example.workers.dev` | Play against a deployed copy instead of `localhost:5173` |

### Available scripts

| Command | What it does |
|---|---|
| `npm run dev` | Start the local development server |
| `npm test` | Run the rules test suite |
| `npm run typecheck` | Check the TypeScript types |
| `npm run build` | Build for production |
| `npm run deploy` | Build and deploy to Cloudflare |
| `npm run bots` | Add bot players to a room |

## Deploying your own copy

The game runs on [Cloudflare Workers](https://workers.cloudflare.com/) with Durable Objects, which the free plan includes.

1. Create a free Cloudflare account.
2. Log in from the project folder:

   ```bash
   npx wrangler login
   ```

3. Deploy:

   ```bash
   npm run deploy
   ```

The first time you deploy, Wrangler asks you to pick a `workers.dev` subdomain. After that, the game is live at `https://polashi.<your-subdomain>.workers.dev`. Run `npm run deploy` again whenever you make changes; the link stays the same.

## Project structure

```
src/
  shared/        Rules engine and types, used by both server and client
    rules.ts       Faction split, team sizes, character list
    engine.ts      Game state machine (every move goes through here)
    view.ts        Decides what each player may see
    theme.ts       All names and on-screen text
  server/        Cloudflare Worker and the Room Durable Object
  client/        React app: screens, components, styles
tests/           Rules and privacy tests (Vitest)
scripts/bots.ts  Bot players for testing
```

**How it works.** Each room is one [Durable Object](https://developers.cloudflare.com/durable-objects/), which keeps the game state and a WebSocket connection to every player. Players send actions such as "vote yes". The server checks each action against the rules, updates the state, and sends every player their own filtered view. Secret information never reaches a browser that shouldn't have it.

**Tech stack:** TypeScript, React, Vite, Tailwind CSS, Cloudflare Workers, Durable Objects, PartyServer, Vitest.

## Customising

- **Names and text:** every character name, description and on-screen term is in [`src/shared/theme.ts`](src/shared/theme.ts).
- **Colours and fonts:** the theme tokens are at the top of [`src/client/index.css`](src/client/index.css).
- **Character emblems:** the seals are inline SVG in [`src/client/components/Seal.tsx`](src/client/components/Seal.tsx).
- **Rules tables:** player counts, team sizes and characters are in [`src/shared/rules.ts`](src/shared/rules.ts).

Inside the code, the Nawab side is called `fleet` and the East India Company is called `mutiny`. Only `theme.ts` maps these to the names players see.

## Contributing

Issues and pull requests are welcome. Before you open a pull request, run:

```bash
npm test
```

```bash
npm run typecheck
```
