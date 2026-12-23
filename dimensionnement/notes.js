/* Correspondance entre une note (pièces, parois, réponses) et les cases du classeur Excel. */
(function(g){
"use strict";
const {Classeur,Err,attrs,coord,adr}=g.Moteur, MAT=g.MAT, RAD=g.RAD, PAC=g.PAC;
const ORI=["Nord","Nord-Est","Est","Sud-Est","Sud","Sud-Ouest","Ouest","Nord-Ouest"], EM=["Mural","Gainable","Console au sol","Cassette"];
const FA="FICHE D'ACCUEIL", CR="CALCUL DU R", D="DONNEES", C="CALCUL", R="RADIATEURS", T="TOTAL", PG="PAGE DE GARDE";
const seq=(a,b)=>Array.from({length:b-a+1},(x,i)=>a+i);
const decal=(f,dr)=>dr?f.replace(/(\$?)\b([A-Z]{1,2})(\$?)(\d+)\b/g,(m,a,c,b,r)=>a+c+b+(b?r:+r+dr)):f;

/* pièces : clé = case du premier bloc ; "R!B8" = feuille RADIATEURS. auto = formule proposée, "modele" = formule du classeur. */
const TYPES={
 clim:{
  nom:"Climatisation", court:"Clim", icone:"❄", modele:".kit-claude/modeles/NOTE_DE_DIMENSIONNEMENT_CLIM F2.xlsx", fichier:c=>"NOTE DE DIMENSIONNEMENT CLIM F2 REF "+c, feuilles:[FA,CR,D,C,T],
  max:8, pas:60, bloc:[6,61], nomPiece:"C6", surface:"C36", resultat:"C57", totalW:[T,"D16"], totalM2:[T,"C16"],
  piece:{C6:{},C7:{},C8:{auto:"DONNEES!$B$7"},C11:{def:1},C12:{},C13:{},C16:{},C17:{},C18:{},C22:{},C23:{auto:"C7"},C24:{},C25:{},C28:{auto:"C36"},C31:{},C32:{auto:"C36"},C33:{def:2},C36:{},C37:{def:2.5},C41:{},
   C42:{auto:"DONNEES!$B$57",vide:1},C43:{auto:"DONNEES!$B$58",vide:1},C46:{auto:'IF(C38="","",MROUND(C38*DONNEES!$B$61,1))',vide:1},C47:{auto:"C41"},C56:{def:5,vide:1},C61:{def:"Mural"}},
  fixe:{[FA+"!C8"]:{},[FA+"!C9"]:{},[FA+"!C10"]:{},[FA+"!C11"]:{},[FA+"!C12"]:{},[FA+"!C13"]:{},[FA+"!C14"]:{},[FA+"!C18"]:{},[FA+"!C19"]:{auto:"DONNEES!$B$7"},[D+"!B5"]:{def:"Calvados"},[D+"!B7"]:{def:25},
   ...Object.fromEntries([21,22,23,24,25].flatMap(r=>[[D+"!B"+r,{auto:"modele"}],[D+"!C"+r,{auto:"modele"}]]))},
  murR:i=>D+"!B"+(13+i), murNom:i=>D+"!E"+(13+i), toits:4, toitU:i=>D+"!B"+(43+i),
  cdr:["B6","C6","D6","E6","B8","C8","D8","E8","B10","E10","B12","B22","E22","B24","C24","D24","B26","B28"],
 },
 pac:{
  nom:"PAC chauffage", court:"PAC", icone:"♨", modele:"_app/dimensionnement/modeles/NOTE_DE_DIMENSIONNEMENT_PAC.xlsx", fichier:c=>"NOTE DE DIMENSIONNEMENT PAC REF "+c, feuilles:[PG,CR,D,C,R,T],
  max:30, pas:56, pasR:55, bloc:[4,53], nomPiece:"C4", surface:"C31", resultat:"C51", totalW:[T,"E50"], totalM2:[T,"F4"],
  piece:{C4:{},C5:{def:19},C8:{def:1},C9:{},C11:{},C13:{},C14:{},C16:{},C19:{},C20:{},C21:{},C22:{},C25:{},C28:{},C31:{},C34:{def:2.5},C37:{auto:"modele"},"R!D5":{auto:"modele"},
   ...Object.fromEntries([...seq(8,11),...seq(14,17),...seq(20,23),...seq(26,29)].flatMap(r=>"BCDE".split("").map(c=>["R!"+c+r,{}]))),...Object.fromEntries(seq(32,35).map(r=>["R!F"+r,{}]))},
  fixe:{[PG+"!D14"]:{},[PG+"!D42"]:{},[PG+"!D43"]:{},[PG+"!D45"]:{},[PG+"!D46"]:{},[PG+"!D47"]:{},[PG+"!D48"]:{},[D+"!A5"]:{def:"Calvados"},[CR+"!C37"]:{auto:"DONNEES!$A$5"},[CR+"!E35"]:{auto:"modele"},[CR+"!E36"]:{auto:"modele"},
   [D+"!B35"]:{def:"Double vitrage"},[D+"!B37"]:{auto:"modele"},[D+"!B39"]:{auto:"modele"},[D+"!B46"]:{},[D+"!B50"]:{auto:"modele"},[D+"!B53"]:{},[T+"!H13"]:{auto:"modele"},[T+"!I13"]:{auto:"modele"},[T+"!E48"]:{def:10},[T+"!E66"]:{},[T+"!E72"]:{}},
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
    adapterPac(w); }];
}
/* Demandes d'Angi du 23/12/2026 : agences, vitrage à protection solaire, liste des PAC, lignes retirées de TOTAL. Copies seulement. */
const AGENCES=[["Agence d'Ifs","600, Boulevard Charles Cros","14123 - Ifs","Tel : 02.31.23.08.18",""],["Agence de Villedieu les Poêles","Rond point des Estuaires","50800 - Villedieu les Poêles","Tel : 02.33.91.20.90","Fax : 02.33.91.20.94"],["Agence de Tourlaville","703, Boulevard de l'EST","50110 - Tourlaville","Tel : 02.33.20.19.19","Fax : 02.33.23.37.49"],["Agence de Granville","851, Avenue de l'Europe","50400 - Granville","Tel : 02.33.90.01.73",""]];
const RETIREES=[74,76,78,80,82,85,87], U_SOLAIRE=1.5;
function adapterPac(w){
  const met=(f,a,v)=>{ w.ecrire(f,a,v); delete w.c(f,a).o; }, q=t=>'"'+t+'"';
  if(!w.F.has(PG)) return;
  AGENCES.forEach((x,i)=>met(PG,"J"+(11+i),x[0]));
  [[15,1],[16,2],[18,3],[19,4]].forEach(([r,k])=>met(PG,"D"+r,{f:'IF($D$14="","",'+AGENCES.map(x=>"IF($D$14="+q(x[0])+","+q(x[k])+",").join("")+'""'+")".repeat(AGENCES.length+1)}));
  /* Savane et panneaux : puissances du catalogue Chappée à la place de celles du modèle. */
  const SAV=[["54.7","S2",480],["71.5","S2",630],["87.2","S2",780],["100.8","S2",900],["77.7","S3",480],["98.3","S3",630],["117.8","S3",780],["136","S3",900],["94.5","S4",480],["122.8","S4",630],["146.6","S4",780],["168.3","S4",900]];
  for(const [a,c] of w.F.get(R).C){ if(!c.f) continue; if(/^R\d/.test(a)) c.f=c.f.replace(/\*([\d.]+)\*\(\(/g,(m,v)=>{ const x=SAV.find(z=>z[0]===v); return x?"*"+RAD.puissance("Savane",x[1],x[2])+"*((":m; });
    else if(/^[H-K]\d/.test(a)){ const t=/C\d+=(\d+)/.exec(c.f), h=/D\d+=(\d+)/.exec(c.f), q=t&&h&&RAD.puissance("Panneaux",+t[1],+h[1]); if(q) c.f=c.f.replace(/(E\d+=(\d+),)[\d.]+\*B/g,(m,x,e)=>x+(+e===50?q/1000:+(q/1000*Math.pow(e/50,1.3)).toFixed(4))+"*B"); } }
  met(D,"C38","Double vitrage, protection solaire"); met(D,"C39",U_SOLAIRE);
  for(let i=0;i<30;i++) for(const r of [19,21]){ const n=r+56*i, c=w.c(C,"G"+n); if(c&&c.f) c.f=c.f.replace('"ERREUR"',"IF(C"+n+"=3,C"+(n+1)+"*(C"+(5+56*i)+"-(DONNEES!$B$5))*DONNEES!$C$39,\"ERREUR\")"); met(C,"B"+n,"Vitrage mur n°"+(r===19?1:2)+" (1 simple, 2 double, 3 double prot. solaire) :"); }
  let x=w.xml.get(T); const st=(w.c(T,"AF15")||{}).s, n0=112, n1=n0+PAC.tout.length-1;
  x=x.replace("</sheetData>",Array.from({length:n1-109},(z,i)=>'<row r="'+(110+i)+'"/>').join("")+"</sheetData>");
  x=x.replace(/\$AF\$14:\$AF\$56/,"$AF$"+(n0-1)+":$AF$"+n1).replace(/<dataValidation\b[^>]*sqref="E80 E78"[^>]*>[\s\S]*?<\/dataValidation>/,"").replace(/<dataValidation\b[^>]*sqref="E76"[^>]*\/>/,"");
  const nb=(x.match(/<dataValidation\b/g)||[]).length; x=x.replace(/<dataValidations\b[^>]*>/,m=>m.replace(/count="\d+"/,'count="'+nb+'"'));
  x=x.replace(/<row\b([^>]*?)(\/?)>/g,(m,a,b)=>{ const r=+attrs(a).r; return r>=73&&r<=87?"<row"+a+' hidden="1"'+b+">":m; }); w.xml.set(T,x);
  for(const r of RETIREES) for(const c of ["B","E"]) if(w.c(T,c+r)) met(T,c+r,null);
  for(let r=15;r<=56;r++) if(w.c(T,"AF"+r)) met(T,"AF"+r,null);
  PAC.tout.forEach((t,i)=>{ met(T,"AF"+(n0+i),t); w.c(T,"AF"+(n0+i)).s=st; });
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
function detailToit(t){ const iso=(t.iso||[]).map(couche).filter(Boolean); if(!iso.length&&!t.placo) return null; return {f:"1/("+[...iso.map(x=>x.f),...(t.placo?["0.04"]:[]),"0.14"].join("+")+")",nom:iso.map(x=>x.nom).join(" + ")||"Plaque de plâtre, sans isolant"}; }

/* Toutes les cases à écrire. undefined = laisser / rétablir le modèle. */
function cases(n){
  const ty=TYPES[n.type], out=new Map(), pose=(f,a,v)=>out.set(f+"!"+a,v);
  for(const [k,d] of Object.entries(ty.fixe)){ const v=n.fixe[k]; const [f,a]=sp(k); pose(f,a,v!=null&&v!==""?v:d.auto==="modele"?undefined:d.auto?{f:d.auto}:null); }
  for(let i=0;i<ty.max;i++){ const p=n.pieces[i], dr=i*ty.pas;
    const rad=n.type==="pac"&&p&&p.m?casesRad(p):null;
    for(const [k,d] of Object.entries(ty.piece)){ const [f,a]=cible(ty,k,i); let v=rad&&k in rad?rad[k]:p&&p[k];
      if(v==null||v==="") v=d.auto==="modele"?undefined:p?(d.auto?{f:decal(d.auto,dr)}:null):d.vide?(d.auto?{f:decal(d.auto,dr)}:d.def):null;
      pose(f,a,v); }
    if(n.type==="pac") for(const F of Object.values(RAD.T)) for(let r=F.r;r<F.r+4;r++){ const k="R!F"+r, [f,a]=cible(ty,k,i); pose(f,a,rad&&rad[k]?{f:rad[k](r+i*ty.pasR)}:undefined); }
    if(p) for(const k of Object.keys(p)) if(!ty.piece[k]&&/^(R!)?[A-Z]+\d+$/.test(k)){ const [f,a]=cible(ty,k,i); pose(f,a,p[k]); } }
  for(let i=0;i<5;i++){ const m=n.murs[i]; let v=null, nom=null; if(m){ const f=formuleMur(m,n); v=m.mode==="calc"?(f?{f}:null):(m.r===undefined?null:m.r); nom=m.nom||(m.mode==="calc"&&f?detailMur(m).nom:null); } const [a,b]=sp(ty.murR(i)); pose(a,b,v); const [c,e]=sp(ty.murNom(i)); pose(c,e,nom); }
  for(let i=0;i<ty.toits;i++){ const t=n.toits[i]||{}, d=t.mode==="calc"&&detailToit(t), [a,b]=sp(ty.toitU(i)); pose(a,b,d?{f:d.f}:t.mode==="u"&&t.u!=null?t.u:n.type==="pac"||n.pieces.some(p=>p&&p.C31===i+1)?null:undefined); if(n.type==="pac"){ if(d) pose(D,"B46",d.nom); } else pose(D,"A"+(43+i),d?"Type "+(i+1)+" - "+d.nom:undefined); }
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
const reel=v=>v&&typeof v==="object"?(saisir(v.f).r??null):typeof v==="number"?v:null;
function casesRad(p){ const o={}; for(const [fam,F] of Object.entries(RAD.T)) for(let r=F.r;r<F.r+4;r++){ const c=RAD.cases(fam,p.m[r],reel); for(const k of ["B","C","D","E"]) o["R!"+k+r]=c[k]; if(c.F) o["R!F"+r]=c.F; } return o; }
/* Puissance des radiateurs selon la température d'eau, pièce par pièce, et température conseillée.
   Écart départ-retour : 5 K jusqu'à 45 °C, 8 K à 55 °C, 10 K à 65 °C (régimes de la norme EN 14511). */
const chute=t=>t<=45?5:t<=55?5+(t-45)*.3:t<=65?8+(t-55)*.2:10, EAUX=[35,45,55,65];
function regimes(w,n){ const L=[]; n.pieces.forEach((p,i)=>{ const x=val(w,T,"H"+(15+i)), b=val(w,T,"F"+(15+i)), ti=reel(val(w,...caseP(n,"C5",i))), nom=p.C4||"Pièce "+(i+1); if(!(b>0)) return; if(!(x>0)||ti==null){ L.push({i,nom,b,x:0}); return; }
    const a=t=>x*Math.pow(Math.max(0,t-chute(t)/2-ti)/50,1.3); let t=Math.ceil(ti)+3; while(t<95&&a(t)<b) t++; L.push({i,nom,b,x,ti,t,p:EAUX.map(a)}); });
  const R=L.filter(l=>l.t), m=R.reduce((a,l)=>!a||l.t>a.t?l:a,null); return {L,R,sans:L.filter(l=>!l.t),t:m?Math.max(30,m.t):null,pire:m}; }
/* Met une note enregistrée ou reprise avant les demandes du 23/12/2026 au format actuel, sans changer ses résultats. */
function moderniser(n,w){ if(n.v>=2) return false; const pac=n.type==="pac";
  if(pac){ const sv=n.fixe[D+"!B35"]==="Simple vitrage"?1:2, dt=+(/\d+/.exec(n.fixe[T+"!H13"]||"")||[50])[0], k50=e=>Math.pow(50/e,1.3);
    n.pieces.forEach((p,i)=>{ for(const [a,b] of [["C20","C19"],["C22","C21"]]) if(p[a]==null) delete p[b]; else if(p[b]==null) p[b]=sv;
      p.m=p.m||{}; for(const [fam,F] of Object.entries(RAD.T)) for(let r=F.r;r<F.r+4;r++){ const [b,c,d,e]=["B","C","D","E"].map(k=>p["R!"+k+r]); if(b!=null||c!=null||d!=null){ const ep=F.ep.find(x=>x[0]===b), m=fam==="Panneaux"?{h:d,t:c,l:b}:{h:c,e:ep?ep[1]:undefined,n:d}; if(typeof m.h==="number") m.h/=10; if(typeof m.e==="number") m.e/=10; if(typeof m.l==="number") m.l/=10; for(const k of Object.keys(m)) if(m[k]==null) delete m[k]; p.m[r]=m; } for(const k of ["B","C","D","E"]) delete p["R!"+k+r]; }
      if(dt!==50) for(let r=32;r<36;r++) if(typeof p["R!F"+r]==="number") p["R!F"+r]=Math.round(p["R!F"+r]*k50(dt)); });
    delete n.fixe[T+"!H13"]; if(n.fixe[T+"!I13"]==="ΔT 50K") delete n.fixe[T+"!I13"]; for(const o of [n.fixe,n.autres||{}]) for(const r of RETIREES) delete o[T+"!E"+r];
    if(n.fixe[PG+"!D14"]==="Agence de Saint Contest") n.fixe[PG+"!D14"]=AGENCES[0][0];
    const t=n.toits[0]||{}, u=val(w,D,"B47"); if(!t.mode&&typeof u==="number") n.toits[0]={mode:"u",u}; }
  else { n.pieces.forEach(p=>{ if(p.C13==null) delete p.C22; }); for(let i=0;i<4;i++) if(!(n.toits[i]||{}).mode&&n.pieces.some(p=>p&&p.C31===i+1)){ const u=val(w,D,"B"+(43+i)); if(typeof u==="number") n.toits[i]={mode:"u",u}; } }
  n.v=2; return true; }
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
  const ty=TYPES[type], n={v:2,type,fixe:{},pieces:[],murs:[{nom:"",mode:"calc",sup:{m:"",ep:null},iso:[{m:"",ep:null}],lame:"",placo:true,rs:"ext"}],toits:[],sol:{},autres:{}};
  for(const [k,d] of Object.entries(ty.fixe)) if(d.def!==undefined) n.fixe[k]=d.def;
  n.pieces.push(nouvellePiece(type)); return n;
}
function nouvellePiece(type,mod){ const p={}; for(const [k,d] of Object.entries(TYPES[type].piece)) if(d.def!==undefined) p[k]=d.def; if(mod) for(const k of type==="clim"?["C37","C61","C31"]:["C5","C34"]) if(mod[k]!=null) p[k]=mod[k]; return p; }

/* ---------- reprise d'une note Excel existante ---------- */
const typeDe=w=>w.F.has(C)&&w.F.has(T)&&w.F.has(D)?(w.F.has(FA)?"clim":w.F.has(PG)&&w.F.has(R)?"pac":null):null;
const ARITH=/^[\d\s.+\-*\/()^]+$/;
function lire(w,mod){
  const type=typeDe(w); if(!type) throw new Error("Ce classeur n’a pas la structure de nos notes clim ou PAC : il ne peut pas être repris ici."); const ty=TYPES[type], n=nouvelle(type); n.v=1; n.fixe={}; n.pieces=[]; n.murs=[];
  const norm=f=>f.replace(/\s/g,"").toUpperCase();
  const prendre=(f,a,d,dr)=>{ const c=w.c(f,a); if(!c) return undefined; if(c.f!==undefined){ const m=mod.c(f,a); if(d&&d.auto){ if(d.auto==="modele"?(m&&m.f!==undefined&&norm(m.f)===norm(c.f)):norm(decal(d.auto,dr||0))===norm(c.f)) return undefined; } if(ARITH.test(c.f)) return {f:c.f}; const v=w.val(f,a); return v instanceof Err||v===""||v==null?undefined:v; }
    if(c.v==null||c.v===""||c.v instanceof Err) return undefined; if(d&&d.auto==="modele"){ const m=mod.c(f,a); if(m&&m.f===undefined&&m.v===c.v) return undefined; } return c.v; };
  const vu=new Set();
  for(const [k,d] of Object.entries(ty.fixe)){ const [f,a]=sp(k); vu.add(k); const v=prendre(f,a,d); if(v!==undefined) n.fixe[k]=v; }
  if(type==="clim") delete n.fixe[FA+"!C19"]; else for(const r of RETIREES) vu.add(T+"!E"+r);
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
function ecartsTotal(a,b){ const o=[]; const pac=a.F.has(PG); for(const [k,c] of a.F.get(T).C){ if(c.f===undefined) continue; if(pac&&coord(k).r>=73&&coord(k).r<=87) continue; let x=a.val(T,k), y=b.val(T,k); if(x instanceof Err) x=x.c; if(y instanceof Err) y=y.c; const vide=v=>v==null||v===""||v===0; if(x===y||(vide(x)&&vide(y))||(typeof x==="number"&&typeof y==="number"&&Math.abs(x-y)<1e-6*Math.max(1,Math.abs(x)))) continue; o.push([k,x,y]); } return o; }

/* ---------- saisie des nombres : 12,5 ou calcul (7,4+4,8)*2,5 ---------- */
function saisir(s){ s=String(s==null?"":s).trim(); if(s==="") return {v:undefined}; const t=s.replace(/^=/,"").replace(/,/g,".").replace(/\s+/g,"").replace(/[×x]/gi,"*").replace(/÷/g,"/"); if(/^-?(\d+\.?\d*|\.\d+)$/.test(t)) return {v:parseFloat(t)}; if(!/^[\d.+\-*\/()]+$/.test(t)) return {err:true};
  try{ const v=new Classeur(); v.F=new Map([["x",{C:new Map([["A1",{f:t}]])}]]); v.memo=new Map(); const r=v.val("x","A1"); if(typeof r!=="number") return {err:true}; return {v:{f:t},r}; }catch(e){ return {err:true}; } }
const montrer=v=>v==null?"":typeof v==="object"?"= "+v.f.replace(/\./g,","):typeof v==="number"?String(v).replace(".",","):String(v);
const dateXl=iso=>{ const m=/^(\d{4})-(\d\d)-(\d\d)/.exec(iso||""); return m?Math.round(Date.UTC(+m[1],m[2]-1,+m[3])/864e5)+25569:undefined; };
const xlDate=n=>typeof n==="number"?new Date((n-25569)*864e5).toISOString().slice(0,10):"";
g.Notes={TYPES,ORI,EM,cases,appliquer,totaux,val,caseP,nouvelle,nouvellePiece,typeDe,lire,ecartsTotal,correctifs,detailMur,detailToit,lam,saisir,montrer,dateXl,xlDate,sp,AGENCES,regimes,moderniser,reel,EAUX};
})(typeof self!=="undefined"?self:globalThis);
