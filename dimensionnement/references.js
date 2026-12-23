/* Page « Références et coefficients » : les valeurs sont lues dans les modèles Excel, jamais recopiées à la main. */
(function(g){
"use strict";
const esc=s=>g.Rendu.esc(s), MAT=g.MAT, nb=v=>v==null||v===""?"—":typeof v==="number"?String(+v.toFixed(4)).replace(".",","):esc(v);
const L={thbat:"https://rt-re-batiment.developpement-durable.gouv.fr/",acermi:"https://www.acermi.com/fr/isolants-certifies/",aer:"https://www.legifrance.gouv.fr/loda/id/JORFTEXT000000862344",purmo:"https://www.purmo.com/public/prod/cbab0b55-94bb-4a3b-abaf-632251129ee5/13991/c9155a82d45e76d5a5784e216e5e64a0/fr-be-files-2022_delta-maat_be.pdf",rehva:"https://rehva.eu/rehva-journal/chapter/can-we-still-trust-in-en-442-new-operating-definitions-for-radiators-part-2-model-based-analysis-and-results"};
const a=(u,t)=>'<a href="'+u+'" target="_blank" rel="noopener noreferrer">'+t+"</a>";
const B={v:'<span class="st st-v">Vérifié</span>',c:'<span class="st st-c">Cohérent</span>',m:'<span class="st st-m">Usage maison</span>'};
const tab=(h,L)=>'<div class="defil"><table class="ref"><thead><tr>'+h.map(x=>"<th>"+x+"</th>").join("")+"</tr></thead><tbody>"+L.map(l=>"<tr>"+l.map(c=>"<td>"+c+"</td>").join("")+"</tr>").join("")+"</tbody></table></div>";
const sec=(id,t,h)=>'<section class="verre bloc" id="ref-'+id+'"><h2>'+t+"</h2>"+h+"</section>";
const f=x=>'<p class="formule">'+x+"</p>";
const TH="Règles Th-Bat, édition du 29/04/2026";
function materiaux(k){ return MAT[k].map(([t,l])=>"<h4>"+esc(t)+"</h4>"+tab(["Matériau","λ en W/(m.K)","Source"],l.map(m=>[esc(m.nom),m.lt?m.lt.map(([e,v],i)=>nb(v)+(i===0?" jusqu’à "+nb(e)+" cm":e>90?" au-delà":" jusqu’à "+nb(e)+" cm")).join("<br>"):nb(m.l),m.s==="acermi"?a(L.acermi,"ACERMI n° "+esc(m.cert)):m.s==="xl"?"Note Excel ROBINE":m.s==="thbat"?a(L.thbat,TH):a(L.thbat,"Arrêté du 4 août 2021, annexe XII")]))).join(""); }
function page(clim,pac){
  const c=(f,x)=>nb(g.Notes.val(clim,f,x)), p=(f,x)=>nb(g.Notes.val(pac,f,x)), D="DONNEES", C="CALCUL", ks=[["generalites","Principe"],["clim","Note clim"],["pac","Note PAC"],["parois","Parois et matériaux"],["sources","Sources"],["corrections","Corrections"],["limites","Limites"]];
  const dep=[["Manche",28,-4],["Calvados",30,-7],["Orne",32,-7]];
  const type=(n,s)=>String(g.Notes.val(clim,s,n)||"").replace(/isolee/g,"isolée").replace(/isoles\b/g,"isolés").replace(/leger\b/g,"léger").replace(/renforce\b/g,"renforcé");
  let h='<div class="entete"><h1>Références et coefficients</h1><p>Toutes les valeurs utilisées par les notes de dimensionnement, poste par poste. Les coefficients sont lus en direct dans nos deux modèles Excel : cette page montre donc toujours ce que le calcul utilise vraiment.</p></div><nav class="sommaire">'+ks.map(([i,t])=>'<button type="button" data-a="ancre" data-id="ref-'+i+'">'+t+"</button>").join("")+"</nav>";
  h+=sec("generalites","Principe",'<p>Le site ne possède pas de calcul à lui. Il remplit nos classeurs Excel et exécute leurs propres formules. La page Total affichée est la feuille TOTAL du classeur.</p><ul class="cles"><li>'+B.v+" Valeur retrouvée dans un texte officiel ou un certificat.</li><li>"+B.c+" Ordre de grandeur confirmé par une source sérieuse, valeur exacte propre à notre note.</li><li>"+B.m+" Valeur de notre note Excel, conservée telle quelle. Pas de source publique vérifiée à ce jour.</li></ul>");
  /* ----- clim ----- */
  let x="<h3>Conditions de calcul</h3>"+tab(["Poste","Valeur","Statut et source"],[
    ["Température intérieure",c(D,"B7")+" °C",B.m+" Feuille DONNEES, B7. Modifiable dans la note."],
    ...dep.map(d=>["Température extérieure d’été, "+d[0],d[1]+" °C",B.m+" Feuille DONNEES, B6"]),
    ["Rayonnement solaire de référence",c(D,"B28")+" W/m²",B.m+" Feuille DONNEES, B28"],
    ["Apport par occupant",c(D,"B56")+" W",B.m+" Feuille DONNEES, B56"],
    ["Éclairage, valeur proposée",c(D,"B57")+" W/m²",B.m+" Feuille DONNEES, B57. Modifiable pièce par pièce."],
    ["Équipements électriques, valeur proposée",c(D,"B58")+" W/m²",B.m+" Feuille DONNEES, B58. Modifiable pièce par pièce."],
    ["Renouvellement d’air, valeur proposée",c(D,"B61")+" volume par heure",B.m+" Feuille DONNEES, B61. Le débit reste modifiable."],
    ["Air neuf par occupant","20 m³/h",B.m+" Feuille CALCUL, ligne 47"],
    ["Chaleur volumique de l’air","0,34 Wh/(m³.K)",B.v+" "+TH+", § 1.5.1"],
    ["Coefficient du plancher",c(D,"B52")+" W/m²",B.m+" Feuille DONNEES, B52. Choix d’Angiolo Paysant, à conserver."],
    ["Majoration de sécurité","5 %",B.m+" Feuille CALCUL, ligne 56. Modifiable pièce par pièce."],
    ["Arrondi du résultat","50 W",B.m+" Au multiple le plus proche"]]);
  x+="<h3>Vitrages</h3>"+tab(["Type","U en W/(m².K)","Facteur solaire g"],[21,22,23,24,25].map(r=>[esc(type("A"+r,D)),c(D,"B"+r),c(D,"C"+r)]))+"<p>"+B.m+" Valeurs types. Si la fiche du vitrage est connue, saisis son U et son facteur solaire dans la note.</p>";
  x+="<h3>Orientation</h3>"+tab(["Orientation","Coefficient"],[30,31,32,33,34,35,36,37].map(r=>[esc(type("A"+r,D)),c(D,"B"+r)]))+"<p>"+B.m+" Coefficients sans protection solaire, à réduire si stores ou masques.</p>";
  x+="<h3>Toiture</h3>"+tab(["Type","U en W/(m².K)"],[43,44,45,46].map(r=>[esc(type("A"+r,D)),c(D,"B"+r)]))+tab(["Couleur de toiture","Coefficient"],[["Claire",c(C,"O90")],["Moyenne",c(C,"O91")],["Foncée",c(C,"O92")]])+"<p>"+B.m+"</p>";
  x+="<h3>Formules, poste par poste</h3>"+f("ΔT = température extérieure − température intérieure")+f("Murs = (surface brute − fenêtres) × U × ΔT")+f("Fenêtres = surface × U × ΔT + surface × g × coefficient d’orientation × rayonnement")+f("Plancher = surface × coefficient du plancher")+f("Toiture = surface × U × ΔT × coefficient de couleur (0 si pièce chauffée ou climatisée au-dessus)")+f("Apports internes = occupants × 125 + surface × (éclairage + équipements)")+f("Air = 0,34 × (débit + 20 × occupants) × ΔT")+f("Puissance = somme des postes × (1 + majoration), arrondie à 50 W");
  h+=sec("clim","Note clim (PAC air/air)",x);
  /* ----- PAC ----- */
  x="<h3>Conditions de calcul</h3>"+tab(["Poste","Valeur","Statut et source"],[
    ...dep.map(d=>["Température extérieure de base, "+d[0],String(d[2]).replace("-","−")+" °C",B.m+" Feuille DONNEES, B5. À confirmer dans la norme NF P52-612/CN, non consultée (payante)."]),
    ["Température des pièces","19 °C, modifiable",B.m+" Feuille CALCUL"],
    ["Déperditions par l’air",p(D,"B50")+" W/m³",B.m+" Feuille DONNEES, B50"],
    ["Ponts thermiques, 1 angle","+ 10 % des murs",B.m+" Feuille CALCUL, colonne G"],["Ponts thermiques, 2 angles","+ 21 %",B.m+" 1,1 × 1,1"],["Ponts thermiques, 3 angles","+ 33,1 %",B.m+" 1,1 × 1,1 × 1,1"],["Ponts thermiques, 4 angles et plus","+ 46,4 %",B.m+" 1,1 × 1,1 × 1,1 × 1,1. Le modèle donnait + 15 %, moins que 3 angles : corrigé"],
    ["Débits minimaux rappelés","WC 15, salle de bains 30, cuisine 60 m³/h",B.m+" Rappel de nos classeurs. Texte de référence : "+a(L.aer,"arrêté du 24 mars 1982")+", valeurs à y relire."],
    ["Majoration","10 % proposés, modifiable",B.m+" Feuille TOTAL, E48"],["Arrondi par pièce","10 W",B.m+" Au multiple le plus proche"]]);
  x+="<h3>Vitrages</h3>"+tab(["Type","U en W/(m².K)"],[["Simple vitrage",p(D,"B37")],["Double vitrage",p(D,"B39")]])+"<p>"+B.m+"</p>";
  x+="<h3>Plafonds</h3>"+tab(["Type","U en W/(m².K)"],[.37,.3,.15,1.7,.35,2.6,.4,.45,2.8].map((u,i)=>[p(D,"I"+(40+i)),nb(u)]))+"<p>"+B.m+" Feuille DONNEES, B46 et B47</p>";
  x+="<h3>Radiateurs</h3><p>Les puissances viennent des tables de la feuille RADIATEURS (panneaux 20, 21, 22 et 33, fonte, Savane, lamellaires), par longueur ou par nombre d’éléments. "+B.m+"</p>"+f("Puissance à ΔT₂ = puissance à ΔT₁ × (ΔT₂ ÷ ΔT₁)<sup>1,3</sup>")+"<p>"+B.c+" L’exposant dépend du modèle. "+a(L.purmo,"Purmo")+" publie 1,305 pour un radiateur à panneaux et "+a(L.rehva,"REHVA")+" mesure de 1,26 à 1,30.</p>";
  x+="<h3>Formules, poste par poste</h3>"+f("ΔT = température de la pièce − température extérieure de base")+f("Murs = (surface − fenêtres) × U × ΔT, plus les ponts thermiques")+f("Fenêtres = surface × U × ΔT")+f("Plancher = surface × U × ΔT, avec R corrigé selon la température sous le plancher")+f("Plafond = surface × U × ΔT")+f("Air = volume × "+p(D,"B50"))+f("Total majoré = somme des pièces × (1 + majoration)")+f("Coefficient G = total majoré ÷ volume ÷ (16 − température de base)");
  x+="<h3>Coefficient G indicatif</h3>"+tab(["Logement","G"],[103,104,105,106,107,108,109].map(r=>[p("TOTAL","B"+r),p("TOTAL","H"+r)]))+"<p>"+B.m+" Feuille TOTAL</p>";
  h+=sec("pac","Note PAC chauffage",x);
  /* ----- parois ----- */
  x=f("R d’une couche = épaisseur en mètres ÷ λ")+f("U = 1 ÷ (somme des R + résistances superficielles)")+"<h3>Résistances fixes</h3>"+tab(["Élément","R en m².K/W","Statut et source"],[["Mur sur extérieur","0,17",B.v+" "+TH+", § 1.3.2"],["Mur sur local non chauffé","0,26",B.v+" "+TH+", § 1.3.2"],["Plancher sur cave ou vide sanitaire","0,34",B.v+" "+TH+", § 1.3.2"],["Plancher sur terre-plein","0,25",B.m],["Plafond, calcul du site","0,14",B.v+" "+TH+", § 1.3.2"],["Plaque de plâtre","0,04",B.c+" Plaque de 10 à 13 mm, λ de 0,25"],
    ...MAT.lames.slice(1).map(l=>[esc(l[1]),nb(l[2]),l[3]==="xl"?B.m:B.v+" Règles Th-U, fascicule parois opaques, 2017"]),...MAT.planchers.map(l=>["Plancher "+esc(l[1].toLowerCase()),nb(l[2]),B.m]),...MAT.sols.slice(1).map(l=>[esc(l[1]),nb(l[2]),B.m])]);
  x+="<h3>Local non chauffé</h3>"+f("b = (19 − température du local) ÷ (19 − température extérieure)")+"<p>Dans la note PAC, si la température du local est saisie, la résistance du mur est divisée par b. C’est la méthode déjà appliquée au plancher de notre classeur.</p><h3>Supports</h3>"+materiaux("supports")+"<h3>Isolants</h3><p>Les valeurs ACERMI sont celles des certificats relus en décembre 2026. L’étiquette du produit posé reste la référence : l’option « λ de l’étiquette » permet de la saisir.</p>"+materiaux("isolants")+"<h4>Isolant de plancher de la note Excel</h4>"+tab(["Matériau","λ en W/(m.K)","Source"],[["TMS","0,025","Note Excel ROBINE, plus prudent que le certificat ACERMI n° 08/006/481 à partir de 3 cm"]]);
  h+=sec("parois","Parois et matériaux",x);
  h+=sec("sources","Sources",tab(["Document","Ce qui en est tiré"],[
    ["NOTE_DE_DIMENSIONNEMENT_CLIM F2.xlsx, ROBINE ÉNERGIES","Toute la note clim : formules, coefficients, page Total"],["NOTE_DE_DIMENSIONNEMENT_PAC.xlsx, ROBINE ÉNERGIES","Toute la note PAC : formules, coefficients, tables de radiateurs, page Total"],
    [a(L.thbat,"Règles Th-Bat, édition du 29/04/2026")+", ministère chargé de la construction","Résistances superficielles, chaleur volumique de l’air, λ par défaut des matériaux"],["Règles Th-U, fascicule parois opaques, 2017","Résistance des lames d’air non ventilées, flux horizontal"],[a(L.thbat,"Arrêté du 4 août 2021, annexe XII")+", JO du 15/08/2021","λ par défaut des matériaux biosourcés"],[a(L.acermi,"Certificats ACERMI")+", CSTB et LNE","λ déclaré des isolants du commerce, numéro de certificat indiqué ligne par ligne"],[a(L.purmo,"Purmo, documentation Delta")+" et "+a(L.rehva,"REHVA Journal"),"Exposant d’émission des radiateurs"]]));
  h+=sec("corrections","Corrections appliquées","<p>Cinq erreurs du modèle PAC sont corrigées dans les classeurs produits. Le modèle n’est pas modifié.</p>"+tab(["Case","Erreur","Correction"],[["CALCUL, G7 (et la même case de chaque pièce)","Le mur de type 5 était testé sur la surface (C9 = 5) : il comptait zéro déperdition","Test sur le type de mur (C8 = 5)"],["TOTAL, E85","EF72 au lieu de E72 : puissance de la NIBE F2120-16 & VVM S320 introuvable","E72"],["RADIATEURS, F14 et F15 (selon la pièce)","Formule absente : le premier ou le deuxième radiateur fonte comptait zéro","Formule des autres pièces"],["RADIATEURS, J29 (et la même case de chaque pièce)","Le quatrième panneau, type 20 en hauteur 900, était testé en type 33 : il comptait zéro","Test sur le type 20"],["CALCUL, G38 et G39 (et les mêmes cases de chaque pièce)","Quatre angles comptaient + 15 %, moins que trois angles (+ 33,1 %)","+ 46,4 %, soit + 10 % cumulés par angle"]])+"<p>Le département de la feuille CALCUL DU R suit maintenant celui de la feuille DONNEES. Il restait sur « Manche ».</p>");
  h+=sec("limites","Limites","<p>Ces notes sont des calculs simplifiés, destinés à choisir un matériel. Elles ne remplacent ni une étude thermique réglementaire, ni un calcul complet selon la norme NF EN 12831.</p><p>Les isolants posés entre ossatures ont une performance réelle plus faible que le calcul en couche continue : les ossatures ne sont pas déduites ici.</p><p>Les puissances de PAC proposées dans la liste sont celles du modèle Excel. Pour un appareil récent, saisis la puissance de la fiche du fabricant à la température de base et à la température d’eau prévues.</p><p>ROBINE ÉNERGIES ET BIEN ÊTRE, 1 rond-point des Estuaires, 50800 Villedieu-les-Poêles. SIRET 331 565 499 000 42.</p>");
  return h;
}
g.References={page};
})(typeof self!=="undefined"?self:globalThis);
