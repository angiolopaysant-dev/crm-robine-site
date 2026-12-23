/* Affichage « Excel » : une pièce à la fois, les mêmes lignes et le même ordre que la feuille CALCUL.
   Tout se fait au clavier : Entrée descend à la case utile suivante, les choix se tapent par leur numéro, les calculs s'écrivent dans la case. */
(function(g){
"use strict";
const DO="DONNEES!", N=g.Notes, MAT=g.MAT, RAD=g.RAD, esc=g.Rendu.esc;
g.Tableau=function(X){
const U=X.U, $=id=>document.getElementById(id), slug=g.Depot.slug; let tabs=[], cur=null, muet=false, frais=true, fantome=false, liste=-1;
const mat=(k,v)=>{ const L=MAT[k].flatMap(x=>x[1]), a=MAT.parId.get(v); if(a&&!L.includes(a)) L.push(a); return L.map((m,i)=>[m.id,m.nom,i+1]); };
const OUI=[[true,"Oui",1],[false,"Non",0]], rang=L=>L.map((x,i)=>Array.isArray(x)?[x[0],x[1],i+1]:[x,x,i+1]);
const murs=()=>U.n.murs.map((m,i)=>[i+1,"Mur type "+(i+1),i+1]);

/* ---------- description des lignes ---------- */
function isolants(k,liste,j,si){ const p=k==="iso"&&j!=null?"iso."+j:"iso", c=x=>(j!=null?(x.iso||[])[j]:x.iso)||{}, n=j?" n°"+(j+1):""; return [
  {l:"Isolant"+n,k:p+".m",o:x=>[...mat(liste,c(x).m),["libre","Autre, λ à saisir",0]],si,h:"Vide : aucun isolant"},
  {l:"Épaisseur isolant"+n,k:p+".ep",u:"cm",si:x=>si(x)&&c(x).m},{l:"λ si autre isolant",k:p+".l",u:"W/(m.K)",si:x=>si(x)&&c(x).m==="libre"}]; }
function tMurs(){ const n=U.n, cl=n.type==="clim", ok=x=>x.r==null, ni=Math.max(2,...n.murs.map(m=>((m&&m.iso)||[]).length));
  return {id:"M",titre:"Murs extérieurs",n:n.murs.length,max:5,nom:i=>"Mur type "+(i+1),tete:i=>'<b>Mur type '+(i+1)+'</b><em data-mur="'+i+'"></em>',x:i=>n.murs[i]||{},ch:(i,k)=>"M|"+i+"."+k,neuf:()=>n.murs.push({nom:"",mode:"calc",sup:{},iso:[{}],placo:true,rs:"ext"}),
   L:[{l:"Résistance R si connue",k:"r",u:"m².K/W",saute:1,h:"Remplace toute la composition"},{l:"Mur extérieur",k:"sup.m",o:x=>[...mat("supports",(x.sup||{}).m),["libre","Autre, λ à saisir",0]],si:ok,tete:1},{l:"Épaisseur",k:"sup.ep",u:"cm",si:x=>ok(x)&&(x.sup||{}).m},{l:"λ si autre mur",k:"sup.l",u:"W/(m.K)",si:x=>ok(x)&&(x.sup||{}).m==="libre"},
    ...Array.from({length:ni},(z,j)=>isolants("iso","isolants",j,x=>ok(x)&&(!j||((x.iso||[])[j-1]||{}).m))).flat(),
    {l:"Lame d’air ou doublage",k:"lame",o:()=>MAT.lames.slice(1).map((l,i)=>[l[0],l[1],i+1]),si:ok,h:"Vide : aucune"},{l:"Plaque de plâtre",k:"placo",o:()=>OUI,si:ok},{l:"Donne sur",k:"rs",o:()=>[["ext","Extérieur",1],["lnc","Local non chauffé",2]],si:ok},...(cl?[]:[{l:"Température du local non chauffé",k:"tlnc",u:"°C",si:x=>ok(x)&&x.rs==="lnc",h:"Vide : pas de réduction"}])]}; }
function tToits(){ const n=U.n, cl=n.type==="clim", ok=x=>x.mode!=="u", nb=X.nbToits(n), ni=Math.max(2,...n.toits.map(t=>((t&&t.iso)||[]).length));
  return {id:"T",titre:cl?"Toiture et combles":"Plafond",n:nb,max:cl?4:1,nom:i=>cl?"Toiture type "+(i+1):"Plafond",tete:i=>"<b>"+(cl?"Toiture type "+(i+1):"Plafond")+'</b><em data-toit="'+i+'"></em>',x:i=>n.toits[i]||{},ch:(i,k)=>"T|"+i+"."+k,neuf:()=>{ n.toits[nb]={mode:"calc",iso:[{}]}; },
   L:[{l:"Coefficient U si connu",k:"u",u:"W/(m².K)",saute:1,h:"Remplace toute la composition"},...Array.from({length:ni},(z,j)=>isolants("iso","isolants",j,x=>ok(x)&&(!j||((x.iso||[])[j-1]||{}).m))).flat(),{l:"Plaque de plâtre",k:"placo",o:()=>OUI,si:ok}]}; }
function tSol(){ const n=U.n, cl=n.type==="clim", ok=x=>x.mode!=="r";
  return {id:"S",titre:"Plancher",n:1,max:1,nom:()=>"Plancher",tete:()=>"<b>Plancher</b><em>"+(cl?"pour mémoire":"R "+X.vs(DO+"B42")+" · U "+X.vs(DO+"B43",3))+"</em>",x:()=>n.sol,ch:(i,k)=>"S|"+k,
   L:[...(cl?[]:[{l:"Résistance R si connue",k:"r",u:"m².K/W",saute:1,h:"Remplace toute la composition"}]),{l:"Plancher",k:"type",o:()=>MAT.planchers.map((p,i)=>[p[0],p[1],i+1]),si:ok},...isolants("iso","isolantsSol",null,ok),{l:"Revêtement",k:"rev",o:()=>rang(["Parquet","Carrelage","Moquette"]),si:ok,h:"Vide : aucun"},{l:"Donne sur",k:"rs",o:()=>[["cave","Cave ou vide sanitaire",1],["tp","Terre-plein",2]],si:ok}]}; }
const tFixe=(titre,L)=>({id:"F",titre,n:1,max:1,nom:()=>titre,x:()=>U.n.fixe,ch:(i,k)=>"F|"+k,L});
const FAM=["Panneaux","Fonte","Savane","Lamellaires","Autres"];
function tPieces(){ const n=U.n, cl=n.type==="clim", ty=N.TYPES[n.type], a=(k,i)=>N.caseP(n,k,i).join("!"), R=(l,k,d,u)=>({l,out:i=>X.vs(a(k,i),d||0,u||"W")}); let L;
  if(cl){ const v=()=>[21,22,23,24,25].map((r,i)=>[i+1,X.acc(X.lireV(DO+"A"+r)).replace(/^Type (\d) - /,""),i+1]), ori=()=>rang(N.ORI);
   L=[{l:"Local",k:"C6",t:"s",tete:1},{l:"Orientation principale",k:"C7",o:ori},
    {s:"Murs extérieurs"},{l:"Type de mur extérieur n°1",k:"C11",o:murs},{l:"Surface brute du mur n°1",k:"C12",u:"m²",h:"Fenêtres comprises"},{l:"Surface de fenêtres sur mur n°1",k:"C13",u:"m²"},{l:"Type de mur extérieur n°2",k:"C16",o:murs,h:"Vide : pas de deuxième mur"},{l:"Surface brute du mur n°2",k:"C17",u:"m²",si:x=>x.C16,h:"Fenêtres comprises"},{l:"Surface de fenêtres sur mur n°2",k:"C18",u:"m²",si:x=>x.C16},
    {s:"Fenêtres"},{l:"Type de vitrage sur mur n°1",k:"C22",o:v,si:x=>x.C13},{l:"Orientation du mur n°1",k:"C23",o:ori,saute:1,h:"Vide : comme la pièce"},{l:"Type de vitrage sur mur n°2",k:"C24",o:v,si:x=>x.C18},{l:"Orientation du mur n°2",k:"C25",o:ori,si:x=>x.C18},
    {s:"Plancher, plafond"},{l:"Surface de plancher",k:"C28",u:"m²",auto:1,saute:1},{l:"Type de toiture",k:"C31",o:()=>[[0,"Pièce chauffée au-dessus",0],...[1,2,3,4].map(i=>[i,"Toiture type "+i,i])]},{l:"Surface de plafond ou toiture",k:"C32",u:"m²",auto:1,saute:1},{l:"Couleur de la toiture",k:"C33",o:()=>rang([[1,"Claire"],[2,"Moyenne"],[3,"Foncée"]]),si:x=>x.C31},
    {s:"Surface et volume"},{l:"Surface du local",k:"C36",u:"m²"},{l:"Hauteur sous plafond",k:"C37",u:"m"},
    {s:"Apports et air"},{l:"Nombre d’occupants",k:"C41"},{l:"Éclairage",k:"C42",u:"W/m²",auto:1,saute:1},{l:"Équipements électriques",k:"C43",u:"W/m²",auto:1,saute:1},{l:"Débit de renouvellement d’air",k:"C46",u:"m³/h",auto:1,h:"Séjour 30 à 45, chambre 15 à 25, cuisine 45 à 75. Vide : automatique"},{l:"Occupants pour l’air neuf",k:"C47",auto:1,saute:1},{l:"Majoration de sécurité",k:"C56",u:"%",saute:1},{l:"Type d’émetteur",k:"C61",o:()=>rang(N.EM)},
    {s:"Résultat"},R("Murs","C50"),R("Fenêtres","C51"),R("Plancher","C52"),R("Plafond ou toiture","C53"),R("Occupants et appareils","C54"),R("Air","C55"),{...R("Puissance du local","C57"),gros:1},R("Par m²","C59",0,"W/m²")]; }
  else { const v=()=>rang([[1,"Simple vitrage"],[2,"Double vitrage"],[3,"Double vitrage avec protection solaire"]]), ang=()=>[[0,"Aucun",0],[1,"angle",1],[2,"angles",2],[3,"angles",3],[4,"angles ou plus",4]];
   const f=x=>X.radType(x), F=x=>RAD.T[f(x)], m=(x,j)=>(F(x)&&(x.m||{})[F(x).r+j])||{}, cle=(j,h)=>x=>F(x)?"m."+(F(x).r+j)+"."+h(x):null, pan=x=>f(x)==="Panneaux", av=j=>x=>!!f(x)&&(!j||(f(x)==="Autres"?x["R!F"+(31+j)]!=null:m(x,j-1).h!=null)), nr=4;
   L=[{l:"Local",k:"C4",t:"s",tete:1},{l:"Température du local",k:"C5",u:"°C"},
    {s:"Murs extérieurs"},{l:"Type de mur extérieur n°1",k:"C8",o:murs},{l:"Surface de mur n°1",k:"C9",u:"m²",h:"Fenêtres comprises"},{l:"Nombre d’angles n°1",k:"C11",o:ang,h:"Ponts thermiques"},{l:"Type de mur extérieur n°2",k:"C13",o:murs,h:"Vide : pas de deuxième mur"},{l:"Surface de mur n°2",k:"C14",u:"m²",si:x=>x.C13,h:"Fenêtres comprises"},{l:"Nombre d’angles n°2",k:"C16",o:ang,si:x=>x.C13,h:"Ponts thermiques"},
    {s:"Fenêtres"},{l:"Type de vitrage sur mur n°1",k:"C19",o:v,h:"Vide : pas de fenêtre"},{l:"Surface de fenêtres sur mur n°1",k:"C20",u:"m²",si:x=>x.C19},{l:"Type de vitrage sur mur n°2",k:"C21",o:v,si:x=>x.C13,h:"Vide : pas de fenêtre"},{l:"Surface de fenêtres sur mur n°2",k:"C22",u:"m²",si:x=>x.C13&&x.C21},
    {s:"Plancher, plafond, volume"},{l:"Surface de plancher",k:"C25",u:"m²",h:"0 si la pièce du dessous est chauffée"},{l:"Surface de plafond",k:"C28",u:"m²",h:"0 si la pièce du dessus est chauffée"},{l:"Surface de la pièce",k:"C31",u:"m²"},{l:"Hauteur sous plafond",k:"C34",u:"m"},{l:"Volume",k:"C37",u:"m³",auto:1,saute:1},
    {s:"Radiateurs"},{l:"Type de radiateurs",k:"R!D5",o:()=>rang(FAM),h:"Vide : comme tout le logement"},
    ...Array.from({length:nr},(z,j)=>[{l:"Radiateur "+(j+1)+" : hauteur",k:x=>f(x)==="Autres"?"R!F"+(32+j):cle(j,()=>"h")(x),u:x=>f(x)==="Autres"?"W":"cm",si:av(j),h:x=>f(x)==="Autres"?"Puissance du radiateur à ΔT 50":f(x)==="Fonte"?"Pieds compris":f(x)==="Savane"?"Sans les pieds":j?"Vide : pas d’autre radiateur":"Vide : pas de radiateur"},
      {l:"Radiateur "+(j+1)+" : épaisseur ou type",k:cle(j,x=>pan(x)?"t":"e"),u:x=>pan(x)?"":"cm",o:x=>pan(x)?F(x).ep.map(e=>[e[0],"épaisseur "+X.nb(Math.round(e[1]/5)/2,1)+" cm",e[0]]):null,si:x=>F(x)&&m(x,j).h!=null},
      {l:"Radiateur "+(j+1)+" : éléments ou longueur",k:cle(j,x=>pan(x)?"l":"n"),u:x=>pan(x)?"cm":"élém.",si:x=>F(x)&&m(x,j).h!=null},
      {l:"Radiateur "+(j+1)+" : puissance",si:x=>F(x)&&m(x,j).h!=null,out:(i,x)=>F(x)&&j<4?X.vs(a("R!F"+(F(x).r+j),i),0,"W"):""}]).flat(),
    {s:"Résultat"},R("Fenêtres","C44"),R("Murs","C45"),R("Ponts thermiques","C46"),R("Plancher","C47"),R("Plafond","C48"),R("Air","C49"),{...R("Déperditions totales","C51"),gros:1},R("Par m²","C53",0,"W/m²"),{l:"Radiateurs à ΔT 50",out:i=>X.vs("TOTAL!H"+(15+i),0,"W")},{l:"Radiateurs à ΔT 35",out:i=>X.vs("TOTAL!I"+(15+i),0,"W")}]; }
  return {id:"P",titre:"Pièces",haut:1,n:n.pieces.length,max:ty.max,nom:i=>(n.pieces[i]||{})[ty.nomPiece]||"Pièce "+(i+1),tete:i=>'<span data-piece="'+i+'"><b></b><em></em></span><span class="outils"><button type="button" data-a="copier" data-ip="'+i+'" title="Dupliquer la pièce" aria-label="Dupliquer la pièce">'+X.IC.cop+'</button><button type="button" data-a="oterPiece" data-ip="'+i+'" title="Supprimer la pièce" aria-label="Supprimer la pièce">'+X.IC.cor+"</button></span>",x:i=>n.pieces[i]||{},ch:(i,k)=>"P|"+k,
    neuf:()=>n.pieces.push(N.nouvellePiece(n.type,n.pieces[n.pieces.length-1])),L}; }

/* ---------- lecture et écriture d'une case ---------- */
const avec=(T,i,fn)=>{ if(T.id!=="P") return fn(); const v=U.ip; U.ip=i; try{ return fn(); }finally{ U.ip=v; } };
const de=(v,x)=>typeof v==="function"?v(x):v, cle=(r,x)=>de(r.k,x), opts=(r,x)=>r.o?r.o(x):null;
/* lecture sans rien créer dans la note */
const lire=(T,i,r)=>{ const x=T.x(i), k=cle(r,x); if(i>=T.n||!k) return undefined; if(T.id==="F"||(T.id==="P"&&!k.startsWith("m."))) return x[k]; return k.split(".").reduce((o,q)=>o==null?undefined:o[q],x); };
const code=(L,v)=>{ const o=L.find(y=>y[0]===v); return o?String(o[2]):v==null?"":String(v); };
function brut(T,i,r){ const v=lire(T,i,r), L=opts(r,T.x(i)); return L?code(L,v):N.montrer(v).replace(/^= /,""); }
function vu(T,i,r){ const v=lire(T,i,r), L=opts(r,T.x(i)); if(v==null) return ""; if(L){ const o=L.find(y=>y[0]===v); return o?o[2]+"  "+o[1]:String(v); } if(typeof v==="object"){ const q=N.reel(v); return q==null?N.montrer(v):X.nb(q,3); } return N.montrer(v); }
/* texte tapé -> {v} ou {err} */
function comprendre(T,i,r,s){ s=s.trim(); if(s==="") return {v:undefined}; const L=opts(r,T.x(i)); if(L){ const o=L.find(y=>String(y[2])===s.replace(",",".")); if(o) return {v:o[0]}; const q=slug(s), c=/[a-z]/.test(q)?L.filter(y=>slug(y[1]).startsWith(q)):[], e=c.find(y=>slug(y[1])===q); if(e||c.length===1) return {v:(e||c[0])[0]}; return {err:"Choix possibles : "+L.map(y=>y[2]).join(", ")+"."}; }
  if(r.t==="s") return {v:s}; const z=N.saisir(s); return z.err?{err:"Nombre ou calcul attendu, par exemple 7,4*2,5+3."}:{v:z.v}; }
function ecrire(T,i,r,v){ let neuf=false; if(i>=T.n){ if(v===undefined) return false; T.neuf(); neuf=true; } const x=T.x(i), k=cle(r,x), q=/^iso\.(\d)\./.exec(k); if(q&&(T.id==="M"||T.id==="T")){ if(T.id==="T"&&!U.n.toits[i]) U.n.toits[i]={}; const y=T.x(i); if(!Array.isArray(y.iso)) y.iso=[]; while(y.iso.length<=+q[1]) y.iso.push({}); }
  avec(T,i,()=>X.pose(T.ch(i,k),v)); const y=T.x(i); if(T.id==="M") y.mode=y.r!=null?"r":"calc"; if(T.id==="T") y.mode=y.u!=null?"u":"calc"; if(T.id==="S"&&k==="r"){ if(v==null) delete y.mode; else y.mode="r"; }
  if(T.id==="M"&&y.mode==="calc"){ if(!y.sup) y.sup={}; if(!Array.isArray(y.iso)) y.iso=[{}]; if(!y.rs) y.rs="ext"; }
  return neuf; }

/* ---------- affichage ---------- */
const listes=()=>U.onglet==="parois"?[tMurs(),tToits(),tSol(),...(U.n.type==="pac"?[tFixe("Radiateurs du logement",[{l:"Type de radiateurs",k:DO+"B53",o:()=>rang(FAM),h:"Sert pour toutes les pièces, sauf si une pièce précise le sien"}]),tFixe("Air",[{l:"Déperditions par m³",k:DO+"B50",u:"W/m³",auto:1,saute:1}])]:[])]:[tPieces()];
const cols=T=>T.n+(T.n<T.max?1:0), vue=()=>fantome&&U.n.pieces.length<N.TYPES[U.n.type].max?U.n.pieces.length:U.ip;
/* Une ligne sans objet (deuxième mur absent, radiateur suivant…) n'est pas affichée. */
const visible=(T,r,c)=>c>=T.n?premiere(T,T.L.indexOf(r)):!r.si||!!r.si(T.x(c));
const montrees=T=>T.id==="P"?[vue()]:Array.from({length:cols(T)},(z,i)=>i);
const forme=()=>vue()+"/"+tabs.map(T=>T.id+T.n+montrees(T).map(c=>T.L.map(r=>visible(T,r,c)?1:0).join("")).join("/")).join();
function lignes(T,t,c,L){ return '<table class="tx"><tbody>'+L.map(r=>{ const l=T.L.indexOf(r); if(r.s) return c<T.n?'<tr class="titreX"><th scope="colgroup" colspan="2">'+r.s+"</th></tr>":""; if(!visible(T,r,c)) return ""; if(r.out) return '<tr class="sortie"><th scope="row">'+r.l+'</th><td><span class="so">'+r.out(c,T.x(c))+"</span></td></tr>";
  const x=T.x(c), ch=!!opts(r,x); return '<tr class="'+(r.saute?"option":"")+'"><th scope="row">'+r.l+'</th><td><input class="cx" data-t="'+t+'" data-c="'+c+'" data-l="'+l+'" autocomplete="off" autocapitalize="off" spellcheck="false" '+(r.t==="s"||!matchMedia("(pointer:coarse)").matches?"":'inputmode="decimal" ')+(ch?'role="combobox" aria-expanded="false" aria-haspopup="listbox" ':"")+'aria-label="'+esc(r.l)+", "+esc(c<T.n?T.nom(c):"suivante")+'"><i></i>'+(ch?'<button type="button" class="fleche" tabindex="-1" aria-label="Ouvrir la liste">'+X.IC.bas+"</button>":"")+"</td></tr>"; }).join("")+"</tbody></table>"; }
function html(){ tabs=listes(); const fx='<div class="verre fx" id="fx" aria-live="off"></div>';
  if(tabs[0].id!=="P") return fx+'<div class="feuilles2">'+tabs.map((T,t)=>montrees(T).map(c=>'<section class="verre bloc feuille'+(c>=T.n?" fantome":"")+'"><div class="tete teteX">'+(c>=T.n?"<b>"+(T.id==="M"?"Mur type ":"Toiture type ")+(c+1)+"</b><em>facultatif</em>":T.tete?T.tete(c):"<b>"+T.titre+"</b>")+"</div>"+lignes(T,t,c,T.L)+"</section>").join("")).join("")+"</div>";
  const T=tabs[0], c=vue(), k=T.L.findIndex(r=>r.s==="Résultat"), n=U.n;
  return fx+'<div class="colonnes troisX"><aside class="pieces">'+n.pieces.map((x,i)=>'<button type="button" class="verre piece" data-a="piece" data-piece="'+i+'" aria-current="'+(i===c)+'"><b></b><em></em></button>').join("")+(T.n<T.max?'<button type="button" class="ajout'+(c>=T.n?" ici":"")+'" data-suivante="1">'+X.IC.plus+"Pièce suivante</button>":"<small>"+T.max+" pièces au maximum, comme dans l’Excel.</small>")+"</aside>"+
   '<section class="verre bloc feuille"><div class="tete teteX">'+(c<T.n?T.tete(c):"<b>Pièce suivante</b><em>Tape son nom pour la créer</em>")+"</div>"+lignes(T,0,c,T.L.slice(0,k))+"</section>"+
   (c<T.n?'<section class="verre bloc resultat"><h2>Résultat</h2><dl class="detail">'+T.L.slice(k+1).map(r=>"<div"+(r.gros?' class="gros"':"")+"><dt>"+r.l+"</dt><dd>"+r.out(c,T.x(c))+"</dd></div>").join("")+'</dl><p class="bandeau" id="manques" hidden></p></section>':"<div></div>")+"</div>"; }
const pos=e=>({t:+e.dataset.t,c:+e.dataset.c,l:+e.dataset.l}), trouve=p=>document.querySelector('.cx[data-t="'+p.t+'"][data-c="'+p.c+'"][data-l="'+p.l+'"]');
function maj(){ document.querySelectorAll(".cx").forEach(e=>{ const p=pos(e), T=tabs[p.t], r=T.L[p.l], x=T.x(p.c), L=opts(r,x); if(p.c<T.n) e.setAttribute("aria-label",r.l+", "+T.nom(p.c)); if(e!==document.activeElement) e.value=vu(T,p.c,r); e.nextElementSibling.textContent=!L&&(e.value||e===document.activeElement)?de(r.u,x)||"":""; if(r.auto&&p.c<T.n){ const k=cle(r,x), v=X.lireV(T.id==="P"?N.caseP(U.n,k,p.c).join("!"):k); e.placeholder=typeof v==="number"?X.nb(v):""; } }); }
const premiere=(T,l)=>l===T.L.findIndex(r=>r.tete||(!T.L.some(y=>y.tete)&&!r.s&&!r.out&&!r.saute));
function redessiner(p){ const av=vue(); fermer(); if(p&&tabs[p.t]&&tabs[p.t].id==="P"){ if(p.c>=U.n.pieces.length) fantome=true; else { fantome=false; U.ip=p.c; } } const ch=av!==vue(), y=scrollY; muet=true; $("corps").innerHTML=html(); scrollTo(0,y); muet=false; cur=null; barre(); X.rafraichir(); maj(); if(ch){ const f=document.querySelector(".feuille"); if(f) scrollTo(0,Math.max(0,f.getBoundingClientRect().top+scrollY-200)); } if(p) aller(p); }

/* ---------- liste déroulante d'une case à choix : clic, flèche ou Alt+Bas, comme dans Excel ---------- */
function fermer(){ const d=$("lx"); if(d) d.remove(); liste=-1; const e=cur&&trouve(cur); if(e&&e.hasAttribute("aria-expanded")) e.setAttribute("aria-expanded","false"); }
function ouvrir(e){ const p=pos(e), T=tabs[p.t], r=T.L[p.l], L=opts(r,T.x(p.c)); if(!L) return; fermer(); const d=document.createElement("div"); d.id="lx"; d.setAttribute("role","listbox"); d.innerHTML=[["","",""],...L].map((o,i)=>'<button type="button" role="option" tabindex="-1" data-code="'+esc(o[2])+'">'+(i?"<b>"+esc(o[2])+"</b>"+esc(o[1]):"<b></b>Vider la case")+"</button>").join(""); e.closest("td").append(d); e.setAttribute("aria-expanded","true");
  const b=e.getBoundingClientRect(); const bas=innerHeight-94-b.bottom, sus=b.top-200; if(d.offsetHeight>bas&&bas<220&&sus>bas){ d.classList.add("haut"); d.style.maxHeight=Math.min(330,sus)+"px"; } else d.style.maxHeight=Math.min(330,Math.max(150,bas))+"px"; const i=L.findIndex(o=>String(o[2])===e.value.trim()); choisir(i<0?1:i+1); }
function choisir(i){ const B=[...document.querySelectorAll("#lx button")]; if(!B.length) return; liste=(i+B.length)%B.length; B.forEach((b,j)=>b.setAttribute("aria-selected",j===liste)); B[liste].scrollIntoView({block:"nearest"}); }
const prendreListe=(e,b)=>{ e.value=b.dataset.code; fermer(); entree(e,1); };

/* ---------- barre du haut : case en cours, choix numérotés, résultat du calcul ---------- */
function barre(){ const b=$("fx"); if(!b) return; const e=cur&&trouve(cur); if(!e){ b.innerHTML='<p><b>Entrée</b> passe à la case suivante. Les choix se tapent par leur numéro et les calculs directement dans la case, par exemple 7,4*2,5+3.</p>'; return; }
  const T=tabs[cur.t], r=T.L[cur.l], x=T.x(cur.c), L=opts(r,x), h=de(r.h,x);
  b.innerHTML='<div class="fxl"><span class="fxn"><b>'+esc(r.l)+"</b> "+esc(cur.c<T.n?T.nom(cur.c):T.id==="P"?"pièce suivante":"")+'</span><output id="fxr"></output>'+(L?"":'<span class="ops">'+["+","−","×","(",")"].map(o=>'<button type="button" tabindex="-1" data-op="'+o+'">'+o+"</button>").join("")+"</span>")+'<button type="button" tabindex="-1" class="entree" data-op="ok">Entrée ↵</button></div><div class="fxc">'+(L?L.map(o=>'<button type="button" tabindex="-1" data-code="'+esc(o[2])+'"><b>'+esc(o[2])+"</b> "+esc(o[1])+"</button>").join(""):"")+(h?"<small>"+esc(h)+"</small>":"")+"</div>"; resultat(e); }
function resultat(e){ const o=$("fxr"); if(!o) return; const p=pos(e), T=tabs[p.t], r=T.L[p.l], L=opts(r,T.x(p.c)); let t="", bad=false; if(L){ document.querySelectorAll(".fxc [data-code]").forEach(b=>b.setAttribute("aria-pressed",b.dataset.code===e.value.trim())); } else if(r.t!=="s"&&e.value.trim()){ const z=N.saisir(e.value); bad=!!z.err; if(!bad&&z.v&&typeof z.v==="object") t="= "+X.nb(z.r,3)+" "+(de(r.u,T.x(p.c))||""); } o.textContent=t; if(!bad) e.classList.remove("faux"); }

/* ---------- déplacements ---------- */
function aller(p){ if(!p) return false; const T=tabs[p.t]; if(p.c>=T.n) p={...p,l:T.L.findIndex((r,l)=>premiere(T,l))}; if(T.id==="P"&&p.c!==vue()){ redessiner(p); return true; } const e=trouve(p)||trouve({...p,l:T.L.findIndex((r,l)=>premiere(T,l))}); if(!e) return false; e.focus({preventScroll:true}); e.scrollIntoView({block:"nearest",inline:"nearest"}); return true; }
function utile(T,c,l){ const r=T.L[l]; if(r.s||r.out||r.saute) return false; if(c>=T.n) return premiere(T,l); const x=T.x(c); return !!cle(r,x)&&(!r.si||!!r.si(x)); }
function suivante(p,s){ let {t,c,l}=p; for(;;){ l+=s; const T=tabs[t]; if(l<0||l>=T.L.length){ c+=s; if(c<0||c>=cols(T)){ t+=s; if(!tabs[t]) return null; c=s>0?0:cols(tabs[t])-1; } l=s>0?-1:tabs[t].L.length; continue; } if(utile(tabs[t],c,l)) return {t,c,l}; } }
function voisine(p,dl,dc){ const T=tabs[p.t]; let {t,c,l}=p; if(dc){ c+=dc; return c<0||c>=cols(T)?null:{t,c,l}; } for(;;){ l+=dl; if(l<0||l>=tabs[t].L.length){ t+=dl; if(!tabs[t]) return null; c=Math.min(c,cols(tabs[t])-1); l=dl>0?-1:tabs[t].L.length; continue; } const r=tabs[t].L[l]; if(!r.s&&!r.out&&visible(tabs[t],r,c)) return {t,c,l}; } }
/* Enregistre la case. Renvoie false si la saisie n'est pas comprise. */
function valider(e,doux){ e=e||(cur&&trouve(cur)); if(!e||e._brut===undefined||e.value===e._brut) return true; const p=pos(e), T=tabs[p.t], r=T.L[p.l], z=comprendre(T,p.c,r,e.value);
  if(!cle(r,T.x(p.c))){ e.value=""; e._brut=""; X.avis("Choisis d’abord le type de radiateurs.",true); return !!doux; }
  if(z.err){ if(doux){ e.value=e._brut; e.classList.remove("faux"); X.avis("Saisie non prise en compte. "+z.err,true); return true; } e.classList.add("faux"); e.select(); X.avis(z.err,true); return false; }
  const av=forme(); ecrire(T,p.c,r,z.v); X.calcul(); tabs=listes(); e._brut=e.value; if(forme()!==av) e._forme=true; return true; }
function partir(e,p){ if(!valider(e)) return; const neuf=e._forme; e._forme=false; const q=typeof p==="function"?p():p; if(neuf){ const a=document.activeElement; muet=true; redessiner(q||pos(e)); } if(!q) return; if(!neuf) aller(q); }
function entree(e,s){ const p=pos(e), T0=tabs[p.t], vide=p.c>=T0.n&&!e.value.trim(); if(!valider(e)) return; const neuf=e._forme; e._forme=false; let q;
  if(vide&&s>0){ q=null; for(let t=p.t+1;t<tabs.length&&!q;t++) q=suivante({t,c:0,l:-1},1); } else q=suivante(p,s);
  if(neuf) redessiner(q); else if(q) aller(q); if(!q&&s>0){ const b=document.querySelector('[data-a="suite"]'); if(b&&!b.hidden) b.focus(); } }

/* ---------- événements ---------- */
const actif=e=>e.target.classList&&e.target.classList.contains("cx");
document.addEventListener("focusin",e=>{ if(!actif(e)){ if(cur&&!e.target.closest("#fx")){ cur=null; barre(); } return; } const i=e.target, p=pos(i), T=tabs[p.t]; cur=p; frais=true; i.value=i._brut=brut(T,p.c,T.L[p.l]); i.select(); barre(); const m=opts(T.L[p.l],T.x(p.c)); i.nextElementSibling.textContent=m?"":de(T.L[p.l].u,T.x(p.c))||""; document.querySelectorAll(".tx .ici").forEach(x=>x.classList.remove("ici")); i.closest("tr").classList.add("ici"); X.manque(); });
document.addEventListener("focusout",e=>{ if(muet||!actif(e)) return; const i=e.target; valider(i,true); const f=i._forme; i._forme=false; fermer(); setTimeout(()=>{ if(muet||!i.isConnected) return; const a=document.activeElement; if(f) redessiner(a&&a.classList.contains("cx")?pos(a):null); else if(a!==i) maj(); if(!a||!a.classList.contains("cx")){ cur=null; barre(); } },0); });
document.addEventListener("input",e=>{ if(!actif(e)) return; frais=false; fermer(); e.target.nextElementSibling.textContent=""; resultat(e.target); });
document.addEventListener("mousedown",e=>{ if(actif(e)&&document.activeElement===e.target) frais=false; if(e.target.closest("#fx button,#lx button,.fleche")) e.preventDefault(); });
document.addEventListener("click",e=>{ const o=e.target.closest("#lx button"), f=e.target.closest(".fleche"), s=e.target.closest("[data-suivante]"); if(s){ const T=tabs[0]; return aller({t:0,c:T.n,l:0}); } if(o){ return prendreListe(o.closest("td").querySelector(".cx"),o); } if(f){ const i=f.closest("td").querySelector(".cx"); if(liste>=0&&document.activeElement===i) return fermer(); i.focus(); return ouvrir(i); } if(actif(e)&&e.target.getAttribute("role")==="combobox"){ if(liste>=0) fermer(); else ouvrir(e.target); } });
document.addEventListener("click",e=>{ const b=e.target.closest("#fx button"), i=cur&&trouve(cur); if(!b||!i) return; if(b.dataset.code!==undefined){ i.value=b.dataset.code; return entree(i,1); } if(b.dataset.op==="ok") return entree(i,1); const s=frais?i.value.length:i.selectionStart, f=frais?i.value.length:i.selectionEnd; i.setRangeText(b.dataset.op.replace("×","*").replace("−","-"),s,f,"end"); frais=false; i.focus(); resultat(i); });
document.addEventListener("keydown",e=>{ if(!actif(e)||e.ctrlKey||e.metaKey||e.isComposing) return; const i=e.target, k=e.key;
  if(e.altKey){ if(k==="ArrowDown"||k==="ArrowUp"){ e.preventDefault(); if(liste>=0) fermer(); else ouvrir(i); } return; }
  if(liste>=0){ if(k==="ArrowDown"||k==="ArrowUp"){ e.preventDefault(); return choisir(liste+(k==="ArrowDown"?1:-1)); } if(k==="Enter"){ e.preventDefault(); return prendreListe(i,document.querySelectorAll("#lx button")[liste]); } if(k==="Escape"){ e.preventDefault(); e.stopPropagation(); return fermer(); } }
  const va=q=>{ e.preventDefault(); if(q) partir(i,q); };
  if(k==="Enter"){ e.preventDefault(); return entree(i,e.shiftKey?-1:1); }
  if(k==="Escape"){ e.preventDefault(); e.stopPropagation(); i.value=i._brut; i.classList.remove("faux"); frais=true; i.select(); return resultat(i); }
  if(k==="F2"){ e.preventDefault(); frais=false; return i.setSelectionRange(i.value.length,i.value.length); }
  if(k==="ArrowDown"||k==="ArrowUp") return va(()=>voisine(pos(i),k==="ArrowDown"?1:-1,0)); if(k==="Tab"){ const q=voisine(pos(i),0,e.shiftKey?-1:1); if(q) va(q); return; }
  if((k==="ArrowRight"||k==="ArrowLeft")&&!e.shiftKey&&(frais||i.value==="")) { const q=voisine(pos(i),0,k==="ArrowRight"?1:-1); return va(q); } });
return {html,maj:()=>{ barre(); maj(); },valider:()=>valider(null,true),raz:()=>{ fantome=false; },debut:()=>{ const q=suivante({t:0,c:tabs[0].id==="P"?vue():0,l:-1},1); if(q) aller(q); }};
};
})(typeof self!=="undefined"?self:globalThis);
