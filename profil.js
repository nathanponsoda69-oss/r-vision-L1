/* ═══════════════════════════════════════════════════════════════════════════════
   R·VISION — LA CARTE DE PROFIL (style « noble »)
   Une vraie carte, à la manière des cartes de profil des jeux : portrait cerclé d'or, pseudo gravé, titre choisi,
   cinq cours mis en avant, rythme de travail, et l'étagère du palmarès (coupes du tournoi et objets de la collection).

   API : window.RVCARD
     .open({own:true, onSwitch})     ta carte (modifiable) — onSwitch : « Changer de profil »
     .open({data})                   la carte d'un autre joueur (lecture seule), d'après sa fiche publique
     .close()
   Données de la carte : clé rvision_<profil>_carte = {t: titre, c: [clés de cours ≤ 5], s: [palmarès ≤ 5]}
     palmarès : 'c:202611' (coupe du tournoi de novembre 2026) ou 'o:crapaud' (objet de la collection)
   La clé est synchronisée avec le reste du profil (mode en ligne) et publiée dans la fiche (st.card).
   Vignettes : profil/coupes/coupe_MM.webp, profil/objets/<id>.webp — fond : profil/cartes/bibliotheque.webp
   ═══════════════════════════════════════════════════════════════════════════════ */
(function(){
'use strict';
if(window.RVCARD)return;
const BASE=(()=>{try{return new URL('.',document.currentScript.src).href;}catch(e){return '';}})();
const LS={get:k=>{try{return localStorage.getItem(k);}catch(e){return null;}},set:(k,v)=>{try{localStorage.setItem(k,v);}catch(e){}}};
const J=(s,d)=>{try{const v=JSON.parse(s);return v==null?d:v;}catch(e){return d;}};
const esc=t=>String(t==null?'':t).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const cur=()=>LS.get('rvision_current_user')||'';
const MOIS=['janvier','février','mars','avril','mai','juin','juillet','août','septembre','octobre','novembre','décembre'];
const mLbl=m=>MOIS[(m%100)-1]+' '+Math.floor(m/100);
const CUPN=['Coupe de Glace','Coupe Royale','Coupe des Jardins','Vase de Sèvres','Coupe des Perles','Grande Coupe d’Or','Coupe Nautile','Coupe de Feu','Coupe d’Améthyste','Coupe de Malachite','Coupe du Chêne d’Ambre','Coupe de Matière Noire'];
/* objets de la collection (mêmes identifiants que la bibliothèque) */
const OBJ={fiole_lune:"Fiole d'eau de lune",bougie:'Bougie éternelle',plume:'Plume et encrier',parchemin:'Parchemin scellé',cle:'Clé de fer',mortier:"Mortier d'herboriste",sablier:'Sablier de poche',
  champignons:'Champignons lumineux',fiole_azur:"Fiole d'azur",chapeau:'Chapeau pointu',balai:'Balai de saule',crapaud:'Crapaud des marais',cape:"Cape d'étudiant",chaudron:'Chaudron',
  lanterne:'Lanterne',baton:'Bâton de mage',fiole_amethyste:"Fiole d'améthyste",boussole:'Boussole',grimoire:'Grimoire',boule:'Boule de cristal',fiole_aurore:"Fiole d'aurore",
  balance:'Balance de Thémis',phenix:'Plume de phénix',etoile:"Cœur d'étoile",codex:'Codex originel'};
const SECRETS=[[10,'Grand Arrêt'],[5,'Jurisprudence constante'],[2,'Le Récidiviste']];
const BASE_TITLES=['Apprenti juriste','Étudiant de R·Vision'];

/* ─────────────── données ─────────────── */
function cardKey(u){return 'rvision_'+u+'_carte';}
function readCfg(u){const c=J(LS.get(cardKey(u)),{})||{};return {t:typeof c.t==='string'?c.t:'',c:Array.isArray(c.c)?c.c.slice(0,5):[],s:Array.isArray(c.s)?c.s.slice(0,5):[]};}
function writeCfg(u,c){const o={t:c.t||'',c:(c.c||[]).slice(0,5),s:(c.s||[]).slice(0,5),u:Date.now()};LS.set(cardKey(u),JSON.stringify(o));
  try{window.dispatchEvent(new CustomEvent('rvision:carte',{detail:o}));}catch(e){}}
function titlesFrom(tr){const L=(tr||[]).filter(x=>x&&x.m).sort((a,b)=>b.m-a.m),n=L.length,out=[];
  SECRETS.forEach(([k,t])=>{if(n>=k)out.push({t,sec:true});});L.forEach(x=>out.push({t:'Vainqueur du tournoi de '+mLbl(x.m)}));BASE_TITLES.forEach(t=>out.push({t}));return out;}
function ownData(){
  const u=cur(),st=(window.RVO&&RVO.myStats)?(()=>{try{return RVO.myStats();}catch(e){return null;}})():null;
  const tr=J(LS.get('rvision_'+u+'_trophees'),[])||[],bib=J(LS.get('rvision_'+u+'_biblio'),{})||{},owned=bib.owned||{};
  let xp=0;try{for(let i=0;i<localStorage.length;i++){const k=localStorage.key(i);if(k&&k.indexOf('rvision_'+u+'_')===0&&/_xp$/.test(k))xp+=+localStorage.getItem(k)||0;}}catch(e){}
  const av=window.RVAV?RVAV.get(u):'';
  return {own:true,n:u,av,tr,owned,xp:Math.round(xp),courses:st&&st.c||[],wk:st&&st.wk||[],serie:st&&st.st||0,total:st&&st.tt||0,cfg:readCfg(u)};}
function otherData(p){const s=p.st||{},cd=s.card||{};
  return {own:false,rank:p.rank||0,mpts:p.mpts||0,n:p.n||'—',av:p.a||'',tr:p.tr||[],owned:null,xp:0,courses:s.c||[],wk:s.wk||[],serie:s.st||0,total:s.tt||0,cfg:{t:cd.t||'',c:cd.c||[],s:cd.s||[]}};}
const avUrl=id=>id?(window.RVAV?RVAV.url(id):BASE+'avatars/'+id+'.webp'):'';
function shelfItem(id){if(!id)return null;const [k,v]=id.split(':');
  if(k==='c'){const m=+v;if(!m)return null;return {id,img:BASE+'profil/coupes/coupe_'+String(m%100).padStart(2,'0')+'.webp',n:'Coupe de '+mLbl(m),sub:CUPN[(m%100)-1]};}
  if(k==='o'&&OBJ[v])return {id,img:BASE+'profil/objets/'+v+'.webp',n:OBJ[v],sub:'Collection'};return null;}
function chosenCourses(d){const all=d.courses||[],byK={};all.forEach(c=>{if(c.k)byK[c.k]=c;});
  let L=d.cfg.c.map(k=>byK[k]).filter(Boolean);if(!L.length)L=all.slice(0,5);return L.slice(0,5);}
function chosenShelf(d){let L=d.cfg.s.map(shelfItem).filter(Boolean);if(d.cfg.s.length)return L;   // ['-'] : étagère vidée exprès
  if(!L.length&&d.own){const tr=(d.tr||[]).slice().sort((a,b)=>b.m-a.m);L=tr.slice(0,5).map(t=>shelfItem('c:'+t.m)).filter(Boolean);}
  else if(!L.length){L=(d.tr||[]).slice(-5).reverse().map(t=>shelfItem('c:'+t.m)).filter(Boolean);}
  return L;}

/* ─────────────── style ─────────────── */
function css(){if(document.getElementById('rvc-css'))return;const s=document.createElement('style');s.id='rvc-css';const F=BASE+'profil/fonts/';
s.textContent=`
@font-face{font-family:RVCinzel;font-weight:400;src:url(${F}cinzel-latin-400-normal.woff2) format('woff2');font-display:swap}
@font-face{font-family:RVCinzel;font-weight:700;src:url(${F}cinzel-latin-700-normal.woff2) format('woff2');font-display:swap}
@font-face{font-family:RVCormorant;font-weight:600;font-style:italic;src:url(${F}cormorant-garamond-latin-600-italic.woff2) format('woff2');font-display:swap}
@font-face{font-family:RVManrope;font-weight:500;src:url(${F}manrope-latin-500-normal.woff2) format('woff2');font-display:swap}
@font-face{font-family:RVManrope;font-weight:700;src:url(${F}manrope-latin-700-normal.woff2) format('woff2');font-display:swap}
#rvc{position:fixed;inset:0;z-index:80;display:flex;padding:24px;background:rgba(4,3,5,.72);backdrop-filter:blur(8px);-webkit-backdrop-filter:blur(8px);
  opacity:0;pointer-events:none;transition:opacity .45s ease;overflow:auto;font-family:RVManrope,system-ui,sans-serif;color:#f4ecdc}
#rvc.on{opacity:1;pointer-events:auto}
#rvc *{box-sizing:border-box;margin:0;padding:0}
#rvc .cd{margin:auto;width:min(1120px,100%);flex:none;border-radius:18px;position:relative;overflow:hidden;background:linear-gradient(180deg,#15100c,#0c0a0a);
  box-shadow:0 40px 120px rgba(0,0,0,.7),0 0 0 1px rgba(231,194,122,.35);transform:translateY(16px) scale(.985);transition:transform .6s cubic-bezier(.2,.8,.2,1)}
#rvc.on .cd{transform:none}
#rvc .cd::after{content:'';position:absolute;inset:8px;border-radius:12px;border:1px solid rgba(231,194,122,.18);pointer-events:none}
#rvc .nc{height:250px;position:relative;z-index:2;background:url(${BASE}profil/cartes/bibliotheque.webp) center 40%/cover}
#rvc .nc::before{content:'';position:absolute;inset:0;background:linear-gradient(180deg,rgba(12,10,10,0) 30%,rgba(12,10,10,.65) 72%,#110d0b 100%),linear-gradient(90deg,rgba(12,10,10,.55),rgba(12,10,10,0) 45%)}
#rvc .tp{position:absolute;right:22px;top:18px;z-index:4;display:flex;gap:6px}
#rvc .tp button{font:700 10px RVManrope;letter-spacing:.24em;text-transform:uppercase;color:rgba(244,236,220,.82);background:rgba(15,12,11,.55);border:1px solid rgba(231,194,122,.35);padding:9px 13px;cursor:pointer;backdrop-filter:blur(6px)}
#rvc .tp button:hover,#rvc .tp button.on{background:#e7c27a;color:#160f05}
#rvc .id{position:absolute;left:44px;bottom:-62px;z-index:3;display:flex;align-items:flex-end;gap:26px;right:330px}
#rvc .pf{width:150px;height:150px;flex:none;border-radius:50%;position:relative;padding:7px;background:conic-gradient(from 210deg,#7a5418,#f6dc96,#b88534,#fff1c4,#8a5e1c,#f0cc7a,#7a5418);box-shadow:0 10px 40px rgba(0,0,0,.6)}
#rvc .pf .im{width:100%;height:100%;border-radius:50%;display:grid;place-items:center;background:#2a1d14 center/cover no-repeat;image-rendering:pixelated;box-shadow:inset 0 0 0 3px #0f0c0b;font:700 54px RVCinzel;color:#f0cc7a}
#rvc .pf::before{content:'';position:absolute;inset:-12px;border-radius:50%;border:1px solid rgba(231,194,122,.4)}
#rvc .pf::after{content:'✦';position:absolute;left:50%;bottom:-18px;transform:translateX(-50%);color:#f0cc7a;font-size:16px;text-shadow:0 0 12px rgba(240,200,110,.8)}
#rvc .nm{padding-bottom:70px;min-width:0}
#rvc .nm h1{font:700 46px/1.05 RVCinzel;letter-spacing:.06em;background:linear-gradient(180deg,#fff7de 10%,#f0c66a 55%,#a8742a 100%);-webkit-background-clip:text;background-clip:text;color:transparent;filter:drop-shadow(0 2px 10px rgba(0,0,0,.7));white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
#rvc .tt{margin-top:10px;display:inline-flex;align-items:center;gap:12px;font:600 italic 21px RVCormorant;color:#f3dca2;text-shadow:0 2px 12px #000;border:1px solid transparent;padding:2px 6px;margin-left:-6px}
#rvc .tt svg{width:22px;height:22px;flex:none}
#rvc .tt.sec{color:#fff0c4;text-shadow:0 0 16px rgba(255,200,90,.7),0 2px 12px #000}
#rvc .ch{position:absolute;right:30px;bottom:22px;z-index:3;display:flex;gap:10px}
#rvc .ch span{font:700 10px RVManrope;letter-spacing:.2em;text-transform:uppercase;padding:8px 12px;border:1px solid rgba(231,194,122,.45);background:rgba(15,12,11,.65);backdrop-filter:blur(6px);color:#f3e2b8;white-space:nowrap}
#rvc .ch b{color:#fff;font-size:13px;margin-right:6px;letter-spacing:.02em}
#rvc .bd{display:grid;grid-template-columns:1.15fr 1fr;gap:34px;padding:96px 44px 26px}
#rvc .bd>div{min-width:0}
#rvc .lb{font:700 10.5px RVManrope;letter-spacing:.42em;text-transform:uppercase;color:#d8b46a;display:flex;align-items:center;gap:14px;margin-bottom:14px}
#rvc .lb::after{content:'';flex:1;height:1px;background:linear-gradient(90deg,rgba(216,180,106,.5),transparent)}
#rvc .cr{display:grid;grid-template-columns:22px 1fr auto;gap:4px 14px;align-items:center;padding:9px 0;border-bottom:1px solid rgba(255,255,255,.05)}
#rvc .cr .ix{font:700 12px RVCinzel;color:#a88a52}
#rvc .cr .cn{font:700 14.5px RVManrope;color:#f4ecdc;min-width:0;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
#rvc .cr .cn small{display:block;font:500 9.5px RVManrope;letter-spacing:.22em;text-transform:uppercase;color:rgba(244,236,220,.45);margin-top:3px}
#rvc .cr .pc{font:700 20px RVCinzel;color:#f0cc7a;text-align:right}
#rvc .cr .pc i{font-style:normal;font-size:12px}
#rvc .cr .bar{grid-column:2/4;height:4px;background:rgba(255,255,255,.06);border-radius:2px;overflow:hidden}
#rvc .cr .bar i{display:block;height:100%;background:linear-gradient(90deg,#8a5e1c,#f0cc7a 70%,#fff3cc);box-shadow:0 0 12px rgba(240,200,110,.6);transform-origin:left;animation:rvcGrow 1.2s cubic-bezier(.2,.8,.2,1) both}
@keyframes rvcGrow{from{transform:scaleX(0)}}
#rvc .none{font:500 12px RVManrope;color:rgba(244,236,220,.5);line-height:1.7;padding:10px 0}
#rvc .rh{display:grid;grid-template-columns:repeat(3,1fr);gap:12px;margin-bottom:16px}
#rvc .rh div{padding:14px 14px 12px;border:1px solid rgba(231,194,122,.18);background:linear-gradient(180deg,rgba(255,255,255,.025),rgba(255,255,255,0))}
#rvc .rh b{display:block;font:700 28px/1 RVCinzel;color:#fff3d6;white-space:nowrap}
#rvc .rh span{display:block;margin-top:6px;font:500 9.5px RVManrope;letter-spacing:.24em;text-transform:uppercase;color:rgba(244,236,220,.5)}
#rvc .gr{height:120px}#rvc .gr svg{width:100%;height:100%;overflow:visible;display:block}
#rvc .sh{grid-column:1/3}
#rvc .shelf{position:relative;height:210px;border-radius:6px;overflow:hidden;
  background:radial-gradient(ellipse 18% 70% at 10% 0%,rgba(255,220,160,.15),transparent 70%),radial-gradient(ellipse 18% 70% at 30% 0%,rgba(255,220,160,.15),transparent 70%),radial-gradient(ellipse 18% 70% at 50% 0%,rgba(255,220,160,.15),transparent 70%),radial-gradient(ellipse 18% 70% at 70% 0%,rgba(255,220,160,.15),transparent 70%),radial-gradient(ellipse 18% 70% at 90% 0%,rgba(255,220,160,.15),transparent 70%),linear-gradient(180deg,#140f0c,#0b0908)}
#rvc .shelf .pl{position:absolute;left:0;right:0;bottom:30px;height:16px;background:linear-gradient(180deg,#3a2616,#1e130b);box-shadow:0 10px 24px rgba(0,0,0,.8),inset 0 1px 0 rgba(255,220,170,.25)}
#rvc .shelf .pl::after{content:'';position:absolute;left:0;right:0;top:100%;height:30px;background:linear-gradient(180deg,rgba(0,0,0,.65),transparent)}
#rvc .slot{position:absolute;bottom:42px;width:19%;height:156px;transform:translateX(-50%);display:flex;align-items:flex-end;justify-content:center;border:0;background:none;color:inherit;font:inherit}
#rvc .slot img{width:150px;max-width:100%;height:150px;object-fit:contain;filter:drop-shadow(0 8px 10px rgba(0,0,0,.7));transition:transform .4s cubic-bezier(.2,.8,.2,1)}
#rvc .slot:hover img{transform:translateY(-6px) scale(1.04)}
#rvc .slot span{position:absolute;left:50%;bottom:-32px;transform:translateX(-50%);white-space:nowrap;font:500 9px RVManrope;letter-spacing:.22em;text-transform:uppercase;color:rgba(244,236,220,.55);max-width:200px;overflow:hidden;text-overflow:ellipsis}
#rvc .slot.empty{cursor:default}
#rvc .slot.empty .ph{width:84px;height:84px;margin-bottom:26px;border-radius:50%;border:1px dashed rgba(231,194,122,.28);display:grid;place-items:center;color:rgba(231,194,122,.45);font-size:22px}
#rvc .ft{display:flex;justify-content:space-between;gap:20px;padding:6px 44px 24px;font:500 10px RVManrope;letter-spacing:.3em;text-transform:uppercase;color:rgba(244,236,220,.4)}
#rvc .ft b{color:#d8b46a;font-weight:700}
/* mode édition : les zones modifiables s'éclairent */
#rvc .ed{display:none}
#rvc.edit .ed{display:inline-flex}
#rvc.edit .pf,#rvc.edit .tt,#rvc.edit .slot,#rvc.edit .ecr{cursor:pointer}
#rvc.edit .pf{animation:rvcPulse 2.4s ease-in-out infinite}
#rvc.edit .tt{border-color:rgba(231,194,122,.45);background:rgba(15,12,11,.5)}
#rvc.edit .slot.empty .ph{border-color:rgba(231,194,122,.7);color:#f0cc7a}
#rvc.edit .slot:not(.empty)::after{content:'✕';position:absolute;top:2px;right:16%;width:22px;height:22px;border-radius:50%;background:rgba(15,12,11,.85);border:1px solid rgba(231,194,122,.5);font-size:10px;display:grid;place-items:center;color:#f0cc7a}
@keyframes rvcPulse{50%{box-shadow:0 0 0 4px rgba(240,200,110,.25),0 10px 40px rgba(0,0,0,.6)}}
#rvc .eb{font:700 9.5px RVManrope;letter-spacing:.22em;text-transform:uppercase;color:#160f05;background:#e7c27a;border:0;padding:6px 10px;margin-left:auto;cursor:pointer;align-items:center;gap:6px}
#rvc .hint{display:none;text-align:center;font:500 10.5px RVManrope;letter-spacing:.16em;color:rgba(244,236,220,.6);padding:0 44px 6px}
#rvc.edit .hint{display:block}
/* fenêtre de choix */
#rvc .pk{position:absolute;inset:0;z-index:10;display:grid;place-items:center;background:rgba(6,5,6,.78);backdrop-filter:blur(6px);opacity:0;pointer-events:none;transition:opacity .3s}
#rvc .pk.on{opacity:1;pointer-events:auto}
#rvc .pkb{width:min(760px,92%);max-height:82%;display:flex;flex-direction:column;background:linear-gradient(180deg,#1a130e,#100c0a);border:1px solid rgba(231,194,122,.4);border-radius:14px;box-shadow:0 30px 80px rgba(0,0,0,.7)}
#rvc .pkh{display:flex;align-items:center;justify-content:space-between;padding:18px 22px;border-bottom:1px solid rgba(231,194,122,.18)}
#rvc .pkh h3{font:700 18px RVCinzel;letter-spacing:.08em;color:#f3dca2}
#rvc .pkh small{display:block;font:500 10px RVManrope;letter-spacing:.2em;text-transform:uppercase;color:rgba(244,236,220,.5);margin-top:4px}
#rvc .pkh button{font:700 10px RVManrope;letter-spacing:.22em;text-transform:uppercase;color:#160f05;background:#e7c27a;border:0;padding:10px 16px;cursor:pointer}
#rvc .pkl{overflow:auto;padding:12px 22px 20px}
#rvc .opt{display:flex;align-items:center;gap:14px;width:100%;text-align:left;padding:11px 12px;border:1px solid transparent;border-bottom-color:rgba(255,255,255,.05);background:none;color:#f4ecdc;font:600 14px RVManrope;cursor:pointer}
#rvc .opt:hover{background:rgba(231,194,122,.08)}
#rvc .opt.sel{border-color:rgba(231,194,122,.6);background:rgba(231,194,122,.12)}
#rvc .opt .n{flex:1;min-width:0}#rvc .opt .n small{display:block;font:500 10px RVManrope;letter-spacing:.16em;text-transform:uppercase;color:rgba(244,236,220,.45);margin-top:3px}
#rvc .opt .v{font:700 16px RVCinzel;color:#f0cc7a}
#rvc .opt .ck{width:22px;height:22px;flex:none;border-radius:50%;border:1px solid rgba(231,194,122,.5);display:grid;place-items:center;font:700 11px RVCinzel;color:#160f05}
#rvc .opt.sel .ck{background:#e7c27a}
#rvc .opt.ital{font:600 italic 19px RVCormorant;color:#f3dca2}
#rvc .grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(118px,1fr));gap:10px}
#rvc .gi{position:relative;aspect-ratio:1/1.12;border-radius:10px;border:1px solid rgba(231,194,122,.18);background:radial-gradient(ellipse at 50% 30%,rgba(255,220,160,.1),transparent 70%),#130e0b;cursor:pointer;display:flex;flex-direction:column;align-items:center;justify-content:flex-end;padding:6px;color:#f4ecdc}
#rvc .gi img{width:100%;flex:1;min-height:0;object-fit:contain}
#rvc .gi span{font:500 9px RVManrope;letter-spacing:.12em;text-transform:uppercase;color:rgba(244,236,220,.6);text-align:center;line-height:1.3;margin-top:4px}
#rvc .gi.sel{border-color:#e7c27a;box-shadow:0 0 0 1px #e7c27a,0 0 20px rgba(240,200,110,.25)}
#rvc .gi .k{position:absolute;top:6px;left:6px;width:20px;height:20px;border-radius:50%;background:#e7c27a;color:#160f05;font:700 10px RVCinzel;display:none;place-items:center}
#rvc .gi.sel .k{display:grid}
#rvc .gh{font:700 10px RVManrope;letter-spacing:.32em;text-transform:uppercase;color:#d8b46a;margin:16px 0 10px}
/* téléphone : la carte s'empile */
@media (max-width:820px){
  #rvc{padding:0}
  #rvc .cd{border-radius:0;min-height:100%}
  #rvc .cd::after{inset:6px;border-radius:0}
  #rvc .nc{height:auto;padding-top:118px;background-position:center 30%}
  #rvc .tp{right:10px;top:10px}#rvc .tp button{padding:8px 10px;font-size:9px;letter-spacing:.16em}
  #rvc .id{position:relative;left:0;right:0;bottom:0;padding:0 18px 12px;align-items:center;gap:16px}
  #rvc .pf{width:92px;height:92px;padding:5px}#rvc .pf::before{inset:-8px}#rvc .pf .im{font-size:34px}
  #rvc .nm{padding-bottom:0}#rvc .nm h1{font-size:30px}#rvc .tt{font-size:15.5px;gap:8px;white-space:normal}#rvc .tt svg{width:16px;height:16px}
  #rvc .ch{position:relative;right:auto;bottom:auto;padding:0 18px 16px;flex-wrap:wrap;gap:6px}#rvc .ch span{padding:6px 9px;font-size:9px}#rvc .ch b{font-size:12px}
  #rvc .bd{grid-template-columns:1fr;gap:24px;padding:20px 18px 14px}
  #rvc .sh{grid-column:auto}
  #rvc .rh{gap:8px}#rvc .rh div{padding:10px 10px 9px}#rvc .rh b{font-size:21px}#rvc .rh span{font-size:8.5px;letter-spacing:.14em}
  #rvc .shelf{height:auto;overflow-x:auto;display:flex;gap:4px;padding:12px 8px 40px;scroll-snap-type:x mandatory}
  #rvc .shelf .pl{bottom:28px}
  #rvc .slot{position:relative;left:auto!important;transform:none;flex:0 0 118px;height:128px;bottom:auto;scroll-snap-align:start}
  #rvc .slot img{width:112px;height:112px}#rvc .slot span{bottom:-26px;font-size:8px;letter-spacing:.12em}
  #rvc .hint{padding:0 18px 8px}
  #rvc .ft{padding:6px 18px 22px;flex-direction:column;gap:6px;letter-spacing:.18em}
}
`;document.head.appendChild(s);}

/* ─────────────── rendu ─────────────── */
const laurel=(flip)=>`<svg viewBox="0 0 24 24" fill="none" stroke="#f0cc7a" stroke-width="1.4"${flip?' style="transform:scaleX(-1)"':''}><path d="M12 21c-4-2-7-6-7-11"/><path d="M5 10c-1-1-2-3-1-5 2 0 3 2 3 4M6 14c-2 0-3-2-3-4 2-1 4 1 4 3M8 17.5c-2 .5-4-1-4-3 2-1 4 0 4 2"/></svg>`;
const ROM=['I','II','III','IV','V'];
function chart(wk){const H=96,W=460,v=(wk||[]).map(m=>(+m||0)/60);while(v.length<8)v.unshift(0);const mx=Math.max(1,...v)*1.15,st=W/(v.length-1);
  const pts=v.map((x,i)=>[i*st,H-x/mx*H]),d=pts.map((p,i)=>(i?'L':'M')+p[0].toFixed(1)+' '+p[1].toFixed(1)).join(' ');
  const lab=['S-7','S-6','S-5','S-4','S-3','S-2','S-1','Cette sem.'];
  return `<svg viewBox="0 0 ${W} ${H+22}" preserveAspectRatio="none"><defs><linearGradient id="rvcg" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#f0cc7a" stop-opacity=".42"/><stop offset="1" stop-color="#f0cc7a" stop-opacity="0"/></linearGradient></defs>
    ${[0,.5,1].map(k=>`<line x1="0" x2="${W}" y1="${H*k}" y2="${H*k}" stroke="rgba(255,255,255,.06)"/>`).join('')}
    <path d="${d} L ${W} ${H} L 0 ${H} Z" fill="url(#rvcg)"/><path d="${d}" fill="none" stroke="#f0cc7a" stroke-width="2.5" stroke-linejoin="round"/>
    ${pts.map((p,i)=>`<circle cx="${p[0].toFixed(1)}" cy="${p[1].toFixed(1)}" r="${i===7?5:3}" fill="${i===7?'#fff':'#f0cc7a'}"><title>${v[i].toFixed(1)} h</title></circle>`).join('')}
    ${pts.map((p,i)=>`<text x="${p[0].toFixed(1)}" y="${H+17}" fill="rgba(255,255,255,.4)" font-size="10" font-family="RVManrope,sans-serif" text-anchor="${i===0?'start':i===7?'end':'middle'}">${lab[i]}</text>`).join('')}</svg>`;}
const hh=m=>{const h=(+m||0)/60;return h<10?(Math.round(h*10)/10).toString().replace('.',','):Math.round(h).toString();};
let EL=null,D=null,OPTS={};
function build(){css();if(EL)return EL;EL=document.createElement('div');EL.id='rvc';EL.setAttribute('role','dialog');EL.setAttribute('aria-modal','true');EL.setAttribute('aria-label','Carte de profil');
  EL.addEventListener('click',e=>{if(e.target===EL)close();});
  addEventListener('keydown',e=>{if(!EL.classList.contains('on'))return;if(e.key==='Escape'){const pk=EL.querySelector('.pk.on');if(pk)pk.classList.remove('on');else close();}});
  addEventListener('rvision:avatar',()=>{if(EL.classList.contains('on')&&D&&D.own){D.av=window.RVAV?RVAV.get(D.n):'';paint();}});
  document.body.appendChild(EL);return EL;}
function paint(){
  const d=D,own=d.own,tl=titlesFrom(d.tr),ttl=(d.cfg.t&&tl.some(x=>x.t===d.cfg.t))||(!own&&d.cfg.t)?d.cfg.t:(tl[0]?tl[0].t:BASE_TITLES[0]),sec=SECRETS.some(s=>s[1]===ttl);
  const cs=chosenCourses(d),sh=chosenShelf(d),nOwned=d.owned?Object.keys(d.owned).filter(k=>(d.owned[k]|0)>0&&OBJ[k]).length:null;
  const wkNow=d.wk&&d.wk.length?d.wk[d.wk.length-1]:0,img=avUrl(d.av);
  const slots=[];for(let i=0;i<5;i++)slots.push(sh[i]||null);
  EL.innerHTML=`<div class="cd">
  <div class="nc">
    <div class="tp">${own?'<button type="button" class="b-ed">Modifier</button><button type="button" class="b-sw">Changer de profil</button>':''}<button type="button" class="b-x" aria-label="Fermer">✕</button></div>
    <div class="id"><div class="pf" title="${own?'Changer de portrait':''}"><div class="im" style="${img?`background-image:url('${img}')`:''}">${img?'':esc((d.n||'?').charAt(0).toUpperCase())}</div></div>
      <div class="nm"><h1>${esc(d.n)}</h1><div class="tt${sec?' sec':''}">${laurel()}<span>${esc(ttl)}</span>${laurel(1)}</div></div></div>
    <div class="ch">${own?`<span><b>${d.xp.toLocaleString('fr-FR')}</b>XP</span>`:''}${d.rank?`<span><b>${d.rank}${d.rank===1?'ᵉʳ':'ᵉ'}</b>du mois</span>`:''}${d.mpts?`<span><b>${d.mpts.toLocaleString('fr-FR')}</b>points</span>`:''}<span><b>${(d.tr||[]).length}</b>Coupe${(d.tr||[]).length>1?'s':''}</span>${nOwned!=null?`<span><b>${nOwned} / 25</b>Collection</span>`:''}</div>
  </div>
  <div class="bd">
    <div class="ecr"><div class="lb">Cours à l’honneur<button type="button" class="eb ed b-cr">Choisir</button></div>
      ${cs.length?cs.map((c,i)=>{const pt=String(c.n||'').split(' · '),ti=pt.shift(),sb=pt.join(' · ');return `<div class="cr"><span class="ix">${ROM[i]}</span><span class="cn">${esc(ti)}<small>${esc([sb,c.lv,c.t?hh(c.t)+' h':''].filter(Boolean).join(' · '))}</small></span><span class="pc">${Math.round((c.m||0)*100)}<i>%</i></span><div class="bar"><i style="width:${Math.round((c.m||0)*100)}%;animation-delay:${.1+i*.08}s"></i></div></div>`;}).join('')
        :'<p class="none">Aucun cours travaillé pour l’instant — ils apparaîtront ici dès les premières heures de révision.</p>'}</div>
    <div><div class="lb">Rythme</div><div class="rh"><div><b>${hh(wkNow)} h</b><span>Cette semaine</span></div><div><b>${d.serie||0}</b><span>Jour${(d.serie||0)>1?'s':''} d’affilée</span></div><div><b>${hh(d.total)} h</b><span>Au total</span></div></div>
      <div class="gr">${chart(d.wk)}</div></div>
    <div class="sh"><div class="lb">Palmarès<button type="button" class="eb ed b-pa">Choisir</button></div><div class="shelf"><div class="pl"></div>
      ${slots.map((it,i)=>it?`<button type="button" class="slot" data-i="${i}" style="left:${10+i*20}%" title="${esc(it.sub)}"><img src="${it.img}" alt="" loading="lazy"><span>${esc(it.n)}</span></button>`
        :`<button type="button" class="slot empty" data-i="${i}" style="left:${10+i*20}%"><span class="ph">${own?'+':'·'}</span></button>`).join('')}</div></div>
  </div>
  <p class="hint">Touche le portrait, le titre, les cours ou une place de l’étagère pour les changer — tout est enregistré aussitôt.</p>
  <div class="ft"><span>R·Vision · <b>Carte ${/^[aeiouyéèêâàîôûh]/i.test(d.n||'')?'d’':'de '}${esc(d.n)}</b></span><span>${own?'Ta carte est visible des autres joueurs dans la salle du Classement':'Carte composée par '+esc(d.n)+(d.rank?' · '+d.rank+(d.rank===1?'ᵉʳ':'ᵉ')+' du tournoi en cours':'')}</span></div>
  <div class="pk"><div class="pkb"><div class="pkh"><div><h3></h3><small></small></div><button type="button" class="pk-ok">Valider</button></div><div class="pkl"></div></div></div>
  </div>`;
  const q=s=>EL.querySelector(s);
  q('.b-x').addEventListener('click',close);
  if(!own)return;
  q('.b-ed').addEventListener('click',()=>{EL.classList.toggle('edit');q('.b-ed').classList.toggle('on',EL.classList.contains('edit'));q('.b-ed').textContent=EL.classList.contains('edit')?'Terminer':'Modifier';});
  if(EL.classList.contains('edit')){q('.b-ed').classList.add('on');q('.b-ed').textContent='Terminer';}
  q('.b-sw').addEventListener('click',()=>{close();if(OPTS.onSwitch)setTimeout(OPTS.onSwitch,250);});
  q('.pf').addEventListener('click',()=>{if(window.RVAV)RVAV.openPicker(d.n,{onClose:()=>{D.av=RVAV.get(D.n);paint();}});});
  q('.tt').addEventListener('click',()=>{if(EL.classList.contains('edit'))pickTitle();});
  q('.b-cr').addEventListener('click',pickCourses);q('.ecr').addEventListener('click',e=>{if(EL.classList.contains('edit')&&!e.target.closest('.b-cr'))pickCourses();});
  q('.b-pa').addEventListener('click',pickShelf);
  EL.querySelectorAll('.slot').forEach(b=>b.addEventListener('click',()=>{if(!EL.classList.contains('edit'))return;
    if(b.classList.contains('empty'))pickShelf();else{const it=chosenShelf(D)[+b.dataset.i];if(!it)return;const cfg=D.cfg,base=cfg.s.length?cfg.s:chosenShelf(D).map(x=>x.id);cfg.s=base.filter(x=>x!==it.id);if(!cfg.s.length)cfg.s=['-'];save();}}));
}
function save(){writeCfg(D.n,D.cfg);paint();}
function picker(title,sub,body,onOk){const pk=EL.querySelector('.pk');pk.querySelector('h3').textContent=title;pk.querySelector('small').textContent=sub;const l=pk.querySelector('.pkl');l.innerHTML='';body(l);
  pk.querySelector('.pk-ok').onclick=()=>{pk.classList.remove('on');onOk&&onOk();};pk.onclick=e=>{if(e.target===pk)pk.classList.remove('on');};requestAnimationFrame(()=>pk.classList.add('on'));}
function pickTitle(){const tl=titlesFrom(D.tr);let sel=D.cfg.t||'';
  picker('Ton titre','Les titres se gagnent au tournoi du mois',l=>{tl.forEach(x=>{const b=document.createElement('button');b.type='button';b.className='opt ital'+(x.t===sel||(!sel&&x===tl[0])?' sel':'');
    b.innerHTML=`<span class="ck">${x.sec?'✦':''}</span><span class="n">${esc(x.t)}${x.sec?'<small>Titre secret</small>':''}</span>`;b.onclick=()=>{sel=x.t;l.querySelectorAll('.opt').forEach(o=>o.classList.remove('sel'));b.classList.add('sel');};l.appendChild(b);});},
    ()=>{D.cfg.t=sel;save();});}
function pickCourses(){const all=(D.courses||[]).filter(c=>c.k);let sel=(D.cfg.c.length?D.cfg.c:chosenCourses(D).map(c=>c.k)).filter(k=>all.some(c=>c.k===k));
  picker('Cours à l’honneur','Choisis jusqu’à cinq cours, dans l’ordre',l=>{if(!all.length){l.innerHTML='<p class="none">Les cours apparaissent ici dès qu’ils ont été travaillés.</p>';return;}
    const draw=()=>{l.innerHTML='';all.forEach(c=>{const i=sel.indexOf(c.k),b=document.createElement('button');b.type='button';b.className='opt'+(i>=0?' sel':'');
      b.innerHTML=`<span class="ck">${i>=0?ROM[i]:''}</span><span class="n">${esc(c.n)}<small>${esc(c.lv||'')} · ${hh(c.t)} h</small></span><span class="v">${Math.round((c.m||0)*100)} %</span>`;
      b.onclick=()=>{const j=sel.indexOf(c.k);if(j>=0)sel.splice(j,1);else if(sel.length<5)sel.push(c.k);draw();};l.appendChild(b);});};draw();},
    ()=>{D.cfg.c=sel.slice(0,5);save();});}
function pickShelf(){const tr=(D.tr||[]).slice().sort((a,b)=>b.m-a.m),ow=D.owned||{};let sel=(D.cfg.s.length?D.cfg.s:chosenShelf(D).map(x=>x.id)).filter(x=>x!=='-');
  picker('Ton palmarès','Choisis jusqu’à cinq pièces à exposer',l=>{const draw=()=>{l.innerHTML='';
    const sec=(t,items)=>{const h=document.createElement('p');h.className='gh';h.textContent=t;l.appendChild(h);const g=document.createElement('div');g.className='grid';l.appendChild(g);
      if(!items.length){g.innerHTML='<p class="none" style="grid-column:1/-1">'+(t.indexOf('Coupes')===0?'Aucune coupe pour l’instant : remporte le tournoi du mois.':'Aucun objet pour l’instant : ouvre des coffres dans la bibliothèque.')+'</p>';return;}
      items.forEach(it=>{const i=sel.indexOf(it.id),b=document.createElement('button');b.type='button';b.className='gi'+(i>=0?' sel':'');b.innerHTML=`<i class="k">${i>=0?i+1:''}</i><img src="${it.img}" alt="" loading="lazy"><span>${esc(it.n)}</span>`;
        b.onclick=()=>{const j=sel.indexOf(it.id);if(j>=0)sel.splice(j,1);else if(sel.length<5)sel.push(it.id);draw();};g.appendChild(b);});};
    sec('Coupes du tournoi',tr.map(t=>shelfItem('c:'+t.m)).filter(Boolean));
    sec('Objets de la collection',Object.keys(OBJ).filter(k=>(ow[k]|0)>0).map(k=>shelfItem('o:'+k)));};draw();},
    ()=>{D.cfg.s=sel.length?sel.slice(0,5):['-'];save();});}
function open(o){o=o||{};OPTS=o;build();
  const go=()=>{D=o.data?otherData(o.data):ownData();if(D.own&&!D.n){if(o.onSwitch)o.onSwitch();return;}EL.classList.remove('edit');paint();requestAnimationFrame(()=>EL.classList.add('on'));};
  /* la carte attend le mode en ligne (statistiques des cours) une seconde au plus */
  if(o.data||(window.RVO&&RVO.myStats))go();else{let n=0;const t=setInterval(()=>{if((window.RVO&&RVO.myStats)||++n>10){clearInterval(t);go();}},100);}}
function close(){if(!EL)return;EL.classList.remove('on','edit');}
window.RVCARD={open,close,titles:titlesFrom,readCfg,shelfItem};
})();
