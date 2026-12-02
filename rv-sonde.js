/* R·Vision — sonde de puissance de l'appareil (chargée EN PREMIER par l1.html et l2.html, avant tout téléchargement).
   ─────────────────────────────────────────────────────────────────────────────────────────────────────────────
   Ordre de confiance :
     1. la MESURE RÉELLE : images/s de la vraie scène relevées après l'intro lors des visites précédentes
        (RV_SONDE.report, 30 jours) — dès la 2ᵉ visite, le palier repose sur ce que l'appareil a réellement donné ;
     2. le test graphique chronométré (meilleur de 5 lots ; Apple M4 = 0,73 ms par image 512×512) ;
     3. la mémoire : Android (navigator.deviceMemory), iPhone (génération de puce déduite de l'écran, Safari
        cachant le modèle) — sur mobile, c'est le manque de mémoire qui fait fermer l'onglet ;
     4. la mémoire des plantages et le garde-fou de chargement (un échec fait descendre d'un palier).
   Paliers : ultra (rendu d'origine) · haute · legere (3D allégée) · film (pas de 3D). Le film n'est choisi que si
   la 3D est impossible (pas de WebGL 2, pas de carte graphique), si le téléphone/la tablette ne la supporte pas
   (puce ou mémoire trop justes) ou si elle a planté. Choix manuel : menu Affichage (RV_SONDE.set).
   Tests : ?mode=film|3d|ultra|haute|legere · ?sonde (détail en console) · ?sonde_fill=ms (simule un test graphique). */
(function(){
  'use strict';
  var Q=location.search,PAGE=/l2\.html/.test(location.pathname)?'l2':'l1';
  var TIERS=['film','legere','haute','ultra'];
  var R={tier:'ultra',film:false,why:[],page:PAGE,gpu:'',kind:'pc',mem:0,cores:0,bench:null,forced:false,crashes:0};
  function ls(k,v){try{if(v===undefined)return localStorage.getItem(k);if(v===null)localStorage.removeItem(k);else localStorage.setItem(k,v);}catch(e){return null;}}
  function lj(k){try{return JSON.parse(ls(k)||'null');}catch(e){return null;}}
  function down(t,n){var i=Math.max(0,TIERS.indexOf(t)-(n||1));return TIERS[i];}
  function cap(t,max){return TIERS.indexOf(t)>TIERS.indexOf(max)?max:t;}
  function fin(){R.film=R.tier==='film';window.RV_TIER=R;
    if(/[?&]sonde/.test(Q))try{console.info('[R·Vision] sonde',JSON.stringify(R));}catch(e){}
    if(R.film)document.documentElement.classList.add('rv-film');}

  if(/[?&]capture/.test(Q)){R.why.push('capture');fin();return;}   // tournage et tests : qualité maximale, rien ne change

  /* ── 1. type d'appareil ── */
  var ua=navigator.userAgent||'',tp=navigator.maxTouchPoints||0;
  var coarse=!!(window.matchMedia&&matchMedia('(pointer: coarse)').matches),fine=!!(window.matchMedia&&matchMedia('(any-pointer: fine)').matches);
  var sw=Math.min(screen.width||0,screen.height||0),sh=Math.max(screen.width||0,screen.height||0);
  var iPad=/iPad/.test(ua)||(/Macintosh/.test(ua)&&tp>1);
  var phone=/iPhone|iPod/.test(ua)||(/Android/.test(ua)&&/Mobile/.test(ua))||/Windows Phone|Mobi/.test(ua)&&!iPad||(coarse&&!fine&&sw>0&&sw<=520);
  var tablet=!phone&&(iPad||/Android|Tablet|Silk|Kindle/.test(ua)||(coarse&&!fine&&tp>1));
  R.kind=phone?'phone':tablet?'tablet':'pc';
  R.mem=navigator.deviceMemory||0;R.cores=navigator.hardwareConcurrency||0;R.screen=sw+'×'+sh;

  /* ── 2. choix de l'étudiant (menu) ou forçage de test ── */
  var qm=(Q.match(/[?&]mode=(film|3d|ultra|haute|legere)/)||[])[1];
  // ancienne clé du choix d'affichage (avant le 2 déc. au soir) : oubliée
  if(ls('rv_mode')!==null)ls('rv_mode',null);
  var pref=qm||ls('rv_mode2')||'auto';
  /* ── 3. mémoire des plantages : drapeau posé au démarrage de la 3D, retiré quand elle est prête
        (ou quand on quitte la page normalement). Encore là au retour = la page n'est jamais allée au bout. ── */
  var H=lj('rv_sonde_h')||{};   // {down: paliers retirés, ok: date du dernier succès, t: date du dernier plantage}
  var flag=lj('rv_boot');
  // un autre onglet encore en train de charger renouvelle son drapeau toutes les 1,5 s : ce n'est pas un plantage
  // … sauf si le drapeau vient de CET onglet (rechargé après avoir été tué) : là, c'est bien un plantage
  var tab=null;try{tab=sessionStorage.getItem('rv_tab');}catch(e){}
  var alive=flag&&!flag.crash&&!(flag.tab&&flag.tab===tab)&&Date.now()-(flag.hb||flag.t)<2500;
  if(flag&&!alive&&flag.tier&&flag.tier!=='film'&&Date.now()-flag.t<3*864e5){
    H.down=Math.min(3,(H.down||0)+1);H.t=Date.now();R.why.push((flag.slow?'la 3D ne s\u2019est pas ouverte':'plantage')+' au dernier chargement ('+flag.tier+')');}
  if(!alive)ls('rv_boot',null);
  // un plantage ancien s'oublie : après 14 jours, on retente un palier plus haut
  if(H.down&&H.t&&Date.now()-H.t>14*864e5){H.down--;H.t=Date.now();}
  ls('rv_sonde_h',JSON.stringify(H));
  R.crashes=H.down||0;

  /* ── 4. carte graphique : nom du modèle + mini-test chronométré ──
     Le test est répété (5 lots) et on garde le MEILLEUR lot : le premier est faussé par la montée en fréquence
     de la puce et par la compilation. Référence mesurée sur l'Apple M4 de Max (meilleur lot, 2 déc.) : 0,73 ms par image 512×512. */
  function probeGPU(){
    var c=document.createElement('canvas');c.width=512;c.height=512;
    var gl=null;try{gl=c.getContext('webgl2',{antialias:false,powerPreference:'high-performance',failIfMajorPerformanceCaveat:false,preserveDrawingBuffer:false});}catch(e){}
    if(!gl)return {webgl2:false};
    var out={webgl2:true,gpu:'',maxTex:gl.getParameter(gl.MAX_TEXTURE_SIZE)};
    try{var ext=gl.getExtension('WEBGL_debug_renderer_info');out.gpu=String(ext?gl.getParameter(ext.UNMASKED_RENDERER_WEBGL):gl.getParameter(gl.RENDERER)||'');}catch(e){}
    try{
      var vs='#version 300 es\nin vec2 p;out vec2 v;void main(){v=p*.5+.5;gl_Position=vec4(p,0.,1.);}';
      // fragment lourd, du même ordre que les feuillages et la brume de la scène (bruit fractal, 40 tours)
      var fs='#version 300 es\nprecision highp float;in vec2 v;out vec4 o;uniform float t;'+
        'float h(vec3 p){return fract(sin(dot(p,vec3(127.1,311.7,74.7)))*43758.5453);}'+
        'float n(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(mix(h(i),h(i+vec3(1,0,0)),f.x),mix(h(i+vec3(0,1,0)),h(i+vec3(1,1,0)),f.x),f.y),mix(mix(h(i+vec3(0,0,1)),h(i+vec3(1,0,1)),f.x),mix(h(i+vec3(0,1,1)),h(i+vec3(1,1,1)),f.x),f.y),f.z);}'+
        'void main(){vec3 p=vec3(v*6.,t);float s=0.,a=.5;for(int k=0;k<40;k++){s+=a*n(p);p=p*1.7+vec3(1.3,.7,2.1);a*=.93;}o=vec4(vec3(s*.05),1.);}';
      var t0=performance.now();
      var sh=function(type,src){var s=gl.createShader(type);gl.shaderSource(s,src);gl.compileShader(s);return s;};
      var pr=gl.createProgram();gl.attachShader(pr,sh(gl.VERTEX_SHADER,vs));gl.attachShader(pr,sh(gl.FRAGMENT_SHADER,fs));gl.linkProgram(pr);
      if(!gl.getProgramParameter(pr,gl.LINK_STATUS))return out;
      gl.useProgram(pr);
      var b=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,b);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,-1,3,-1,-1,3]),gl.STATIC_DRAW);
      var loc=gl.getAttribLocation(pr,'p');gl.enableVertexAttribArray(loc);gl.vertexAttribPointer(loc,2,gl.FLOAT,false,0,0);
      var ut=gl.getUniformLocation(pr,'t'),px=new Uint8Array(4);
      gl.viewport(0,0,512,512);gl.uniform1f(ut,0.1);gl.drawArrays(gl.TRIANGLES,0,3);gl.readPixels(0,0,1,1,gl.RGBA,gl.UNSIGNED_BYTE,px);
      out.compileMs=Math.round(performance.now()-t0);
      // 5 lots de 3 images ; on s'arrête si le temps dépasse 180 ms (appareil très lent : la mesure est déjà claire)
      var best=1e9,spent=0,k=0;
      for(var lot=0;lot<5&&spent<180;lot++){var t1=performance.now();
        for(var j=0;j<3;j++){gl.uniform1f(ut,0.3+(k++));gl.drawArrays(gl.TRIANGLES,0,3);}
        gl.readPixels(0,0,1,1,gl.RGBA,gl.UNSIGNED_BYTE,px);var d=(performance.now()-t1)/3;spent+=d*3;if(d<best)best=d;}
      out.fillMs=+best.toFixed(2);
    }catch(e){}
    try{var lc=gl.getExtension('WEBGL_lose_context');if(lc)lc.loseContext();}catch(e){}
    return out;
  }
  function probeCPU(){var best=0;for(var r=0;r<3;r++){var t0=performance.now(),n=0,x=0;while(performance.now()-t0<5){for(var i=0;i<2000;i++)x+=Math.sin(i*0.37+x)*Math.sqrt(i+1);n++;}var v=n*(5/Math.max(1,performance.now()-t0));if(v>best)best=v;}return Math.round(best*3);}

  /* logiciel (pas de carte graphique) : la 3D est impossible */
  function isSoftware(g){return /swiftshader|llvmpipe|softpipe|software|basic render|microsoft basic|mesa offscreen/i.test(g);}
  /* iPhone : Safari cache le nom de la puce (« Apple GPU ») ; la taille d'écran donne la génération.
     4 = A16 et + (iPhone 14 Pro, 15, 16 : 6-8 Go) · 3 = A14/A15 (12, 13, 14 : 4-6 Go) · 2 = A12/A13 (XR, XS, 11 : 3-4 Go) · 1 = plus ancien */
  function iPhoneGen(){
    var w=sw,h=sh,ios=parseFloat(((ua.match(/OS (\d+)_(\d+)/)||[])[1]||0)+'.'+((ua.match(/OS (\d+)_(\d+)/)||[])[2]||0));
    if((w===393&&h===852)||(w===430&&h===932)||(w===402&&h===874)||(w===440&&h===956))return 4;
    if((w===390&&h===844)||(w===428&&h===926))return 3;
    if(w===375&&h===812)return ios>=17?3:2;   // 12 mini / 13 mini (iOS 17+) ou X/XS/11 Pro
    if(w===414&&h===896)return 2;
    return 1;
  }
  /* repère de secours quand le test graphique a échoué : nom du modèle */
  function gpuGuess(g){
    g=g.toLowerCase();
    if(/rtx|gtx (9[5-8]0|1[0-6][5-8]0)|radeon rx|radeon pro|arc a\d|arc\(tm\) a|quadro|apple m\d/.test(g))return 'ultra';
    if(/iris\(r\) xe|iris xe|radeon\(tm\) (680|780|880|890)m|radeon (680|780|880|890)m|geforce mx|apple gpu/.test(g))return 'haute';
    return 'legere';
  }

  var forcedTier=qm&&qm!=='3d'&&qm!=='film'?qm:null;
  if(pref==='film'){R.tier='film';R.forced=true;R.why.push('choix : film');fin();return;}

  var cache=lj('rv_sonde');var key=ua+'|'+R.screen;
  var P=(cache&&cache.v===2&&cache.key===key&&Date.now()-cache.t<7*864e5)?cache.p:null;
  if(!P){P=probeGPU();P.cpu=probeCPU();ls('rv_sonde',JSON.stringify({v:2,key:key,t:Date.now(),p:P}));}
  var qf=(Q.match(/[?&]sonde_fill=([\d.]+)/)||[])[1];if(qf){P=JSON.parse(JSON.stringify(P));P.fillMs=+qf;P.compileMs=20;}   // tests : ?sonde_fill=ms
  R.gpu=(P.gpu||'').replace(/ANGLE \(|\)$/g,'').slice(0,80);R.bench={compileMs:P.compileMs,fillMs:P.fillMs,cpu:P.cpu,maxTex:P.maxTex};
  // puissance graphique relative : 1 = Apple M4 (0,73 ms) ; ≈0,4 Iris Xe ; ≈0,15 Intel UHD 620 ; ≈0,05 Mali-G52
  var f=P.fillMs||0,pw=f>0?0.73/f:0;R.power=+pw.toFixed(2);
  var dkey=R.gpu+'|'+R.kind+'|'+R.screen;
  /* ── 5. mesure RÉELLE de la scène, retenue des visites précédentes (la donnée la plus sûre) ── */
  var REAL=lj('rv_sonde_real')||{},real=REAL[dkey+'|'+PAGE]||REAL[dkey+'|'+(PAGE==='l1'?'l2':'l1')];
  if(real&&Date.now()-real.t>30*864e5)real=null;

  var t;
  if(!P.webgl2){t='film';R.why.push('WebGL 2 absent : 3D impossible');}
  else if(isSoftware(P.gpu)){t='film';R.why.push('aucune carte graphique active (accélération matérielle coupée ?)');}
  else if(real){
    // la scène a déjà tourné ici : on se cale sur ce qu'elle a vraiment donné
    t=real.tier;
    if(real.fps>=50&&real.lv<=1)t=TIERS[Math.min(3,TIERS.indexOf(t)+1)];
    else if(real.fps<22&&real.lvMax)t=t==='legere'?'legere':TIERS[Math.max(1,TIERS.indexOf(t)-1)];
    R.why.push('mesure réelle : '+Math.round(real.fps)+' img/s en '+real.tier);
    if(R.kind!=='pc'&&real.fps<14&&real.lvMax){t='film';R.why.push('la 3D ne suit pas sur cet appareil');}
  }
  else if(R.kind==='pc'){
    // ordinateur : le test graphique décide, le nom du modèle sert de repère s'il a échoué
    t=!f?gpuGuess(R.gpu):pw>=0.8?'ultra':pw>=0.33?'haute':'legere';
    if(f)R.why.push('test graphique : '+f+' ms (M4 = 0,73)');
    if(R.mem&&R.mem<=4&&t==='ultra'){t='haute';R.why.push(R.mem+' Go de mémoire');}
    if(R.cores&&R.cores<=2){t='legere';R.why.push(R.cores+' cœurs');}
  }
  else{
    /* téléphone / tablette : la 3D n'est lancée que si l'appareil la supporte vraiment — assez de puissance
       graphique ET assez de mémoire (le manque de mémoire fait fermer l'onglet par le système) */
    var iOS=/iPhone|iPad|iPod/.test(ua)||(/Macintosh/.test(ua)&&tp>1),gen=0,memOk,why;
    if(iOS){
      if(R.kind==='phone'){gen=iPhoneGen();memOk=gen>=4||(gen===3&&pw>=0.4);why='iPhone génération '+gen+'/4';}
      else{memOk=pw>=0.35;why='iPad';}   // iPad récent (puce M ou A14+) : la puissance mesurée suffit à les distinguer
    }else{
      memOk=R.mem>=8||(!R.mem&&pw>=0.5);why=(R.mem?R.mem+' Go':'mémoire inconnue');
    }
    var gpuOk=pw>=(R.kind==='tablet'?0.2:0.25)&&(P.compileMs||0)<400;
    R.why.push((R.kind==='phone'?'téléphone':'tablette')+' · '+why+' · test '+f+' ms');
    if(gpuOk&&memOk)t='legere';
    else{t='film';R.why.push(!gpuOk?'puce graphique trop juste pour la 3D':'mémoire trop juste pour la 3D');}
  }
  if(R.crashes&&!forcedTier)t=down(t,R.crashes);
  // l'étudiant a demandé la 3D : au minimum la version allégée — sauf si elle a déjà planté deux fois
  if(pref==='3d'&&t==='film'&&R.crashes<2&&P.webgl2&&!isSoftware(P.gpu)){t='legere';R.forced=true;R.why.push('choix : 3D');}
  if(forcedTier){t=forcedTier;R.forced=true;R.why.push('forçage ?mode='+qm);}
  R.dkey=dkey;
  R.tier=t;fin();
  /* garde-fou : la 3D doit s'ouvrir. Au bout de 10 s, un bouton propose le film ; au bout de 35 s (téléphone,
     tablette) ou 60 s (ordinateur) sans ouverture, la page bascule seule d'un palier plus bas (le film, si on y est). */
  if(!R.film){
    var t0=Date.now(),lim=R.kind==='pc'?60000:35000,btn=null,idle=0;
    var iv=setInterval(function(){
      var S=window.RV_SONDE;if(!S||S._ready){clearInterval(iv);if(btn)btn.remove();return;}
      if(document.hidden){idle+=1000;return;}   // onglet en arrière-plan : le chrono s'arrête
      var el=Date.now()-t0-idle;
      if(el>10000&&!btn&&document.body){
        btn=document.createElement('button');btn.type='button';btn.textContent='La 3D tarde à s\u2019ouvrir \u2014 passer au film';
        btn.style.cssText='position:fixed;left:50%;bottom:28px;transform:translateX(-50%);z-index:2147483000;font:500 12px/1.3 ui-monospace,Menlo,monospace;letter-spacing:.04em;color:#111;background:#fff;border:0;padding:11px 16px;cursor:pointer;box-shadow:0 6px 24px rgba(0,0,0,.35)';
        btn.addEventListener('click',function(){S.fail(true);});document.body.appendChild(btn);}
      if(el>lim){clearInterval(iv);S.fail(true);}
    },1000);
  }
})();

/* outils appelés par les pages */
window.RV_SONDE={
  /* la 3D démarre : drapeau posé (s'il est encore là à la visite suivante, c'est que la page a planté) */
  start:function(){var R=window.RV_TIER,S=window.RV_SONDE;if(!R||R.film||/[?&]capture/.test(location.search))return;
    var tab=null;try{tab=sessionStorage.getItem('rv_tab');if(!tab){tab=Math.random().toString(36).slice(2,10);sessionStorage.setItem('rv_tab',tab);}}catch(e){}
    var t0=Date.now(),put=function(){try{localStorage.setItem('rv_boot',JSON.stringify({t:t0,hb:Date.now(),tab:tab,tier:R.tier,page:R.page}));}catch(e){}};
    put();S._hb=setInterval(put,1000);   // battement : tant qu'il bat, la page est vivante
    // on quitte la page : ce n'est pas un plantage… sauf si la 3D chargeait depuis plus de 15 s sans s'ouvrir
    addEventListener('pagehide',function(){clearInterval(S._hb);if(S._crashed)return;
      try{if(S._ready||Date.now()-t0<15000)localStorage.removeItem('rv_boot');
        else localStorage.setItem('rv_boot',JSON.stringify({t:t0,crash:1,slow:1,tier:R.tier,page:R.page}));}catch(e){}});},
  /* mesure réelle de la scène (images/s après l'intro, niveau de qualité atteint) : retenue 30 jours pour cet appareil */
  report:function(fps,lv,lvMax){var R=window.RV_TIER;if(!R||R.film||R.forced||!R.dkey)return;
    try{var A=JSON.parse(localStorage.getItem('rv_sonde_real')||'{}')||{};A[R.dkey+'|'+R.page]={tier:R.tier,fps:Math.round(fps*10)/10,lv:lv,lvMax:!!lvMax,t:Date.now()};
      localStorage.setItem('rv_sonde_real',JSON.stringify(A));}catch(e){}},
  /* la 3D est affichée (la page a démarré) : le garde-fou s'arrête */
  ready:function(){window.RV_SONDE._ready=true;},
  /* la 3D ne s'ouvre pas : palier inférieur et rechargement */
  fail:function(slow){var S=window.RV_SONDE,R=window.RV_TIER||{};S._crashed=true;clearInterval(S._hb);
    try{localStorage.setItem('rv_boot',JSON.stringify({t:Date.now(),crash:1,slow:slow?1:0,tier:R.tier||'ultra',page:R.page}));}catch(e){}
    location.reload();},
  /* la 3D est prête et tourne : succès mémorisé */
  ok:function(){clearInterval(window.RV_SONDE._hb);try{localStorage.removeItem('rv_boot');var H=JSON.parse(localStorage.getItem('rv_sonde_h')||'{}')||{};H.ok=Date.now();localStorage.setItem('rv_sonde_h',JSON.stringify(H));}catch(e){}},
  /* la carte graphique a lâché : le prochain chargement descend d'un palier */
  crash:function(){var S=window.RV_SONDE;S._crashed=true;clearInterval(S._hb);var R=window.RV_TIER||{};
    try{localStorage.setItem('rv_boot',JSON.stringify({t:Date.now(),crash:1,tier:R.tier||'ultra',page:R.page}));}catch(e){}},
  /* choix de l'étudiant : 'auto' (la sonde décide), 'film', '3d' */
  set:function(m){try{if(m==='auto')localStorage.removeItem('rv_mode2');else localStorage.setItem('rv_mode2',m);
    if(m!=='film'){localStorage.removeItem('rv_sonde_h');localStorage.removeItem('rv_boot');}}catch(e){}},
  mode:function(){try{return localStorage.getItem('rv_mode2')||'auto';}catch(e){return 'auto';}},
  _crashed:false,_hb:0,_ready:false
};
