/* Radiateurs : cotes relevées sur le chantier -> modèle du catalogue -> puissance à ΔT 50.
   Puissances par élément (fonte, Savane, lamellaires) ou par mètre (panneaux), pour chaque hauteur du catalogue. */
(function(g){
"use strict";
/* famille : r = première ligne dans la feuille RADIATEURS ; ep : [code du classeur, épaisseur réelle en mm, {hauteur en mm : W à ΔT 50}]
   Fonte : tables de la note Excel (radiateurs Chappée), complétées par le catalogue technique Frédéric Matt (Chappée), hauteurs pieds compris.
   Savane : catalogue Chappée, complété par le barème Savane des Artisans Décapeurs, hauteurs sans pieds.
   Panneaux : catalogue Chappée Samba, W par mètre. Lamellaires : tables de la note Excel. */
const T={
 Fonte:{r:14,ep:[[2,68,{415:27,615:49,765:59.2,915:71.3,1054:83}],[4,146,{350:45,450:63,650:90,800:110.7,950:132.9,1070:145}],[6,223,{350:64,450:91,480:93.5,650:130,800:159.7,950:192.8,1070:217}]]},
 Savane:{r:20,ep:[["S2",65,{480:53.8,630:68.6,780:84,900:97.4}],["S3",102,{480:75.5,630:95.3,780:115,900:132}],["S4",142,{480:93.6,630:119,780:144,900:165}],["S6",223,{285:79.8}]]},
 Lamellaires:{r:26,ep:[[60,60,{400:23.8,600:32.8,800:41.1,1000:49}],[90,90,{400:30.9,600:42.4,800:53.1,1000:63.2}],[110,110,{600:48.2,800:61.9,1000:76.7}],[120,120,{300:30.4,400:37.8}]]},
 Panneaux:{r:8,ep:[[10,45,{400:452,500:538,600:621,700:706,900:876}],[11,72,{400:630,500:762,600:891,700:1017,900:1260}],[20,72,{400:722,500:867,600:1002,700:1138,900:1398}],[21,72,{400:924,500:1108,600:1284,700:1455,900:1791}],[22,101,{300:867,400:1176,500:1420,600:1648,700:1860,900:2256}],[33,157,{400:1639,500:1980,600:2298,700:2595,900:3150}]]}
};
/* Hauteurs que les formules du classeur connaissent : ailleurs, la formule de puissance est écrite dans la case. */
const M={Fonte:{2:[765,915],4:[650,800,950],6:[480,650,800,950,1070]},Savane:Object.fromEntries(["S2","S3","S4"].map(k=>[k,[480,630,780,900]])),Lamellaires:{60:[400,600,800,1000],90:[400,600,800,1000],110:[600,800,1000],120:[300,400]},Panneaux:Object.fromEntries([20,21,22,33].map(k=>[k,[500,600,900]]))};
const puissance=(fam,code,h)=>(T[fam].ep.find(e=>e[0]===code)||[0,0,{}])[2][h];
/* cotes en cm ou en mm : reconnues d'après leur taille */
const mmH=v=>v>0?(v<200?v*10:v):null, mmE=v=>v>0?(v<30?v*10:v):null, mmL=v=>v>0?(v<=300?v*10:v):null;
function hauteur(t,h){ const H=Object.keys(t).map(Number).sort((a,b)=>a-b), p=H.reduce((a,b)=>Math.abs(b-h)<Math.abs(a-h)?b:a); if(Math.abs(p-h)<=15) return {h:p,q:t[p],exact:true};
  if(h<H[0]||h>H[H.length-1]) return {h,q:t[p]*h/p,hors:h<H[0]*.85||h>p*1.15,pres:p}; let i=1; while(H[i]<h) i++; const a=H[i-1], b=H[i]; return {h,q:t[a]+(t[b]-t[a])*(h-a)/(b-a),entre:[a,b]}; }
/* m : fonte, Savane, lamellaires {h,e,n} ; panneaux {h,t,l}. q en W par élément ou par mètre à ΔT 50. */
function trouver(fam,m,num){ const F=T[fam]; if(!F||!m) return null; const h=mmH(num(m.h)); if(!h) return null; let e;
  if(fam==="Panneaux") e=F.ep.find(x=>x[0]===m.t); else { const ep=mmE(num(m.e)); if(!ep) return null; e=F.ep.reduce((a,b)=>Math.abs(b[1]-ep)<Math.abs(a[1]-ep)?b:a); if(Math.abs(e[1]-ep)>Math.max(12,e[1]*.25)) return {err:"épaisseur inconnue pour ce type"}; } if(!e) return null;
  const x=hauteur(e[2],h); x.q=Math.round(x.q*10)/10; x.code=e[0]; x.modele=!!x.exact&&(M[fam][e[0]]||[]).includes(x.h); x.h=Math.round(x.h); return x; }
/* Cases B, C, D, E de la feuille RADIATEURS et, si besoin, formule de puissance F. */
function cases(fam,m,num){ const F=T[fam], x=trouver(fam,m,num), o={}; if(!m||(!x&&!Object.values(m).some(v=>v!=null))) return o; const pan=fam==="Panneaux";
  if(pan){ const l=mmL(num(m.l)); o.B=l; o.C=m.t; o.D=x?x.h:mmH(num(m.h)); } else { o.B=x&&!x.err?x.code:null; o.C=x&&!x.err?x.h:mmH(num(m.h)); o.D=m.n; } o.E=50;
  if(x&&!x.err&&!x.modele) o.F=r=>pan?"IF(B"+r+'="","",B'+r+"*"+(x.q/1000).toFixed(4)+"*(E"+r+"/50)^1.3)":"IF(D"+r+'="","",D'+r+"*"+x.q+"*(E"+r+"/50)^1.3)"; return o; }
const plein=(fam,m)=>m&&(fam==="Panneaux"?m.h!=null&&m.t!=null&&m.l!=null:m.h!=null&&m.e!=null&&m.n!=null);
g.RAD={T,puissance,trouver,cases,plein,mmH,mmE,mmL};
})(typeof self!=="undefined"?self:globalThis);
