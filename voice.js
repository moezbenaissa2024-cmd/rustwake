// Voice chat: direct audio links between players. The game's own state messages carry the hand-shake.
import {N} from './net.js';
import {route} from './sound.js';
const pcs=new Map(),SRV=[{urls:'stun:stun.l.google.com:19302'}],say={};let track=null,an=null,buf=null,muted=false,ac=null;
export const V={on:false,get live(){return !!track&&!muted},links:()=>[...pcs.values()].filter(c=>c.pc.connectionState==='connected').length};
const wait=pc=>new Promise(r=>{if(pc.iceGatheringState==='complete')return r();const t=setTimeout(r,2500);pc.addEventListener('icegatheringstatechange',()=>{if(pc.iceGatheringState==='complete'){clearTimeout(t);r()}})});
const put=(id,o)=>{say[id]=o;N.me.vs={...say};setTimeout(()=>{if(say[id]===o){delete say[id];N.me.vs={...say}}},15000)};
const shut=id=>{const c=pcs.get(id);if(!c)return;pcs.delete(id);try{c.pc.close()}catch{}c.node?.disconnect();if(c.el){c.el.srcObject=null}};
function make(id,n){shut(id);const pc=new RTCPeerConnection({iceServers:SRV}),c={pc,n,at:performance.now()};pcs.set(id,c);pc.ontrack=e=>{const s=e.streams[0]||new MediaStream([e.track]);c.el=new Audio();c.el.muted=true;c.el.srcObject=s;c.el.play?.().catch(()=>{});c.node=route(s)};return c}
const opus=t=>{try{t.setCodecPreferences(RTCRtpReceiver.getCapabilities('audio').codecs.filter(c=>/opus/i.test(c.mimeType)))}catch{}};
async function offer(id){const c=make(id,Math.random().toString(36).slice(2,8));c.tx=c.pc.addTransceiver('audio',{direction:'sendrecv'});opus(c.tx);await c.tx.sender.replaceTrack(track);await c.pc.setLocalDescription(await c.pc.createOffer());await wait(c.pc);if(pcs.get(id)===c)put(id,{k:'o',n:c.n,s:c.pc.localDescription.sdp})}
async function answer(id,o){const c=make(id,o.n);await c.pc.setRemoteDescription({type:'offer',sdp:o.s});c.tx=c.pc.getTransceivers()[0];if(c.tx){c.tx.direction='sendrecv';opus(c.tx);await c.tx.sender.replaceTrack(track)}await c.pc.setLocalDescription(await c.pc.createAnswer());await wait(c.pc);if(pcs.get(id)===c)put(id,{k:'a',n:c.n,s:c.pc.localDescription.sdp})}
let next=0;export function step(posOf){const t=performance.now();for(const [id,c] of pcs){const p=c.node&&posOf(id);if(p)c.node.at(p)}if(t<next)return;next=t+500;if(!globalThis.RTCPeerConnection||!N.on){for(const id of [...pcs.keys()])shut(id);return}N.me.vc=+V.live;
  for(const id of [...pcs.keys()])if(!N.peers.some(p=>p.id===id))shut(id);
  for(const {id,d} of N.peers){const o=d.vs?.[N.id],c=pcs.get(id),ok=o&&typeof o.s==='string'&&o.s.length<9000&&typeof o.n==='string';if(ok&&o.k==='o'&&c?.n!==o.n&&N.id>id){answer(id,o).catch(()=>shut(id));continue}if(ok&&o.k==='a'&&c&&c.n===o.n&&c.pc.signalingState==='have-local-offer'){c.pc.setRemoteDescription({type:'answer',sdp:o.s}).catch(()=>shut(id));continue}
    const dead=c&&(['failed','closed'].includes(c.pc.connectionState)||c.pc.connectionState!=='connected'&&t-c.at>20000);if((V.live||d.vc)&&N.id<id&&(!c||dead))offer(id).catch(()=>shut(id))}}
export async function enable(){if(track){muted=!muted;track.enabled=!muted;N.me.vc=+V.live;return V.live}
  if(!navigator.mediaDevices?.getUserMedia)throw Error('This browser does not offer a microphone here.');const s=await navigator.mediaDevices.getUserMedia({audio:{echoCancellation:true,noiseSuppression:true,autoGainControl:true}});track=s.getAudioTracks()[0];track.onended=()=>{track=null;for(const c of pcs.values())c.tx?.sender.replaceTrack(null)};V.on=true;muted=false;for(const c of pcs.values())c.tx?.sender.replaceTrack(track);
  try{ac=new AudioContext();an=ac.createAnalyser();an.fftSize=256;buf=new Uint8Array(256);ac.createMediaStreamSource(s).connect(an)}catch{}return true}
export function level(){if(!an||!V.live)return 0;an.getByteTimeDomainData(buf);let m=0;for(const v of buf)m=Math.max(m,Math.abs(v-128));return Math.min(9,m/7|0)}
