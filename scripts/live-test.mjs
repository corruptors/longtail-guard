import {fetchReport,memo,TICKERS,resolveInputLive} from '../src/agent.mjs';
const trump=await resolveInputLive('Check TRUMP');
console.log('Search TRUMP =>',trump.name,trump.symbol,trump.address);
console.log(memo(await fetchReport(trump.address)));console.log('---');
for(const s of ['SOL','BONK','SKR']){const r=await fetchReport(TICKERS[s]);console.log(memo(r));console.log('---')}
