import test from 'node:test'; import assert from 'node:assert';
import {resolveInput,normalizeCommand,diffWatch,TICKERS,extractSearchQuery,pickSearchCandidate,parseCompare,compareVerdict} from '../src/agent.mjs';
import {scoreToken} from '../src/verdict.mjs';
test('resolve ticker and mint',()=>{assert.equal(resolveInput('check BONK'),TICKERS.BONK);assert.equal(resolveInput(TICKERS.SOL),TICKERS.SOL);assert.equal(resolveInput('hello'),null)});
test('scoring deductions',()=>{assert.equal(scoreToken({mintAuthority:true,freezeAuthority:false,liquidityUsd:1000,top10HolderPct:60,poolAgeHours:0.5}).score,15)});
test('watch diff alerts',()=>{assert.ok(diffWatch({liquidityUsd:100000,mintAuthority:false,freezeAuthority:false,score:90},{liquidityUsd:50000,mintAuthority:true,freezeAuthority:false,score:70}).length>=3)});
test('command capitalisation',()=>{assert.equal(normalizeCommand('check BONK'),'Check BONK');assert.equal(normalizeCommand('CHECK bonk'),'Check BONK');assert.equal(normalizeCommand('watch skr'),'Watch SKR');assert.equal(normalizeCommand('  Watch   SKR '),'Watch SKR');assert.equal(normalizeCommand('check '+TICKERS.BONK),'Check '+TICKERS.BONK);assert.equal(normalizeCommand(TICKERS.BONK),TICKERS.BONK)});
test('any ticker search query extraction',()=>{
 assert.equal(extractSearchQuery('Check TRUMP'),'TRUMP');
 assert.equal(extractSearchQuery('watch $ai16z'),'ai16z');
 assert.equal(extractSearchQuery('Check official trump'),'official trump');
 assert.equal(extractSearchQuery(TICKERS.BONK),null);
 assert.equal(normalizeCommand('check trump'),'Check TRUMP');
});
test('search ranking picks deepest exact symbol over copycats',()=>{
 const tok=(address,name,symbol)=>({id:'solana_'+address,type:'token',attributes:{address,name,symbol,coingecko_coin_id:name.toLowerCase()}});
 const pool=(base,quote,reserve)=>({attributes:{reserve_in_usd:String(reserve)},relationships:{base_token:{data:{id:'solana_'+base}},quote_token:{data:{id:'solana_'+quote}}}});
 const official='6p6xgHyF7AeE6TZkSmFsko444wqoP15icUSqi2jfGiPN';
 const fake='trumpsz2rBZ2ZEsz4iRPZKCKDxwZ7A2GqXvruaU3SwX';
 const j={data:[pool(fake,TICKERS.SOL,900000),pool(official,TICKERS.USDC,3200000),pool('31HzUsjzTt7FBCGnDy68cBnELayVsnd3zYEBtsXXpump',TICKERS.SOL,5000000)],
  included:[tok(official,'OFFICIAL TRUMP','TRUMP'),tok(fake,'TRUMP','TRUMP'),tok('31HzUsjzTt7FBCGnDy68cBnELayVsnd3zYEBtsXXpump','Trump Wars','TrumpWars'),tok(TICKERS.SOL,'Wrapped SOL','SOL'),tok(TICKERS.USDC,'USD Coin','USDC')]};
 const best=pickSearchCandidate(j,'TRUMP');
 assert.equal(best.address,official);
 assert.equal(best.exactSymbolAlternatives,1);
});

test('compare parsing and verdict',()=>{
 assert.deepEqual(parseCompare('Compare BONK vs WIF'),['BONK','WIF']);
 assert.deepEqual(parseCompare('bonk versus wif'),['bonk','wif']);
 assert.equal(parseCompare('Check BONK'),null);
 assert.equal(normalizeCommand('compare bonk vs wif'),'Compare BONK vs WIF');
 const v=compareVerdict({symbol:'BONK',score:90,liquidityUsd:186900,top10HolderPct:20,mintAuthority:false,freezeAuthority:false},
   {symbol:'WIF',score:90,liquidityUsd:3220000,top10HolderPct:30,mintAuthority:false,freezeAuthority:false});
 assert.match(v,/Dead heat/); assert.match(v,/WIF has deeper liquidity/); assert.match(v,/BONK holders are more spread/);
});
