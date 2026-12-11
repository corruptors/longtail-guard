# Longtail Guard

**Paste a ticker or Solana mint. Get a grounded due-diligence memo in chat.**

Long Tail hackathon entry — **AI Agents track** (Superteam Earn × CoinGecko). Deadline 15 Dec 2026 23:59 UTC.

**Live demo:** https://corruptors.github.io/longtail-guard/ · **Repo:** https://github.com/corruptors/longtail-guard · **Demo video (63s):** [docs/demo.mp4](docs/demo.mp4)

Longtail Guard is a token due-diligence agent for Solana long-tail tokens. Ask `Check TRUMP` (any ticker or token name — resolved live through CoinGecko/GeckoTerminal pool search on Solana, deepest exact-match pool wins over copycats), `Compare BONK vs WIF` for a head-to-head (two cards: score, liquidity, holders, authorities + agent verdict), `Watch SKR`, or paste any mint address: the agent fetches live CoinGecko onchain data, runs the transparent TailCheck scoring engine (reused from [tailcheck-seeker](https://github.com/corruptors/tailcheck-seeker), the Seeker app), and writes a short memo where every number is traceable to its source — no invented figures.

## What it does
- **Chat due diligence** — any ticker, token name or mint in, 0–100 safety score + plain-language red flags out
- **CoinGecko at the core** — token info (mint/freeze authority, holder distribution, logo), deepest-pool liquidity, 24h volume, price, pool age; attributed in every memo ("Data by CoinGecko")
- **Watchlist monitoring** — `Watch SKR` saves a token; re-check flags liquidity drops >30%, authority changes, and score moves ≥10
- **Verify links** — every memo links to GeckoTerminal (CoinGecko) and Solscan
- **Labelled fallbacks** — if CoinGecko is unreachable from the client, DexScreener/Jupiter refresh price/liquidity and the memo says so; never mock data labelled live

## Run it
```bash
npm start          # http://localhost:8787
npm test           # unit tests
npm run live       # live endpoint test: TRUMP search + SOL, BONK, SKR memos
```
No build step, no dependencies. `index.html` + `src/agent.mjs` run as-is on any static host.

## API key safety
No CoinGecko key ships in the frontend or repo. Live data uses CoinGecko's public GeckoTerminal onchain API. For Analyst-plan capacity, `server.mjs` proxies `/api/coingecko/*` and injects `COINGECKO_API_KEY` server-side only (see `.env.example`).

## CoinGecko endpoints used
- `GET /search/pools?query={ticker}&network=solana&include=base_token,quote_token` — any-ticker/name resolution to a Solana mint
- `GET /networks/solana/tokens/{address}/info` — security, holders, identity
- `GET /networks/solana/tokens/{address}/pools` — deepest pool liquidity/volume/age
- `GET /networks/solana/tokens/{address}` — identity fallback

## Architecture
`src/agent.mjs` (resolve → fetch → memo → watch-diff) · `src/verdict.mjs` (scoring engine shared with TailCheck Seeker) · `index.html` (chat UI) · `server.mjs` (static + optional key proxy).

Built by Damai Darmawan. Not financial advice.
