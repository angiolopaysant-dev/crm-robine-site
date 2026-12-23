/* Conductivités thermiques λ en W/(m.K). Chaque valeur porte sa source ; aucune valeur sans source.
   xl     : valeur de la note Excel de l'équipe (toujours proposée en premier)
   thbat  : règles Th-Bat, valeurs par défaut (ministère, édition du 29/04/2026)
   bio    : arrêté du 4 août 2021, annexe XII (valeurs par défaut des matériaux biosourcés)
   acermi : λ déclaré du certificat ACERMI (numéro indiqué) — certificats relus en décembre 2026 */
(function(g){
"use strict";
const S={xl:"Note Excel ROBINE",thbat:"Règles Th-Bat 2026",bio:"Arrêté du 4 août 2021, annexe XII",acermi:"Certificat ACERMI"};
const A=(id,nom,l,cert,lt)=>({id,nom,l,s:"acermi",cert,lt});
const T=(id,nom,l,ref)=>({id,nom,l,s:"thbat",ref});
const B=(id,nom,l)=>({id,nom,l,s:"bio"});
/* xl : [libellé exact du classeur clim, libellé exact du classeur PAC] */
const X=(id,nom,l,clim,pac)=>({id,nom,l,s:"xl",xl:[clim,pac||clim]});
g.MAT={S,
 supports:[
  ["Valeurs de notre note Excel",[X("beton","Béton banché",1.66,"Beton banche","Béton banché"),X("parpaing","Parpaing",0.88,"Parpaing"),X("bcell","Béton cellulaire",0.2,"Beton cellulaire","Béton cellulaire"),X("pierre","Pierre",1.8,"Pierre"),X("bcreuse","Brique creuse",0.43,"Brique creuse"),X("bpleine","Brique pleine",1.1,"Brique pleine")]],
  ["Béton cellulaire (posé après 2005)",[T("bc350","Béton cellulaire 350 kg/m³",0.11),T("bc400","Béton cellulaire 400 kg/m³",0.125),T("bc500","Béton cellulaire 500 kg/m³",0.16)]],
  ["Pierre et terre",[T("ctendre","Pierre calcaire tendre",1.1),T("cferme","Pierre calcaire ferme",1.4),T("cdure","Pierre calcaire dure",1.7),T("cfroide","Pierre calcaire froide",2.3),T("pise","Pisé, bauge, torchis de terre",1.1)]],
  ["Bois",[T("epicea","Bois massif épicéa / sapin",0.11),T("douglas","Bois massif douglas / pin",0.13),T("chene","Bois massif chêne",0.18),T("osb","Panneau OSB",0.13)]],
 ],
 isolants:[
  ["Valeurs de notre note Excel",[X("lr","Laine de roche",0.046,"Laine de roche"),X("lv","Laine de verre",0.039,"Laine de verre"),X("pu","Mousse de polyuréthane",0.029,"Mousse de polyurethane","Mousse de polyuréthane"),X("ps","Polystyrène",0.034,"Polystyrene","Polystyrène")]],
  ["Laine de verre récente",[A("gr32","GR 32 (Isover)",0.032,"24/018/1696"),A("isoc32","Isoconfort 32 (Isover)",0.032,"05/018/384"),A("isoc35","Isoconfort 35 (Isover)",0.035,"03/018/340"),A("isof32","Isofaçade 32 (Isover)",0.032,"08/018/544")]],
  ["Laine de roche récente",[A("rockcomble","Rockcomble Evolution (Rockwool)",0.033,"18/015/1339"),A("rockmur","Rockmur nu (Rockwool)",0.035,"02/015/021"),A("rockfac","Rockfaçade (Rockwool)",0.035,"02/015/027")]],
  ["Polystyrène",[A("th31","PSE graphité Th31, type doublage (Siniat)",0.031,"26/009/1867"),A("th35","PSE Th35, type doublage (Siniat)",0.035,"12/009/791"),A("th38","PSE Th38, type doublage (Siniat)",0.038,"03/009/085"),A("xps","Polystyrène extrudé (Jackodur)",0.034,"03/074/261",[[6,0.034],[99,0.035]])]],
  ["Polyuréthane / polyiso / phénolique",[A("tms","TMS (Soprema)",0.022,"08/006/481",[[2.4,0.028],[2.9,0.025],[3.9,0.023],[99,0.022]]),A("eurothane","Eurothane Mur (Recticel)",0.022,"14/003/945"),A("enertherm","Enertherm ALU (IKO)",0.022,"06/103/434"),A("efigreen","Efigreen ALU + (Soprema)",0.022,"15/006/1093",[[3.9,0.023],[99,0.022]]),A("k12","Kooltherm K12 (Kingspan)",0.022,"10/089/611",[[4.4,0.023],[99,0.022]])]],
  ["Biosourcés",[A("isonat55","Fibre de bois Isonat Flex 55",0.036,"15/018/984"),A("steico38","Fibre de bois Steicoflex 038",0.038,"11/134/733"),A("pavaflex","Fibre de bois Pavaflex Confort",0.038,"17/006/1259"),A("biofib","Biofib’Trio (chanvre, lin, coton)",0.038,"14/130/962"),A("metisse","Métisse (coton recyclé)",0.039,"14/179/918"),B("liege","Liège expansé (100 à 150 kg/m³)",0.049),B("paille","Paille compressée, fibres perpendiculaires au flux",0.052),B("mouton","Laine de mouton",0.046)]],
  ["Soufflé en combles",[A("univercell","Ouate de cellulose Univercell",0.039,"18/D/141/1269"),A("comblissimo","Laine de verre Comblissimo (Isover)",0.046,"07/D/018/474"),A("jetrock","Laine de roche Jetrock 2 (Rockwool)",0.044,"17/D/015/1195"),T("cellsouf","Ouate de cellulose, marque inconnue",0.046),T("minsouf","Laine minérale soufflée, marque inconnue",0.056)]],
  ["Marque inconnue (valeurs prudentes)",[T("lvdef","Laine de verre 15 à 20 kg/m³",0.044),T("psedef","Polystyrène expansé 15 à 19 kg/m³",0.044),T("xpsdef","Polystyrène extrudé",0.050),T("pudef","Polyuréthane en panneaux",0.035)]],
 ],
 lames:[["","Aucune",0,""],["xl","Lame d’air (note Excel)",0.13,"xl"],["bp","Brique plâtrière (note Excel)",0.2,"xl"],["a10","Lame d’air fermée de 10 mm",0.15,"thbat"],["a15","Lame d’air fermée de 15 mm",0.17,"thbat"],["a25","Lame d’air fermée de 25 mm ou plus",0.18,"thbat"]],
 planchers:[["dalle","Dalle béton armé",0.45,"Dalle beton arme","Dalle béton armé"],["hbeton","Hourdis béton",0.2,"Hourdis beton","Hourdis béton"],["hps","Hourdis polystyrène",3,"Hourdis polystyrene","Hourdis polystyrène Up23"],["htc","Hourdis terre cuite",0.25,"Hourdis terre cuite","Hourdis en terre cuite"]],
 sols:[["","Aucun",0],["Parquet","Parquet",0.1],["Carrelage","Carrelage",0.05],["Moquette","Moquette",0.2]],
};
const parId=new Map(); for(const k of ["supports","isolants"]) for(const [,L] of g.MAT[k]) for(const m of L) parId.set(m.id,m);
/* Le TMS de la note Excel (λ 0,025) reste disponible pour les planchers. */
parId.set("tmsxl",{id:"tmsxl",nom:"TMS (note Excel)",l:0.025,s:"xl",xl:["TMS","TMS"]});
g.MAT.isolantsSol=[["Valeurs de notre note Excel",[parId.get("tmsxl")]],...g.MAT.isolants.slice(1)];
g.MAT.parId=parId;
g.MAT.lambda=(id,ep)=>{ const m=parId.get(id); if(!m) return null; if(m.lt&&ep>0) for(const [max,l] of m.lt) if(ep<=max) return l; return m.l; };
g.MAT.source=id=>{ const m=parId.get(id); return m?S[m.s]+(m.cert?" n° "+m.cert:""):""; };
g.MAT.lien=id=>{ const m=parId.get(id); return m&&m.cert?"https://www.acermi.com/fr/isolants-certifies/":""; };
})(typeof self!=="undefined"?self:globalThis);
