// Longtail Guard core — grounded due-diligence memos from CoinGecko
// onchain data (GeckoTerminal public API; optional server proxy injects an
// Analyst key server-side, never in the frontend). DexScreener/Jupiter are
// labelled fallbacks for price/liquidity only when CoinGecko is unreachable
// from the visitor's browser (mobile IP rate limits / Cloudflare).
import { scoreToken, breakdownToken, isSolanaAddress } from './verdict.mjs?v=20261211c';

export const TICKERS = {
  SOL: 'So11111111111111111111111111111111111111112',
  USDC: 'EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v',
  BONK: 'DezXAZ8z7PnrnRJjz3wXBoRgixCa6xjnB7YaB1pPB263',
  WIF: 'EKpQGSJtjMFqKZ9KQanSqYXRcF8fBopzLHYxdM65zcjm',
  POPCAT: '7GCihgDB8fe6KNjn2MYtkzZcRjQy3t9GHdC8uHYmW2hr',
  SKR: 'SKRbvo6Gf7GondiT3BbTfuRDPqLWei4j2Qy2NPGZhW3',
  JUP: 'JUPyiwrYJFskUPiHa7hkeR8VUtAeFoSYbKedZNsDvCN',
  PYTH: 'HZ1JovNiVvGrGNiiYvEozEVgZ58xaU3RKwX8eACQBCt3',
  RAY: '4k3Dyjzvzp8eMZWUXbBCjEvwSkkk59S5iCNLY3QrkX6R',
  JTO: 'jtojtomepa8beP8AuQc6eXt5FriJwfFMwQx2v2f9mCL',
  GTA6: '4kjruqGHDsSqkMdFfCjV7Vb62HPFhtXyWc2t6JpQzDnz',
  MET: 'METvsvVRapdj9cFLzq4Tr43xK4tAjQfwX76z3n6mWQL',
};
export const NAMES = { SOL:'Solana', USDC:'USD Coin', BONK:'Bonk', WIF:'dogwifhat', POPCAT:'Popcat', SKR:'Seeker', JUP:'Jupiter', PYTH:'Pyth Network', RAY:'Raydium', JTO:'Jito', GTA6:'GTA VI', MET:'Meteora' };
const BASE = (typeof process !== 'undefined' && process.env?.COINGECKO_PROXY_URL) || 'https://api.geckoterminal.com/api/v2';
const num = v => (v == null || v === '' || Number.isNaN(Number(v)) ? null : Number(v));
const yes = v => v === true || v === 'yes';
const sleep = ms => new Promise(r => setTimeout(r, ms));

// Browser-safe fetch: explicit CORS mode, no credentials, no referrer, no
// custom headers that would trigger a preflight the public APIs reject.
async function getJson(url, label, diag) {
  for (let a = 0; a < 3; a++) {
    try {
      const c = new AbortController(); const t = setTimeout(() => c.abort(), 12000);
      const r = await fetch(url, {
        headers: { accept: 'application/json' },
        signal: c.signal, mode: 'cors', credentials: 'omit',
        cache: 'no-store', referrerPolicy: 'no-referrer',
      });
      clearTimeout(t);
      if (r.ok) return await r.json();
      diag?.push(`${label} HTTP ${r.status}`);
      if (r.status !== 429 && r.status < 500) return null;
    } catch (e) { diag?.push(`${label} ${e?.name === 'AbortError' ? 'timeout' : 'network'}`); }
    if (a < 2) await sleep(700 * (a + 1));
  }
  return null;
}
// Display normalisation for the user bubble: the command verb always
// shows with a capital first letter ("Check BONK", "Watch SKR") however
// it was typed. A bare ticker is upper-cased; a mint address keeps its
// exact base58 case (case-sensitive), so it is never touched.
export function normalizeCommand(text) {
  const t = String(text ?? '').trim().replace(/\s+/g, ' ');
  const cmp = parseCompare(t);
  if (cmp) return `Compare ${cmp.map(x => /^\$?[a-z0-9]{2,12}$/i.test(x) ? x.replace(/^\$/, '').toUpperCase() : x).join(' vs ')}`;
  const m = t.match(/^(check|watch)\b[:\s]*(.*)$/i);
  if (!m) return t;
  const verb = m[1].toLowerCase() === 'check' ? 'Check' : 'Watch';
  let rest = (m[2] || '').trim();
  if (/^\$?[a-z0-9]{2,12}$/i.test(rest)) rest = rest.replace(/^\$/, '').toUpperCase();
  return rest ? `${verb} ${rest}` : verb;
}
// The free-text query after an optional Check/Watch verb: any ticker or
// token name ("TRUMP", "$ai16z", "official trump"), not just the built-in
// shortcut list. A mint address is handled separately and never searched.
export function extractSearchQuery(text) {
  let t = String(text ?? '').trim().replace(/\s+/g, ' ');
  t = t.replace(/^(check|watch)\b[:\s]*/i, '').trim();
  t = t.replace(/^\$/, '').replace(/[?.!,]+$/, '').replace(/\s+(token|coin)$/i, '').trim();
  if (!t || t.length > 40 || isSolanaAddress(t)) return null;
  if (!/^[a-z0-9][a-z0-9._-]*( [a-z0-9][a-z0-9._-]*){0,3}$/i.test(t)) return null;
  return t;
}
export function resolveInput(text) {
  const mint = (text || '').match(/[1-9A-HJ-NP-Za-km-z]{32,44}/)?.[0];
  if (mint && isSolanaAddress(mint)) return mint;
  const q = extractSearchQuery(text)?.toUpperCase();
  return q && TICKERS[q] ? TICKERS[q] : null;
}
const normSearch = s => String(s ?? '').toLowerCase().replace(/[^a-z0-9]/g, '');
// Rank CoinGecko/GeckoTerminal pool-search results for a ticker/name query.
// Exact symbol/name matches beat partial ones; within a match class the
// deepest Solana pool wins, so copycat tickers with thin pools lose to the
// liquid original. Both pool sides are considered (a token can be the
// quote side), with a small bonus for the base side.
export function pickSearchCandidate(searchJson, query) {
  const q = normSearch(query);
  if (!q) return null;
  const included = new Map((searchJson?.included ?? []).map(x => [x.id, x.attributes ?? {}]));
  const byAddress = new Map();
  for (const pool of searchJson?.data ?? []) {
    const reserve = num(pool?.attributes?.reserve_in_usd) ?? 0;
    for (const side of ['base_token', 'quote_token']) {
      const id = pool?.relationships?.[side]?.data?.id;
      const tok = included.get(id);
      const address = tok?.address ?? (id?.startsWith('solana_') ? id.slice(7) : null);
      if (!address || !isSolanaAddress(address)) continue;
      const symbol = normSearch(tok?.symbol), name = normSearch(tok?.name);
      let match = 10;
      if (symbol && symbol === q) match = 100;
      else if (name && name === q) match = 95;
      else if (symbol && q.length >= 3 && (symbol.startsWith(q) || q.startsWith(symbol))) match = 70;
      else if (name && name.startsWith(q)) match = 65;
      else if ((name && name.includes(q)) || (symbol && symbol.includes(q))) match = 50;
      match += side === 'base_token' ? 5 : 0;
      const prev = byAddress.get(address);
      if (!prev) byAddress.set(address, {
        address, name: tok?.name ?? null, symbol: tok?.symbol ?? null,
        imageUrl: tok?.image_url ?? null, coingeckoId: tok?.coingecko_coin_id ?? null,
        match, maxLiquidityUsd: reserve, totalLiquidityUsd: reserve, pools: 1,
      });
      else {
        prev.match = Math.max(prev.match, match);
        prev.maxLiquidityUsd = Math.max(prev.maxLiquidityUsd, reserve);
        prev.totalLiquidityUsd += reserve;
        prev.pools++;
      }
    }
  }
  const ranked = [...byAddress.values()].sort((a, b) =>
    b.match - a.match ||
    Number(Boolean(b.coingeckoId)) - Number(Boolean(a.coingeckoId)) ||
    b.maxLiquidityUsd - a.maxLiquidityUsd ||
    b.totalLiquidityUsd - a.totalLiquidityUsd);
  if (!ranked.length) return null;
  const best = ranked[0];
  // How many other distinct mints share the exact symbol — surfaced in the
  // UI so the user verifies the mint when a ticker is copycatted.
  best.exactSymbolAlternatives = ranked.filter(c =>
    c.address !== best.address && normSearch(c.symbol) === q).length;
  return best;
}
// Resolve any input to a mint: paste-a-mint and built-in shortcuts first,
// otherwise a live CoinGecko/GeckoTerminal pool search restricted to
// Solana. Returns null only when the search ran and found nothing; throws
// when the search itself was unreachable so the UI can say so honestly.
export async function resolveInputLive(text) {
  const known = resolveInput(text);
  if (known) return { address: known, source: 'shortcut' };
  const query = extractSearchQuery(text);
  if (!query) return null;
  const diag = [];
  const url = `${BASE}/search/pools?query=${encodeURIComponent(query)}&network=solana&include=base_token,quote_token`;
  const json = await getJson(url, 'GT search', diag);
  if (!json) {
    const why = [...new Set(diag)].join(' · ');
    throw new Error(`CoinGecko search unavailable${why ? ` (${why})` : ''} — retry, or paste the Solana mint address.`);
  }
  const best = pickSearchCandidate(json, query);
  return best ? { ...best, query, source: 'CoinGecko search' } : null;
}
const dexPairs = j => Array.isArray(j) ? j : (j?.pairs ?? []);
export async function fetchReport(address) {
  const diag = [];
  let [infoJ, poolsJ, dexJ, jupJ] = await Promise.all([
    getJson(`${BASE}/networks/solana/tokens/${address}/info`, 'GT', diag),
    getJson(`${BASE}/networks/solana/tokens/${address}/pools`, 'GT', diag),
    getJson(`https://api.dexscreener.com/tokens/v1/solana/${address}`, 'DEX', diag),
    getJson(`https://lite-api.jup.ag/price/v3?ids=${address}`, 'JUP', diag),
  ]);
  // Sequential fallbacks: a parallel burst from a mobile browser can get
  // every source rate-limited at once; retry one-by-one through alternate
  // endpoints before giving up. This is the SKR "no live source" fix.
  if (!dexPairs(dexJ).length)
    dexJ = await getJson(`https://api.dexscreener.com/latest/dex/tokens/${address}`, 'DEX', diag);
  if (!jupJ?.[address])
    jupJ = await getJson(`https://lite-api.jup.ag/price/v3?ids=${address}`, 'JUP', diag);
  let info = infoJ?.data?.attributes;
  if (!info?.name)
    info = (await getJson(`${BASE}/networks/solana/tokens/${address}`, 'GT', diag))?.data?.attributes ?? {};
  if (!(poolsJ?.data?.length) && !dexPairs(dexJ).length && !jupJ?.[address])
    poolsJ = await getJson(`${BASE}/networks/solana/tokens/${address}/pools?page=1`, 'GT', diag);

  const pools = poolsJ?.data ?? [];
  const top = [...pools].sort((a, b) => Number(b?.attributes?.reserve_in_usd ?? 0) - Number(a?.attributes?.reserve_in_usd ?? 0))[0]?.attributes ?? {};
  const pair = [...dexPairs(dexJ)].sort((a, b) => Number(b?.liquidity?.usd ?? 0) - Number(a?.liquidity?.usd ?? 0))[0];
  const jp = jupJ?.[address];
  const created = top.pool_created_at ? Date.parse(top.pool_created_at) : pair?.pairCreatedAt;
  const liveSource = info.name || pools.length ? 'CoinGecko' : pair ? 'DexScreener' : jp ? 'Jupiter' : null;
  if (!liveSource) {
    const why = [...new Set(diag)].join(' · ');
    throw new Error(`No live source answered for that mint${why ? ` (${why})` : ''} — check the address and retry.`);
  }
  const known = Object.keys(TICKERS).find(k => TICKERS[k] === address);
  const report = {
    address,
    name: known ? NAMES[known] : (info.name ?? pair?.baseToken?.name ?? 'Unknown token'),
    symbol: known ?? (info.symbol ?? pair?.baseToken?.symbol ?? '???').toUpperCase(),
    priceUsd: num(top.token_price_usd) ?? num(top.base_token_price_usd) ?? num(pair?.priceUsd) ?? num(jp?.usdPrice),
    liquidityUsd: num(top.reserve_in_usd) ?? num(pair?.liquidity?.usd) ?? num(jp?.liquidity),
    volume24hUsd: num(top.volume_usd?.h24) ?? num(pair?.volume?.h24),
    mintAuthority: info.mint_authority==null?null:yes(info.mint_authority), freezeAuthority: info.freeze_authority==null?null:yes(info.freeze_authority),
    top10HolderPct: num(info.holders?.distribution_percentage?.top_10),
    poolAgeHours: created ? Math.max((Date.now() - created) / 3.6e6, 0) : null,
    honeypot: yes(info.is_honeypot),
    imageUrl: info.image_url || pair?.info?.imageUrl || null,
    liveSource, checkedAt: new Date().toISOString(),
  };
  const scored = scoreToken(report);
  if (liveSource !== 'CoinGecko') {
    // Fallback sources carry no security fields: unknown authority must
    // never read as "revoked / no red flags". Cap below Looks Good.
    scored.flags = ['CoinGecko security data unreachable — mint/freeze/holder checks unavailable, treat with caution', ...scored.flags];
    scored.score = Math.min(scored.score, 74);
    scored.verdict = scored.score >= 45 ? 'Caution' : 'High risk';
  }
  return { ...report, ...scored, breakdown: breakdownToken(report) };
}
export const fmtUsd = v => v == null ? 'n/a' : v >= 1e9 ? `$${(v/1e9).toFixed(2)}B` : v >= 1e6 ? `$${(v/1e6).toFixed(2)}M` : v >= 1e3 ? `$${(v/1e3).toFixed(1)}k` : `$${v.toFixed(2)}`;
export function memo(r) {
  const lines = [
    `${r.name} (${r.symbol}) — ${r.score}/100 · ${r.verdict}`,
    `Price ${r.priceUsd == null ? 'n/a' : '$' + r.priceUsd.toPrecision(4)} · Liquidity ${fmtUsd(r.liquidityUsd)} · 24h volume ${fmtUsd(r.volume24hUsd)}`,
    `Mint authority ${r.mintAuthority==null?'n/a':r.mintAuthority?'ACTIVE':'revoked'} · Freeze ${r.freezeAuthority==null?'n/a':r.freezeAuthority?'ACTIVE':'revoked'} · Top-10 holders ${r.top10HolderPct == null ? 'n/a' : r.top10HolderPct.toFixed(1) + '%'} · Pool age ${r.poolAgeHours == null ? 'n/a' : r.poolAgeHours < 48 ? r.poolAgeHours.toFixed(1) + 'h' : Math.round(r.poolAgeHours/24) + 'd'}`,
    ...(r.flags.length ? r.flags.map(f => `⚠ ${f}`) : ['✓ No red flags from CoinGecko security, liquidity, holder or pool-age checks.']),
    `Source: ${r.liveSource} onchain data · Data by CoinGecko · Solana mainnet · Not financial advice.`,
  ];
  return lines.join('\n');
}
export function diffWatch(prev, next) {
  const alerts = [];
  if (prev.liquidityUsd && next.liquidityUsd && next.liquidityUsd < prev.liquidityUsd * 0.7)
    alerts.push(`Liquidity dropped ${fmtUsd(prev.liquidityUsd)} → ${fmtUsd(next.liquidityUsd)}`);
  if (!prev.mintAuthority && next.mintAuthority) alerts.push('Mint authority became active');
  if (!prev.freezeAuthority && next.freezeAuthority) alerts.push('Freeze authority became active');
  if (Math.abs(next.score - prev.score) >= 10) alerts.push(`Score moved ${prev.score} → ${next.score}`);
  return alerts;
}

// "Compare BONK vs WIF" (also "BONK vs WIF", "compare BONK and WIF"):
// two tickers/names/mints split by vs/versus/and. Returns [a, b] raw
// queries or null. Mint addresses keep exact case.
export function parseCompare(text) {
  const t = String(text ?? '').trim().replace(/\s+/g, ' ').replace(/[?.!]+$/, '');
  const m = t.match(/^(?:compare\s+)?(.+?)\s+(?:vs\.?|versus|and)\s+(.+)$/i);
  if (!m) return null;
  const a = m[1].trim(), b = m[2].trim();
  if (!a || !b || a.length > 50 || b.length > 50) return null;
  if (/^(check|watch)$/i.test(a)) return null;
  return [a, b];
}
// Grounded head-to-head verdict from two live reports. Every claim maps to
// a number shown on the cards; ties are said out loud, never invented.
export function compareVerdict(a, b) {
  const parts = [];
  const auth = r => (r.mintAuthority === false && r.freezeAuthority === false) ? 'revoked'
    : (r.mintAuthority || r.freezeAuthority) ? 'active' : 'unknown';
  if (a.score === b.score) parts.push(`Dead heat on score, ${a.score}/100 each`);
  else { const w = a.score > b.score ? a : b, l = w === a ? b : a;
    parts.push(`${w.symbol} scores higher, ${w.score} vs ${l.score}`); }
  if (a.liquidityUsd != null && b.liquidityUsd != null && a.liquidityUsd !== b.liquidityUsd) {
    const w = a.liquidityUsd > b.liquidityUsd ? a : b, l = w === a ? b : a;
    parts.push(`${w.symbol} has deeper liquidity (${fmtUsd(w.liquidityUsd)} vs ${fmtUsd(l.liquidityUsd)})`);
  }
  if (a.top10HolderPct != null && b.top10HolderPct != null && Math.abs(a.top10HolderPct - b.top10HolderPct) >= 1) {
    const w = a.top10HolderPct < b.top10HolderPct ? a : b, l = w === a ? b : a;
    parts.push(`${w.symbol} holders are more spread out (top-10 ${w.top10HolderPct.toFixed(1)}% vs ${l.top10HolderPct.toFixed(1)}%)`);
  }
  const aa = auth(a), ba = auth(b);
  if (aa === 'revoked' && ba === 'revoked') parts.push('both mint and freeze authorities revoked');
  else if (aa !== ba) parts.push(`${aa === 'revoked' ? a.symbol : b.symbol} has authorities revoked, the other does not`);
  else if (aa === 'active') parts.push('both still have an active authority — caution');
  return parts.join('; ') + '.';
}
