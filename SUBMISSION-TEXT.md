# Longtail Guard — Superteam Earn submission text (paste-ready)

Track: Long Tail: AI Agents with CoinGecko Data
Deadline: 15 Dec 2026 23:59 UTC (16 Dec 2026 06:59 WIB)

## Link to Your Submission
```
https://corruptors.github.io/longtail-guard/
```

## Tweet Link
```
[post the X draft below with docs/demo.mp4 attached, paste tweet link]
```

## Public GitHub repository
```
https://github.com/corruptors/longtail-guard
```

## Demo video (up to 3 minutes)
```
[upload docs/demo.mp4 (63s, portrait) to YouTube/Loom/X, paste public link]
```
Repo copy: https://github.com/corruptors/longtail-guard/blob/main/docs/demo.mp4

## Project name and one-line pitch
```
Longtail Guard — paste any ticker or Solana mint, get a grounded due-diligence memo in chat in 5 seconds.
```

## What role does CoinGecko API play in your project?
```
CoinGecko onchain data is the core of the agent. Any ticker or token name is resolved live through CoinGecko/GeckoTerminal pool search on Solana (deepest exact-match pool wins over copycats), then token info (mint/freeze authority, holder distribution, logo) and deepest-pool data (liquidity, 24h volume, price, pool age) drive a transparent 0-100 safety score with plain-language red flags. Every memo is attributed "Data by CoinGecko" and links back to GeckoTerminal to verify. No API key ships in the frontend or repo: live data uses CoinGecko's public GeckoTerminal onchain API, with an optional server-side proxy for an Analyst key.
```

## How does your app use Solana?
```
Every check runs on Solana mainnet onchain data: token security (mint/freeze authority), holder concentration, and DEX pool liquidity for any Solana mint. The agent also monitors watched Solana tokens and flags liquidity drops, authority changes, and score moves on re-check. Verify links go to GeckoTerminal and Solscan.
```

## Team members' X handles
```
@damaidams
```

## Any feedback on building with CoinGecko API?
```
The onchain token-info, pools, and pool-search endpoints made a grounded due-diligence agent possible: security fields, holder distribution, and logos in one place, and search that resolves any ticker to the deepest Solana pool. Two friction points: public GeckoTerminal rate limits from mobile IPs caused intermittent fallbacks, and keeping an Analyst key out of a client app needs a proxy, so a documented mobile/web proxy pattern or higher public limits for hackathons would help. Attribution guidance was clear.
```

## Anything Else?
```
Longtail Guard is a chat agent with three commands: "Check GTA6" (any ticker, name, or mint -> grounded memo), "Compare BONK vs WIF" (head-to-head cards plus agent verdict), and "Watch SKR" (watchlist monitoring with change alerts). Every number is fetched live at ask time and traceable to its source; if CoinGecko is unreachable from the client, price/liquidity fall back to DexScreener/Jupiter and the memo says so — never mock data labelled live. Scoring engine is shared with TailCheck, my Seeker track entry. Built solo by Damai Darmawan. Not financial advice.
Live demo: https://corruptors.github.io/longtail-guard/
Repo: https://github.com/corruptors/longtail-guard
Demo video (63s): docs/demo.mp4 in repo
```

## X post draft (attach docs/demo.mp4)
```
Longtail Guard is live 🛡️

Paste any ticker or Solana mint. Get a grounded due-diligence memo in chat in 5 seconds.

Check GTA6. Compare BONK vs WIF. Watch SKR.

Built with @coingecko onchain data for the @SuperteamEarn Long Tail AI Agents track: mint/freeze authority, liquidity, holders, pool age → 0–100 safety score, every number traceable.

Try it: https://corruptors.github.io/longtail-guard/
Repo: https://github.com/corruptors/longtail-guard

#Solana #CoinGecko #Superteam #LongTail #LongtailGuard #AIAgents #Web3
```
