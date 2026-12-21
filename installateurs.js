/* Espace installateurs (Supabase) — écrans du personnel dans le CRM.
   - écran « Comptes installateurs » (#installateurs) : créer, modifier, désactiver, réinitialiser, journal ;
   - onglet Dossier chantier : fiche installateur (accès, consignes, matériel sans prix) + aperçu exact ;
   - onglet Photos : photos prises par les installateurs (URL signées de courte durée).
   Les données internes du CRM ne vont jamais dans Supabase : la fiche installateur est écrite dans
   _app/dossiers.json (projets[].chantier) et la synchronisation GitHub n'envoie que le sous-ensemble sûr.
   Chargé AVANT app.js ; app.js expose ses fonctions dans self.CRMX (lu au moment de l'appel). */
(function(){
"use strict";
const LOCALE = /^(localhost|127\.0\.0\.1)$/.test(location.hostname) && localStorage.getItem("crm-sb-local") === "1";
const SB_URL = LOCALE ? "http://127.0.0.1:54321" : "https://srnvgpdefddwxwbkadtj.supabase.co";
const SB_KEY = LOCALE ? (localStorage.getItem("crm-sb-local-key") || "") : "sb_publishable_OHrLBex-Cn_aRvgk6oO9EA_vsehQy9G"; // clé publique
const DOMAINE = "crm.robine.invalid";
const APP_INSTALLATEUR = "https://angiolopaysant-dev.github.io/crm-robine-site/chantiers/";
const FENETRE_JOURS = 90; // identique à la synchronisation (SYNCHRO_FENETRE_JOURS)
const CLE_SESSION = "crm-sb-session";
const X = () => self.CRMX;
const esc = s => String(s ?? "").replace(/[&<>"']/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const TYPES_PHOTO = {avant:"Avant", pendant:"Pendant", apres:"Après", anomalie:"Anomalie", avancement:"Avancement du jour", fin:"Installation terminée"};

/* ---------- client Supabase minimal (aucune dépendance) ---------- */
class ErreurSB extends Error { constructor(m, statut){ super(m); this.statut = statut; } }
const SB = {
  lire(){ try{ return JSON.parse(localStorage.getItem(CLE_SESSION) || "null"); }catch(e){ return null; } },
  ecrire(s){ if(s) localStorage.setItem(CLE_SESSION, JSON.stringify(s)); else localStorage.removeItem(CLE_SESSION); },
  connecte(){ return !!SB.lire(); },
  identite(){ const s = SB.lire(); return s && s.user ? s.user : null; },
  async auth(grant, corps){
    const r = await fetch(SB_URL + "/auth/v1/token?grant_type=" + grant, { method:"POST", headers:{ apikey:SB_KEY, "Content-Type":"application/json" }, body:JSON.stringify(corps) });
    const j = await r.json().catch(() => ({}));
    if(!r.ok) throw new ErreurSB(/invalid/i.test(j.error_description || j.msg || j.error || "") ? "Identifiant ou mot de passe incorrect." : /banned/i.test(JSON.stringify(j)) ? "Ce compte est désactivé." : "Connexion impossible (" + r.status + ").", r.status);
    const s = { access_token:j.access_token, refresh_token:j.refresh_token, expires_at:Date.now() + (j.expires_in || 3600) * 1000, user:{ id:j.user && j.user.id } };
    SB.ecrire(s); return s;
  },
  async connexion(identifiant, mdp){
    identifiant = String(identifiant || "").trim().toLowerCase();
    const s = await SB.auth("password", { email: identifiant.includes("@") ? identifiant : identifiant + "@" + DOMAINE, password: mdp });
    const p = await SB.rest("profiles?select=id,nom,role,actif&id=eq." + s.user.id);
    if(!p[0] || p[0].role !== "staff" || !p[0].actif){ SB.ecrire(null); throw new ErreurSB("Ce compte n’est pas un compte du personnel.", 403); }
    s.user.nom = p[0].nom; SB.ecrire(s); return s;
  },
  deconnexion(){ const s = SB.lire(); SB.ecrire(null); if(s) fetch(SB_URL + "/auth/v1/logout", { method:"POST", headers:{ apikey:SB_KEY, Authorization:"Bearer " + s.access_token } }).catch(() => {}); },
  async jeton(){
    let s = SB.lire(); if(!s) throw new ErreurSB("Connexion à l’espace installateurs nécessaire.", 401);
    if(s.expires_at - Date.now() < 60000){
      try{ const u = s.user; s = await SB.auth("refresh_token", { refresh_token: s.refresh_token }); s.user = Object.assign({}, u, s.user); SB.ecrire(s); }
      catch(e){ SB.ecrire(null); throw new ErreurSB("Session expirée : reconnecte-toi à l’espace installateurs.", 401); }
    }
    return s.access_token;
  },
  async rest(chemin, opt){
    opt = opt || {};
    const r = await fetch(SB_URL + "/rest/v1/" + chemin, { method: opt.method || "GET", cache:"no-store",
      headers: Object.assign({ apikey:SB_KEY, Authorization:"Bearer " + await SB.jeton(), "Content-Type":"application/json" }, opt.prefer ? { Prefer: opt.prefer } : {}),
      body: opt.body ? JSON.stringify(opt.body) : undefined });
    if(r.status === 401){ SB.ecrire(null); throw new ErreurSB("Session expirée : reconnecte-toi à l’espace installateurs.", 401); }
    const t = await r.text(); let j = null; try{ j = t ? JSON.parse(t) : null; }catch(e){}
    if(!r.ok) throw new ErreurSB((j && j.message) || ("Erreur " + r.status), r.status);
    return j;
  },
  async comptes(corps){
    const r = await fetch(SB_URL + "/functions/v1/comptes", { method:"POST", headers:{ apikey:SB_KEY, Authorization:"Bearer " + await SB.jeton(), "Content-Type":"application/json" }, body:JSON.stringify(corps) });
    const j = await r.json().catch(() => ({}));
    if(!r.ok) throw new ErreurSB(j.erreur || ("Erreur " + r.status), r.status);
    return j;
  },
  async urlsSignees(chemins, duree){
    if(!chemins.length) return {};
    const r = await fetch(SB_URL + "/storage/v1/object/sign/photos", { method:"POST", headers:{ apikey:SB_KEY, Authorization:"Bearer " + await SB.jeton(), "Content-Type":"application/json" }, body:JSON.stringify({ expiresIn: duree || 600, paths: chemins }) });
    const j = await r.json().catch(() => []);
    if(!r.ok) throw new ErreurSB("Photos inaccessibles (" + r.status + ").", r.status);
    const out = {}; (j || []).forEach(x => { if(x.signedURL) out[x.path] = SB_URL + "/storage/v1" + x.signedURL; }); return out;
  },
};
const echec = e => X().toast(e && e.message ? e.message : "Erreur, réessaie dans un instant.");

/* ---------- connexion du personnel à l'espace installateurs ---------- */
function formConnexion(apres){
  const sh = X().sheet('<h3>Espace installateurs</h3><p class="hint">Connexion avec ton compte du personnel Supabase (identifiant, par ex. <b>angi</b>). C’est un compte différent de celui du CRM.</p>'+
    '<label class="f">Identifiant<input id="sbi-id" autocomplete="username" autocapitalize="none" value="'+esc(localStorage.getItem("crm-sb-dernier")||"")+'"></label>'+
    '<label class="f">Mot de passe<input type="password" id="sbi-pw" autocomplete="current-password"></label><p class="err" id="sbi-e" hidden></p>'+
    '<button class="primary" id="sbi-go">Se connecter</button><button class="btn ghost" data-close>Annuler</button>');
  const go = async () => { const b = sh.querySelector("#sbi-go"); b.disabled = true; b.innerHTML = '<span class="spin"></span> Connexion…';
    try{ const id = sh.querySelector("#sbi-id").value; await SB.connexion(id, sh.querySelector("#sbi-pw").value); localStorage.setItem("crm-sb-dernier", id.trim().toLowerCase()); X().closeSheet(); X().toast("Connecté à l’espace installateurs"); if(apres) apres(); }
    catch(e){ const er = sh.querySelector("#sbi-e"); er.hidden = false; er.textContent = e.message; b.disabled = false; b.textContent = "Se connecter"; } };
  sh.querySelector("#sbi-go").addEventListener("click", go);
  sh.querySelector("#sbi-pw").addEventListener("keydown", e => { if(e.key === "Enter") go(); });
}
const boutonConnexion = txt => '<button class="btn" data-sbi="connexion">'+esc(txt || "Se connecter à l’espace installateurs")+'</button>';

/* ---------- aperçu : mêmes règles que supabase/synchro/synchro.mjs ---------- */
const jour = d => /^\d{4}-\d{2}-\d{2}$/.test(d || "") ? d : null;
function decouperAdresse(a){ a = String(a || "").trim(); const m = /^(.*?)[,\s]+(\d{5})\s+(.+)$/.exec(a); return m ? { adresse:m[1].replace(/[,\s]+$/, ""), code_postal:m[2], ville:m[3].trim() } : { adresse:a || null, code_postal:null, ville:null }; }
function chantierPour(f, p){
  const x = X(), d = x.D(f.id), fm = x.P(f).fm || {};
  const raw = (d.projets || []).find(q => q.id === p.id) || p;   // projet tel qu'écrit dans dossiers.json
  const c = raw.chantier || {};
  const pose = (raw.equipe || []).map(e => String(e).trim().toUpperCase()).filter(Boolean);
  const mes = (raw.mes || []).map(e => String(e).trim().toUpperCase()).filter(Boolean), mesDate = jour(raw.mes_date);
  const equipe = [...new Set([...pose, ...mes])];
  const debut = jour(raw.legacy ? d.chantier_debut : raw.chantier_debut) || jour(c.date_debut);
  const fin = jour(raw.legacy ? d.chantier_fin : raw.chantier_fin) || jour(c.date_fin) || debut;
  const limite = new Date(Date.now() - FENETRE_JOURS * 864e5).toISOString().slice(0, 10);
  const adr = decouperAdresse(c.adresse ?? d.adresse ?? fm.adresse); if(!adr.ville && fm.ville) adr.ville = fm.ville;
  return {
    publie: !!(equipe.length || raw.chantier), dansFenetre: !fin || fin >= limite || (mes.length > 0 && !!mesDate && mesDate >= limite), equipe, mes, mesDate,
    type: ["airair","aireau","bois"].includes(raw.energie) ? raw.energie : "aireau",
    titre: String(raw.titre || (raw.legacy ? d.intitule : "") || "").slice(0, 200),
    client_nom: String(d.contact || fm.contact || fm.nom || f.nom),
    client_telephone: d.telephone || fm.telephone || "",
    adresse: adr.adresse, code_postal: adr.code_postal, ville: adr.ville,
    acces: c.acces || "", notes_pose: c.notes_pose || "", materiel: Array.isArray(c.materiel) ? c.materiel : [],
    date_debut: debut, date_fin: fin && debut && fin < debut ? debut : fin, demi_debut: raw.deb_h, demi_fin: raw.fin_h,
  };
}
const pidDe = (f, p) => f.id + "/" + String(p.id || "p0").toLowerCase().replace(/[^a-z0-9_-]/g, ""); // identique à synchro.mjs
const DEMI = { matin:"matin", "apres-midi":"après-midi" };
function datesTexte(c){
  const x = X(); if(!c.date_debut) return "Date à fixer";
  const d1 = x.frDate(c.date_debut) + (c.demi_debut ? " (" + DEMI[c.demi_debut] + ")" : "");
  if(!c.date_fin || c.date_fin === c.date_debut) return d1;
  return "du " + d1 + " au " + x.frDate(c.date_fin) + (c.demi_fin ? " (" + DEMI[c.demi_fin] + ")" : "");
}
/* Carte telle que l'installateur la verra (même contenu que l'application installateur). */
function apercu(c){
  const adr = [c.adresse, [c.code_postal, c.ville].filter(Boolean).join(" ")].filter(Boolean).join(", ");
  return '<div class="sbi-apercu '+esc(c.type)+'"><div class="sbi-bandeau">ROBINE ÉNERGIES</div>'+
    '<div class="sbi-ap-h"><span class="sbi-pastille '+esc(c.type)+'"></span><b>'+esc(X().ENERGIES[c.type] || "")+'</b>'+(c.titre?' · '+esc(c.titre):'')+'</div>'+
    '<p class="sbi-date">'+esc(datesTexte(c))+'</p>'+
    '<div class="sbi-ligne"><div><small>Adresse</small><b>'+(adr?esc(adr):'<i>non renseignée</i>')+'</b></div><span class="sbi-btn'+(adr?'':' off')+'">Itinéraire</span></div>'+
    '<div class="sbi-ligne"><div><small>Client</small><b>'+esc(c.client_nom)+'</b>'+(c.client_telephone?'<span>'+esc(c.client_telephone)+'</span>':'<i>téléphone non renseigné</i>')+'</div><span class="sbi-btn'+(c.client_telephone?'':' off')+'">Appeler</span></div>'+
    (c.acces?'<div class="sbi-bloc"><small>Accès et consignes</small><p>'+esc(c.acces)+'</p></div>':'')+
    (c.materiel.length?'<div class="sbi-bloc"><small>Matériel à installer</small><ul>'+c.materiel.map(m=>'<li><b>'+esc(m.quantite||1)+' ×</b> '+esc(m.designation)+(m.reference?' <span class="ref">'+esc(m.reference)+'</span>':'')+'</li>').join("")+'</ul></div>':'')+
    (c.notes_pose?'<div class="sbi-bloc"><small>Notes de pose</small><p>'+esc(c.notes_pose)+'</p></div>':'')+
    '<div class="sbi-photo-btn">Prendre une photo</div></div>';
}

/* ---------- onglet Dossier chantier : fiche installateur ---------- */
const etatChantier = new Map(); // projet_id → {maj_le} | null (absent) | "erreur"
function blocChantier(f, p){
  if(!p) return "";
  const x = X(), c = chantierPour(f, p), pid = pidDe(f, p);
  let etat;
  if(!c.publie) etat = '<p class="hint">Pas encore visible par les installateurs : choisis l’équipe de pose en haut de la page.</p>';
  else if(!c.dansFenetre) etat = '<p class="hint">Chantier terminé depuis plus de '+FENETRE_JOURS+' jours : il n’est plus visible par les installateurs (les photos restent conservées).</p>';
  else if(!SB.connecte()) etat = '<p class="hint">Visible par : <b>'+esc(c.equipe.join(", "))+'</b>. Connecte-toi pour vérifier la publication et voir les photos.</p>'+boutonConnexion();
  else {
    const e = etatChantier.get(pid);
    if(e === undefined){ etatChantier.set(pid, "…"); SB.rest("chantiers?select=" + SEL_CHANTIER + "&projet_id=eq." + encodeURIComponent(pid)).then(r => { etatChantier.set(pid, r[0] || null); x.rerender(); }).catch(err => { etatChantier.set(pid, "erreur"); if(err.statut === 401) x.rerender(); }); }
    etat = '<p class="hint">Visible par : <b>'+esc(c.equipe.join(", "))+'</b> · '+(e && e.maj_le ? 'publié dans l’espace installateurs (mis à jour le '+esc(x.frDate(e.maj_le.slice(0,10)))+' à '+esc(e.maj_le.slice(11,16))+')' : e === null ? 'publication en cours (quelques minutes après l’enregistrement)' : e === "erreur" ? 'état de publication indisponible' : 'vérification…')+'</p>';
    const rap = e && e.maj_le ? (Array.isArray(e.rapports) ? e.rapports[0] : e.rapports) : null;
    if(e && e.id) etat += blocEquipe(f, pid, e);
    if(rap && self.TECH) etat += '<details class="sbi-det"><summary>Rapport de mise en service ('+(rap.statut === "termine" ? esc(self.TECH.RESULTATS[rap.resultat] || "terminé") : "en cours")+')</summary>'+self.TECH.rapportHtml(rap, c.type, "pose")+'</details>';
  }
  return '<section class="sbi-fiche"><div class="sbi-fiche-h"><h3 style="margin:0">Fiche installateur</h3>'+(x.S.canEdit?'<button class="btn ghost" data-sbi="fiche">Modifier la fiche chantier</button>':'')+'</div>'+
    '<p class="hint">Ce que voient les installateurs affectés, sur leur téléphone : jamais de prix, de devis ni d’aides.</p>'+etat+
    '<details class="sbi-det" open><summary>Aperçu exact de la vue installateur</summary>'+apercu(c)+'</details></section>';
}
function ficheChantier(){
  const x = X(), ids = x.routeIds(), f = x.S.fiches.find(q => q.id === ids.id), p = x.S.curP; if(!f || !p) return;
  const raw = (x.D(f.id).projets || []).find(q => q.id === p.id) || p, c = Object.assign({ materiel:[] }, raw.chantier || {}), auto = chantierPour(f, Object.assign({}, p, { chantier: undefined }));
  const ligne = (m, i) => '<div class="sbi-mat" data-i="'+i+'"><input placeholder="Quantité" inputmode="decimal" class="q" value="'+esc(m.quantite ?? 1)+'"><input placeholder="Désignation (ex. Unité extérieure PAC)" class="d" value="'+esc(m.designation||"")+'"><input placeholder="Référence" class="r" value="'+esc(m.reference||"")+'"><button class="btn ghost" data-sbi-x aria-label="Retirer">×</button></div>';
  const sh = x.sheet('<h3>Fiche chantier — '+esc(f.nom)+'</h3><p class="warn">Visible par les installateurs : n’écris ni prix, ni remise, ni information interne.</p>'+
    '<label class="f">Adresse du chantier <small>(si différente de « '+esc([auto.adresse, auto.code_postal, auto.ville].filter(Boolean).join(" ") || "non renseignée")+' »)</small><input id="sbf-ad" placeholder="12 rue …, 14000 CAEN" value="'+esc(c.adresse||"")+'"></label>'+
    '<label class="f">Accès et consignes <small>(code portail, clé, chien, stationnement…)</small><textarea id="sbf-ac" rows="3" maxlength="2000">'+esc(c.acces||"")+'</textarea></label>'+
    '<div class="f"><span>Matériel à installer <small>(références et quantités, sans prix)</small></span><div id="sbf-mat">'+(c.materiel||[]).map(ligne).join("")+'</div><button class="btn ghost" id="sbf-add">+ Ajouter une ligne</button></div>'+
    '<label class="f">Notes de pose<textarea id="sbf-no" rows="4" maxlength="5000">'+esc(c.notes_pose||"")+'</textarea></label>'+
    '<button class="primary" id="sbf-ok">Enregistrer et publier</button><button class="btn ghost" data-close>Annuler</button>');
  const mat = sh.querySelector("#sbf-mat");
  sh.querySelector("#sbf-add").addEventListener("click", e => { e.preventDefault(); mat.insertAdjacentHTML("beforeend", ligne({}, mat.children.length)); });
  mat.addEventListener("click", e => { const b = e.target.closest("[data-sbi-x]"); if(b){ e.preventDefault(); b.parentElement.remove(); } });
  sh.querySelector("#sbf-ok").addEventListener("click", async ev => {
    const materiel = [...mat.querySelectorAll(".sbi-mat")].map(l => ({ quantite: Number(String(l.querySelector(".q").value).replace(",", ".")) || 1, designation: l.querySelector(".d").value.trim(), reference: l.querySelector(".r").value.trim() })).filter(m => m.designation);
    const prix = /\d\s*(€|eur\b|euros?\b|ht\b|ttc\b)/i;
    const champs = [sh.querySelector("#sbf-ac").value, sh.querySelector("#sbf-no").value, ...materiel.map(m => m.designation)];
    if(champs.some(t => prix.test(t)) && !confirm("Un prix semble être écrit dans la fiche (€, HT, TTC). Les installateurs le verront. Enregistrer quand même ?")) return;
    const chantier = { adresse: sh.querySelector("#sbf-ad").value.trim() || undefined, acces: sh.querySelector("#sbf-ac").value.trim() || undefined, notes_pose: sh.querySelector("#sbf-no").value.trim() || undefined, materiel, maj: new Date().toISOString() };
    Object.keys(chantier).forEach(k => chantier[k] === undefined && delete chantier[k]);
    ev.target.disabled = true;
    try{ await x.setProjet(f.id, p.id, { chantier }); etatChantier.delete(pidDe(f, p)); x.closeSheet(); x.toast("Fiche chantier enregistrée : publiée chez les installateurs d’ici quelques minutes"); x.rerender(); }
    catch(e){ ev.target.disabled = false; x.failToast(e); }
  });
}

/* ---------- dossier de chantier donné à l'équipe, accès, envoi immédiat ---------- */
const SEL_CHANTIER = "id,maj_le,date_debut,date_fin,technique,temps_chantier(jour,arrivee,depart,pause_min,minutes,installateur_id),rapports(statut,resultat,maj_le,contenu),chantier_documents(id,type,titre,source,taille,cree_le),chantier_installateurs(installateur_id,premier_acces,date_debut,profiles(nom,code_equipe))";
const TYPES_DOC = { fiche_pose:"Fiche installateur", fiche_elec:"Fiche électricité", schema:"Schéma de principe", plan:"Plan" };
const INTERDIT = /devis|facture|prix|tarif|acompte|aide|maprime|cee|etude|bon.de.commande|contrat|marge/i;
const sansAccent = t => String(t || "").normalize("NFD").replace(/[\u0300-\u036f]/g, "");
function typeDevine(nom){ const n = sansAccent(nom).toLowerCase();
  return /electri/.test(n) ? "fiche_elec" : /schema/.test(n) ? "schema" : /plan|implantation/.test(n) ? "plan" : "fiche_pose"; }
const MIME_DOC = { pdf:"application/pdf", jpg:"image/jpeg", jpeg:"image/jpeg", png:"image/png" };
const extDe = n => (String(n || "").split(".").pop() || "").toLowerCase();
/* Fin d'accès : mêmes règles que prive.fin_acces (base) : 14 jours après le premier accès, pas avant le jour du chantier. */
function finAcces(premier, arrivee, debut){
  if(!premier) return null;
  const d = arrivee || debut, j = d ? new Date(new Date(d + "T00:00:00+01:00").getTime() + 864e5) : null;
  return new Date(Math.max(new Date(premier).getTime(), j ? j.getTime() : 0) + 14 * 864e5);
}
const jourFr = t => new Date(t).toLocaleDateString("fr-FR", { day:"2-digit", month:"2-digit", timeZone:"Europe/Paris" });
const heureFr = t => new Date(t).toLocaleTimeString("fr-FR", { hour:"2-digit", minute:"2-digit", timeZone:"Europe/Paris" });
function blocEquipe(f, pid, e){
  const x = X(), edit = x.S.canEdit, docs = e.chantier_documents || [], aff = e.chantier_installateurs || [];
  const partages = new Set(docs.map(d => d.source).filter(Boolean));
  const candidats = (x.allDocs ? x.allDocs() : []).filter(d => d.dossier === f.id && d.cat === "chantier" && MIME_DOC[extDe(d.nom || d.fichier)] && !partages.has(d.id));
  let h = '<div class="sbi-equipe"><h4>Dossier de chantier sur les téléphones</h4>';
  h += docs.length ? '<ul class="sbi-docs">'+docs.map(d => '<li><b>'+esc(TYPES_DOC[d.type] || d.type)+'</b> · '+esc(d.titre)+' <small>ajouté le '+esc(jourFr(d.cree_le))+'</small>'+(edit ? ' <button class="btn ghost petit" data-sbi-retirer="'+esc(d.id)+'" data-pid="'+esc(pid)+'">Retirer</button>' : '')+'</li>').join("")+'</ul>'
    : '<p class="hint">Aucun document donné à l’équipe pour l’instant.</p>';
  if(edit && candidats.length) h += '<p class="hint">Documents de l’onglet « Dossier chantier » que tu peux leur donner (ils s’ouvrent sur le téléphone, même sans réseau) :</p><ul class="sbi-docs">'+candidats.map(d => {
      const bloque = INTERDIT.test(sansAccent(d.nom || d.titre));
      return '<li>'+esc(d.titre || d.nom)+(bloque ? ' <small class="err">document interne : ne peut pas être donné</small>' : ' <select data-sbi-type="'+esc(d.id)+'">'+Object.entries(TYPES_DOC).map(([k, l]) => '<option value="'+k+'"'+(k === typeDevine(d.nom || d.titre) ? ' selected' : '')+'>'+esc(l)+'</option>').join("")+'</select> <button class="btn petit" data-sbi-donner="'+esc(d.id)+'" data-pid="'+esc(pid)+'" data-ch="'+esc(e.id)+'">Donner à l’équipe</button>')+'</li>'; }).join("")+'</ul>';
  else if(edit && !docs.length) h += '<p class="hint">Génère le dossier chantier (fiche installateur, fiche électricité, schéma) : il apparaîtra ici.</p>';
  h += '<h4>Accès des personnes affectées <small class="hint">2 semaines après le premier accès, pas avant le jour du chantier</small></h4><ul class="sbi-docs">'+aff.map(a => {
      const fin = finAcces(a.premier_acces, a.date_debut, e.date_debut), nom = (a.profiles && a.profiles.nom) || "?", fini = fin && fin <= new Date();
      return '<li><b>'+esc(nom)+'</b> · '+(!a.premier_acces ? 'pas encore ouverte' : fini ? '<span class="err">accès terminé le '+esc(jourFr(fin - 1))+'</span>' : 'ouverte le '+esc(jourFr(a.premier_acces))+' à '+esc(heureFr(a.premier_acces))+', jusqu’au '+esc(jourFr(fin - 1))+' inclus')+
        (edit && a.premier_acces ? ' <button class="btn ghost petit" data-sbi-rouvrir="'+esc(a.installateur_id)+'" data-ch="'+esc(e.id)+'" data-pid="'+esc(pid)+'">'+(fini ? 'Rouvrir 2 semaines' : 'Prolonger : 2 semaines à partir d’aujourd’hui')+'</button>' : '')+'</li>'; }).join("")+'</ul>';
  return h + heuresHtml(e) + boutonEnvoi(pid, e) + '</div>';
}
/* Envoi immédiat (dernière minute) : lance la synchronisation sans attendre la demi-heure et suit l'arrivée dans la base. */
const envois = new Map();   // pid → { etat, texte }
const signature = e => e ? (e.maj_le || "") + "|" + (e.chantier_installateurs || []).map(a => a.installateur_id).sort().join(",") : "";
function boutonEnvoi(pid, e){
  const x = X(); if(!x.S.canEdit) return "";
  const v = envois.get(pid);
  return '<div class="sbi-envoi"><button class="btn" data-sbi-envoyer="'+esc(pid)+'"'+(v && v.etat === "envoi" ? " disabled" : "")+'>Envoyer maintenant sur les téléphones</button>'+
    (v ? '<p class="hint '+esc(v.etat)+'">'+esc(v.texte)+'</p>' : '<p class="hint">Sans ce bouton, l’envoi se fait tout seul dans les minutes qui suivent l’enregistrement, et toutes les 30 minutes.</p>')+'</div>';
}
async function envoyerMaintenant(pid){
  const x = X(), lire = async () => (await SB.rest("chantiers?select=" + SEL_CHANTIER + "&projet_id=eq." + encodeURIComponent(pid)))[0] || null;
  let avant = null; try{ avant = signature(await lire()); }catch(e){ return echec(e); }
  let lance = false;
  try{ if(x.GH && x.S.cfg && x.S.cfg.repo){ await x.GH.req("POST", "/repos/" + x.S.cfg.repo + "/actions/workflows/supabase-synchro.yml/dispatches", { ref: x.S.cfg.branch || "main" }); lance = true; } }catch(e){}
  envois.set(pid, { etat:"envoi", texte: (lance ? "Synchronisation lancée" : "Synchronisation automatique en cours") + " à " + heureFr(Date.now()) + " : arrivée dans 1 à 2 minutes…" }); x.rerender();
  const t0 = Date.now();
  const tour = async () => {
    let e = null; try{ e = await lire(); }catch(err){}
    if(e && signature(e) !== avant){
      etatChantier.set(pid, e);
      envois.set(pid, { etat:"ok", texte:"Arrivé à " + heureFr(Date.now()) + " ✓ Les téléphones l’affichent dans les 2 minutes si l’application est ouverte, sinon dès qu’elle s’ouvre." });
      if(self.CRMT && self.CRMT.oublier) self.CRMT.oublier(pid.split("/")[0]);
      x.rerender();
      return;
    }
    if(Date.now() - t0 > 4 * 60000){ envois.set(pid, { etat: e ? "ok" : "err", texte: e ? "Rien n’a changé depuis le dernier envoi : les téléphones ont déjà la dernière version." : "Pas encore arrivé après 4 minutes. Vérifie que la fiche est bien enregistrée, puis réessaie." }); x.rerender(); return; }
    setTimeout(tour, 15000);
  };
  setTimeout(tour, 20000);
}


/* ---------- heures passées sur le chantier (déboursé main-d'œuvre) ----------
   Saisies chaque soir par les installateurs. Le coût n'est jamais calculé sur les téléphones. */
const hm = m => Math.floor(m / 60) + " h " + String(m % 60).padStart(2, "0");
const nomDe = (e, id) => { const a = (e.chantier_installateurs || []).find(y => y.installateur_id === id); return (a && a.profiles && a.profiles.nom) || "ancien membre de l’équipe"; };
function heuresHtml(e){
  const l = (e.temps_chantier || []).slice().sort((a, b) => a.jour.localeCompare(b.jour) || nomDe(e, a.installateur_id).localeCompare(nomDe(e, b.installateur_id)));
  const x = X(), T = self.TECH, parPers = new Map();
  l.forEach(h => parPers.set(h.installateur_id, (parPers.get(h.installateur_id) || 0) + h.minutes));
  const tot = l.reduce((s, h) => s + h.minutes, 0);
  // jours sans heures, par personne affectée (mêmes règles que sur le téléphone)
  const manques = T && T.suiviHeures ? (e.chantier_installateurs || []).map(a => {
      const deb = a.date_debut || e.date_debut, fin = e.date_fin && e.date_fin >= deb ? e.date_fin : deb;
      const s = T.suiviHeures(deb, fin, l.filter(h => h.installateur_id === a.installateur_id));
      return s && s.manquants.length ? '<li class="manque"><b>'+esc((a.profiles && a.profiles.nom) || "?")+'</b> : pas d’heures le '+s.manquants.map(d => esc(x.frDate(d))).join(", ")+'</li>' : "";
    }).join("") : "";
  let h = '<h4>Heures sur le chantier <small class="hint">saisies chaque soir par l’équipe, pour le déboursé</small></h4>';
  if(!l.length) return h + '<p class="hint">Aucune heure saisie pour l’instant.</p>' + (manques ? '<ul class="sbi-docs">'+manques+'</ul>' : '');
  h += '<table class="sbi-heures"><thead><tr><th>Jour</th><th>Personne</th><th>Arrivée</th><th>Départ</th><th>Pause</th><th>Durée</th></tr></thead><tbody>'+
    l.map(r => '<tr><td>'+esc(x.frDate(r.jour))+'</td><td>'+esc(nomDe(e, r.installateur_id))+'</td><td>'+esc(String(r.arrivee).slice(0,5))+'</td><td>'+esc(String(r.depart).slice(0,5))+'</td><td>'+esc(r.pause_min)+' min</td><td><b>'+esc(hm(r.minutes))+'</b></td></tr>').join("")+'</tbody><tfoot>'+
    [...parPers].map(([id, m]) => '<tr><td colspan="5">Total '+esc(nomDe(e, id))+'</td><td><b>'+esc(hm(m))+'</b></td></tr>').join("")+
    '<tr class="tot"><td colspan="5">Total chantier ('+(tot / 60).toFixed(2).replace(".", ",")+' h)</td><td><b>'+esc(hm(tot))+'</b></td></tr></tfoot></table>'+
    (manques ? '<ul class="sbi-docs">'+manques+'</ul>' : '')+
    '<button class="btn ghost petit" data-sbi-csv="'+esc(e.id)+'">Télécharger les heures (Excel)</button>';
  return h;
}
function telechargerHeures(e, nom){
  const l = (e.temps_chantier || []).slice().sort((a, b) => a.jour.localeCompare(b.jour)), x = X();
  const c = v => { const s = String(v ?? ""); return /[;"\n]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s; };
  const lignes = ["Jour;Personne;Arrivée;Départ;Pause (min);Durée;Heures décimales"].concat(l.map(r => [x.frDate(r.jour), nomDe(e, r.installateur_id), String(r.arrivee).slice(0,5), String(r.depart).slice(0,5), r.pause_min, hm(r.minutes), (r.minutes / 60).toFixed(2).replace(".", ",")].map(c).join(";")));
  const tot = l.reduce((s, r) => s + r.minutes, 0); lignes.push("", ["Total chantier", "", "", "", "", hm(tot), (tot / 60).toFixed(2).replace(".", ",")].map(c).join(";"));
  const a = document.createElement("a"); a.href = URL.createObjectURL(new Blob(["\ufeff" + lignes.join("\r\n") + "\r\n"], { type:"text/csv;charset=utf-8" }));
  a.download = ("Heures chantier " + (nom || "") + ".csv").replace(/[\\/:*?"<>|]/g, " "); document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 5000);
}

/* ---------- suivi des photos obligatoires (avancement du jour, installation terminée) ---------- */
function suiviHtml(e){
  const T = self.TECH, c = e && e.ch;
  if(!T || !T.suiviPhotos || !c || (c.nature && c.nature !== "pose")) return "";
  const s = T.suiviPhotos(c.date_debut, c.date_fin, e.liste);
  if(!s || !s.jours.length) return "";
  const j = d => X().frDate(d);
  return '<div class="sbi-suivi"><b>Photos obligatoires</b>'+
    '<ul>'+s.jours.map(x => '<li class="'+x.etat+'">'+esc(j(x.jour))+' : '+(x.etat==="ok"?x.nb+' photo'+(x.nb>1?'s':''):x.etat==="manque"?'<b>pas de photo d’avancement</b>':'à prendre ce soir')+'</li>').join("")+'</ul>'+
    (s.finAttendue?'<p class="'+(s.finOk?'ok':'manque')+'">Installation terminée : '+s.nbFin+' / '+s.FIN_MIN+' photo'+(s.FIN_MIN>1?'s':'')+(s.finOk?' ✓':' — chantier pas encore clôturé côté photos')+'</p>':'')+
    (s.manquants.length?'<p class="manque">'+s.manquants.length+' jour'+(s.manquants.length>1?'s':'')+' sans photo d’avancement.</p>':'')+'</div>';
}

/* ---------- onglet Photos : photos des installateurs ---------- */
const photosCache = new Map(); // projet_id → {liste, urls, t} | "…" | {erreur}
function blocPhotos(f, p){
  if(!p) return "";
  const x = X(), pid = pidDe(f, p);
  let corps;
  if(!SB.connecte()) corps = '<p class="hint">Les photos prises par les installateurs sur le chantier apparaissent ici (elles sont aussi copiées dans le dossier du client, dans la demi-heure).</p>'+boutonConnexion("Se connecter pour voir les photos des installateurs");
  else {
    const e = photosCache.get(pid);
    if(!e || (e.t && Date.now() - e.t > 9 * 60000)){
      if(e !== "…"){ photosCache.set(pid, "…");
        (async () => {
          const ch = await SB.rest("chantiers?select=id,nature,date_debut,date_fin&projet_id=eq." + encodeURIComponent(pid));
          if(!ch[0]) return { liste:[], urls:{}, t:Date.now() };
          const liste = await SB.rest("photos?select=id,chemin,type,commentaire,prise_le,cree_le,archivee_le,profiles(nom)&chantier_id=eq." + ch[0].id + "&order=cree_le.desc");
          return { liste, ch:ch[0], urls: await SB.urlsSignees(liste.map(q => q.chemin), 600), t:Date.now() };
        })().then(r => { photosCache.set(pid, r); x.rerender(); }).catch(err => { photosCache.set(pid, { erreur: err.message, t:Date.now() }); x.rerender(); });
      }
      corps = '<p class="status"><span class="spin"></span> Lecture des photos…</p>';
    } else if(e.erreur) corps = '<p class="err">'+esc(e.erreur)+'</p>'+(SB.connecte()?'':boutonConnexion());
    else if(!e.liste.length) corps = suiviHtml(e)+'<p class="empty">Aucune photo prise par les installateurs pour ce projet.</p>';
    else corps = suiviHtml(e)+'<div class="photos">'+e.liste.map(q => '<figure class="sbi-ph"><a href="'+esc(e.urls[q.chemin]||"#")+'" target="_blank" rel="noopener"><img src="'+esc(e.urls[q.chemin]||"")+'" alt="'+esc(TYPES_PHOTO[q.type]||"")+'" loading="lazy"></a><figcaption><b class="sbi-t '+esc(q.type)+'">'+esc(TYPES_PHOTO[q.type]||q.type)+'</b> '+esc(x.frDate(String(q.prise_le||q.cree_le).slice(0,10)))+(q.profiles&&q.profiles.nom?' · '+esc(q.profiles.nom):'')+(q.commentaire?'<br><span>'+esc(q.commentaire)+'</span>':'')+'<br><button data-sbi-dl="'+esc(q.chemin)+'" data-nom="'+esc(f.nom+" "+String(q.prise_le||q.cree_le).slice(0,10)+" "+q.type+" "+q.id.slice(0,8)+".jpg")+'">Télécharger</button>'+(q.archivee_le?'<small> · copiée dans le dossier</small>':'')+'</figcaption></figure>').join("")+'</div>';
  }
  return '<section class="sbi-photos"><h3 style="margin:18px 0 8px">Photos des installateurs</h3>'+corps+'</section>';
}

/* ---------- écran « Comptes installateurs » ---------- */
let comptesCache = null;
async function vue(view){
  const x = X(); x.setHead("Comptes installateurs", true); x.setTab("planning");
  if(!x.S.canEdit){ view.innerHTML = '<p class="empty">Cette page est réservée au personnel qui peut modifier le CRM.</p>'; return; }
  if(!SB.connecte()){ view.innerHTML = '<section class="box"><h2>Espace installateurs</h2><p class="hint">Les comptes des installateurs (accès à leurs seuls chantiers et aux photos) sont gérés dans Supabase. Connecte-toi avec ton compte du personnel.</p>'+boutonConnexion()+'</section>'; return; }
  view.innerHTML = '<p class="status"><span class="spin"></span> Lecture des comptes…</p>';
  let comptes, aff, journal;
  try{
    [comptes, aff, journal] = await Promise.all([
      SB.comptes({ action:"lister" }).then(r => r.comptes),
      SB.rest("chantier_installateurs?select=installateur_id,chantiers(date_debut,date_fin,statut)"),
      SB.rest("audit_log?select=quand,acteur_nom,action,cible,details&cible=eq.comptes&order=quand.desc&limit=30"),
    ]);
  }catch(e){ view.innerHTML = '<p class="err">'+esc(e.message)+'</p>'+(SB.connecte()?'':boutonConnexion()); return; }
  comptesCache = comptes;
  const auj = x.today(), aVenir = id => aff.filter(a => a.installateur_id === id && a.chantiers && (a.chantiers.date_fin || a.chantiers.date_debut || "9999") >= auj).length;
  const nomDe = id => (comptes.find(c => c.id === id) || {}).nom || "";
  const carte = c => '<li class="user'+(c.actif?'':' off')+'"><span class="av">'+esc((c.nom||"?").split(/\s+/).map(w=>w[0]).join("").slice(0,2).toUpperCase())+'</span><div class="user-b"><b>'+esc(c.nom)+'</b><span>'+esc(c.identifiant)+(c.code_equipe?' · équipe '+esc(c.code_equipe):'')+(c.telephone?' · '+esc(c.telephone):'')+(c.role==="installateur"?' · '+aVenir(c.id)+' chantier(s) à venir ou en cours':'')+'</span></div>'+
    '<span class="role '+(c.actif?(c.role==="staff"?"admin":"edition"):"lecture")+'">'+(c.actif?(c.role==="staff"?"Personnel":c.equipe==="mes"?"Technicien":"Installateur"):"Désactivé")+'</span><button class="btn ghost" data-sbi-c="'+esc(c.id)+'">Gérer</button></li>';
  const inst = comptes.filter(c => c.role === "installateur"), staff = comptes.filter(c => c.role === "staff");
  const ACT = { creation_compte:"a créé le compte", modification_compte:"a modifié le compte", desactivation_compte:"a désactivé le compte", reactivation_compte:"a réactivé le compte", reinitialisation_mot_de_passe:"a réinitialisé le mot de passe de", insert:"affectation ajoutée", delete:"affectation retirée", update:"affectation modifiée" };
  const ligneJ = j => { const d = j.details || {}; const cible = d.identifiant || nomDe(d.installateur_id) || ""; return '<li><small>'+esc(x.frDate(j.quand.slice(0,10)))+' '+esc(j.quand.slice(11,16))+'</small> '+esc(j.acteur_nom||"")+' '+esc(ACT[j.action]||j.action)+' '+esc(cible)+'</li>'; };
  view.innerHTML =
    '<section><div class="sbi-fiche-h"><h2>Installateurs <small>'+inst.length+'</small></h2><button class="primary" data-sbi="nouveau">+ Nouveau compte</button></div>'+
    '<p class="hint">Chaque installateur ou technicien ne voit que les chantiers où son prénom est dans l’équipe de pose ou de mise en service, sans prix ni devis. Application : <a href="'+APP_INSTALLATEUR+'" target="_blank" rel="noopener">'+APP_INSTALLATEUR.replace("https://","")+'</a></p>'+
    '<ul class="list" style="margin-top:10px">'+inst.map(carte).join("")+'</ul></section>'+
    '<section><h2>Personnel <small>'+staff.length+'</small></h2><ul class="list">'+staff.map(carte).join("")+'</ul></section>'+
    '<section class="box"><h3>Journal des comptes</h3><ul class="sbi-journal">'+(journal.length?journal.map(ligneJ).join(""):'<li>Rien pour l’instant.</li>')+'</ul></section>'+
    '<section><button class="btn ghost" data-sbi="deconnexion">Se déconnecter de l’espace installateurs ('+esc((SB.identite()||{}).nom||"")+')</button></section>';
}
function feuilleCompte(c){
  const x = X(), nouveau = !c; c = c || { role:"installateur", equipe:"pac", actif:true };
  const sh = x.sheet('<h3>'+(nouveau?'Nouveau compte':esc(c.nom))+'</h3>'+
    (nouveau?'<label class="f">Identifiant <small>(prénom.nom, sans accent : ex. jimmy.denize)</small><input id="sbc-id" autocapitalize="none" autocomplete="off"></label>':'<p class="hint">Identifiant : <b>'+esc(c.identifiant)+'</b></p>')+
    '<label class="f">Nom affiché<input id="sbc-nom" value="'+esc(c.nom||"")+'"></label>'+
    '<label class="f">Téléphone<input id="sbc-tel" inputmode="tel" value="'+esc(c.telephone||"")+'"></label>'+
    '<div class="row2"><label class="f">Code équipe <small>(prénom du planning)</small><input id="sbc-code" value="'+esc(c.code_equipe||"")+'" style="text-transform:uppercase"></label>'+
    '<label class="f">Équipe<select id="sbc-eq"><option value="pac"'+(c.equipe==="pac"?" selected":"")+'>PAC</option><option value="bois"'+(c.equipe==="bois"?" selected":"")+'>Poêle bois</option><option value="mes"'+(c.equipe==="mes"?" selected":"")+'>Techniciens (mise en service, SAV, entretien)</option><option value=""'+(!c.equipe?" selected":"")+'>—</option></select></label></div>'+
    '<label class="f">Rôle<select id="sbc-role"><option value="installateur"'+(c.role!=="staff"?" selected":"")+'>Installateur (ses chantiers uniquement)</option><option value="staff"'+(c.role==="staff"?" selected":"")+'>Personnel (accès complet, gestion des comptes)</option></select></label>'+
    '<p class="err" id="sbc-e" hidden></p><button class="primary" id="sbc-ok">'+(nouveau?'Créer le compte':'Enregistrer')+'</button>'+
    (nouveau?'':'<button class="btn" id="sbc-mdp">Donner un nouveau mot de passe</button><button class="btn ghost" id="sbc-act">'+(c.actif?'Désactiver le compte':'Réactiver le compte')+'</button>')+
    '<button class="btn ghost" data-close>Fermer</button>');
  const err = m => { const e = sh.querySelector("#sbc-e"); e.hidden = !m; e.textContent = m || ""; };
  const lire = () => ({ nom: sh.querySelector("#sbc-nom").value.trim(), telephone: sh.querySelector("#sbc-tel").value.trim(), code_equipe: sh.querySelector("#sbc-code").value.trim().toUpperCase(), equipe: sh.querySelector("#sbc-eq").value, role: sh.querySelector("#sbc-role").value });
  sh.querySelector("#sbc-ok").addEventListener("click", async ev => {
    const v = lire(); if(!v.nom){ err("Le nom est obligatoire."); return; }
    if(v.code_equipe && !X().EQUIPE_PAC.concat(X().EQUIPE_BOIS, X().EQUIPE_MES || []).includes(v.code_equipe) && !confirm("Le code « "+v.code_equipe+" » n’est pas encore dans le planning du CRM. Continuer ?")) return;
    ev.target.disabled = true; err("");
    try{
      if(nouveau){ const r = await SB.comptes(Object.assign({ action:"creer", identifiant: sh.querySelector("#sbc-id").value }, v)); x.closeSheet(); montrerMotDePasse(r.compte, r.mot_de_passe); }
      else { await SB.comptes(Object.assign({ action:"modifier", id:c.id }, v)); x.closeSheet(); x.toast("Compte enregistré"); }
      vue(x.view);
    }catch(e){ ev.target.disabled = false; err(e.message); }
  });
  if(!nouveau){
    sh.querySelector("#sbc-mdp").addEventListener("click", async ev => {
      if(!confirm("Donner un nouveau mot de passe à "+c.nom+" ? L’ancien ne marchera plus.")) return;
      ev.target.disabled = true;
      try{ const r = await SB.comptes({ action:"reinitialiser", id:c.id }); x.closeSheet(); montrerMotDePasse(c, r.mot_de_passe); }catch(e){ ev.target.disabled = false; err(e.message); }
    });
    sh.querySelector("#sbc-act").addEventListener("click", async ev => {
      if(c.actif && !confirm("Désactiver le compte de "+c.nom+" ? Il ne verra plus rien, immédiatement, et ne pourra plus se connecter. Ses photos sont conservées.")) return;
      ev.target.disabled = true;
      try{ await SB.comptes({ action: c.actif ? "desactiver" : "reactiver", id:c.id }); x.closeSheet(); x.toast(c.actif ? "Compte désactivé" : "Compte réactivé"); vue(x.view); }catch(e){ ev.target.disabled = false; err(e.message); }
    });
  }
}
function montrerMotDePasse(c, mdp){
  const x = X(), texte = "Accès chantiers ROBINE ÉNERGIES\nAdresse : " + APP_INSTALLATEUR + "\nIdentifiant : " + c.identifiant + "\nMot de passe : " + mdp;
  const tel = String(c.telephone || "").replace(/[^\d+]/g, "");
  const sh = x.sheet('<h3>Mot de passe de '+esc(c.nom)+'</h3><p class="warn">Affiché une seule fois : donne-le maintenant (de vive voix ou par SMS). Il n’est enregistré nulle part.</p>'+
    '<p class="sbi-mdp"><small>Identifiant</small><b>'+esc(c.identifiant)+'</b></p><p class="sbi-mdp"><small>Mot de passe</small><b>'+esc(mdp)+'</b></p>'+
    '<button class="primary" id="sbm-cp">Copier le message</button>'+(tel?'<a class="btn" href="sms:'+esc(tel)+'?&body='+encodeURIComponent(texte)+'">Envoyer par SMS au '+esc(c.telephone)+'</a>':'')+
    '<button class="btn ghost" data-close>J’ai transmis le mot de passe</button>');
  sh.querySelector("#sbm-cp").addEventListener("click", async () => { try{ await navigator.clipboard.writeText(texte); x.toast("Message copié"); }catch(e){ x.toast("Copie impossible : recopie-le à la main"); } });
}

/* ---------- clics ---------- */
document.addEventListener("click", async e => {
  const b = e.target.closest("button"); if(!b || !X() || !X().S.ready) return;
  const a = b.dataset.sbi;
  if(a === "connexion"){ e.preventDefault(); e.stopPropagation(); formConnexion(() => { etatChantier.clear(); photosCache.clear(); if(location.hash === "#installateurs") vue(X().view); else X().rerender(); }); return; }
  if(a === "deconnexion"){ SB.deconnexion(); etatChantier.clear(); photosCache.clear(); X().toast("Déconnecté de l’espace installateurs"); vue(X().view); return; }
  if(a === "fiche"){ ficheChantier(); return; }
  if(a === "nouveau"){ feuilleCompte(null); return; }
  if(b.dataset.sbiC){ feuilleCompte((comptesCache || []).find(c => c.id === b.dataset.sbiC)); return; }
  if(b.dataset.sbiCsv){ const e2 = [...etatChantier.values()].find(v => v && v.id === b.dataset.sbiCsv); if(e2){ const f = X().S.fiches && X().S.fiches.find(q => q.id === X().routeIds().id); telechargerHeures(e2, f && f.nom); } return; }
  if(b.dataset.sbiEnvoyer){ b.disabled = true; envoyerMaintenant(b.dataset.sbiEnvoyer); return; }
  if(b.dataset.sbiRouvrir){ b.disabled = true;
    try{ await SB.rest("chantier_installateurs?chantier_id=eq." + b.dataset.ch + "&installateur_id=eq." + b.dataset.sbiRouvrir, { method:"PATCH", body:{ premier_acces: new Date().toISOString() }, prefer:"return=minimal" });
      etatChantier.delete(b.dataset.pid); X().toast("Accès rouvert pour 2 semaines"); X().rerender(); }
    catch(err){ b.disabled = false; echec(err); } return; }
  if(b.dataset.sbiRetirer){ if(!confirm("Retirer ce document des téléphones de l’équipe ?")) return; b.disabled = true;
    try{ const d = await SB.rest("chantier_documents?id=eq." + b.dataset.sbiRetirer + "&select=chemin", { method:"DELETE", prefer:"return=representation" });
      if(d && d[0]) await fetch(SB_URL + "/storage/v1/object/documents", { method:"DELETE", headers:{ apikey:SB_KEY, Authorization:"Bearer " + await SB.jeton(), "Content-Type":"application/json" }, body:JSON.stringify({ prefixes:[d[0].chemin] }) });
      etatChantier.delete(b.dataset.pid); X().toast("Document retiré des téléphones"); X().rerender(); }
    catch(err){ b.disabled = false; echec(err); } return; }
  if(b.dataset.sbiDonner){ const x = X(), d = x.allDocs().find(q => q.id === b.dataset.sbiDonner); if(!d) return;
    if(INTERDIT.test(sansAccent(d.nom || d.titre))) return x.toast("Document interne : il ne peut pas être donné à l’équipe.");
    const sel = document.querySelector('[data-sbi-type="' + CSS.escape(d.id) + '"]'), type = sel ? sel.value : typeDevine(d.nom);
    const ext = extDe(d.nom || d.fichier), mime = MIME_DOC[ext]; b.disabled = true; b.textContent = "Envoi…";
    try{
      const blob = await x.getBlob(d.fichier, mime); if(!blob) throw new Error("Fichier pas encore disponible (publication en cours) : réessaie dans une minute.");
      if(blob.size > 15 * 1048576) throw new Error("Fichier trop lourd (15 Mo maximum).");
      const id = crypto.randomUUID(), chemin = b.dataset.ch + "/" + id + "." + (ext === "jpeg" ? "jpg" : ext);
      const r = await fetch(SB_URL + "/storage/v1/object/documents/" + chemin, { method:"POST", headers:{ apikey:SB_KEY, Authorization:"Bearer " + await SB.jeton(), "Content-Type":mime, "x-upsert":"false", "cache-control":"max-age=60" }, body:blob });
      if(!r.ok) throw new Error("Envoi refusé (" + r.status + ")");
      await SB.rest("chantier_documents", { method:"POST", prefer:"return=minimal", body:{ id, chantier_id:b.dataset.ch, type, titre:String(d.titre || d.nom).slice(0, 200), chemin, mime, taille:blob.size, source:d.id } });
      etatChantier.delete(b.dataset.pid); x.toast(TYPES_DOC[type] + " donnée à l’équipe : sur leur téléphone dans les 2 minutes"); x.rerender();
    }catch(err){ b.disabled = false; b.textContent = "Donner à l’équipe"; echec(err); } return; }
  if(b.dataset.sbiDl){ b.disabled = true;
    try{ const u = (await SB.urlsSignees([b.dataset.sbiDl], 120))[b.dataset.sbiDl]; const r = await fetch(u); if(!r.ok) throw new Error("Téléchargement impossible ("+r.status+")"); X().download(await r.blob(), b.dataset.nom); }
    catch(err){ echec(err); } finally { b.disabled = false; } return; }
}, true);

self.CRMI = { vue, blocChantier, blocPhotos, SB, chantierPour, apercu, boutonEnvoi, envoyerMaintenant, envois };
})();
