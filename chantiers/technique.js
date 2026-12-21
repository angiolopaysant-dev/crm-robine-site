/* Référentiel technique partagé (CRM du bureau + application Chantiers des techniciens).
   Listes de suggestions : chaque champ reste modifiable à la main. Aucune donnée client ici. */
(function(){
"use strict";
const esc = s => String(s ?? "").replace(/[&<>"']/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));

const NATURES = { sav:"SAV", depannage:"Dépannage", entretien:"Entretien", pose:"Mise en service" };
const ENERGIES = { airair:"PAC air/air", aireau:"PAC air/eau", bois:"Poêle à bois" };

/* Marques et gammes courantes (suggestions) */
const MARQUES = {
  "Mitsubishi Electric": ["Ecodan", "Ecodan Hydrobox", "Ecodan Zubadan", "Ecodan Hydrobox Duo", "Mural MSZ", "Multisplit MXZ", "Gainable PEAD", "Console MFZ"],
  "Panasonic": ["Aquarea", "Aquarea Bi-bloc", "Aquarea Monobloc", "Aquarea All-in-One", "Etherea", "Multisplit", "Gainable"],
  "Daikin": ["Altherma", "Altherma 3", "Altherma 3 H HT", "Perfera", "Emura", "Stylish", "Multisplit"],
  "Atlantic": ["Alfea", "Alfea Excellia", "Alfea Extensa", "Takao"],
  "Vivreco": [],
  "Hitachi": ["Yutaki", "Yutaki S", "Yutaki M"],
  "Toshiba": ["Estia", "Haori", "Shorai"],
  "LG": ["Therma V"],
  "Samsung": ["EHS", "EHS Mono", "EHS Split", "Wind-Free"],
  "Fujitsu": ["Waterstage"],
  "De Dietrich": [],
  "Viessmann": ["Vitocal"],
  "Autre": [],
};
/* Devine la marque, la gamme et le rôle (unité extérieure / intérieure) d'une référence.
   Seulement des préfixes sûrs ; sinon on ne devine rien. */
const PREFIXES = [
  [/^WH-U/i, "Panasonic", "Aquarea", "ext"], [/^WH-M/i, "Panasonic", "Aquarea Monobloc", "ext"], [/^WH-(S|A)D/i, "Panasonic", "Aquarea", "int"],
  [/^CU-/i, "Panasonic", "", "ext"], [/^CS-/i, "Panasonic", "", "int"],
  [/^(PUZ-(W|SW|HW)|SUZ-SWM|PUD-)/i, "Mitsubishi Electric", "Ecodan", "ext"], [/^PUHZ-SHW/i, "Mitsubishi Electric", "Ecodan Zubadan", "ext"],
  [/^(ERS[TDC]|EHS[TDCE]|ERP[TX]|EHP[TX])/i, "Mitsubishi Electric", "Ecodan", "int"],
  [/^(MUZ|MXZ|SUZ|PUZ|PUHZ)/i, "Mitsubishi Electric", "", "ext"], [/^(MSZ|MFZ|SEZ|PEAD|SLZ|PLA)/i, "Mitsubishi Electric", "", "int"],
  [/^(ERGA|ERLA|EPRA|EBLA|EDLA)/i, "Daikin", "Altherma", "ext"], [/^(EHB[HX]|EHV[HXZ]|ETB[HX]|ETV[HXZ])/i, "Daikin", "Altherma", "int"],
  [/^(RXM|RXA|RXF|RXJ|[2-5]MXM)/i, "Daikin", "", "ext"], [/^(FTXM|FTXA|FTXF|FTXJ|FVXM)/i, "Daikin", "", "int"],
];
function devinerRefs(texte){
  const refs = String(texte || "").split(/\s*(?:\+|,|;|\/\s|\bet\b)\s*/i).map(s => s.trim()).filter(Boolean);
  const out = { marque:"", gamme:"", modele_ext:"", modele_int:"", references: refs.join(" + ") };
  refs.forEach(r => { const p = PREFIXES.find(([re]) => re.test(r)); if(!p) return;
    if(!out.marque) out.marque = p[1]; if(!out.gamme && p[2]) out.gamme = p[2];
    if(p[3] === "ext" && !out.modele_ext) out.modele_ext = r; if(p[3] === "int" && !out.modele_int) out.modele_int = r; });
  return out;
}

const FLUIDES = ["R32", "R410A", "R290 (propane)", "R744 (CO₂)", "R454B", "R134a", "R407C", "R22 (ancien)", "Autre"];
const SYMPTOMES = ["Pas de chauffage", "Chauffage insuffisant", "Pas d’eau chaude", "Pas de froid", "Code défaut affiché", "Ne démarre pas",
  "Disjoncte / défaut électrique", "Bruit / vibrations", "Fuite d’eau", "Suspicion fuite de fluide", "Givrage anormal / dégivrage",
  "Condensats / écoulement", "Pression d’eau basse", "Télécommande / thermostat / régulation", "Odeur", "Consommation anormale"];

/* Mesures (rapport) : [clé, libellé, unité, énergies concernées ("" = toutes)] */
const MESURES = [
  ["t_ext", "T° extérieure", "°C", ""], ["hp", "Haute pression", "bar", ""], ["bp", "Basse pression", "bar", ""],
  ["t_refoulement", "T° refoulement", "°C", ""], ["t_aspiration", "T° aspiration", "°C", ""],
  ["surchauffe", "Surchauffe", "K", ""], ["sous_refroidissement", "Sous-refroidissement", "K", ""],
  ["t_depart", "T° départ eau", "°C", "aireau"], ["t_retour", "T° retour eau", "°C", "aireau"], ["debit", "Débit d’eau", "l/min", "aireau"],
  ["pression_eau", "Pression circuit d’eau", "bar", "aireau"], ["t_ecs", "T° eau chaude sanitaire", "°C", "aireau"],
  ["t_soufflage", "T° soufflage", "°C", "airair"], ["t_reprise", "T° reprise", "°C", "airair"],
  ["intensite", "Intensité absorbée", "A", ""], ["tension", "Tension d’alimentation", "V", ""],
];
/* Points de contrôle : [libellé, énergies concernées] */
const CONTROLES = {
  entretien: [
    ["Filtres nettoyés ou remplacés", ""], ["Échangeur extérieur (batterie) nettoyé", ""], ["Unité intérieure / module hydraulique nettoyé", ""],
    ["Évacuation des condensats contrôlée", ""], ["Connexions électriques resserrées, protections contrôlées", ""],
    ["Contrôle d’étanchéité du circuit frigorifique", ""], ["Pression du circuit d’eau et vase d’expansion contrôlés", "aireau"],
    ["Purge du circuit d’eau", "aireau"], ["Filtre à boues / tamis nettoyé", "aireau"], ["Sondes, régulation et paramètres contrôlés", ""],
    ["Fonctionnement vérifié (chaud / froid / ECS), températures relevées", ""], ["Conseils d’utilisation donnés au client", ""],
    ["Attestation d’entretien remise", ""],
  ],
  pose: [
    ["Test d’étanchéité (azote) réalisé", ""], ["Tirage au vide réalisé (vacuomètre)", ""], ["Vannes frigorifiques ouvertes, bouchons resserrés", ""],
    ["Complément de charge selon longueur de liaison", ""], ["Circuit d’eau rempli, purgé, mis en pression", "aireau"], ["Débit d’eau contrôlé", "aireau"],
    ["Alimentation, section de câble et protections conformes", ""], ["Évacuation des condensats en place", ""],
    ["Paramétrage (loi d’eau, ECS, horloge, appoint)", "aireau"], ["Essais chauffage / ECS / froid", ""],
    ["Explication de l’installation au client", ""], ["Notices et documents remis", ""],
  ],
};
const controlesPour = (nature, energie) => (CONTROLES[nature === "pose" ? "pose" : nature === "entretien" ? "entretien" : ""] || []).filter(([, e]) => !e || !energie || e === energie).map(([l]) => l);
const mesuresPour = energie => MESURES.filter(m => !m[3] || !energie || m[3] === energie);

const RESULTATS = { resolu:"Résolu", provisoire:"Réparation provisoire", non_resolu:"Non résolu : retour nécessaire" };
const GARANTIE = { oui:"sous garantie", non:"hors garantie", a_verifier:"garantie à vérifier" };

/* Fiche technique (équipement + panne) en HTML : utilisée par le CRM et l'application */
function ficheHtml(t, nature){
  t = t || {}; const e = t.equipement || {}, p = t.panne || {};
  const lignes = (l) => l.filter(x => x[1] !== undefined && x[1] !== null && x[1] !== "").map(([k, v]) => '<div class="tk-l"><small>'+esc(k)+'</small><b>'+esc(v)+'</b></div>').join("");
  const eq = lignes([["Marque", e.marque], ["Gamme", e.gamme], ["Références", e.references], ["Unité extérieure", e.modele_ext], ["N° de série ext.", e.serie_ext],
    ["Unité intérieure / module", e.modele_int], ["N° de série int.", e.serie_int], ["Fluide", e.fluide], ["Charge", e.charge_kg ? e.charge_kg + " kg" : ""],
    ["Puissance", e.puissance_kw ? e.puissance_kw + " kW" : ""], ["Mise en service", e.mise_en_service ? frDate(e.mise_en_service) : ""],
    ["Garantie", GARANTIE[e.garantie] || ""], ["Contrat d’entretien", e.contrat ? "oui" : ""], ["Emplacement", e.emplacement]]);
  const pa = nature === "sav" || nature === "depannage" ? lignes([["Code défaut signalé", p.code_erreur], ["Symptômes", (p.categories || []).join(", ")], ["Depuis", p.depuis]]) + (p.description ? '<p class="tk-desc">'+esc(p.description)+'</p>' : "") : "";
  return (eq ? '<div class="tk-bloc"><h4>Équipement</h4><div class="tk-grille">'+eq+'</div></div>' : "") + (pa ? '<div class="tk-bloc panne"><h4>Panne signalée</h4><div class="tk-grille">'+pa+'</div></div>' : "");
}
const frDate = d => /^\d{4}-\d{2}-\d{2}/.test(d || "") ? d.slice(8, 10) + "/" + d.slice(5, 7) + "/" + d.slice(0, 4) : (d || "");

/* Rapport d'intervention en HTML (lecture par le bureau) */
function rapportHtml(r, energie, nature){
  if(!r) return "";
  const k = r.contenu || {}, m = k.mesures || {}, f = k.fluide || {}, ce = k.equipement_constate || {};
  const l = (lib, v) => v !== undefined && v !== null && v !== "" ? '<div class="tk-l"><small>'+esc(lib)+'</small><b>'+esc(v)+'</b></div>' : "";
  const pieces = (lib, a) => Array.isArray(a) && a.length ? '<h4>'+esc(lib)+'</h4><ul class="tk-pieces">'+a.map(x => '<li><b>'+esc(x.quantite || 1)+' ×</b> '+esc(x.designation || "")+(x.reference ? ' <code>'+esc(x.reference)+'</code>' : "")+'</li>').join("")+'</ul>' : "";
  const mes = MESURES.map(([c, lib, u]) => m[c] !== undefined && m[c] !== "" ? l(lib, m[c] + " " + u) : "").join("");
  const ctrl = k.checklist && Object.keys(k.checklist).length ? '<h4>Points contrôlés</h4><ul class="tk-check">'+Object.entries(k.checklist).map(([lib, v]) => '<li class="'+esc(v)+'">'+({ ok:"✔", defaut:"⚠", na:"–" }[v] || "○")+' '+esc(lib)+(v === "defaut" ? " — <b>défaut</b>" : v === "na" ? " — sans objet" : "")+'</li>').join("")+'</ul>' : "";
  return '<div class="tk-rapport">'+
    '<p class="tk-res '+esc(r.resultat || "")+'">'+(r.statut === "termine" ? esc(RESULTATS[r.resultat] || "Rapport terminé") : "Brouillon en cours (pas encore terminé)")+'</p>'+
    '<div class="tk-grille">'+l("Arrivée", k.arrivee)+l("Départ", k.depart)+l("Codes défaut relevés", k.codes)+l("Marque relevée", ce.marque)+l("Modèle relevé", ce.modele)+l("N° de série relevé", ce.serie)+'</div>'+
    (k.constat ? '<h4>Constat / diagnostic</h4><p class="tk-desc">'+esc(k.constat)+'</p>' : "")+
    (mes ? '<h4>Mesures</h4><div class="tk-grille">'+mes+'</div>' : "")+
    (Object.values(f).some(v => v !== "" && v != null) ? '<h4>Fluide frigorigène</h4><div class="tk-grille">'+l("Type", f.type)+l("Étanchéité", { ok:"pas de fuite", fuite:"fuite détectée" }[f.etancheite] || f.etancheite)+l("Fuite localisée", f.fuite_ou)+l("Ajouté", f.ajoute_kg ? f.ajoute_kg + " kg" : "")+l("Récupéré", f.recupere_kg ? f.recupere_kg + " kg" : "")+l("Détecteur n°", f.detecteur)+l("CERFA 15497 n°", f.cerfa)+'</div>' : "")+
    ctrl+(k.travaux ? '<h4>Travaux réalisés</h4><p class="tk-desc">'+esc(k.travaux)+'</p>' : "")+
    pieces("Pièces remplacées", k.pieces_remplacees)+pieces("Pièces à commander", k.pieces_a_commander)+
    (k.suite ? '<h4>Suite à donner</h4><p class="tk-desc">'+esc(k.suite)+'</p>' : "")+
    (k.observations_client ? '<h4>Observations du client</h4><p class="tk-desc">'+esc(k.observations_client)+'</p>' : "")+
    '</div>';
}

/* ---------- photos obligatoires des chantiers de pose ----------
   Chaque jour de chantier : au moins 1 photo « avancement » (prise avant de partir).
   Dernier jour : au moins FIN_MIN photos « fin » (installation terminée) pour clôturer.
   Le jour d'une photo est celui de sa prise, à l'heure de Paris. Week-ends ignorés, sauf 1er et dernier jour. */
const FIN_MIN = 2, DEPUIS = "2026-12-22";   // règle en vigueur à partir de cette date (pas de rappel sur les chantiers déjà faits)
const jourParis = iso => { try{ return new Date(iso).toLocaleDateString("sv-SE", { timeZone:"Europe/Paris" }); }catch(e){ return String(iso || "").slice(0, 10); } };
const jourSuivant = j => { const d = new Date(j + "T12:00:00Z"); d.setUTCDate(d.getUTCDate() + 1); return d.toISOString().slice(0, 10); };
function suiviPhotos(debut, fin, photos, auj){
  auj = auj || jourParis(new Date().toISOString());
  if(!debut) return null;
  fin = fin && fin >= debut ? fin : debut;
  if(fin < DEPUIS) return null;
  const parJour = {}; let nbFin = 0;
  for(const p of photos || []){
    if(p.type !== "avancement" && p.type !== "fin") continue;
    const j = jourParis(p.prise_le || p.cree_le);
    parJour[j] = (parJour[j] || 0) + 1;
    if(p.type === "fin") nbFin++;
  }
  const jours = [];
  for(let j = debut, n = 0; j <= fin && n < 120; j = jourSuivant(j), n++){
    const dow = new Date(j + "T12:00:00Z").getUTCDay();
    if((dow === 0 || dow === 6) && j !== debut && j !== fin) continue;
    if(j > auj) break;
    if(j < DEPUIS) continue;
    jours.push({ jour:j, nb:parJour[j] || 0, etat: parJour[j] ? "ok" : j === auj ? "a_faire" : "manque" });
  }
  const dernier = auj >= fin;
  return { jours, manquants: jours.filter(x => x.etat === "manque").map(x => x.jour), aujourdhui: jours.find(x => x.jour === auj) || null,
           dernierJour: auj === fin, finAttendue: dernier, nbFin, finOk: nbFin >= FIN_MIN, FIN_MIN };
}

/* ---------- heures passées chaque jour (déboursé) ----------
   Chaque jour de chantier (week-ends ignorés sauf 1er et dernier jour), jusqu'à aujourd'hui :
   arrivée, départ et pause. La base n'accepte que les 15 derniers jours. */
const DEPUIS_H = "2026-12-22", RECUL_H = 15;
const jourMoins = (j, n) => { const d = new Date(j + "T12:00:00Z"); d.setUTCDate(d.getUTCDate() - n); return d.toISOString().slice(0, 10); };
function suiviHeures(debut, fin, heures, auj){
  auj = auj || jourParis(new Date().toISOString());
  if(!debut) return null;
  fin = fin && fin >= debut ? fin : debut;
  const min = [DEPUIS_H, jourMoins(auj, RECUL_H)].sort().pop();
  if(fin < min || debut > auj) return null;
  const parJour = {};
  for(const h of heures || []) parJour[h.jour] = h;
  const jours = [];
  for(let j = debut, n = 0; j <= fin && n < 120; j = jourSuivant(j), n++){
    const dow = new Date(j + "T12:00:00Z").getUTCDay();
    if((dow === 0 || dow === 6) && j !== debut && j !== fin) continue;
    if(j > auj) break;
    if(j < min) continue;
    jours.push({ jour:j, h:parJour[j] || null, etat: parJour[j] ? "ok" : j === auj ? "a_faire" : "manque" });
  }
  if(!jours.length) return null;
  return { jours, manquants: jours.filter(x => x.etat === "manque").map(x => x.jour), aujourdhui: jours.find(x => x.jour === auj) || null };
}
/* Durée en minutes entre deux heures « HH:MM », pause déduite (null si incohérent). */
function dureeMin(arrivee, depart, pause){
  const m = s => { const r = /^(\d{1,2}):(\d{2})/.exec(s || ""); return r ? +r[1] * 60 + +r[2] : null; };
  const a = m(arrivee), d = m(depart); if(a == null || d == null || d <= a) return null;
  const t = d - a - (+pause || 0); return t >= 1 && t <= 960 ? t : null;
}
const hm = m => Math.floor(m / 60) + " h " + String(m % 60).padStart(2, "0");

self.TECH = { NATURES, ENERGIES, MARQUES, FLUIDES, SYMPTOMES, MESURES, CONTROLES, RESULTATS, GARANTIE, devinerRefs, controlesPour, mesuresPour, ficheHtml, rapportHtml, esc, suiviPhotos, jourParis, FIN_MIN, suiviHeures, dureeMin, hm };
})();
