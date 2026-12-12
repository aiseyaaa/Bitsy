/*
 * PC Parts 3D Kit: the procedural models used by Game 3 (Build-a-PC).
 *
 * Ported from "PC Parts 3D Kit" (the builder block of that page) to an ES
 * module for Three.js r160. 1 unit = 100 mm: build3d/parts.js scales every
 * model by 0.1 to get metres. Changes from the original page:
 *   - texture colour spaces use the r160 API (colorSpace),
 *   - fans are marked with userData.spin = 'z' instead of an animation list,
 *   - RGB lights have one fixed colour instead of a colour cycle,
 *   - Board(full, bare) and Case(skip, noSide) take an extra flag,
 *   - Slim() can use the game's own screen and power LED materials,
 *   - the network rack's blinking lights and the RGB lights are tagged
 *     (userData.blink, userData.rgb) so the game animates them,
 *   - the lab room has no point lights (the game lights the scene).
 * Generated from the kit page; edit with care, the code is kept close to the
 * original so it can be compared.
 */
/* eslint-disable */
import * as THREE from 'three';
const T=THREE,V=(x,y,z)=>new T.Vector3(x,y,z),PI=Math.PI;
const OPT={};
export function setKitOptions(o){Object.assign(OPT,o)}
const M=(c,m=.4,r=.5,o)=>new T.MeshStandardMaterial(Object.assign({color:c,metalness:m,roughness:r},o));
const box=(p,w,h,d,m,x=0,y=0,z=0)=>{const o=new T.Mesh(new T.BoxGeometry(w,h,d),m);o.position.set(x,y,z);p.add(o);return o};
const cyl=(p,r,h,m,x=0,y=0,z=0)=>{const o=new T.Mesh(new T.CylinderGeometry(r,r,h,32),m);o.position.set(x,y,z);p.add(o);return o};
const lab=(g,t)=>(g.userData.label=t,g);
const np=(o,t)=>{o.userData.label=t;o.userData.noPill=1;return o};
const dnd=(o,kind,pull,opt)=>{o.userData.dnd=Object.assign({kind,pull:pull.clone()},opt);return o};
const steel=M(0xb8bcc4,.9,.35),dark=M(0x1a1c21,.5,.5),blk=M(0x0b0c0e,.3,.6),gold=M(0xd4af37,1,.25),pcb=M(0x0f5a34,.1,.6),hs=M(0x40454f,.9,.35),cu=M(0xb87333,1,.3);
const glow=o=>{const m=new T.MeshStandardMaterial({color:0x111111,emissive:0xff00ff,emissiveIntensity:1.6});m.emissive.setHSL(o%1,1,.5);m.userData.rgb=o%1;return m};
function tex(t,s,bg,fg,w,h){const c=document.createElement('canvas');c.width=512;c.height=Math.max(32,Math.round(512*h/w));const x=c.getContext('2d'),H=c.height;x.fillStyle=bg;x.fillRect(0,0,512,H);x.fillStyle=fg;x.textAlign='center';x.textBaseline='middle';x.font='bold '+(s?H*.4:H*.55)+'px sans-serif';x.fillText(t,256,s?H*.35:H*.5,480);if(s){x.font=H*.24+'px sans-serif';x.fillText(s,256,H*.74,480)}const q=new T.CanvasTexture(c);q.colorSpace=T.SRGBColorSpace;q.anisotropy=8;return q}
const st=(g,t,s,w,h,bg,fg,x,y,z,rx=0,ry=0)=>{const m=new T.Mesh(new T.PlaneGeometry(w,h),new T.MeshStandardMaterial({map:tex(t,s,bg,fg,w,h),roughness:.5,metalness:.1}));m.position.set(x,y,z);m.rotation.set(rx,ry,0);g.add(m)};
const cable=(g,a,b,r=.05,sag=.3)=>{const P=[a,a.clone().lerp(b,.25),a.clone().lerp(b,.5),a.clone().lerp(b,.75),b];P[1].x+=sag*.4;P[2].x+=sag;P[3].x+=sag*.4;g.add(new T.Mesh(new T.TubeGeometry(new T.CatmullRomCurve3(P),40,r,8),M(0x0a0a0a,.1,.8)))};

let BLD=null;
const blade=()=>{if(BLD)return BLD;const w=.2,L=.3,sh=new T.Shape();sh.moveTo(0,-w*.35);sh.quadraticCurveTo(L*.5,-w*.95,L,-w*.3);sh.quadraticCurveTo(L*1.03,w*.25,L*.78,w*.55);sh.quadraticCurveTo(L*.4,w*.95,0,w*.45);sh.closePath();return BLD=new T.ExtrudeGeometry(sh,{depth:.006,bevelEnabled:false,curveSegments:10})};
const tbl=(g,rows,w,h,x,y,z,rx,ry,bg,fg,bar)=>{const c=document.createElement('canvas');c.width=512;c.height=Math.round(512*h/w);const q=c.getContext('2d'),n=rows.length,lh=c.height*(bar?.68:1)/n;
 q.fillStyle=bg;q.fillRect(0,0,512,c.height);q.fillStyle=fg;q.textAlign='left';q.textBaseline='middle';rows.forEach((r,i)=>{q.font=(i?'':'bold ')+Math.min(lh*.66,44)+'px monospace';q.fillText(r,16,lh*(i+.5),480)});
 if(bar)for(let i=0,px=24;i<64&&px<480;i++){const bw=1+(i*7%4);q.fillRect(px,c.height*.72,bw*2,c.height*.22);px+=bw*2+2+(i%3)}
 const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;t.anisotropy=8;const m=new T.Mesh(new T.PlaneGeometry(w,h),new T.MeshStandardMaterial({map:t,roughness:.5,metalness:.1}));m.position.set(x,y,z);m.rotation.set(rx,ry,0);g.add(m)};
function fan(s=1.2,d=.25,frame=true){const g=new T.Group(),hr=s*.46,k=s/1.2,bm=new T.MeshStandardMaterial({color:0x2c313a,metalness:.25,roughness:.35}),P2=Math.PI*2;
 if(frame){const sh=rrp(new T.Shape(),s,s,s*.06),h=new T.Path();h.absarc(0,0,hr,0,P2,true);sh.holes.push(h);
  [[-1,-1],[1,-1],[1,1],[-1,1]].forEach(([a,b])=>{const c=new T.Path();c.absarc(a*s*.43,b*s*.43,s*.03,0,P2,true);sh.holes.push(c)});
  const f=new T.Mesh(new T.ExtrudeGeometry(sh,{depth:d,bevelEnabled:false,curveSegments:32}),dark);f.position.z=-d/2;g.add(f);
  ring(g,Ci(hr*1.06),Ci(hr),M(0x2f3239,.4,.5),.012,d/2);
  const r=new T.Mesh(new T.TorusGeometry(hr,.012*s,8,64),glow(.55));r.position.z=d/2;g.add(r);
  for(let i=0;i<4;i++){const a=new T.Group();a.rotation.z=Math.PI/4+i*Math.PI/2;box(a,s*.3,s*.03,d*.12,dark,s*.315,0,-d*.32);g.add(a)}}
 const rt=new T.Group();g.add(rt);cyl(rt,s*.17,d*.6,blk).rotation.x=PI/2;
 const cap=new T.Mesh(new T.SphereGeometry(s*.17,24,8,0,P2,0,Math.PI/2),M(0x15171b,.5,.3));cap.rotation.x=PI/2;cap.scale.y=.4;cap.position.z=d*.3;rt.add(cap);
 const gr=new T.Mesh(new T.TorusGeometry(s*.1,.006*s,6,32),gold);gr.position.z=d*.3+s*.055;rt.add(gr);
 for(let i=0;i<11;i++){const a=new T.Group();a.rotation.z=i*P2/11;const b=new T.Mesh(blade(),bm);b.scale.setScalar(k);b.position.x=s*.14;b.rotation.x=.55;a.add(b);rt.add(a)}
 rt.userData.spin='z';return lab(g,'Case fan')}

function RAM(){const g=new T.Group(),L=1.33,H=.31,sp=M(0x2a2d33,.9,.3);
 box(g,L,H,.012,pcb,0,H/2,0);
 [-1,1].forEach(s=>{box(g,L-.04,H-.05,.026,sp,0,(.04+H-.01)/2,s*.021);st(g,'DDR5 16GB','6000 MT/s',L*.55,H*.45,'#101114','#ff7a1a',0,.13,s*.0365,0,s<0?PI:0)});
 for(let i=0;i<12;i++)box(g,(L-.1)/12,.025,.07,glow(i/12),-(L-.1)/2+(i+.5)*(L-.1)/12,H-.005,0);
 box(g,.6,.03,.014,gold,-.37,.015,0);box(g,.5,.03,.014,gold,.38,.015,0);
 return lab(g,'RAM (memory)')}

function CPU(){const g=new T.Group();
 box(g,.4,.02,.4,M(0x1f6b45,.1,.6));box(g,.3,.03,.3,steel,0,.025,0);
 st(g,'CPU-X','8 cores · 4.8 GHz',.26,.26,'#aeb3bc','#222',0,.0405,0,-PI/2);
 const im=new T.InstancedMesh(new T.BoxGeometry(.008,.006,.008),gold,400),m4=new T.Matrix4();let k=0;
 for(let i=0;i<20;i++)for(let j=0;j<20;j++){m4.setPosition((i-9.5)*.017,-.013,(j-9.5)*.017);im.setMatrixAt(k++,m4)}g.add(im);
 return lab(g,'CPU (processor)')}

function Cooler(cab=true){const g=new T.Group();
 box(g,.55,.05,.55,cu,0,.025,0);box(g,.5,.006,.5,M(0xe0a878,1,.1),0,-.002,0);
 box(g,1.05,.02,.14,steel,0,.06,0);[-1,1].forEach(k=>{cyl(g,.03,.014,steel,k*.46,.077,0);cyl(g,.022,.06,M(0x777b83,1,.3),k*.46,.04,0)});
 const im=new T.InstancedMesh(new T.BoxGeometry(1.1,.012,.7),M(0xc9ccd2,.9,.3),36),m4=new T.Matrix4();
 for(let i=0;i<36;i++){m4.setPosition(0,.2+i*.035,0);im.setMatrixAt(i,m4)}g.add(im);
 [-.24,-.08,.08,.24].forEach(z=>{cyl(g,.032,1.4,cu,0,.75,z);cyl(g,.036,.016,cu,0,1.49,z)});
 box(g,1.12,.025,.72,dark,0,1.47,0);st(g,'COOLER-X','Tower heatsink',.8,.4,'#1a1c21','#9aa6ba',0,1.4835,0,-PI/2);
 const f=fan(1.2,.25);f.position.set(0,.83,.475);f.userData.label=null;g.add(f);
 [.22,1.44].forEach(y=>{cyl(g,.012,1.2,steel,0,y,.615).rotation.z=PI/2;[-1,1].forEach(k=>cyl(g,.012,.27,steel,k*.6,y,.485).rotation.x=PI/2)});
 const pf=Plug('fan4'),an=new T.Group();an.userData={w:pf.userData.w,ey:pf.userData.ey,wr:.0085};an.position.set(-.6+pf.userData.ey,.33,.475);an.rotation.z=PI/2;g.add(an);g.userData.fa=an;
 if(cab){pf.position.set(-.95,.12,1.15);pf.rotation.x=-PI/2;g.add(pf);g.updateMatrixWorld(true);link(g,pf,an,V(0,-.12,0))}
 return lab(g,'CPU cooler')}

function GPU(){const g=new T.Group(),L=3;
 box(g,2.8,.016,1.3,M(0x15171c,.2,.6),0,0,0);
 box(g,.9,.018,.1,gold,-.83,0,-.6);
 box(g,2.9,.012,1.15,M(0x2a2d34,.8,.3),0,-.015,.07);
 st(g,'GPU-X','12GB GDDR6X',1.6,.6,'#22262d','#9aa6ba',0,-.0215,.07,PI/2);
 const sh=new T.Shape();sh.moveTo(-1.45,-.65);sh.lineTo(1.5,-.65);sh.lineTo(1.5,.55);sh.lineTo(-1.45,.55);sh.closePath();
 [-.55,.6].forEach(x=>{const h=new T.Path();h.absarc(x,-.05,.47,0,6.2832,true);sh.holes.push(h)});
 const sm=new T.Mesh(new T.ExtrudeGeometry(sh,{depth:.36,bevelEnabled:false,curveSegments:48}),M(0x1c1e24,.6,.4));sm.rotation.x=-PI/2;sm.position.y=.02;g.add(sm);
 const im=new T.InstancedMesh(new T.BoxGeometry(.012,.22,1),M(0xb0b5bd,.9,.3),68),m4=new T.Matrix4();
 for(let i=0;i<68;i++){m4.setPosition(-1.4+i*.043,.14,-.05);im.setMatrixAt(i,m4)}g.add(im);
 [-.55,.6].forEach(x=>{const f=fan(.92,.06,false);f.userData.label=null;f.rotation.x=-PI/2;f.position.set(x,.3,-.05);g.add(f)});
 box(g,2.4,.03,.012,glow(.5),0,.36,.656);
 box(g,.02,.42,1.2,steel,-1.5,.2,-.05);
 [['dp',-.5],['dp',-.26],['dp',-.02],['hdmi',.24]].forEach(([t,z])=>{const w=new T.Group(),p=Port(t);p.rotation.z=PI/2;p.scale.setScalar(.8);w.add(p);w.rotation.y=-PI/2;w.position.set(-1.51,.2,z);g.add(w)});
 {const q=new T.Group(),P=[];q.position.set(1.15,.15,.54);for(let i=0;i<4;i++)[-1,1].forEach(k=>P.push([(i-1.5)*.085,k*.025]));
  body(q,Rr(.4,.16,.01),Rr(.36,.12,.01),M(0x15171a,.3,.6),blk,.12);dots(q,P,.011,gold,.05,.012);box(q,.14,.02,.05,M(0x2a2d33,.3,.6),0,.09,.06);np(q,'GPU power socket (PCIe 8-pin)');g.add(q)}
 return lab(g,'GPU (graphics card)')}

/* ---- power: sockets, plugs and wire bundles (plug convention: mating face at y=0 facing -y, wires leave from +y) ---- */
const WC={y:0xf2d21b,k:0x111111,o:0xff8a1f,r:0xe03030,b:0x3a6fd6,g:0x2a8a3a,w:0xeeeeee,p:0x8a4fb0,e:0x888888,R:0xb8322a},LM={};
const wm=c=>LM[c]||(LM[c]=M(WC[c],.1,.7));
const PD={atx24:[.54,.15,.12,['ookrkrkepyyo','bkkgkkkwrrrk'],.04,'24-pin ATX plug'],cpu8:[.36,.15,.12,['yyyy','kkkk'],.085,'CPU 4+4-pin plug'],pcie8:[.35,.15,.115,['yyyy','kkkk'],.09,'PCIe 6+2-pin plug'],sata:[.3,.1,.052,['okrky'],.06,'SATA power plug'],fan4:[.34,.1,.07,['kygb'],.075,'4-pin fan plug'],sdata:[.1,.1,.052,['R'],0,'SATA data plug']};
const PS={atx24:[-.36,.2],cpu8:[.35,.2],pcie8:[-.38,-.12],sata:[.35,-.12]},PSL={atx24:'MOTHERBOARD 24-PIN',cpu8:'CPU 4+4',pcie8:'PCIe 6+2 (GPU)',sata:'SATA / DRIVES'};
function Plug(t){const [W,H,D,rows,sp,nm]=PD[t],g=new T.Group(),bk=M(0x181a1d,.2,.6),gy=M(0x2f3238,.3,.55),L=t[0]==='s',wr=t==='sdata'?.022:.0085;
 if(L){box(g,W,H,.026,bk,0,H/2,.013);box(g,W*.7,H,.026,bk,-W*.15,H/2,-.013);box(g,W*.5,.02,.056,gy,-W*.05,H+.008,0)}
 else{box(g,W,H,D,bk,0,H/2,0);box(g,W*.4,H*.92,.03,gy,0,H*.5,D/2+.012);box(g,W*.16,.03,.04,gy,0,H*.92,D/2+.03);if(t!=='atx24')box(g,.006,H+.002,D+.002,gy,t==='cpu8'?0:W*.26,H/2,0)}
 box(g,W*.94,.03,Math.min(D,rows.length*.05+.04),gy,0,H+.015,0);
 const w=[];rows.forEach((r,j)=>[...r].forEach((c,i)=>{const x=(i-(r.length-1)/2)*sp,z=(j-(rows.length-1)/2)*.05;w.push([x,z,c]);cyl(g,wr,.1,wm(c),x,H+.08,z)}));
 g.userData.w=g.userData.w||w;g.userData.ey=H+.13;g.userData.wr=wr;return np(g,nm)}
function buildLink(r){const {g,a,b,sg,nc}=r,via=(a.userData.free||b.userData.free)?null:r.via;r.m.forEach(m=>{g.remove(m);m.geometry.dispose()});r.m=[];
 const ey=a.userData.ey,P=(p,w)=>p.localToWorld(V(w[0],ey,w[1])),dr=p=>p.localToWorld(V(0,1,0)).sub(p.localToWorld(V(0,0,0))).normalize(),
 Ac=a.localToWorld(V(0,ey,0)),Bc=b.localToWorld(V(0,ey,0)),da=dr(a),db=dr(b),mid=Ac.clone().lerp(Bc,.5).add(via||sg.length()?sg:V(0,-.35,0));
 a.userData.w.forEach((w,k)=>{const A=P(a,w),B=P(b,b.userData.w[k]),oa=A.clone().sub(Ac),ob=B.clone().sub(Bc);
  const pts=[A,Ac.clone().addScaledVector(da,.28).addScaledVector(oa,.4),...(via||[mid.clone().addScaledVector(oa,.12).addScaledVector(ob,.12)]),Bc.clone().addScaledVector(db,.28).addScaledVector(ob,.4),B];
  let cv=new T.CatmullRomCurve3(pts);if(via&&!nc){const q=cv.getPoints(90);q.forEach(p=>p.y=Math.max(p.y,-2.31+a.userData.wr));cv=new T.CatmullRomCurve3(q)}
  const m=new T.Mesh(new T.TubeGeometry(cv,via?120:36,a.userData.wr,6),wm(w[2]));g.add(m);r.m.push(m)})}
function link(g,a,b,sg,via,nc){const r={g,a,b,sg,via,nc,m:[]};[a,b].forEach(x=>(x.userData.links=x.userData.links||[]).push(r));buildLink(r);return r}
function Msock(t){const g=new T.Group();
 if(t==='sata'){const q=Sata2(0xb8322a,3,15,false);return np(q,'PSU SATA power socket')}
 const P=[],n=t==='atx24'?12:4,sp=t==='atx24'?.04:.085;for(let i=0;i<n;i++)[-1,1].forEach(k=>P.push([(i-(n-1)/2)*sp,k*.025]));
 const w=t==='atx24'?.6:t==='cpu8'?.44:.46,c=t==='atx24'?0xeeece0:t==='cpu8'?0x222428:0x2a6fd6;
 body(g,Rr(w,.17,.01),Rr(w-.05,.13,.01),M(c,.1,.6),blk,.07);dots(g,P,.011,gold,.04,.012);pad(g,0,.07,.06,.02,M(c,.1,.6),.02,.05);
 return np(g,t==='atx24'?'PSU 24-pin socket':t==='cpu8'?'PSU CPU 4+4 socket':'PSU PCIe 6+2 socket')}
function Sata2(c,k,n,mir){const g=new T.Group(),m=mir?-1:1,wc=.09*k,t=.03*k,P=[[-wc/2,-.025],[wc/2,-.025],[wc/2,0],[wc/2-t,0],[wc/2-t,.025],[-wc/2,.025]].map(([x,y])=>[x*m,y]);
 body(g,Rr(wc+.04,.09,.01),Pg(P),M(c,.2,.5),blk,.12);const x0=-wc/2+.006,x1=wc/2-t-.006;
 for(let i=0;i<n;i++)pad(g,m*(x0+(x1-x0)*i/(n-1)),.012,Math.min(.005,(x1-x0)/n*.6),.02,gold,.012,.02);
 return np(g,'SATA port')}
function Cpuh(){const g=new T.Group();box(g,.13,.1,.36,blk,0,.07,0);
 for(let i=0;i<4;i++)[-1,1].forEach(k=>{box(g,.03,.004,.03,M(0x050505),k*.03,.1215,(i-1.5)*.085);box(g,.012,.005,.012,gold,k*.03,.123,(i-1.5)*.085)});
 box(g,.02,.07,.34,M(0x2a2d33,.3,.6),.075,.065,0);return np(g,'CPU power header (EPS 4+4)')}

function PSU(cab=true){const g=new T.Group();
 box(g,1.5,.86,1.4,M(0x9c9a92,.7,.45));
 const f=fan(.8,.06,true);f.userData.label=null;f.rotation.y=PI;f.position.set(.25,0,-.71);g.add(f);
 [.12,.22,.32].forEach(r=>{const t=new T.Mesh(new T.TorusGeometry(r,.008,6,48),steel);t.position.set(.25,0,-.745);g.add(t)});
 for(let i=0;i<3;i++)box(g,.8,.008,.012,steel,.25,0,-.745).rotation.z=i*1.047;
 np(box(g,.38,.22,.05,blk,-.5,.18,-.72),'AC power inlet');[-.1,0,.1].forEach(x=>box(g,.03,.07,.06,steel,-.5+x,.18,-.72));
 np(box(g,.16,.1,.05,M(0xaa2222,.3,.5),-.5,-.12,-.72),'PSU power switch');np(box(g,.1,.05,.04,M(0xaa2222,.3,.5),-.5,-.3,-.72),'Voltage selector');
 tbl(g,['ATX POWER SUPPLY  300W','IN: 100-240V~ 50/60Hz 5A','+3.3V +5V +12V -12V +5VSB','22A  20A  18A 0.8A 2.5A','80 PLUS BRONZE  PSU-X300'],1.2,.5,.751,0,0,0,PI/2,'#d9dde3','#111');
 tbl(g,['DANGER','HIGH VOLTAGE','DO NOT OPEN'],.7,.34,-.751,0,0,0,-PI/2,'#e6c619','#111');
 box(g,1.4,.7,.02,M(0x15171b,.3,.6),0,0,.71);
 Object.keys(PS).forEach(t=>{const q=Msock(t);q.position.set(PS[t][0],PS[t][1],.72);g.add(q);st(g,PSL[t],'',.56,.07,'#d9dde3','#111',PS[t][0],PS[t][1]-.125,.722)});
 if(cab){const E={atx24:[-.55,.1,2.4],cpu8:[.7,.25,2.3],pcie8:[-.6,-.3,2.5],sata:[.7,-.3,2.4]},pr=[];
  Object.keys(PS).forEach(t=>{const a=Plug(t),b=Plug(t);a.rotation.x=PI/2;a.position.set(PS[t][0],PS[t][1],.735);b.rotation.x=-PI/2;b.position.set(...E[t]);g.add(a,b);pr.push([a,b])});
  g.updateMatrixWorld(true);pr.forEach(([a,b])=>link(g,a,b,V(0,-.15,0)))}
 box(g,1.506,.006,1.406,blk,0,.12,0);
 [-1,1].forEach(k=>{box(g,1.5,.012,.02,steel,0,.43,k*.69);box(g,.02,.012,1.4,steel,k*.74,.43,0)});
 for(let i=0;i<7;i++)box(g,.55,.004,.035,blk,-.3,.432,-.5+i*.1);
 [[-.62,-.55],[.62,-.55],[-.62,.55],[.62,.55]].forEach(([x,z])=>{cyl(g,.03,.01,steel,x,.435,z);box(g,.04,.004,.008,dark,x,.441,z);box(g,.008,.004,.04,dark,x,.441,z)});
 [[-.6,-.5],[.6,-.5],[-.6,.5],[.6,.5]].forEach(([x,z])=>cyl(g,.06,.02,blk,x,-.44,z));
 [[-.62,.3],[.62,.3],[-.62,-.3],[.62,-.3]].forEach(([x,y])=>{cyl(g,.03,.012,steel,x,y,-.705).rotation.x=PI/2;box(g,.04,.008,.004,dark,x,y,-.712)});
 st(g,'AC INPUT','100-240V ~ 50/60Hz',.4,.1,'#9c9a92','#111',-.5,.37,-.701,0,PI);st(g,'O  I','',.2,.05,'#9c9a92','#111',-.5,0,-.701,0,PI);st(g,'115V / 230V','',.26,.05,'#9c9a92','#111',-.5,-.38,-.701,0,PI);
 return lab(g,'PSU (power supply)')}

function SSD(){const g=new T.Group();
 box(g,1,.07,.7,M(0xaeb3bc,.9,.35));box(g,.98,.01,.68,blk,0,-.04,0);
 st(g,'SATA SSD','500GB · 2.5″',.8,.4,'#1a1c22','#e5e7eb',0,.0355,0,-PI/2);
 box(g,.06,.05,.17,blk,.53,0,.2);box(g,.06,.05,.3,blk,.53,0,-.15);box(g,.062,.012,.15,gold,.53,0,.2);box(g,.062,.012,.28,gold,.53,0,-.15);
 return lab(g,'SSD (2.5″ SATA)')}

function NVMe(){const g=new T.Group();
 box(g,.8,.016,.22,M(0x14161b,.2,.6));box(g,.22,.02,.19,gold,-.3,0,0);
 box(g,.1,.02,.1,blk,-.12,.02,0);box(g,.5,.028,.17,blk,.15,.024,0);
 st(g,'NVMe 1TB','Gen4 ×4',.46,.15,'#0a0a0a','#4ade80',.15,.0385,0,-PI/2);
 return lab(g,'M.2 NVMe SSD')}

function HDD(){const g=new T.Group(),al=M(0xc4c8d0,.9,.3),ds=M(0x0b0b0d,.3,.6);
 box(g,1,.22,1.47,M(0x30343b,.6,.5));box(g,.98,.03,1.45,al,0,.115,0);
 box(g,.9,.004,1.37,M(0xb2b6be,.9,.35),0,.132,0);box(g,.9,.004,.012,ds,0,.1345,-.69);
 tbl(g,['HDD-X  2TB','SATA 6Gb/s  7200 RPM','CACHE 64MB   PN: HX-2000','S/N: 4A7K92M1X0   FW 1.02','MADE IN —'],.8,.62,0,.1345,-.3,-PI/2,0,'#e8eaee','#111',true);
 cyl(g,.28,.01,M(0x8a8f99,1,.3),0,.1355,.4);cyl(g,.07,.012,ds,0,.1375,.4);
 for(let i=0;i<6;i++){const a=i*PI/3;cyl(g,.012,.004,ds,Math.cos(a)*.17,.1385,.4+Math.sin(a)*.17)}
 const t=new T.Mesh(new T.TorusGeometry(.28,.006,6,48),steel);t.rotation.x=PI/2;t.position.set(0,.1385,.4);g.add(t);
 cyl(g,.025,.004,ds,.35,.1345,-.02);cyl(g,.012,.005,M(0xe8e8e8,.2,.7),.35,.1345,-.02);
 [[-.4,-.6],[.4,-.6],[-.4,.6],[.4,.6]].forEach(([x,z])=>{cyl(g,.03,.01,steel,x,.1355,z);for(let i=0;i<3;i++)box(g,.04,.004,.008,ds,x,.1415,z).rotation.y=i*PI/3});
 [-1,1].forEach(k=>[-.45,.05,.55].forEach(z=>cyl(g,.03,.006,ds,k*.5,-.03,z).rotation.z=PI/2));
 box(g,.9,.012,1.3,pcb,0,-.116,0);
 box(g,.26,.03,.26,ds,-.15,-.137,.1);st(g,'HDC-X','',.2,.08,'#0b0b0d','#9aa6b5',-.15,-.1525,.1,PI/2);
 box(g,.2,.025,.14,ds,.2,-.134,.25);box(g,.15,.02,.15,ds,.2,-.13,-.15);
 for(let i=0;i<4;i++)box(g,.03,.01,.03,gold,-.3+i*.05,-.126,-.35);
 for(let i=0;i<5;i++)cyl(g,.03,.05,M(0x1b2a3f,.3,.5),-.35+i*.09,-.144,.5);
 [[-.33,1,7,'HDD SATA data port'],[.2,3,15,'HDD SATA power port']].forEach(([x,k,n,l])=>{const q=Sata2(0x1c1e22,k,n,true);q.rotation.y=PI;q.position.set(x,-.07,-.64);np(q,l);g.add(q)});
 return lab(g,'HDD (3.5″ hard drive)')}

/* ---- ports: low-relief, colour-coded, each built from its real shape ---- */
const rrp=(o,w,h,r)=>{const x=-w/2,y=-h/2;o.moveTo(x+r,y);o.lineTo(x+w-r,y);o.quadraticCurveTo(x+w,y,x+w,y+r);o.lineTo(x+w,y+h-r);o.quadraticCurveTo(x+w,y+h,x+w-r,y+h);o.lineTo(x+r,y+h);o.quadraticCurveTo(x,y+h,x,y+h-r);o.lineTo(x,y+r);o.quadraticCurveTo(x,y,x+r,y);return o};
const Rr=(w,h,r)=>o=>rrp(o,w,h,r),Ci=r=>o=>{o.absarc(0,0,r,0,Math.PI*2,false);return o};
const Pg=p=>o=>{o.moveTo(p[0][0],p[0][1]);for(let i=1;i<p.length;i++)o.lineTo(p[i][0],p[i][1]);o.closePath();return o};
const sc=(p,a,b)=>p.map(([x,y])=>[x*a,y*b]);
const xm=(s,d,m,z)=>{const o=new T.Mesh(new T.ExtrudeGeometry(s,{depth:d,bevelEnabled:false,curveSegments:16}),m);o.position.z=z;return o};
const ring=(g,fo,fi,m,d,z=0)=>{const s=fo(new T.Shape());s.holes.push(fi(new T.Path()));g.add(xm(s,d,m,z))};
const slab=(g,fo,d,m,z=0)=>g.add(xm(fo(new T.Shape()),d,m,z));
const body=(g,fo,fi,m,fm,D=.06)=>{ring(g,fo,fi,m,D);slab(g,fo,.012,fm)};
const pad=(g,x,y,w,h,m,z=.012,d=.03)=>box(g,w,h,d,m,x,y,z+d/2);
const dots=(g,P,r,m,h,z)=>P.forEach(([x,y])=>{cyl(g,r,h,m,x,y,z+h/2).rotation.x=PI/2});
const jk=(o,x,y,c)=>{cyl(o,.085,.04,M(c,.2,.5),x,y,.04).rotation.x=PI/2;cyl(o,.05,.044,blk,x,y,.042).rotation.x=PI/2;cyl(o,.015,.05,steel,x,y,.045).rotation.x=PI/2};
const PN={hdmi:'HDMI',vga:'VGA (monitor)',usb:'USB-A',eth:'Ethernet (RJ45)',usbc:'USB-C',tb:'Thunderbolt',audio:'Audio jacks',serial:'Serial (COM) port',parallel:'Parallel (printer) port',ps2g:'PS/2 mouse (green)',ps2p:'PS/2 keyboard (purple)',dp:'DisplayPort',mdp:'Mini DisplayPort',lightning:'Lightning',sd:'SD card slot',esata:'eSATA',fw:'FireWire',jackg:'Audio line-out (green)',jackb:'Audio line-in (blue)',jackp:'Microphone (pink)'};
function dsub(g,w,h,rows,ic,male){const s=h*.45,tp=(a,b)=>[[-a/2,b/2],[a/2,b/2],[a/2-s*b/h,-b/2],[-a/2+s*b/h,-b/2]];
 slab(g,Rr(w+.14,h*1.05,.012),.014,steel);[-1,1].forEach(k=>cyl(g,.025,.03,gold,k*(w/2+.045),0,.03).rotation.x=PI/2);
 ring(g,Pg(tp(w,h)),Pg(tp(w*.92,h*.78)),steel,.07,.014);slab(g,Pg(tp(w*.92,h*.78)),.026,M(ic,.1,.5),.014);
 const mx=Math.max(...rows),dx=w*.66/(mx-1),P=[];rows.forEach((n,r)=>{for(let i=0;i<n;i++)P.push([(i-(n-1)/2)*dx,(rows.length-1)/2*h*.24-r*h*.24])});
 dots(g,P,Math.min(dx*.3,.018),male?gold:blk,male?.03:.004,.04)}
function uc(g,sh){body(g,Rr(.28,.11,.055),Rr(.25,.08,.04),sh,blk);pad(g,0,0,.17,.02,M(0x50545c,.6,.4));for(let i=0;i<6;i++)pad(g,(i-2.5)*.026,0,.012,.012,gold,.04,.004)}
function Port(t){const g=new T.Group(),k2=M(0x15171a,.3,.6),bl=M(0x2a2d33,.6,.4);
 const hx=[[-.23,.09],[.23,.09],[.23,-.01],[.18,-.09],[-.18,-.09],[-.23,-.01]],dpP=[[-.2,-.075],[.2,-.075],[.2,.03],[.155,.075],[-.2,.075]],mp=[[-.15,-.06],[.15,-.06],[.15,.02],[.11,.06],[-.15,.06]],
 eP=[[-.095,-.075],[.095,-.075],[.095,.045],[.035,.045],[.035,.075],[-.035,.075],[-.035,.045],[-.095,.045]],lp=[[-.18,-.05],[.18,-.05],[.18,.01],[.04,.01],[.04,.05],[-.18,.05]],fp=[[-.14,.12],[.14,.12],[.14,.02],[.07,-.12],[-.07,-.12],[-.14,.02]];
 const ps=c=>{slab(g,Ci(.13),.03,M(c,.1,.5));ring(g,Ci(.1),Ci(.075),steel,.07);slab(g,Ci(.075),.032,blk);dots(g,[[-.05,-.01],[.05,-.01],[-.03,-.045],[.03,-.045],[-.03,.03],[.03,.03]],.011,gold,.03,.032);pad(g,0,.07,.03,.02,steel,.032,.03)};
 const jc={jackg:0x4cd964,jackb:0x3aa0ff,jackp:0xff7ab8};
 if(t==='hdmi'){body(g,Pg(hx),Pg(sc(hx,.86,.62)),bl,blk);ring(g,Pg(sc(hx,.89,.68)),Pg(sc(hx,.84,.6)),gold,.064);for(let i=0;i<10;i++)pad(g,(i-4.5)*.03,-.02,.012,.03,gold)}
 else if(t==='vga')dsub(g,.4,.17,[5,5,5],0x2a5fd6,false);
 else if(t==='serial')dsub(g,.4,.17,[5,4],0x15b5b5,true);
 else if(t==='parallel')dsub(g,.7,.17,[13,12],0xd4237a,false);
 else if(t==='usb'){body(g,Rr(.3,.14,.015),Rr(.27,.105,.01),steel,k2);pad(g,0,-.02,.22,.028,M(0x2a6fd6,.2,.5));for(let i=0;i<4;i++)pad(g,(i-1.5)*.045,-.02,.014,.02,gold,.042,.004)}
 else if(t==='eth'){body(g,Rr(.28,.26,.02),Pg(eP),M(0x2e3138,.6,.4),blk,.075);for(let i=0;i<8;i++)pad(g,(i-3.5)*.02,.025,.01,.03,gold,.012,.02);
  [[-.1,0x22ff44],[.1,0xffa000]].forEach(([x,c])=>box(g,.045,.025,.01,M(0x222222,0,.5,{emissive:c,emissiveIntensity:1.5}),x,.105,.077))}
 else if(t==='usbc')uc(g,steel);
 else if(t==='tb'){const q=new T.Group();q.position.x=-.07;g.add(q);uc(q,M(0x2b2f36,.8,.3));slab(g,Pg([[.02,.1],[-.07,-.01],[-.01,-.01],[-.04,-.1],[.07,.02],[.01,.02]].map(([x,y])=>[x+.17,y])),.02,M(0xffc400,.2,.4,{emissive:0xffa500,emissiveIntensity:.7}))}
 else if(t==='audio'){slab(g,Rr(.5,.72,.05),.02,M(0xc9ccd2,.6,.4));[['MIC',0xff7ab8],['IN',0x3aa0ff],['OUT',0x4cd964]].forEach(([n,c],i)=>{jk(g,-.1,.24-i*.24,c);st(g,n,'',.18,.08,'#c9ccd2','#333',.14,.24-i*.24,.021)})}
 else if(jc[t]){slab(g,Rr(.22,.22,.04),.02,M(0xc9ccd2,.6,.4));jk(g,0,0,jc[t])}
 else if(t==='ps2g')ps(0x4cc03a);else if(t==='ps2p')ps(0x8a4fb0);
 else if(t==='dp'){body(g,Pg(dpP),Pg(sc(dpP,.88,.7)),M(0x1c1e22,.6,.4),blk);ring(g,Pg(sc(dpP,.91,.76)),Pg(sc(dpP,.86,.66)),steel,.064);for(let i=0;i<20;i++)pad(g,(i-9.5)*.016,-.02,.007,.03,gold)}
 else if(t==='mdp'){body(g,Pg(mp),Pg(sc(mp,.88,.66)),M(0xc9ccd2,.9,.3),blk);for(let i=0;i<10;i++)pad(g,(i-4.5)*.024,-.012,.01,.02,gold)}
 else if(t==='lightning'){body(g,Rr(.26,.095,.047),Rr(.23,.07,.035),M(0xe6dcc8,.3,.5),k2);for(let i=0;i<8;i++)pad(g,(i-3.5)*.022,-.018,.011,.018,gold)}
 else if(t==='sd'){body(g,Rr(.5,.14,.02),Rr(.42,.05,.01),steel,blk,.04);for(let i=0;i<9;i++)pad(g,(i-4)*.04,0,.014,.022,gold,.012,.015)}
 else if(t==='esata'){body(g,Rr(.4,.17,.02),Pg(lp),M(0xb8322a,.2,.5),blk);for(let i=0;i<7;i++)pad(g,-.15+i*.03,.03,.01,.03,gold,.012,.02)}
 else if(t==='fw'){body(g,Rr(.34,.3,.03),Pg(fp),M(0x8d9199,.8,.35),blk);pad(g,0,.04,.2,.03,M(0x50545c,.6,.4));for(let i=0;i<6;i++)pad(g,(i-2.5)*.03,-.03,.012,.03,gold,.012,.02)}
 g.userData.label=PN[t];g.userData.noPill=1;return g}

function PortsPanel(){const g=new T.Group(),cats={v:0x3a8cff,d:0xff9f1a,n:0x3ad1c8,a:0x38d27a,l:0xb77aff,s:0xff5a5a};
 box(g,4.7,5.4,.06,M(0x252932,.4,.6),0,0,-.03);st(g,'COMPUTER PORTS & CONNECTORS','',4.4,.5,'#252932','#e8ecf3',0,2.4,.002);
 [['hdmi','HDMI','v',1.6],['vga','VGA','v',1.4],['usb','USB-A','d',2],['eth','Ethernet','n',2.4],['usbc','USB-C','d',2.2],['tb','Thunderbolt','d',2],['audio','Audio','a',1],['serial','Serial','l',1.5],['parallel','Parallel','l',1],['ps2','PS/2','l',1],['dp','DisplayPort','v',1.8],['mdp','Mini DisplayPort','v',2.3],['lightning','Lightning','d',2.9],['sd','SD Card Slot','s',1.7],['esata','eSATA','s',1.9],['fw','FireWire','d',2.2]].forEach(([t,n,c,s],i)=>{
  const x=(i%4-1.5)*1.1,y=1.35-(i/4|0)*1.15;box(g,1,1.05,.02,M(0x30343c,.3,.6),x,y,.01);box(g,1,.05,.025,M(cats[c],.2,.5),x,y+.5,.012);
  let o;if(t==='ps2'){o=new T.Group();slab(o,Rr(.34,.72,.03),.02,M(0xb0b4bb,.6,.4));[['ps2g',.17],['ps2p',-.17]].forEach(([k,yy])=>{const p=Port(k);p.scale.setScalar(.8);p.position.set(0,yy,.02);o.add(p)});o.userData={label:'PS/2 (mouse + keyboard)',noPill:1}}else{o=Port(t);o.scale.setScalar(s)}
  o.position.set(x,y+.1,.02);g.add(o);st(g,n,'',.9,.2,'#14161a','#ffffff',x,y-.37,.022)});
 return g}

/* ---- PCB texture: traces, vias, pads, silkscreen (board units, 1 = 100 mm; canvas x = board x, canvas y = board z) ---- */
let PCB=null;
const KO=[[-1.55,-1.25,0,-1],[-.95,-1.05,.05,-.65],[-1.55,-.8,-1.25,.2],[-.8,-.65,-.1,.05],[-1.5,.2,-1.3,.75],[-1.2,.45,.3,.9],[.7,.3,1.2,.8],[.2,-1.05,1.4,-.1],[-.15,1.02,.45,1.2],[.7,1.05,1.35,1.2],[-1.45,1.02,-.55,1.2],[.5,.1,.8,.4],[-.1,-.9,.2,0],[.4,.65,.7,.9],[1.28,.04,1.5,.3],[1.38,-.98,1.5,-.2],[-1.25,-1,-.95,-.9],[-1.1,-1.15,1.1,-1.05],[-1.27,-.58,-1.03,-.12]];
const bad=(x,z,m=0)=>KO.some(([a,b,c,d])=>x>a-m&&x<c+m&&z>b-m&&z<d+m);
function pcbTex(){if(PCB)return PCB;
 const W=2048,H=1638,c=document.createElement('canvas');c.width=W;c.height=H;const x=c.getContext('2d'),X=v=>(v+1.525)/3.05*W,Z=v=>(v+1.22)/2.44*H,S=W/3.05;
 let sd=11;const rnd=()=>(sd=sd*16807%2147483647)/2147483647;
 const gr=x.createLinearGradient(0,0,W,H);gr.addColorStop(0,'#10573a');gr.addColorStop(1,'#0a3a26');x.fillStyle=gr;x.fillRect(0,0,W,H);
 x.strokeStyle='rgba(140,255,190,.04)';x.lineWidth=2;for(let i=-H;i<W;i+=14){x.beginPath();x.moveTo(i,0);x.lineTo(i+H,H);x.stroke()}
 const L=[],bus=(P,n,ox,oz)=>{for(let k=0;k<n;k++)L.push(P.map(([a,b])=>[a+ox*k,b+oz*k]))};
 bus([[-.72,0],[-.72,.18],[-.9,.36],[-.9,.5]],14,.02,0);bus([[-.2,0],[-.2,.15],[0,.35],[0,.5]],10,.02,0);
 bus([[-1.27,-.55],[-.73,-.55]],12,0,.045);bus([[.7,.4],[.45,.4],[.3,.25],[.3,-.1]],12,.014,.014);
 bus([[.8,.8],[.8,.95],[.95,1.05]],8,.02,0);bus([[.8,.32],[.8,.1],[.8,-.1]],10,.03,0);bus([[.55,.9],[.55,1],[.1,1.02]],6,.02,0);
 bus([[-1.3,.88],[-1.3,1.03]],8,.03,0);bus([[-.8,.88],[-.8,1.03]],8,.03,0);bus([[.9,-.1],[1.3,-.1],[1.45,.05]],6,0,.02);
 const R1=[];for(let i=0;i<90;i++){let a=-1.45+rnd()*2.9,b=-1.1+rnd()*2.2;if(bad(a,b))continue;const h=rnd()<.5,s=rnd()<.5?1:-1,t=rnd()<.5?1:-1,l=.1+rnd()*.35,d=.06+rnd()*.14,l2=.05+rnd()*.3,p=[[a,b]];
  a+=h?l*s:0;b+=h?0:l*s;p.push([a,b]);a+=d*s;b+=d*t;p.push([a,b]);a+=h?l2*s:0;b+=h?0:l2*s;p.push([a,b]);
  if(p.every(q=>Math.abs(q[0])<1.48&&Math.abs(q[1])<1.18)){L.push(p);R1.push(p)}}
 const dr=(w,col)=>{x.lineWidth=w;x.strokeStyle=col;x.lineJoin='round';x.lineCap='round';L.forEach(p=>{x.beginPath();p.forEach(([a,b],i)=>i?x.lineTo(X(a),Z(b)):x.moveTo(X(a),Z(b)));x.stroke()})};
 dr(9,'#08301f');dr(4.5,'#37b87a');
 const via=(a,b,r=8)=>{x.fillStyle='#d9b650';x.beginPath();x.arc(X(a),Z(b),r,0,7);x.fill();x.fillStyle='#0a2a1b';x.beginPath();x.arc(X(a),Z(b),r*.4,0,7);x.fill()};
 R1.forEach(p=>{via(...p[0]);via(...p[3])});for(let i=0;i<110;i++){const a=-1.45+rnd()*2.9,b=-1.1+rnd()*2.2;if(!bad(a,b))via(a,b,6)}
 const smd=[];for(let i=0;smd.length<150&&i<3000;i++){const a=-1.45+rnd()*2.9,b=-1.12+rnd()*2.24;if(!bad(a,b,.04))smd.push([a,b,rnd()<.5?0:1,rnd()])}
 x.fillStyle='#d9b650';smd.forEach(([a,b,o])=>[-1,1].forEach(k=>{const px=X(a+(o?0:k*.027)),pz=Z(b+(o?k*.027:0));x.fillRect(px-(o?12:7),pz-(o?7:12),o?24:14,o?14:24)}));
 const pad=(px,pz,w,h)=>x.fillRect(X(px)-w/2,Z(pz)-h/2,w,h);
 for(let i=0;i<12;i++){const u=.46+i*.0165;pad(u,.655,6,18);pad(u,.905,6,18);pad(.425,.69+i*.0165,18,6);pad(.675,.69+i*.0165,18,6)}
 for(let j=0;j<4;j++){pad(1.3,.095+j*.037,16,8);pad(1.46,.095+j*.037,16,8)}
 [[-1.4,.3,.11,0,4],[1.44,-.9,0,.2,4]].forEach(([a,b,da,dz,n])=>{if(da)for(let i=0;i<n;i++)via(a,b+da*i,26);else for(let i=0;i<n;i++)via(a,b+dz*i,26)});
 x.strokeStyle=x.fillStyle='#e7f0e8';x.lineWidth=3;x.lineJoin='miter';
 const ol=(a,b,c,d)=>x.strokeRect(X(a),Z(b),(c-a)*S,(d-b)*S),tx=(t,a,b,px=22,al='center')=>{x.font='bold '+px+'px monospace';x.textAlign=al;x.textBaseline='middle';x.fillText(t,X(a),Z(b))},ci=(a,b,r)=>{x.beginPath();x.arc(X(a),Z(b),r*S,0,7);x.stroke()};
 ol(-.78,-.63,-.12,.03);x.beginPath();x.moveTo(X(-.78),Z(-.63));x.lineTo(X(-.68),Z(-.63));x.lineTo(X(-.78),Z(-.53));x.fill();tx('CPU SOCKET',-.45,.1,24);
 ol(-1.18,.46,.28,.88);['A1','B1','A2','B2'].forEach((n,i)=>tx(n,.33,.52+.1*i,16,'left'));
 [[.3,.9],[.9,.85],[1.1,.85],[1.3,.85]].forEach(([a,l],i)=>{ol(a-.07,-.55-l/2-.03,a+.07,-.55+l/2+.03);tx(i?'PCI'+i:'PCIe x16',a,-.03,i?18:20)});
 ol(.72,1.04,1.32,1.2);tx('SATA 1-4',1.02,1,20);ol(-.15,1.02,.45,1.2);tx('ATX 24-PIN',.15,.98,20);
 ol(-1.42,1.03,-1.02,1.2);tx('F_PANEL',-1.22,1,18);ol(-.94,1.03,-.54,1.2);tx('USB',-.74,1,18);
 ol(-1.26,-1,-.94,-.9);tx('CPU_FAN',-1.1,-.86,16);ol(-1.23,-.55,-1.07,-.15);tx('CPU PWR',-1.15,-.1,14);ci(.6,.22,.14);tx('CR2032',.47,.42,16);ol(-.08,-.9,.18,-.02);tx('M.2',.05,.05,20);ol(.7,.3,1.2,.8);
 ol(.42,.65,.68,.91);tx('I/O',.55,.6,16);ol(1.28,.04,1.5,.26);tx('BIOS',1.39,.31,18);
 for(let i=0;i<4;i++){ci(-1.4,.3+.11*i,.06);ci(1.44,-.9+.2*i,.06)}
 tx('MB-X  ·  ATX  ·  REV 1.0',.8,-1.12,34);
 [[-1,.95],[.62,.97],[1.42,.9],[1.42,-1.08],[.1,-1.1]].forEach(([a,b])=>{x.fillStyle='#c9ccd2';x.beginPath();x.arc(X(a),Z(b),.06*S,0,7);x.fill();x.fillStyle='#0a1a12';x.beginPath();x.arc(X(a),Z(b),.035*S,0,7);x.fill();x.strokeStyle='#d9b650';x.lineWidth=4;ci(a,b,.075)});
 const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;t.anisotropy=8;PCB={t,smd};return PCB}

/* ---- detailed motherboard sockets (origin = slot centre; PCB surface is y=.02) ---- */
const ctc=(g,xc,y,segs,dx)=>segs.forEach(([a,b])=>[-1,1].forEach(k=>box(g,.004,.004,b-a,gold,xc+k*dx,y,(a+b)/2)));
function Dimm(c){const g=new T.Group(),pl=M(c,.3,.55),H=.11,top=.02+H;
 box(g,1.4,H,.085,pl,0,.02+H/2,0);box(g,1.36,.004,.024,M(0x050505,.2,.7),0,top+.001,0);
 [[-.67,-.07],[.13,.63]].forEach(([a,b])=>[-1,1].forEach(k=>box(g,b-a,.004,.004,gold,(a+b)/2,top+.003,k*.009)));
 box(g,.06,.02,.026,pl,.03,top+.008,0);
 [-1,1].forEach(k=>{const lt=M(0xe9e6da,.1,.6);box(g,.045,.17,.08,lt,k*.735,.105,0);box(g,.03,.022,.05,lt,k*.705,.17,0);box(g,.05,.02,.09,M(0xcfcab8,.1,.6),k*.735,.195,0);cyl(g,.014,.1,steel,k*.735,.06,0).rotation.x=PI/2});
 return np(g,'RAM slot (DIMM)')}
function Pcie(l,x16){const g=new T.Group(),H=.11,top=.02+H;
 box(g,.1,H,l,x16?M(0x1a1a1a,.3,.5):M(0xf0eee6,.1,.6),0,.02+H/2,0);box(g,.02,.004,l-.04,M(0x050505,.2,.7),0,top+.001,0);
 const gp=x16?-.32:-.06;ctc(g,0,top+.003,x16?[[-.44,-.34],[-.3,.4]]:[[-.4,-.1],[-.02,.4]],.009);box(g,.03,.014,.03,x16?blk:M(0xcfcab8,.1,.6),0,top+.006,gp);
 if(x16){[-1,1].forEach(k=>box(g,.006,.075,l-.06,steel,k*.053,.06,0));const e=l/2;box(g,.03,.075,.05,M(0x7c808a,.5,.5),-.035,.0575,e+.03);box(g,.03,.02,.04,M(0x7c808a,.5,.5),-.035,.1,e+.015);box(g,.03,.03,.03,M(0x9aa0aa,.5,.5),-.035,.12,e+.045)}
 return np(g,x16?'PCIe x16 slot':'PCI slot')}
function Lga(){const g=new T.Group(),mx=new T.InstancedMesh(new T.BoxGeometry(.008,.01,.008),gold,576),m=new T.Matrix4();
 box(g,.62,.035,.62,M(0x2b2d33,.4,.5),0,.0375,0);
 for(let i=0;i<24;i++)for(let j=0;j<24;j++){m.setPosition((i-11.5)*.0175,.06,(j-11.5)*.0175);mx.setMatrixAt(i*24+j,m)}g.add(mx);
 const q=new T.Group();q.rotation.x=-PI/2;q.position.y=.057;ring(q,Rr(.6,.6,.02),Rr(.44,.44,.01),steel,.014);g.add(q);
 cyl(g,.012,.56,steel,.33,.075,0).rotation.x=PI/2;cyl(g,.012,.1,steel,.28,.075,.3).rotation.z=PI/2;
 return np(g,'CPU socket (LGA)')}
function Atx24(){const g=new T.Group(),wh=M(0xeeece0,.1,.6);
 box(g,.52,.13,.13,wh,0,.085,0);
 for(let i=0;i<12;i++)[-1,1].forEach(k=>{box(g,.028,.004,.028,blk,(i-5.5)*.04,.1515,k*.03);box(g,.012,.005,.012,gold,(i-5.5)*.04,.153,k*.03)});
 box(g,.24,.08,.03,M(0xdad7c9,.1,.6),0,.075,.08);box(g,.1,.03,.035,wh,0,.125,.082);
 return np(g,'ATX 24-pin power connector')}
function Sata(c){const g=new T.Group();
 body(g,Rr(.13,.09,.01),Pg([[-.045,-.025],[.045,-.025],[.045,0],[.015,0],[.015,.025],[-.045,.025]]),M(c,.2,.5),blk,.12);
 for(let i=0;i<7;i++)pad(g,-.04+i*.0085,.012,.005,.02,gold,.012,.02);
 return np(g,'SATA port')}
function M2sock(){const g=new T.Group();
 box(g,.24,.05,.05,M(0x222428,.3,.5),.05,.045,-.03);box(g,.2,.01,.004,gold,.05,.04,-.056);box(g,.24,.006,.03,steel,.05,.072,-.03);
 cyl(g,.03,.05,M(0xb8923a,.9,.3),.05,.045,-.82);cyl(g,.02,.01,steel,.05,.075,-.82);
 return np(g,'M.2 connector + standoff')}
function Batt(){const g=new T.Group();
 cyl(g,.115,.03,blk,0,.035,0);cyl(g,.1,.035,M(0xc9ccd2,.9,.3),0,.0675,0);st(g,'CR2032','3V  +',.16,.1,'#c9ccd2','#333',0,.0855,0,-PI/2);
 box(g,.08,.008,.03,steel,.07,.089,0);box(g,.012,.07,.03,steel,.115,.055,0);
 return np(g,'CMOS battery (CR2032)')}

function Board(full,bare){const g=new T.Group(),sl=M(0x222428,.3,.6);
 const pc=pcbTex(),tm=new T.MeshStandardMaterial({map:pc.t,bumpMap:pc.t,bumpScale:1.2,roughness:.45,metalness:.15}),sb=M(0x0c3d25,.1,.6);
 box(g,3.05,.04,2.44,[sb,sb,tm,sb,sb,sb],0,0,0);
 const sm=new T.InstancedMesh(new T.BoxGeometry(.045,.014,.025),M(0xffffff,.3,.6),pc.smd.length),m4=new T.Matrix4(),cc=new T.Color();
 pc.smd.forEach(([a,b,o,r],i)=>{m4.makeRotationY(o?PI/2:0);m4.setPosition(a,.027,b);sm.setMatrixAt(i,m4);sm.setColorAt(i,cc.setHex(r<.5?0x2a2a2e:r<.8?0x8a6a3a:0xb9b09a))});g.add(sm);
 const cap=(a,b)=>{const o=new T.Group();cyl(o,.05,.11,M(0x1b2a3f,.3,.5),a,.075,b);cyl(o,.046,.006,steel,a,.131,b);np(o,'Capacitor');g.add(o)};
 for(let i=0;i<4;i++){cap(-1.4,.3+.11*i);cap(1.44,-.9+.2*i)}
 const hd=(a,b,nx,nz,n)=>{const o=new T.Group(),w=nx*.08,d=nz*.08,cx=a+(w-.08)/2,cz=b+(d-.08)/2,wl=M(0x15171a,.3,.6);
  box(o,w,.03,d,blk,cx,.035,cz);[-1,1].forEach(k=>{box(o,w,.07,.012,wl,cx,.07,cz+k*(d/2-.006));box(o,.012,.07,d,wl,cx+k*(w/2-.006),.07,cz)});
  box(o,.04,.05,.02,wl,cx,.055,cz+d/2+.01);for(let i=0;i<nx;i++)for(let j=0;j<nz;j++)box(o,.016,.1,.016,gold,a+i*.08,.07,b+j*.08);np(o,n);g.add(o)};
 hd(-1.38,1.07,5,2,'Front panel header');hd(-.9,1.07,5,2,'USB header');hd(-1.22,-.95,4,1,'CPU fan header');
 np(box(g,.22,.03,.22,blk,.55,.035,.78),'I/O controller chip');st(g,'IO-X','',.16,.06,'#0a0a0a','#9aa6b5',.55,.0505,.78,-PI/2);
 np(box(g,.12,.03,.17,blk,1.39,.035,.15),'BIOS chip');st(g,'BIOS','',.1,.05,'#0a0a0a','#d4af37',1.39,.0505,.15,-PI/2);
 if(!bare){box(g,1.5,.95,.14,steel,-.77,.495,-1.13);
 const pp=(t,x,y,s)=>{const o=Port(t);o.rotation.y=PI;o.scale.setScalar(s);o.position.set(x,y,-1.2);g.add(o)};
 pp('ps2g',-1.32,.8,.8);pp('ps2p',-1.02,.8,.8);pp('usb',-.66,.8,.9);pp('usb',-.3,.8,.9);
 pp('serial',-1.2,.52,.75);pp('vga',-.7,.52,.75);pp('eth',-.25,.52,.9);
 pp('parallel',-1.12,.22,.6);pp('jackg',-.66,.22,.8);pp('jackb',-.4,.22,.8);pp('jackp',-.14,.22,.8);}
 box(g,.9,.28,.3,hs,-.45,.16,-.85);box(g,.25,.28,.9,hs,-1.4,.16,-.3);
 {const q=Lga();q.position.set(-.45,0,-.3);g.add(q)}
 for(let i=0;i<4;i++){const q=Dimm(i%2?0x1d1f24:0x6a6f7a);q.position.set(-.45,0,.52+.1*i);g.add(q)}
 box(g,.45,.1,.45,hs,.95,.07,.55);st(g,'CHIPSET','',.4,.14,'#40454f','#cfd6e2',.95,.1205,.55,-PI/2);
 [[.3,.9,1],[.9,.85,0],[1.1,.85,0],[1.3,.85,0]].forEach(([x,l,t])=>{const q=Pcie(l,t);q.position.set(x,0,-.55);g.add(q)});
 {const q=Atx24();q.position.set(.15,0,1.1);g.add(q)}
 for(let i=0;i<4;i++){const q=Sata([0xb8322a,0xb8322a,0x1c1e22,0x1c1e22][i]);q.position.set(.8+i*.17,.065,1.06);g.add(q)}
 {const q=Batt();q.position.set(.6,0,.22);g.add(q)}
 if(!bare){const n=NVMe();n.rotation.y=PI/2;n.position.set(.05,.06,-.45);g.add(n);dnd(n,'nvme',V(0,.5,0))}g.add(M2sock());{const q=Cpuh();q.position.set(-1.15,0,-.35);g.add(q)}
 if(bare){}else if(full){const k=Cooler(false);g.userData.fa=k.userData.fa;k.position.set(-.45,.07,-.3);g.add(k);dnd(k,'cooler',V(0,1,0));[1,3].forEach(i=>{const r=RAM();r.position.set(-.45,.1,.52+.1*i);g.add(r);dnd(r,'ram',V(0,.7,0),i===1?{extra:[0,2].map(j=>({pos:V(-.45,.1,.52+.1*j),quat:new T.Quaternion()}))}:{})})}
 else{const c=CPU();c.position.set(-.45,.085,-.3);g.add(c);dnd(c,'cpu',V(0,.6,0))}
 return lab(g,'Motherboard')}

function Case(skip=[],noSide=false){const g=new T.Group(),W=2,H=4.4,D=4,bg=M(0x17181c,.3,.5),dk=M(0x26282e,.3,.5),mt=M(0x4a4d55,.8,.4),cr=M(0x34363d,.3,.5),fz=D/2+.1;
 const sg=t=>{const o=new T.Group();np(o,t);g.add(o);return o};
 box(g,W,.06,D,bg,0,-H/2,0);box(g,W,.06,D,bg,0,H/2,0);box(g,.06,H,D,bg,-W/2,0,0);
 const pn=box(g,.03,H,D,bg,W/2,0,0);pn.userData.glass=1;for(let i=0;i<12;i++)box(pn,.006,.9,.04,blk,.018,-1.2,.3+i*.12);box(pn,.02,.5,.15,dk,.02,.4,-1.85);
 [-1.9,1.9].forEach(y=>{const s=cyl(pn,.06,.03,steel,.025,y,-1.9);s.rotation.z=PI/2});box(pn,.02,H-.3,.06,dk,.02,0,-1.6);box(pn,.02,H-.3,.06,dk,.02,0,1.0);
 const sh=new T.Shape();sh.moveTo(-1,-2.2);sh.lineTo(1,-2.2);sh.lineTo(1,2.2);sh.lineTo(-1,2.2);sh.closePath();
 [[-.74,-.2,.26,1.28],[-.74,-1.65,.52,-.25],[-.7,1.32,.7,2.16]].forEach(([a,b,c,d])=>{const h=new T.Path();h.moveTo(a,b);h.lineTo(c,b);h.lineTo(c,d);h.lineTo(a,d);h.closePath();sh.holes.push(h)});
 const bk=new T.Mesh(new T.ExtrudeGeometry(sh,{depth:.06,bevelEnabled:false}),bg);bk.position.z=-D/2-.03;g.add(bk);
 for(let i=0;i<7;i++){if(skip.includes(i))continue;const y=-.325-.2*i,sc=new T.Group();np(sc,'Expansion slot cover');g.add(sc);
  box(sc,1.2,.17,.02,mt,-.1,y,-1.99);for(let k=0;k<5;k++)box(sc,.04,.1,.025,blk,-.5+k*.2,y,-1.99);const sw=cyl(sc,.04,.02,steel,.6,y,-1.99);sw.rotation.x=PI/2}
 {const bz=new T.Mesh(new T.ExtrudeGeometry(rrq(new T.Shape(),W+.04,H+.04,.1,0,0),{depth:.09,bevelEnabled:true,bevelThickness:.012,bevelSize:.012,bevelSegments:2,curveSegments:10}),bg);bz.position.z=D/2;g.add(bz)}
 [1.85,.95].forEach(y=>{box(g,1.46,.4,.03,dk,0,y,fz+.015);box(g,1.3,.012,.032,blk,0,y+.1,fz+.015);box(g,1.3,.012,.032,blk,0,y-.1,fz+.015)});
 [1.85,.95].forEach(y=>[-1,1].forEach(k=>{box(g,.05,.12,.035,M(0x15161a,.3,.6),k*.66,y,fz+.016);cyl(g,.022,.01,steel,k*.66,y+.08,fz+.03).rotation.x=PI/2;cyl(g,.022,.01,steel,k*.66,y-.08,fz+.03).rotation.x=PI/2}));
 let o=sg('CD-ROM drive');box(o,1.46,.4,.04,cr,0,1.4,fz+.02);box(o,1,.05,.045,blk,-.12,1.46,fz+.02);box(o,.14,.06,.05,dk,.55,1.32,fz+.02);st(o,'CD-ROM 52X','',.5,.1,'#34363d','#c9ced8',-.4,1.28,fz+.042);
 box(g,.05,.025,.05,M(0x113311,0,.5,{emissive:0x22ff44,emissiveIntensity:1.5}),.35,1.46,fz+.048);box(g,.02,.02,.05,blk,.2,1.32,fz+.046);
 o=sg('Floppy disk drive');box(o,.05,.02,.05,M(0x332200,0,.5,{emissive:0xffa000,emissiveIntensity:1.2}),.2,.5,fz+.046);st(o,'3.5″ 1.44MB','',.4,.06,'#34363d','#c9ced8',-.5,.45,fz+.042);box(o,1,.25,.04,cr,-.2,.55,fz+.02);box(o,.7,.025,.045,blk,-.2,.6,fz+.02);box(o,.12,.06,.05,dk,.3,.5,fz+.02);
 o=sg('Power button');{const px=-.6,py=-.05,zz=fz;
  cyl(o,.21,.03,M(0x08090b,.3,.6),px,py,zz+.012).rotation.x=PI/2;
  const rg=new T.Mesh(new T.TorusGeometry(.19,.022,10,48),steel);rg.position.set(px,py,zz+.03);o.add(rg);
  const lr=new T.Mesh(new T.TorusGeometry(.225,.008,6,48),M(0x113311,0,.5,{emissive:0x22ff44,emissiveIntensity:1.8}));lr.position.set(px,py,zz+.012);o.add(lr);
  cyl(o,.155,.05,M(0x24272d,.5,.3),px,py,zz+.045).rotation.x=PI/2;
  const sm=M(0x222222,0,.4,{emissive:0xcfd8e6,emissiveIntensity:.9}),ar=new T.Mesh(new T.TorusGeometry(.07,.012,8,32,Math.PI*1.65),sm);ar.rotation.z=PI/2+.175*PI;ar.position.set(px,py,zz+.072);o.add(ar);
  box(o,.018,.1,.012,sm,px,py+.045,zz+.072)}
 st(g,'POWER','',.3,.09,'#17181c','#c9ced8',-.6,-.34,fz+.003);
 o=sg('Reset button');cyl(o,.1,.03,M(0x08090b,.3,.6),-.1,-.05,fz+.012).rotation.x=PI/2;const rr=new T.Mesh(new T.TorusGeometry(.085,.012,8,32),steel);rr.position.set(-.1,-.05,fz+.028);o.add(rr);cyl(o,.065,.045,M(0x7a2b2b,.4,.4),-.1,-.05,fz+.04).rotation.x=PI/2;
 st(g,'RESET','',.24,.08,'#17181c','#c9ced8',-.1,-.22,fz+.003);
 o=sg('Power LED (green)');cyl(o,.035,.04,M(0x113311,0,.5,{emissive:0x22ff44,emissiveIntensity:1.5}),.35,-.05,fz+.02).rotation.x=PI/2;st(g,'PWR','',.2,.07,'#17181c','#c9ced8',.35,-.15,fz+.003);
 o=sg('Hard drive LED (amber)');cyl(o,.035,.04,M(0x332200,0,.5,{emissive:0xffa000,emissiveIntensity:1.5}),.6,-.05,fz+.02).rotation.x=PI/2;st(g,'HDD','',.2,.07,'#17181c','#c9ced8',.6,-.15,fz+.003);
 o=sg('Key lock');cyl(o,.08,.04,steel,.95,-.05,fz+.02).rotation.x=PI/2;box(o,.1,.015,.045,blk,.95,-.05,fz+.045);
 for(let i=0;i<10;i++)box(g,1.4,.03,.03,M(0x0a0a0c,.2,.7),0,-1.1-i*.09,fz+.015);
 st(g,'MULTIMEDIA PC','',.7,.16,'#17181c','#8a93a5',.55,-.62,fz+.003);
 box(g,1.15,.42,.008,M(0x0e0f12,.3,.6),-.38,-.64,fz+.003);
 const fp=(t,x,n)=>{const p=Port(t);p.scale.setScalar(.55);p.position.set(x,-.62,fz-.01);np(p,n);g.add(p)};
 fp('usb',-.78,'Front USB port');fp('usb',-.5,'Front USB port');fp('jackg',-.2,'Front headphone jack');fp('jackp',.02,'Front microphone jack');
 st(g,'USB','',.5,.07,'#0e0f12','#8a93a5',-.64,-.83,fz+.007);st(g,'AUDIO','',.4,.07,'#0e0f12','#8a93a5',-.09,-.83,fz+.007);
 box(g,.03,1.7,1.45,mt,-.8,1.2,1.3);box(g,.03,1.7,1.45,mt,.8,1.2,1.3);box(g,1.6,.03,1.45,mt,0,.35,1.3);
 box(g,1.6,.03,1.45,mt,0,1.295,-1.26);
 box(g,.03,3.1,2.7,M(0x3a3c42,.6,.5),-.78,-.25,-.62);
 [[-.8,-1.6],[.8,-1.6],[-.8,1.6],[.8,1.6]].forEach(([a,b])=>cyl(g,.1,.1,blk,a,-H/2-.08,b));
 for(let i=0;i<10;i++)box(g,.9,.004,.03,blk,0,H/2+.032,.6+i*.1);
 box(g,1.9,.015,.012,steel,0,-2.05,fz+.008);[-1,1].forEach(k=>box(g,.012,H-.5,.015,dk,k*.95,0,fz+.008));
 if(noSide)g.remove(pn);return lab(g,'Tower case')}

function Full(){const g=new T.Group(),c=Case([1,2]);g.add(c);
 const b=Board(true);b.rotation.z=-PI/2;b.position.set(-.73,-.225,-.73);c.add(b);
 const gp=GPU();gp.quaternion.setFromRotationMatrix(new T.Matrix4().makeBasis(V(0,0,1),V(1,0,0),V(0,1,0)));gp.position.set(.3,.67,.28);b.add(gp);dnd(gp,'gpu',V(0,0,.9));
 const p=PSU(false);p.position.set(0,1.74,-1.26);c.add(p);
 const h=HDD();h.position.set(.2,-2.04,.95);c.add(h);dnd(h,'hdd',V(0,.8,0));
 const pl=(t,par,x,y,z,rx=0,ry=0)=>{const o=Plug(t);o.rotation.set(rx,ry,0);o.position.set(x,y,z);par.add(o);return o},ps=t=>pl(t,p,PS[t][0],PS[t][1],.735,PI/2);
 const K=[[pl('fan4',b,-1.1,.1,-.95),b.userData.fa,.25],[ps('atx24'),pl('atx24',b,.15,.14,1.1),.3],[ps('cpu8'),pl('cpu8',b,-1.15,.11,-.35,0,PI/2),.3],[ps('pcie8'),pl('pcie8',gp,1.15,.15,.555,PI/2),.3],[ps('sata'),pl('sata',h,.2,-.07,-.655,-PI/2),.3],[pl('sdata',h,-.33,-.07,-.655,-PI/2),pl('sdata',b,.8,.065,1.075,PI/2),.35]];
 g.updateMatrixWorld(true);K.forEach(([a,z,sg])=>link(g,a,z,V(sg,0,0)));
 return g}

/* ---- peripherals: PS/2 plug, keyboard, mouse, desk setup ---- */
const anc=(par,p,rx,ey,rz=0)=>{const a=new T.Group();a.rotation.set(rx,0,rz);a.position.copy(p).addScaledVector(V(0,1,0).applyEuler(a.rotation),-ey);a.userData={w:[[0,0,'k']],ey,wr:.02};par.add(a);return a};
function Ps2Plug(col,nm){const g=new T.Group(),sh=M(0xc9ccd2,.9,.3),ov=M(col,.15,.55);
 cyl(g,.066,.1,sh,0,.05,0);cyl(g,.06,.004,blk,0,.002,0);
 [[-.03,0],[.03,0],[-.02,.035],[.02,.035],[-.02,-.03],[.02,-.03]].forEach(([x,z])=>cyl(g,.007,.012,gold,x,.006,z));
 cyl(g,.105,.22,ov,0,.21,0);[.16,.2,.24].forEach(y=>{const t=new T.Mesh(new T.TorusGeometry(.105,.009,6,32),ov);t.rotation.x=PI/2;t.position.y=y;g.add(t)});
 const b=new T.Mesh(new T.CylinderGeometry(.03,.105,.12,20),ov);b.position.y=.38;g.add(b);
 g.userData.w=[[0,0,'k']];g.userData.ey=.44;g.userData.wr=.02;return np(g,nm)}
function kbKeys(){const K=[],row=(y,x,it)=>it.forEach(i=>{const [l,w=1,h=1]=typeof i==='string'?[i]:i;if(l!=='_')K.push({l,x,y,w,h});x+=w});
 row(0,0,['Esc',['_',1],'F1','F2','F3','F4',['_',.5],'F5','F6','F7','F8',['_',.5],'F9','F10','F11','F12']);
 row(1.5,0,['~|`','!|1','@|2','#|3','$|4','%|5','^|6','&|7','*|8','(|9',')|0','_|-','+|=',['Bksp',2]]);
 row(2.5,0,[['Tab',1.5],'Q','W','E','R','T','Y','U','I','O','P','{|[','}|]',['\\',1.5]]);
 row(3.5,0,[['Caps',1.75],'A','S','D','F','G','H','J','K','L',':|;','"|\'',['Enter',2.25]]);
 row(4.5,0,[['Shift',2.25],'Z','X','C','V','B','N','M','<|,','>|.','?|/',['Shift',2.75]]);
 row(5.5,0,[['Ctrl',1.25],['Win',1.25],['Alt',1.25],['',6.25],['Alt',1.25],['Win',1.25],['Menu',1.25],['Ctrl',1.25]]);
 row(0,15.25,['PrtSc','ScrLk','Pause']);row(1.5,15.25,['Ins','Home','PgUp']);row(2.5,15.25,['Del','End','PgDn']);row(4.5,16.25,['↑']);row(5.5,15.25,['←','↓','→']);
 row(1.5,18.5,['Num','/','*','-']);row(2.5,18.5,['7','8','9']);K.push({l:'+',x:21.5,y:2.5,w:1,h:2});row(3.5,18.5,['4','5','6']);row(4.5,18.5,['1','2','3']);K.push({l:'Ent',x:21.5,y:4.5,w:1,h:2});row(5.5,18.5,[['0',2],'.']);return K}
function Keyboard(cab=true){const g=new T.Group(),u=.19,W=4.4,D=1.5,H=.11,K=kbKeys();
 const bg=new T.BoxGeometry(W,1,D),pa=bg.attributes.position;for(let i=0;i<pa.count;i++)pa.setY(i,pa.getY(i)>0?(pa.getZ(i)<0?.32:.18):0);bg.computeVertexNormals();g.add(new T.Mesh(bg,M(0x1a1b1f,.3,.5)));
 const kg=new T.Group();kg.position.y=.25;kg.rotation.x=Math.atan(.14/D);g.add(kg);
 const cg=new T.BoxGeometry(1,1,1);cg.translate(0,.5,0);const cp=cg.attributes.position;for(let i=0;i<cp.count;i++)if(cp.getY(i)>.9){cp.setX(i,cp.getX(i)*.78);cp.setZ(i,cp.getZ(i)*.78)}cg.computeVertexNormals();
 const im=new T.InstancedMesh(cg,M(0xffffff,.2,.45),K.length),m4=new T.Matrix4(),cc=new T.Color(),X0=-11.25*u,Z0=-3.25*u,MOD=new Set(['Esc','Tab','Caps','Shift','Ctrl','Win','Alt','Menu','Bksp','Enter','Ent','PrtSc','ScrLk','Pause','Ins','Home','PgUp','Del','End','PgDn','Num']);
 K.forEach((k,i)=>{k.cx=X0+(k.x+k.w/2)*u;k.cz=Z0+(k.y+k.h/2)*u;m4.makeScale(k.w*u-.014,H,k.h*u-.014);m4.setPosition(k.cx,0,k.cz);im.setMatrixAt(i,m4);im.setColorAt(i,cc.setHex(k.l==='Esc'?0x6b2a2a:(k.l[0]==='F'&&k.l.length>1)?0x2a2d34:MOD.has(k.l)?0x202228:0x32353c))});kg.add(im);
 K.filter(k=>k.l==='F'||k.l==='J').forEach(k=>box(kg,.05,.012,.014,M(0x4a4d55,.3,.5),k.cx,H+.006,k.cz+.04));
 const c=document.createElement('canvas'),CW=2048,CH=Math.round(CW*D/W);c.width=CW;c.height=CH;const q=c.getContext('2d'),ps=CW/W*u;q.textAlign='center';q.textBaseline='middle';q.fillStyle='#d9dde5';
 K.forEach(k=>{const px=(k.cx+W/2)/W*CW,py=(k.cz+D/2)/D*CH,t=k.l.split('|');
  if(t.length===2){q.font='bold '+ps*.3+'px sans-serif';q.fillText(t[0],px,py-ps*.2);q.fillText(t[1],px,py+ps*.2)}else{q.font='bold '+ps*(k.l.length>2?.26:.42)+'px sans-serif';q.fillText(k.l,px,py)}});
 q.font='bold '+ps*.2+'px sans-serif';q.fillStyle='#8a93a5';['NUM','CAPS','SCRL'].forEach((n,i)=>q.fillText(n,(X0+(19.3+1.2*i)*u+W/2)/W*CW,(Z0+.78*u+D/2)/D*CH));
 const tx=new T.CanvasTexture(c);tx.colorSpace=T.SRGBColorSpace;tx.anisotropy=8;
 const lg=new T.Mesh(new T.PlaneGeometry(W,D),new T.MeshBasicMaterial({map:tx,transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-2}));lg.rotation.x=-PI/2;lg.position.y=H+.002;kg.add(lg);
 ['Num Lock LED','Caps Lock LED','Scroll Lock LED'].forEach((n,i)=>{const on=i===0,o=new T.Group();cyl(o,.018,.012,M(0x113311,0,.5,{emissive:on?0x22ff44:0x113311,emissiveIntensity:on?1.6:.2}),X0+(19.3+1.2*i)*u,.006,Z0+.35*u);np(o,n);kg.add(o)});
 const bt=new T.Mesh(new T.CylinderGeometry(.06,.035,.1,16),blk);bt.rotation.x=PI/2;bt.position.set(0,.26,-.8);g.add(bt);
 st(g,'KB-104  MULTIMEDIA KEYBOARD','',1.8,.07,'#1a1b1f','#7a8394',-1.2,.09,.7505);
 [-1,1].forEach(k=>{box(g,.35,.03,.14,M(0x0e0f11,.3,.6),k*1.7,.02,-.55);cyl(g,.05,.02,blk,k*1.8,.01,.6)});
 const an=anc(g,V(0,.26,-.85),-PI/2,.44);g.userData.an=an;
 if(cab){const p=Ps2Plug(0x8a4fb0,'PS/2 plug (keyboard)');p.scale.setScalar(.8);p.rotation.x=PI/2;p.position.set(0,.085,-3.2);g.add(p);g.updateMatrixWorld(true);link(g,an,p,V(.3,0,0))}
 return lab(g,'Keyboard')}
const mp=(sx,sy,sz)=>{const t=(sz+1)/2;return V(sx*.3*(.8+.2*t),sy*(.15+.07*t),sz*.5)};
function Mouse(cab=true,pad=1){const g=new T.Group(),bk=M(0x050506,.2,.7);
 const gm=new T.SphereGeometry(1,64,32,0,Math.PI*2,0,Math.PI/2),pa=gm.attributes.position;
 for(let i=0;i<pa.count;i++){const p=mp(pa.getX(i),pa.getY(i),pa.getZ(i));pa.setXYZ(i,p.x,p.y,p.z)}gm.computeVertexNormals();g.add(new T.Mesh(gm,M(0x17181c,.35,.28)));
 const bg=new T.CylinderGeometry(1,1,.03,64),pb=bg.attributes.position;for(let i=0;i<pb.count;i++){const p=mp(pb.getX(i),0,pb.getZ(i));pb.setXYZ(i,p.x,pb.getY(i),p.z)}bg.computeVertexNormals();
 const bs=new T.Mesh(bg,M(0x2b2d33,.4,.5));bs.position.y=-.015;g.add(bs);
 const tb=P=>g.add(new T.Mesh(new T.TubeGeometry(new T.CatmullRomCurve3(P),24,.004,6),bk)),sf=(x,z)=>{const p=mp(x,Math.sqrt(Math.max(0,1-x*x-z*z)),z);p.y+=.003;return p};
 const A=[],B=[];for(let i=0;i<=8;i++)A.push(sf(0,-.97+i*.09));for(let i=0;i<=16;i++)B.push(sf(-.95+i*.119,-.22));tb(A);tb(B);
 const wy=mp(0,Math.sqrt(1-.55*.55),-.55).y,wh=new T.Group();np(wh,'Scroll wheel');g.add(wh);
 box(wh,.06,.004,.12,bk,0,wy+.001,-.275);cyl(wh,.042,.03,M(0x2a2b30,.2,.7),0,wy-.005,-.275).rotation.z=PI/2;
 for(let i=0;i<14;i++){const a=i*PI*2/14,r=box(wh,.03,.008,.012,M(0x0c0c0e,.2,.8),0,wy-.005+Math.cos(a)*.044,-.275+Math.sin(a)*.044);r.rotation.x=-a}
 const bt=new T.Mesh(new T.CylinderGeometry(.045,.025,.1,16),blk);bt.rotation.x=PI/2;bt.position.set(0,.04,-.55);g.add(bt);
 cyl(g,.045,.004,blk,0,-.032,.05);cyl(g,.03,.005,M(0x330000,0,.5,{emissive:0xff2200,emissiveIntensity:2}),0,-.033,.2);
 [[-.14,-.3],[.14,-.3],[-.2,.3],[.2,.3]].forEach(([x,z])=>box(g,.1,.004,.1,M(0xe8e8e8,.1,.5),x,-.031,z));
 st(g,'MX-200','800 DPI',.3,.14,'#d9dde3','#111',0,-.0305,.14,PI/2);
 {const tb2=new T.Group(),sm=M(0x30333a,.3,.5);np(tb2,'Side thumb buttons');box(tb2,.016,.03,.1,sm,-.272,.07,-.14);box(tb2,.016,.03,.1,sm,-.28,.07,0);g.add(tb2);
  const lp=mp(0,Math.sqrt(1-.55*.55),.55),lo=new T.Mesh(new T.TorusGeometry(.045,.005,6,32),gold);lo.rotation.x=PI/2;lo.position.set(0,lp.y+.004,.275);g.add(lo);cyl(g,.03,.003,M(0x2a2d33,.8,.3),0,lp.y+.003,.275)}
 const an=anc(g,V(0,.04,-.6),-PI/2,.44);g.userData.an=an;
 if(pad){const w=pad===1?2.2:2,d=pad===1?3.2:1.6,sh=rrp(new T.Shape(),w,d,.12),pm=new T.Mesh(new T.ExtrudeGeometry(sh,{depth:.03,bevelEnabled:false,curveSegments:8}),M(0x1d2026,0,.95));
  pm.rotation.x=-PI/2;pm.position.set(0,-.06,pad===1?-.9:0);g.add(pm);st(g,'MOUSE PAD','',.7,.1,'#1d2026','#7a8394',.55,-.0295,pad===1?.5:.62,-PI/2)}
 if(cab){const p=Ps2Plug(0x4cc03a,'PS/2 plug (mouse)');p.scale.setScalar(.8);p.rotation.x=PI/2;p.position.set(0,(pad?-.03:0)+.085,-2.3);g.add(p);g.updateMatrixWorld(true);link(g,an,p,V(.35,0,0))}
 return lab(g,'Mouse')}
/* ---- monitor, cable plugs, wall outlet, desk setup ---- */
const find=(root,lb)=>{let r;root.traverse(o=>{if(o.isGroup&&o.userData.label===lb)r=o});return r};
const put=(par,p,x,y,z,rx,ry=0)=>{p.rotation.set(rx,ry,0);p.position.set(x,y,z);par.add(p);return p};
const rrq=(o,w,h,r,cx,cy)=>{const x=cx-w/2,y=cy-h/2;o.moveTo(x+r,y);o.lineTo(x+w-r,y);o.quadraticCurveTo(x+w,y,x+w,y+r);o.lineTo(x+w,y+h-r);o.quadraticCurveTo(x+w,y+h,x+w-r,y+h);o.lineTo(x+r,y+h);o.quadraticCurveTo(x,y+h,x,y+h-r);o.lineTo(x,y+r);o.quadraticCurveTo(x,y,x+r,y);return o};
function scrTex(crt=true,wide=false){const W=wide?1280:1024,H=wide?720:768,c=document.createElement('canvas');c.width=W;c.height=H;const q=c.getContext('2d');
 const bg=q.createLinearGradient(0,0,W,H);bg.addColorStop(0,wide?'#0b5d8a':'#0e6f78');bg.addColorStop(1,wide?'#18a0b0':'#0e6f78');q.fillStyle=bg;q.fillRect(0,0,W,H);q.textAlign='center';
 [['My PC',60,50],['Files',60,190],['Network',60,330],['Bin',60,470]].forEach(([n,x,y])=>{q.fillStyle='#d9dde5';q.fillRect(x,y,70,56);q.fillStyle='#3a6fd6';q.fillRect(x+6,y+6,58,34);q.fillStyle='#fff';q.font='bold 22px sans-serif';q.fillText(n,x+35,y+82)});
 const wx=(W-560)/2,wy=(H-380)/2-30;q.fillStyle='#c0c4cc';q.fillRect(wx,wy,560,380);q.fillStyle='#1c3f94';q.fillRect(wx+4,wy+4,552,34);q.fillStyle='#fff';q.font='bold 24px sans-serif';q.textAlign='left';q.fillText('System Information',wx+16,wy+28);
 q.fillRect(wx+16,wy+56,528,300);q.fillStyle='#111';q.font='26px monospace';['CPU    8-core 4.8 GHz','RAM    16 GB DDR5','GPU    12 GB','DISK   2 TB HDD','','STATUS: ALL PARTS CONNECTED'].forEach((t,i)=>q.fillText(t,wx+36,wy+94+i*44));
 q.fillStyle='#b4b8c0';q.fillRect(0,H-48,W,48);q.fillStyle='#2a8a3a';q.fillRect(8,H-42,110,36);q.fillStyle='#fff';q.font='bold 24px sans-serif';q.fillText('START',24,H-16);q.fillStyle='#8a8e96';q.fillRect(W-124,H-42,116,36);q.fillStyle='#111';q.fillText('12:00',W-100,H-16);
 if(crt){q.fillStyle='rgba(0,0,0,.18)';for(let y=0;y<H;y+=3)q.fillRect(0,y,W,1);
  const v=q.createRadialGradient(W/2,H/2,250,W/2,H/2,640);v.addColorStop(0,'rgba(0,0,0,0)');v.addColorStop(1,'rgba(0,0,0,.45)');q.fillStyle=v;q.fillRect(0,0,W,H)}
 const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;t.anisotropy=8;return t}
function HdmiPlug(){const g=new T.Group(),hd=M(0x15171a,.2,.6),q=new T.Group(),hx=[[-.23,.09],[.23,.09],[.23,-.01],[.18,-.09],[-.18,-.09],[-.23,-.01]];q.rotation.x=-PI/2;g.add(q);
 ring(q,Pg(sc(hx,.83,.6)),Pg(sc(hx,.77,.5)),steel,.07);slab(q,Pg(sc(hx,.77,.5)),.03,blk);for(let i=0;i<10;i++)pad(q,(i-4.5)*.027,-.02,.01,.035,gold,.03,.03);
 slab(q,Rr(.48,.2,.06),.24,hd,.07);[-1,1].forEach(k=>[.14,.19,.24].forEach(y=>box(g,.5,.01,.012,M(0x2a2d33,.3,.5),0,y,k*.1)));
 const bt=new T.Mesh(new T.CylinderGeometry(.05,.11,.14,20),hd);bt.position.y=.38;g.add(bt);
 g.userData.w=[[0,0,'k']];g.userData.ey=.45;g.userData.wr=.035;return np(g,'HDMI cable plug')}
function Slim(cab=true){const g=new T.Group(),FW=5,FH=2.95,SW=4.8,SH=2.7,OY=.025,Y0=2,zb=-.53,gl=M(0x0f1013,.3,.2),mt=M(0x17181c,.1,.6),sv=M(0xaeb2ba,.8,.3),hd=new T.Group();
 hd.position.y=Y0;g.add(hd);
 const sh=rrq(new T.Shape(),FW,FH,.06,0,0);sh.holes.push(rrq(new T.Path(),SW+.02,SH+.02,.02,0,OY));
 const bm=new T.Mesh(new T.ExtrudeGeometry(sh,{depth:.1,bevelEnabled:true,bevelThickness:.015,bevelSize:.015,bevelSegments:2,curveSegments:8}),gl);bm.position.z=-.1;hd.add(bm);
 const th=new T.Mesh(new T.ExtrudeGeometry(rrq(new T.Shape(),FW*.985,FH*.985,.06,0,0),{depth:.12,bevelEnabled:true,bevelThickness:.02,bevelSize:.02,bevelSegments:2,curveSegments:8}),mt);th.position.z=-.22;hd.add(th);
 const bu=new T.Mesh(new T.ExtrudeGeometry(rrq(new T.Shape(),3.4,1.5,.14,0,0),{depth:.26,bevelEnabled:true,bevelThickness:.05,bevelSize:.05,bevelSegments:3,curveSegments:8}),mt);bu.position.z=-.48;hd.add(bu);
 const sc=new T.Mesh(new T.PlaneGeometry(SW,SH),(OPT.screenMat||new T.MeshStandardMaterial({color:0x000000,emissive:0xffffff,emissiveMap:scrTex(false,true),emissiveIntensity:1.1,roughness:.2})));sc.position.set(0,OY,-.03);hd.add(sc);
 const gg=new T.Mesh(new T.PlaneGeometry(SW,SH),new T.MeshStandardMaterial({color:0xffffff,metalness:0,roughness:.05,transparent:true,opacity:.05,depthWrite:false}));gg.position.set(0,OY,-.02);hd.add(gg);
 st(hd,'SLIMVIEW  LED 21.5″','',.9,.05,'#0f1013','#8a93a5',0,-1.405,.017);
 [1.45,1.6,1.75].forEach((x,i)=>{const o=new T.Group();box(o,.08,.03,.012,M(0x2a2d33,.4,.4),x,-1.4,.017);np(o,'Menu button '+(i+1));hd.add(o)});
 {const o=new T.Group();box(o,.1,.035,.012,M(0x2a2d33,.4,.4),1.92,-1.4,.017);np(o,'Power button');hd.add(o)}
 {const o=new T.Group();box(o,.035,.02,.012,(OPT.ledMat||M(0x113344,0,.5,{emissive:0x33aaff,emissiveIntensity:2})),2.1,-1.4,.017);np(o,'Power LED');hd.add(o)}
 for(let i=0;i<24;i++)box(hd,.03,.1,.01,blk,(i-11.5)*.14,1.3,-.221);
 [[-.375,.575],[.375,.575],[-.375,-.175],[.375,-.175]].forEach(([x,y])=>{cyl(hd,.035,.02,steel,x,y,zb-.01).rotation.x=PI/2});
 tbl(hd,['LED MONITOR  SV-215','100-240V~ 50/60Hz 0.6A','MADE IN —'],1.1,.36,1.1,.2,zb-.003,0,PI,'#d9dde3','#111');
 const base=new T.Mesh(new T.ExtrudeGeometry(rrq(new T.Shape(),1.9,1.2,.12,0,0),{depth:.06,bevelEnabled:true,bevelThickness:.01,bevelSize:.01,bevelSegments:2,curveSegments:8}),sv);base.rotation.x=-PI/2;base.position.set(0,0,-.6);g.add(base);
 [[-.8,-.3],[.8,-.3],[-.8,-.9],[.8,-.9]].forEach(([x,z])=>cyl(g,.05,.02,blk,x,.005,z));
 box(g,.5,1.34,.1,sv,0,.73,-.62);box(g,.26,.55,.012,blk,0,.55,-.565);cyl(g,.09,.7,M(0x8f939b,.8,.3),0,1.4,-.62).rotation.z=PI/2;
 const pt=(t,x,sc2)=>{const p=Port(t);p.rotation.y=PI;p.scale.setScalar(sc2);p.position.set(x,Y0-.55,zb);g.add(p);return p};
 const vp=pt('vga',-1.35,.75),hm=pt('hdmi',-.45,.8),dv=new T.Group(),P=[];for(let r=0;r<3;r++)for(let i=0;i<8;i++)P.push([(i-3.5)*.036-.07,(r-1)*.04]);
 body(dv,Rr(.52,.2,.02),Rr(.46,.15,.015),M(0xeeeeee,.1,.6),M(0xdadada,.1,.6),.07);dots(dv,P,.01,gold,.03,.012);pad(dv,.15,0,.03,.12,steel,.012,.03);dv.rotation.y=PI;dv.scale.setScalar(.75);dv.position.set(-.9,Y0-.55,zb);np(dv,'DVI port (not used)');g.add(dv);
 const ac=new T.Group();body(ac,Rr(.4,.22,.02),Pg([[-.16,-.075],[.16,-.075],[.16,.02],[.1,.075],[-.1,.075],[-.16,.02]]),M(0x15171a,.3,.6),blk,.06);dots(ac,[[-.07,0],[.07,0],[0,.035]],.014,steel,.05,.012);ac.rotation.y=PI;ac.position.set(.9,Y0-.55,zb);np(ac,'AC power inlet (C14)');g.add(ac);
 [['VGA',-1.35],['DVI',-.9],['HDMI',-.45],['AC IN',.9]].forEach(([t,x])=>st(g,t,'',.26,.06,'#17181c','#9aa6b5',x,Y0-.76,zb-.003,0,PI));
 g.userData.vga=vp;g.userData.hdmi=hm;g.userData.ac=ac;
 if(cab){const pa=put(hm,HdmiPlug(),0,0,-.006,PI/2),pb=put(g,HdmiPlug(),1.6,.13,-3.4,PI/2),aa=put(ac,AcPlug(),0,0,.012,PI/2),ab=put(g,WallPlug(),-1.6,.08,-3.7,PI/2);g.updateMatrixWorld(true);
  const A=pa.localToWorld(V(0,pa.userData.ey,0)),B=aa.localToWorld(V(0,aa.userData.ey,0));
  link(g,pa,pb,V(0,0,0),[V(A.x,A.y-.4,A.z-.3),V(A.x+.3,A.y-1.2,zb-1),V(A.x+.8,.4,zb-1.6),V(1.6,.1,-2.7)]);
  link(g,aa,ab,V(0,0,0),[V(B.x,B.y-.4,B.z-.3),V(B.x-.3,B.y-1.2,zb-1),V(B.x-.9,.4,zb-1.6),V(-1.6,.1,-3)])}
 return lab(g,'Monitor (LED, 2010s)')}
function VgaPlug(){const g=new T.Group(),sl=M(0xc9ccd2,.9,.3),hd=M(0x1b1d22,.2,.6),th=M(0x2a5fd6,.2,.5),h=.17,sw=.0765,tp=(a,b)=>[[-a/2,b/2],[a/2,b/2],[a/2-sw*b/h,-b/2],[-a/2+sw*b/h,-b/2]],q=new T.Group();q.rotation.x=-PI/2;g.add(q);
 ring(q,Pg(tp(.35,.125)),Pg(tp(.32,.1)),sl,.07);slab(q,Pg(tp(.32,.1)),.03,th);
 const P=[];[[5,.03],[5,0],[5,-.03]].forEach(([n,y])=>{for(let i=0;i<n;i++)P.push([(i-(n-1)/2)*.055,y])});dots(q,P,.008,gold,.04,.03);
 slab(q,Rr(.42,.22,.08),.26,hd,.07);
 [-1,1].forEach(k=>{cyl(g,.015,.16,sl,k*.245,.08,0);cyl(g,.037,.06,th,k*.245,.15,0);const t=new T.Mesh(new T.TorusGeometry(.037,.006,6,16),M(0x1b3f8f,.2,.6));t.rotation.x=PI/2;t.position.set(k*.245,.15,0);g.add(t)});
 const bt=new T.Mesh(new T.CylinderGeometry(.05,.12,.14,20),hd);bt.position.y=.4;g.add(bt);
 g.userData.w=[[0,0,'k']];g.userData.ey=.47;g.userData.wr=.04;return np(g,'VGA cable plug (DB15)')}
function AcPlug(){const g=new T.Group(),hd=M(0x15171a,.2,.6),q=new T.Group();q.rotation.x=-PI/2;g.add(q);
 slab(q,Pg([[-.15,-.07],[.15,-.07],[.15,.02],[.09,.07],[-.09,.07],[-.15,.02]]),.22,hd);
 [-1,1].forEach(k=>box(g,.014,.12,.06,M(0x2a2d33,.3,.5),k*.158,.12,0));
 const bt=new T.Mesh(new T.CylinderGeometry(.04,.1,.12,20),hd);bt.position.y=.28;g.add(bt);
 g.userData.w=[[0,0,'k']];g.userData.ey=.34;g.userData.wr=.035;return np(g,'C13 power plug')}
function WallPlug(){const g=new T.Group(),hd=M(0x15171a,.2,.6);
 box(g,.36,.14,.22,hd,0,.07,0);[-1,1].forEach(k=>{box(g,.016,.15,.063,steel,k*.0635,-.075,0);box(g,.02,.1,.1,M(0x2a2d33,.3,.5),k*.17,.08,0)});
 const bt=new T.Mesh(new T.CylinderGeometry(.04,.09,.12,20),hd);bt.position.y=.2;g.add(bt);
 g.userData.w=[[0,0,'k']];g.userData.ey=.26;g.userData.wr=.035;return np(g,'Wall plug (AC)')}
function Outlet(){const g=new T.Group();box(g,.55,.9,.04,M(0xe4e2da,.1,.6),0,0,.02);
 [.2,-.2].forEach(y=>{box(g,.3,.28,.01,M(0xd3d1c8,.1,.7),0,y,.045);[-1,1].forEach(k=>box(g,.016,.063,.012,blk,k*.0635,y+.03,.05));cyl(g,.02,.012,blk,0,y-.05,.05).rotation.x=PI/2});
 cyl(g,.03,.012,M(0xb8b6ad,.5,.4),0,0,.047).rotation.x=PI/2;return np(g,'Wall outlet')}
function woodTex(W,H,base,dark,seed){const c=document.createElement('canvas');c.width=W;c.height=H;const q=c.getContext('2d');q.fillStyle=base;q.fillRect(0,0,W,H);let sd=seed;const r=()=>(sd=sd*16807%2147483647)/2147483647;
 for(let i=0;i<170;i++){const y=r()*H,a=1+r()*5,f=.003+r()*.01,ph=r()*6.28;q.strokeStyle='rgba('+dark+','+(.05+r()*.14)+')';q.lineWidth=.6+r()*1.8;q.beginPath();for(let x=0;x<=W;x+=16){const yy=y+Math.sin(x*f+ph)*a*3;x?q.lineTo(x,yy):q.moveTo(x,yy)}q.stroke()}
 for(let i=0;i<4;i++){const x=r()*W,y=r()*H;q.strokeStyle='rgba('+dark+',.25)';q.lineWidth=2;for(let k=1;k<5;k++){q.beginPath();q.ellipse(x,y,k*10,k*4,0,0,6.28);q.stroke()}}
 const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;t.anisotropy=8;t.wrapS=t.wrapT=T.RepeatWrapping;return t}
function Desk(){const g=new T.Group(),W=16,D=7.4,H=8.9,TH=.25,wd=woodTex(1024,512,'#b98b5a','80,50,22',5),wk=M(0x2b2d33,.7,.4),ws=M(0x6d4a2a,.2,.7),wl=M(0xb58a58,.1,.6);
 wd.repeat.set(1/W,1/D);wd.offset.set(.5,.5);
 const sh=rrq(new T.Shape(),W,D,.25,0,0),hole=new T.Path();hole.absarc(7,3.03,.28,0,Math.PI*2,true);sh.holes.push(hole);
 const tm=new T.Mesh(new T.ExtrudeGeometry(sh,{depth:TH,bevelEnabled:true,bevelThickness:.03,bevelSize:.03,bevelSegments:2,curveSegments:12}),[new T.MeshStandardMaterial({map:wd,roughness:.55,metalness:0}),ws]);tm.rotation.x=-PI/2;tm.position.y=-TH-.03;g.add(tm);
 const gq=new T.Group();gq.rotation.x=-PI/2;gq.position.set(7,0,-3.03);ring(gq,Ci(.38),Ci(.28),M(0x1b1c20,.3,.6),.04);g.add(gq);
 [[-7.6,-3.3],[7.6,-3.3],[-7.6,3.3],[7.6,3.3]].forEach(([x,z])=>{const l=new T.Mesh(new T.CylinderGeometry(.22,.15,H-.4,4),wk);l.rotation.y=PI/4;l.position.set(x,-(H-.4)/2-.3,z);g.add(l);
  cyl(g,.12,.08,steel,x,-H+.04,z);cyl(g,.15,.03,blk,x,-H+.015,z);box(g,.45,.04,.45,wk,x,-.33,z)});
 [-1,1].forEach(k=>{box(g,15.2,.25,.1,wk,0,-.45,k*3.3);box(g,.1,.25,6.6,wk,k*7.6,-.45,0);box(g,.1,.2,6.6,wk,k*7.6,-7,0)});
 box(g,15.2,.2,.1,wk,0,-7,-3.3);box(g,14.6,3.2,.06,ws,0,-2,-3.25);
 box(g,2.5,2.6,6,M(0x8a6238,.1,.7),-5.85,-1.65,0);
 [[-1,'Upper drawer'],[-2.3,'Lower drawer']].forEach(([y,n])=>{const d=new T.Group();box(d,2.4,1.2,.06,wl,-5.85,y,3.03);box(d,2.4,.02,.062,ws,-5.85,y+.55,3.03);box(d,.9,.07,.07,steel,-5.85,y,3.1);[-.35,.35].forEach(k=>box(d,.05,.05,.07,steel,-5.85+k,y,3.07));np(d,n);g.add(d)});
 const lk=cyl(g,.06,.02,steel,-5.1,-1,3.07);lk.rotation.x=PI/2;box(g,.012,.05,.02,blk,-5.1,-1,3.082);
 box(g,9,.03,.5,steel,2.5,-1.3,-2.9);box(g,9,.2,.03,steel,2.5,-1.2,-3.15);box(g,9,.2,.03,steel,2.5,-1.2,-2.65);[-1.5,2.5,6.5].forEach(x=>box(g,.05,.8,.05,steel,x,-.9,-2.9));
 return np(g,'Desk')}
function Strip(){const g=new T.Group(),bd=M(0xe6e4dc,.1,.5);box(g,2.4,.2,.55,bd,0,.1,0);
 [-.8,-.27,.27,.8].forEach(x=>{box(g,.38,.008,.36,M(0xcfcdc4,.1,.7),x,.204,0);[-1,1].forEach(k=>box(g,.016,.004,.063,blk,x+k*.0635,.209,0));cyl(g,.02,.004,blk,x,.209,.1)});
 const sw=new T.Group();box(sw,.16,.04,.12,M(0xb33a3a,.3,.5),1.1,.22,.1);np(sw,'Surge protector switch');g.add(sw);
 box(g,.05,.012,.05,M(0x113311,0,.5,{emissive:0x22ff44,emissiveIntensity:1.6}),1.1,.205,-.12);
 st(g,'SURGE PROTECTOR','4 OUTLETS · 15A',1,.14,'#e6e4dc','#444',-.1,.2035,-.22,-PI/2);
 return np(g,'Power strip')}
function Floor(){const g=new T.Group(),c=document.createElement('canvas');c.width=c.height=1024;const q=c.getContext('2d');let sd=3;const r=()=>(sd=sd*16807%2147483647)/2147483647;
 for(let row=0;row<24;row++){const y=row*1024/24,h=1024/24;let x=-r()*400;while(x<1024){const w=300+r()*400;q.fillStyle='hsl(28,'+(38+r()*10)+'%,'+(26+r()*8)+'%)';q.fillRect(x,y,w,h);q.strokeStyle='rgba(20,10,5,.5)';q.lineWidth=2;q.strokeRect(x,y,w,h);for(let k=0;k<6;k++){q.strokeStyle='rgba(30,15,5,.12)';q.lineWidth=1;q.beginPath();q.moveTo(x,y+r()*h);q.lineTo(x+w,y+r()*h);q.stroke()}x+=w}}
 const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;t.anisotropy=8;
 const fl=new T.Mesh(new T.PlaneGeometry(26,26),new T.MeshStandardMaterial({map:t,roughness:.6,metalness:0}));fl.rotation.x=-PI/2;g.add(fl);
 const rc=document.createElement('canvas');rc.width=512;rc.height=341;const p=rc.getContext('2d');p.fillStyle='#24475a';p.fillRect(0,0,512,341);
 [['#c9a24b',10],['#1a3342',30],['#c9a24b',46]].forEach(([col,m])=>{p.strokeStyle=col;p.lineWidth=6;p.strokeRect(m,m,512-2*m,341-2*m)});
 p.strokeStyle='rgba(201,162,75,.35)';p.lineWidth=3;for(let i=0;i<9;i++){p.beginPath();p.moveTo(256-i*52,170);p.lineTo(256,170-70);p.lineTo(256+i*52,170);p.lineTo(256,170+70);p.closePath();if(i<4)p.stroke()}
 const rt=new T.CanvasTexture(rc);rt.colorSpace=T.SRGBColorSpace;rt.wrapS=rt.wrapT=T.RepeatWrapping;rt.repeat.set(1/18,1/12);rt.offset.set(.5,.5);
 const rg=new T.Mesh(new T.ExtrudeGeometry(rrq(new T.Shape(),18,12,.4,0,0),{depth:.03,bevelEnabled:false,curveSegments:8}),[new T.MeshStandardMaterial({map:rt,roughness:.95,metalness:0}),M(0x1a3342,0,.95)]);rg.rotation.x=-PI/2;rg.position.set(1.4,.002,.4);g.add(rg);
 return g}
/* ---- computer lab room ---- */
const cv2=(w,h,f)=>{const c=document.createElement('canvas');c.width=w;c.height=h;f(c.getContext('2d'),w,h);const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;t.anisotropy=8;t.wrapS=t.wrapT=T.RepeatWrapping;return t};
let _scr=null,_kbt=null;
function Chair(){const g=new T.Group(),fb=M(0x2c4a73,.1,.85),bk=M(0x1b1c20,.4,.5),sv=M(0x8c9098,.8,.35);
 const se=new T.Mesh(new T.ExtrudeGeometry(rrq(new T.Shape(),2.2,2.1,.4,0,0),{depth:.35,bevelEnabled:true,bevelThickness:.06,bevelSize:.06,bevelSegments:2,curveSegments:8}),fb);se.rotation.x=-PI/2;se.position.y=4.3;g.add(se);
 const bm=new T.Mesh(new T.ExtrudeGeometry(rrq(new T.Shape(),2,2.3,.35,0,0),{depth:.22,bevelEnabled:true,bevelThickness:.05,bevelSize:.05,bevelSegments:2,curveSegments:8}),fb);bm.position.set(0,6.3,1);bm.rotation.x=-.1;g.add(bm);
 box(g,1,.1,1,bk,0,4.2,0);box(g,.2,1.4,.2,bk,0,5,.85);cyl(g,.13,2.2,sv,0,3.1,0);cyl(g,.28,.3,bk,0,2,0);
 for(let i=0;i<5;i++){const a=new T.Group();a.rotation.y=i*PI*2/5;box(a,1.35,.12,.22,bk,.68,1.9,0);cyl(a,.14,.2,bk,1.35,1.7,0);cyl(a,.12,.08,blk,1.35,1.5,0).rotation.x=PI/2;g.add(a)}
 [-1,1].forEach(k=>{box(g,.15,.9,.15,bk,k*1.05,4.9,.1);box(g,.3,.12,1.2,bk,k*1.05,5.4,.1)});
 return g}
function MiniPC(){const g=new T.Group(),hd=M(0x15161a,.3,.4),sv=M(0xaeb2ba,.8,.3);
 _scr=_scr||scrTex(false,true);_kbt=_kbt||cv2(512,192,(q,w,h)=>{q.fillStyle='#1a1b1f';q.fillRect(0,0,w,h);q.fillStyle='#34373e';for(let r=0;r<6;r++)for(let c=0;c<22;c++)q.fillRect(14+c*22,14+r*28,18,22)});
 box(g,5,2.95,.12,hd,-.5,2,-.1);const sc=new T.Mesh(new T.PlaneGeometry(4.8,2.7),new T.MeshStandardMaterial({color:0,emissive:0xffffff,emissiveMap:_scr,emissiveIntensity:1.05}));sc.position.set(-.5,2.03,-.037);g.add(sc);
 box(g,3,1.4,.25,hd,-.5,2,-.3);box(g,.5,1.3,.1,sv,-.5,.7,-.45);box(g,1.9,.06,1.2,sv,-.5,.03,-.45);
 box(g,2,4.4,4,hd,-4.8,2.28,-.4);box(g,1.9,4.2,.04,M(0x23262c,.4,.5),-4.8,2.3,1.62);[3.4,2.9].forEach(y=>box(g,1.5,.35,.05,M(0x34363d,.3,.5),-4.8,y,1.64));
 cyl(g,.13,.05,steel,-5.3,1.6,1.64).rotation.x=PI/2;cyl(g,.03,.05,M(0x113311,0,.5,{emissive:0x22ff44,emissiveIntensity:1.5}),-4.4,1.6,1.64).rotation.x=PI/2;
 const kt=new T.Mesh(new T.PlaneGeometry(4.2,1.4),new T.MeshStandardMaterial({map:_kbt,roughness:.5}));kt.rotation.x=-PI/2;kt.position.set(-.5,.27,1.6);g.add(kt);box(g,4.4,.25,1.5,hd,-.5,.125,1.6);
 box(g,.65,.2,1.1,hd,3.1,.1,1.6);return g}
function Plant(k=1){const g=new T.Group(),lf=[0x2f7a3a,0x3b8c44,0x28692f];cyl(g,.8*k,1.2*k,M(0xb5651d,.1,.8),0,.6*k,0);cyl(g,.7*k,.1*k,M(0x3a2a1a,0,1),0,1.2*k,0);
 for(let i=0;i<9;i++){const a=i*PI*2/9,r=.4*k*(i%3+1)/2,l=new T.Mesh(new T.SphereGeometry(.55*k,8,6),M(lf[i%3],0,.8));l.scale.set(1,1.5,.5);l.position.set(Math.cos(a)*r,(1.9+(i%3)*.4)*k,Math.sin(a)*r);l.rotation.set(Math.sin(a)*.5,0,-Math.cos(a)*.5);g.add(l)}return g}
function Rack(){const g=new T.Group(),bk=M(0x17181c,.5,.5),pn=M(0x2a2d33,.4,.5),fc=M(0x3a3d44,.5,.4);let tt=0;
 box(g,5.2,18,.15,bk,0,9,-2);box(g,.2,18,4.4,bk,-2.5,9,0);box(g,.2,18,4.4,bk,2.5,9,0);box(g,5.2,.2,4.4,bk,0,18,0);box(g,5.2,.2,4.4,bk,0,.1,0);
 const la=new T.MeshStandardMaterial({color:0x111111,emissive:0x22ff44,emissiveIntensity:1}),lb=new T.MeshStandardMaterial({color:0x111111,emissive:0xffa000,emissiveIntensity:1}),pt=new T.BoxGeometry(.2,.17,.05),m4=new T.Matrix4();
 for(let u=0;u<9;u++){const y=1.8+u*1.8;box(g,4.8,1.3,3.8,pn,0,y,0);box(g,4.8,1.3,.06,fc,0,y,1.93);
  if(u%3<2){const ip=new T.InstancedMesh(pt,blk,24),ia=new T.InstancedMesh(new T.BoxGeometry(.06,.06,.05),la,12),ib=new T.InstancedMesh(new T.BoxGeometry(.06,.06,.05),lb,12);
   for(let i=0;i<12;i++)for(let r=0;r<2;r++){m4.setPosition(-1.8+i*.32,y-.28+r*.5,1.98);ip.setMatrixAt(i+r*12,m4)}
   for(let i=0;i<12;i++){m4.setPosition(-1.8+i*.32,y-.05,1.98);(u%3===0?ia:ib).setMatrixAt(i,m4)}g.add(ip,ia,ib);
   if(u%3===0)[0xe03030,0x3a6fd6,0x2a8a3a,0xf2d21b].forEach((c,i)=>{const t=new T.Mesh(new T.TubeGeometry(new T.CatmullRomCurve3([V(-1.8+i*.7,y-.28,2),V(-1.9+i*.7,y-.9,2.5),V(-1.6+i*.7,y-1.9,2.5),V(-1.4+i*.7,y-1.8-.28+.0,2)]),16,.04,5),M(c,.1,.6));g.add(t)})}
  else{for(let i=0;i<10;i++)box(g,3.4,.04,.05,blk,0,y-.5+i*.1,1.97);box(g,1.2,.25,.02,M(0xd9dde3),-1.5,y+.4,1.97)}}
 const dr=new T.Mesh(new T.BoxGeometry(.08,17.6,4.3),new T.MeshStandardMaterial({color:0x223344,metalness:.2,roughness:.1,transparent:true,opacity:.28,depthWrite:false}));dr.position.set(0,0,0);const pv=new T.Group();pv.position.set(-2.6,9,2.2);pv.rotation.y=1.2;dr.position.set(0,0,2.1);dr.rotation.y=PI/2;dr.scale.set(1,1,1.1);pv.add(dr);g.add(pv);
 la.userData.blink=[7,0];lb.userData.blink=[4.6,1];
 return np(g,'Network rack')}
function labExtra(g,K){const {X0,X1,Z0,Z1,FY,CY,pl,emi,rn,clean}=K,RD=Z1-Z0,cz=(Z0+Z1)/2,wh=M(0xf2f2f2,.1,.6),dkm=M(0x2a2d33,.4,.6),rd=M(0xc0261f,.3,.5);
 // ceiling: diffusers, sprinklers, smoke detectors, speakers, cable tray
 [[-16,-10],[18,-10],[-16,14],[18,14]].forEach(([x,z])=>{box(g,3.8,.15,3.8,wh,x,CY-.08,z);for(let i=0;i<5;i++)box(g,3.2,.04,.1,dkm,x,CY-.17,z-1.3+i*.65)});
 [[-8,-6],[12,-6],[-8,10],[12,10],[28,2],[-28,2]].forEach(([x,z])=>{cyl(g,.12,.5,steel,x,CY-.25,z);const b=new T.Mesh(new T.SphereGeometry(.22,8,6),rd);b.position.set(x,CY-.55,z);g.add(b)});
 [[-4,6],[22,-14]].forEach(([x,z])=>{cyl(g,.6,.22,wh,x,CY-.11,z);cyl(g,.06,.05,M(0x330000,0,.5,{emissive:0xff2200,emissiveIntensity:2}),x+.3,CY-.24,z)});
 [[12,-14],[-8,-14],[28,-14]].forEach(([x,z])=>{cyl(g,.7,.3,wh,x,CY-.15,z);cyl(g,.45,.05,dkm,x,CY-.32,z)});
 box(g,.12,.4,RD,steel,-27.3,CY-1,cz);box(g,.12,.4,RD,steel,-26.7,CY-1,cz);const rg=new T.InstancedMesh(new T.BoxGeometry(.6,.08,.12),steel,44),m4=new T.Matrix4();for(let i=0;i<44;i++){m4.setPosition(-27,CY-1.15,Z0+.5+i);rg.setMatrixAt(i,m4)}g.add(rg);
 // wall: AC units, TV, exit sign, switches, outlets, pull station
 [[-24,12.8],[10,12.8]].forEach(([x,y])=>{box(g,10,2.6,2.6,wh,x,y,Z0+1.4);box(g,9,.5,.1,dkm,x,y-.7,Z0+2.72);cyl(g,.06,.05,M(0x113311,0,.5,{emissive:0x22ff44,emissiveIntensity:2}),x+4.2,y+.6,Z0+2.72).rotation.x=PI/2});
 const tvT=cv2(512,288,(q,w,h)=>{q.fillStyle='#10233f';q.fillRect(0,0,w,h);q.fillStyle='#fff';q.font='bold 30px sans-serif';q.textAlign='left';q.fillText('LAB 101 — TODAY',24,50);q.fillStyle='#8fd3ff';q.font='22px sans-serif';['09:00  Build a PC','10:30  Cabling basics','13:00  Open lab','Wi-Fi: LAB-NET'].forEach((t,i)=>q.fillText(t,24,100+i*40));q.fillStyle='#2a8a3a';q.fillRect(24,h-40,12,12)});
 box(g,9.4,5.4,.3,blk,32,10.2,Z0+.2);pl(9,5,new T.MeshStandardMaterial({color:0,emissive:0xffffff,emissiveMap:tvT,emissiveIntensity:1}),32,10.2,Z0+.37);
 const exT=cv2(256,96,(q,w,h)=>{q.fillStyle='#0a7a2a';q.fillRect(0,0,w,h);q.fillStyle='#fff';q.font='bold 64px sans-serif';q.textAlign='center';q.fillText('EXIT',w/2,70)});
 box(g,.3,1.4,3.4,blk,X1-.2,12.6,-10.5);pl(3,1.2,new T.MeshStandardMaterial({color:0,emissive:0xffffff,emissiveMap:exT,emissiveIntensity:1.2}),X1-.37,12.6,-10.5,0,-PI/2);
 [-9.5,-10.4].forEach(z=>box(g,.08,.9,.6,wh,X1-.05,FY+12,z));
 box(g,.25,1.2,.8,rd,X1-.13,FY+13,-8);box(g,.27,.2,.6,wh,X1-.14,FY+13.3,-8);
 [-30,-24,-10,0,6,16,28].forEach(x=>{box(g,.6,.9,.08,wh,x,FY+2,Z0+.05);box(g,.08,.2,.09,dkm,x-.1,FY+2.1,Z0+.1);box(g,.08,.2,.09,dkm,x+.1,FY+2.1,Z0+.1)});
 [-14,0,10,18].forEach(z=>box(g,.08,.9,.6,wh,X0+.05,FY+2,z));
 // door: frame, hinges, closer, plates
 const wd=M(0x6f5232,.1,.7);box(g,.45,21.6,.45,wd,X1-.22,FY+10.8,-8.7);box(g,.45,21.6,.45,wd,X1-.22,FY+10.8,.7);box(g,.45,.45,9.8,wd,X1-.22,FY+21.4,-4);
 [4,10.5,17].forEach(y=>cyl(g,.12,1.2,steel,X1-.38,FY+y,.45));box(g,.3,.5,1.8,steel,X1-.45,FY+20,-3);box(g,.2,.15,2.6,steel,X1-.45,FY+20.2,-4.5);
 box(g,.06,2.2,.9,steel,X1-.33,FY+11,-7);box(g,.06,2,8.4,steel,X1-.33,FY+1.2,-4);[[-1.5,-6.6],[1.5,.4]].forEach(([a,z])=>box(g,.1,8.4,.12,steel,X1-.34,FY+14,z));
 // windows: sills, radiators, plants, blind cords
 const rf=new T.InstancedMesh(new T.BoxGeometry(.08,2.6,.15),M(0xc9c9c9,.3,.6),48);let n=0;
 [-12,-3,6,15].forEach((z,i)=>{box(g,1.2,.3,6.4,wh,X0+.6,-3.6,z);box(g,.7,3,5.4,wh,X0+.5,-7,z);cyl(g,.1,1.6,steel,X0+.5,-5,z-2.4);for(let k=0;k<12;k++){m4.setPosition(X0+.9,-7,z-2.4+k*.44);rf.setMatrixAt(n++,m4)}
  cyl(g,.03,5,M(0xeeeeee,.1,.7),X0+.32,3.5,z+2.7);if(i%2===0&&!clean){const p=Plant(.55);p.position.set(X0+.8,-3.4,z+1.5);g.add(p)}});g.add(rf);
 if(!clean)[[X1-2,6],[-31,-17.5]].forEach(([x,z])=>{const p=Plant(1.1);p.position.set(x,FY,z);g.add(p)});
 // floor: door mat, cable covers, floor boxes
 box(g,4,.06,5.5,M(0x2a2d33,.1,1),X1-2.4,FY+.03,-4);box(g,3.5,.065,4.9,M(0x3a3f47,.1,1),X1-2.4,FY+.03,-4);
 [-8,10].forEach(z=>{box(g,3.2,.12,1.2,M(0x1a1b1f,.2,.8),-32.3,FY+.06,z);for(let i=0;i<4;i++)box(g,.18,.125,1.22,M(0xe0b200,.1,.7),-33.6+i*.9,FY+.06,z);box(g,1.4,.05,1.4,steel,-30.9,FY+.03,z)});box(g,1.4,.05,1.4,steel,33.7,FY+.03,-4);
 // furniture: network rack, lockers, printer table, water cooler, bins, backpacks
 const rk=Rack();rk.position.set(35,FY,-17.4);g.add(rk);
 for(let i=0;i<12;i++){const x=-21+i*2.5,lk=M(i%2?0x35557a:0x3d6390,.4,.5);box(g,2.4,19,1.8,lk,x,FY+9.5,Z1-.9);box(g,2.3,18.6,.08,lk,x,FY+9.5,Z1-1.84);for(let v=0;v<3;v++)box(g,1.6,.12,.05,blk,x,FY+16.8+v*.35,Z1-1.9);box(g,.15,1.4,.12,steel,x+.7,FY+9,Z1-1.92);box(g,.5,.35,.05,M(0xe8e8e8),x,FY+14,Z1-1.9)}
 if(!clean){const tw=M(0xb58a58,.1,.7);box(g,5,.2,3.5,tw,-31,FY+7.4,21.5);[[-2.3,-1.5],[2.3,-1.5],[-2.3,1.5],[2.3,1.5]].forEach(([a,b])=>box(g,.25,7.3,.25,steel,-31+a,FY+3.65,21.5+b));
 box(g,3.2,1.6,2.6,M(0xdcdcdc,.2,.6),-31,FY+8.3,21.5);box(g,3.2,.2,2.6,M(0xbfbfbf,.2,.6),-31,FY+9.2,21.5);box(g,2.4,.15,.1,blk,-31,FY+8.6,20.15);box(g,2.2,.5,1.6,M(0xffffff,0,.9),-31,FY+9.55,21.5);box(g,.9,.1,.6,blk,-32.2,FY+9.35,20.5);}
 if(!clean){box(g,1.6,6,1.6,M(0xe8e8e8,.2,.6),X1-1.6,FY+3,-13.8);const bt=cyl(g,.7,2.4,new T.MeshStandardMaterial({color:0x8fd3ff,metalness:0,roughness:.1,transparent:true,opacity:.55}),X1-1.6,FY+7.2,-13.8);box(g,.2,.3,.2,rd,X1-2.4,FY+4.6,-13.8);box(g,.2,.3,.2,M(0x3a6fd6),X1-2.4,FY+4.2,-13.8);}
 if(!clean)[[1.4,.4]].forEach(([x,z],i)=>{const b=cyl(g,.6,1.4,M(0x2a2d33,.2,.8),x+9.2,FY+.7,z+1);const r=new T.Mesh(new T.TorusGeometry(.6,.05,6,16),steel);r.rotation.x=PI/2;r.position.set(x+9.2,FY+1.4,z+1);g.add(r);
  const bp=new T.Group();box(bp,1.4,1.8,.7,M([0xb33a3a,0x2a6fd6,0x2a8a3a,0xd8a31a,0x7a4fb0,0x444444][i],.1,.8),0,.9,0);box(bp,1.1,.8,.2,M(0x222222,.1,.8),0,.6,.45);bp.position.set(x+2.6,FY,z+7.4);bp.rotation.y=(i-2.5)*.25;g.add(bp)});
 // desk items: mugs, notebooks, lamps, headphones (all desks + the main desk)
 if(!clean)[[1.4,.4]].forEach(([x,z],i)=>{const y=-2.33,main=true,mx=main?7.4:x+6.6-x*0+x*0;
  const mugx=x+(main?7.2:6.4),mugz=z+1.4;cyl(g,.3,.55,M([0xf2f2f2,0xd8a31a,0x2a6fd6][i%3],.1,.5),mugx,y+.28,mugz);const h=new T.Mesh(new T.TorusGeometry(.16,.04,6,12),M(0xf2f2f2,.1,.5));h.position.set(mugx+.32,y+.28,mugz);g.add(h);
  const nb=new T.Group();box(nb,1.6,.08,2.1,M(0x2a4a7a,.1,.8),0,.04,0);box(nb,1.5,.04,2,M(0xf4f4f4,0,.9),0,.1,0);cyl(nb,.04,1.2,M(0xd33,.2,.5),.2,.14,0).rotation.z=PI/2;nb.position.set(x+(main?-6.9:-6.2),y,z+(main?.6:2.6));nb.rotation.y=.3;nb.scale.setScalar(main?1:.85);g.add(nb);
  const lp=new T.Group();cyl(lp,.5,.1,blk,0,.05,0);cyl(lp,.05,1.8,steel,0,1,0);const arm=cyl(lp,.05,1.6,steel,.6,1.9,0);arm.rotation.z=1.0;const sh=new T.Mesh(new T.ConeGeometry(.55,.6,16,1,true),new T.MeshStandardMaterial({color:0xdddddd,metalness:.4,roughness:.4,side:T.DoubleSide}));sh.position.set(1.15,1.95,0);sh.rotation.z=PI;lp.add(sh);cyl(lp,.12,.15,M(0x222222,0,.5,{emissive:0xfff2c0,emissiveIntensity:1.6}),1.15,1.75,0);lp.position.set(x+(main?-7.3:7.2),y,z-2.7);lp.rotation.y=main?.3:PI+.3;g.add(lp)});
 // daylight shafts through the windows + a few warm room lights
 const shT=cv2(256,16,(q,w,h)=>{const gd=q.createLinearGradient(0,0,w,0);gd.addColorStop(0,'rgba(255,244,214,.9)');gd.addColorStop(1,'rgba(255,244,214,0)');q.fillStyle=gd;q.fillRect(0,0,w,h)});
 [-12,-3,6,15].forEach(z=>{const dn=V(16,-17,0).normalize(),m=new T.Mesh(new T.PlaneGeometry(23,5.4),new T.MeshBasicMaterial({map:shT,transparent:true,opacity:.2,blending:T.AdditiveBlending,depthWrite:false,side:T.DoubleSide}));m.quaternion.setFromRotationMatrix(new T.Matrix4().makeBasis(dn,V(0,0,1),dn.clone().cross(V(0,0,1))));m.position.set(X0+8.5,-7,z);g.add(m)});
 }
function SideDesk(i){const g=new T.Group(),FR=-8.9,hd=M(0x15161a,.3,.4);
 g.add(Desk());g.add(MiniPC());
 const c=Chair();c.position.set(-.4+((i*37%10)/10-.5)*2,FR,6.2);c.rotation.y=((i*53%10)/10-.5)*.6;g.add(c);
 cyl(g,.6,1.4,M(0x2a2d33,.2,.8),9.2,FR+.7,1);const r=new T.Mesh(new T.TorusGeometry(.6,.05,6,16),steel);r.rotation.x=PI/2;r.position.set(9.2,FR+1.4,1);g.add(r);
 const bp=new T.Group();box(bp,1.4,1.8,.7,M([0xb33a3a,0x2a6fd6,0x2a8a3a,0xd8a31a][i%4],.1,.8),0,.9,0);box(bp,1.1,.8,.2,M(0x222222,.1,.8),0,.6,.45);bp.position.set(2.6,FR,7.4);bp.rotation.y=(i-1.5)*.25;g.add(bp);
 cyl(g,.3,.55,M([0xf2f2f2,0xd8a31a,0x2a6fd6,0x2a8a3a][i%4],.1,.5),6.4,.28,1.4);const h2=new T.Mesh(new T.TorusGeometry(.16,.04,6,12),M(0xf2f2f2,.1,.5));h2.position.set(6.72,.28,1.4);g.add(h2);
 const nb=new T.Group();box(nb,1.6,.08,2.1,M(0x2a4a7a,.1,.8),0,.04,0);box(nb,1.5,.04,2,M(0xf4f4f4,0,.9),0,.1,0);cyl(nb,.04,1.2,M(0xd33,.2,.5),.2,.14,0).rotation.z=PI/2;nb.position.set(-6.2,0,2.6);nb.rotation.y=.3;nb.scale.setScalar(.85);g.add(nb);
 const lp=new T.Group();cyl(lp,.5,.1,blk,0,.05,0);cyl(lp,.05,1.8,steel,0,1,0);const arm=cyl(lp,.05,1.6,steel,.6,1.9,0);arm.rotation.z=1;const sh=new T.Mesh(new T.ConeGeometry(.55,.6,16,1,true),new T.MeshStandardMaterial({color:0xdddddd,metalness:.4,roughness:.4,side:T.DoubleSide}));sh.position.set(1.15,1.95,0);sh.rotation.z=PI;lp.add(sh);cyl(lp,.12,.15,M(0x222222,0,.5,{emissive:0xfff2c0,emissiveIntensity:1.6}),1.15,1.75,0);lp.position.set(7.2,0,-2.7);lp.rotation.y=PI+.3;g.add(lp);
 return g}
// Lab(true): the same room without the props (desk clutter, bins, backpacks, plants, the other desks and
// chairs, the printer table, water cooler and boxes), so nothing distracts from the computer being built (Game 3)
function Lab(clean){const g=new T.Group(),X0=-34,X1=38,Z0=-20,Z1=24,FY=-11.23,CY=16,RW=X1-X0,RD=Z1-Z0,RH=CY-FY,cx=(X0+X1)/2,cz=(Z0+Z1)/2,cy=(FY+CY)/2;
 let sd=9;const rn=()=>(sd=sd*16807%2147483647)/2147483647;
 const pl=(w,h,m,x,y,z,rx=0,ry=0)=>{const o=new T.Mesh(new T.PlaneGeometry(w,h),m);o.position.set(x,y,z);o.rotation.set(rx,ry,0);g.add(o);return o};
 const emi=(c,i)=>new T.MeshStandardMaterial({color:0x222222,emissive:c,emissiveIntensity:i,roughness:.6});
 const ft=cv2(256,256,(q,w,h)=>{q.fillStyle='#8c96a1';q.fillRect(0,0,w,h);for(let i=0;i<2;i++)for(let j=0;j<2;j++){q.fillStyle='hsl(212,8%,'+(60+((i*7+j*3)%6))+'%)';q.fillRect(i*128+2,j*128+2,124,124)}for(let k=0;k<500;k++){q.fillStyle='rgba(60,70,80,'+(.05+rn()*.1)+')';q.fillRect(rn()*w,rn()*h,2,2)}});ft.repeat.set(RW/8,RD/8);
 pl(RW,RD,new T.MeshStandardMaterial({map:ft,roughness:.5,metalness:.05}),cx,FY,cz,-PI/2);
 const ct=cv2(256,256,(q,w,h)=>{q.fillStyle='#e9ebee';q.fillRect(0,0,w,h);q.strokeStyle='#c2c7ce';q.lineWidth=6;q.strokeRect(0,0,w,h);q.fillStyle='rgba(120,128,138,.35)';for(let i=0;i<16;i++)for(let j=0;j<16;j++)q.fillRect(14+i*15,14+j*15,2,2)});ct.repeat.set(RW/6,RD/6);
 pl(RW,RD,new T.MeshStandardMaterial({map:ct,roughness:.9}),cx,CY,cz,PI/2);
 const wt=()=>cv2(512,512,(q,w,h)=>{const gd=q.createLinearGradient(0,0,0,h*.62);gd.addColorStop(0,'#eef1f4');gd.addColorStop(1,'#dce3ea');q.fillStyle=gd;q.fillRect(0,0,w,h*.62);q.fillStyle='#9fb7cf';q.fillRect(0,h*.62,w,h*.38);q.fillStyle='#f4f6f8';q.fillRect(0,h*.62-5,w,8);q.fillStyle='rgba(0,0,0,.08)';q.fillRect(0,h*.62+3,w,4)});
 const wm=(w)=>{const t=wt();t.repeat.set(w/16,1);return new T.MeshStandardMaterial({map:t,roughness:.9})};
 pl(RW,RH,wm(RW),cx,cy,Z0);pl(RW,RH,wm(RW),cx,cy,Z1,0,PI);pl(RD,RH,wm(RD),X0,cy,cz,0,PI/2);pl(RD,RH,wm(RD),X1,cy,cz,0,-PI/2);
 const bb=M(0x2b2f36,.2,.7);box(g,RW,.6,.15,bb,cx,FY+.3,Z0+.08);box(g,RW,.6,.15,bb,cx,FY+.3,Z1-.08);box(g,.15,.6,RD,bb,X0+.08,FY+.3,cz);box(g,.15,.6,RD,bb,X1-.08,FY+.3,cz);
 for(let i=0;i<4;i++)for(let j=0;j<3;j++){const x=X0+(i+.5)*RW/4,z=Z0+(j+.5)*RD/3;box(g,10,.25,3.2,M(0xdedede,.3,.5),x,CY-.13,z);box(g,9.4,.05,2.6,emi(0xfff6e0,2.2),x,CY-.27,z)}
 box(g,2,.6,1.6,M(0xe6e6e6,.3,.5),1.4,CY-1.2,-5);cyl(g,.3,.4,blk,1.4,CY-1.2,-5.9).rotation.x=PI/2;cyl(g,.1,1,steel,1.4,CY-.55,-5);
 // whiteboard
 const wbT=cv2(1024,384,(q,w,h)=>{q.fillStyle='#fbfbfb';q.fillRect(0,0,w,h);q.fillStyle='#1c3f94';q.font='bold 46px sans-serif';q.textAlign='left';q.fillText('LAB 101 — BUILD A PC',36,64);q.fillStyle='#222';q.font='30px sans-serif';
  ['1. Install the CPU and cooler','2. Seat the RAM sticks','3. Mount the graphics card','4. Connect the power cables','5. Plug in monitor, keyboard, mouse'].forEach((t,i)=>q.fillText(t,36,130+i*48));
  q.strokeStyle='#d33';q.lineWidth=5;[['CPU',640],['RAM',720],['GPU',800],['PSU',880]].forEach(([t,x])=>{q.strokeRect(x,110,70,46);q.fillStyle='#d33';q.font='bold 24px sans-serif';q.fillText(t,x+10,142);q.beginPath();q.moveTo(x+35,156);q.lineTo(x+35,206);q.stroke()});
  q.strokeStyle='#2a7a3a';q.strokeRect(640,206,310,60);q.fillStyle='#2a7a3a';q.font='bold 26px sans-serif';q.fillText('MOTHERBOARD',690,244);q.strokeStyle='#1c3f94';q.beginPath();q.moveTo(36,330);q.lineTo(980,330);q.stroke();q.fillStyle='#1c3f94';q.font='24px sans-serif';q.fillText('Hint: click and drag parts into the glowing slots',36,366)});
 box(g,26,9.4,.25,M(0xaab0b8,.8,.35),1.4,2.5,Z0+.13);pl(25,8.6,new T.MeshStandardMaterial({map:wbT,roughness:.3}),1.4,2.5,Z0+.27);box(g,22,.3,.6,M(0x9aa0a8,.8,.35),1.4,-2.4,Z0+.5);
 [[-4,0xd33],[-3.2,0x1c3f94],[-2.4,0x2a7a3a]].forEach(([x,c])=>cyl(g,.1,1,M(c,.2,.5),x,-2.2,Z0+.55).rotation.z=PI/2);box(g,1.3,.3,.5,M(0x3a3d44,.3,.6),3,-2.2,Z0+.55);
 // clock, posters, bulletin board
 const ck=cv2(256,256,(q,w,h)=>{q.fillStyle='#fff';q.beginPath();q.arc(128,128,120,0,7);q.fill();q.strokeStyle='#222';q.lineWidth=6;q.stroke();q.lineWidth=4;for(let i=0;i<12;i++){const a=i*PI/6;q.beginPath();q.moveTo(128+Math.sin(a)*100,128-Math.cos(a)*100);q.lineTo(128+Math.sin(a)*112,128-Math.cos(a)*112);q.stroke()}q.lineWidth=8;q.beginPath();q.moveTo(128,128);q.lineTo(128+Math.sin(5*PI/6*0+(-.9))*70,128-Math.cos(-.9)*70);q.stroke();q.lineWidth=5;q.beginPath();q.moveTo(128,128);q.lineTo(128+Math.sin(2.1)*95,128-Math.cos(2.1)*95);q.stroke()});
 pl(4,4,new T.MeshStandardMaterial({map:ck,roughness:.4}),23,8.5,Z0+.06);
 const po=(t,ls,x,y,col)=>{const m=new T.MeshStandardMaterial({map:cv2(256,384,(q,w,h)=>{q.fillStyle=col;q.fillRect(0,0,w,h);q.fillStyle='#fff';q.fillRect(10,10,w-20,h-20);q.fillStyle=col;q.font='bold 26px sans-serif';q.textAlign='center';q.fillText(t,w/2,60);q.fillStyle='#222';q.font='20px sans-serif';q.textAlign='left';ls.forEach((l,i)=>q.fillText(l,24,120+i*36))}),roughness:.7});pl(4.6,6.9,m,x,y,Z0+.06)};
 po('PARTS OF A PC',['CPU – the brain','RAM – short memory','GPU – graphics','PSU – power','HDD – storage','Motherboard – hub'],-20,2.5,'#1c3f94');
 po('PORTS',['PS/2 – kb & mouse','USB – devices','VGA – old video','HDMI – video+sound','Ethernet – network','Audio – jacks'],-13.5,2.5,'#a33');
 po('LAB RULES',['No food or drinks','Power off before opening','Cables: plug straight in','Ask before unplugging','Log out when done','Keep it tidy'],21,-.5,'#2a7a3a');
 box(g,10,6,.2,M(0x9a6b3d,.1,.8),-30.5,3,Z0+.12);[[-33,5.5],[-31,2.5],[-28.5,4.3],[-29.8,1.5]].forEach(([x,y],i)=>pl(2.2,2.6,M([0xfff2a8,0xbfe3ff,0xffc4d6,0xd2f5c4][i],0,.9),x+2,y,Z0+.25));
 // windows with half-raised blinds (left wall)
 const bl=cv2(128,256,(q,w,h)=>{const gd=q.createLinearGradient(0,0,0,h);gd.addColorStop(0,'#d6ecff');gd.addColorStop(1,'#ffffff');q.fillStyle=gd;q.fillRect(0,0,w,h);for(let y=0;y<h*.55;y+=9){q.fillStyle='#c9ced6';q.fillRect(0,y,w,6);q.fillStyle='#9ea5af';q.fillRect(0,y+6,w,2)}});
 [-12,-3,6,15].forEach(z=>{box(g,.3,9.8,.35,M(0xf0f0f0,.1,.6),X0+.15,1.5,z-2.9);box(g,.3,9.8,.35,M(0xf0f0f0,.1,.6),X0+.15,1.5,z+2.9);box(g,.3,.35,6.1,M(0xf0f0f0,.1,.6),X0+.15,6.4,z);box(g,.3,.35,6.1,M(0xf0f0f0,.1,.6),X0+.15,-3.4,z);
  pl(5.6,9.2,emi(0xdff1ff,1.1),X0+.1,1.5,z,0,PI/2);pl(5.6,9.2,new T.MeshStandardMaterial({map:bl,roughness:.8,transparent:true}),X0+.22,1.5,z,0,PI/2)});
 // door + cabinet + props (right wall)
 box(g,.3,21,9,M(0x8b6a43,.1,.7),X1-.15,FY+10.5,-4);pl(3,8,emi(0xdff1ff,.9),X1-.31,FY+14,-4,0,-PI/2);box(g,.15,.4,1.4,steel,X1-.4,FY+10.5,-1);
 pl(5,1.2,new T.MeshStandardMaterial({map:cv2(256,64,(q,w,h)=>{q.fillStyle='#1c3f94';q.fillRect(0,0,w,h);q.fillStyle='#fff';q.font='bold 36px sans-serif';q.textAlign='center';q.fillText('LAB 101',w/2,44)}),roughness:.5}),X1-.2,FY+23,-4,0,-PI/2);
 box(g,4,16,10,M(0x3a3d44,.3,.6),X1-2.2,FY+8,14);[-1,1].forEach(k=>{box(g,.1,14,4.6,M(0x4a4d55,.3,.6),X1-.15,FY+8,14+k*2.4);box(g,.15,.8,.2,steel,X1-.1,FY+8,14+k*.4)});
 if(!clean)[[-3,2],[-1,1.4],[1,2.4]].forEach(([dz,h],i)=>box(g,2.4,h,2.4,M([0xb33,0x2a7a3a,0x1c3f94][i],0,.8),X1-2,FY+16+h/2,14+dz*1.4));
 cyl(g,.5,2.2,M(0xc0261f,.3,.5),X1-.9,FY+5.5,-12);if(!clean)cyl(g,.9,2.6,blk,X1-1.4,FY+1.3,6);
 // desks with computers + chairs
 if(!clean)[[-27,-8,1],[-27,10,1],[29.5,-4,-1],[29.5,13.5,-1]].forEach(([x,z,k],i)=>{const d=SideDesk(i);d.position.set(x,-2.33,z);d.rotation.y=k*PI/2;g.add(d)});
 if(!clean){const mc=Chair();mc.position.set(.9,FY,6.4);mc.rotation.y=.15;g.add(mc)}
 labExtra(g,{X0,X1,Z0,Z1,FY,CY,pl,emi,rn,clean});
 return g}

export { Case, Board, CPU, Cooler, RAM, GPU, PSU, HDD, NVMe, SSD, Slim, Keyboard, Mouse, Port, M, Plug, HdmiPlug, AcPlug, WallPlug, Outlet, Desk, Strip, Lab, rrp, ring, slab, body, Ci, Rr, steel, blk, gold };
// also used by build3d/item-models.js (the turnable models in Games 1 and 2)
export { fan, Full, VgaPlug, Ps2Plug, box, cyl, st, tex, tbl, Pg, xm, pad, dots, glow, dark, hs, cu };
