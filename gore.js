// Gore pieces: ragged blood shapes, and ropes (nerves, veins, intestines) that stretch, sag and snap.
import * as T from 'three';
const V=(x=0,y=0,z=0)=>new T.Vector3(x,y,z),R=Math.random;
// four splat shapes in one sheet: three torn bursts and one that runs down walls. None of them are round.
function burst(x,cx,cy){const sp=[];for(let i=0;i<16;i++)sp.push([R()*6.283,.035+R()*.13,16+R()*R()*84]);const ph=[R()*6,R()*6,R()*6],lob=t=>30*(1+.34*Math.sin(t*2+ph[0])+.24*Math.sin(t*3+ph[1])+.14*Math.sin(t*7+ph[2]));
  x.beginPath();for(let i=0;i<=420;i++){const t=i/420*6.2832;let r=lob(t);for(const [a,w,l] of sp){let d=Math.abs(t-a);d=Math.min(d,6.2832-d);r+=l*Math.exp(-((d/w)**1.5))}x.lineTo(cx+Math.cos(t)*Math.min(r,120),cy+Math.sin(t)*Math.min(r,120))}x.fill();
  for(let i=0;i<34;i++){const t=R()<.6?sp[R()*16|0][0]+(R()-.5)*.25:R()*6.283,d=52+R()*66,l=2+R()*R()*15,w=1+R()*2.6;x.beginPath();x.moveTo(cx+Math.cos(t)*(d-l),cy+Math.sin(t)*(d-l));x.quadraticCurveTo(cx+Math.cos(t+w/d)*d,cy+Math.sin(t+w/d)*d,cx+Math.cos(t)*(d+l*.35),cy+Math.sin(t)*(d+l*.35));x.quadraticCurveTo(cx+Math.cos(t-w/d*1.4)*d,cy+Math.sin(t-w/d*1.4)*d,cx+Math.cos(t)*(d-l),cy+Math.sin(t)*(d-l));x.fill()}}
function runs(x,cx,cy){x.save();x.translate(cx,cy-62);x.scale(.66,.5);burst(x,0,0);x.restore();for(let i=0;i<13;i++){const a=cx+(R()-.5)*120,w=2+R()*5,l=50+R()*130;let q=0;x.beginPath();x.moveTo(a-w,cy-70);for(let y=0;y<=1;y+=.1){q+=(R()-.5)*2.4;x.lineTo(a-w*(1-y*.55)+q,cy-70+y*l)}x.quadraticCurveTo(a+q-w*1.1,cy-62+l,a+q,cy-56+l);x.quadraticCurveTo(a+q+w*1.1,cy-62+l,a+w*.45+q,cy-70+l);x.lineTo(a+w,cy-70);x.fill()}}
export const sheet=(()=>{const c=document.createElement('canvas');c.width=c.height=512;const x=c.getContext('2d');x.fillStyle='#fff';[[128,384],[384,384],[128,128]].forEach(p=>burst(x,...p));runs(x,384,128);
  const d=document.createElement('canvas');d.width=d.height=512;const y=d.getContext('2d');if('filter' in y)y.filter='blur(2.4px)';y.drawImage(c,0,0);const m=y.getImageData(0,0,512,512),a=m.data;for(let i=0;i<a.length;i+=4){const v=Math.max(0,Math.min(1,(a[i+3]-92)/46));a[i]=a[i+1]=a[i+2]=255*v;a[i+3]=255*v}y.putImageData(m,0,0);return d})();
export const red=(()=>{const c=document.createElement('canvas');c.width=c.height=512;const x=c.getContext('2d');x.drawImage(sheet,0,0);x.globalCompositeOperation='source-in';const g=x.createLinearGradient(0,0,512,512);g.addColorStop(0,'#5a0206');g.addColorStop(.5,'#8a060c');g.addColorStop(1,'#4a0104');x.fillStyle=g;x.fillRect(0,0,512,512);return c})();
export const tile=i=>[(i%2)*256,i<2?256:0]; // canvas corner of splat i
// a falling drop: heavy front, long thin tail
export const dropGeo=(()=>{const g=new T.LatheGeometry([[0,-1],[.12,-.72],[.34,-.3],[.7,.2],[.9,.55],[.72,.86],[0,1]].map(p=>new T.Vector2(...p)),6);return g})();
const KIND={nerve:['#e6c08a','#dda27a','#f0d8b0'],vein:['#7a0c16','#a3121c','#43265e'],tendon:['#e8ded0','#d9b8a4'],gut:['#c9606c','#b84f5e','#d98088']};
const a=V(),b=V(),c=V(),m=new T.Matrix4(),q=new T.Quaternion(),up=V(0,1,0),s=V();
const cc=new T.Color(),wet=new T.Color('#8a0a10');
const at=(k,o)=>k.o.localToWorld(o.copy(k.l)),alive=k=>k&&!k.m?.gone?k:null;
export class Ropes{
  constructor(sc,low){this.max=low?300:900;this.cap=low?34:90;this.low=low;this.L=[];const g=new T.LatheGeometry([[.7,-.58],[.93,-.34],[1,0],[.93,.34],[.7,.58]].map(p=>new T.Vector2(...p)),low?6:9);this.im=new T.InstancedMesh(g,new T.MeshStandardMaterial({roughness:.14,metalness:0,emissive:'#3a1512',emissiveIntensity:.8,envMapIntensity:1.2}),this.max);this.im.frustumCulled=false;this.im.count=0;this.im.setColorAt(0,new T.Color('#fff'));sc.add(this.im)}
  // ends are {m:creature,o:object,l:local point}; either may be null for a loose end at p
  add(kind,A,B,o={}){const gut=kind==='gut',n=o.n||(gut?(this.low?12:20):this.low?7:11),p=[],w=V(),z=V();A?at(A,w):w.copy(o.p);B?at(B,z):z.copy(o.p||w);for(let i=0;i<n;i++)p.push(w.clone().lerp(z,i/(n-1)).add(V((R()-.5)*.02,(R()-.5)*.02,(R()-.5)*.02)));const C=KIND[kind];
    const r={kind,A,B,p,q:p.map(v=>v.clone().sub(o.v?V(o.v.x+(R()-.5)*2,o.v.y+R(),o.v.z+(R()-.5)*2).multiplyScalar(.012):V())),len:o.len||.3+R()*.3,brk:o.brk||.6+R()*.7,r:o.r||(gut?.021+R()*.006:.0028+R()*.0035),col:new T.Color(C[R()*C.length|0]),t:o.t||18,ph:R()*6};this.L.push(r);while(this.L.length>this.cap)this.L.shift();return r}
  // a bundle of nerves and veins between two stumps
  bundle(A,B,n,rad,o={}){for(let i=0;i<n;i++){const t=R()*6.28,d=Math.sqrt(R())*rad,off=V(Math.cos(t)*d,0,Math.sin(t)*d),k=e=>e&&{...e,l:e.l.clone().add(off)};this.add(i%4===3?'tendon':i%3?'nerve':'vein',k(A),k(B),o)}}
  clear(){this.L.length=0;this.im.count=0}
  step(dt,snap){dt=Math.min(dt,.033);let n=0;const g=9.8*dt*dt;for(let i=this.L.length;i--;){const e=this.L[i];e.t-=dt;e.A=alive(e.A);e.B=alive(e.B);if(e.t<0){this.L.splice(i,1);continue}const N=e.p.length,{p,q:o}=e;let len=e.len,thin=1;if(e.A)at(e.A,a);if(e.B)at(e.B,b);
      if(e.A&&e.B){const d=a.distanceTo(b);if(d>e.brk){const h=N>>1,mk=(k,f)=>{const P=f?p.slice(h).reverse():p.slice(0,h+1);while(P.length<4)P.push(P.at(-1).clone());return {...e,A:k,B:null,p:P.map(v=>v.clone()),q:P.map((v,j)=>v.clone().addScaledVector(c.subVectors(v,k===e.A?a:b),j/P.length*.09)),len:e.len*.5,t:Math.min(e.t,14)}};snap?.(p[h],e);this.L.splice(i,1,mk(e.A,0),mk(e.B,1));continue}
        if(d>len){thin=Math.max(.45,Math.sqrt(len/d));len=d}}
      const L=len/(N-1);for(let k=0;k<N;k++){c.subVectors(p[k],o[k]).multiplyScalar(.985);if(c.lengthSq()>.09)c.setLength(.3);o[k].copy(p[k]);p[k].add(c);p[k].y-=g;if(p[k].y<e.r){p[k].y=e.r;o[k].x+=(p[k].x-o[k].x)*.55;o[k].z+=(p[k].z-o[k].z)*.55}}
      for(let it=0;it<(N>9?7:4);it++){if(e.A)p[0].copy(a);if(e.B)p[N-1].copy(b);for(let k=1;k<N;k++){c.subVectors(p[k],p[k-1]);const d=c.length();if(d<=L)continue;c.multiplyScalar((d-L)/d*.5);const u=k===1&&e.A,v=k===N-1&&e.B;if(u)p[k].sub(c).sub(c);else if(v)p[k-1].add(c).add(c);else{p[k].sub(c);p[k-1].add(c)}}}if(e.A)p[0].copy(a);if(e.B)p[N-1].copy(b);
      for(let k=1;k<N&&n<this.max;k++){c.subVectors(p[k],p[k-1]);const d=c.length();if(d<1e-4)continue;q.setFromUnitVectors(up,c.divideScalar(d));const w=e.r*thin*(e.kind==='gut'?1+.22*Math.sin(k*1.7+e.ph)+.06*Math.sin(e.t*5+k):e.A&&e.B?1:1-.55*k/N);m.compose(s.addVectors(p[k],p[k-1]).multiplyScalar(.5).clone(),q,V(w,d,w));this.im.setMatrixAt(n,m);this.im.setColorAt(n++,cc.copy(e.col).lerp(wet,e.kind==='gut'?.12*(k%3):Math.max(.1,.85-1.6*Math.min(k,N-k)/N+.25*Math.sin(k*2+e.ph))))}}
    this.im.count=n;this.im.instanceMatrix.needsUpdate=true;if(this.im.instanceColor)this.im.instanceColor.needsUpdate=true}
}
