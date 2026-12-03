/* ═══════════════════════════════════════════════════════════════════════════════
   R·VISION — LES DOUZE COUPES DU TOURNOI
   Une coupe par mois, chacune unique : silhouette, matières, ornements et effets propres.
   Tout est construit par le code (aucun modèle externe) : profils tournés lissés, feuilles et pétales
   en surfaces paramétriques ciselées, pierres taillées à facettes, gravures dessinées sur toile.

   makeCup(mois, {annee, px, fx}) → THREE.Group
     · userData.tick(t, dt)  anime les effets (à appeler à chaque image)
     · userData.h            hauteur totale (le socle est posé en y = 0)
     · userData.info         {m, n (nom), d (description), mat (matières)}
     px : uniforme {value} = hauteur de l'écran en pixels / (2·tan(fov/2)) — taille des particules
     fx : 0 = aucun effet (coupe immobile), 1 = effets réduits (étagère), 2 = effets complets (cérémonie, atelier)
   Utilisé par outils/coupes.html (atelier de validation) puis par bibliotheque.html.
   ═══════════════════════════════════════════════════════════════════════════════ */
import * as THREE from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';

const PI=Math.PI,TAU=PI*2,V2=(x,y)=>new THREE.Vector2(x,y),V3=(x,y,z)=>new THREE.Vector3(x,y,z);
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x)),smooth=t=>{t=clamp(t,0,1);return t*t*(3-2*t);};
function rng(seed){let a=seed|0;return()=>{a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296;};}
export const MOIS=['janvier','février','mars','avril','mai','juin','juillet','août','septembre','octobre','novembre','décembre'];

/* ─────────────── matières ─────────────── */
const M={};
function mats(){
  if(M.ok)return M;M.ok=1;
  const metal=(c,r,o)=>new THREE.MeshPhysicalMaterial(Object.assign({color:c,metalness:1,roughness:r,envMapIntensity:1.35,clearcoat:.35,clearcoatRoughness:.15},o||{}));
  M.metal=metal;
  M.gold=metal(0xf0c062,.2);M.goldSat=metal(0xe2b25a,.38,{clearcoat:0});M.goldOld=metal(0xc9973f,.3);
  M.roseGold=metal(0xf2b096,.2);M.silver=metal(0xf1f3f6,.14);M.silverSat=metal(0xd8dde3,.34,{clearcoat:0});
  M.platinum=metal(0xdfe3e8,.18);M.whiteGold=metal(0xf4ecda,.17);
  M.bronze=metal(0xd8a06a,.2,{clearcoat:.3,clearcoatRoughness:.1,envMapIntensity:1.8});M.bronzeDark=metal(0x8a5a34,.3,{clearcoat:.7,clearcoatRoughness:.16,envMapIntensity:1.6});
  M.copper=metal(0xe0805a,.24);M.verdigris=new THREE.MeshPhysicalMaterial({color:0x4f8f7c,metalness:.35,roughness:.55,clearcoat:.2});
  M.ebony=new THREE.MeshPhysicalMaterial({color:0x221a14,roughness:.4,clearcoat:.5,clearcoatRoughness:.3,envMapIntensity:.6,map:woodTex()});
  M.marbleNoir=new THREE.MeshPhysicalMaterial({color:0xffffff,roughness:.18,clearcoat:1,clearcoatRoughness:.04,map:marbleTex('#0d0d12','#c9b58a')});
  M.marbleBlanc=new THREE.MeshPhysicalMaterial({color:0xffffff,roughness:.16,clearcoat:1,clearcoatRoughness:.04,map:marbleTex('#ece9e3','#9a9590')});
  M.lapis=new THREE.MeshPhysicalMaterial({color:0xffffff,roughness:.22,clearcoat:1,clearcoatRoughness:.05,map:marbleTex('#14245e','#d8b45a',1)});
  M.malachite=new THREE.MeshPhysicalMaterial({color:0xffffff,roughness:.2,clearcoat:1,clearcoatRoughness:.05,map:bandsTex()});
  M.porcelain=new THREE.MeshPhysicalMaterial({color:0xf7f4ef,roughness:.12,clearcoat:1,clearcoatRoughness:.03,sheen:.4,sheenColor:new THREE.Color(0xffe6ee)});
  M.pearl=new THREE.MeshPhysicalMaterial({color:0xf7efe6,roughness:.2,iridescence:1,iridescenceIOR:1.7,iridescenceThicknessRange:[220,640],clearcoat:1,clearcoatRoughness:.06,sheen:.6,sheenColor:new THREE.Color(0xffd9f0)});
  M.nacre=new THREE.MeshPhysicalMaterial({color:0xe8eef0,metalness:.15,roughness:.16,iridescence:1,iridescenceIOR:1.9,iridescenceThicknessRange:[160,820],clearcoat:1,clearcoatRoughness:.04,side:THREE.DoubleSide});
  M.enamel=(c,o)=>new THREE.MeshPhysicalMaterial(Object.assign({color:c,roughness:.22,clearcoat:1,clearcoatRoughness:.04},o||{}));
  M.gem=(c,att,ior,o)=>new THREE.MeshPhysicalMaterial(Object.assign({color:c,metalness:0,roughness:.02,transmission:.72,thickness:.25,ior:ior||1.77,emissive:new THREE.Color(att).multiplyScalar(.35),
    attenuationColor:new THREE.Color(att),attenuationDistance:.12,specularIntensity:1,specularColor:new THREE.Color(0xffffff),envMapIntensity:2.2,dispersion:3,flatShading:true},o||{}));
  M.ice=new THREE.MeshPhysicalMaterial({color:0xeaf6ff,metalness:0,roughness:.06,transmission:1,thickness:.5,ior:1.31,attenuationColor:new THREE.Color(0x9fd4ff),attenuationDistance:.55,
    specularIntensity:1,envMapIntensity:2,iridescence:.35,iridescenceIOR:1.3,iridescenceThicknessRange:[300,700],dispersion:2});
  M.amber=new THREE.MeshPhysicalMaterial({color:0xffc06a,metalness:0,roughness:.06,transmission:1,thickness:.35,ior:1.54,attenuationColor:new THREE.Color(0xc65a08),attenuationDistance:.09,
    specularIntensity:1,envMapIntensity:1.8,clearcoat:1,clearcoatRoughness:.02,emissive:0x5a1e00,emissiveIntensity:.6});
  return M;
}
/* copie d'une matière avec ciselure (relief) et éventuellement une gravure */
function chased(base,bump,scale){const m=base.clone();m.bumpMap=bump;m.bumpScale=scale===undefined?1.2:scale;return m;}

/* ─────────────── toiles générées ─────────────── */
const TX={};
function canvasTex(W,H,draw,srgb){const c=document.createElement('canvas');c.width=W;c.height=H;draw(c.getContext('2d'),W,H);const t=new THREE.CanvasTexture(c);
  if(srgb!==false)t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=8;t.wrapS=t.wrapT=THREE.RepeatWrapping;return t;}
function woodTex(){return TX.wood||(TX.wood=canvasTex(512,512,(c,W,H)=>{c.fillStyle='#2a1d15';c.fillRect(0,0,W,H);const r=rng(7);
  for(let i=0;i<160;i++){c.strokeStyle='rgba('+(20+r()*40|0)+','+(12+r()*25|0)+','+(8+r()*16|0)+','+(.25+r()*.4)+')';c.lineWidth=1+r()*3;c.beginPath();let x=r()*W;c.moveTo(x,0);
    for(let y=0;y<=H;y+=16){x+=Math.sin(y*.02+i)*1.2+(r()-.5)*1.5;c.lineTo(x,y);}c.stroke();}}));}
function marbleTex(bg,vein,flecks){const k='m'+bg+vein;return TX[k]||(TX[k]=canvasTex(1024,512,(c,W,H)=>{c.fillStyle=bg;c.fillRect(0,0,W,H);const r=rng(bg.length*31+3);
  for(let i=0;i<26;i++){c.strokeStyle=vein;c.globalAlpha=.08+r()*.35;c.lineWidth=.6+r()*2.6;c.beginPath();let x=r()*W,y=r()*H,a=r()*TAU;c.moveTo(x,y);
    for(let s=0;s<90;s++){a+=(r()-.5)*.5;x+=Math.cos(a)*9;y+=Math.sin(a)*5;c.lineTo(x,y);}c.stroke();}
  if(flecks){c.globalAlpha=1;for(let i=0;i<900;i++){c.fillStyle='rgba(235,200,110,'+(.3+r()*.7)+')';c.fillRect(r()*W,r()*H,1+r()*1.5,1+r()*1.5);}}c.globalAlpha=1;}));}
function bandsTex(){return TX.mala||(TX.mala=canvasTex(1024,512,(c,W,H)=>{for(let x=0;x<W;x+=2){const v=.5+.5*Math.sin(x*.045+Math.sin(x*.013)*3);c.fillStyle='rgb('+(10+v*30|0)+','+(70+v*90|0)+','+(45+v*55|0)+')';c.fillRect(x,0,2,H);}}));}
/* relief de nervures pour les feuilles : u en travers (0..1), v le long (0..1) */
function veinTex(kind){const k='vein'+kind;return TX[k]||(TX[k]=canvasTex(256,512,(c,W,H)=>{c.fillStyle='#808080';c.fillRect(0,0,W,H);
  c.strokeStyle='#ffffff';c.lineCap='round';c.lineWidth=7;c.beginPath();c.moveTo(W/2,H);c.lineTo(W/2,0);c.stroke();
  const n=kind==='oak'?6:kind==='grain'?0:8;
  for(let i=1;i<=n;i++){const y=H*(1-i/(n+1.2));for(const s of [-1,1]){c.lineWidth=3.2;c.beginPath();c.moveTo(W/2,y+30);c.quadraticCurveTo(W/2+s*W*.22,y+10,W/2+s*W*.46,y-26);c.stroke();}}
  c.globalAlpha=.25;for(let i=0;i<500;i++){c.fillStyle=Math.random()<.5?'#5a5a5a':'#a0a0a0';c.fillRect(Math.random()*W,Math.random()*H,2,2);}c.globalAlpha=1;},false));}
/* gravure circulaire : texte et ornements, pour un bandeau de vasque (u autour, v en hauteur) */
function bandTex(text,orn,colBg,colInk){const k='band'+text+colBg+colInk+orn;if(TX[k])return TX[k];
  const draw=(c,W,H,bump)=>{c.fillStyle=bump?'#7a7a7a':colBg;c.fillRect(0,0,W,H);c.textAlign='center';c.textBaseline='middle';
    const ink=bump?'#ffffff':colInk;c.fillStyle=ink;c.strokeStyle=ink;
    c.lineWidth=5;c.beginPath();c.moveTo(0,12);c.lineTo(W,12);c.moveTo(0,H-12);c.lineTo(W,H-12);c.stroke();
    c.lineWidth=2;c.beginPath();c.moveTo(0,24);c.lineTo(W,24);c.moveTo(0,H-24);c.lineTo(W,H-24);c.stroke();
    c.font='700 '+(H*.36|0)+'px Cinzel, "Trajan Pro", "Times New Roman", serif';
    for(let i=0;i<2;i++){const x=W*(.25+i*.5);c.fillText(text,x,H/2+3);
      const ox=W*(i*.5);drawOrn(c,orn,ox,H/2,H*.28,ink);}};
  const W=2048,H=200;
  TX[k]={map:canvasTex(W,H,(c)=>draw(c,W,H,false)),bump:canvasTex(W,H,(c)=>draw(c,W,H,true),false)};
  TX[k].map.wrapT=TX[k].bump.wrapT=THREE.ClampToEdgeWrapping;return TX[k];}
function drawOrn(c,orn,x,y,s,ink){c.save();c.translate(x,y);c.fillStyle=ink;c.strokeStyle=ink;
  if(orn==='star'){c.beginPath();for(let i=0;i<16;i++){const a=i/16*TAU,r=i%2?s*.35:s;c.lineTo(Math.sin(a)*r,-Math.cos(a)*r);}c.closePath();c.fill();}
  else if(orn==='leaf'){for(const sx of [-1,1]){c.beginPath();c.ellipse(sx*s*.55,0,s*.6,s*.26,sx*.35,0,TAU);c.fill();}c.beginPath();c.arc(0,0,s*.18,0,TAU);c.fill();}
  else if(orn==='flake'){c.lineWidth=4;for(let i=0;i<6;i++){c.save();c.rotate(i/6*TAU);c.beginPath();c.moveTo(0,0);c.lineTo(0,-s);c.moveTo(0,-s*.55);c.lineTo(-s*.22,-s*.78);c.moveTo(0,-s*.55);c.lineTo(s*.22,-s*.78);c.stroke();c.restore();}}
  else if(orn==='wave'){c.lineWidth=5;c.beginPath();for(let i=-4;i<=4;i++){const xx=i*s*.4;c.moveTo(xx-s*.2,0);c.quadraticCurveTo(xx,-s*.5,xx+s*.2,0);}c.stroke();}
  else if(orn==='sun'){c.beginPath();c.arc(0,0,s*.38,0,TAU);c.fill();c.lineWidth=4;for(let i=0;i<12;i++){c.save();c.rotate(i/12*TAU);c.beginPath();c.moveTo(0,-s*.5);c.lineTo(0,-s*(i%2?.8:1.05));c.stroke();c.restore();}}
  else if(orn==='flower'){for(let i=0;i<5;i++){c.save();c.rotate(i/5*TAU);c.beginPath();c.ellipse(0,-s*.48,s*.24,s*.42,0,0,TAU);c.fill();c.restore();}}
  else{c.beginPath();c.moveTo(0,-s);c.lineTo(s*.6,0);c.lineTo(0,s);c.lineTo(-s*.6,0);c.closePath();c.fill();}
  c.restore();}
/* plaque gravée du socle */
function plaqueTex(l1,l2,metal){const k='pl'+l1+l2+metal;if(TX[k])return TX[k];
  const W=1024,H=300,draw=(c,bump)=>{const g=c.createLinearGradient(0,0,0,H);
    if(bump){c.fillStyle='#ffffff';c.fillRect(0,0,W,H);}else{const cs=metal==='silver'?['#f4f6f8','#a9b1ba','#e8ecf0']:['#f6dc96','#b8863a','#f0cc7a'];g.addColorStop(0,cs[0]);g.addColorStop(.5,cs[1]);g.addColorStop(1,cs[2]);c.fillStyle=g;c.fillRect(0,0,W,H);}
    const ink=bump?'#303030':(metal==='silver'?'#2a2f36':'#3a2408');c.strokeStyle=ink;c.fillStyle=ink;c.lineWidth=6;c.strokeRect(16,16,W-32,H-32);c.lineWidth=2;c.strokeRect(30,30,W-60,H-60);
    c.textAlign='center';c.textBaseline='middle';c.font='700 92px Cinzel, "Times New Roman", serif';c.fillText(l1,W/2,H*.42);
    c.font='600 44px Cinzel, "Times New Roman", serif';c.fillText(l2,W/2,H*.74);};
  TX[k]={map:canvasTex(W,H,c=>draw(c,false)),bump:canvasTex(W,H,c=>draw(c,true),false)};return TX[k];}
/* sprites */
function dotTex(){return TX.dot||(TX.dot=canvasTex(128,128,(c,W)=>{const g=c.createRadialGradient(W/2,W/2,0,W/2,W/2,W/2);g.addColorStop(0,'rgba(255,255,255,1)');g.addColorStop(.18,'rgba(255,255,255,.85)');g.addColorStop(.45,'rgba(255,255,255,.18)');g.addColorStop(1,'rgba(255,255,255,0)');c.fillStyle=g;c.fillRect(0,0,W,W);}));}
function glowTex(){return TX.glow||(TX.glow=canvasTex(256,256,(c,W)=>{const g=c.createRadialGradient(W/2,W/2,0,W/2,W/2,W/2);g.addColorStop(0,'rgba(255,255,255,.9)');g.addColorStop(.25,'rgba(255,255,255,.35)');g.addColorStop(.6,'rgba(255,255,255,.07)');g.addColorStop(1,'rgba(255,255,255,0)');c.fillStyle=g;c.fillRect(0,0,W,W);}));}
function flareTex(){return TX.flare||(TX.flare=canvasTex(256,256,(c,W)=>{c.translate(W/2,W/2);c.globalCompositeOperation='lighter';
  for(const [a,l,w] of [[0,1,.035],[PI/2,1,.035],[PI/4,.55,.02],[-PI/4,.55,.02]]){c.save();c.rotate(a);const g=c.createLinearGradient(-W/2*l,0,W/2*l,0);g.addColorStop(0,'rgba(255,255,255,0)');g.addColorStop(.5,'rgba(255,255,255,1)');g.addColorStop(1,'rgba(255,255,255,0)');c.fillStyle=g;c.beginPath();c.ellipse(0,0,W/2*l,W*w,0,0,TAU);c.fill();c.restore();}
  const g=c.createRadialGradient(0,0,0,0,0,W*.18);g.addColorStop(0,'rgba(255,255,255,1)');g.addColorStop(1,'rgba(255,255,255,0)');c.fillStyle=g;c.fillRect(-W/2,-W/2,W,W);}));}
function flakeTex(){return TX.flake||(TX.flake=canvasTex(128,128,(c,W)=>{c.translate(W/2,W/2);c.strokeStyle='#fff';c.lineCap='round';c.shadowColor='#fff';c.shadowBlur=6;
  for(let i=0;i<6;i++){c.save();c.rotate(i/6*TAU);c.lineWidth=4;c.beginPath();c.moveTo(0,0);c.lineTo(0,-50);c.stroke();c.lineWidth=3;
    for(const d of [.35,.6]){c.beginPath();c.moveTo(0,-50*d);c.lineTo(-13*(1-d*.5),-50*d-12);c.moveTo(0,-50*d);c.lineTo(13*(1-d*.5),-50*d-12);c.stroke();}c.restore();}}));}
function rayTex(){return TX.ray||(TX.ray=canvasTex(64,256,(c,W,H)=>{const g=c.createLinearGradient(0,H,0,0);g.addColorStop(0,'rgba(255,255,255,.9)');g.addColorStop(1,'rgba(255,255,255,0)');c.fillStyle=g;c.fillRect(0,0,W,H);
  const h=c.createLinearGradient(0,0,W,0);h.addColorStop(0,'rgba(0,0,0,1)');h.addColorStop(.5,'rgba(0,0,0,0)');h.addColorStop(1,'rgba(0,0,0,1)');c.globalCompositeOperation='destination-out';c.fillStyle=h;c.fillRect(0,0,W,H);}));}

/* ─────────────── géométrie ─────────────── */
/* profil tourné : [[r,y],…] ; un 3ᵉ élément 'c' marque un angle vif (sinon la courbe est lissée) */
function profile(spec,dens){
  const runs=[];let cur=[];
  spec.forEach((p,i)=>{cur.push(V2(p[0],p[1]));if(p[2]==='c'&&i>0&&i<spec.length-1){runs.push(cur);cur=[V2(p[0],p[1])];}});runs.push(cur);
  const out=[];
  runs.forEach((r,ri)=>{let pts;if(r.length<3)pts=r;else{const cv=new THREE.SplineCurve(r);pts=cv.getSpacedPoints(Math.max(6,Math.round(cv.getLength()*(dens||260))));}
    pts.forEach((p,i)=>{if(ri>0&&i===0)return;out.push(V2(Math.max(0,p.x),p.y));});});
  return out;}
function latheG(spec,seg,dens){return new THREE.LatheGeometry(profile(spec,dens),seg||128);}
const mesh=(g,m)=>new THREE.Mesh(g,m);
const lathe=(spec,m,seg,dens)=>mesh(latheG(spec,seg,dens),m);
const G=(...ch)=>{const g=new THREE.Group();ch.forEach(c=>c&&g.add(c));return g;};
const at=(o,x,y,z)=>{o.position.set(x,y,z);return o;};
function tubeG(pts,r,seg,rs,taper){const cv=new THREE.CatmullRomCurve3(pts.map(p=>V3(p[0],p[1],p[2])),false,'centripetal');const g=new THREE.TubeGeometry(cv,seg||64,r,rs||12,false);
  if(taper){const p=g.attributes.position,n=(rs||12)+1,segs=seg||64,fr=cv.computeFrenetFrames(segs,false);
    for(let i=0;i<=segs;i++){const c=cv.getPointAt(i/segs),k=taper(i/segs);for(let j=0;j<n;j++){const idx=i*n+j;const v=V3(p.getX(idx),p.getY(idx),p.getZ(idx)).sub(c).multiplyScalar(k).add(c);p.setXYZ(idx,v.x,v.y,v.z);}}
    g.computeVertexNormals();}
  return g;}
const tube=(pts,r,m,seg,rs,taper)=>mesh(tubeG(pts,r,seg,rs,taper),m);
/* surface paramétrique fn(u,v) → [x,y,z], u et v dans [0,1] */
function surfG(nu,nv,fn){const pos=[],uv=[],idx=[];
  for(let j=0;j<=nv;j++)for(let i=0;i<=nu;i++){const u=i/nu,v=j/nv,p=fn(u,v);pos.push(p[0],p[1],p[2]);uv.push(u,v);}
  for(let j=0;j<nv;j++)for(let i=0;i<nu;i++){const a=j*(nu+1)+i,b=a+1,c=a+nu+1,d=c+1;idx.push(a,b,d,a,d,c);}
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));g.setIndex(idx);g.computeVertexNormals();return g;}
/* feuille : w(v) = demi-largeur relative le long de la feuille ; elle se creuse (fold), se recourbe (curl), ondule (wave).
   La feuille pousse le long de +y, face vers +z. On l'épaissit en doublant la surface. */
function leafG(o){
  const L=o.L||1,W=o.W||.4,w=o.w||(v=>Math.pow(Math.sin(PI*Math.min(1,v)),.75)),fold=o.fold===undefined?.35:o.fold,curl=o.curl===undefined?.25:o.curl,wave=o.wave||0,th=o.th||.012;
  const f=(u,v,side)=>{const s=u*2-1,hw=W*w(v)*L,x=s*hw;let z=-fold*s*s*hw+curl*L*v*v+wave*L*.05*Math.sin(v*18+s*3)*Math.abs(s);let y=v*L;
    if(o.notch)y-=o.notch*L*Math.exp(-s*s*40)*Math.pow(v,8);
    return [x,y,z+side*th*L*(1-v*.7)*(1-Math.abs(s)*.8)];};
  const a=surfG(o.nu||16,o.nv||40,(u,v)=>f(u,v,1)),b=surfG(o.nu||16,o.nv||40,(u,v)=>f(1-u,v,-1));
  return mergeGeometries([a,b]);}
/* feuille palmée (érable, vigne, lierre) : n lobes rayonnants fusionnés */
function palmG(o){const n=o.n||5,parts=[];
  for(let i=0;i<n;i++){const a=(i-(n-1)/2)*(o.spread||.62),len=(o.L||1)*(1-Math.abs(i-(n-1)/2)*(o.dec||.18));
    const g=leafG({L:len,W:o.W||.34,w:o.w,fold:o.fold===undefined?.2:o.fold,curl:o.curl===undefined?.12:o.curl,th:o.th||.012,nu:12,nv:26});g.rotateZ(-a);parts.push(g);}
  const m=mergeGeometries(parts);m.computeVertexNormals();return m;}
/* pierre taillée en brillant (facettes) */
function brilliantG(r,h,seg){const g=new THREE.LatheGeometry([V2(0,-h*.95),V2(r*.98,0),V2(r,h*.06),V2(r*.62,h*.42),V2(0,h*.42)],seg||16);const n=g.toNonIndexed();n.computeVertexNormals();return n;}
function cabochonG(r,h,sx){const g=new THREE.SphereGeometry(r,48,24,0,TAU,0,PI/2);g.scale(sx||1,h/r,1);return g;}
const octa=(r)=>{const g=new THREE.OctahedronGeometry(r,0);return g;};

/* ─────────────── effets ─────────────── */
/* particules : n points, spawn(p, init) les place, step(p, dt, t) les fait vivre ; p = {x,y,z,vx,vy,vz,age,life,s,a,r,vr,c} */
function particles(o){
  const n=o.n,geo=new THREE.BufferGeometry(),P=new Float32Array(n*3),S=new Float32Array(n),A=new Float32Array(n),R=new Float32Array(n),C=new Float32Array(n*3);
  geo.setAttribute('position',new THREE.BufferAttribute(P,3));geo.setAttribute('aS',new THREE.BufferAttribute(S,1));geo.setAttribute('aA',new THREE.BufferAttribute(A,1));
  geo.setAttribute('aR',new THREE.BufferAttribute(R,1));geo.setAttribute('aC',new THREE.BufferAttribute(C,3));
  const mat=new THREE.ShaderMaterial({transparent:true,depthWrite:false,blending:o.normal?THREE.NormalBlending:THREE.AdditiveBlending,
    uniforms:{uTex:{value:o.tex||dotTex()},uPx:o.px,uK:{value:1}},
    vertexShader:'attribute float aS,aA,aR;attribute vec3 aC;uniform float uPx,uK;varying float vA,vR;varying vec3 vC;void main(){vec4 mv=modelViewMatrix*vec4(position,1.);gl_Position=projectionMatrix*mv;gl_PointSize=max(1.,aS*uPx/-mv.z);vA=aA*uK;vR=aR;vC=aC;}',
    fragmentShader:'uniform sampler2D uTex;varying float vA,vR;varying vec3 vC;void main(){vec2 q=gl_PointCoord-.5;float c=cos(vR),s=sin(vR);q=mat2(c,-s,s,c)*q+.5;vec4 t=texture2D(uTex,q);if(t.a*vA<.004)discard;gl_FragColor=vec4(vC*t.rgb,t.a*vA);}'});
  const pts=new THREE.Points(geo,mat);pts.frustumCulled=false;pts.renderOrder=5;pts.userData.fxp=true;
  const L=[];for(let i=0;i<n;i++){const p={x:0,y:0,z:0,vx:0,vy:0,vz:0,age:0,life:1,s:.01,a:1,r:0,vr:0,c:new THREE.Color(1,1,1),i};o.spawn(p,true);L.push(p);}
  pts.userData.tick=(t,dt)=>{for(const p of L){p.age+=dt;if(p.age>=p.life){o.spawn(p,false);}o.step(p,dt,t);
      const k=p.i;P[k*3]=p.x;P[k*3+1]=p.y;P[k*3+2]=p.z;S[k]=p.s;R[k]=p.r;const f=p.age/p.life;A[k]=p.a*Math.min(1,f*6)*Math.min(1,(1-f)*4);C[k*3]=p.c.r;C[k*3+1]=p.c.g;C[k*3+2]=p.c.b;}
    geo.attributes.position.needsUpdate=geo.attributes.aS.needsUpdate=geo.attributes.aA.needsUpdate=geo.attributes.aR.needsUpdate=geo.attributes.aC.needsUpdate=true;};
  return pts;}
/* objets qui tombent en voletant (feuilles, pétales) : instances d'une même géométrie */
function flutter(o){
  const n=o.n,im=new THREE.InstancedMesh(o.geo,o.mat,n),L=[],m4=new THREE.Matrix4(),q=new THREE.Quaternion(),e=new THREE.Euler(),sc=V3(1,1,1),pos=V3(0,0,0),r=rng(o.seed||5);
  im.frustumCulled=false;im.instanceMatrix.setUsage(THREE.DynamicDrawUsage);im.userData.fxp=true;
  const spawn=(p,init)=>{const a=r()*TAU,R=(o.r0||.25)+r()*(o.r1||.35);p.x=Math.cos(a)*R;p.z=Math.sin(a)*R;p.y=(o.y1||1.4)+(init?-r()*((o.y1||1.4)-(o.y0||0)):r()*.3);
    p.ph=r()*TAU;p.sp=.6+r()*.8;p.rx=r()*TAU;p.ry=r()*TAU;p.rz=r()*TAU;p.s=(o.s||.05)*(.6+r()*.7);p.vy=-(o.vy||.09)*(.7+r()*.6);p.sw=(o.sw||.12)*(.6+r()*.8);p.a=a;p.R=R;
    if(o.col){im.setColorAt(p.i,o.col(r));if(im.instanceColor)im.instanceColor.needsUpdate=true;}};
  for(let i=0;i<n;i++){const p={i};spawn(p,true);L.push(p);}
  im.userData.tick=(t,dt)=>{for(const p of L){p.y+=p.vy*dt;p.a+=dt*(o.swirl||.25)/Math.max(.2,p.R);
      const x=Math.cos(p.a)*p.R+Math.sin(t*p.sp+p.ph)*p.sw,z=Math.sin(p.a)*p.R+Math.cos(t*p.sp*.8+p.ph)*p.sw*.6;
      p.rx+=dt*1.7*p.sp;p.rz+=dt*1.1*p.sp;e.set(p.rx,p.ry+t*.3,p.rz+Math.sin(t*2*p.sp+p.ph)*.6);q.setFromEuler(e);
      const fade=smooth((p.y-(o.y0||0))/.18)*smooth(((o.y1||1.4)+.25-p.y)/.25);sc.setScalar(p.s*Math.max(.001,fade));pos.set(x,p.y,z);m4.compose(pos,q,sc);im.setMatrixAt(p.i,m4);
      if(p.y<(o.y0||0)-.05)spawn(p,false);}
    im.instanceMatrix.needsUpdate=true;};
  return im;}
function glowSprite(col,size,op){const s=new THREE.Sprite(new THREE.SpriteMaterial({map:glowTex(),color:col,blending:THREE.AdditiveBlending,transparent:true,depthWrite:false,opacity:op===undefined?1:op}));s.scale.set(size,size,1);s.renderOrder=6;return s;}
function flareSprite(col,size){const s=new THREE.Sprite(new THREE.SpriteMaterial({map:flareTex(),color:col,blending:THREE.AdditiveBlending,transparent:true,depthWrite:false}));s.scale.set(size,size,1);s.renderOrder=7;return s;}

/* ─────────────── pièces communes ─────────────── */
/* socle : base à pans (n côtés) en pierre ou bois, filets de métal, plaque gravée sur la face avant */
function plinth(o){
  const g=G(),n=o.sides||8,r=o.r||.3,h=o.h||.13,R=r/Math.cos(PI/n);
  const body=mesh(new THREE.CylinderGeometry(R*.94,R,h,n,1),o.stone);body.rotation.y=PI/n;body.position.y=h/2;g.add(body);
  const cap=mesh(new THREE.CylinderGeometry(R*.86,R*.95,.018,n,1),o.trim);cap.rotation.y=PI/n;cap.position.y=h+.009;g.add(cap);
  const foot=mesh(new THREE.CylinderGeometry(R*1.02,R*1.05,.014,n,1),o.trim);foot.rotation.y=PI/n;foot.position.y=.007;g.add(foot);
  const pt=plaqueTex(o.l1,o.l2,o.plq||'gold'),pm=new THREE.MeshPhysicalMaterial({map:pt.map,bumpMap:pt.bump,bumpScale:2,metalness:1,roughness:.26,clearcoat:.5,color:0xffffff});
  if(n>12){/* socle rond : plaque cintrée qui épouse le tambour (légèrement conique : on suit la pente) */
    const span=.95,ph=Math.min(h*.58,R*span*.3),rm=R*.97,sl=R*.06/h;
    const cg=(r,hh,a)=>new THREE.CylinderGeometry(r-sl*hh/2,r+sl*hh/2,hh,48,1,true,-a/2,a);
    const pl=mesh(cg(rm+.0022,ph,span),pm);pl.position.y=h*.5;g.add(pl);
    const fr=mesh(cg(rm+.0009,ph+.014,span+.05),o.trim);fr.position.y=h*.5;g.add(fr);}
  else{const face=2*R*Math.sin(PI/n)*.97*.94,pw=face*.82,ph=Math.min(h*.62,pw*.29),apo=R*Math.cos(PI/n);
  const plq=mesh(new THREE.BoxGeometry(pw,ph,.006),[o.trim,o.trim,o.trim,o.trim,pm,o.trim]);
  const tilt=Math.atan2(R*.06*Math.cos(PI/n),h);plq.position.set(0,h*.5,apo*.97+.004);plq.rotation.x=-tilt;g.add(plq);}
  g.userData.top=h+.018;return g;}
/* bandeau gravé : une bague tournée qui épouse la vasque entre y0 et y1 (rayon fourni par fr(y)) */
function bandMesh(fr,y0,y1,tex,base,off){const pts=[];for(let i=0;i<=24;i++){const y=y0+(y1-y0)*i/24;pts.push(V2(fr(y)+(off||.0025),y));}
  const g=new THREE.LatheGeometry(pts,160);const m=base.clone();m.map=tex.map;m.bumpMap=tex.bump;m.bumpScale=3;m.color=new THREE.Color(0xffffff);
  /* l'uv de LatheGeometry : u autour, v le long du profil — la toile se pose telle quelle */
  return mesh(g,m);}
/* anneau (filet) */
const ring=(R,r,y,m,seg)=>{const t=mesh(new THREE.TorusGeometry(R,r,16,seg||160),m);t.rotation.x=PI/2;t.position.y=y;return t;};
/* rang de perles sur un cercle */
function beads(R,y,r,n,m){const g=new THREE.SphereGeometry(r,14,10),im=new THREE.InstancedMesh(g,m,n),m4=new THREE.Matrix4();
  for(let i=0;i<n;i++){const a=i/n*TAU;m4.makeTranslation(Math.cos(a)*R,y,Math.sin(a)*R);im.setMatrixAt(i,m4);}return im;}
/* oriente un objet : sa direction +y vers dir, son +z vers up autant que possible */
function orient(o,dir,up){const d=dir.clone().normalize(),z=(up||V3(0,0,1)).clone();const x=V3().crossVectors(d,z).normalize();const zz=V3().crossVectors(x,d).normalize();
  const m=new THREE.Matrix4().makeBasis(x,d,zz);o.quaternion.setFromRotationMatrix(m);return o;}
/* rayon de la vasque à la hauteur y (pour poser les ornements) : on lit le profil */
function radiusAt(spec){const P=profile(spec,400);return y=>{let best=null;for(let i=0;i<P.length-1;i++){const a=P[i],b=P[i+1];if((a.y-y)*(b.y-y)<=0&&a.y!==b.y){const k=(y-a.y)/(b.y-a.y),r=a.x+(b.x-a.x)*k;if(best===null||r>best)best=r;}}return best||0;};}

/* ═══════════════════════════════════════════════════════════════════════════════
   LES COUPES
   ═══════════════════════════════════════════════════════════════════════════════ */
const CUPS={};

/* ── NOVEMBRE · la Coupe du Chêne d'Ambre ──
   Un hanap couvert de bronze sombre rehaussé d'or : couronne de feuilles de chêne ciselées, anses en rameaux noueux
   chargés de glands, et sur la face un grand cabochon d'ambre où brûle une lumière d'automne prisonnière.
   Effets : feuilles de chêne dorées qui tombent en tournoyant, braises qui montent, l'ambre qui respire. */
CUPS[11]={n:'Coupe du Chêne d’Ambre',d:'Bronze sombre et or, calice de feuilles de chêne ciselées, anses en rameaux chargés de glands, et au cœur un cabochon d’ambre où brûle une lumière d’automne prisonnière.',mat:'bronze bruni · or · ambre',
build(g,o,fx,px){
  const B=mats(),top=o.top;
  const oakW=v=>{const base=Math.pow(Math.sin(PI*Math.min(1,v*.97+.03)),.65);return base*(.5+.5*Math.pow(Math.abs(Math.sin(v*PI*4.5+.35)),.5));};
  const oakG=leafG({L:1,W:.4,w:oakW,fold:.3,curl:-.12,th:.016,nu:18,nv:48});
  const leafM=chased(B.gold,veinTex('oak'),2.6);
  const acorn=(s,am)=>{const a=G();
    a.add(lathe([[0,0],[.5,.02],[.78,.2],[.86,.42],[.8,.52],[.5,.55],[0,.55]],chased(B.goldOld,acornTex(),3),48),
      lathe([[0,.38],[.62,.42],[.7,.7],[.6,1.05],[.38,1.32],[.12,1.48],[0,1.5]],am||B.bronze,48),
      at(mesh(new THREE.CylinderGeometry(.06,.09,.25,10),B.goldOld),0,-.1,0));a.scale.setScalar(s);return a;};
  /* pied : piédouche évasé à gradins, perlé d'or */
  const foot=[[0,top,'c'],[.17,top,'c'],[.175,top+.01],[.165,top+.024],[.13,top+.04],[.09,top+.06],[.06,top+.09],[.042,top+.12],[.036,top+.14,'c']];
  g.add(lathe(foot,B.bronzeDark));g.add(ring(.171,.005,top+.01,B.gold),beads(.142,top+.036,.006,44,B.gold));
  for(let i=0;i<8;i++){const a=i/8*TAU+PI/8,l=mesh(oakG,leafM);l.scale.setScalar(.085);l.position.set(Math.cos(a)*.05,top+.075,Math.sin(a)*.05);orient(l,V3(Math.cos(a)*.75,1,Math.sin(a)*.75),V3(Math.cos(a),-.3,Math.sin(a)));g.add(l);}
  /* nœud d'or serti de six ambres, tige */
  const kY=top+.17;
  g.add(lathe([[.03,top+.135],[.036,top+.14],[.06,kY-.012],[.066,kY],[.06,kY+.012],[.034,kY+.03],[.027,kY+.06],[.03,kY+.09],[.045,kY+.1],[0,kY+.1]],B.gold,96));
  const gm=B.amber.clone();gm.flatShading=true;const bg=brilliantG(.014,.016,12);
  for(let i=0;i<6;i++){const a=i/6*TAU+PI/2,gem=mesh(bg,gm);gem.position.set(Math.cos(a)*.063,kY,Math.sin(a)*.063);orient(gem,V3(Math.cos(a),0,Math.sin(a)),V3(0,1,0));g.add(gem);}
  /* vasque en tulipe élancée, lèvre légèrement évasée ; creuse */
  const y0=kY+.09,yR=y0+.4;
  const out=[[0,y0],[.05,y0+.008],[.1,y0+.04],[.145,y0+.1],[.172,y0+.17],[.183,y0+.24],[.186,y0+.31],[.192,yR-.03],[.205,yR-.004],[.21,yR],[.2,yR+.004],[.19,yR-.01],[.18,y0+.3],[.17,y0+.17],[.13,y0+.08],[.04,y0+.05],[0,y0+.048]];
  g.add(lathe(out,B.bronze,160));
  const fr=radiusAt(out.slice(0,10));
  g.add(ring(fr(yR-.006)+.003,.0055,yR-.006,B.gold),ring(fr(y0+.205)+.002,.0045,y0+.205,B.gold),ring(fr(y0+.315)+.002,.0045,y0+.315,B.gold));
  g.add(bandMesh(fr,y0+.215,y0+.305,bandTex('NOVEMBRE','leaf','#4a2d1a','#f6cf78'),B.bronze,.0032));
  /* calice de feuilles de chêne qui enserre le bas de la vasque */
  const R1=rng(11);
  for(let i=0;i<12;i++){const a=i/12*TAU+PI/12,yy=y0+.03+(i%2)*.01,l=mesh(oakG,leafM);l.scale.setScalar(i%2?.15:.18);
    const rr=fr(yy)+.012;l.position.set(Math.cos(a)*rr,yy,Math.sin(a)*rr);const n=V3(Math.cos(a),0,Math.sin(a));
    orient(l,V3(Math.cos(a)*.62,1,Math.sin(a)*.62),n);l.rotateY((R1()-.5)*.25);g.add(l);}
  /* couvercle en dôme, rosace de feuilles, gland d'ambre au sommet */
  const lt=yR+.006,lid=[[.218,lt,'c'],[.22,lt+.01],[.2,lt+.03],[.16,lt+.07],[.11,lt+.105],[.06,lt+.13],[.038,lt+.16],[.04,lt+.175],[0,lt+.178]];
  g.add(lathe(lid,B.bronze,160),ring(.216,.006,lt+.007,B.gold),beads(.176,lt+.05,.0052,52,B.gold));
  for(let i=0;i<8;i++){const a=i/8*TAU,l=mesh(oakG,leafM);l.scale.setScalar(.1);l.position.set(Math.cos(a)*.045,lt+.145,Math.sin(a)*.045);orient(l,V3(Math.cos(a),-.55,Math.sin(a)),V3(0,1,0));g.add(l);}
  const big=acorn(.075,B.amber);big.position.y=lt+.19;g.add(big);
  /* anses : rameaux noueux, de la panse jusqu'au-dessus de la lèvre, puis retour en volute */
  for(const s of [-1,1]){
    const pts=[[s*(fr(y0+.12)-.01),y0+.12,0],[s*.25,y0+.1,0],[s*.32,y0+.2,0],[s*.3,y0+.34,0],[s*.25,yR+.06,0],[s*.2,yR+.04,0],[s*.205,yR+.005,0]];
    g.add(tube(pts,.013,chased(B.gold,barkTex(),3),120,14,u=>.7+.5*Math.sin(u*PI)*(1-u*.2)+.1*Math.sin(u*46)));
    g.add(tube([[s*.315,y0+.26,0],[s*.37,y0+.3,.02],[s*.4,y0+.36,.035]],.0055,B.gold,24,8,u=>1-u*.7));
    const l1=mesh(oakG,leafM);l1.scale.setScalar(.11);l1.position.set(s*.4,y0+.36,.035);orient(l1,V3(s*.45,1,.2),V3(s,0,.5));g.add(l1);
    const l2=mesh(oakG,leafM);l2.scale.setScalar(.09);l2.position.set(s*.3,y0+.16,.0);orient(l2,V3(s,-.35,.45),V3(0,.3,1));g.add(l2);
    for(let j=0;j<2;j++){const ac=acorn(.034-j*.004);ac.position.set(s*(.305+j*.025),y0+.125-j*.012,.03-j*.02);orient(ac,V3(s*.25,-1,0),V3(0,0,1));g.add(ac);}}
  /* le grand cabochon d'ambre sur la face, serti d'or à griffes ; la lumière prisonnière respire */
  const cy=y0+.26,cab=G();cab.position.set(0,cy,fr(cy)+.002);g.add(cab);
  const am=mesh(cabochonG(.046,.03,1.25),B.amber);am.rotation.x=PI/2;cab.add(am);
  const bez=mesh(new THREE.TorusGeometry(.048,.006,12,64),B.gold);bez.scale.x=1.25;cab.add(bez);
  for(let i=0;i<8;i++){const a=i/8*TAU,cl=mesh(new THREE.SphereGeometry(.0065,10,8),B.gold);cl.position.set(Math.cos(a)*.057*1.25,Math.sin(a)*.057,.005);cab.add(cl);}
  const core=glowSprite(0xffa23a,.1,0);core.position.z=.01;cab.add(core);
  const h=lt+.19+.075*1.5;
  if(fx){
    const fl=flutter({n:fx>1?20:7,geo:oakG,mat:leafM,s:.06,r0:.1,r1:.38,y0:top,y1:h+.45,vy:.07,swirl:.2,sw:.1,seed:31});g.add(fl);
    const R=rng(41),em=particles({n:fx>1?90:30,px,spawn:(p,init)=>{const a=R()*TAU,rr=R()*.28;p.x=Math.cos(a)*rr;p.z=Math.sin(a)*rr;p.y=top+.05+R()*(init?h:.2);p.vx=(R()-.5)*.02;p.vz=(R()-.5)*.02;p.vy=.05+R()*.07;
      p.life=2.5+R()*3.5;p.age=init?R()*p.life:0;p.s=.005+R()*.01;p.a=.5+R()*.5;p.c.setHSL(.06+R()*.05,1,.55+R()*.2);},
      step:(p,dt,t)=>{p.x+=p.vx*dt+Math.sin(t*1.3+p.i)*.0006;p.y+=p.vy*dt;p.z+=p.vz*dt;}});g.add(em);
    g.userData.tick=(t,dt)=>{fl.userData.tick(t,dt);em.userData.tick(t,dt);const b=.55+.45*Math.pow(.5+.5*Math.sin(t*1.6),2);core.material.opacity=b;core.scale.setScalar(.09+.03*b);B.amber.emissiveIntensity=.45+.6*b;};}
  return h;}};
function acornTex(){return TX.acorn||(TX.acorn=canvasTex(256,256,(c,W)=>{c.fillStyle='#808080';c.fillRect(0,0,W,W);for(let y=0;y<W;y+=18)for(let x=(y/18%2)*12;x<W;x+=24){c.fillStyle='#ffffff';c.beginPath();c.ellipse(x,y,10,8,0,0,TAU);c.fill();c.fillStyle='#404040';c.beginPath();c.ellipse(x,y+5,9,3,0,0,TAU);c.fill();}},false));}
function barkTex(){return TX.bark||(TX.bark=canvasTex(256,512,(c,W,H)=>{c.fillStyle='#808080';c.fillRect(0,0,W,H);const r=rng(3);for(let i=0;i<120;i++){c.strokeStyle=r()<.5?'#2a2a2a':'#d0d0d0';c.lineWidth=1+r()*3;c.beginPath();let x=r()*W;c.moveTo(x,0);for(let y=0;y<=H;y+=20){x+=(r()-.5)*8;c.lineTo(x,y);}c.stroke();}},false));}

/* ─────────────── effets communs ─────────────── */
/* poussière lumineuse qui flotte (motes), montante (rise) ou tombante (fall) */
function motes(o){const R=rng(o.seed||9);return particles({n:o.n,px:o.px,tex:o.tex,
  spawn:(p,init)=>{const a=R()*TAU,rr=(o.r0||0)+R()*(o.r||.35);p.x=Math.cos(a)*rr;p.z=Math.sin(a)*rr;p.y=(o.y0||0)+R()*((o.y1||1)-(o.y0||0))*(init||!o.dir?1:.15);
    if(o.dir<0&&!init)p.y=o.y1-R()*.1;p.vx=(R()-.5)*(o.drift||.02);p.vz=(R()-.5)*(o.drift||.02);p.vy=(o.dir||0)*(o.v||.06)*(.6+R()*.8);
    p.life=(o.life||4)*(.6+R()*.8);p.age=init?R()*p.life:0;p.s=(o.s||.008)*(.5+R());p.a=(o.a||.8)*(.5+R()*.5);p.r=R()*TAU;p.vr=(R()-.5)*(o.spin||0);o.col(p.c,R);p.ph=R()*TAU;},
  step:(p,dt,t)=>{p.x+=p.vx*dt+Math.sin(t*.9+p.ph)*.0005;p.y+=p.vy*dt;p.z+=p.vz*dt+Math.cos(t*.7+p.ph)*.0005;p.r+=p.vr*dt;if(o.blink)p.a=Math.max(0,Math.sin(t*o.blink+p.ph*3))*(o.a||.8);}});}
/* éclats qui scintillent sur des points de la surface */
function glints(pts,o){const n=pts.length,R=rng(o.seed||3);return particles({n,px:o.px,tex:flareTex(),
  spawn:(p,init)=>{const q=pts[p.i];p.x=q.x;p.y=q.y;p.z=q.z;p.life=(o.life||2.2)*(.6+R()*.8);p.age=init?R()*p.life:0;p.s=0;p.ph=R();p.c.set(o.col||0xffffff);p.a=1;p.r=R()*PI;},
  step:(p,dt,t)=>{const f=p.age/p.life,k=Math.max(0,Math.sin(f*PI*1)-.55)/.45;p.s=(o.s||.05)*k*k;}});}
function tickAll(g,list){g.userData.tick=(t,dt)=>{for(const x of list)x&&(x.userData&&x.userData.tick?x.userData.tick(t,dt):x(t,dt));};}
/* points répartis sur une surface tournée (pour les éclats) */
function lathePts(spec,n,seed,yMin){const P=profile(spec,300).filter(p=>p.y>=(yMin||-9)),R=rng(seed||1),out=[];for(let i=0;i<n;i++){const q=P[(R()*P.length)|0],a=R()*TAU;out.push(V3(Math.cos(a)*q.x*1.01,q.y,Math.sin(a)*q.x*1.01));}return out;}
const disc=(r,y,m)=>{const d=mesh(new THREE.CircleGeometry(r,64),m);d.rotation.x=-PI/2;d.position.y=y;return d;};

function bubbleTex(){return TX.bub||(TX.bub=canvasTex(128,128,(c,W)=>{const g=c.createRadialGradient(W/2,W/2,W*.3,W/2,W/2,W*.48);g.addColorStop(0,'rgba(255,255,255,0)');g.addColorStop(.75,'rgba(255,255,255,.55)');g.addColorStop(1,'rgba(255,255,255,0)');c.fillStyle=g;c.fillRect(0,0,W,W);
  c.fillStyle='rgba(255,255,255,.9)';c.beginPath();c.ellipse(W*.38,W*.36,W*.08,W*.05,-.6,0,TAU);c.fill();}));}

/* ─────────────── outils de l'orfèvre ─────────────── */
/* profil tourné avec relief : fn(θ, y, r) → décalage radial (godrons, côtes, lobes) */
function latheModG(spec,seg,dens,fn){const g=latheG(spec,seg,dens),p=g.attributes.position;
  for(let i=0;i<p.count;i++){const x=p.getX(i),y=p.getY(i),z=p.getZ(i),r=Math.hypot(x,z);if(r<1e-5)continue;const th=Math.atan2(z,x),d=fn(th,y,r);p.setX(i,x*(r+d)/r);p.setZ(i,z*(r+d)/r);}
  g.computeVertexNormals();return g;}
/* godrons : lobes arrondis entre y0 et y1 (fenêtre douce), n lobes */
const godron=(n,amp,y0,y1,soft)=>(th,y)=>{const w=smooth((y-y0)/(soft||.02))*smooth((y1-y)/(soft||.02));return amp*w*Math.pow(Math.abs(Math.cos(th*n/2)),.6);};
const cotes=(n,amp,y0,y1)=>(th,y)=>{const w=smooth((y-y0)/.015)*smooth((y1-y)/.015);return -amp*w*Math.pow(Math.abs(Math.sin(th*n/2)),8);};
/* anse à volutes : de la panse (p0) à la lèvre (p1), elle s'écarte de `out` ; volute enroulée à chaque bout, feuille d'acanthe au sommet */
function scrollHandle(g,s,p0,p1,out,th,m,o){o=o||{};const mid=(p0[1]+p1[1])/2;
  const pts=[[s*p0[0],p0[1],0],[s*(p0[0]+out*.55),p0[1]-.01,0],[s*(p0[0]+out),mid,0],[s*(p1[0]+out*.75),p1[1]+(o.rise||.04),0],[s*(p1[0]+out*.2),p1[1]+(o.rise||.04)*.9,0],[s*p1[0],p1[1],0]];
  g.add(tube(pts,th,m,120,14,u=>.75+.5*Math.sin(Math.min(1,u*1.1)*PI)*(1-.2*u)));
  /* volute basse : une spirale qui se replie sous l'attache */
  const vo=[];for(let i=0;i<=30;i++){const a=i/30*TAU*1.15,r=.028*(1-i/38);vo.push([s*(p0[0]+out*.62+Math.cos(a+PI)*r),p0[1]+.012+Math.sin(a+PI)*r,0]);}g.add(tube(vo,th*.55,m,50,10,u=>1-u*.5));
  if(o.leaf!==false){const ac=mesh(acanthusG(),o.leafM||m);ac.scale.setScalar(o.leafS||.075);ac.position.set(s*(p1[0]+out*.72),p1[1]+(o.rise||.04)+.004,0);orient(ac,V3(-s*.9,.45,0),V3(0,0,1));g.add(ac);}
  if(o.thumb){const b=mesh(new THREE.SphereGeometry(th*1.35,16,12),o.thumbM||m);b.position.set(s*(p0[0]+out),mid,0);g.add(b);}}
function acanthusG(){return TX.acG||(TX.acG=leafG({L:1,W:.42,w:v=>Math.pow(Math.sin(PI*Math.min(1,v)),.6)*(.62+.38*Math.pow(Math.abs(Math.sin(v*PI*3.5)),.4)),fold:.5,curl:.45,th:.03,nu:16,nv:36}));}
/* rang d'oves et dards (ornement classique) : petites gouttes sur un cercle */
function eggDart(R,y,n,s,m){const g=new THREE.SphereGeometry(1,12,10);g.scale(s*.55,s,s*.4);const im=new THREE.InstancedMesh(g,m,n),m4=new THREE.Matrix4(),q=new THREE.Quaternion();
  for(let i=0;i<n;i++){const a=i/n*TAU;q.setFromEuler(new THREE.Euler(0,-a+PI/2,0));m4.compose(V3(Math.cos(a)*R,y,Math.sin(a)*R),q,V3(1,1,1));im.setMatrixAt(i,m4);}return im;}
/* collier de perles qui pend en festons entre n points d'attache */
function swags(g,R,y,n,drop,pr,m,att){const sg=new THREE.SphereGeometry(pr,14,10),cnt=n*22,im=new THREE.InstancedMesh(sg,m,cnt),m4=new THREE.Matrix4();let k=0;
  for(let i=0;i<n;i++){const a0=i/n*TAU,a1=(i+1)/n*TAU;for(let j=0;j<22;j++){const u=j/21,a=a0+(a1-a0)*u,rr=(R.call?R(y-drop*Math.sin(u*PI)):R)+pr*.6;m4.makeTranslation(Math.cos(a)*rr,y-drop*Math.sin(u*PI),Math.sin(a)*rr);im.setMatrixAt(k++,m4);}
    if(att){const p=mesh(new THREE.SphereGeometry(pr*2.2,16,12),att);const rr=(R.call?R(y):R)+pr;p.position.set(Math.cos(a0)*rr,y,Math.sin(a0)*rr);g.add(p);}}
  im.count=k;g.add(im);}
/* petite couronne royale : bandeau, fleurons, arches perlées, globe et croix */
function crownG(s,mGold,mPearl,mGem){const c=G();
  c.add(lathe([[.5,0,'c'],[.52,0],[.53,.18],[.5,.2,'c'],[.47,.2],[.46,.02],[0,0]],mGold,64));
  for(let i=0;i<8;i++){const a=i/8*TAU,x=Math.cos(a)*.51,z=Math.sin(a)*.51;
    if(i%2===0){const fl=G();fl.position.set(x,.2,z);fl.rotation.y=-a+PI/2;c.add(fl);fl.add(at(mesh(new THREE.SphereGeometry(.07,12,10),mGold),0,.12,0));
      for(const sx of [-1,1]){const p=mesh(new THREE.SphereGeometry(.05,10,8),mGold);p.position.set(sx*.08,.07,0);p.scale.set(1,1.4,.6);fl.add(p);}fl.add(at(mesh(new THREE.ConeGeometry(.05,.16,8),mGold),0,.25,0));}
    else{const p=mesh(new THREE.SphereGeometry(.045,12,10),mPearl);p.position.set(x,.27,z);c.add(p);c.add(at(mesh(new THREE.CylinderGeometry(.015,.02,.07,6),mGold),x,.22,z));}
    const gm=mesh(new THREE.SphereGeometry(.05,12,10),mGem);gm.scale.set(1,1,.5);gm.position.set(x*1.04,.1,z*1.04);gm.lookAt(x*3,.1,z*3);c.add(gm);}
  for(let i=0;i<4;i++){const a=i/4*TAU+PI/8*0,pts=[];for(let k=0;k<=16;k++){const u=k/16,r=.48*(1-u),y=.22+Math.sin(u*PI/2)*.5;pts.push([Math.cos(a)*r,y,Math.sin(a)*r]);}
    const ar=tube(pts,.025,mGold,30,8);c.add(ar);
    for(let k=1;k<16;k+=2){const q=pts[k],p=mesh(new THREE.SphereGeometry(.02,8,6),mPearl);p.position.set(q[0],q[1]+.025,q[2]);c.add(p);}}
  c.add(at(mesh(new THREE.SphereGeometry(.1,24,16),mGold),0,.8,0),at(mesh(new THREE.BoxGeometry(.035,.2,.035),mGold),0,.98,0),at(mesh(new THREE.BoxGeometry(.13,.035,.035),mGold),0,1.01,0));
  c.add(at(mesh(new THREE.CylinderGeometry(.44,.44,.3,48,1,true),new THREE.MeshPhysicalMaterial({color:0x6a0016,roughness:.7,sheen:1,sheenColor:new THREE.Color(0xff3355),side:THREE.DoubleSide})),0,.3,0));
  const cap=mesh(new THREE.SphereGeometry(.45,32,16,0,TAU,0,PI/2),new THREE.MeshPhysicalMaterial({color:0x6a0016,roughness:.75,sheen:1,sheenColor:new THREE.Color(0xff4466)}));cap.scale.y=.85;cap.position.y=.3;c.add(cap);
  c.scale.setScalar(s);return c;}
/* textures nobles */
function guillocheTex(c0,c1,kind){const k='gu'+c0+c1+kind;if(TX[k])return TX[k];const W=2048,H=1024;
  const draw=(c,bump)=>{c.fillStyle=bump?'#808080':c0;c.fillRect(0,0,W,H);c.lineWidth=2.2;
    for(let i=0;i<180;i++){const y0=i/180*H*1.1-30;c.strokeStyle=bump?(i%2?'#ffffff':'#202020'):(i%2?c1:c0);c.beginPath();
      for(let x=0;x<=W;x+=8){const y=y0+(kind==='wave'?Math.sin(x/W*TAU*12+i*.35)*14:Math.abs(Math.sin(x/W*TAU*16))*22);if(x)c.lineTo(x,y);else c.moveTo(x,y);}c.stroke();}};
  TX[k]={map:canvasTex(W,H,c=>draw(c,false)),bump:canvasTex(W,H,c=>draw(c,true),false)};return TX[k];}
function walnutTex(){return TX.wal||(TX.wal=canvasTex(1024,1024,(c,W,H)=>{c.fillStyle='#7a4826';c.fillRect(0,0,W,H);const r=rng(19);
  for(let i=0;i<14;i++){const cx=r()*W,cy=r()*H;for(let k=0;k<40;k++){c.strokeStyle='rgba('+(90+r()*80|0)+','+(50+r()*40|0)+','+(20+r()*20|0)+','+(.08+r()*.18)+')';c.lineWidth=1+r()*3;c.beginPath();c.ellipse(cx,cy,8+k*7+r()*4,5+k*4+r()*3,r()*.4,0,TAU);c.stroke();}}
  for(let i=0;i<260;i++){c.strokeStyle='rgba(20,10,5,'+(.05+r()*.15)+')';c.lineWidth=1+r()*2;c.beginPath();let x=r()*W,y=0;c.moveTo(x,y);for(;y<=H;y+=12){x+=Math.sin(y*.01+i)*3+(r()-.5)*2;c.lineTo(x,y);}c.stroke();}}));}
function sevresTex(){if(TX.sev)return TX.sev;const W=2048,H=1024;
  const tex=canvasTex(W,H,(c)=>{const g=c.createLinearGradient(0,0,0,H);g.addColorStop(0,'#13308a');g.addColorStop(1,'#0a1d5c');c.fillStyle=g;c.fillRect(0,0,W,H);
    /* œil-de-perdrix : semis de petits cercles d'or */
    c.strokeStyle='rgba(232,196,110,.55)';c.lineWidth=1.6;for(let y=10;y<H;y+=26)for(let x=(y/26%2)*13;x<W;x+=26){c.beginPath();c.arc(x,y,5,0,TAU);c.stroke();c.fillStyle='rgba(240,210,130,.8)';c.fillRect(x-1,y-1,2,2);}
    /* deux réserves blanches, cadre d'or, bouquet peint */
    for(const cx of [W*.25,W*.75]){const cy=H*.5,rx=W*.13,ry=H*.36;c.fillStyle='#f6f1e6';c.beginPath();c.ellipse(cx,cy,rx,ry,0,0,TAU);c.fill();
      c.strokeStyle='#d9ac4e';c.lineWidth=14;c.stroke();c.lineWidth=4;c.beginPath();c.ellipse(cx,cy,rx+16,ry+16,0,0,TAU);c.stroke();
      bouquet(c,cx,cy+ry*.15,rx*.8);}
    c.strokeStyle='#e0b45a';c.lineWidth=10;c.beginPath();c.moveTo(0,18);c.lineTo(W,18);c.moveTo(0,H-18);c.lineTo(W,H-18);c.stroke();});
  TX.sev=tex;return tex;}
/* bouquet peint (roses, fleurs de cerisier, feuillage) */
function bouquet(c,x,y,s){const r=rng((x|0)+7);
  for(let i=0;i<16;i++){const a=-PI/2+(r()-.5)*2.4,l=s*(.35+r()*.5);c.strokeStyle='#3e6b2e';c.lineWidth=2;c.beginPath();c.moveTo(x,y+s*.3);c.quadraticCurveTo(x+Math.cos(a)*l*.5,y+Math.sin(a)*l*.6,x+Math.cos(a)*l,y+Math.sin(a)*l);c.stroke();
    c.fillStyle=['#4f7d38','#6a9a46','#2f5a28'][i%3];c.beginPath();c.ellipse(x+Math.cos(a)*l,y+Math.sin(a)*l,s*.07,s*.03,a,0,TAU);c.fill();}
  const fl=(fx,fy,R,col,col2)=>{for(let k=0;k<3;k++){const rr=R*(1-k*.28);for(let p=0;p<7;p++){const a=p/7*TAU+k;const g=c.createRadialGradient(fx,fy,0,fx,fy,rr);g.addColorStop(0,col2);g.addColorStop(1,col);c.fillStyle=g;
      c.beginPath();c.ellipse(fx+Math.cos(a)*rr*.45,fy+Math.sin(a)*rr*.45,rr*.55,rr*.4,a,0,TAU);c.fill();}}c.fillStyle='#f3d27a';c.beginPath();c.arc(fx,fy,R*.12,0,TAU);c.fill();};
  fl(x,y-s*.1,s*.24,'#c43e5e','#ffd0dc');fl(x-s*.32,y+s*.05,s*.16,'#e88fae','#fff0f4');fl(x+s*.3,y-s*.02,s*.18,'#e6c24a','#fff6d8');fl(x+s*.1,y-s*.42,s*.13,'#9a7ad6','#efe6ff');fl(x-s*.18,y-s*.38,s*.12,'#fff','#fff');}
function malachiteTex(){return TX.mal2||(TX.mal2=canvasTex(1024,1024,(c,W,H)=>{c.fillStyle='#0f4a2e';c.fillRect(0,0,W,H);const r=rng(5);
  for(let i=0;i<9;i++){const cx=r()*W,cy=r()*H;for(let k=60;k>0;k--){const v=(k%3===0)?'#0a2e1c':(k%2?'#1f8a54':'#2fb070');c.strokeStyle=v;c.lineWidth=3+r()*5;c.beginPath();
    for(let a=0;a<=TAU+.05;a+=.08){const rr=k*9*(1+.18*Math.sin(a*3+i)+.08*Math.sin(a*7+k*.1));const X=cx+Math.cos(a)*rr*1.3,Y=cy+Math.sin(a)*rr;a?c.lineTo(X,Y):c.moveTo(X,Y);}c.stroke();}}}));}
function lavaTex(){if(TX.lava)return TX.lava;const W=1024,H=1024;
  const cracks=[];{const r=rng(13);const walk=(x,y,a,n,w,d)=>{const pts=[[x,y]];for(let i=0;i<n;i++){a+=(r()-.5)*.9;x+=Math.cos(a)*14;y+=Math.sin(a)*14;pts.push([x,y]);if(d>0&&r()<.12)walk(x,y,a+(r()<.5?1:-1)*(.6+r()*.6),n*.5|0,w*.6,d-1);}cracks.push([pts,w]);};
    for(let i=0;i<26;i++)walk(r()*W,r()*H,r()*TAU,28+(r()*30|0),3+r()*4,2);}
  const draw=(c,em)=>{c.fillStyle=em?'#000':'#050407';c.fillRect(0,0,W,H);const r=rng(2);if(!em)for(let i=0;i<5000;i++){c.fillStyle='rgba(70,60,80,'+r()*.2+')';c.fillRect(r()*W,r()*H,2,2);}
    c.lineCap='round';c.lineJoin='round';
    const pass=(col,wk,blur)=>{c.strokeStyle=col;c.shadowColor=col;c.shadowBlur=blur;for(const [p,w] of cracks){c.lineWidth=w*wk;c.beginPath();p.forEach((q,i)=>i?c.lineTo(q[0],q[1]):c.moveTo(q[0],q[1]));c.stroke();}};
    if(em){pass('rgba(255,70,0,.55)',4.5,30);pass('#ff7a18',1.8,10);pass('#ffe08a',.6,4);}else{pass('#2a1206',3,0);}};
  TX.lava={map:canvasTex(W,H,c=>draw(c,false)),em:canvasTex(W,H,c=>draw(c,true))};return TX.lava;}
function nautTex(){return TX.naut||(TX.naut=canvasTex(1024,512,(c,W,H)=>{const g=c.createLinearGradient(0,0,W,0);g.addColorStop(0,'#f4ece0');g.addColorStop(1,'#efe3d2');c.fillStyle=g;c.fillRect(0,0,W,H);const r=rng(4);
  for(let i=0;i<26;i++){const x=i/26*W*.62+r()*10;c.fillStyle='rgba(150,70,30,'+(.5+r()*.35)+')';c.beginPath();c.moveTo(x,0);for(let y=0;y<=H;y+=16)c.lineTo(x+Math.sin(y*.02+i)*18+y*.15,y);for(let y=H;y>=0;y-=16)c.lineTo(x+12+Math.sin(y*.02+i)*18+y*.15+r()*3,y);c.fill();}}));}

/* ── JANVIER · la Coupe de Glace ──
   Une grande coupe d'apparat à deux anses, sculptée dans une glace limpide : godrons au pied, anses à volutes de glace,
   montures d'argent perlé et flocon gravé. Effets : neige qui tombe lentement, brume froide, scintillements. */
CUPS[1]={n:'Coupe de Glace',d:'Une grande coupe d’apparat à deux anses sculptée dans une glace limpide, montée d’argent perlé ; à l’intérieur brille une lumière d’hiver.',mat:'glace sculptée · argent · perles',
  stone:()=>M.marbleBlanc,trim:()=>M.silver,plq:'silver',sides:48,pr:.27,
build(g,o,fx,px){const B=mats(),top=o.top;
  const ice=new THREE.MeshPhysicalMaterial({color:0xcfe6ff,metalness:0,roughness:.12,transmission:.88,thickness:.35,ior:1.31,attenuationColor:new THREE.Color(0xcfe9ff),attenuationDistance:1.6,
    specularIntensity:1,envMapIntensity:2.4,clearcoat:1,clearcoatRoughness:.04,iridescence:.3,iridescenceIOR:1.3,emissive:0x2f6ab0,emissiveIntensity:.75,emissiveMap:frostTex(),sheen:.6,sheenColor:new THREE.Color(0xdff2ff)});
  const foot=[[0,top,'c'],[.18,top,'c'],[.182,top+.012],[.16,top+.03],[.11,top+.06],[.07,top+.09],[.05,top+.12],[.045,top+.16,'c'],[0,top+.16]];
  g.add(mesh(latheModG(foot,96,260,godron(16,.012,top+.03,top+.1)),ice));g.add(ring(.181,.006,top+.007,B.silver),beads(.165,top+.022,.006,48,B.pearl));
  g.add(lathe([[.045,top+.155],[.07,top+.175],[.075,top+.19],[.05,top+.21],[0,top+.21]],B.silver,64));
  const y0=top+.2,yR=y0+.42;
  const out=[[0,y0],[.06,y0+.01],[.13,y0+.06],[.18,y0+.15],[.2,y0+.25],[.205,y0+.33],[.215,yR-.01],[.225,yR,'c'],[.212,yR,'c'],[.193,y0+.33],[.188,y0+.25],[.165,y0+.15],[.11,y0+.08],[0,y0+.06]];
  g.add(mesh(latheModG(out,128,260,godron(24,.008,y0+.01,y0+.12,.03)),ice));const fr=radiusAt(out.slice(0,8));
  g.add(ring(.223,.006,yR-.003,B.silver),beads(.229,yR-.016,.0045,96,B.pearl),ring(fr(y0+.15)+.002,.004,y0+.15,B.silver));
  const sf=G();sf.position.set(0,y0+.26,fr(y0+.26)+.004);g.add(sf);
  for(let i=0;i<6;i++){const arm=G();arm.rotation.z=i/6*TAU;sf.add(arm);arm.add(tube([[0,0,0],[0,.055,0]],.0028,B.silver,6,6));for(const d of [.025,.04])for(const s of [-1,1])arm.add(tube([[0,d,0],[s*.013,d+.013,0]],.0018,B.silver,4,5));}
  sf.add(mesh(new THREE.SphereGeometry(.009,12,10),B.pearl));
  for(const s of [-1,1])scrollHandle(g,s,[fr(y0+.12)-.005,y0+.12],[.21,yR-.03],.13,.016,ice,{leafM:B.silver,thumb:true,thumbM:B.pearl});
  const core=glowSprite(0xbfe4ff,.36,.35);core.position.y=y0+.24;g.add(core);
  const h=yR+.08;
  if(fx){const list=[];
    const sn=motes({n:fx>1?60:16,px,tex:flakeTex(),seed:12,r0:.05,r:.55,y0:top,y1:h+.4,dir:-1,v:.05,life:8,s:.02,a:.85,spin:1,drift:.04,col:(c)=>c.setRGB(.88,.95,1)});g.add(sn);list.push(sn);
    const mist=motes({n:fx>1?22:6,px,tex:glowTex(),seed:4,r0:.15,r:.25,y0:top-.02,y1:top+.05,dir:0,life:6,s:.16,a:.1,drift:.04,col:(c)=>c.setRGB(.7,.85,1)});g.add(mist);list.push(mist);
    const gl=glints(lathePts(out.slice(0,8),fx>1?22:8,7,y0+.05),{px,s:.05,col:0xeaf6ff,life:2.6});g.add(gl);list.push(gl);
    list.push(t=>{core.material.opacity=.28+.08*Math.sin(t*1.2);});tickAll(g,list);}
  return h;}};
function frostTex(){return TX.frost||(TX.frost=canvasTex(1024,1024,(c,W,H)=>{c.fillStyle='#000';c.fillRect(0,0,W,H);const r=rng(9);c.strokeStyle='rgba(255,255,255,.5)';
  const br=(x,y,a,l,d)=>{if(d<0||l<3)return;const x2=x+Math.cos(a)*l,y2=y+Math.sin(a)*l;c.lineWidth=d*.6+.4;c.beginPath();c.moveTo(x,y);c.lineTo(x2,y2);c.stroke();br(x2,y2,a+(r()-.5)*.6,l*.8,d-1);if(r()<.6)br(x+(x2-x)*.5,y+(y2-y)*.5,a+(r()<.5?1:-1)*1.05,l*.5,d-1);};
  c.fillStyle='rgba(120,160,200,.35)';c.fillRect(0,0,W,H);for(let i=0;i<70;i++)br(r()*W,r()*H,r()*TAU,30+r()*40,5);}));}

/* ── FÉVRIER · la Coupe Royale ──
   Un hanap de vermeil à couvercle, la panse en émail rouge rubis translucide sur fond guilloché, comme chez les orfèvres impériaux ;
   cabochons de rubis, perles, et pour sommet une couronne royale. Effets : scintillement des rubis, fines paillettes d'or. */
CUPS[2]={n:'Coupe Royale',d:'Un hanap de vermeil à couvercle, panse d’émail rubis translucide sur fond guilloché, cabochons de rubis et perles, surmonté d’une couronne royale.',mat:'vermeil · émail guilloché rubis · rubis · perles',
  stone:()=>M.marbleNoir,trim:()=>M.gold,sides:8,pr:.25,
build(g,o,fx,px){const B=mats(),top=o.top;
  const gu=guillocheTex('#5a0010','#b0102c','wave');
  const enam=new THREE.MeshPhysicalMaterial({color:0xffffff,map:gu.map,bumpMap:gu.bump,bumpScale:1.6,metalness:.35,roughness:.25,clearcoat:1,clearcoatRoughness:.02,sheen:.3,sheenColor:new THREE.Color(0xff6a80),envMapIntensity:1.4});
  enam.map.repeat.set(4,2);enam.bumpMap.repeat.set(4,2);
  const foot=[[0,top,'c'],[.16,top,'c'],[.162,top+.012],[.14,top+.028],[.09,top+.05],[.06,top+.08],[.045,top+.12],[.04,top+.15,'c'],[0,top+.15]];
  g.add(mesh(latheModG(foot,128,260,godron(18,.01,top+.03,top+.075)),B.gold));g.add(beads(.148,top+.022,.006,44,B.pearl));
  const kY=top+.19;g.add(lathe([[.035,top+.145],[.055,kY-.02],[.068,kY],[.055,kY+.02],[.035,kY+.04],[.03,kY+.07],[.05,kY+.085],[0,kY+.085]],B.gold,96));
  const rub=B.gem(0xff9aac,0xa0001a,1.77,{attenuationDistance:.05,flatShading:false});
  for(let i=0;i<4;i++){const a=i/4*TAU,c=mesh(cabochonG(.016,.012,1),rub);c.rotation.x=PI/2;const w=G(c);w.position.set(Math.cos(a)*.068,kY,Math.sin(a)*.068);w.lookAt(Math.cos(a)*2,kY,Math.sin(a)*2);g.add(w);}
  const y0=kY+.08,yR=y0+.3;
  const out=[[0,y0],[.07,y0+.006],[.14,y0+.04],[.18,y0+.1],[.195,y0+.17],[.2,y0+.24],[.205,yR-.01],[.212,yR,'c'],[.2,yR,'c'],[.19,y0+.24],[.18,y0+.15],[.13,y0+.07],[0,y0+.05]];
  const fr=radiusAt(out.slice(0,8));
  /* coque d'or (intérieur, lèvre) + panse émaillée entre deux filets */
  g.add(lathe(out,B.gold,128));
  const ep=[];for(let i=0;i<=30;i++){const y=y0+.07+i/30*.19;ep.push([fr(y)+.0025,y]);}g.add(mesh(new THREE.LatheGeometry(ep.map(p=>V2(p[0],p[1])),160),enam));
  g.add(ring(fr(y0+.07)+.004,.006,y0+.07,B.gold),ring(fr(y0+.26)+.004,.006,y0+.26,B.gold),eggDart(fr(y0+.055)+.006,y0+.055,40,.009,B.gold),beads(.213,yR-.004,.0048,80,B.pearl));
  /* médaillons : cabochons de rubis sertis, perles entre eux */
  for(let i=0;i<6;i++){const a=i/6*TAU+PI/2,y=y0+.165,r=fr(y)+.004,w=G();w.position.set(Math.cos(a)*r,y,Math.sin(a)*r);w.lookAt(Math.cos(a)*3,y,Math.sin(a)*3);g.add(w);
    const c=mesh(cabochonG(.024,.016,1),rub);c.rotation.x=PI/2;w.add(c);const bz=mesh(new THREE.TorusGeometry(.025,.004,10,40),B.gold);w.add(bz);
    for(let k=0;k<12;k++){const aa=k/12*TAU,p=mesh(new THREE.SphereGeometry(.0035,8,6),B.pearl);p.position.set(Math.cos(aa)*.033,Math.sin(aa)*.033,0);w.add(p);}}
  /* couvercle : dôme émaillé, couronne au sommet */
  const lt=yR+.004,lid=[[.218,lt,'c'],[.22,lt+.012],[.19,lt+.03],[.14,lt+.06],[.08,lt+.085],[.05,lt+.1],[0,lt+.105]];
  const lfr=radiusAt(lid);g.add(lathe(lid,B.gold,128));
  const lp=[];for(let i=0;i<=24;i++){const y=lt+.02+i/24*.06;lp.push(V2(lfr(y)+.002,y));}g.add(mesh(new THREE.LatheGeometry(lp,128),enam));
  g.add(ring(.216,.006,lt+.008,B.gold),eggDart(.18,lt+.035,36,.007,B.gold));
  const cr=crownG(.11,B.gold,B.pearl,rub);cr.position.y=lt+.1;g.add(cr);
  const h=lt+.1+.11*1.05;
  if(fx){const list=[];
    const gp=[];for(let i=0;i<6;i++){const a=i/6*TAU+PI/2,y=y0+.165,r=fr(y)+.02;gp.push(V3(Math.cos(a)*r,y,Math.sin(a)*r));}gp.push(V3(0,lt+.19,0));
    const gl=glints(gp,{px,s:.06,col:0xffd6dc,life:2.4});g.add(gl);list.push(gl);
    const sp=motes({n:fx>1?50:14,px,seed:44,r:.4,y0:top,y1:h+.3,dir:-1,v:.03,life:7,s:.006,a:.9,col:(c,R)=>c.setHSL(.1,.9,.65+R()*.2)});g.add(sp);list.push(sp);
    tickAll(g,list);}
  return h;}};

/* ── MARS · la Coupe des Jardins ──
   Une coupe profonde en ronce de noyer vernie, cerclée d'or, ceinte d'une guirlande de fleurs de printemps en émail peint
   (roses, boutons, fleurs de pommier) ; pied godronné d'or. Effets : pétales qui s'envolent, pollen doré, lucioles. */
CUPS[3]={n:'Coupe des Jardins',d:'Une coupe profonde en ronce de noyer vernie, cerclée d’or et ceinte d’une guirlande de fleurs de printemps en émail peint.',mat:'ronce de noyer · or · émail peint',
  stone:()=>M.marbleNoir,trim:()=>M.goldOld,sides:48,pr:.26,
build(g,o,fx,px){const B=mats(),top=o.top;
  const wood=new THREE.MeshPhysicalMaterial({map:walnutTex(),color:0xffffff,roughness:.35,clearcoat:1,clearcoatRoughness:.04,envMapIntensity:1});
  g.add(mesh(latheModG([[0,top,'c'],[.17,top,'c'],[.172,top+.014],[.13,top+.035],[.08,top+.06],[.05,top+.09],[.04,top+.13,'c'],[0,top+.13]],128,260,godron(20,.009,top+.02,top+.07)),B.gold));
  g.add(lathe([[.04,top+.125],[.03,top+.16],[.045,top+.2],[.06,top+.215],[.045,top+.235],[.035,top+.26],[0,top+.26]],wood,64));
  g.add(ring(.061,.006,top+.215,B.gold));
  const y0=top+.25,yR=y0+.32;
  const out=[[0,y0],[.07,y0+.006],[.15,y0+.05],[.21,y0+.13],[.235,y0+.22],[.24,yR-.02],[.248,yR,'c'],[.232,yR,'c'],[.225,y0+.22],[.198,y0+.13],[.14,y0+.07],[0,y0+.05]];
  g.add(lathe(out,wood,160));const fr=radiusAt(out.slice(0,7));
  g.add(ring(.247,.007,yR-.002,B.gold),ring(fr(y0+.06)+.002,.006,y0+.06,B.gold),eggDart(fr(y0+.045)+.006,y0+.045,44,.009,B.gold));
  /* guirlande de fleurs autour de la panse */
  const petG=leafG({L:1,W:.55,fold:.5,curl:.25,th:.03,nu:10,nv:14});
  const enamel=(col)=>new THREE.MeshPhysicalMaterial({color:col,roughness:.28,clearcoat:1,clearcoatRoughness:.05,sheen:.6,sheenColor:new THREE.Color(0xffffff),side:THREE.DoubleSide});
  const roseM=enamel(0xd9506e),pinkM=enamel(0xf5b8c8),whiteM=enamel(0xfbf5ee),leafM=chased(B.enamel(0x3b6e34,{sheen:.4}),veinTex('rose'),1.2);leafM.side=THREE.DoubleSide;
  const rose=(s,m)=>{const r=G();for(let k=0;k<3;k++){const n=5+k,rr=.25+k*.28;for(let i=0;i<n;i++){const a=i/n*TAU+k*.7,p=mesh(petG,m);p.scale.setScalar(.45+k*.15);p.position.set(Math.cos(a)*rr*.3,-k*.06,Math.sin(a)*rr*.3);orient(p,V3(Math.cos(a)*(.4+k*.45),1,Math.sin(a)*(.4+k*.45)),V3(Math.cos(a),0,Math.sin(a)));r.add(p);}}r.scale.setScalar(s);return r;};
  const blossom=(s,m)=>{const f=G();for(let i=0;i<5;i++){const a=i/5*TAU,p=mesh(petG,m);p.scale.setScalar(.5);p.position.set(Math.cos(a)*.05,0,Math.sin(a)*.05);orient(p,V3(Math.cos(a),.3,Math.sin(a)),V3(0,1,0));f.add(p);}f.add(at(mesh(new THREE.SphereGeometry(.07,10,8),B.gold),0,.02,0));f.scale.setScalar(s);return f;};
  const R=rng(33),gy=y0+.175;
  for(let i=0;i<28;i++){const a=i/28*TAU,y=gy+Math.sin(a*6)*.018,r=fr(y)+.012,n=V3(Math.cos(a),0,Math.sin(a));const kind=i%4;let f;
    if(kind===0)f=rose(.085,R()<.5?roseM:pinkM);else if(kind===2)f=blossom(.07,R()<.5?whiteM:pinkM);else{f=mesh(leafG({L:1,W:.38,fold:.3,curl:.2,th:.02}),leafM);f.scale.setScalar(.065);}
    f.position.set(n.x*r,y,n.z*r);if(kind===1||kind===3)orient(f,V3(-n.z,(R()-.5),n.x).multiplyScalar(i%2?1:-1).add(n.clone().multiplyScalar(.4)),n);else orient(f,n.clone().add(V3(0,.25,0)),V3(0,1,0));g.add(f);}
  for(const s of [-1,1]){const ro=rose(.07,roseM);ro.position.set(s*(fr(y0+.2)+.02),y0+.2,0);orient(ro,V3(s,.3,0),V3(0,1,0));g.add(ro);}
  for(const s of [-1,1])scrollHandle(g,s,[fr(y0+.1)-.005,y0+.1],[.24,yR-.035],.11,.012,B.gold,{leaf:true});
  const h=yR+.07;
  if(fx){const list=[];
    const fl=flutter({n:fx>1?18:6,geo:petG,mat:pinkM,s:.02,r0:.1,r1:.45,y0:top,y1:h+.4,vy:.05,swirl:.3,sw:.14,seed:4});g.add(fl);list.push(fl);
    const ff=motes({n:fx>1?30:10,px,seed:22,r0:.25,r:.3,y0:top+.1,y1:h+.3,dir:0,life:6,s:.012,a:1,blink:1.5,drift:.05,col:(c,R)=>c.setHSL(.14,1,.65)});g.add(ff);list.push(ff);
    tickAll(g,list);}
  return h;}};

/* ── AVRIL · le Vase Médicis de Sèvres ──
   Un vase en cloche de porcelaine « bleu de Sèvres » semé d'œils-de-perdrix d'or, deux réserves blanches peintes de bouquets,
   anses et monture de bronze doré, socle carré. Effets : pétales de cerisier qui passent, éclat qui glisse sur l'émail. */
CUPS[4]={n:'Vase de Sèvres',d:'Un vase Médicis en porcelaine bleu de Sèvres semée d’or, deux réserves peintes de bouquets de printemps, monture et anses de bronze doré.',mat:'porcelaine bleu de Sèvres · or · bronze doré',
  stone:()=>M.ebony,trim:()=>M.goldOld,sides:4,pr:.25,ph:.12,
build(g,o,fx,px){const B=mats(),top=o.top;
  const por=new THREE.MeshPhysicalMaterial({map:sevresTex(),color:0xffffff,roughness:.1,clearcoat:1,clearcoatRoughness:.02,envMapIntensity:1.2});
  g.add(at(mesh(new THREE.BoxGeometry(.2,.03,.2),B.goldOld),0,top+.015,0));
  g.add(mesh(latheModG([[0,top+.03,'c'],[.09,top+.03,'c'],[.09,top+.04],[.07,top+.06],[.05,top+.09],[.055,top+.11],[.04,top+.13,'c'],[0,top+.13]],96,260,godron(16,.008,top+.04,top+.09)),B.goldOld));
  const y0=top+.13,yR=y0+.5;
  /* vase Médicis : panse basse godronnée, épaule, col en cloche évasé */
  const out=[[0,y0],[.07,y0+.005],[.13,y0+.04],[.155,y0+.09],[.15,y0+.13,'c'],[.135,y0+.15],[.13,y0+.2],[.15,y0+.3],[.19,y0+.4],[.23,yR-.02],[.245,yR,'c'],[.23,yR,'c'],[.215,yR-.02],[.17,y0+.38],[.13,y0+.25],[.11,y0+.18],[0,y0+.17]];
  const fr=radiusAt(out.slice(0,11));
  g.add(mesh(latheModG(out.slice(0,5).concat([[.0,y0+.13]]),96,260,godron(20,.012,y0+.01,y0+.12)),B.goldOld));
  const neck=[[.136,y0+.13],[.135,y0+.15],[.13,y0+.2],[.15,y0+.3],[.19,y0+.4],[.23,yR-.02],[.245,yR,'c'],[.23,yR,'c'],[.215,yR-.02],[.17,y0+.38],[.13,y0+.25],[.11,y0+.18],[0,y0+.17]];
  g.add(lathe(neck,por,160));
  g.add(ring(.243,.006,yR-.003,B.goldOld),eggDart(.244,yR-.02,56,.009,B.goldOld),ring(fr(y0+.145)+.003,.007,y0+.145,B.goldOld),eggDart(fr(y0+.17)+.004,y0+.17,40,.008,B.goldOld));
  /* anses : boucles de bronze doré posées sur l'épaule basse */
  for(const s of [-1,1]){const p=[[s*.15,y0+.14,0],[s*.22,y0+.13,0],[s*.24,y0+.2,0],[s*.2,y0+.25,0],[s*.16,y0+.24,0]];g.add(tube(p,.011,B.goldOld,60,12,u=>1-.3*Math.sin(u*PI)));
    const ac=mesh(acanthusG(),B.goldOld);ac.scale.setScalar(.07);ac.position.set(s*.155,y0+.15,0);orient(ac,V3(s*.5,1,0),V3(s,0,0));g.add(ac);
    const m=mesh(new THREE.TorusGeometry(.03,.006,10,40),B.goldOld);m.position.set(s*.24,y0+.2,0);m.rotation.y=PI/2;g.add(m);}
  const h=yR+.02;
  if(fx){const list=[];
    const pg=leafG({L:1,W:.5,fold:.4,curl:.3,th:.01,notch:.15,nu:8,nv:10}),pk=new THREE.MeshPhysicalMaterial({color:0xf7c6d4,roughness:.4,sheen:1,sheenColor:new THREE.Color(0xffffff),side:THREE.DoubleSide});
    const fl=flutter({n:fx>1?16:5,geo:pg,mat:pk,s:.022,r0:.2,r1:.45,y0:top,y1:h+.4,vy:.05,swirl:.35,sw:.16,seed:9});g.add(fl);list.push(fl);
    const gl=glints(lathePts(neck.slice(0,7),fx>1?14:5,3,y0+.2),{px,s:.05,col:0xffffff,life:3});g.add(gl);list.push(gl);
    tickAll(g,list);}
  return h;}};

/* ── MAI · la Coupe des Perles ──
   Un haut calice d'argent dont la coupe est faite de panneaux de nacre irisée sertis entre des côtes d'argent ;
   des colliers de perles pendent en festons sous la lèvre, une grosse perle orne le nœud. Effets : reflets nacrés qui scintillent. */
CUPS[5]={n:'Coupe des Perles',d:'Un haut calice d’argent aux panneaux de nacre irisée, d’où pendent en festons des colliers de perles fines ; une perle baroque orne le nœud.',mat:'argent · nacre · perles fines',
  stone:()=>M.marbleBlanc,trim:()=>M.silver,plq:'silver',sides:8,pr:.24,
build(g,o,fx,px){const B=mats(),top=o.top;
  g.add(mesh(latheModG([[0,top,'c'],[.16,top,'c'],[.162,top+.012],[.13,top+.03],[.08,top+.055],[.045,top+.09],[.03,top+.14,'c'],[0,top+.14]],128,260,cotes(12,.006,top+.02,top+.08)),B.silver));
  g.add(lathe([[.03,top+.135],[.024,top+.2],[.022,top+.25],[.03,top+.3],[0,top+.3]],B.silver,48));
  const bp=mesh(new THREE.SphereGeometry(.04,32,24),B.pearl);bp.scale.set(1,1.15,1);bp.position.y=top+.215;g.add(bp);g.add(ring(.03,.005,top+.18,B.silver),ring(.03,.005,top+.25,B.silver));
  const y0=top+.29,yR=y0+.36;
  const out=[[0,y0],[.05,y0+.006],[.1,y0+.04],[.14,y0+.11],[.165,y0+.2],[.18,y0+.29],[.195,yR,'c'],[.183,yR,'c'],[.168,y0+.29],[.153,y0+.2],[.128,y0+.11],[.08,y0+.06],[0,y0+.05]];
  g.add(lathe(out,B.silver,128));const fr=radiusAt(out.slice(0,7));
  /* panneaux de nacre : la panse est recouverte, des côtes d'argent les séparent */
  const np=[];for(let i=0;i<=40;i++){const y=y0+.05+i/40*.27;np.push(V2(fr(y)+.0022,y));}
  for(let i=0;i<8;i++){const a=i/8*TAU,pg=new THREE.LatheGeometry(np,16,a+.03,TAU/8-.06);g.add(mesh(pg,B.nacre));
    const rib=[];for(let k=0;k<=20;k++){const y=y0+.05+k/20*.27,r=fr(y)+.003;rib.push([Math.sin(a)*r,y,Math.cos(a)*r]);}g.add(tube(rib,.0045,B.silver,40,8));}
  g.add(ring(.193,.0055,yR-.003,B.silver),ring(fr(y0+.32)+.003,.005,y0+.32,B.silver),ring(fr(y0+.05)+.003,.005,y0+.05,B.silver),beads(fr(y0+.035)+.004,y0+.035,.006,40,B.pearl));
  swags(g,fr,y0+.3,8,.05,.0055,B.pearl,B.pearl);
  const h=yR+.02;
  if(fx){const list=[];const pts=[];for(let i=0;i<8;i++){const a=i/8*TAU+.4,y=y0+.18,r=fr(y)+.006;pts.push(V3(Math.cos(a)*r,y,Math.sin(a)*r));}pts.push(V3(0,top+.25,.04));
    const gl=glints(pts.concat(lathePts(out.slice(0,7),10,8,y0+.1)),{px,s:.045,col:0xfff4fb,life:2.5});g.add(gl);list.push(gl);
    const mo=motes({n:fx>1?36:10,px,seed:52,r:.4,y0:top,y1:h+.3,dir:1,v:.025,life:7,s:.006,a:.7,col:(c,R)=>c.setHSL(.85+R()*.3,.5,.85)});g.add(mo);list.push(mo);
    tickAll(g,list);}
  return h;}};

/* ── JUIN · la Grande Coupe d'Or ──
   La coupe d'honneur par excellence : or jaune poli, haute panse à godrons, deux grandes anses, couvercle et petit soleil ciselé
   au sommet ; rien d'ostentatoire, tout dans les proportions. Effets : un éclat de lumière qui glisse sur l'or, poussière dorée. */
CUPS[6]={n:'Grande Coupe d’Or',d:'La coupe d’honneur par excellence : or jaune poli, panse godronnée, deux grandes anses et un couvercle coiffé d’un soleil ciselé.',mat:'or jaune poli · citrine',
  stone:()=>M.marbleNoir,trim:()=>M.gold,sides:12,pr:.26,
build(g,o,fx,px){const B=mats(),top=o.top;
  g.add(mesh(latheModG([[0,top,'c'],[.17,top,'c'],[.172,top+.014],[.14,top+.032],[.09,top+.055],[.055,top+.09],[.045,top+.14,'c'],[0,top+.14]],128,260,godron(24,.009,top+.025,top+.075)),B.gold));
  g.add(lathe([[.045,top+.135],[.06,top+.16],[.065,top+.175],[.045,top+.2],[.035,top+.24],[.05,top+.26],[0,top+.26]],B.gold,96));
  const y0=top+.25,yR=y0+.38;
  const out=[[0,y0],[.07,y0+.006],[.14,y0+.04],[.19,y0+.1],[.205,y0+.18],[.2,y0+.26],[.2,y0+.33],[.215,yR,'c'],[.202,yR,'c'],[.188,y0+.33],[.188,y0+.26],[.19,y0+.18],[.13,y0+.07],[0,y0+.05]];
  g.add(mesh(latheModG(out,160,260,godron(28,.01,y0+.01,y0+.13,.03)),B.gold));const fr=radiusAt(out.slice(0,8));
  g.add(ring(.214,.006,yR-.003,B.gold),ring(fr(y0+.15)+.003,.006,y0+.15,B.gold),bandMesh(fr,y0+.2,y0+.29,bandTex('JUIN','sun','#c99a3c','#fff0c0'),B.gold,.003));
  for(const s of [-1,1])scrollHandle(g,s,[fr(y0+.11),y0+.11],[.205,yR-.04],.15,.017,B.gold,{thumb:true,leafS:.09});
  const lt=yR+.004,lid=[[.218,lt,'c'],[.22,lt+.012],[.2,lt+.03],[.15,lt+.07],[.09,lt+.1],[.05,lt+.12],[.035,lt+.15],[0,lt+.152]];
  g.add(mesh(latheModG(lid,160,260,godron(24,.007,lt+.03,lt+.09,.02)),B.gold),ring(.216,.006,lt+.008,B.gold));
  const sun=G();sun.position.y=lt+.22;g.add(sun);
  const cit=mesh(brilliantG(.03,.03,16),B.gem(0xfff0b0,0xe09000,1.55,{attenuationDistance:.4}));cit.rotation.x=-PI/2;cit.position.z=.008;sun.add(cit);
  sun.add(at(mesh(new THREE.CylinderGeometry(.038,.038,.012,48),B.gold),0,0,0));sun.children[1].rotation.x=PI/2;
  for(let i=0;i<16;i++){const a=i/16*TAU,r=mesh(new THREE.ConeGeometry(.007,i%2?.035:.055,6),B.gold);const L=i%2?.035:.055;r.position.set(Math.cos(a)*(.04+L/2),Math.sin(a)*(.04+L/2),0);r.rotation.z=a-PI/2;sun.add(r);}
  g.add(tube([[0,lt+.15,0],[0,lt+.17,0]],.01,B.gold,4,8));
  const h=lt+.22+.1;
  if(fx){const list=[];
    const dust=motes({n:fx>1?60:16,px,seed:41,r:.45,y0:top,y1:h+.2,dir:1,v:.03,life:7,s:.006,a:.9,col:(c,R)=>c.setHSL(.11,1,.6+R()*.25)});g.add(dust);list.push(dust);
    const fl=flareSprite(0xffe0a0,.22);fl.position.set(0,lt+.22,.03);g.add(fl);list.push(t=>{fl.material.rotation=t*.1;fl.material.opacity=.5+.3*Math.sin(t*1.4);});
    tickAll(g,list);}
  return h;}};

/* ── JUILLET · la Coupe Nautile ──
   Une coquille de nautile polie jusqu'à la nacre, tenue par des bandeaux de vermeil, posée sur une branche de corail rouge
   que soutient une vague d'argent ; perle au sommet. Effets : bulles qui montent, lumière d'eau sur le socle. */
CUPS[7]={n:'Coupe Nautile',d:'Une coquille de nautile polie jusqu’à la nacre, tenue par des bandeaux de vermeil, sur une branche de corail rouge que porte une vague d’argent.',mat:'nautile · nacre · vermeil · corail · argent',
  stone:()=>M.lapis,trim:()=>M.silver,plq:'silver',sides:48,pr:.26,
build(g,o,fx,px){const B=mats(),top=o.top;
  g.add(mesh(latheModG([[0,top,'c'],[.16,top,'c'],[.162,top+.012],[.13,top+.03],[.08,top+.05],[0,top+.055]],128,260,(th,y)=>.008*Math.sin(th*7+y*80)*smooth((y-top-.01)/.02)),B.silver));
  /* vague torsadée */
  for(let k=0;k<3;k++){const pts=[];for(let i=0;i<=30;i++){const u=i/30,a=k/3*TAU+u*TAU*.8,r=.05*(1-u*.5)+.01;pts.push([Math.cos(a)*r,top+.04+u*.12,Math.sin(a)*r]);}g.add(tube(pts,.016,B.silver,60,12,u=>1.2-u*.6));}
  /* branche de corail */
  const coral=new THREE.MeshPhysicalMaterial({color:0xc8283a,roughness:.3,clearcoat:1,clearcoatRoughness:.08,sheen:.4,sheenColor:new THREE.Color(0xff8a8a)});
  const R=rng(14);const br=(p,d,l,n)=>{const e=[p[0]+d.x*l,p[1]+d.y*l,p[2]+d.z*l];g.add(tube([p,[(p[0]+e[0])/2+(R()-.5)*.01,(p[1]+e[1])/2,(p[2]+e[2])/2+(R()-.5)*.01],e],.009*(n+1)/3,coral,10,8,u=>1-u*.3));
    if(n>0)for(const s of [-1,1])br(e,d.clone().applyAxisAngle(V3(0,0,1),s*.5+(R()-.5)*.3).applyAxisAngle(V3(0,1,0),R()*2),l*.75,n-1);else g.add(at(mesh(new THREE.SphereGeometry(.007,8,6),coral),...e));};
  br([0,top+.15,0],V3(0,1,0),.08,2);
  /* le nautile : spirale logarithmique, chaque tour enveloppe le précédent ; l'ouverture nacrée en haut */
  const sh=G();sh.position.set(0,top+.36,0);g.add(sh);
  /* coupelle de vermeil qui reçoit la coquille */
  g.add(lathe([[0,top+.2],[.03,top+.205],[.06,top+.23],[.075,top+.26],[.07,top+.265],[.055,top+.24],[0,top+.225]],B.gold,64));for(let i=0;i<5;i++){const a=i/5*TAU,l=mesh(acanthusG(),B.gold);l.scale.setScalar(.07);l.position.set(Math.cos(a)*.06,top+.24,Math.sin(a)*.06);orient(l,V3(Math.cos(a)*.7,1,Math.sin(a)*.7),V3(Math.cos(a),0,Math.sin(a)));g.add(l);}
  const kk=.17,w=.488,th1=PI*.5,D=th=>.17*Math.exp(kk*(th-th1));
  const ext=new THREE.MeshPhysicalMaterial({map:nautTex(),color:0xffffff,roughness:.16,clearcoat:1,clearcoatRoughness:.03,iridescence:.35,iridescenceIOR:1.6,iridescenceThicknessRange:[200,500]});
  /* chaque section va de l'axe jusqu'au bord extérieur : l'ombilic est fermé, les tours précédents sont enveloppés */
  const RO=th=>D(th)*(1+w),shellG=(sc)=>surfG(200,44,(u,v)=>{const th=th1-(1-u)*TAU*1.05,ro=RO(th),rc=ro/2,ph=v*TAU,c=Math.cos(th),s2=Math.sin(th),r=rc+Math.cos(ph)*rc*sc;
    return [c*r,s2*r,Math.sin(ph)*ro*.36*sc];});
  sh.add(mesh(shellG(1),ext));const inner=mesh(shellG(.95),B.nacre.clone());inner.material.side=THREE.BackSide;sh.add(inner);
  /* bandeaux de vermeil autour du tube */
  for(const th of [th1-1.2,th1-3.3]){const ro=RO(th),rg=mesh(new THREE.TorusGeometry(ro/2*1.01,.0065,10,80),B.gold);rg.position.set(Math.cos(th)*ro/2,Math.sin(th)*ro/2,0);
    rg.lookAt(rg.position.clone().add(V3(-Math.sin(th),Math.cos(th),0)));rg.scale.set(1,.72,1);sh.add(rg);}
  const ro1=RO(th1),lip=mesh(new THREE.TorusGeometry(ro1/2,.0075,10,80),B.gold);lip.position.set(0,ro1/2,0);lip.lookAt(V3(-1,ro1/2,0));lip.scale.set(1,.72,1);sh.add(lip);
  const pr=mesh(new THREE.SphereGeometry(.026,32,24),B.pearl);pr.position.set(0,ro1+.035,0);sh.add(pr);
  sh.add(tube([[0,ro1-.005,0],[0,ro1+.012,0]],.005,B.gold,4,8));
  g.add(tube([[0,top+.27,0],[0,top+.32,0]],.012,B.gold,6,10));
  const h=top+.36+.17*1.488+.08;
  if(fx){const list=[];
    const bub=particles({n:fx>1?50:14,px,tex:bubbleTex(),spawn:(()=>{const R=rng(55);return(p,init)=>{const a=R()*TAU,rr=R()*.25;p.x=Math.cos(a)*rr;p.z=Math.sin(a)*rr;p.y=top+R()*(init?h:.05);p.vy=.04+R()*.06;p.life=4+R()*3;p.age=init?R()*p.life:0;p.s=.008+R()*.014;p.a=.7;p.c.setRGB(.8,.95,1);p.ph=R()*TAU;};})(),
      step:(p,dt,t)=>{p.y+=p.vy*dt;p.x+=Math.sin(t*3+p.ph)*.0008;}});g.add(bub);list.push(bub);
    const cm=new THREE.ShaderMaterial({transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,uniforms:{uT:{value:0}},
      vertexShader:'varying vec2 vUv;void main(){vUv=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
      fragmentShader:'uniform float uT;varying vec2 vUv;float c(vec2 p){vec2 i=p;float k=0.;for(int n=0;n<4;n++){float t=uT*(1.-3.5/float(n+1));i=p+vec2(cos(t-i.x)+sin(t+i.y),sin(t-i.y)+cos(t+i.x));k+=1./max(.001,length(vec2(p.x/(sin(i.x+t)/.006+.0001),p.y/(cos(i.y+t)/.006+.0001))));}k/=4.;return clamp(pow(max(0.,1.17-pow(k,1.4)),8.),0.,2.);}void main(){vec2 q=vUv-.5;float f=smoothstep(.5,.2,length(q));gl_FragColor=vec4(vec3(.45,.8,1.)*c(vUv*7.)*f*.45,1.);}'});
    g.add(disc(.3,top+.002,cm));list.push((t)=>{cm.uniforms.uT.value=t*.6;});
    tickAll(g,list);}
  return h;}};

/* ── AOÛT · la Coupe de Feu ──
   Une coupe d'obsidienne noire, veinée de fissures de lave incandescente qui respirent, prise dans une cage de vermeil
   à huit montants ; lèvre crénelée en flammes d'or. Effets : braises qui s'envolent, lueur de forge au cœur. */
CUPS[8]={n:'Coupe de Feu',d:'Une coupe d’obsidienne veinée de lave incandescente, prise dans une cage de vermeil à huit montants, la lèvre crénelée de flammes d’or.',mat:'obsidienne · lave · vermeil · grenats',
  stone:()=>M.marbleNoir,trim:()=>M.goldOld,sides:8,pr:.26,
build(g,o,fx,px){const B=mats(),top=o.top,lt=lavaTex();
  const obs=new THREE.MeshPhysicalMaterial({color:0xffffff,map:lt.map,emissive:0xffffff,emissiveMap:lt.em,emissiveIntensity:2.2,roughness:.08,clearcoat:1,clearcoatRoughness:.02,envMapIntensity:1.6});
  g.add(lathe([[0,top,'c'],[.17,top,'c'],[.172,top+.014],[.14,top+.03],[.09,top+.05],[.05,top+.08],[.04,top+.12,'c'],[0,top+.12]],obs,128));g.add(ring(.171,.006,top+.008,B.goldOld));
  g.add(lathe([[.04,top+.115],[.06,top+.14],[.065,top+.16],[.04,top+.19],[.035,top+.23],[.055,top+.25],[0,top+.25]],B.goldOld,96));
  const gar=B.gem(0xffb0a0,0x8a0a0a,1.79,{attenuationDistance:.05});for(let i=0;i<6;i++){const a=i/6*TAU,gm=mesh(brilliantG(.012,.014,10),gar);gm.position.set(Math.cos(a)*.064,top+.152,Math.sin(a)*.064);orient(gm,V3(Math.cos(a),0,Math.sin(a)),V3(0,1,0));g.add(gm);}
  const y0=top+.24,yR=y0+.3;
  const out=[[0,y0],[.07,y0+.006],[.15,y0+.04],[.21,y0+.1],[.24,y0+.18],[.25,y0+.25],[.255,yR,'c'],[.24,yR,'c'],[.235,y0+.25],[.225,y0+.18],[.19,y0+.11],[.12,y0+.06],[0,y0+.05]];
  g.add(lathe(out,obs,160));const fr=radiusAt(out.slice(0,7));
  /* cage de vermeil */
  for(let i=0;i<8;i++){const a=i/8*TAU+PI/8,pts=[];for(let k=0;k<=16;k++){const y=y0+.02+k/16*(yR-y0-.02),r=fr(y)+.006;pts.push([Math.cos(a)*r,y,Math.sin(a)*r]);}g.add(tube(pts,.006,B.goldOld,40,8));
    const st=mesh(new THREE.SphereGeometry(.009,10,8),B.goldOld);const y=y0+.16,r=fr(y)+.008;st.position.set(Math.cos(a)*r,y,Math.sin(a)*r);g.add(st);}
  g.add(ring(fr(y0+.03)+.004,.007,y0+.03,B.goldOld),ring(.255,.007,yR-.004,B.goldOld));
  /* flammes d'or sur la lèvre */
  const flame=new THREE.Shape();flame.moveTo(-.03,0);flame.bezierCurveTo(-.03,.04,-.005,.05,-.008,.09);flame.bezierCurveTo(.012,.06,.03,.04,.03,0);flame.lineTo(-.03,0);
  const fg=new THREE.ExtrudeGeometry(flame,{depth:.004,bevelEnabled:true,bevelThickness:.003,bevelSize:.003,bevelSegments:2,curveSegments:12});fg.translate(0,0,-.002);
  for(let i=0;i<16;i++){const a=i/16*TAU,f=mesh(fg,B.goldOld);const s=i%2?.7:1;f.scale.set(s,s,1);f.position.set(Math.cos(a)*.252,yR-.004,Math.sin(a)*.252);f.rotation.y=-a+PI/2;g.add(f);}
  const heart=glowSprite(0xff6a10,.45,.25);heart.position.y=yR-.02;g.add(heart);
  const h=yR+.09;
  if(fx){const list=[];
    const em=motes({n:fx>1?70:18,px,seed:71,r:.22,y0:yR-.05,y1:h+.6,dir:1,v:.1,life:3.5,s:.008,a:1,drift:.05,col:(c,R)=>c.setHSL(.03+R()*.07,1,.55)});g.add(em);list.push(em);
    list.push(t=>{const k=.7+.3*Math.sin(t*1.3)*Math.sin(t*2.9+1);obs.emissiveIntensity=1.8+.9*k;heart.material.opacity=.18+.12*k;lt.em.offset.y=t*.003;});
    tickAll(g,list);}
  return h;}};

/* ── SEPTEMBRE · la Coupe d'Améthyste ──
   Une coupe Renaissance taillée dans un cristal d'améthyste à côtes, montée d'or émaillé noir et blanc ; pied et nœud de cristal,
   médaillons de perles. Effets : reflets violets qui scintillent dans la taille, lumière pourpre au fond de la coupe. */
CUPS[9]={n:'Coupe d’Améthyste',d:'Une coupe Renaissance taillée dans un cristal d’améthyste à côtes, montée d’or émaillé noir et blanc, rehaussée de perles.',mat:'cristal d’améthyste · or émaillé · perles',
  stone:()=>M.marbleNoir,trim:()=>M.gold,sides:8,pr:.25,
build(g,o,fx,px){const B=mats(),top=o.top;
  const am=new THREE.MeshPhysicalMaterial({color:0xe6ccff,metalness:0,roughness:.04,transmission:.9,thickness:.25,ior:1.54,attenuationColor:new THREE.Color(0x8a3ad8),attenuationDistance:.22,
    specularIntensity:1,envMapIntensity:2.2,clearcoat:1,clearcoatRoughness:.02,emissive:0x2a0a4a,emissiveIntensity:.5,dispersion:2});
  const enW=B.enamel(0xf4f0ea),enB=B.enamel(0x0c0a10);
  g.add(lathe([[0,top,'c'],[.15,top,'c'],[.152,top+.012],[.13,top+.026],[.08,top+.04],[0,top+.045]],B.gold,128));
  g.add(mesh(latheModG([[.075,top+.04],[.07,top+.06],[.05,top+.09],[.04,top+.12],[0,top+.12]],12,260,()=>0).toNonIndexed(),am));
  const kn=mesh(new THREE.SphereGeometry(.05,10,6).toNonIndexed(),am);kn.position.y=top+.15;g.add(kn);g.add(ring(.04,.006,top+.12,B.gold),ring(.04,.006,top+.18,B.gold));
  g.add(lathe([[.04,top+.18],[.03,top+.22],[.05,top+.24],[0,top+.24]],B.gold,64));
  const y0=top+.23,yR=y0+.26;
  const out=[[0,y0],[.07,y0+.006],[.15,y0+.04],[.21,y0+.1],[.235,y0+.17],[.24,yR,'c'],[.226,yR,'c'],[.22,y0+.17],[.195,y0+.11],[.12,y0+.06],[0,y0+.05]];
  const bw=mesh(latheModG(out,160,260,cotes(14,.012,y0+.02,yR-.03)),am);g.add(bw);const fr=radiusAt(out.slice(0,6));
  /* monture d'or émaillé : lèvre et base, cartouches noir et blanc */
  g.add(ring(.24,.007,yR-.003,B.gold),ring(fr(y0+.04)+.002,.006,y0+.04,B.gold));
  const ml=[];for(let i=0;i<=8;i++){const y=yR-.035+i/8*.03;ml.push(V2(fr(y)+.003,y));}g.add(mesh(new THREE.LatheGeometry(ml,160),B.gold));
  for(let i=0;i<14;i++){const a=i/14*TAU,w=G(),y=yR-.02,r=fr(y)+.006;w.position.set(Math.cos(a)*r,y,Math.sin(a)*r);w.lookAt(Math.cos(a)*3,y,Math.sin(a)*3);g.add(w);
    const e=mesh(new THREE.BoxGeometry(.022,.012,.004),i%2?enB:enW);w.add(e);}
  for(let i=0;i<4;i++){const a=i/4*TAU+PI/4,w=G(),y=y0+.12,r=fr(y)+.004;w.position.set(Math.cos(a)*r,y,Math.sin(a)*r);w.lookAt(Math.cos(a)*3,y,Math.sin(a)*3);g.add(w);
    const p=mesh(new THREE.SphereGeometry(.014,20,16),B.pearl);p.position.z=.008;w.add(p);w.add(mesh(new THREE.TorusGeometry(.017,.004,8,30),B.gold));
    for(const s of [-1,1]){const l=tube([[0,-.02,0],[s*.012,-.05,.002],[0,-.08,0]],.0025,B.gold,12,6);w.add(l);}}
  const glow=glowSprite(0xb070ff,.4,.25);glow.position.y=y0+.12;g.add(glow);
  const h=yR+.02;
  if(fx){const list=[];
    const gl=glints(lathePts(out.slice(0,6),fx>1?28:10,11,y0+.04),{px,s:.045,col:0xe6d0ff,life:2.2});g.add(gl);list.push(gl);
    list.push(t=>{glow.material.opacity=.2+.07*Math.sin(t*1.1);});tickAll(g,list);}
  return h;}};

/* ── OCTOBRE · la Coupe de Malachite ──
   Une large tazza impériale : vasque de malachite aux veines concentriques sur un haut pied de bronze doré, frise d'oves,
   anses en têtes de bélier stylisées. Effets : feuilles d'automne de cuivre et d'or qui tombent, poussière dorée. */
CUPS[10]={n:'Coupe de Malachite',d:'Une large tazza impériale en malachite aux veines concentriques, montée sur un haut pied de bronze doré à frise d’oves.',mat:'malachite · bronze doré',
  stone:()=>M.ebony,trim:()=>M.goldOld,sides:4,pr:.26,ph:.11,
build(g,o,fx,px){const B=mats(),top=o.top;
  const mal=new THREE.MeshPhysicalMaterial({map:malachiteTex(),color:0xffffff,roughness:.14,clearcoat:1,clearcoatRoughness:.03,envMapIntensity:1.3});
  g.add(at(mesh(new THREE.BoxGeometry(.22,.025,.22),B.goldOld),0,top+.0125,0));
  g.add(mesh(latheModG([[0,top+.025,'c'],[.1,top+.025,'c'],[.1,top+.04],[.08,top+.06],[.055,top+.09],[.045,top+.12,'c'],[0,top+.12]],96,260,godron(16,.007,top+.04,top+.09)),B.goldOld));
  g.add(lathe([[.045,top+.12],[.05,top+.14],[.04,top+.17],[.035,top+.22],[.04,top+.28],[.06,top+.3],[.07,top+.32],[0,top+.32]],mal,64));
  g.add(ring(.05,.006,top+.14,B.goldOld),ring(.06,.006,top+.3,B.goldOld),eggDart(.04,top+.2,16,.006,B.goldOld));
  const y0=top+.32,yR=y0+.13;
  const out=[[0,y0],[.08,y0+.006],[.18,y0+.03],[.26,y0+.07],[.3,y0+.11],[.31,yR,'c'],[.296,yR,'c'],[.285,y0+.11],[.25,y0+.08],[.17,y0+.05],[0,y0+.04]];
  g.add(lathe(out,mal,192));const fr=radiusAt(out.slice(0,6));
  g.add(ring(.31,.008,yR-.003,B.goldOld),eggDart(.312,yR-.018,70,.008,B.goldOld),ring(fr(y0+.02)+.003,.007,y0+.02,B.goldOld));
  for(let i=0;i<8;i++){const a=i/8*TAU,ac=mesh(acanthusG(),B.goldOld);ac.scale.setScalar(.06);const y=y0+.015,r=fr(y);ac.position.set(Math.cos(a)*r,y,Math.sin(a)*r);orient(ac,V3(Math.cos(a)*1.2,1,Math.sin(a)*1.2),V3(Math.cos(a),0,Math.sin(a)));g.add(ac);}
  for(const s of [-1,1]){const sp=[];for(let i=0;i<=30;i++){const a=i/30*TAU*1.2,r=.035*(1-i/40);sp.push([s*(.33+Math.cos(a)*r*.3),y0+.08+Math.sin(a)*r,Math.cos(a)*r]);}g.add(tube(sp,.009,B.goldOld,60,10,u=>1.2-u*.5));
    g.add(tube([[s*.3,yR-.01,0],[s*.33,yR+.01,0],[s*.345,y0+.1,0]],.01,B.goldOld,20,10));}
  const h=yR+.03;
  if(fx){const list=[];
    const mW=v=>Math.pow(Math.sin(PI*Math.min(1,v)),.85)*(.7+.3*Math.abs(Math.sin(v*PI*5.5)));
    const maple=palmG({n:5,spread:.72,L:1,W:.32,dec:.2,w:mW,fold:.15,curl:-.08});const lm=new THREE.MeshPhysicalMaterial({color:0xffffff,roughness:.35,metalness:.8,side:THREE.DoubleSide});
    const fl=flutter({n:fx>1?16:5,geo:maple,mat:lm,s:.045,r0:.2,r1:.5,y0:top-.05,y1:h+.5,vy:.07,swirl:.25,sw:.12,seed:12,col:(r)=>new THREE.Color().setHSL(.05+r()*.07,.8,.45+r()*.15)});g.add(fl);list.push(fl);
    const dust=motes({n:fx>1?40:12,px,seed:66,r:.5,y0:top,y1:h+.3,dir:0,life:7,s:.006,a:.8,drift:.06,col:(c,R)=>c.setHSL(.1,.9,.6+R()*.2)});g.add(dust);list.push(dust);
    tickAll(g,list);}
  return h;}};

/* ── DÉCEMBRE · la Coupe de Matière Noire ──
   Un calice noir comme le vide, fût et lèvre de platine ; dans la coupe tourne une galaxie, et au-dessus flotte une sphère
   de matière noire cerclée d'un anneau de lumière. Effets : poussière d'étoiles aspirée en spirale, galaxie qui tourne, sphère qui pulse. */
CUPS[12]={n:'Coupe de Matière Noire',d:'Un calice noir comme le vide, monté de platine ; dans la coupe tourne une galaxie, et au-dessus flotte une sphère de matière noire cerclée de lumière.',mat:'verre noir · platine · saphirs · matière noire',
  stone:()=>M.marbleNoir,trim:()=>M.platinum,plq:'silver',sides:48,pr:.25,
build(g,o,fx,px){const B=mats(),top=o.top;
  const blk=new THREE.MeshPhysicalMaterial({color:0x050409,roughness:.05,metalness:.2,clearcoat:1,clearcoatRoughness:.02,iridescence:.6,iridescenceIOR:1.8,iridescenceThicknessRange:[300,900],envMapIntensity:1.6,emissive:0xffffff});
  const NU={uT:{value:0}};blk.onBeforeCompile=sh=>{sh.uniforms.uT=NU.uT;
    sh.vertexShader=sh.vertexShader.replace('#include <common>','#include <common>\nvarying vec3 vNW;').replace('#include <project_vertex>','#include <project_vertex>\nvNW=(modelMatrix*vec4(transformed,1.0)).xyz;');
    sh.fragmentShader=sh.fragmentShader.replace('#include <common>','#include <common>\nuniform float uT;varying vec3 vNW;float h3(vec3 p){return fract(sin(dot(p,vec3(127.1,311.7,74.7)))*43758.5453);}float n3(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(mix(h3(i),h3(i+vec3(1,0,0)),f.x),mix(h3(i+vec3(0,1,0)),h3(i+vec3(1,1,0)),f.x),f.y),mix(mix(h3(i+vec3(0,0,1)),h3(i+vec3(1,0,1)),f.x),mix(h3(i+vec3(0,1,1)),h3(i+1.),f.x),f.y),f.z);}float fb(vec3 p){float a=.5,s=0.;for(int i=0;i<5;i++){s+=a*n3(p);p*=2.03;a*=.5;}return s;}')
      .replace('#include <emissivemap_fragment>','vec3 q=vNW*7.+vec3(0.,uT*.12,0.);float neb=fb(q+fb(q*1.7-uT*.05)*1.6);neb=pow(smoothstep(.45,.95,neb),2.);float st=step(.992,h3(floor(vNW*260.)));totalEmissiveRadiance=mix(vec3(.25,.08,.6),vec3(.1,.45,1.),fb(q*.7))*neb*1.3+vec3(.9,.9,1.)*st*.8;');};
  blk.customProgramCacheKey=()=>'rvneb';
  g.add(lathe([[0,top,'c'],[.16,top,'c'],[.162,top+.012],[.13,top+.028],[.08,top+.045],[.05,top+.07],[.035,top+.11,'c'],[0,top+.11]],blk,128));g.add(ring(.162,.005,top+.008,B.platinum));
  g.add(lathe([[.035,top+.1],[.025,top+.16],[.022,top+.22],[.03,top+.28],[.05,top+.3],[0,top+.3]],B.platinum,64));
  const sap=B.gem(0xb8c8ff,0x0a1a8a,1.77,{attenuationDistance:.06});for(let i=0;i<6;i++){const a=i/6*TAU,s=mesh(brilliantG(.01,.012,10),sap);s.position.set(Math.cos(a)*.028,top+.19,Math.sin(a)*.028);orient(s,V3(Math.cos(a),0,Math.sin(a)),V3(0,1,0));g.add(s);}
  const y0=top+.29,yR=y0+.26;
  const out=[[0,y0],[.06,y0+.006],[.13,y0+.04],[.19,y0+.11],[.22,y0+.19],[.235,yR,'c'],[.222,yR,'c'],[.205,y0+.19],[.176,y0+.12],[.1,y0+.06],[0,y0+.05]];
  g.add(lathe(out,blk,160));g.add(ring(.234,.006,yR-.003,B.platinum),ring(.18,.004,y0+.1,B.platinum));
  /* galaxie dans la coupe */
  const gm=new THREE.ShaderMaterial({transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,side:THREE.DoubleSide,uniforms:{uT:{value:0}},
    vertexShader:'varying vec2 vUv;void main(){vUv=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader:'uniform float uT;varying vec2 vUv;float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+1.),f.x),f.y);}'
      +'void main(){vec2 q=vUv-.5;float r=length(q)*2.;float a=atan(q.y,q.x);float sw=a+r*5.-uT*.35;float arms=pow(.5+.5*cos(sw*2.),3.);float d=n(vec2(cos(sw),sin(sw))*3.+r*4.)*.6+.4;'
      +'float core=exp(-r*r*14.);vec3 c=mix(vec3(.35,.2,.9),vec3(.2,.6,1.),r)*arms*d*(1.-r)*1.2+vec3(1.,.85,.7)*core*1.4;float st=step(.985,h(floor(vUv*220.)))*(1.-r);c+=st*.9;gl_FragColor=vec4(c*smoothstep(1.,.75,r),1.);}'});
  const gd=mesh(new THREE.CircleGeometry(.205,64),gm);gd.rotation.x=-PI/2;gd.position.y=yR-.012;g.add(gd);const gin=glowSprite(0x7a5aff,.5,.35);gin.position.y=yR-.02;g.add(gin);
  /* sphère de matière noire et son anneau */
  const sy=yR+.2,orb=mesh(new THREE.SphereGeometry(.07,48,32),new THREE.MeshPhysicalMaterial({color:0x000000,roughness:.0,metalness:0,clearcoat:1,clearcoatRoughness:0,envMapIntensity:2}));orb.position.y=sy;g.add(orb);
  const rm=new THREE.ShaderMaterial({transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,side:THREE.DoubleSide,uniforms:{uT:{value:0}},
    vertexShader:'varying vec2 vUv;void main(){vUv=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader:'uniform float uT;varying vec2 vUv;void main(){vec2 q=vUv-.5;float r=length(q)*2.;float a=atan(q.y,q.x);float band=smoothstep(.5,.62,r)*smoothstep(1.,.7,r);float s=.6+.4*sin(a*9.+uT*2.)*sin(a*5.-uT*1.3);vec3 c=mix(vec3(1.,.75,.45),vec3(.55,.6,1.),r)*band*s*1.6;gl_FragColor=vec4(c,1.);}'});
  const disk=mesh(new THREE.PlaneGeometry(.38,.38),rm);disk.position.y=sy;disk.rotation.x=-PI/2+.32;g.add(disk);
  const halo=glowSprite(0x8a7aff,.42,.35);halo.position.y=sy;g.add(halo);
  const h=sy+.12;
  if(fx){const list=[];
    const sd=particles({n:fx>1?120:30,px,spawn:(()=>{const R=rng(81);return(p,init)=>{p.a0=R()*TAU;p.rad=.18+R()*.3;p.y=sy+(R()-.5)*.3;p.life=4+R()*4;p.age=init?R()*p.life:0;p.s=.004+R()*.009;p.a=.9;p.c.setHSL(.62+R()*.15,.7,.7+R()*.2);};})(),
      step:(p,dt,t)=>{const f=p.age/p.life;const r=p.rad*(1-f*.85);p.a0+=dt*(.4+.5/Math.max(.05,r));p.x=Math.cos(p.a0)*r;p.z=Math.sin(p.a0)*r*.9;p.y+=(sy-p.y)*dt*.6;}});g.add(sd);list.push(sd);
    list.push(t=>{NU.uT.value=t;gm.uniforms.uT.value=t;rm.uniforms.uT.value=t;const k=.5+.5*Math.sin(t*1.6);halo.material.opacity=.22+.18*k;halo.scale.setScalar(.38+.08*k);disk.rotation.z=t*.2;orb.position.y=sy+.01*Math.sin(t*.9);});
    tickAll(g,list);}
  return h;}};
/* ─────────────── fabrique ─────────────── */
export const CUP_LIST=()=>Array.from({length:12},(_,i)=>({m:i+1,n:CUPS[i+1]?CUPS[i+1].n:'Coupe de '+MOIS[i],d:CUPS[i+1]?CUPS[i+1].d:'',mat:CUPS[i+1]?CUPS[i+1].mat:'',ready:!!CUPS[i+1]}));
export function makeCup(m,opt){
  opt=opt||{};mats();const c=CUPS[m],g=G(),px=opt.px||{value:600},fx=opt.fx===undefined?2:opt.fx;
  const lab=MOIS[m-1].toUpperCase();
  const pl=plinth({stone:c&&c.stone?c.stone():M.ebony,trim:c&&c.trim?c.trim():M.goldSat,l1:'COUPE DE '+lab,l2:'Tournoi R·Vision · '+(opt.annee||new Date().getFullYear()),plq:c&&c.plq,sides:c&&c.sides,r:c&&c.pr,h:c&&c.ph});
  g.add(pl);
  let h=.5;
  if(c)h=c.build(g,{top:pl.userData.top,annee:opt.annee},fx,px)||h;
  else{g.add(lathe([[0,.15],[.2,.15],[.05,.3],[.05,.5],[.25,.85],[0,.8]],M.gold));}
  g.userData.h=h;g.userData.info={m,n:c?c.n:'Coupe de '+MOIS[m-1],d:c?c.d:'',mat:c?c.mat:''};
  if(!g.userData.tick)g.userData.tick=()=>{};
  /* opt.globe : sous un globe de verre, pas de particules qui s'échappent (seules les lueurs et les matières vivent) */
  if(opt.globe)g.traverse(o=>{if(o.userData.fxp)o.visible=false;});
  g.traverse(o=>{if(o.isMesh){o.castShadow=true;o.receiveShadow=true;}});
  return g;}

/* ─────────────── titres du tournoi ───────────────
   Un titre par coupe gagnée (« Vainqueur du tournoi de novembre 2026 ») et trois titres secrets, invisibles tant qu'ils
   ne sont pas obtenus : 2 victoires, 5 victoires, 10 victoires. Calculés depuis la liste des coupes (clé _trophees,
   publiée dans la fiche : aucune règle Firebase à changer). */
export const SECRETS=[{n:2,t:'Le Récidiviste',d:'Deux tournois remportés'},{n:5,t:'Jurisprudence constante',d:'Cinq tournois remportés'},{n:10,t:'Grand Arrêt',d:'Dix tournois remportés'}];
export function titres(tr){const L=(Array.isArray(tr)?tr:[]).filter(x=>x&&x.m).slice().sort((a,b)=>a.m-b.m),n=L.length;
  const mois=L.map(x=>({t:'Vainqueur du tournoi de '+MOIS[(x.m%100)-1]+' '+Math.floor(x.m/100),m:x.m,secret:false}));
  const sec=SECRETS.filter(s=>n>=s.n).map(s=>({t:s.t,d:s.d,secret:true,n:s.n}));
  return {n,secrets:sec.reverse(),mois:mois.reverse(),phare:sec.length?sec[0].t:(mois.length?mois[0].t:'')};}
