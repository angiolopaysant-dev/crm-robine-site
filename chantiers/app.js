/* Application « Chantiers » des installateurs ROBINE ÉNERGIES.
   - connexion avec l'identifiant donné par le bureau (compte Supabase, aucun lien avec le CRM) ;
   - liste des SEULS chantiers affectés (le cloisonnement est fait par la base : règles RLS) ;
   - fiche chantier : adresse + itinéraire, appel du client, accès, matériel, notes de pose ;
   - photos : compressées sur le téléphone, mises en file d'attente (IndexedDB) et envoyées dès que
     le réseau le permet ; un nouvel essai ne crée jamais de doublon (identifiant fixé ici).
   Aucune donnée de prix, devis ou aide n'existe dans la base : il n'y a rien à masquer ici. */
(function(){
"use strict";
const LOCALE = /^(localhost|127\.0\.0\.1)$/.test(location.hostname) && localStorage.getItem("crm-sb-local") === "1";
const SB_URL = LOCALE ? "http://127.0.0.1:54321" : "https://srnvgpdefddwxwbkadtj.supabase.co";
const SB_KEY = LOCALE ? (localStorage.getItem("crm-sb-local-key") || "") : "sb_publishable_OHrLBex-Cn_aRvgk6oO9EA_vsehQy9G"; // clé publique
const DOMAINE = "crm.robine.invalid";
const K_HEURES = "chantiers-heures", K_RAPPORTS = "chantiers-rapports", K_BROUILLON = "chantiers-brouillon-", K_VUS = "chantiers-vus", CACHE_DOCS = "docs-chantiers";
const K_SESSION = "chantiers-session", K_CACHE = "chantiers-cache", K_ID = "chantiers-identifiant", K_IOS = "chantiers-astuce-ios";
const TYPES = { airair:"PAC air/air", aireau:"PAC air/eau", bois:"Poêle à bois" };
const PHOTOS = [["avant","Avant"],["pendant","Pendant"],["apres","Après"],["anomalie","Problème"]];
const NOM_PHOTO = { ...Object.fromEntries(PHOTOS), avancement:"Avancement du jour", fin:"Installation terminée" };
const $ = id => document.getElementById(id);
const vue = $("vue");
const esc = s => String(s ?? "").replace(/[&<>"']/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const lsGet = (k, d) => { try{ const v = localStorage.getItem(k); return v == null ? d : JSON.parse(v); }catch(e){ return d; } };
const lsSet = (k, v) => { try{ localStorage.setItem(k, JSON.stringify(v)); }catch(e){} };
const aujourdhui = () => new Date().toLocaleDateString("sv-SE", { timeZone:"Europe/Paris" });
const jourTexte = d => d ? new Date(d + "T12:00:00").toLocaleDateString("fr-FR", { weekday:"long", day:"numeric", month:"long" }) : "";
const jourCourt = d => d ? new Date(d + "T12:00:00").toLocaleDateString("fr-FR", { weekday:"short", day:"2-digit", month:"2-digit" }) : "";
const heure = t => new Date(t).toLocaleTimeString("fr-FR", { hour:"2-digit", minute:"2-digit" });
const DEMI = { matin:"matin", "apres-midi":"après-midi" };
/* icônes (traits simples, dessinées ici : aucune ressource externe) */
const ICONES = {
  nav:'<path d="M3 11l18-8-8 18-2-8-8-2z"/>', tel:'<path d="M22 16.9v3a2 2 0 0 1-2.2 2 19.8 19.8 0 0 1-8.6-3.1 19.5 19.5 0 0 1-6-6A19.8 19.8 0 0 1 2.1 4.2 2 2 0 0 1 4.1 2h3a2 2 0 0 1 2 1.7c.1.9.4 1.8.7 2.7a2 2 0 0 1-.5 2.1L8 9.8a16 16 0 0 0 6 6l1.3-1.3a2 2 0 0 1 2.1-.4c.9.3 1.8.6 2.7.7a2 2 0 0 1 1.7 2z"/>',
  cam:'<path d="M23 19a2 2 0 0 1-2 2H3a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h4l2-3h6l2 3h4a2 2 0 0 1 2 2z"/><circle cx="12" cy="13" r="4"/>',
  doc:'<path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><path d="M14 2v6h6M8 13h8M8 17h8M8 9h2"/>',
  elec:'<path d="M13 2L3 14h9l-1 8 10-12h-9z"/>', schema:'<rect x="3" y="3" width="7" height="7" rx="1"/><rect x="14" y="14" width="7" height="7" rx="1"/><path d="M10 6.5h4a2 2 0 0 1 2 2V14"/>',
  horloge:'<circle cx="12" cy="12" r="10"/><path d="M12 6v6l4 2"/>', pin:'<path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z"/><circle cx="12" cy="10" r="3"/>',
  chev:'<path d="M9 18l6-6-6-6"/>', retour:'<path d="M15 18l-6-6 6-6"/>', gal:'<rect x="3" y="3" width="18" height="18" rx="2"/><circle cx="8.5" cy="8.5" r="1.5"/><path d="M21 15l-5-5L5 21"/>',
  ok:'<path d="M20 6L9 17l-5-5"/>', cal:'<rect x="3" y="4" width="18" height="18" rx="2"/><path d="M16 2v4M8 2v4M3 10h18"/>', alerte:'<path d="M10.3 3.9L1.8 18a2 2 0 0 0 1.7 3h17a2 2 0 0 0 1.7-3L13.7 3.9a2 2 0 0 0-3.4 0zM12 9v4M12 17h.01"/>',
  maj:'<path d="M23 4v6h-6M1 20v-6h6"/><path d="M3.5 9a9 9 0 0 1 14.9-3.4L23 10M1 14l4.6 4.4A9 9 0 0 0 20.5 15"/>'
};
const ic = n => '<svg class="i" viewBox="0 0 24 24" aria-hidden="true">' + (ICONES[n] || "") + '</svg>';

/* ---------- état ---------- */
const S = { session: lsGet(K_SESSION, null), cache: lsGet(K_CACHE, null), file: [], photos: new Map(), typePhoto: null, horsLigne: false, chargement: false };

/* ---------- réseau ---------- */
class HorsLigne extends Error { constructor(){ super("Pas de réseau pour l’instant."); } }
class ErreurHttp extends Error { constructor(statut, msg){ super(msg); this.statut = statut; } }
async function appel(url, opt, ms){
  const ac = new AbortController(), t = setTimeout(() => ac.abort(), ms || 20000);
  try{ return await fetch(url, Object.assign({ cache:"no-store" }, opt, { signal: ac.signal })); }
  catch(e){ throw new HorsLigne(); }
  finally{ clearTimeout(t); }
}
async function connexionAuth(grant, corps){
  const r = await appel(SB_URL + "/auth/v1/token?grant_type=" + grant, { method:"POST", headers:{ apikey:SB_KEY, "Content-Type":"application/json" }, body:JSON.stringify(corps) });
  const j = await r.json().catch(() => ({}));
  if(!r.ok){
    const m = JSON.stringify(j);
    throw new ErreurHttp(r.status, /banned/i.test(m) ? "Ce compte est désactivé. Appelle le bureau." : /invalid/i.test(m) ? "Identifiant ou mot de passe incorrect." : "Connexion impossible (" + r.status + "). Réessaie dans un instant.");
  }
  return { access_token:j.access_token, refresh_token:j.refresh_token, expires_at:Date.now() + (j.expires_in || 3600) * 1000, uid:j.user && j.user.id };
}
async function jeton(){
  const s = S.session; if(!s) throw new ErreurHttp(401, "Connexion nécessaire.");
  if(s.expires_at - Date.now() > 60000) return s.access_token;
  try{
    const n = await connexionAuth("refresh_token", { refresh_token: s.refresh_token });
    S.session = Object.assign({}, s, n); lsSet(K_SESSION, S.session); return n.access_token;
  }catch(e){
    if(e instanceof HorsLigne) throw e;
    finSession("Ta session est terminée (compte désactivé ou mot de passe changé). Reconnecte-toi ou appelle le bureau.");
    throw new ErreurHttp(401, "Session terminée.");
  }
}
async function rest(chemin, opt){
  opt = opt || {};
  const r = await appel(SB_URL + "/rest/v1/" + chemin, { method: opt.method || "GET",
    headers: Object.assign({ apikey:SB_KEY, Authorization:"Bearer " + await jeton(), "Content-Type":"application/json" }, opt.prefer ? { Prefer:opt.prefer } : {}),
    body: opt.body ? JSON.stringify(opt.body) : undefined });
  const t = await r.text(); let j = null; try{ j = t ? JSON.parse(t) : null; }catch(e){}
  if(!r.ok) throw new ErreurHttp(r.status, (j && (j.message || j.msg)) || ("Erreur " + r.status));
  return j;
}
async function urlsSignees(chemins){
  if(!chemins.length) return {};
  const r = await appel(SB_URL + "/storage/v1/object/sign/photos", { method:"POST", headers:{ apikey:SB_KEY, Authorization:"Bearer " + await jeton(), "Content-Type":"application/json" }, body:JSON.stringify({ expiresIn:3600, paths:chemins }) });
  if(!r.ok) throw new ErreurHttp(r.status, "Photos inaccessibles.");
  const out = {}; ((await r.json()) || []).forEach(x => { if(x.signedURL) out[x.path] = SB_URL + "/storage/v1" + x.signedURL; }); return out;
}

/* ---------- session ---------- */
function finSession(message){
  S.session = null; S.cache = null; S.photos.clear();
  localStorage.removeItem(K_SESSION); localStorage.removeItem(K_CACHE);
  S.messageConnexion = message || "";
  if(location.hash) history.replaceState(null, "", location.pathname);
  rendre();
}
async function seConnecter(identifiant, mdp){
  identifiant = String(identifiant || "").trim().toLowerCase();
  const s = await connexionAuth("password", { email: identifiant.includes("@") ? identifiant : identifiant + "@" + DOMAINE, password: mdp });
  S.session = s; lsSet(K_SESSION, s);
  const p = await rest("profiles?select=nom,role,equipe,actif&id=eq." + s.uid);
  if(!p[0] || !p[0].actif){ finSession("Ce compte n’est pas actif. Appelle le bureau."); throw new ErreurHttp(403, "Ce compte n’est pas actif. Appelle le bureau."); }
  S.session.profil = p[0]; lsSet(K_SESSION, S.session); lsSet(K_ID, identifiant);
}
async function seDeconnecter(){
  const n = S.file.length + rapportsFile().length + heuresFile().length;
  if(n && !confirm(n + " photo(s), heure(s) ou rapport(s) ne sont pas encore envoyés. Elles seront perdues si tu te déconnectes. Continuer ?")) return;
  if(!n && !confirm("Se déconnecter de l’application ?")) return;
  const s = S.session;
  if(s) appel(SB_URL + "/auth/v1/logout", { method:"POST", headers:{ apikey:SB_KEY, Authorization:"Bearer " + s.access_token } }).catch(() => {});
  await idb.vider().catch(() => {}); S.file = []; localStorage.removeItem(K_RAPPORTS); localStorage.removeItem(K_HEURES); localStorage.removeItem(K_VUS);
  if(self.caches) await caches.delete(CACHE_DOCS).catch(() => {});
  Object.keys(localStorage).filter(k => k.startsWith(K_BROUILLON)).forEach(k => localStorage.removeItem(k));
  finSession("");
}

/* ---------- chantiers ---------- */
const CHAMPS = "id,type,nature,urgence,technique,rapports(statut,resultat,maj_le,contenu),titre,client_nom,client_telephone,adresse,code_postal,ville,acces,notes_pose,date_debut,date_fin,demi_debut,demi_fin,statut,maj_le,chantier_materiel(ordre,reference,designation,quantite),photos(type,prise_le,cree_le),chantier_documents(id,type,titre,chemin,mime,taille),temps_chantier(jour,arrivee,depart,pause_min,minutes,commentaire,installateur_id)";
const FILTRE_PH = "photos.type=in.(avancement,fin)";   // seules les photos obligatoires servent au suivi
async function charger(){
  if(!S.session || S.chargement) return; S.chargement = true; majBarre();
  try{
    let liste, expires = 0;
    if(S.session.profil && S.session.profil.role === "staff"){
      liste = (await rest("chantiers?select=" + CHAMPS + "&" + FILTRE_PH + "&order=date_debut.asc.nullslast")).map(c => ({ c, arrivee:null }));
    } else {
      // La base note le premier accès et renvoie la fin d'accès (2 semaines) de chaque chantier.
      const acces = await rest("rpc/ouvrir_acces", { method:"POST", body:{} }) || [];
      const fins = new Map(acces.map(a => [a.chantier_id, a.fin_acces]));
      liste = (await rest("chantier_installateurs?select=chantier_id,date_debut,chantiers(" + CHAMPS + ")&chantiers." + FILTRE_PH + "&installateur_id=eq." + S.session.uid)).filter(a => a.chantiers).map(a => ({ c:a.chantiers, arrivee:a.date_debut, fin:fins.get(a.chantier_id) || null }));
      expires = acces.filter(a => a.fin_acces && new Date(a.fin_acces) <= new Date()).length;
    }
    liste.forEach(x => (x.c.chantier_materiel || []).sort((a, b) => a.ordre - b.ordre));
    const avant = S.cache && S.cache.uid === S.session.uid ? new Set((S.cache.liste || []).map(x => x.c.id)) : null;
    S.cache = { t: Date.now(), uid: S.session.uid, liste, expires }; lsSet(K_CACHE, S.cache); S.horsLigne = false;
    if(avant){ const nv = liste.filter(x => !avant.has(x.c.id)); if(nv.length) toast(nv.length > 1 ? nv.length + " nouvelles fiches reçues" : "Nouvelle fiche reçue : " + nv[0].c.client_nom); }
    else if(!lsGet(K_VUS, null)) lsSet(K_VUS, liste.map(x => x.c.id));   // première ouverture : rien n'est « nouveau »
    docsAJour(liste).catch(() => {});
  }catch(e){
    if(e instanceof HorsLigne) S.horsLigne = true;
    else if(e.statut !== 401) toast(e.message);
  }finally{ S.chargement = false; }
  rendre();
}
const TK = () => self.TECH;
const natureDe = c => c.nature && c.nature !== "pose" ? c.nature : "pose";
const libNature = c => natureDe(c) === "pose" ? (estMes() ? "Mise en service" : "") : TK().NATURES[c.nature];
const avecRapport = c => natureDe(c) !== "pose" || estMes() || (S.session && S.session.profil && S.session.profil.role === "staff");
const estMes = () => S.session && S.session.profil && S.session.profil.equipe === "mes";
/* Dates « pour moi » : la date d'arrivée propre à la personne (mise en service, renfort) prime. */
function mesDates(x){
  const c = x.c;
  if(x.arrivee) return { debut:x.arrivee, fin: estMes() ? x.arrivee : (c.date_fin && c.date_fin > x.arrivee ? c.date_fin : x.arrivee) };
  return { debut:c.date_debut, fin:c.date_fin || c.date_debut };
}
function quand(x){
  const c = x.c, d = mesDates(x);
  if(!d.debut) return "Date à fixer";
  const dd = d.debut === c.date_debut && c.demi_debut ? " " + DEMI[c.demi_debut] : "";
  if(!d.fin || d.fin === d.debut) return jourTexte(d.debut) + dd;
  return "Du " + jourTexte(d.debut) + dd + " au " + jourTexte(d.fin) + (d.fin === c.date_fin && c.demi_fin ? " " + DEMI[c.demi_fin] : "");
}
const villeDe = c => [c.code_postal, c.ville].filter(Boolean).join(" ");
const adresseDe = c => [c.adresse, villeDe(c)].filter(Boolean).join(", ");

/* ---------- photos : file d'attente (IndexedDB) ---------- */
const idb = {
  base: null,
  ouvrir(){ return this.base || (this.base = new Promise((ok, ko) => { const r = indexedDB.open("chantiers-robine", 1); r.onupgradeneeded = () => r.result.createObjectStore("file", { keyPath:"id" }); r.onsuccess = () => ok(r.result); r.onerror = () => ko(r.error); })); },
  async op(mode, fn){ const db = await this.ouvrir(); return new Promise((ok, ko) => { const tx = db.transaction("file", mode), st = tx.objectStore("file"); const r = fn(st); tx.oncomplete = () => ok(r && r.result); tx.onerror = () => ko(tx.error); tx.onabort = () => ko(tx.error || new Error("Stockage plein")); }); },
  tout(){ return this.op("readonly", st => st.getAll()); },
  mettre(o){ return this.op("readwrite", st => st.put(o)); },
  retirer(id){ return this.op("readwrite", st => st.delete(id)); },
  vider(){ return this.op("readwrite", st => st.clear()); },
};
const uuid = () => crypto.randomUUID ? crypto.randomUUID() : "10000000-1000-4000-8000-100000000000".replace(/[018]/g, c => (c ^ crypto.getRandomValues(new Uint8Array(1))[0] & 15 >> c / 4).toString(16));
async function compresser(fichier){
  let img;
  try{ img = await createImageBitmap(fichier, { imageOrientation:"from-image" }); }
  catch(e){ img = await new Promise((ok, ko) => { const i = new Image(); i.onload = () => ok(i); i.onerror = () => ko(new Error("Cette image ne peut pas être lue.")); i.src = URL.createObjectURL(fichier); }); }
  const k = Math.min(1, 1600 / Math.max(img.width, img.height)), w = Math.round(img.width * k), h = Math.round(img.height * k);
  const cv = document.createElement("canvas"); cv.width = w; cv.height = h; cv.getContext("2d").drawImage(img, 0, 0, w, h);
  if(img.close) img.close();
  let blob;
  for(const q of [0.78, 0.66, 0.55, 0.45]){ blob = await new Promise(ok => cv.toBlob(ok, "image/jpeg", q)); if(blob && blob.size <= 450000) break; }
  if(!blob) throw new Error("La photo n’a pas pu être préparée.");
  return { blob, largeur:w, hauteur:h };
}
async function ajouterPhotos(fichiers, chantierId, type, commentaire){
  let n = 0;
  for(const f of fichiers){
    try{
      const { blob, largeur, hauteur } = await compresser(f);
      const prise = f.lastModified && Math.abs(Date.now() - f.lastModified) < 400 * 864e5 ? new Date(f.lastModified) : new Date();
      await idb.mettre({ id:uuid(), uid:S.session.uid, chantier_id:chantierId, type, commentaire:(commentaire || "").trim().slice(0, 500) || null, prise_le:prise.toISOString(), taille:blob.size, largeur, hauteur, blob, ajoutee:Date.now(), essais:0, erreur:null });
      n++;
    }catch(e){ toast(e.message || "Photo non enregistrée"); }
  }
  await relireFile();
  if(n) toast((n > 1 ? n + " photos enregistrées" : "Photo enregistrée") + (navigator.onLine ? " : envoi en cours" : " sur le téléphone : envoi dès que le réseau revient"));
  viderFile();
}
function noterEnvoyee(p){
  if(p.type !== "avancement" && p.type !== "fin" || !S.cache) return;
  const x = (S.cache.liste || []).find(y => y.c.id === p.chantier_id); if(!x) return;
  (x.c.photos = x.c.photos || []).push({ type:p.type, prise_le:p.prise_le }); lsSet(K_CACHE, S.cache);
}
async function relireFile(){ try{ S.file = (await idb.tout()).sort((a, b) => a.ajoutee - b.ajoutee); }catch(e){ S.file = []; } majBarre(); }
let envoiEnCours = false, relance = 0;
async function envoyerUne(p){
  const chemin = p.chantier_id + "/" + p.id + ".jpg";
  let r = await appel(SB_URL + "/storage/v1/object/photos/" + chemin, { method:"POST", headers:{ apikey:SB_KEY, Authorization:"Bearer " + await jeton(), "Content-Type":"image/jpeg", "x-upsert":"false", "cache-control":"max-age=60" }, body:p.blob }, 90000);
  if(!r.ok){ const t = await r.text(); if(!(r.status === 409 || /duplicate|already exists/i.test(t))) throw new ErreurHttp(r.status, /row-level|unauthorized|403/i.test(t) ? "refus" : "Envoi refusé (" + r.status + ")"); }
  try{
    await rest("photos", { method:"POST", prefer:"return=minimal", body:{ id:p.id, chantier_id:p.chantier_id, chemin, type:p.type, commentaire:p.commentaire, prise_le:p.prise_le, taille:p.taille, largeur:p.largeur, hauteur:p.hauteur } });
  }catch(e){ if(e.statut !== 409) throw e; }  // déjà enregistrée lors d'un essai précédent
}
async function viderFile(){
  if(envoiEnCours || !S.session) return; envoiEnCours = true; clearTimeout(relance);
  let envoyees = 0, coupure = false;
  try{
    await envoyerHeures().catch(e => { if(e instanceof HorsLigne || e.statut === 401) coupure = true; });
    await envoyerRapports().catch(e => { if(e instanceof HorsLigne || e.statut === 401) coupure = true; });
    await relireFile();
    for(const p of S.file.filter(x => !x.erreur && x.uid === S.session.uid)){
      majBarre(true);
      try{ await envoyerUne(p); await idb.retirer(p.id); envoyees++; S.photos.delete(p.chantier_id); noterEnvoyee(p); }
      catch(e){
        if(e instanceof HorsLigne){ coupure = true; break; }
        if(e.statut === 401){ coupure = true; break; }
        p.essais++;
        if(e.statut === 403 || e.message === "refus" || p.essais >= 6) p.erreur = e.statut === 403 || e.message === "refus" ? "Ce chantier ne t’est plus affecté : photo gardée sur le téléphone." : "Envoi impossible après plusieurs essais.";
        await idb.mettre(p).catch(() => {});
      }
    }
  }finally{
    envoiEnCours = false; await relireFile();
    if(envoyees) toast(envoyees > 1 ? envoyees + " photos envoyées" : "Photo envoyée");
    if(S.session && (rapportsFile().length || heuresFile().length || S.file.some(x => !x.erreur && x.uid === S.session.uid))) relance = setTimeout(viderFile, coupure ? 30000 : 10000);
    if(envoyees && location.hash.startsWith("#c-")) rendre();
  }
}

/* ---------- interface ---------- */
let toastT = 0;
function toast(m){ const t = $("toast"); t.textContent = m; t.hidden = false; clearTimeout(toastT); toastT = setTimeout(() => t.hidden = true, 3500); }
function majBarre(envoi){
  const b = $("barre"); if(!b) return;
  const att = S.file.filter(x => !x.erreur).length + rapportsFile().length + heuresFile().length, err = S.file.length - S.file.filter(x => !x.erreur).length;
  if(!S.session){ b.hidden = true; return; }
  if(att){ b.hidden = false; b.className = "barre attente"; b.textContent = (envoiEnCours || envoi ? "Envoi en cours… " : "") + att + (att > 1 ? " envois en attente" : " envoi en attente") + (S.horsLigne || !navigator.onLine ? (att > 1 ? " : ils partiront" : " : il partira") + " dès que le réseau revient" : ""); }
  else if(err){ b.hidden = false; b.className = "barre erreur"; b.textContent = err + (err > 1 ? " photos non envoyées" : " photo non envoyée") + " : ouvre le chantier pour les voir"; }
  else if(S.horsLigne){ b.hidden = false; b.className = "barre horsligne"; b.textContent = "Hors connexion : affichage des dernières informations reçues" + (S.cache ? " (" + heure(S.cache.t) + ")" : ""); }
  else b.hidden = true;
}
function rendre(){
  majBarre();
  if(!S.session) return ecranConnexion();
  const h = location.hash;
  if(h.startsWith("#c-")) return ecranChantier(decodeURIComponent(h.slice(3)));
  if(h.startsWith("#r-")) return ecranRapport(decodeURIComponent(h.slice(3)));
  ecranListe();
}
function entete(retour){
  const p = S.session && S.session.profil;
  return '<header class="haut">'+(retour?'<a class="retour" href="#">'+ic("retour")+'Mes chantiers</a>':'<span class="marque"><i>R</i>ROBINE ÉNERGIES</span>')+(p&&!retour?'<span class="qui">'+esc(p.nom)+'</span>':'')+'</header>';
}
function ecranConnexion(){
  document.title = "Chantiers · ROBINE ÉNERGIES";
  vue.innerHTML = '<header class="haut"><span class="marque"><i>R</i>ROBINE ÉNERGIES</span></header><main class="connexion">'+
    '<h1>Mes chantiers</h1><p class="aide">Connecte-toi avec l’identifiant et le mot de passe donnés par le bureau.</p>'+
    (S.messageConnexion?'<p class="alerte">'+esc(S.messageConnexion)+'</p>':'')+
    '<form id="f-cx" autocomplete="on"><label>Identifiant<input id="cx-id" name="username" autocomplete="username" autocapitalize="none" autocorrect="off" spellcheck="false" required value="'+esc(lsGet(K_ID, ""))+'"></label>'+
    '<label>Mot de passe<span class="mdp"><input id="cx-pw" name="password" type="password" autocomplete="current-password" autocapitalize="none" autocorrect="off" spellcheck="false" required><button type="button" id="cx-voir" class="petit">Afficher</button></span></label>'+
    '<p class="alerte" id="cx-err" hidden></p><button class="gros" id="cx-go" type="submit">Se connecter</button></form>'+
    '<p class="aide">Mot de passe oublié ou perdu : appelle le bureau, on t’en donne un nouveau.</p></main>';
  $("cx-voir").onclick = () => { const i = $("cx-pw"); i.type = i.type === "password" ? "text" : "password"; $("cx-voir").textContent = i.type === "password" ? "Afficher" : "Masquer"; };
  $("f-cx").onsubmit = async e => {
    e.preventDefault(); const b = $("cx-go"), er = $("cx-err"); b.disabled = true; b.textContent = "Connexion…"; er.hidden = true;
    try{ await seConnecter($("cx-id").value, $("cx-pw").value); S.messageConnexion = ""; rendre(); charger(); relireFile().then(viderFile); }
    catch(x){ er.hidden = false; er.textContent = x instanceof HorsLigne ? "Pas de réseau : la première connexion a besoin d’internet." : x.message; b.disabled = false; b.textContent = "Se connecter"; }
  };
}
const accessible = x => !x.fin || new Date(x.fin) > new Date();
function groupes(){
  const auj = aujourdhui(), liste = ((S.cache && S.cache.uid === S.session.uid ? S.cache.liste : []) || []).filter(accessible);
  const g = { jour:[], avenir:[], sansdate:[], passes:[] };
  liste.forEach(x => { const d = mesDates(x); if(!d.debut) g.sansdate.push(x); else if(d.fin < auj) g.passes.push(x); else if(d.debut > auj) g.avenir.push(x); else g.jour.push(x); });
  const cle = x => mesDates(x).debut || "";
  g.jour.sort((a, b) => cle(a).localeCompare(cle(b))); g.avenir.sort((a, b) => cle(a).localeCompare(cle(b))); g.passes.sort((a, b) => cle(b).localeCompare(cle(a)));
  return g;
}
const estNouveau = id => { const v = lsGet(K_VUS, null); return Array.isArray(v) && !v.includes(id); };
function carte(x){
  const c = x.c, enAttente = S.file.filter(p => p.chantier_id === c.id).length, d = mesDates(x);
  const nat = libNature(c), rap = rapportDe(c);
  return '<a class="carte '+esc(c.type)+(natureDe(c)!=="pose"?' int '+esc(c.nature):'')+'" href="#c-'+encodeURIComponent(c.id)+'">'+(nat?'<span class="badge '+esc(natureDe(c))+'">'+esc(nat)+'</span>':'')+(c.urgence==="urgente"?'<span class="badge urgent">Urgent</span>':'')+(estNouveau(c.id)?'<span class="badge nouveau">Nouveau</span>':'')+'<span class="c-date">'+esc(d.debut?jourCourt(d.debut)+(d.fin&&d.fin!==d.debut?' → '+jourCourt(d.fin):''):'Date à fixer')+'</span>'+
    '<b class="c-nom">'+esc(c.client_nom)+'</b><span class="c-lieu">'+ic("pin")+esc(villeDe(c)||"Adresse à compléter")+'</span>'+
    '<span class="c-type"><i class="pastille '+esc(c.type)+'"></i>'+esc(TYPES[c.type]||"")+(c.titre?' · '+esc(c.titre):'')+'</span>'+
    (enAttente?'<span class="c-att">'+enAttente+' photo(s) à envoyer</span>':'')+pucesSuivi(suiviPose(x))+pucesHeures(suiviH(x))+(avecRapport(c)?'<span class="c-rap '+(rap&&rap.statut==="termine"?"ok":"")+'">'+(rapportEnAttente(c.id)?"Rapport à envoyer":rap?(rap.statut==="termine"?"Rapport envoyé":"Rapport commencé"):"Rapport à faire")+'</span>':'')+'<span class="c-fl">'+ic("chev")+'</span></a>';
}
function ecranListe(){
  document.title = "Mes chantiers · ROBINE ÉNERGIES";
  const g = groupes(), staff = S.session.profil && S.session.profil.role === "staff";
  const bloc = (titre, l, ouvert) => l.length ? '<section><h2>'+titre+' <small>'+l.length+'</small></h2>'+l.map(carte).join("")+'</section>' : (ouvert ? '<section><h2>'+titre+'</h2><p class="vide">Aucun chantier aujourd’hui.</p></section>' : "");
  const vide = !S.cache ? '<p class="vide">'+(S.chargement?'Chargement de tes chantiers…':'Pas encore de données : il faut du réseau pour la première ouverture.')+'</p>'
    : (!g.jour.length && !g.avenir.length && !g.sansdate.length && !g.passes.length) ? '<p class="vide">Aucun chantier ne t’est affecté pour l’instant. Le bureau t’ajoute depuis le planning.</p>' : "";
  vue.innerHTML = entete(false)+'<main class="liste">'+(staff?'<p class="info">Vue du personnel : tous les chantiers publiés.</p>':'')+
    rappelJour(g.jour)+(estMes()?'<p class="info">Technicien : mises en service, SAV, dépannages et entretiens.</p>':'')+
    '<button class="moyen" id="maj">'+ic("maj")+(S.chargement?'Mise à jour…':'Actualiser')+'</button>'+(S.cache?'<p class="maj">Mis à jour à '+heure(S.cache.t)+'</p>':'')+
    vide+(S.cache&&vide===""?bloc("Aujourd’hui", g.jour, true)+bloc("À venir", g.avenir)+bloc("Date à fixer", g.sansdate)+
    (g.passes.length?'<details class="passes"><summary>Chantiers passés ('+g.passes.length+')</summary>'+g.passes.map(carte).join("")+'</details>':''):'')+
    (S.cache&&S.cache.expires?'<p class="maj">'+(S.cache.expires>1?S.cache.expires+' chantiers terminés ne sont':'1 chantier terminé n’est')+' plus accessible'+(S.cache.expires>1?'s':'')+' (2 semaines après le premier accès). Besoin d’y revenir : demande au bureau.</p>':'')+
    astuceInstall()+'<button class="lien" id="deco">Se déconnecter</button></main>';
  $("maj").onclick = charger; $("deco").onclick = seDeconnecter;
  const ia = $("installer"); if(ia) ia.onclick = async () => { const p = S.invite; S.invite = null; if(p){ p.prompt(); await p.userChoice.catch(() => {}); } rendre(); };
  const fi = $("ios-ok"); if(fi) fi.onclick = () => { lsSet(K_IOS, 1); rendre(); };
}
function rappelJour(l){
  const soir = new Date().getHours() >= 15, debut = soir ? "Avant de partir : " : "Ce soir avant de partir : ";
  return l.map(x => {
    const s = suiviPose(x), h = suiviH(x), manque = [];
    if(s && s.aujourdhui){
      if(s.finAttendue){ if(!s.finOk) manque.push("photos de l’installation terminée (" + s.nbFin + " / " + s.FIN_MIN + ")"); }
      else if(s.aujourdhui.etat !== "ok") manque.push("photo de l’avancement");
    }
    if(h && h.aujourdhui && h.aujourdhui.etat !== "ok") manque.push("tes heures du jour");
    if(h && h.manquants.length) manque.push(pluriel(h.manquants.length, "jour") + " sans heures");
    if(!manque.length) return "";
    return '<a class="rappel'+(soir?' soir':'')+'" href="#c-'+encodeURIComponent(x.c.id)+'">'+ic(soir?"alerte":"horloge")+'<span>'+debut+esc(manque.length > 1 ? manque.slice(0, -1).join(", ") + " et " + manque[manque.length - 1] : manque[0])+' · '+esc(x.c.client_nom)+'</span></a>';
  }).join("");
}
function astuceInstall(){
  if(matchMedia("(display-mode: standalone)").matches || navigator.standalone) return "";
  if(S.invite) return '<button class="moyen" id="installer">Installer l’application sur le téléphone</button>';
  if(/iphone|ipad|ipod/i.test(navigator.userAgent) && !lsGet(K_IOS, 0)) return '<div class="info">Pour l’avoir comme une application : touche <b>Partager</b> (carré avec une flèche), puis <b>Sur l’écran d’accueil</b>. <button class="petit" id="ios-ok">Compris</button></div>';
  return "";
}
/* ---------- dossier de chantier : documents donnés par le bureau, gardés sur le téléphone ---------- */
const TYPES_DOC = { fiche_pose:"Fiche installateur", fiche_elec:"Fiche électricité", schema:"Schéma de principe", plan:"Plan" };
const docsDe = c => { const ordre = estMes() ? ["fiche_elec","schema","fiche_pose","plan"] : ["fiche_pose","schema","fiche_elec","plan"];
  return (c.chantier_documents || []).slice().sort((a, b) => ordre.indexOf(a.type) - ordre.indexOf(b.type)); };
/* Rangés sous chantiers/doc/<chemin> : le service worker les sert depuis ce cache, même sans réseau. */
const cleDoc = chemin => new URL("doc/" + chemin, location.href).href;
async function docLocal(chemin){ if(!self.caches) return null; const r = await (await caches.open(CACHE_DOCS)).match(cleDoc(chemin)); return r ? r.blob() : null; }
async function telechargerDoc(d){
  const r = await appel(SB_URL + "/storage/v1/object/documents/" + d.chemin, { headers:{ apikey:SB_KEY, Authorization:"Bearer " + await jeton() } }, 90000);
  if(!r.ok) throw new ErreurHttp(r.status, "Document inaccessible.");
  const b = await r.blob();
  if(self.caches) await (await caches.open(CACHE_DOCS)).put(cleDoc(d.chemin), new Response(b, { headers:{ "Content-Type":d.mime } }));
  return b;
}
/* Garde sur le téléphone les documents des chantiers en cours et à venir ; efface ceux qui ne sont plus accessibles. */
async function docsAJour(liste){
  if(!self.caches) return;
  const cache = await caches.open(CACHE_DOCS), auj = aujourdhui(), ok = liste.filter(accessible);
  for(const x of ok){
    const d = mesDates(x); if(d.fin && d.fin < auj) continue;
    for(const doc of x.c.chantier_documents || []) if(!(await cache.match(cleDoc(doc.chemin)))) await telechargerDoc(doc).catch(() => {});
  }
  const gardes = new Set(ok.flatMap(x => (x.c.chantier_documents || []).map(doc => cleDoc(doc.chemin))));
  for(const req of await cache.keys()) if(!gardes.has(req.url)) await cache.delete(req);
}
const ICONE_DOC = { fiche_pose:"doc", fiche_elec:"elec", schema:"schema", plan:"doc" };
function blocDocuments(c){
  const l = docsDe(c);
  if(!l.length) return natureDe(c) === "pose" ? '<div class="bloc docs docs-vide"><small>'+ic("doc")+'Dossier de chantier</small><p>Pas encore donné par le bureau. Il arrive ici tout seul (fiche installateur, fiche électricité, schéma) dès que le chargé d’affaires l’envoie.</p></div>' : "";
  return '<div class="bloc docs"><small>'+ic("doc")+'Dossier de chantier</small>'+l.map(d => '<a class="gros doc '+esc(d.type)+'" data-doc="'+esc(d.id)+'" target="_blank" rel="noopener" aria-disabled="true">'+ic(ICONE_DOC[d.type] || "doc")+'<span>'+esc(TYPES_DOC[d.type] || d.titre)+'<i>préparation…</i></span></a>').join("")+'</div>';
}
async function lierDocuments(c){
  for(const d of docsDe(c)){
    const a = vue.querySelector('[data-doc="'+d.id+'"]'); if(!a) continue;
    const etat = t => { const i = a.querySelector("i"); if(i) i.textContent = t; };
    try{
      let b = await docLocal(d.chemin);
      if(!b){ etat("téléchargement…"); b = await telechargerDoc(d); }
      a.href = navigator.serviceWorker && navigator.serviceWorker.controller ? "doc/" + d.chemin : URL.createObjectURL(b); a.removeAttribute("aria-disabled"); etat("ouvrir · disponible sans réseau");
    }catch(e){ etat(e instanceof HorsLigne ? "pas encore sur le téléphone : il faut du réseau une fois" : e.message); }
  }
}

/* ---------- photos obligatoires (chantiers de pose) ---------- */
function suiviPose(x){
  const c = x.c; if(natureDe(c) !== "pose" || estMes() || !TK().suiviPhotos) return null;
  const d = mesDates(x), ph = [...(c.photos || []), ...S.file.filter(p => p.chantier_id === c.id && !p.erreur)];
  return TK().suiviPhotos(d.debut, d.fin, ph, aujourdhui());
}
const pluriel = (n, m) => n + " " + m + (n > 1 ? "s" : "");
function pucesSuivi(s){
  if(!s) return "";
  let h = "";
  if(s.aujourdhui && !s.finAttendue) h += s.aujourdhui.etat === "ok" ? '<span class="c-ph ok">Photo du jour ✓</span>' : '<span class="c-ph">Photo d’avancement à prendre</span>';
  if(s.finAttendue) h += s.finOk ? '<span class="c-ph ok">Photos de fin ✓</span>' : '<span class="c-ph">Photos de fin : '+s.nbFin+' / '+s.FIN_MIN+'</span>';
  if(s.manquants.length) h += '<span class="c-ph manque">'+pluriel(s.manquants.length, "jour")+' sans photo</span>';
  return h;
}
function blocObligatoires(x, s){
  if(!s) return "";
  const btn = (type, texte, cls) => '<label class="gros photo '+(cls||"")+'">'+ic("cam")+texte+'<input type="file" accept="image/*" capture="environment" data-oblig="'+type+'" hidden></label>';
  const gal = type => '<label class="lien">'+ic("gal")+'ou depuis la galerie<input type="file" accept="image/*" multiple data-oblig="'+type+'" hidden></label>';
  let h = s.aujourdhui || s.finAttendue ? '<div class="etape'+(s.aujourdhui && !s.finAttendue ? (s.aujourdhui.etat === "ok" ? " ok" : "") : s.finOk ? " ok" : "")+'"><b>1</b>Photo'+(s.finAttendue ? "s de fin" : " du jour")+'</div>' : "";
  if(s.aujourdhui && !s.finAttendue){
    h += s.aujourdhui.etat === "ok" ? '<p class="oblig-ok">Photo d’avancement du jour prise ✓</p>'
      : '<p class="oblig-a">Avant de partir ce soir : prends une photo de l’avancement du chantier.</p>';
    h += btn("avancement", s.aujourdhui.etat === "ok" ? "Ajouter une photo d’avancement" : "Photo d’avancement du jour", s.aujourdhui.etat === "ok" ? "second" : "");
  }
  if(s.finAttendue){
    h += s.finOk ? '<p class="oblig-ok">Installation terminée : '+pluriel(s.nbFin, "photo")+' ✓ — chantier clôturé côté photos.</p>'
      : '<p class="oblig-a">Fin de chantier : '+s.FIN_MIN+' photos minimum de l’installation terminée pour clôturer ('+s.nbFin+' / '+s.FIN_MIN+').</p><p class="oblig-aide">Vue d’ensemble, unité extérieure, partie intérieure (module, ballon ou poêle), raccordements.</p>';
    h += btn("fin", s.finOk ? "Ajouter une photo de fin" : "Photo de l’installation terminée", s.finOk ? "second" : "") + gal("fin");
  } else {
    h += '<details class="oblig-tot"><summary>Chantier terminé plus tôt que prévu ?</summary>'+btn("fin", "Photo de l’installation terminée", "second")+gal("fin")+'</details>';
  }
  if(s.jours.length > 1 || s.manquants.length)
    h += '<ul class="jours">'+s.jours.map(j => '<li class="'+j.etat+'">'+esc(jourCourt(j.jour))+' <b>'+(j.etat === "ok" ? "✓" : j.etat === "manque" ? "manque" : "à faire")+'</b></li>').join("")+'</ul>'+
      (s.manquants.length ? '<p class="oblig-aide">Photo oubliée un jour ? Ajoute-la depuis la galerie : elle compte pour le jour où elle a été prise.</p><label class="moyen">'+ic("gal")+'Ajouter une photo oubliée<input type="file" accept="image/*" multiple data-oblig="avancement" hidden></label>' : "");
  return h;
}
function typeParDefaut(x){ const d = mesDates(x), auj = aujourdhui(); return d.debut && auj < d.debut ? "avant" : d.fin && auj > d.fin ? "apres" : "pendant"; }
function ecranChantier(id){
  const x = ((S.cache && S.cache.liste) || []).filter(accessible).find(y => y.c.id === id);
  if(!x){ vue.innerHTML = entete(true)+'<main><p class="vide">'+(S.chargement?'Chargement…':'Ce chantier n’est plus dans ta liste.')+'</p></main>'; return; }
  const c = x.c, adr = adresseDe(c), tel = String(c.client_telephone || "").replace(/[^\d+]/g, "");
  document.title = c.client_nom + " · Chantiers";
  { const vus = lsGet(K_VUS, []) || []; if(!vus.includes(id)){ vus.push(id); lsSet(K_VUS, vus.slice(-500)); } }
  if(!S.typePhoto || S.typePhoto.id !== id) S.typePhoto = { id, type:typeParDefaut(x) };
  const enAttente = S.file.filter(p => p.chantier_id === id);
  vue.innerHTML = entete(true)+'<main class="fiche">'+
    '<p class="f-type"><i class="pastille '+esc(c.type)+'"></i>'+esc(TYPES[c.type]||"")+(c.titre?' · '+esc(c.titre):'')+(c.statut==="termine"&&!estMes()?' · <b>terminé</b>':'')+'</p>'+
    (libNature(c)?'<p class="f-nat"><span class="badge '+esc(natureDe(c))+'">'+esc(libNature(c))+'</span>'+(c.urgence==="urgente"?'<span class="badge urgent">Urgent</span>':'')+'</p>':'')+
    '<h1>'+esc(c.client_nom)+'</h1><p class="f-quand">'+ic("cal")+esc(quand(x))+'</p>'+blocJournee(x)+blocDocuments(c)+
    '<div class="bloc"><small>'+ic("pin")+'Adresse</small><p class="grand">'+(adr?esc(adr):'<i>Adresse non renseignée : demande au bureau.</i>')+'</p>'+
      (adr?'<a class="gros" href="https://www.google.com/maps/dir/?api=1&amp;destination='+encodeURIComponent(adr)+'" target="_blank" rel="noopener">'+ic("nav")+'Itinéraire</a><a class="lien" href="https://waze.com/ul?navigate=yes&amp;q='+encodeURIComponent(adr)+'" target="_blank" rel="noopener">Ouvrir dans Waze</a>':'')+'</div>'+
    '<div class="bloc"><small>'+ic("tel")+'Client</small><p class="grand">'+esc(c.client_nom)+'</p>'+(tel?'<a class="gros vert" href="tel:'+esc(tel)+'">'+ic("tel")+'Appeler · '+esc(c.client_telephone)+'</a>':'<p><i>Téléphone non renseigné.</i></p>')+'</div>'+
    (c.technique?'<div class="bloc tech">'+TK().ficheHtml(c.technique, natureDe(c))+'</div>':'')+
    (avecRapport(c)?blocRapport(c):'')+
    (c.acces?'<div class="bloc"><small>Accès et consignes</small><p class="texte">'+esc(c.acces)+'</p></div>':'')+
    ((c.chantier_materiel||[]).length?'<div class="bloc"><small>Matériel à installer</small><ul class="mat">'+c.chantier_materiel.map(m=>'<li><b>'+esc(Number(m.quantite)%1?m.quantite:Number(m.quantite))+' ×</b> '+esc(m.designation)+(m.reference?'<span class="ref">'+esc(m.reference)+'</span>':'')+'</li>').join("")+'</ul></div>':'')+
    (c.notes_pose?'<div class="bloc"><small>Notes de pose</small><p class="texte">'+esc(c.notes_pose)+'</p></div>':'')+
    '<section class="photos"><h2>Photos</h2>'+
      '<div class="types" role="radiogroup" aria-label="Type de photo">'+PHOTOS.map(([k,l])=>'<button role="radio" aria-checked="'+(S.typePhoto.type===k)+'" data-type="'+k+'" class="'+k+'">'+l+'</button>').join("")+'</div>'+
      '<label class="gros photo">'+ic("cam")+'Prendre une photo<input type="file" accept="image/*" capture="environment" id="ph-cam" hidden></label>'+
      '<label class="moyen">'+ic("gal")+'Ajouter depuis la galerie<input type="file" accept="image/*" multiple id="ph-gal" hidden></label>'+
      '<label class="com">Commentaire (facultatif, pour la prochaine photo)<textarea id="ph-com" rows="2" maxlength="500" placeholder="Ex. fuite au raccord, mur fissuré…"></textarea></label>'+
      (enAttente.length?'<div class="attente"><h3>Sur le téléphone, en attente d’envoi</h3><div class="grille">'+enAttente.map(p=>'<figure><img data-local="'+esc(p.id)+'" alt=""><figcaption><b class="t '+esc(p.type)+'">'+esc(NOM_PHOTO[p.type])+'</b>'+(p.erreur?'<span class="err">'+esc(p.erreur)+'</span><button class="petit" data-garder="'+esc(p.id)+'">Enregistrer sur le téléphone</button><button class="petit" data-oublier="'+esc(p.id)+'">Supprimer</button>':'<span>en attente</span>')+'</figcaption></figure>').join("")+'</div></div>':'')+
      '<div id="ph-liste" class="grille"></div></section>'+(x.fin?'<p class="maj">Fiche accessible jusqu’au '+esc(new Date(new Date(x.fin).getTime() - 1).toLocaleDateString("fr-FR", { weekday:"long", day:"numeric", month:"long", timeZone:"Europe/Paris" }))+' inclus.</p>':'')+'</main>';
  document.querySelectorAll("[data-type]").forEach(b => b.onclick = () => { S.typePhoto.type = b.dataset.type; document.querySelectorAll("[data-type]").forEach(y => y.setAttribute("aria-checked", y === b)); });
  const prendre = async (inp) => { const fs = [...inp.files]; inp.value = ""; if(!fs.length) return; const com = $("ph-com").value; $("ph-com").value = ""; await ajouterPhotos(fs, id, S.typePhoto.type, com); rendre(); };
  $("ph-cam").onchange = e => prendre(e.target); $("ph-gal").onchange = e => prendre(e.target);
  vue.querySelectorAll("[data-oblig]").forEach(inp => inp.onchange = async () => { const fs = [...inp.files]; inp.value = ""; if(!fs.length) return; await ajouterPhotos(fs, id, inp.dataset.oblig, null); rendre(); });
  enAttente.forEach(p => { const im = vue.querySelector('[data-local="'+p.id+'"]'); if(im){ im.src = URL.createObjectURL(p.blob); im.onload = () => URL.revokeObjectURL(im.src); } });
  vue.querySelectorAll("[data-garder]").forEach(b => b.onclick = () => { const p = S.file.find(q => q.id === b.dataset.garder); if(!p) return; const a = document.createElement("a"); a.href = URL.createObjectURL(p.blob); a.download = (c.client_nom + " " + p.prise_le.slice(0,10) + " " + p.type + ".jpg").replace(/[\\/:*?"<>|]/g, " "); document.body.append(a); a.click(); a.remove(); });
  vue.querySelectorAll("[data-oublier]").forEach(b => b.onclick = async () => { if(!confirm("Supprimer cette photo du téléphone ? Elle n’a pas été envoyée.")) return; await idb.retirer(b.dataset.oublier); await relireFile(); rendre(); });
  lierHeures(x);
  photosChantier(id); lierDocuments(c);
}
async function photosChantier(id){
  const el = $("ph-liste"); if(!el) return;
  const ex = S.photos.get(id);
  const dessiner = r => { if(!$("ph-liste")) return; $("ph-liste").innerHTML = r.liste.length ? r.liste.map(p => '<figure><a href="'+esc(r.urls[p.chemin]||"#")+'" target="_blank" rel="noopener"><img src="'+esc(r.urls[p.chemin]||"")+'" alt="" loading="lazy"></a><figcaption><b class="t '+esc(p.type)+'">'+esc(NOM_PHOTO[p.type]||p.type)+'</b>'+esc(jourCourt(String(p.prise_le||p.cree_le).slice(0,10)))+(p.commentaire?'<span>'+esc(p.commentaire)+'</span>':'')+'</figcaption></figure>').join("") : '<p class="vide">Aucune photo envoyée pour ce chantier.</p>'; };
  if(ex && Date.now() - ex.t < 50 * 60000) return dessiner(ex);
  el.innerHTML = '<p class="vide">Chargement des photos…</p>';
  try{
    const liste = await rest("photos?select=id,chemin,type,commentaire,prise_le,cree_le&chantier_id=eq." + id + "&order=cree_le.desc&limit=60");
    const r = { liste, urls: await urlsSignees(liste.map(p => p.chemin)), t: Date.now() };
    S.photos.set(id, r); dessiner(r);
  }catch(e){ if($("ph-liste")) $("ph-liste").innerHTML = '<p class="vide">'+(e instanceof HorsLigne ? "Photos déjà envoyées : visibles quand le réseau revient." : esc(e.message))+'</p>'; }
}

/* ---------- heures passées sur le chantier (déboursé) ----------
   Saisie chaque soir : arrivée, départ, pause. Gardée sur le téléphone puis envoyée (même sans réseau sur place).
   Un seul relevé par personne et par jour : un nouvel envoi remplace le précédent. */
const PAUSES = [[0,"0"],[30,"30 min"],[45,"45 min"],[60,"1 h"],[90,"1 h 30"]];
const heuresFile = () => (lsGet(K_HEURES, []) || []).filter(q => S.session && q.uid === S.session.uid);
const mesHeures = c => {
  const uid = S.session && S.session.uid, l = (c.temps_chantier || []).filter(h => h.installateur_id === uid).map(h => Object.assign({}, h, { arrivee:String(h.arrivee).slice(0,5), depart:String(h.depart).slice(0,5) }));
  for(const q of heuresFile().filter(q => q.chantier_id === c.id)){ const i = l.findIndex(h => h.jour === q.jour); const v = Object.assign({ attente:true }, q); if(i >= 0) l[i] = v; else l.push(v); }
  return l;
};
function suiviH(x){
  const c = x.c; if(natureDe(c) !== "pose" || estMes() || !S.session || (S.session.profil && S.session.profil.role === "staff") || !TK().suiviHeures) return null;
  const d = mesDates(x); return TK().suiviHeures(d.debut, d.fin, mesHeures(c), aujourdhui());
}
function pucesHeures(h){
  if(!h) return "";
  let s = "";
  if(h.aujourdhui) s += h.aujourdhui.etat === "ok" ? '<span class="c-ph ok">'+ic("horloge")+'Heures ✓ '+esc(TK().hm(h.aujourdhui.h.minutes || TK().dureeMin(h.aujourdhui.h.arrivee, h.aujourdhui.h.depart, h.aujourdhui.h.pause_min) || 0))+'</span>' : '<span class="c-ph">'+ic("horloge")+'Heures du jour à noter</span>';
  if(h.manquants.length) s += '<span class="c-ph manque">'+pluriel(h.manquants.length, "jour")+' sans heures</span>';
  return s;
}
function jourChoisi(x, h){
  if(S.jourH && S.jourH.id === x.c.id && h.jours.some(j => j.jour === S.jourH.jour)) return S.jourH.jour;
  const j = h.aujourdhui && h.aujourdhui.etat !== "ok" ? h.aujourdhui.jour : h.manquants[0] || (h.aujourdhui ? h.aujourdhui.jour : h.jours[h.jours.length - 1].jour);
  S.jourH = { id:x.c.id, jour:j }; return j;
}
function blocHeures(x, h, num){
  if(!h) return "";
  const jour = jourChoisi(x, h), e = (h.jours.find(j => j.jour === jour) || {}).h;
  const prec = mesHeures(x.c).filter(y => y.jour < jour).sort((a, b) => b.jour.localeCompare(a.jour))[0];
  const v = e || { arrivee: prec ? prec.arrivee : "", depart:"", pause_min: prec ? prec.pause_min : 60 };
  const etiquette = j => j.jour === aujourdhui() ? "Aujourd’hui" : jourCourt(j.jour);
  let s = '<div class="etape'+(h.aujourdhui && h.aujourdhui.etat === "ok" && !h.manquants.length ? " ok" : "")+'"><b>'+num+'</b>Mes heures sur le chantier</div>';
  if(h.jours.length > 1) s += '<ul class="jours">'+h.jours.map(j => '<li class="jb"><button type="button" class="'+j.etat+'" data-jourh="'+j.jour+'" aria-pressed="'+(j.jour === jour)+'">'+esc(etiquette(j))+' '+(j.etat === "ok" ? "✓" : j.etat === "manque" ? "· à noter" : "")+'</button></li>').join("")+'</ul>';
  const jt = jourTexte(jour); s += '<p class="oblig-aide"><b>'+esc(jour === aujourdhui() ? "Aujourd’hui" : jt.charAt(0).toUpperCase() + jt.slice(1))+'</b> — '+(e ? (e.attente ? "enregistré sur le téléphone, envoi dès que le réseau revient. " : "envoyé au bureau. ") + "Tu peux corriger." : jour === aujourdhui() ? "à noter avant de partir ce soir." : "jour oublié : note tes heures.")+'</p>';
  s += '<div class="heures"><label>Arrivée<input type="time" id="h-arr" value="'+esc(v.arrivee)+'" step="300"></label><label>Départ<input type="time" id="h-dep" value="'+esc(v.depart)+'" step="300"></label>'+
       (jour === aujourdhui() ? '<button type="button" class="moyen" data-hmaint="h-arr">Arrivé maintenant</button><button type="button" class="moyen" data-hmaint="h-dep">Je pars maintenant</button>' : '')+'</div>';
  s += '<p class="lib">Pause (repas)</p><div class="pauses" role="radiogroup">'+PAUSES.map(([m, l]) => '<button type="button" data-pause="'+m+'" aria-pressed="'+(Number(v.pause_min) === m)+'">'+l+'</button>').join("")+'</div>';
  s += '<p class="total" id="h-total"><span>Temps sur le chantier</span><b>—</b></p><p class="alerte" id="h-err" hidden></p>';
  s += '<button class="gros vert" id="h-ok">'+ic("ok")+(e ? "Corriger mes heures" : "Enregistrer mes heures")+'</button>';
  return s;
}
function blocJournee(x){
  const s = suiviPose(x), h = suiviH(x);
  if(!s && !h) return "";
  const photoDuJour = s && (s.aujourdhui || s.finAttendue);
  return '<div class="bloc oblig"><small>'+ic("horloge")+'Ma journée — obligatoire</small>'+(photoDuJour ? blocObligatoires(x, s) : "")+blocHeures(x, h, photoDuJour ? 2 : 1)+(s && !photoDuJour ? blocObligatoires(x, s) : "")+'</div>';
}
function lierHeures(x){
  const btn = $("h-ok"); if(!btn) return;
  const pause = () => Number((vue.querySelector("[data-pause][aria-pressed=true]") || { dataset:{ pause:0 } }).dataset.pause);
  const calc = () => { const m = TK().dureeMin($("h-arr").value, $("h-dep").value, pause()), el = $("h-total");
    el.classList.toggle("ko", m == null && !!$("h-arr").value && !!$("h-dep").value); el.querySelector("b").textContent = m == null ? "—" : TK().hm(m); return m; };
  vue.querySelectorAll("[data-jourh]").forEach(b => b.onclick = () => { S.jourH = { id:x.c.id, jour:b.dataset.jourh }; rendre(); });
  vue.querySelectorAll("[data-pause]").forEach(b => b.onclick = () => { vue.querySelectorAll("[data-pause]").forEach(y => y.setAttribute("aria-pressed", y === b)); calc(); });
  vue.querySelectorAll("[data-hmaint]").forEach(b => b.onclick = () => { const d = new Date(); d.setMinutes(Math.round(d.getMinutes() / 5) * 5); $(b.dataset.hmaint).value = d.toLocaleTimeString("fr-FR", { hour:"2-digit", minute:"2-digit", timeZone:"Europe/Paris" }); calc(); });
  ["h-arr","h-dep"].forEach(i => $(i).oninput = calc); calc();
  btn.onclick = () => {
    const er = $("h-err"), m = calc(); er.hidden = true;
    if(!$("h-arr").value || !$("h-dep").value){ er.hidden = false; er.textContent = "Indique ton heure d’arrivée et ton heure de départ."; return; }
    if(m == null){ er.hidden = false; er.textContent = "Heures incohérentes : le départ doit être après l’arrivée, et la journée faire moins de 16 h une fois la pause retirée."; return; }
    const jour = S.jourH.jour, q = { chantier_id:x.c.id, uid:S.session.uid, jour, arrivee:$("h-arr").value, depart:$("h-dep").value, pause_min:pause(), t:Date.now() };
    lsSet(K_HEURES, (lsGet(K_HEURES, []) || []).filter(y => !(y.chantier_id === q.chantier_id && y.uid === q.uid && y.jour === jour)).concat([q]));
    S.jourH = null; toast("Heures enregistrées : " + TK().hm(m) + (navigator.onLine ? "" : " (envoi dès que le réseau revient)")); rendre(); viderFile();
  };
}
async function envoyerHeures(){
  for(const q of heuresFile()){
    try{
      await rest("temps_chantier?on_conflict=chantier_id,installateur_id,jour", { method:"POST", prefer:"resolution=merge-duplicates,return=minimal",
        body:{ chantier_id:q.chantier_id, installateur_id:q.uid, jour:q.jour, arrivee:q.arrivee, depart:q.depart, pause_min:q.pause_min } });
    }catch(e){
      if(e instanceof HorsLigne || e.statut === 401) throw e;
      if(e.statut >= 500) throw e;
      toast("Heures du " + jourCourt(q.jour) + " refusées : chantier plus affecté ou jour trop ancien. Appelle le bureau.");
    }
    lsSet(K_HEURES, (lsGet(K_HEURES, []) || []).filter(y => !(y.chantier_id === q.chantier_id && y.uid === q.uid && y.jour === q.jour && y.t === q.t)));
    const x = ((S.cache && S.cache.liste) || []).find(y => y.c.id === q.chantier_id);
    if(x){ const l = (x.c.temps_chantier || []).filter(h => !(h.installateur_id === q.uid && h.jour === q.jour)); l.push({ jour:q.jour, arrivee:q.arrivee, depart:q.depart, pause_min:q.pause_min, minutes:TK().dureeMin(q.arrivee, q.depart, q.pause_min), installateur_id:q.uid }); x.c.temps_chantier = l; lsSet(K_CACHE, S.cache); }
  }
}

/* ---------- rapport d'intervention ---------- */
const rapportDe = c => Array.isArray(c.rapports) ? c.rapports[0] : c.rapports || null;
const rapportsFile = () => (lsGet(K_RAPPORTS, []) || []).filter(q => S.session && q.uid === S.session.uid);
const rapportEnAttente = id => rapportsFile().some(q => q.chantier_id === id);
function blocRapport(c){
  const r = rapportDe(c), att = rapportEnAttente(c.id), br = lsGet(K_BROUILLON + c.id, null);
  const etat = att ? "Rapport enregistré sur le téléphone : il part dès que le réseau revient."
    : r && r.statut === "termine" ? "Rapport envoyé au bureau : " + (TK().RESULTATS[r.resultat] || "terminé") + ". Tu peux encore le corriger."
    : br || r ? "Rapport commencé, pas encore terminé." : "Rapport pas encore fait.";
  return '<div class="bloc rapport"><small>'+(natureDe(c) === "pose" ? "Rapport de mise en service" : "Rapport d’intervention")+'</small><p>'+esc(etat)+'</p>'+
    '<a class="gros '+(r && r.statut === "termine" ? "moyen" : "")+'" href="#r-'+encodeURIComponent(c.id)+'">'+(r || br ? "Ouvrir le rapport" : "Remplir le rapport")+'</a></div>';
}
function rapportDepart(c){
  const br = lsGet(K_BROUILLON + c.id, null); if(br) return br;
  const r = rapportDe(c), e = (c.technique && c.technique.equipement) || {};
  if(r) return { contenu: JSON.parse(JSON.stringify(r.contenu || {})), resultat: r.resultat || "", statut: r.statut };
  return { contenu: { fluide: { type: e.fluide || "" }, equipement_constate: { marque: e.marque || "", modele: e.modele_ext || "", serie: e.serie_ext || "" } }, resultat: "", statut: "brouillon" };
}
const heureMaintenant = () => new Date().toLocaleTimeString("fr-FR", { hour:"2-digit", minute:"2-digit", timeZone:"Europe/Paris" });
function ecranRapport(id){
  const x = ((S.cache && S.cache.liste) || []).filter(accessible).find(y => y.c.id === id);
  if(!x){ vue.innerHTML = entete(true)+'<main><p class="vide">Ce chantier n’est plus dans ta liste.</p></main>'; return; }
  const c = x.c, nat = natureDe(c), en = c.type, d = rapportDepart(c), k = d.contenu, m = k.mesures || {}, f = k.fluide || {}, ce = k.equipement_constate || {}, ck = k.checklist || {};
  const T = TK(), controles = T.controlesPour(nat, en);
  const champ = (cle, lib, v, attr) => '<label>'+esc(lib)+'<input data-k="'+cle+'" value="'+esc(v || "")+'" '+(attr || "")+'></label>';
  const zone = (cle, lib, v, ph) => '<label>'+esc(lib)+'<textarea data-k="'+cle+'" rows="3" maxlength="4000" placeholder="'+esc(ph || "")+'">'+esc(v || "")+'</textarea></label>';
  const lignesPieces = (cle, l) => '<div class="pieces" data-pieces="'+cle+'">'+(l || []).map(pieceHtml).join("")+'</div><button type="button" class="moyen" data-ajout-piece="'+cle+'">+ Ajouter une pièce</button>';
  document.title = "Rapport · " + c.client_nom;
  vue.innerHTML = '<header class="haut"><a class="retour" href="#c-'+encodeURIComponent(id)+'">‹ Retour au chantier</a></header><main class="rapport-f">'+
    '<p class="f-nat"><span class="badge '+esc(nat)+'">'+esc(nat === "pose" ? "Mise en service" : T.NATURES[nat])+'</span></p><h1>'+esc(c.client_nom)+'</h1>'+
    '<p class="aide">Tout est gardé sur le téléphone pendant la saisie, même sans réseau. Jamais de prix ici.</p>'+
    '<h2>Horaires</h2><div class="duo">'+champ("arrivee", "Arrivée", k.arrivee, 'type="time"')+champ("depart", "Départ", k.depart, 'type="time"')+'</div>'+
    '<div class="duo"><button type="button" class="moyen" data-maintenant="arrivee">Arrivée : maintenant</button><button type="button" class="moyen" data-maintenant="depart">Départ : maintenant</button></div>'+
    '<h2>Équipement relevé sur place</h2>'+champ("equipement_constate.marque", "Marque", ce.marque, 'list="l-marques"')+'<datalist id="l-marques">'+Object.keys(T.MARQUES).map(v => '<option value="'+esc(v)+'">').join("")+'</datalist>'+
      champ("equipement_constate.modele", "Modèle (plaque signalétique)", ce.modele, 'autocapitalize="characters"')+champ("equipement_constate.serie", "N° de série", ce.serie, 'autocapitalize="characters"')+
    '<h2>Diagnostic</h2>'+champ("codes", "Codes défaut relevés (historique compris)", k.codes, 'autocapitalize="characters" placeholder="Ex. U4, E6"')+
      zone("constat", "Constat / diagnostic", k.constat, "Ce que tu as trouvé, la cause")+
    '<h2>Mesures</h2><div class="mesures">'+T.mesuresPour(en).map(([cle, lib, u]) => '<label>'+esc(lib)+' <small>('+esc(u)+')</small><input data-k="mesures.'+cle+'" inputmode="decimal" value="'+esc(m[cle] ?? "")+'"></label>').join("")+'</div>'+
    (en !== "bois" ? '<h2>Fluide frigorigène</h2>'+champ("fluide.type", "Fluide", f.type, 'list="l-fluides"')+'<datalist id="l-fluides">'+T.FLUIDES.map(v => '<option value="'+esc(v)+'">').join("")+'</datalist>'+
      '<p class="lib">Contrôle d’étanchéité</p><div class="choix" data-choix="fluide.etancheite">'+[["ok","Pas de fuite"],["fuite","Fuite"],["","Non fait"]].map(([v, l]) => '<button type="button" data-v="'+v+'" aria-pressed="'+((f.etancheite || "") === v)+'" class="'+(v === "fuite" ? "rouge" : "")+'">'+l+'</button>').join("")+'</div>'+
      champ("fluide.fuite_ou", "Fuite localisée (où)", f.fuite_ou)+'<div class="duo">'+champ("fluide.ajoute_kg", "Ajouté (kg)", f.ajoute_kg, 'inputmode="decimal"')+champ("fluide.recupere_kg", "Récupéré (kg)", f.recupere_kg, 'inputmode="decimal"')+'</div>'+
      '<div class="duo">'+champ("fluide.detecteur", "Détecteur n°", f.detecteur)+champ("fluide.cerfa", "Fiche CERFA 15497 n°", f.cerfa)+'</div>' : "")+
    (controles.length ? '<h2>Points contrôlés</h2><div class="controles">'+controles.map(l => '<div class="ctrl"><p>'+esc(l)+'</p><div class="choix" data-ctrl="'+esc(l)+'">'+[["ok","OK"],["defaut","Défaut"],["na","S.O."]].map(([v, t]) => '<button type="button" data-v="'+v+'" aria-pressed="'+(ck[l] === v)+'" class="'+(v === "defaut" ? "rouge" : "")+'">'+t+'</button>').join("")+'</div></div>').join("")+'</div>' : "")+
    '<h2>Travaux</h2>'+zone("travaux", "Travaux réalisés", k.travaux, "Ce que tu as fait")+
    '<h3>Pièces remplacées</h3>'+lignesPieces("pieces_remplacees", k.pieces_remplacees)+
    '<h3>Pièces à commander</h3>'+lignesPieces("pieces_a_commander", k.pieces_a_commander)+
    zone("suite", "Suite à donner (retour, devis, commande…)", k.suite)+zone("observations_client", "Observations du client", k.observations_client)+
    '<h2>Résultat</h2><div class="choix grand3" data-choix="resultat">'+Object.entries(T.RESULTATS).map(([v, l]) => '<button type="button" data-v="'+v+'" aria-pressed="'+(d.resultat === v)+'" class="'+(v === "resolu" ? "vert" : "rouge")+'">'+esc(l)+'</button>').join("")+'</div>'+
    '<p class="alerte" id="r-err" hidden></p><button class="gros" id="r-fini">Terminer et envoyer au bureau</button><button class="moyen" id="r-brouillon">Enregistrer sans terminer</button>'+
    '<a class="lien" href="#c-'+encodeURIComponent(id)+'">Revenir au chantier (le brouillon est gardé)</a></main>';
  const etatF = () => { const o = { contenu: lireForm(), resultat: (vue.querySelector('[data-choix=resultat] [aria-pressed=true]') || {}).dataset?.v || "", statut: d.statut }; return o; };
  const garder = () => lsSet(K_BROUILLON + id, etatF());
  vue.querySelectorAll("input,textarea").forEach(i => i.addEventListener("input", garder));
  vue.querySelectorAll("[data-choix] button,[data-ctrl] button").forEach(b => b.onclick = () => { const g = b.parentElement, deja = b.getAttribute("aria-pressed") === "true";
    g.querySelectorAll("button").forEach(y => y.setAttribute("aria-pressed", "false")); if(!(deja && g.dataset.ctrl)) b.setAttribute("aria-pressed", "true"); garder(); });
  vue.querySelectorAll("[data-maintenant]").forEach(b => b.onclick = () => { vue.querySelector('[data-k="'+b.dataset.maintenant+'"]').value = heureMaintenant(); garder(); });
  vue.querySelectorAll("[data-ajout-piece]").forEach(b => b.onclick = () => { vue.querySelector('[data-pieces="'+b.dataset.ajoutPiece+'"]').insertAdjacentHTML("beforeend", pieceHtml({})); lierPieces(garder); });
  lierPieces(garder);
  const envoyer = async (statut) => {
    const o = etatF(), er = $("r-err"); er.hidden = true;
    if(statut === "termine" && !o.resultat){ er.hidden = false; er.textContent = "Choisis le résultat : résolu, provisoire ou non résolu."; er.scrollIntoView({ block:"center" }); return; }
    if(statut === "termine" && !o.contenu.travaux && !o.contenu.constat){ er.hidden = false; er.textContent = "Écris au moins le constat ou les travaux réalisés."; return; }
    o.statut = statut;
    const file = (lsGet(K_RAPPORTS, []) || []).filter(q => q.chantier_id !== id);
    file.push({ chantier_id:id, uid:S.session.uid, statut, resultat:o.resultat || null, contenu:o.contenu, t:Date.now() });
    lsSet(K_RAPPORTS, file); lsSet(K_BROUILLON + id, Object.assign(o, { statut }));
    toast(statut === "termine" ? "Rapport enregistré : envoi au bureau" : "Brouillon enregistré");
    location.hash = "#c-" + encodeURIComponent(id); viderFile();
  };
  $("r-fini").onclick = () => envoyer("termine"); $("r-brouillon").onclick = () => envoyer("brouillon");
}
const pieceHtml = p => '<div class="piece"><input class="q" inputmode="decimal" placeholder="Qté" value="'+esc(p.quantite ?? 1)+'"><input class="d" placeholder="Désignation" value="'+esc(p.designation || "")+'"><input class="r" placeholder="Référence" autocapitalize="characters" value="'+esc(p.reference || "")+'"><button type="button" class="petit x" aria-label="Retirer">×</button></div>';
function lierPieces(garder){
  vue.querySelectorAll(".piece input").forEach(i => i.oninput = garder);
  vue.querySelectorAll(".piece .x").forEach(b => b.onclick = () => { b.parentElement.remove(); garder(); });
}
function lireForm(){
  const o = {};
  vue.querySelectorAll("[data-k]").forEach(i => { const v = i.value.trim(); if(v === "") return; const [a, b] = i.dataset.k.split("."); if(b){ (o[a] = o[a] || {})[b] = v; } else o[a] = v; });
  const et = vue.querySelector('[data-choix="fluide.etancheite"] [aria-pressed=true]'); if(et && et.dataset.v) (o.fluide = o.fluide || {}).etancheite = et.dataset.v;
  const ck = {}; vue.querySelectorAll("[data-ctrl]").forEach(g => { const b = g.querySelector("[aria-pressed=true]"); if(b) ck[g.dataset.ctrl] = b.dataset.v; }); if(Object.keys(ck).length) o.checklist = ck;
  vue.querySelectorAll("[data-pieces]").forEach(g => { const l = [...g.querySelectorAll(".piece")].map(p => ({ quantite: Number(p.querySelector(".q").value.replace(",", ".")) || 1, designation: p.querySelector(".d").value.trim(), reference: p.querySelector(".r").value.trim() })).filter(p => p.designation || p.reference); if(l.length) o[g.dataset.pieces] = l; });
  return o;
}
async function envoyerRapports(){
  const file = rapportsFile(); if(!file.length) return;
  for(const q of file){
    const corps = { statut:q.statut, resultat:q.resultat, contenu:q.contenu };
    try{
      const r = await rest("rapports?chantier_id=eq." + q.chantier_id, { method:"PATCH", prefer:"return=representation", body:corps });
      if(!r || !r.length) await rest("rapports", { method:"POST", prefer:"return=minimal", body:Object.assign({ chantier_id:q.chantier_id }, corps) });
    }catch(e){
      if(e instanceof HorsLigne || e.statut === 401) throw e;
      if(e.statut !== 409 && e.statut !== 403) throw e;
      if(e.statut === 409) continue; // créé entre-temps par un collègue : nouvel essai au prochain passage
      toast("Rapport refusé : ce chantier ne t’est plus affecté. Il reste sur le téléphone, appelle le bureau.");
      lsSet(K_RAPPORTS, (lsGet(K_RAPPORTS, []) || []).filter(y => y.chantier_id !== q.chantier_id)); continue;
    }
    lsSet(K_RAPPORTS, (lsGet(K_RAPPORTS, []) || []).filter(y => !(y.chantier_id === q.chantier_id && y.t === q.t)));
    if(q.statut === "termine") localStorage.removeItem(K_BROUILLON + q.chantier_id);
    const x = ((S.cache && S.cache.liste) || []).find(y => y.c.id === q.chantier_id);
    if(x){ x.c.rapports = [{ statut:q.statut, resultat:q.resultat, contenu:q.contenu, maj_le:new Date().toISOString() }]; lsSet(K_CACHE, S.cache); }
    toast(q.statut === "termine" ? "Rapport envoyé au bureau" : "Brouillon envoyé");
    if(location.hash.startsWith("#c-") || !location.hash) rendre();
  }
}

/* ---------- démarrage ---------- */
window.addEventListener("hashchange", () => { rendre(); window.scrollTo(0, 0); });
window.addEventListener("online", () => { S.horsLigne = false; viderFile(); charger(); });
window.addEventListener("offline", () => { S.horsLigne = true; majBarre(); });
document.addEventListener("visibilitychange", () => { if(document.visibilityState === "visible" && S.session){ viderFile(); if(!S.cache || Date.now() - S.cache.t > 60000) charger(); } });
// Fiches de dernière minute : nouvelle lecture toutes les 2 minutes quand l'application est à l'écran.
setInterval(() => { if(S.session && document.visibilityState === "visible" && navigator.onLine && !location.hash.startsWith("#r-") && !(document.activeElement && /TEXTAREA|INPUT|SELECT/.test(document.activeElement.tagName))) charger(); }, 120000);
window.addEventListener("beforeinstallprompt", e => { e.preventDefault(); S.invite = e; if(!location.hash) rendre(); });
if("serviceWorker" in navigator) navigator.serviceWorker.register("sw.js").catch(() => {});
if(navigator.storage && navigator.storage.persist) navigator.storage.persist().catch(() => {});
rendre();
if(S.session){ relireFile().then(viderFile); charger(); }
})();
