// The student game's modes, balance check: pretend classes play whole games with the real rules (js/modeCore.js).
// The students' speed and accuracy (K) are guesses, not measurements. Run: node tools/board/modes-sim.mjs
// What to look for: Kraken lost by a class that only fires and won by one that shields and repairs in time; Reef Builder's
// leader under about 5 times the middle student after 20 minutes (it was 15 before the Dec 21 audit).
import * as M from "../../js/modeCore.js";
let seed=7;const R=()=>{seed=(seed*1664525+1013904223)%4294967296;return seed/4294967296};
const K={strong:[.9,25,.8],middle:[.7,40,.6],struggling:[.45,60,.5],guesser:[.27,9,.3]};
const mix=[...Array(6).fill("strong"),...Array(10).fill("middle"),...Array(5).fill("struggling"),...Array(3).fill("guesser")];
const plusOf=(st)=>Math.min(25,10+5*(st-1));
export function game(k,mins,o={}){const kidsL=o.mix||mix,n=kidsL.length,tn=Math.ceil(n/4),G=M.newState(k,{now:0,n,tn}),P={};
 kidsL.forEach((t,i)=>{P[i]={t,c:0,st:0,r:0,tm:i%tn,mvN:0,gs:M.newPlayer(k),at:R()*20000}});
 const go=(p,now)=>{
  if(k==="grab"&&p.gs.tr){const l=M.reach(G,p.tm).sort((a,b)=>G.n[a]-G.n[b]||R()-.5).find(x=>M.odds(p.gs.tr,G.n[x])>.6);if(l!=null){M.act(k,G,p,"a",{arg:l+":"+p.gs.tr,t:p.tm,n,now,rand:R,tn});p.mvN++}}
  if(k==="kraken")while(p.gs.mv){const smart=G.big&&G.sh<G.dm?"s":G.hull<60?"r":"f",s=o.strat||"smart";let c=s==="fire"?"f":s==="smart"?smart:s==="random"?"fsr"[Math.floor(R()*3)]:R()<s?smart:"f";let r=M.act(k,G,p,c,{n,now,rand:R,players:P});if(!r.ok)r=M.act(k,G,p,"f",{n,now,rand:R,players:P});p.mvN++}
  if(k==="reef")for(;;){let b=-1,v=0;M.CREATURES.forEach((c,j)=>{if(p.gs.it[j]>=M.COPY_MAX)return;const cost=M.priceOf(p.gs,j);if(cost<=p.gs.w&&c[3]/cost>v){v=c[3]/cost;b=j}});if(b<0)break;M.act(k,G,p,"b",{arg:b,now,n});p.mvN++}
  if(k==="dive"&&p.gs.d>=(o.at||4)){M.act(k,G,p,"u",{now,n});p.mvN++}};
 for(let now=0;now<mins*60000;now+=1000){M.tick(k,G,{now,n});for(const i in P){const p=P[i];if(now<p.at)continue;const [acc,sec,fx]=K[p.t],real=p.t!=="guesser";p.at=now+sec*1000*(.6+R()*.8)+4000;
  const L0=Object.values(P).sort((a,b)=>b.c-a.c),behind=k!=="kraken"&&now>60000&&(k==="grab"?M.lastTeam(G)===p.tm:L0.indexOf(p)+1>n*.75)?1:0,ok=R()<acc;
  if((ok||real)&&M.effort)M.effort(k,G,p);
  if(ok){p.r++;p.st++;p.ms=0;M.right(k,G,p,{plus:plusOf(p.st),st:p.st,lv:1,t:p.tm,n,now,rand:R,behind})}
  else{p.st=0;M.miss(k,G,p);if(R()<fx){p.ms=0;p.at+=sec*700;p.st=1;const full=real&&M.effort;M.right(k,G,p,{plus:full?6:5,st:1,lv:1,half:full?0:1,t:p.tm,n,now,rand:R})}else{p.ms=(p.ms||0)+1;if(p.ms>=2){p.ms=0;p.at+=15000}}}
  go(p,now)}}
 M.finish(k,G,P);return{G,P}}
const avg=a=>a.reduce((x,y)=>x+y,0)/a.length,N=+process.env.N||40;
export function row(k,mins,o){const by={},rk={},mv={},ratio=[],kd=[],sk=[];let w=0,l=0;for(let g=0;g<N;g++){const r=game(k,mins,o),L=Object.values(r.P).sort((a,b)=>b.c-a.c);L.forEach((p,i)=>{(by[p.t]??=[]).push(p.c);(rk[p.t]??=[]).push(i+1);(mv[p.t]??=[]).push(p.mvN)});ratio.push(L[0].c/Math.max(1,L[L.length>>1].c));kd.push(r.G.kd||0);sk.push(r.G.sunk||0);if(k==="kraken"){if(r.G.kd>(r.G.sunk||0))w++;else if(r.G.kd<r.G.sunk)l++}}
 console.log(mins+"m",k,JSON.stringify(Object.assign({},o,{mix:undefined})),Object.keys(by).map(t=>t+" "+Math.round(avg(by[t]))+"/#"+avg(rk[t]).toFixed(0)+"/moves"+avg(mv[t]).toFixed(1)).join("  "),k==="kraken"?`beat ${avg(kd).toFixed(1)} sunk ${avg(sk).toFixed(1)} WIN ${Math.round(100*w/N)}% LOSE ${Math.round(100*l/N)}%`:"top/mid x"+avg(ratio).toFixed(1))}
if(process.argv[1].endsWith("sim4.mjs")||process.argv[1].endsWith("modes-sim.mjs")){for(const m of [5,10,20])for(const o of [{strat:"fire"},{strat:"random"},{strat:.4},{strat:.7},{strat:"smart"}])row("kraken",m,o);for(const m of [10,20])for(const k of ["reef","grab","dive"])row(k,m,{})}
