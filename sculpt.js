// Smooth creature sculpting: blended distance fields -> surface nets -> skinned mesh.
import * as T from 'three';
const clamp=(x,a,b)=>x<a?a:x>b?b:x;
export const V=(x=0,y=0,z=0)=>new T.Vector3(x,y,z);
const C=h=>{const c=new T.Color(h);return [c.r,c.g,c.b]};
export class Sculpt{
  constructor(o={}){this.bones=[];this.ix={};this.pr=[];this.sub=[];this.rig=[];this.limbs=[];this.h=o.h||.035;this.rough=o.rough??.75;this.noise=o.noise||0;this.nf=o.nf||18;this.fur=o.fur||0;this.mr=o.mr}
  bone(n,p,par){this.ix[n]=this.bones.length;this.bones.push({n,p,par});return this}
  // tapered capsule
  p(b,a,c,r1,r2,col,k=.06,fur=0){r1=Math.max(r1,this.h*(this.mr||.8));r2=Math.max(r2,this.h*(this.mr||.8));this.pr.push({b:this.ix[b],a,c,r1,r2,col:C(col),k,fur});return this}
  // ellipsoid
  e(b,a,s,col,k=.06,fur=0){this.pr.push({b:this.ix[b],a,s,col:C(col),k,fur});return this}
  cut(b,a,s,col,k=.03){this.sub.push({b:this.ix[b],a,s,col:C(col),k});return this}
  add(b,geo,col,gloss=.3,glow=0){this.rig.push({b:this.ix[b],geo,col:C(col),gloss,glow});return this}
  ball(b,p,r,col,gloss=.1,glow=0){return this.add(b,new T.SphereGeometry(r,14,10).translate(...p),col,gloss,glow)}
  fang(b,p,d,len,r,col='#e8dcc0',bend=.25){
    const dir=V(...d).normalize(),side=V(0,0,-1),g=new T.ConeGeometry(r,len,8,5).translate(0,len/2,0),a=g.attributes.position;
    for(let i=0;i<a.count;i++){const t=a.getY(i)/len;a.setZ(i,a.getZ(i)+t*t*len*bend)}
    g.computeVertexNormals();g.applyQuaternion(new T.Quaternion().setFromUnitVectors(V(0,1,0),dir)).translate(...p);return this.add(b,g,col,.25)}
  eye(b,p,r,iris,glow=0,dir=[0,0,1]){const d=V(...dir).normalize();this.ball(b,p,r,'#efe6d2',.08,glow*.15);
    this.ball(b,[p[0]+d.x*r*.42,p[1]+d.y*r*.42,p[2]+d.z*r*.42],r*.68,iris,.08,glow);
    return this.ball(b,[p[0]+d.x*r*.8,p[1]+d.y*r*.8,p[2]+d.z*r*.8],r*.36,'#050303',.05)}
  // ape eye: dark rim, big warm iris, glint, and a heavy upper lid
  eye2(b,p,r,x,lid){const y=x*.13,put=(g,c,gl,gw=0)=>this.add(b,g.rotateY(y).translate(...p),c,gl,gw);put(new T.SphereGeometry(r,24,18),'#2a1a12',.08);const cap=(rr,a,z)=>new T.SphereGeometry(rr,28,10,0,6.2832,0,a).rotateX(Math.PI/2).translate(0,0,z);
    put(cap(r*1.012,.86,0),'#6b3410',.06,.1);put(cap(r*1.022,.76,0),'#e08a24',.05,.22);put(cap(r*1.03,.4,0),'#070403',.04);put(new T.SphereGeometry(r*.13,10,8).translate(-r*.27,r*.36,r*.93),'#ffffff',.05,.9);put(new T.SphereGeometry(r*.065,8,6).translate(r*.24,-r*.26,r*.97),'#ffe9c8',.05,.5);
    put(new T.SphereGeometry(r*1.13,28,12,0,6.2832,0,Math.PI*.36).rotateX(.3),lid,.6);put(new T.SphereGeometry(r*1.1,28,12,0,6.2832,Math.PI*.76,Math.PI*.24).rotateX(-.22),lid,.6);return this}
  limb(up,lo,end,o){this.limbs.push({up,lo,end,...o});return this}
  dp(q,x,y,z){
    if(q.s){const u=(x-q.a[0]),v=(y-q.a[1]),w=(z-q.a[2]),s=q.s,k0=Math.hypot(u/s[0],v/s[1],w/s[2]),k1=Math.hypot(u/s[0]/s[0],v/s[1]/s[1],w/s[2]/s[2]);return k1<1e-6?-Math.min(...s):k0*(k0-1)/k1}
    const a=q.a,c=q.c,bx=c[0]-a[0],by=c[1]-a[1],bz=c[2]-a[2],px=x-a[0],py=y-a[1],pz=z-a[2],t=clamp((px*bx+py*by+pz*bz)/(bx*bx+by*by+bz*bz+1e-9),0,1);
    return Math.hypot(px-bx*t,py-by*t,pz-bz*t)-(q.r1+(q.r2-q.r1)*t)}
  d(x,y,z){let d=9;for(const q of this.pr){const e=this.dp(q,x,y,z),k=q.k,h=Math.max(k-Math.abs(d-e),0)/k;d=Math.min(d,e)-h*h*k*.25}
    if(this.noise&&d<.2){const f=this.nf;d+=this.noise*(Math.sin(x*f+Math.sin(y*f*.7)*2)*Math.sin(y*f*1.1+z*f*.6)*Math.sin(z*f+x*f*.5)+.5*Math.sin(x*f*2.3+y*f*1.9)*Math.sin(z*f*2.1))}
    for(const q of this.sub){const e=-this.dp(q,x,y,z),k=q.k,h=Math.max(k-Math.abs(d-e),0)/k;d=Math.max(d,e)+h*h*k*.25}
    return d}
  build(){
    const h=this.h*=LOW&&this.h>.01?1.25:1,lo=[9,9,9],hi=[-9,-9,-9];
    for(const q of this.pr)for(let i=0;i<3;i++)for(const [c,r] of q.s?[[q.a,q.s[i]]]:[[q.a,q.r1],[q.c,q.r2]]){lo[i]=Math.min(lo[i],c[i]-r-.1);hi[i]=Math.max(hi[i],c[i]+r+.1)}
    const B=4,n=lo.map((l,i)=>Math.ceil((hi[i]-l)/h/B)*B+1),[nx,ny,nz]=n,f=new Float32Array(nx*ny*nz).fill(1),id=(i,j,k)=>i+nx*(j+ny*k);
    const act=[];
    for(let k=0;k<nz-1;k+=B)for(let j=0;j<ny-1;j+=B)for(let i=0;i<nx-1;i+=B){
      if(Math.abs(this.d(lo[0]+(i+2)*h,lo[1]+(j+2)*h,lo[2]+(k+2)*h))>B*h*1.15+.03)continue;act.push([i,j,k]);
      for(let c=0;c<=B;c++)for(let b=0;b<=B;b++)for(let a=0;a<=B;a++){const o=id(i+a,j+b,k+c);if(f[o]===1)f[o]=this.d(lo[0]+(i+a)*h,lo[1]+(j+b)*h,lo[2]+(k+c)*h)}}
    const vi=new Int32Array(f.length).fill(-1),P=[],I=[];
    const cell=(i,j,k)=>{let s=0,x=0,y=0,z=0,m=0;const v=[];for(let c=0;c<8;c++){const q=f[id(i+(c&1),j+(c>>1&1),k+(c>>2))];v.push(q);if(q<0)m|=1<<c}
      if(m===0||m===255)return;for(let a=0;a<8;a++)for(const bit of [1,2,4])if(!(a&bit)){const b=a|bit;if((v[a]<0)!==(v[b]<0)){const t=v[a]/(v[a]-v[b]);x+=(a&1)+(bit===1?t:0);y+=(a>>1&1)+(bit===2?t:0);z+=(a>>2)+(bit===4?t:0);s++}}
      vi[id(i,j,k)]=P.length/3;P.push(lo[0]+(i+x/s)*h,lo[1]+(j+y/s)*h,lo[2]+(k+z/s)*h)};
    const each=g=>{for(const [i,j,k] of act)for(let c=0;c<B;c++)for(let b=0;b<B;b++)for(let a=0;a<B;a++)g(i+a,j+b,k+c)};
    each(cell);
    const quad=(a,b,c,d,s)=>{if(a<0||b<0||c<0||d<0)return;s?I.push(a,b,c,a,c,d):I.push(a,c,b,a,d,c)};
    each((i,j,k)=>{const v=f[id(i,j,k)]<0;
      if(j&&k&&v!==f[id(i+1,j,k)]<0)quad(vi[id(i,j-1,k-1)],vi[id(i,j,k-1)],vi[id(i,j,k)],vi[id(i,j-1,k)],v);
      if(i&&k&&v!==f[id(i,j+1,k)]<0)quad(vi[id(i-1,j,k-1)],vi[id(i-1,j,k)],vi[id(i,j,k)],vi[id(i,j,k-1)],v);
      if(i&&j&&v!==f[id(i,j,k+1)]<0)quad(vi[id(i-1,j-1,k)],vi[id(i,j-1,k)],vi[id(i,j,k)],vi[id(i-1,j,k)],v)});
    const N=[],K=[],SI=[],SW=[],M=[],nv=P.length/3,E=h*.6;
    for(let v=0;v<nv;v++){const x=P[v*3],y=P[v*3+1],z=P[v*3+2];
      let a=this.d(x+E,y,z)-this.d(x-E,y,z),b=this.d(x,y+E,z)-this.d(x,y-E,z),c=this.d(x,y,z+E)-this.d(x,y,z-E),l=Math.hypot(a,b,c)||1;N.push(a/l,b/l,c/l);
      const ds=this.pr.map(q=>this.dp(q,x,y,z)),mn=Math.min(...ds),bw={};let r=0,g=0,bl=0,W=0,fu=0;
      ds.forEach((d,i)=>{const w=Math.exp(-(d-mn)/.018);if(w<.004)return;const q=this.pr[i];r+=q.col[0]*w;g+=q.col[1]*w;bl+=q.col[2]*w;fu+=q.fur*w;W+=w;const w2=Math.exp(-(d-mn)/.035);bw[q.b]=Math.max(bw[q.b]||0,w2)});
      r/=W;g/=W;bl/=W;fu/=W;let gl=this.rough;
      for(const q of this.sub){const d=this.dp(q,x,y,z),t=clamp(1-d/.02,0,1);if(t){r+=(q.col[0]-r)*t;g+=(q.col[1]-g)*t;bl+=(q.col[2]-bl)*t;gl+=(.25-gl)*t;fu*=1-t}}
      K.push(r,g,bl);M.push(gl,0,fu);
      const t=Object.entries(bw).sort((a,b)=>b[1]-a[1]).slice(0,4);let s=0;t.forEach(e=>s+=e[1]);for(let i=0;i<4;i++){SI.push(t[i]?+t[i][0]:0);SW.push(t[i]?t[i][1]/s:0)}}
    for(const q of this.rig){const o=P.length/3,g=q.geo,p=g.attributes.position,nn=g.attributes.normal;for(let i=0;i<p.count;i++){P.push(p.getX(i),p.getY(i),p.getZ(i));N.push(nn.getX(i),nn.getY(i),nn.getZ(i));K.push(...q.col);M.push(q.gloss,q.glow,0);SI.push(q.b,0,0,0);SW.push(1,0,0,0)}
      const ii=g.index;if(ii)for(let i=0;i<ii.count;i++)I.push(o+ii.getX(i));else for(let i=0;i<p.count;i++)I.push(o+i)}
    const G=new T.BufferGeometry(),A=(n,a,s)=>G.setAttribute(n,new T.Float32BufferAttribute(a,s));
    A('position',P,3);A('normal',N,3);A('color',K,3);A('mx',M,3);A('skinWeight',SW,4);G.setAttribute('skinIndex',new T.Uint16BufferAttribute(SI,4));G.setIndex(I);G.computeBoundingSphere();
    this.geo=G;this.pr.length&&(this.pr=this.pr);return this}
}
// headsets and phones get lighter shaders so the frame rate stays high
export const LOW=/OculusBrowser|Quest|Pico|Android|iPhone|iPad/i.test(navigator.userAgent)||/[?&]low/.test(location.search);
export const uT={value:0};
export const GAL=`uniform float uT;float gh(vec3 p){p=fract(p*vec3(.1031,.103,.0973));p+=dot(p,p.yxz+33.33);return fract((p.x+p.y)*p.z);}
float gn(vec3 x){vec3 i=floor(x),f=fract(x);f=f*f*(3.-2.*f);return mix(mix(mix(gh(i),gh(i+vec3(1,0,0)),f.x),mix(gh(i+vec3(0,1,0)),gh(i+vec3(1,1,0)),f.x),f.y),mix(mix(gh(i+vec3(0,0,1)),gh(i+vec3(1,0,1)),f.x),mix(gh(i+vec3(0,1,1)),gh(i+vec3(1,1,1)),f.x),f.y),f.z);}
vec3 galaxy(vec3 p){vec3 w=p*3.+vec3(0.,uT*.05,uT*.03);float a=gn(w+gn(w*1.7)*1.6),b=gn(w*2.3+7.);vec3 c=mix(vec3(.012,.01,.06),vec3(.5,.05,.55),smoothstep(.35,.85,a));c=mix(c,vec3(.03,.45,.75),smoothstep(.5,.9,b)*.8);c+=vec3(1.,.5,.75)*pow(a*b,4.)*3.;for(int k=0;k<2;k++){vec3 q=p*(k==0?26.:48.)+float(k)*9.,i=floor(q);float h=gh(i+3.);vec3 o=vec3(h,gh(i+11.),gh(i+23.))*.6+.2;float d=length(fract(q)-o);c+=step(.72,h)*smoothstep(.2,.0,d)*(1.3+sin(uT*3.+h*60.))*vec3(1.,.95,1.2);}return c;}`;
const NOISE=`float h3(vec3 p){p=fract(p*.3183+.1);p*=17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}
float n3(vec3 x){vec3 i=floor(x),f=fract(x);f=f*f*(3.-2.*f);return mix(mix(mix(h3(i),h3(i+vec3(1,0,0)),f.x),mix(h3(i+vec3(0,1,0)),h3(i+vec3(1,1,0)),f.x),f.y),mix(mix(h3(i+vec3(0,0,1)),h3(i+vec3(1,0,1)),f.x),mix(h3(i+vec3(0,1,1)),h3(i+vec3(1,1,1)),f.x),f.y),f.z);}`;
export function skinMat(fur='#ffffff'){
  const u={uFur:{value:new T.Color(fur)},uAmb:{value:new T.Color(.3,.3,.3)},uDir:{value:V(0,1,0)},uInf:{value:0},uBl:{value:0},uSp:{value:0},uCut:{value:0},uT};
  const m=new T.MeshStandardMaterial({vertexColors:true,envMapIntensity:.35});m.userData.u=u;
  m.onBeforeCompile=s=>{Object.assign(s.uniforms,u);
    s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nattribute vec3 mx;varying vec3 vMx;varying vec3 vRP;').replace('#include <begin_vertex>','#include <begin_vertex>\nvMx=mx;vRP=position;');
    s.fragmentShader=s.fragmentShader.replace('#include <common>','#include <common>\nvarying vec3 vMx;varying vec3 vRP;uniform vec3 uFur,uAmb,uDir;uniform float uInf,uBl,uSp,uCut;'+GAL+NOISE)
    .replace('#include <color_fragment>',`#include <color_fragment>
      ${LOW?'float nf=n3(vRP*vec3(120.,26.,90.)),ns=n3(vRP*22.);':'float nf=n3(vRP*vec3(150.,30.,110.))*.6+n3(vRP*vec3(70.,16.,60.))*.4,ns=n3(vRP*16.)*.6+n3(vRP*47.)*.4;'}
      float ce=0.;if(uCut!=0.){float yy=vRP.y+(n3(vRP*34.)-.5)*.07,arm=step(.262,abs(vRP.x));if(uCut>0.){if(yy<.52&&arm<.5)discard;}else if(yy>.52||arm>.5)discard;ce=(1.-arm)*smoothstep(.1,.0,abs(yy-.52));}
      float isG=step(.5,uSp)*(1.-step(1.5,uSp))*vMx.z,isAu=step(1.5,uSp)*(1.-step(2.5,uSp))*vMx.z,isS=step(2.5,uSp)*(1.-step(3.5,uSp))*vMx.z,isK=step(3.5,uSp)*vMx.z;vec3 fc=mix(uFur,vec3(1.,.62,.13),isAu);
      if(isS>0.){float ax=abs(vRP.x),bd=step(.02,vRP.y)*(1.-step(.945,vRP.y))+step(.27,ax)*(1.-step(.945,vRP.y));bd=min(bd,1.);vec3 q=vec3(.72,.025,.035);float w=smoothstep(.335,.325,vRP.y)*step(.27,ax)+smoothstep(.03,.024,ax)*step(.1,vRP.z)+smoothstep(.235,.225,vRP.y)*(1.-step(.27,ax));q=mix(q,vec3(1.,.97,.93),min(w,1.));float be=smoothstep(.035,.03,abs(vRP.y-.545))*(1.-step(.29,ax));q=mix(q,vec3(.03),be);fc=mix(fc,q,bd);isS*=bd;}
      if(isK>0.)fc=mix(vec3(.05,.042,.04),vec3(.17,.125,.1),smoothstep(.55,.85,nf));
      diffuseColor.rgb*=mix(vec3(.72+.55*ns),fc*(.66+.68*nf),vMx.z);diffuseColor.rgb*=1.-.92*isG;diffuseColor.rgb*=1.-.62*step(3.5,uSp)*(1.-vMx.z);
      float bl=0.;if(uBl>0.){bl=smoothstep(.0,.07,n3(vRP*13.+3.)*.65+n3(vRP*37.)*.35-(.78-uBl*.5))*step(vMx.y,.1);}bl=max(bl,ce);if(bl>0.)diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.23,.006,.01),bl*.93);`)
    .replace('#include <roughnessmap_fragment>','float roughnessFactor=clamp(vMx.x+(ns-.5)*.25,.05,1.);roughnessFactor=mix(mix(roughnessFactor,.24,isAu),.12,bl);')
    .replace('#include <emissivemap_fragment>',`
      ${LOW?'normal=normalize(normal+(nf-.5)*.3*vMx.z);':`normal=normalize(normal+(vec3(n3(vRP*90.),n3(vRP*90.+7.),n3(vRP*90.+13.))-.5)*mix(.2,.45,vMx.z*(1.-.7*isAu))*step(.12,vMx.x));`}
      float wl=.5+.5*dot(normal,normalize((viewMatrix*vec4(uDir,0.)).xyz)),fr=pow(1.-clamp(dot(normal,normalize(vViewPosition)),0.,1.),3.);
      totalEmissiveRadiance+=diffuseColor.rgb*uAmb*(.18+.95*wl*wl)+uAmb*fr*.3+diffuseColor.rgb*vMx.y*2.5+isAu*(1.-bl)*vec3(1.,.6,.15)*(fr*.7+pow(max(dot(normal,normalize(vec3(.3,.7,.6))),0.),14.)*.9);
      if(isG>0.)totalEmissiveRadiance+=isG*(1.-bl)*(galaxy(vRP*1.6)+fr*vec3(.3,.6,1.));
      if(uInf>0.||isK>0.){float cr=smoothstep(.07,.0,abs(n3(vRP*11.)-.5));totalEmissiveRadiance+=uInf*vMx.z*(cr*vec3(.75,1.5,.1)+fr*vec3(.25,.5,.03))+isK*(1.-bl)*(smoothstep(.035,.0,abs(n3(vRP*9.)-.5))*vec3(1.5,.24,.03)*(.7+.3*sin(uT*2.+vRP.y*9.))+fr*vec3(.3,.05,.02));}`)};
  m.customProgramCacheKey=()=>'skin';return m}
const c1=V(),c2=V(),c3=V(),m3=new T.Matrix4(),q3=new T.Quaternion(),q4=new T.Quaternion(),b1=V(),b2=V(),b3=V(),m2=new T.Matrix4(),q1=new T.Quaternion(),q2=new T.Quaternion(),a1=V(),a2=V(),a3=V(),a4=V(),a5=V(),m1=new T.Matrix4();
export class Creature{ // instance of a Sculpt with procedural limb animation
  constructor(S,fur){this.S=S;this.root=new T.Group();this.b={};const bs=S.bones.map(o=>{const b=new T.Bone();const p=o.par?S.bones[S.ix[o.par]].p:[0,0,0];b.position.set(o.p[0]-p[0],o.p[1]-p[1],o.p[2]-p[2]);b.userData.r=b.position.clone();this.b[o.n]=b;return b});
    S.bones.forEach((o,i)=>o.par?bs[S.ix[o.par]].add(bs[i]):this.root.add(bs[i]));
    this.mat=skinMat(fur);this.mesh=new T.SkinnedMesh(S.geo,this.mat);{if(!S.geo.boundingSphere)S.geo.computeBoundingSphere();const b=S.geo.boundingSphere;this.mesh.boundingSphere=new T.Sphere(b.center.clone(),b.radius*1.35+.45)}this.root.add(this.mesh);this.root.updateMatrixWorld(true);this.mesh.bind(new T.Skeleton(bs));this.ph=Math.random()*6;
    this.L=S.limbs.map(l=>{const g=n=>S.bones[S.ix[n]].p,A=V(...g(l.up)),B=V(...g(l.lo)),E=V(...l.end);const d1=B.clone().sub(A).normalize(),d2=E.clone().sub(B).normalize(),po=V(...(l.pole||[0,0,1]));if(l.fix){l={...l,p1:po.clone().addScaledVector(d1,-po.dot(d1)).normalize(),p2:po.clone().addScaledVector(d2,-po.dot(d2)).normalize(),tw:0}}return {...l,U:this.b[l.up],W:this.b[l.lo],l1:A.distanceTo(B),l2:B.distanceTo(E),d1:B.clone().sub(A).normalize(),d2:E.clone().sub(B).normalize(),E,pole:V(...(l.pole||[0,0,1])),t:E.clone()}})}
  aim(b,rest,from,to){ // point a bone along a direction given in root space
    b.parent.getWorldQuaternion(q1);this.root.getWorldQuaternion(q2);q1.invert().multiply(q2);a5.subVectors(to,from).normalize().applyQuaternion(q1);b.quaternion.setFromUnitVectors(rest,a5);b.updateMatrixWorld(true)}
  aim2(b,rest,p0,from,to,pole){const f=(d,p,m)=>{c2.copy(d).normalize();c3.copy(p).addScaledVector(c2,-p.dot(c2)).normalize();c1.crossVectors(c2,c3);return m.makeBasis(c1,c2,c3)};q3.setFromRotationMatrix(f(a5.subVectors(to,from),pole,m3));q4.setFromRotationMatrix(f(rest,p0,m3)).invert();q3.multiply(q4);this.root.getWorldQuaternion(q2);b.parent.getWorldQuaternion(q1);b.quaternion.copy(q1.invert().multiply(q2).multiply(q3));b.updateMatrixWorld(true)}
  solve(l,t){m1.copy(this.root.matrixWorld).invert();const A=l.U.getWorldPosition(a1).applyMatrix4(m1),d=a2.subVectors(t,A);let D=d.length();const mx=(l.l1+l.l2)*.995;if(D>mx){D=mx}if(D<Math.abs(l.l1-l.l2)+.02)D=Math.abs(l.l1-l.l2)+.02;d.normalize();
    const T1=A.clone().addScaledVector(d,D),x=(l.l1*l.l1-l.l2*l.l2+D*D)/(2*D),y=Math.sqrt(Math.max(l.l1*l.l1-x*x,0));a3.copy(l.pole).addScaledVector(d,-l.pole.dot(d)).normalize();
    if(l.fix){if(l.pv){l.pv.lerp(a3,.4);a3.copy(l.pv).addScaledVector(d,-l.pv.dot(d));if(a3.lengthSq()<1e-3)a3.copy(l.pole).addScaledVector(d,-l.pole.dot(d));a3.normalize()}else l.pv=a3.clone()}
    const k=A.clone().addScaledVector(d,x).addScaledVector(a3,y);if(l.fix){this.aim2(l.U,l.d1,l.p1,A,k,a3);this.aim2(l.W,l.d2,l.p2,k,T1,a3);return}this.aim(l.U,l.d1,A,k);this.aim(l.W,l.d2,k,T1)}
  // place a hand: palm at world point p, fingers along F, palm facing N, fingers curled 0..1
  palm(i,p,F,N,curl=0){const n=i?'R':'L',l=this.L[i],h=this.b['ha'+n],s=this.root.scale.x;b2.copy(F).normalize().negate();b3.copy(N).addScaledVector(b2,-N.dot(b2));if(b3.lengthSq()<1e-4)b3.set(b2.y,b2.z,b2.x).cross(b2);b3.normalize().negate();b1.crossVectors(b2,b3);
    a4.copy(p).addScaledVector(b2,.06*HS*s).addScaledVector(b3,.01*s).applyMatrix4(m2.copy(this.root.matrixWorld).invert());this.solve(l,a4);q2.setFromRotationMatrix(m1.makeBasis(b1,b2,b3));h.parent.getWorldQuaternion(q1);q1.invert().multiply(q2);if(l.fix){const A=l.d2;let w=2*Math.atan2(q1.x*A.x+q1.y*A.y+q1.z*A.z,q1.w);w-=Math.round((w-l.tw)/6.28319)*6.28319;w=clamp(l.tw+clamp(w-l.tw,-.3,.3),-3.6,3.6);l.tw=w;q3.setFromAxisAngle(A,w*.6);l.W.quaternion.multiply(q3);q1.premultiply(q3.invert());l.W.updateMatrixWorld(true)}h.quaternion.copy(q1);this.curl(n,curl)}
  curl(n,c){for(let k=1;k<5;k++){const f=this.b['f'+k+n],g=this.b['g'+k+n];if(f){f.rotation.x=.06+c*1.2;g.rotation.x=.06+c*1.45}}const t=this.b['th'+n];if(t)t.rotation.set(c*.7,0,(n==='L'?-1:1)*c*-.5)}
  anim(dt,sp,o={}){const S=this.S,st=S.stride||.5,c=Math.min(sp/2,1);this.ph+=dt*(sp/st*2.6+.0001);this.t=(this.t||Math.random()*9)+dt;const t=this.t,b=this.b,atk=o.atk||0;
    const body=b.hips||b.body;body.position.copy(body.userData.r);body.position.y+=Math.sin(t*1.7)*.012+Math.abs(Math.sin(this.ph))*.05*c+(o.lift||0);body.rotation.set((o.lean||0)*c+(S.fly?Math.sin(t)*.08:0),0,Math.sin(this.ph)*.05*c);
    if(b.chest)b.chest.rotation.set(-atk*.25+Math.sin(t*1.7)*.02,Math.sin(this.ph)*.1*c,0);if(b.chest&&o.slump)b.chest.rotation.x+=o.slump;
    if(b.head){b.head.rotation.set((o.look||0)+Math.sin(t*1.3)*.04-atk*.15,(o.turn||0)+Math.sin(t*.7)*.13*(1-c),Math.sin(t*.9)*.05+(S.twitch&&Math.sin(t*3.1)>.93?Math.sin(t*70)*.25:0))}
    if(b.jaw)b.jaw.rotation.x=.08+Math.sin(t*2)*.05+atk*.65+(o.jaw||0);
    if(S.chain)S.chain.forEach((n,i)=>{b[n].rotation.set(Math.sin(t*2.2-i*.8)*(S.fly?.16:.07)-(i<2?0:atk*.12),Math.sin(t*2.6+sp*.3-i*.9)*.2,0)});
    this.root.updateMatrixWorld(true);
    for(const l of this.L){const p=this.ph+l.ph*Math.PI*2,g=l.t.copy(l.E);
      if(l.arm){g.y+=Math.sin(t*1.6+l.ph*6)*.04;g.z+=Math.sin(p)*.2*c;if(o.hunt)g.lerp(a4.set(l.E.x*.55,l.reach[1]+Math.sin(t*5+l.ph*6)*.08,l.reach[2]),.75);if(atk)g.lerp(a4.set(l.E.x*.2,l.reach[1]-.2+Math.cos(atk*3)*.5,l.reach[2]+.25),atk)}
      else{const s=Math.sin(p),k=Math.cos(p);g.z+=k*st*.5*c;g.y+=Math.max(-s,0)*st*.45*c;if(o.air)g.y+=.12;if(l.front&&atk){g.y+=atk*.6;g.z+=atk*.35}}
      this.solve(l,g)}}
  dispose(){this.gone=true;(this.caps||[]).forEach(c=>c.dispose());this.root.removeFromParent();this.mat.dispose();this.mesh.skeleton.dispose()}
}
const LR=f=>{f(-1,'L',0);f(1,'R',.5)};
const HS=.95;
const seg=(p,e,r1,r2)=>{const a=V(...p),d=V(...e).sub(a),l=d.length(),P=[];for(let i=0;i<=4;i++){const t=-Math.PI/2+i/4*Math.PI/2;P.push(new T.Vector2(Math.max(.0001,Math.cos(t)*r1),Math.sin(t)*r1))}for(let i=0;i<=4;i++){const t=i/4*Math.PI/2;P.push(new T.Vector2(Math.max(.0001,Math.cos(t)*r2),l+Math.sin(t)*r2))}
  return new T.LatheGeometry(P,LOW?7:14).applyQuaternion(new T.Quaternion().setFromUnitVectors(V(0,1,0),d.normalize())).translate(...p)};
function hand(s,x,n,K2){ // gorilla hand: leathery palm, four fingers and a thumb, every finger on its own two bones
  const z=HS,H=(o,d,q)=>[x*(.36+o*z),.215-d*.975*z+q*.2*z,.135+d*.2*z+q*.975*z],b='ha'+n,PAD='#6d5249',LT='#57443e',NL='#8d7468';
  s.p('la'+n,H(0,-.07,0),H(0,.0,0),.047,.044,K2,.02).p(b,H(0,.0,0),H(0,.03,0),.04,.038,K2,.02).p(b,H(-.022,.05,0),H(.024,.05,0),.031*z,.031*z,K2,.02).p(b,H(-.03,.082,.002),H(.034,.08,.002),.0235*z,.0225*z,K2,.02);
  s.e(b,H(.028,.045,-.02),[.02*z,.03*z,.014*z],PAD,.012).e(b,H(-.024,.04,-.02),[.022*z,.026*z,.015*z],PAD,.012).e(b,H(0,.078,-.018),[.036*z,.013*z,.011*z],PAD,.01);
  [[-.041,.094,.036,.029,.021,-.045,.0172],[-.0135,.101,.041,.032,.022,-.012,.018],[.0145,.099,.039,.031,.022,.02,.0176],[.0415,.09,.031,.026,.019,.06,.0162]].forEach(([o,d,l1,l2,l3,sp,R],k)=>{k++;let p=[o,d,0],a=.12;s.bone('f'+k+n,H(...p),b);[[l1,R,R*.97,'f'],[l2,R*.97,R*.92,'g'],[l3,R*.92,R*.82,'g']].forEach(([l,r1,r2,bn],i)=>{const e=[p[0]+sp*l,p[1]+Math.cos(a)*l,p[2]-Math.sin(a)*l];if(i===1)s.bone('g'+k+n,H(...p),'f'+k+n);const B=bn+k+n;s.add(B,seg(H(...p),H(...e),r1*z,r2*z),K2,.5);
      if(i<2)s.add(B,new T.SphereGeometry(1,LOW?6:10,LOW?4:8).scale(r1*.86*z,r1*.7*z,r1*.5*z).translate(...H(p[0],p[1]+.002,p[2]+r1*.66)),LT,.6);
      if(i===2){s.add(B,new T.SphereGeometry(1,LOW?6:10,LOW?4:8).scale(r2*.78*z,r2*1.0*z,r2*.5*z).translate(...H(e[0],e[1],e[2]-r2*.62)),PAD,.55);s.add(B,new T.SphereGeometry(1,LOW?6:10,LOW?4:8).scale(r2*.72*z,r2*.85*z,r2*.3*z).rotateX(-a*.6).translate(...H(e[0],e[1]+.003,e[2]+r2*.8)),NL,.35)}p=e;a+=.14})});
  {const a=[-.036,.022,-.006],m=[-.074,.056,-.02],e=[-.09,.088,-.03];s.bone('th'+n,H(...a),b);s.add('th'+n,seg(H(...a),H(...m),.0225*z,.0195*z),K2,.5).add('th'+n,seg(H(...m),H(...e),.0195*z,.0165*z),K2,.5).add('th'+n,new T.SphereGeometry(1,10,8).scale(.013*z,.016*z,.008*z).translate(...H(e[0]+.003,e[1],e[2]-.011)),PAD,.55).add('th'+n,new T.SphereGeometry(1,10,8).scale(.012*z,.014*z,.005*z).translate(...H(e[0]-.002,e[1]+.002,e[2]+.0135)),NL,.35)}}
function ape(part){ // original gorilla: barrel chest, heavy brow, long thick arms, no legs and no tail
  const s=new Sculpt({h:part==='arms'?(LOW?.0115:.0095):part?.0145:LOW?.0225:.019,rough:.72,mr:.6}),F='#e8e8e8',D='#a6a6a6',K='#a98672',K2='#4b3a35',f=1;
  s.bone('hips',[0,.46,-.04]).bone('chest',[0,.7,.03],'hips').bone('head',[0,.98,.14],'chest');
  LR((x,n)=>s.bone('ua'+n,[x*.23,.86,.05],'chest').bone('la'+n,[x*.36,.54,0],'ua'+n).bone('ha'+n,[x*.36,.215,.135],'la'+n));
  if(part!=='arms'){
    if(part!=='head'){s.p('hips',[0,.3,-.02],[0,.6,0],.15,.188,F,.1,f).p('chest',[0,.7,.02],[0,.84,.05],.212,.19,F,.1,f).e('chest',[-.075,.755,.17],[.095,.085,.07],D,.05,f).e('chest',[.075,.755,.17],[.095,.085,.07],D,.05,f).e('hips',[0,.5,.12],[.12,.13,.08],D,.07,f).p('chest',[-.13,.86,.07],[.13,.86,.07],.1,.1,F,.07,f).p('chest',[0,.86,.02],[0,1.0,.06],.13,.12,F,.08,f)}
    s.e('head',[0,1.085,.125],[.158,.152,.165],F,.06,f).p('head',[-.07,.985,.165],[.07,.985,.165],.092,.092,F,.06,f).p('head',[0,1.2,.13],[0,1.15,-.01],.075,.06,F,.07,f); // skull with a low crest
    s.e('head',[-.057,1.09,.238],[.066,.06,.058],K,.03).e('head',[.057,1.09,.238],[.066,.06,.058],K,.03).e('head',[0,1.0,.262],[.098,.068,.08],K,.035).e('head',[0,.958,.25],[.076,.036,.06],K,.03); // face, muzzle, chin
    s.p('head',[-.1,1.14,.243],[-.015,1.137,.287],.027,.026,K2,.025).p('head',[.015,1.137,.287],[.1,1.14,.243],.026,.027,K2,.025); // heavy brow
    s.e('head',[0,1.052,.318],[.034,.02,.022],K2,.018).e('head',[-.024,1.045,.322],[.021,.018,.018],K2,.014).e('head',[.024,1.045,.322],[.021,.018,.018],K2,.014); // wide nose
    s.add('head',new T.TubeGeometry(new T.CatmullRomCurve3([V(-.066,.985,.308),V(-.034,.973,.335),V(0,.976,.344),V(.034,.973,.335),V(.066,.985,.308)]),20,.0044,6),'#2e1511',.4);
    LR(x=>s.add('head',new T.SphereGeometry(1,10,8).scale(.0095,.0075,.006).translate(x*.022,1.041,.3395),'#120706',.3));
    LR(x=>{s.e('head',[x*.168,1.085,.085],[.022,.045,.036],K2,.02).e('head',[x*.182,1.085,.093],[.012,.028,.022],K,.01);s.eye2('head',[x*.057,1.088,.272],.0325,x,'#5d463d')})}
  if(part!=='head')LR((x,n)=>{const q=part==='arms';if(!q)s.e('ua'+n,[x*.235,.85,.05],[.11,.115,.11],F,.06,f);s.p('ua'+n,[x*.23,.86,.05],[x*.36,.54,0],q?.07:.1,q?.066:.086,F,.05,f).p('la'+n,[x*.36,.54,0],[x*.36,.4,.05],q?.07:.086,q?.072:.084,F,.04,f).p('la'+n,[x*.36,.4,.05],[x*.36,.262,.114],q?.072:.084,q?.054:.06,F,.03,f);hand(s,x,n,K2)});
  if(part!=='head')LR((x,n,p)=>s.limb('ua'+n,'la'+n,[x*.36,.215,.135],{ph:p,front:part?undefined:1,fix:1,pole:[x*.55,part?-.2:0,-1]}));
  s.stride=.85;return s.build()}
const humanoid=(s,o)=>{ // shared bones for upright monsters
  const [H,W,sh,arm]=[o.h,o.w,o.sh,o.arm];s.bone('hips',[0,H*.47,0]).bone('chest',[0,H*.66,.02],'hips').bone('head',[0,H*.84,o.hz||.08],'chest').bone('jaw',[0,H*.84,(o.hz||.08)+.02],'head');
  LR((x,n,p)=>{const S=[x*sh,H*.76,0],E=[x*(sh+.13),H*.76-arm*.5,-.05],Q=[x*(sh+.12),H*.76-arm,.1],J=[x*W,H*.45,0],N=[x*W*1.15,H*.24,.06],A=[x*W*1.1,.07,0];o['S'+n]=S;o['E'+n]=E;o['Q'+n]=Q;o['J'+n]=J;o['N'+n]=N;o['A'+n]=A;
    s.bone('ua'+n,S,'chest').bone('la'+n,E,'ua'+n).bone('ul'+n,J,'hips').bone('ll'+n,N,'ul'+n).limb('ua'+n,'la'+n,Q,{ph:p+.5,arm:1,reach:[0,H*.72,arm*.8],pole:[x,-.6,-.5]}).limb('ul'+n,'ll'+n,A,{ph:p,pole:[x*.15,0,1]})});s.stride=o.st||.8;return o};
const M={
hollow(){const s=new Sculpt({h:.034,rough:.5,noise:.006,nf:22}),c='#cfc4b4',d='#8d6f68',o=humanoid(s,{h:2.35,w:.13,sh:.25,arm:1.25,st:1});
  s.p('hips',[0,1.08,0],[0,1.3,-.03],.12,.08,c).p('chest',[0,1.42,-.03],[0,1.75,0],.1,.15,c,.12);for(let i=0;i<5;i++)LR(x=>s.p('chest',[x*.05,1.4+i*.075,.1],[x*.17,1.44+i*.075,.0],.017,.017,c,.02));
  s.p('chest',[0,1.75,0],[0,1.93,.06],.06,.05,c).p('head',[0,1.95,.06],[0,2.2,.05],.1,.13,c,.05).cut('head',[0,2.05,.17],[.035,.2,.09],'#4a0b0c',.02);
  for(let i=0;i<7;i++)LR(x=>s.fang('head',[x*.045,1.9+i*.05,.155],[-x,0,.5],.06,.011));LR((x,n)=>{s.eye('head',[x*.095,2.13,.135],.026,'#ffd9a0',1.2,[x*.4,0,1]);s.p('ua'+n,o['S'+n],o['E'+n],.055,.035,c).p('la'+n,o['E'+n],o['Q'+n],.045,.035,c,.03).p('ul'+n,o['J'+n],o['N'+n],.075,.045,c).p('ll'+n,o['N'+n],o['A'+n],.05,.03,d).p('ll'+n,[o['A'+n][0],.04,-.05],[o['A'+n][0]*1.2,.03,.2],.04,.02,d,.03);
    const Q=o['Q'+n];for(let i=0;i<4;i++){const a=Q[0]+(i-1.5)*.035;s.p('la'+n,[Q[0],Q[1],Q[2]],[a,Q[1]-.18,Q[2]+.05],.024,.014,d,.02);s.fang('la'+n,[a,Q[1]-.17,Q[2]+.05],[0,-1,.3],.14,.013,'#2a1c1a')}});
  s.twitch=1;return s.build()},
gulper(){const s=new Sculpt({h:.045,rough:.38,noise:.014,nf:12}),c='#8d4f45',d='#5a2a2c',o=humanoid(s,{h:1.95,w:.27,sh:.5,arm:1.05,st:.65,hz:.2});
  s.e('hips',[0,.98,.08],[.47,.44,.42],c,.15).e('chest',[0,1.38,0],[.45,.3,.32],c,.2).cut('hips',[0,.98,.46],[.32,.24,.26],'#3d0508',.05).e('hips',[0,.88,.36],[.13,.05,.22],'#b8434a',.04);
  for(let i=0;i<13;i++){const a=i/13*6.283;s.fang('hips',[Math.cos(a)*.31,.98+Math.sin(a)*.235,.42-Math.abs(Math.cos(a))*.1],[-Math.cos(a),-Math.sin(a),.35],.15,.03)}
  s.e('head',[0,1.66,.16],[.15,.14,.16],c,.12);[[-.07,1.7,.29],[.08,1.72,.28],[0,1.63,.31],[.11,1.62,.25]].forEach((p,i)=>s.eye('head',p,.022+i%2*.012,'#ff8a3a',1.3));
  LR((x,n)=>{s.p('ua'+n,o['S'+n],o['E'+n],.16,.12,c,.12).p('la'+n,o['E'+n],o['Q'+n],.13,.17,d).p('ul'+n,o['J'+n],o['N'+n],.17,.12,c,.12).p('ll'+n,o['N'+n],o['A'+n],.12,.1,d).e('ll'+n,[o['A'+n][0],.07,.06],[.13,.07,.19],d);const Q=o['Q'+n];for(let i=0;i<3;i++)s.p('la'+n,Q,[Q[0]+(i-1)*.1,Q[1]-.2,Q[2]+.08],.075,.045,d,.04)});
  [[-.25,1.55,-.1],[.3,1.45,-.15],[.05,1.55,-.24],[-.35,1.3,-.12]].forEach(p=>s.e('chest',p,[.09,.09,.09],'#c98a5c',.05));return s.build()},
stitchleg(){const s=new Sculpt({h:.038,rough:.35,noise:.008,nf:20}),c='#3a3134',d='#7b2630';
  s.bone('body',[0,.95,0]).bone('head',[0,.98,.42],'body').bone('jaw',[0,.93,.42],'head').e('body',[0,.95,-.32],[.33,.29,.42],c,.12).e('body',[0,.95,.14],[.22,.17,.26],d,.12).p('head',[0,1.0,.42],[0,1.05,.52],.13,.14,'#d8cbb0',.06).e('head',[0,.95,.6],[.085,.055,.09],'#d8cbb0',.05);
  LR(x=>{s.cut('head',[x*.06,1.06,.65],[.042,.045,.06],'#120506',.015).ball('head',[x*.06,1.06,.625],.018,'#ff3b1f',.1,3)});s.p('jaw',[-.06,.86,.45],[0,.85,.62],.03,.03,'#d8cbb0',.03).p('jaw',[.06,.86,.45],[0,.85,.62],.03,.03,'#d8cbb0',.03);
  for(let i=0;i<5;i++)s.fang('head',[(i-2)*.03,.92,.66-Math.abs(i-2)*.015],[0,-1,.1],.07,.01);
  for(let i=0;i<4;i++)LR((x,n)=>{const z=.24-i*.16,f=(1.5-i)*.42,J=[x*.17,.95,z],N=[x*.62,1.42,z+f*.55],A=[x*.92,.03,z+f*1.25],u='u'+n+i,l='l'+n+i;s.bone(u,J,'body').bone(l,N,u).p(u,J,N,.055,.035,c,.05).p(l,N,A,.045,.013,c,.025).p(l,N,[N[0]*1.04,N[1]+.12,N[2]],.03,.004,d,.02).limb(u,l,A,{ph:(i%2?0:.5)+(x>0?.5:0),pole:[x*.6,1,0],front:i===0})});
  s.stride=.6;return s.build()},
lantern(){const s=new Sculpt({h:.038,rough:.22,noise:.006,nf:16}),c='#26424b',d='#5f8d8a';s.fly=.35;s.bone('body',[0,1.35,0]).bone('head',[0,1.35,.1],'body').bone('jaw',[0,1.2,-.05],'head').bone('t0',[0,1.2,-.3],'body');
  s.e('body',[0,1.4,-.12],[.4,.36,.42],c,.12).e('head',[0,1.5,.18],[.33,.2,.28],c,.1).cut('head',[0,1.27,.36],[.3,.15,.34],'#2a0410',.03).p('jaw',[-.24,1.08,.05],[0,1.03,.42],.075,.07,c,.05).p('jaw',[.24,1.08,.05],[0,1.03,.42],.075,.07,c,.05);
  for(let i=0;i<9;i++){const a=(i-4)*.25;s.fang('head',[Math.sin(a)*.27,1.38,.14+Math.cos(a)*.3],[0,-1,.15],.2-Math.abs(i-4)*.02,.016);if(i%2)s.fang('jaw',[Math.sin(a)*.22,1.09,.1+Math.cos(a)*.31],[0,1,.1],.24,.017)}
  LR(x=>s.eye('head',[x*.23,1.57,.32],.055,'#a8f0dc',.7,[x*.6,.1,1]).p('body',[x*.36,1.4,-.1],[x*.68,1.55,-.35],.045,.008,d,.06).p('body',[x*.36,1.3,-.1],[x*.6,1.2,-.4],.04,.008,d,.06));
  let q=[0,1.68,.05];[[0,1.95,.15],[0,2.1,.38],[0,2.02,.62]].forEach(p=>{s.p('head',q,p,.026,.018,d,.03);q=p});s.ball('head',[0,1.97,.65],.075,'#ffe08a',.1,3.2);
  s.chain=['t0'];for(let i=1;i<5;i++){s.bone('t'+i,[0,1.2-i*.17,-.3-i*.07],'t'+(i-1));s.chain.push('t'+i)}for(let i=0;i<5;i++)[-1,0,1].forEach(x=>s.p('t'+i,[x*.14,1.22-i*.17,-.28-i*.07],[x*.16+Math.sin(i*2+x)*.03,1.05-i*.17,-.35-i*.07],.05-i*.009,.041-i*.009,i%2?d:c,.03));s.stride=1;return s.build()},
broodhound(){const s=new Sculpt({h:.036,rough:.33,noise:.01,nf:17}),c='#8a2f2c',d='#d2a891';s.bone('hips',[0,.8,-.42]).bone('chest',[0,.88,.2],'hips').bone('head',[0,1.02,.56],'chest').bone('jaw',[0,.95,.58],'head');
  s.p('hips',[0,.8,-.42],[0,.84,-.1],.16,.13,c,.1).p('chest',[0,.84,-.08],[0,.88,.25],.15,.23,c,.12).p('chest',[0,.95,.3],[0,1.02,.56],.13,.1,c,.08).p('head',[0,1.04,.58],[0,1.02,.95],.13,.065,d,.05).p('jaw',[0,.93,.6],[0,.9,.92],.07,.045,c,.02).cut('head',[0,.965,.86],[.07,.022,.24],'#3a0508',.02);
  for(let i=0;i<7;i++)LR(x=>{s.fang('head',[x*(.075-i*.004),.985,.68+i*.042],[x*.2,-1,0],.085,.011);if(i%2)s.fang('jaw',[x*.045,.93,.68+i*.04],[x*.2,1,0],.075,.01)});
  LR(x=>{s.eye('head',[x*.085,1.11,.68],.028,'#fff07a',1.8,[x*.6,.1,1]).p('head',[x*.09,1.13,.52],[x*.17,1.28,.36],.04,.01,c,.03);for(let i=0;i<5;i++)s.p('chest',[x*.02,1.02,-.08+i*.09],[x*.215,.82,-.05+i*.09],.018,.014,d,.02)});
  for(let i=0;i<8;i++)s.fang(i<3?'hips':'chest',[0,.96+i*.015,-.42+i*.1],[0,1,-.5],.17,.026,'#e0c9a8');
  s.p('hips',[0,.82,-.55],[0,.95,-.85],.05,.03,c).p('hips',[0,.95,-.85],[0,1.2,-1.0],.03,.01,d,.03);
  LR((x,n,p)=>{const mk=(u,l,par,J,N,A,q,fr)=>s.bone(u,J,par).bone(l,N,u).p(u,J,N,.11,.055,c,.07).p(l,N,A,.055,.032,d,.03).e(l,[A[0],.045,A[2]+.05],[.06,.045,.1],c,.03).limb(u,l,A,{ph:q,pole:[0,0,fr?-1:1],front:fr});mk('fu'+n,'fl'+n,'chest',[x*.16,.8,.24],[x*.2,.42,.14],[x*.19,.07,.26],p,1);mk('bu'+n,'bl'+n,'hips',[x*.13,.74,-.42],[x*.18,.42,-.3],[x*.18,.07,-.5],p+.4,0)});s.stride=1.1;return s.build()},
choir(){const s=new Sculpt({h:.042,rough:.42,noise:.01,nf:13}),c='#a8877c',d='#6d4149';s.bone('body',[0,.8,0]).bone('head',[0,1.6,.1],'body').e('body',[0,.42,-.05],[.58,.42,.55],d,.2).e('body',[0,.95,-.03],[.44,.5,.38],c,.2).e('head',[0,1.62,.1],[.17,.22,.18],c,.12);
  const face=(b,x,y,z,r,yaw)=>{const k=Math.sin(yaw),w=Math.cos(yaw);s.e(b,[x,y,z],[r,r*1.25,r],c,.07).cut(b,[x+k*r*.95,y-r*.4,z+w*r*.95],[r*.38,r*.52,r*.45],'#2b0508',.02);LR(q=>{const ex=x+k*r*.85+w*q*r*.42,ez=z+w*r*.85-k*q*r*.42;s.cut(b,[ex,y+r*.4,ez],[r*.24,r*.2,r*.3],'#170406',.015).ball(b,[ex-k*r*.05,y+r*.4,ez-w*r*.05],r*.13,'#f8f0ff',.1,1.8)})};
  face('head',0,1.64,.14,.18,0);face('body',-.34,1.2,.18,.16,-.6);face('body',.36,1.08,.2,.17,.6);face('body',-.08,.98,.36,.17,-.1);face('body',.3,.62,.42,.15,.4);face('body',-.38,.7,.36,.16,-.5);face('body',0,1.15,-.36,.16,3.1);
  LR((x,n,p)=>{const J=[x*.38,1.25,0],N=[x*.8,1.0,.1],A=[x*.78,.45,.45];s.bone('u'+n,J,'body').bone('l'+n,N,'u'+n).p('u'+n,J,N,.09,.055,c,.1).p('l'+n,N,A,.055,.04,c,.04);for(let i=0;i<4;i++)s.p('l'+n,A,[A[0]+(i-1.5)*.06,A[1]-.14,A[2]+.1],.025,.01,d,.02);s.limb('u'+n,'l'+n,A,{ph:p,arm:1,reach:[0,1.2,.95],pole:[x,.4,-.4]})});s.stride=.6;return s.build()},
mender(){const s=new Sculpt({h:.036,rough:.45,noise:.005,nf:20}),c='#b9b39c',d='#4d5a50',o=humanoid(s,{h:2.15,w:.15,sh:.3,arm:.95,st:.75,hz:.12});s.p('hips',[0,1.0,0],[0,1.35,0],.15,.13,d,.1).p('chest',[0,1.38,0],[0,1.6,-.02],.16,.2,d,.1).p('hips',[0,.95,0],[0,.45,0],.17,.27,d,.1).e('chest',[0,1.72,-.18],[.2,.16,.17],c,.12);
  s.p('chest',[0,1.62,.03],[0,1.8,.12],.07,.06,c).e('head',[0,1.9,.14],[.13,.16,.14],c,.05);[[0,1.93,.27,.05],[-.075,1.99,.23,.03],[.08,1.86,.24,.034],[-.06,1.84,.25,.022]].forEach(p=>s.add('head',new T.TorusGeometry(p[3],.01,8,18).translate(p[0],p[1],p[2]),'#8a6a3a',.25).ball('head',[p[0],p[1],p[2]-.008],p[3]*.85,'#7dff9a',.05,1.5));
  LR((x,n)=>{const Q=o['Q'+n];s.p('ua'+n,o['S'+n],o['E'+n],.075,.05,d).p('la'+n,o['E'+n],Q,.055,.045,c,.04).p('ul'+n,o['J'+n],o['N'+n],.09,.06,d).p('ll'+n,o['N'+n],o['A'+n],.055,.04,d).p('ll'+n,[o['A'+n][0],.05,-.04],[o['A'+n][0],.04,.18],.05,.035,'#26201e',.03);
    const g=new T.SphereGeometry(1,16,12);g.scale(.012,.4,.06).translate(Q[0],Q[1]-.36,Q[2]+.02);s.add('la'+n,g,'#aeb8b8',.12);s.fang('la'+n,[Q[0]+x*.05,Q[1],Q[2]],[0,-1,.5],.38,.02,'#8c9696',.5)});
  LR((x,n,p)=>{const J=[x*.14,1.72,-.24],N=[x*.62,2.0,-.2],A=[x*.55,1.55,.3];s.bone('xu'+n,J,'chest').bone('xl'+n,N,'xu'+n).p('xu'+n,J,N,.035,.025,c,.04).p('xl'+n,N,A,.028,.015,c,.02).fang('xl'+n,A,[-x*.3,-.5,1],.2,.016,'#aeb8b8').limb('xu'+n,'xl'+n,A,{ph:p,arm:1,reach:[0,1.8,.8],pole:[x,1,-.2]})});return s.build()},
drip(){const s=new Sculpt({h:.04,rough:.12,noise:.012,nf:11}),c='#1d2a1c',d='#57732e';s.bone('body',[0,.15,-.3]);s.chain=[];const pts=[[0,.2,-.95],[0,.17,-.6],[0,.2,-.25],[0,.5,-.08],[0,.85,-.1],[0,1.2,0],[0,1.5,.12]];
  s.p('body',pts[0],pts[1],.05,.15,c,.08).p('body',pts[1],pts[2],.17,.24,c,.1).e('body',[0,.08,-.25],[.5,.1,.55],d,.1);
  for(let i=2;i<6;i++){s.bone('c'+i,pts[i],i===2?'body':'c'+(i-1));s.chain.push('c'+i);s.p('c'+i,pts[i],pts[i+1],.23-(i-2)*.025,.21-(i-2)*.025,i%2?c:d,.08);LR(x=>s.p('c'+i,[x*.15,pts[i][1]+.15,pts[i][2]+.1],[x*.36,pts[i][1]+.02,pts[i][2]+.25],.028,.006,d,.04))}
  s.bone('head',[0,1.52,.12],'c5');s.e('head',[0,1.62,.18],[.25,.27,.23],c,.1).cut('head',[0,1.62,.38],[.15,.17,.24],'#4d0d12',.03);for(let r=0;r<2;r++)for(let i=0;i<10;i++){const a=i/10*6.283+r*.3,q=.155-r*.045;s.fang('head',[Math.cos(a)*q,1.62+Math.sin(a)*q*1.1,.375-r*.08],[-Math.cos(a),-Math.sin(a),.5],.085,.013)}
  for(let i=0;i<6;i++){const a=i/6*3.14+.26;s.ball('head',[Math.cos(a)*.22,1.68+Math.sin(a)*.17,.29],.02,'#c8ff3d',.1,2.4)}s.stride=1;return s.build()}};
export const MON=[['hollow','Hollow','Splits its face open. Fast in long corridors.',4.3],['gulper','Gulper','Slow. The stomach is the mouth.',3],['stitchleg','Stitchleg','Eight legs, borrowed skull.',4.6],['lantern','Lantern','Floats. Follow the light and you die.',3.7],['broodhound','Broodhound','Runs you down. Break its line of sight.',5.1],['choir','Choir','Everyone it ate is still singing.',2.8],['mender','Mender','Four arms, all of them sharp.',3.9],['drip','Drip','Slides out of the drains.',3.6]];
export async function buildAll(tick){const R={};R.ape=ape();await tick('Growing apes…');R.arms=ape('arms');R.apeHead=ape('head');for(const m of MON){await tick('Waking '+m[1]+'…');R[m[0]]=M[m[0]]()}
  const g=new Sculpt({h:.018,rough:.25,noise:.012,nf:40});g.bone('b',[0,0,0]).p('b',[-.05,0,0],[.05,.02,0],.045,.035,'#8e1418').e('b',[.02,.03,.03],[.04,.03,.03],'#c0403a');R.gib=g.build();const br=new Sculpt({h:.014,rough:.3,noise:.009,nf:75});br.bone('b',[0,0,0]).e('b',[0,0,0],[.05,.036,.042],'#c98078').e('b',[.03,-.01,.01],[.03,.026,.03],'#a8484a');R.brain=br.build();const sd=new Sculpt({h:.013,rough:.5,mr:.5});sd.bone('b',[0,0,0]).e('b',[0,0,0],[.055,.012,.045],'#e8e8e8',.02,1).e('b',[0,-.011,0],[.05,.009,.04],'#e6d8bd',.008).e('b',[0,-.02,0],[.042,.008,.034],'#8e1418',.008);R.shard=sd.build();const ag=new Sculpt({h:.018,rough:.7,mr:.6});ag.bone('laL',[0,0,0]).bone('haL',[0,0,0]);ag.p('laL',[-.25,.81,.045],[-.36,.54,0],.09,.086,'#e8e8e8',.04,1).p('laL',[-.36,.54,0],[-.36,.4,.05],.086,.084,'#e8e8e8',.04,1).p('laL',[-.36,.4,.05],[-.36,.262,.114],.084,.06,'#e8e8e8',.03,1).e('laL',[-.235,.85,.05],[.075,.05,.075],'#8e1418',.02).e('laL',[-.2,.86,.07],[.03,.03,.03],'#c0403a',.02).p('laL',[-.25,.82,.045],[-.205,.93,.055],.022,.024,'#e6d8bd',.01).e('laL',[-.2,.94,.055],[.035,.03,.032],'#efe4cc',.01);hand(ag,-1,'L','#4b3a35');R.armGib=ag.build();R.armGib.geo.translate(.36,-.54,0);R.apeHead.geo.translate(0,-1.06,-.12);
  const cp=new Sculpt({h:.0125,rough:.16,noise:.007,nf:48,mr:.5});cp.bone('b',[0,0,0]).e('b',[0,-.012,0],[.172,.036,.155],'#7d0f14',.03);for(let i=0;i<13;i++){const a=i*2.4,q=.03+i*.0095;cp.p('b',[Math.cos(a)*q,.02,Math.sin(a)*q],[Math.cos(a+.9)*q,.034,Math.sin(a+.9)*q],.017,.02,i%3?'#b8434c':'#d3848a',.014)}for(let i=0;i<9;i++){const a=i/9*6.28;cp.p('b',[Math.cos(a)*.15,.0,Math.sin(a)*.135],[Math.cos(a)*.16,.03+(i%3)*.016,Math.sin(a)*.145],.013,.006,'#e8c96a',.012)}cp.p('b',[0,0,-.095],[0,.075,-.1],.026,.024,'#e6d8bd',.008).e('b',[0,.08,-.1],[.034,.016,.03],'#efe4cc',.006).p('b',[0,.08,-.1],[.004,.115,-.1],.009,.007,'#f1d9a0',.004);R.cap=cp.build();
  const ey=new Sculpt({h:.012,rough:.1});ey.bone('b',[0,0,0]).p('b',[0,0,-.02],[.02,-.03,-.09],.012,.008,'#8e1418').eye('b',[0,0,0],.03,'#d9862a');R.eye=ey.build();
  const b=new Sculpt({h:.018,rough:.4});b.bone('b',[0,0,0]).p('b',[-.1,0,0],[.1,0,0],.018,.018,'#e6d8bd').e('b',[-.11,.015,0],[.03,.028,.028],'#e6d8bd').e('b',[.1,.0,0],[.055,.045,.045],'#8e1418',.03);R.bone=b.build();return R}
