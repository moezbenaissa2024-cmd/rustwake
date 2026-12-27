// Live players. On claude.ai everyone with the page open shares its room; elsewhere players join with a code (PeerJS).
// Each player publishes one small state object. The longest-present player hosts bots, monsters and rounds.
export const N={on:false,id:'me',host:true,peers:[],status:'solo',me:{v:2},evs:[],n:0,seen:new Map(),t0:0,handlers:{}};
const raw=new Map();let vn=0,send=null,last=0,lastFrame=0;
export const num=(x,a=-200,b=200)=>typeof x==='number'&&isFinite(x)?Math.max(a,Math.min(b,x)):0;
export const txt=x=>typeof x==='string'?x.replace(/[^\w \-·.,:'!]/g,'').slice(0,60):'';
export const on=(k,f)=>N.handlers[k]=f;
export function ev(k,o={}){if(!N.on)return;N.evs.push({n:++N.n,k,...o});if(N.evs.length>14)N.evs.shift()}
function take(id,d){if(!d||d.v!==2)return;const o=raw.get(id);if(o&&o.src===d)return;raw.set(id,{src:d,d:d.vs||!o?.d.vs?d:{...d,vs:o.d.vs},at:performance.now()})}
const drop=id=>{raw.delete(id);N.seen.delete(id)};
const claim=()=>{let m=Date.now();for(const {d} of raw.values())m=Math.max(m,num(d.t0,0,1e15)+1);N.t0=m;N.me.t0=m};
function live(){N.on=true;claim()}
export async function init(){let r=null;try{r=await globalThis.claude?.use?.('room')}catch{}if(!r)return false;
  const fail=()=>{N.on=false;N.host=true;raw.clear();N.status='solo'};
  r.onPeers(c=>{for(const p of c.left)drop(p.peer);for(const p of c.peers){if(p.sameTab)N.id=p.peer;else if(p.kind==='viewer')take(p.peer,p.presence)}},fail);
  await new Promise(q=>setTimeout(q,1800));if(!r.connected())await new Promise(q=>setTimeout(q,2500));if(!r.connected())return false;
  send=o=>r.presence(o).catch(()=>{});N.status='room';live();return true}
export async function joinCode(code){ // star network: the first player in a code relays for the others
  await new Promise((q,x)=>{if(globalThis.Peer)return q();const s=document.createElement('script');s.src='https://cdn.jsdelivr.net/npm/peerjs@1.5.4/dist/peerjs.min.js';s.onload=q;s.onerror=()=>x(Error('could not load the network library'));document.head.append(s)});
  N.id='p'+Math.random().toString(36).slice(2,10);const hub='rustwake-v2-'+code.toLowerCase().replace(/[^a-z0-9]/g,'').slice(0,16),wait=(p,ok,ms=9000)=>new Promise((q,x)=>{p.on(ok,q);p.on('error',x);setTimeout(()=>x(Error('no answer')),ms)});
  let p=new Peer(hub);try{await wait(p,'open');const cs=new Map();p.on('connection',c=>{let id=null;c.on('data',m=>{if(typeof m?.id!=='string')return;id=m.id.slice(0,12);cs.set(id,c);take(id,m.d)});c.on('close',()=>{if(id){cs.delete(id);drop(id)}})});
    send=()=>{const all=[[N.id,N.me],...[...raw].map(([i,o])=>[i,o.d])];for(const [to,c] of cs)if(c.open&&c.dataChannel?.bufferedAmount<6e4)c.send({all:all.map(([i,d])=>{if(!d.vs)return [i,d];const {vs,...q}=d;return [i,vn?q:{...q,vs:vs[to]?{[to]:vs[to]}:{}}]})})}}
  catch(e){if(e.type!=='unavailable-id')throw e;p.destroy();p=new Peer();await wait(p,'open');const c=p.connect(hub,{reliable:false,serialization:'json'});await wait(c,'open');c.on('data',m=>{if(!Array.isArray(m?.all))return;const ids=new Set();for(const [i,d] of m.all.slice(0,16))if(i!==N.id&&typeof i==='string'){ids.add(i);take(i,d)}for(const i of [...raw.keys()])if(!ids.has(i))drop(i)});
    c.on('close',()=>{N.on=false;N.host=true;N.status='solo';raw.clear()});send=o=>c.open&&c.send({id:N.id,d:o});await new Promise(q=>setTimeout(q,900))}
  N.status='code '+code;live()}
export function step(build){const t=performance.now();if(!N.on)return;if(lastFrame&&t-lastFrame>4000)claim();lastFrame=t; // a tab that slept hands over hosting
  if(t-last>62){last=t;Object.assign(N.me,build(),{v:2,t0:N.t0,hb:Math.floor(t/1000)%1000,ev:N.evs.slice()});const o={...N.me};if((vn=(vn+1)%6)&&o.vs)delete o.vs;send(o)}
  N.peers=[];let host=true,H=null;for(const [id,{d,at}] of raw){if(t-at>5000)continue;N.peers.push({id,d});const q=num(d.t0,0,1e15);if(q<N.t0||q===N.t0&&id<N.id)host=false;if(!H||q<num(H.d.t0,0,1e15)||q===H.d.t0&&id<H.id)H={id,d}
    const es=Array.isArray(d.ev)?d.ev.slice(-14):[],mx=es.reduce((a,e)=>Math.max(a,num(e?.n,0,1e9)),0);if(!N.seen.has(id)){N.seen.set(id,mx);continue}const s=N.seen.get(id);N.seen.set(id,Math.max(s,mx));for(const e of es)if(e&&num(e.n,0,1e9)>s)N.handlers[e.k]?.(e,id)}
  N.host=host;N.hostPeer=host?null:H}
