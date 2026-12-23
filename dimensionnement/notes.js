/* Correspondance entre une note (pièces, parois, réponses) et les cases du classeur Excel. */
(function(g){
"use strict";
const {Classeur,Err,attrs,coord,adr}=g.Moteur, MAT=g.MAT;
const ORI=["Nord","Nord-Est","Est","Sud-Est","Sud","Sud-Ouest","Ouest","Nord-Ouest"], EM=["Mural","Gainable","Console au sol","Cassette"];
const FA="FICHE D'ACCUEIL", CR="CALCUL DU R", D="DONNEES", C="CALCUL", R="RADIATEURS", T="TOTAL", PG="PAGE DE GARDE";
const seq=(a,b)=>Array.from({length:b-a+1},(x,i)=>a+i);
const decal=(f,dr)=>dr?f.replace(/(\$?)\b([A-Z]{1,2})(\$?)(\d+)\b/g,(m,a,c,b,r)=>a+c+b+(b?r:+r+dr)):f;

/* pièces : clé = case du premier bloc ; "R!B8" = feuille RADIATEURS. auto = formule proposée, "modele" = formule du classeur. */
const TYPES={
 clim:{
  nom:"Climatisation", court:"Clim", icone:"❄", modele:".kit-claude/modeles/NOTE_DE_DIMENSIONNEMENT_CLIM F2.xlsx", fichier:c=>"NOTE DE DIMENSIONNEMENT CLIM F2 REF "+c, feuilles:[FA,CR,D,C,T],
  max:8, pas:60, bloc:[6,61], nomPiece:"C6", surface:"C36", resultat:"C57", totalW:[T,"D16"], totalM2:[T,"C16"],
  piece:{C6:{},C7:{},C8:{auto:"DONNEES!$B$7"},C11:{def:1},C12:{},C13:{},C16:{},C17:{},C18:{},C22:{def:2},C23:{auto:"C7"},C24:{},C25:{},C28:{auto:"C36"},C31:{},C32:{auto:"C36"},C33:{def:2},C36:{},C37:{def:2.5},C41:{},
   C42:{auto:"DONNEES!$B$57",vide:1},C43:{auto:"DONNEES!$B$58",vide:1},C46:{auto:'IF(C38="","",MROUND(C38*DONNEES!$B$61,1))',vide:1},C47:{auto:"C41"},C56:{def:5,vide:1},C61:{def:"Mural"}},
  fixe:{[FA+"!C8"]:{},[FA+"!C9"]:{},[FA+"!C10"]:{},[FA+"!C11"]:{},[FA+"!C12"]:{},[FA+"!C13"]:{},[FA+"!C14"]:{},[FA+"!C18"]:{},[FA+"!C19"]:{auto:"DONNEES!$B$7"},[D+"!B5"]:{def:"Calvados"},[D+"!B7"]:{def:25},
   ...Object.fromEntries([21,22,23,24,25].flatMap(r=>[[D+"!B"+r,{auto:"modele"}],[D+"!C"+r,{auto:"modele"}]]))},
  murR:i=>D+"!B"+(13+i), murNom:i=>D+"!E"+(13+i), toits:4, toitU:i=>D+"!B"+(43+i),
  cdr:["B6","C6","D6","E6","B8","C8","D8","E8","B10","E10","B12","B22","E22","B24","C24","D24","B26","B28"],
 },
 pac:{
  nom:"PAC chauffage", court:"PAC", icone:"♨", modele:"_app/dimensionnement/modeles/NOTE_DE_DIMENSIONNEMENT_PAC.xlsx", fichier:c=>"NOTE DE DIMENSIONNEMENT PAC REF "+c, feuilles:[PG,CR,D,C,R,T],
  max:30, pas:56, pasR:55, bloc:[4,53], nomPiece:"C4", surface:"C31", resultat:"C51", totalW:[T,"E50"], totalM2:[T,"F4"],
  piece:{C4:{},C5:{def:19},C8:{def:1},C9:{},C11:{},C13:{},C14:{},C16:{},C19:{auto:"modele"},C20:{},C21:{auto:"modele"},C22:{},C25:{},C28:{},C31:{},C34:{def:2.5},C37:{auto:"modele"},"R!D5":{auto:"modele"},
   ...Object.fromEntries([...seq(8,11),...seq(14,17),...seq(20,23),...seq(26,29)].flatMap(r=>"BCDE".split("").map(c=>["R!"+c+r,{}]))),...Object.fromEntries(seq(32,35).map(r=>["R!F"+r,{}]))},
  fixe:{[PG+"!D14"]:{},[PG+"!D42"]:{},[PG+"!D43"]:{},[PG+"!D45"]:{},[PG+"!D46"]:{},[PG+"!D47"]:{},[PG+"!D48"]:{},[D+"!A5"]:{def:"Calvados"},[CR+"!C37"]:{auto:"DONNEES!$A$5"},[CR+"!E35"]:{auto:"modele"},[CR+"!E36"]:{auto:"modele"},
   [D+"!B35"]:{def:"Double vitrage"},[D+"!B37"]:{auto:"modele"},[D+"!B39"]:{auto:"modele"},[D+"!B46"]:{},[D+"!B50"]:{auto:"modele"},[D+"!B53"]:{},[T+"!H13"]:{auto:"modele"},[T+"!I13"]:{auto:"modele"},[T+"!E48"]:{def:10},[T+"!E66"]:{},[T+"!E72"]:{},[T+"!E74"]:{auto:"modele"},[T+"!E76"]:{auto:"modele"},[T+"!E78"]:{},[T+"!E80"]:{},[T+"!E85"]:{auto:"modele"},[T+"!E87"]:{auto:"modele"}},
  murR:i=>D+"!B"+(11+5*i), murNom:i=>D+"!B"+(10+5*i), toits:1, toitU:()=>D+"!B47",
  cdr:["B5","C5","D5","E5","B7","C7","D7","E7","B9","E9","B11","E11","B13","B24","E24","B26","C26","D26","B28","E28","B30","B41","B42","B43"],
 }
};
/* Erreurs de frappe du modèle PAC, corrigées dans les copies produites (le modèle n'est jamais modifié). */
function correctifs(type){
  if(type!=="pac") return [];
  return [w=>{ for(let i=0;i<30;i++){ const c=w.c(C,"G"+(7+56*i)); if(c&&c.f) c.f=c.f.replace("IF(C"+(9+56*i)+"=5,","IF(C"+(8+56*i)+"=5,"); } for(let i=0;i<30;i++){ const d=55*i, met=(a,f)=>{ w.ecrire(R,a,{f}); const c=w.c(R,a); delete c.o; };
      for(const [r,n] of [[14,3],[15,17]]){ const c=w.c(R,"F"+(r+d)); if(!c||(!c.f&&c.v==null)) met("F"+(r+d),"IF(B"+(r+d)+"=2,N"+(n+d)+",IF(B"+(r+d)+"=4,N"+(n+3+d)+",IF(B"+(r+d)+'=6,N'+(n+7+d)+',"")))'); }
      const m=w.c(R,"J"+(13+d)), j=w.c(R,"J"+(29+d)); if(m&&m.f&&j&&j.f&&!j.f.includes("=20")) met("J"+(29+d),m.f.replace(/\b([B-E])(\d+)\b/g,(x,c,r)=>c+(+r+1))); }
    /* 4 angles : le modèle donnait + 15 %, moins que 3 angles. Même règle que 1 à 3 angles : + 10 % cumulés par angle. */
    for(let i=0;i<30;i++) for(const [r,m] of [[38,7],[39,8]]){ const c=w.c(C,"G"+(r+56*i)), g7="G"+(m+56*i); if(c&&c.f) c.f=c.f.replace("0.15*"+g7,"("+g7+"*1.1*1.1*1.1*1.1)-"+g7); }
    /* Coefficients validés par Angi le 23/12/2026 (méthode 3CL-DPE 2021, § 3.2 et 3.3). */
    for(const [a,v] of [["B37",5.4],["B39",2.7]]){ const c=w.c(D,a); if(c&&c.f===undefined){ c.v=v; c.mod=true; } }
    const pf=w.c(D,"B47"); if(pf&&pf.f) for(const [r,x,y] of [[41,"0.3","0.2"],[42,"0.15","0.1"],[43,"1.7","2"],[45,"2.6","2.5"],[48,"2.8","2.5"]]) pf.f=pf.f.replace("B46=I"+r+","+x+",","B46=I"+r+","+y+",");
    const da=w.c(CR,"E24"); if(da&&da.f) da.f=da.f.replace("B24=G23,0.45,","B24=G23,0.16,");
    const e=w.c(T,"E85"); if(e&&e.f) e.f=e.f.replace("EF72=","E72="); }];
}
const sp=a=>{ const i=a.lastIndexOf("!"); return [a.slice(0,i),a.slice(i+1)]; };
const cible=(ty,k,i)=>{ const r=k.startsWith("R!"), a=coord(r?k.slice(2):k); return [r?R:C,adr(a.c,a.r+i*(r?ty.pasR:ty.pas))]; };

/* ---------- parois ---------- */
const num=v=>v==null||v===""?null:typeof v==="number"?v:null;
const lam=c=>c?(c.m==="libre"?num(c.l):MAT.lambda(c.m,num(c.ep))):null;
const nomMat=c=>c.m==="libre"?(c.nom||"Isolant λ "+String(c.l).replace(".",",")):(MAT.parId.get(c.m)||{}).nom;
const couche=c=>{ const l=lam(c), e=num(c&&c.ep); return l>0&&e>0?{f:+(e/100).toFixed(6)+"/"+l,nom:nomMat(c)+" "+String(e).replace(".",",")+" cm"}:null; };
function detailMur(m){
  const sup=couche(m.sup), iso=(m.iso||[]).map(couche).filter(Boolean), la=MAT.lames.find(x=>x[0]===(m.lame||"")), t=[];
  if(!sup&&!iso.length) return null; if(sup) t.push(sup.f); iso.forEach(x=>t.push(x.f)); if(la&&la[2]) t.push(la[2]); if(m.placo) t.push(0.04); t.push(m.rs==="lnc"?0.26:0.17);
  return {f:t.join("+"),nom:[sup,...iso].filter(Boolean).map(x=>x.nom).join(" + ")+(la&&la[2]?" + "+la[1].replace(/ \(.*/,"").toLowerCase():"")+(m.placo?" + plaque de plâtre":"")+(m.rs==="lnc"?" (sur local non chauffé)":"")};
}
const formuleMur=(m,n)=>{ const d=detailMur(m); if(!d) return null; const a=num(m.tlnc); return m.rs==="lnc"&&a!=null&&n&&n.type==="pac"?"("+d.f+")/((19-("+a+"))/(19-DONNEES!$B$5))":d.f; };
function detailToit(t){ const iso=(t.iso||[]).map(couche).filter(Boolean); if(!iso.length) return null; return {f:"1/("+iso.map(x=>x.f).join("+")+(t.placo?"+0.04":"")+"+0.14)",nom:iso.map(x=>x.nom).join(" + ")}; }

/* Toutes les cases à écrire. undefined = laisser / rétablir le modèle. */
function cases(n){
  const ty=TYPES[n.type], out=new Map(), pose=(f,a,v)=>out.set(f+"!"+a,v);
  for(const [k,d] of Object.entries(ty.fixe)){ const v=n.fixe[k]; const [f,a]=sp(k); pose(f,a,v!=null&&v!==""?v:d.auto==="modele"?undefined:d.auto?{f:d.auto}:null); }
  for(let i=0;i<ty.max;i++){ const p=n.pieces[i], dr=i*ty.pas;
    for(const [k,d] of Object.entries(ty.piece)){ const [f,a]=cible(ty,k,i); let v=p&&p[k];
      if(v==null||v==="") v=d.auto==="modele"?undefined:p?(d.auto?{f:decal(d.auto,dr)}:null):d.vide?(d.auto?{f:decal(d.auto,dr)}:d.def):null;
      pose(f,a,v); }
    if(p) for(const k of Object.keys(p)) if(!ty.piece[k]&&/^(R!)?[A-Z]+\d+$/.test(k)){ const [f,a]=cible(ty,k,i); pose(f,a,p[k]); } }
  for(let i=0;i<5;i++){ const m=n.murs[i]; let v=null, nom=null; if(m){ const f=formuleMur(m,n); v=m.mode==="calc"?(f?{f}:null):(m.r===undefined?null:m.r); nom=m.nom||(m.mode==="calc"&&f?detailMur(m).nom:null); } const [a,b]=sp(ty.murR(i)); pose(a,b,v); const [c,e]=sp(ty.murNom(i)); pose(c,e,nom); }
  for(let i=0;i<ty.toits;i++){ const t=n.toits[i]||{}, d=t.mode==="calc"&&detailToit(t), [a,b]=sp(ty.toitU(i)); pose(a,b,d?{f:d.f}:t.mode==="u"&&t.u!=null?t.u:undefined); if(d&&n.type==="pac") pose(D,"B46",d.nom); }
  // feuille CALCUL DU R : premier mur calculé + plancher
  for(const a of ty.cdr) pose(CR,a,/^[CE]/.test(a)?undefined:null);
  const cl=n.type==="clim", ix=cl?0:1, L=cl?{sup:6,iso:8,pl:10,rs:12,sol:22,isol:24,rev:26,rss:28}:{sup:5,iso:7,div:9,pl:11,rs:13,sol:24,isol:26,rev:28,rss:30};
  const ligne=(r,c)=>{ const m=MAT.parId.get(c.m), l=lam(c); if(!(l>0)||!(num(c.ep)>0)) return; if(m&&m.xl) pose(CR,"B"+r,m.xl[ix]); else { pose(CR,"B"+r,nomMat(c)); pose(CR,"C"+r,l); } pose(CR,"D"+r,num(c.ep)); };
  const m0=n.murs.find(m=>m&&m.mode==="calc"&&detailMur(m));
  if(m0){ if(couche(m0.sup)) ligne(L.sup,m0.sup); else { pose(CR,"B"+L.sup,"(sans support)"); pose(CR,"E"+L.sup,0); }
    const iso=(m0.iso||[]).filter(couche); if(iso.length===1) ligne(L.iso,iso[0]); else if(iso.length){ pose(CR,"B"+L.iso,iso.map(x=>couche(x).nom).join(" + ")); pose(CR,"E"+L.iso,{f:iso.map(x=>couche(x).f).join("+")}); }
    const la=MAT.lames.find(x=>x[0]===(m0.lame||"")), aLa=la&&la[2];
    if(cl){ if(m0.placo||aLa){ pose(CR,"B10",(m0.placo?"Plaque de platre":"")+(aLa?(m0.placo?" + ":"")+la[1]:"")); if(aLa) pose(CR,"E10",(m0.placo?0.04:0)+la[2]); } }
    else { if(aLa){ if(la[0]==="xl") pose(CR,"B9","Lame d'air"); else if(la[0]==="bp") pose(CR,"B9","Brique platrière"); else { pose(CR,"B9",la[1]); pose(CR,"E9",la[2]); } } if(m0.placo) pose(CR,"B11","Plaque de plâtre"); const z=n.murs.find(m=>m&&m.mode==="calc"&&m.rs==="lnc"&&num(m.tlnc)!=null); if(z){ pose(CR,"B41",19); pose(CR,"B42",z.tlnc); pose(CR,"B43",{f:"DONNEES!$B$5"}); } }
    pose(CR,"B"+L.rs,m0.rs==="lnc"?"Sur LNC":cl?"Sur exterieur":"Sur extérieur");
  }
  const s=n.sol||{}, pl=MAT.planchers.find(x=>x[0]===s.type);
  if(pl){ pose(CR,"B"+L.sol,pl[3+ix]); if(s.iso&&couche(s.iso)) ligne(L.isol,s.iso); if(s.rev) pose(CR,"B"+L.rev,s.rev); pose(CR,"B"+L.rss,s.rs==="tp"?"Sur TP":"Sur cave/VS"); }
  if(!cl) pose(D,"B42",s.mode==="r"?(s.r===undefined?null:s.r):undefined);
  for(const [k,v] of Object.entries(n.autres||{})){ const [f,a]=sp(k); pose(f,a,v); }
  return out;
}
const pareil=(a,b)=>a===b||(a&&b&&typeof a==="object"&&typeof b==="object"&&a.f===b.f);
/* N'écrit que ce qui a changé depuis le dernier appel. */
function appliquer(w,n){
  const c=cases(n), av=w._cases||new Map();
  for(const [k,v] of c) if(!av.has(k)||!pareil(av.get(k),v)){ const [f,a]=sp(k); if(v===undefined) w.retablir(f,a); else w.ecrire(f,a,v); }
  for(const k of av.keys()) if(!c.has(k)){ const [f,a]=sp(k); w.retablir(f,a); }
  w._cases=c; return w;
}
const val=(w,f,a)=>{ const v=w.val(f,a); return v instanceof Err?null:v; };
const totaux=(w,n)=>{ const t=TYPES[n.type], x=val(w,...t.totalW), y=val(w,...t.totalM2); return {w:typeof x==="number"?Math.round(x):0,m2:typeof y==="number"?Math.round(y*10)/10:0}; };
const caseP=(n,k,i)=>cible(TYPES[n.type],k,i);

function nouvelle(type){
  const ty=TYPES[type], n={v:1,type,fixe:{},pieces:[],murs:[{nom:"",mode:"calc",sup:{m:"",ep:null},iso:[{m:"",ep:null}],lame:"",placo:true,rs:"ext"}],toits:[],sol:{},autres:{}};
  for(const [k,d] of Object.entries(ty.fixe)) if(d.def!==undefined) n.fixe[k]=d.def;
  n.pieces.push(nouvellePiece(type)); return n;
}
function nouvellePiece(type,mod){ const p={}; for(const [k,d] of Object.entries(TYPES[type].piece)) if(d.def!==undefined) p[k]=d.def; if(mod) for(const k of type==="clim"?["C22","C37","C61","C31"]:["C5","C34"]) if(mod[k]!=null) p[k]=mod[k]; return p; }

/* ---------- reprise d'une note Excel existante ---------- */
const typeDe=w=>w.F.has(C)&&w.F.has(T)&&w.F.has(D)?(w.F.has(FA)?"clim":w.F.has(PG)&&w.F.has(R)?"pac":null):null;
const ARITH=/^[\d\s.+\-*\/()^]+$/;
function lire(w,mod){
  const type=typeDe(w); if(!type) throw new Error("Ce classeur n’a pas la structure de nos notes clim ou PAC : il ne peut pas être repris ici."); const ty=TYPES[type], n=nouvelle(type); n.fixe={}; n.pieces=[]; n.murs=[];
  const norm=f=>f.replace(/\s/g,"").toUpperCase();
  const prendre=(f,a,d,dr)=>{ const c=w.c(f,a); if(!c) return undefined; if(c.f!==undefined){ const m=mod.c(f,a); if(d&&d.auto){ if(d.auto==="modele"?(m&&m.f!==undefined&&norm(m.f)===norm(c.f)):norm(decal(d.auto,dr||0))===norm(c.f)) return undefined; } if(ARITH.test(c.f)) return {f:c.f}; const v=w.val(f,a); return v instanceof Err||v===""||v==null?undefined:v; }
    if(c.v==null||c.v===""||c.v instanceof Err) return undefined; if(d&&d.auto==="modele"){ const m=mod.c(f,a); if(m&&m.f===undefined&&m.v===c.v) return undefined; } return c.v; };
  const vu=new Set();
  for(const [k,d] of Object.entries(ty.fixe)){ const [f,a]=sp(k); vu.add(k); const v=prendre(f,a,d); if(v!==undefined) n.fixe[k]=v; }
  if(type==="clim") delete n.fixe[FA+"!C19"];
  for(let i=0;i<ty.max;i++){ const p={}; for(const [k,d] of Object.entries(ty.piece)){ const [f,a]=cible(ty,k,i); vu.add(f+"!"+a); const v=prendre(f,a,d,i*ty.pas); if(v!==undefined) p[k]=v; }
    // une valeur vide là où la proposition automatique donnerait autre chose doit rester vide
    if(p[ty.nomPiece]!=null||p[ty.surface]!=null){ if(type==="clim") for(const k of ["C23","C28","C32","C47","C42","C43","C46"]){ const [f,a]=cible(ty,k,i), c=w.c(f,a); if(!c||(c.f===undefined&&(c.v==null||c.v===""))) p[k]=k==="C23"?undefined:0; if(p[k]===undefined) delete p[k]; } n.pieces[i]=p; } }
  while(n.pieces.length&&!n.pieces[n.pieces.length-1]) n.pieces.pop(); for(let i=0;i<n.pieces.length;i++) if(!n.pieces[i]) n.pieces[i]={}; if(!n.pieces.length) n.pieces.push(nouvellePiece(type));
  for(let i=0;i<5;i++){ const [a,b]=sp(ty.murR(i)), [c,e]=sp(ty.murNom(i)); vu.add(a+"!"+b); vu.add(c+"!"+e); const r=prendre(a,b), nom=prendre(c,e); if(r!==undefined||nom!==undefined) n.murs[i]={nom:nom!=null?String(nom):"",mode:"r",r}; }
  for(let i=0;i<5;i++) if(!n.murs[i]&&n.murs.length>i) n.murs[i]={nom:"",mode:"r"}; if(!n.murs.length) n.murs.push({nom:"",mode:"r"});
  for(let i=0;i<ty.toits;i++){ const [a,b]=sp(ty.toitU(i)); vu.add(a+"!"+b); const v=prendre(a,b,{auto:"modele"}); n.toits[i]=v===undefined?{}:{mode:"u",u:v}; }
  if(type==="pac"){ vu.add(D+"!B42"); let v=prendre(D,"B42",{auto:"modele"}); const e=w.c(CR,"E24"), me=mod.c(CR,"E24"), r=w.val(D,"B42"); /* ancien coefficient de plancher : la note reprise garde sa résistance */ if(v===undefined&&typeof r==="number"&&e&&e.f&&me&&me.f&&norm(e.f)!==norm(me.f)&&w.val(CR,"E24")!==mod.val(CR,"E24")&&/dalle/i.test(String(w.val(CR,"B24")||""))) v=r; n.sol=v===undefined?{}:{mode:"r",r:v}; }
  // le reste : cases modifiées à la main par rapport au modèle (nombres), et feuille CALCUL DU R telle quelle
  for(const f of ty.feuilles){ const F=w.F.get(f); if(!F) continue; for(const [a,c] of F.C){ const k=f+"!"+a; if(vu.has(k)) continue; const m=mod.c(f,a), cdr=f===CR&&ty.cdr.includes(a);
      if(cdr){ if(c.f!==undefined&&m&&m.f!==undefined&&!ARITH.test(c.f)) continue; const v=prendre(f,a); if(v!==undefined) n.autres[k]=v; continue; }
      let v; if(c.f===undefined){ if(typeof c.v!=="number"||(m&&m.f===undefined&&m.v===c.v)) continue; v=c.v; } else if(ARITH.test(c.f)&&!(m&&m.f!==undefined&&norm(m.f)===norm(c.f))) v={f:c.f}; else continue;
      if(f===C||f===R){ const {r}=coord(a), pas=f===C?ty.pas:ty.pasR, base=f===C?ty.bloc:[3,53], i=Math.floor((r-base[0])/pas), rb=r-i*pas; if(i>=0&&i<n.pieces.length&&rb<=base[1]){ n.pieces[i][(f===R?"R!":"")+a.replace(/\d+/,"")+rb]=v; continue; } if(r<base[0]) n.autres[k]=v; continue; }
      n.autres[k]=v; } }
  return n;
}
/* Compare les pages TOTAL de deux classeurs : liste des cases différentes. */
function ecartsTotal(a,b){ const o=[]; for(const [k,c] of a.F.get(T).C){ if(c.f===undefined) continue; let x=a.val(T,k), y=b.val(T,k); if(x instanceof Err) x=x.c; if(y instanceof Err) y=y.c; const vide=v=>v==null||v===""||v===0; if(x===y||(vide(x)&&vide(y))||(typeof x==="number"&&typeof y==="number"&&Math.abs(x-y)<1e-6*Math.max(1,Math.abs(x)))) continue; o.push([k,x,y]); } return o; }

/* ---------- saisie des nombres : 12,5 ou calcul (7,4+4,8)*2,5 ---------- */
function saisir(s){ s=String(s==null?"":s).trim(); if(s==="") return {v:undefined}; const t=s.replace(/^=/,"").replace(/,/g,".").replace(/\s+/g,"").replace(/[×x]/gi,"*").replace(/÷/g,"/"); if(/^-?(\d+\.?\d*|\.\d+)$/.test(t)) return {v:parseFloat(t)}; if(!/^[\d.+\-*\/()]+$/.test(t)) return {err:true};
  try{ const v=new Classeur(); v.F=new Map([["x",{C:new Map([["A1",{f:t}]])}]]); v.memo=new Map(); const r=v.val("x","A1"); if(typeof r!=="number") return {err:true}; return {v:{f:t},r}; }catch(e){ return {err:true}; } }
const montrer=v=>v==null?"":typeof v==="object"?"= "+v.f.replace(/\./g,","):typeof v==="number"?String(v).replace(".",","):String(v);
const dateXl=iso=>{ const m=/^(\d{4})-(\d\d)-(\d\d)/.exec(iso||""); return m?Math.round(Date.UTC(+m[1],m[2]-1,+m[3])/864e5)+25569:undefined; };
const xlDate=n=>typeof n==="number"?new Date((n-25569)*864e5).toISOString().slice(0,10):"";
g.Notes={TYPES,ORI,EM,cases,appliquer,totaux,val,caseP,nouvelle,nouvellePiece,typeDe,lire,ecartsTotal,correctifs,detailMur,detailToit,lam,saisir,montrer,dateXl,xlDate,sp};
})(typeof self!=="undefined"?self:globalThis);
