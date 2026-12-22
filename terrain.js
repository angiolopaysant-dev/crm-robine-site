/* Terrain et stock — écrans du personnel dans le CRM (données Supabase, accès « staff » : tout est visible).
   - cloche en haut : messages et problèmes signalés depuis les chantiers (prévient le chargé d'affaires) ;
   - #terrain : tous les échanges (réponse, problème réglé), toutes les photos, journal de l'espace installateurs ;
   - #stock : stock commun (sans prix), entrées, inventaire, matériel utilisé par chantier,
     compte rendu du mois et liste de matériel à commander.
   Chargé après installateurs.js (self.CRMI.SB) et avant app.js (self.CRMX lu au moment de l'appel). */
(function(){
"use strict";
const X = () => self.CRMX, I = () => self.CRMI, SB = () => self.CRMI.SB;
const esc = s => String(s ?? "").replace(/[&<>"']/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const norm = s => String(s || "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().trim();
const nb = n => { n = Math.round(Number(n) * 100) / 100; return String(n).replace(".", ","); };
const jourFr = t => new Date(t).toLocaleDateString("fr-FR", { day:"2-digit", month:"2-digit", timeZone:"Europe/Paris" });
const heureFr = t => new Date(t).toLocaleTimeString("fr-FR", { hour:"2-digit", minute:"2-digit", timeZone:"Europe/Paris" });
const quandFr = t => { const auj = new Date().toLocaleDateString("sv-SE", { timeZone:"Europe/Paris" }), j = new Date(t).toLocaleDateString("sv-SE", { timeZone:"Europe/Paris" }); return (j === auj ? "aujourd’hui" : jourFr(t)) + " à " + heureFr(t); };
const echec = e => X().toast(e && e.message ? e.message : "Erreur, réessaie dans un instant.");
const pret = () => X() && X().S && X().S.ready && X().S.canEdit && I() && SB().connecte();
const estAdmin = () => !!(X().S.me && X().S.me.role === "admin");
const ELEMENTS = () => (self.TECH && self.TECH.NOM_ELEMENT) || {};
const TYPES_PHOTO = { avant:"Avant", pendant:"Pendant", apres:"Après", anomalie:"Problème", avancement:"Avancement du jour", fin:"Installation terminée" };

/* ---------- moi (profil Supabase du personnel) ---------- */
let moi = null;
async function monProfil(){
  const id = (SB().identite() || {}).id; if(!id) return null;
  if(moi && moi.id === id) return moi;
  const p = await SB().rest("profiles?select=id,nom&id=eq." + id); moi = p[0] || { id, nom:"" }; return moi;
}
/* « Mes chantiers » : le chargé d'affaires du chantier porte mon prénom (ou mon nom complet). */
const prenom = n => norm(n).split(/\s+/)[0] || "";
const estAMoi = (charge, m) => !!(charge && m && m.nom) && (norm(charge) === norm(m.nom) || prenom(charge) === prenom(m.nom));

/* ---------- messages : lecture commune à la cloche et à la page Terrain ---------- */
let etat = { msgs:[], lus:{}, t:0 };
async function lireMessages(){
  const m = await monProfil();
  const [msgs, lus] = await Promise.all([
    SB().rest("messages?select=id,chantier_id,auteur_id,auteur_nom,texte,probleme,statut,photo_id,cree_le,resolu_le,chantiers(client_nom,titre,nature,charge_nom,projet_id,ville)&order=cree_le.desc&limit=500"),
    SB().rest("messages_lus?select=chantier_id,lu_le&profil_id=eq." + m.id)]);
  etat = { msgs, lus:Object.fromEntries(lus.map(l => [l.chantier_id, l.lu_le])), t:Date.now() };
  return etat;
}
function fils(){
  const parCh = new Map();
  for(const msg of etat.msgs){
    let f = parCh.get(msg.chantier_id);
    if(!f){ f = { id:msg.chantier_id, ch:msg.chantiers || {}, liste:[], nonLus:0, ouverts:0, dernier:msg.cree_le }; parCh.set(msg.chantier_id, f); }
    f.liste.push(msg);
    if(msg.auteur_id !== (moi && moi.id) && msg.cree_le > (etat.lus[msg.chantier_id] || "") && !/\(bureau\)$/.test(msg.auteur_nom || "")) f.nonLus++;
    if(msg.probleme && msg.statut === "ouvert") f.ouverts++;
  }
  const l = [...parCh.values()]; l.forEach(f => f.liste.reverse()); l.forEach(f => f.aMoi = estAMoi(f.ch.charge_nom, moi));
  return l.sort((a, b) => (b.ouverts > 0) - (a.ouverts > 0) || b.dernier.localeCompare(a.dernier));
}
const filtreCloche = l => estAdmin() || !moi || !l.some(f => f.aMoi) ? l : l.filter(f => f.aMoi);

/* ---------- cloche ---------- */
let vus = null;
async function cloche(){
  const el = document.getElementById("cloche"); if(!el) return;
  if(!pret()){ el.hidden = true; return; }
  try{ await lireMessages(); }catch(e){ return; }
  const l = filtreCloche(fils()), n = l.reduce((s, f) => s + f.nonLus, 0) + l.reduce((s, f) => s + f.ouverts, 0);
  el.hidden = false; const b = el.querySelector("span"); b.hidden = !n; b.textContent = n > 99 ? "99+" : n;
  el.title = n ? n + " message(s) ou problème(s) à voir" : "Terrain : aucun nouveau message";
  // notification du navigateur pour les nouveaux messages des chantiers
  const nouveaux = etat.msgs.filter(m => !/\(bureau\)$/.test(m.auteur_nom || "") && (!vus || !vus.has(m.id)) && l.some(f => f.id === m.chantier_id));
  if(vus && nouveaux.length && "Notification" in self && Notification.permission === "granted"){
    const m = nouveaux[0];
    try{ new Notification((m.probleme ? "Problème signalé — " : "Message — ") + ((m.chantiers || {}).client_nom || "chantier"), { body:(m.auteur_nom || "") + " : " + m.texte.slice(0, 140), tag:"terrain-" + m.id }); }catch(e){}
  }
  vus = new Set(etat.msgs.map(m => m.id));
  if(location.hash === "#terrain" && !document.querySelector(".sheet-open, dialog[open]") && nouveaux.length) vueTerrain(X().view, true);
}
setInterval(() => { if(document.visibilityState === "visible") cloche(); }, 90000);
document.addEventListener("visibilitychange", () => { if(document.visibilityState === "visible" && Date.now() - etat.t > 60000) cloche(); });

/* ---------- page Terrain ---------- */
let onglet = "messages", filtre = "moi", photosFiltre = "";
function connexionRequise(view, titre){
  view.innerHTML = '<section class="box"><h2>'+esc(titre)+'</h2><p class="hint">Ces données sont dans l’espace installateurs (Supabase). Connecte-toi avec ton compte du personnel.</p><button class="btn" data-sbi="connexion">Se connecter à l’espace installateurs</button></section>';
}
const ONGLETS = [["messages","Messages"],["photos","Photos"],["journal","Journal"]];
async function vueTerrain(view, silencieux){
  const x = X(); x.setHead("Terrain", false); x.setTab("terrain");
  if(!x.S.canEdit){ view.innerHTML = '<p class="empty">Page réservée au personnel.</p>'; return; }
  if(!SB().connecte()) return connexionRequise(view, "Terrain");
  if(!silencieux) view.innerHTML = '<p class="status"><span class="spin"></span> Lecture…</p>';
  let corps = "";
  try{
    await monProfil();
    if(onglet === "messages") corps = await ongletMessages();
    else if(onglet === "photos") corps = await ongletPhotos();
    else corps = await ongletJournal();
  }catch(e){ corps = '<p class="err">'+esc(e.message)+'</p>'; }
  if(location.hash !== "#terrain") return;
  view.innerHTML = '<section><div class="sbi-fiche-h"><h2>Terrain</h2><div class="plan-nav"><button class="btn ghost" data-hash="#stock">Stock</button>'+(estAdmin() ? '<span class="role admin">Administrateur : tout est visible</span>' : '')+'</div></div>'+
    '<div class="seg tr-seg">'+ONGLETS.map(([k, l]) => '<button data-tr-onglet="'+k+'" aria-pressed="'+(onglet === k)+'">'+l+'</button>').join("")+'</div>'+
    ("Notification" in self && Notification.permission === "default" ? '<p class="hint"><button class="btn ghost petit" data-tr-notif>Activer les notifications</button> pour être prévenu quand un installateur signale un problème (CRM ouvert).</p>' : '')+
    corps+'</section>';
  if(onglet === "photos") lierPhotos(view);
}
async function ongletMessages(){
  await lireMessages(); cloche();
  const tous = fils(), aMoi = tous.filter(f => f.aMoi);
  const l = filtre === "moi" && aMoi.length ? aMoi : filtre === "problemes" ? tous.filter(f => f.ouverts) : tous;
  const ligne = f => { const d = f.liste[f.liste.length - 1];
    return '<li><button class="tr-fil'+(f.nonLus ? " nonlu" : "")+'" data-tr-fil="'+esc(f.id)+'"><div><b>'+esc(f.ch.client_nom || "Chantier")+'</b>'+(f.ch.ville ? ' <small>'+esc(f.ch.ville)+'</small>' : '')+
      (f.ouverts ? ' <span class="tr-pb">'+f.ouverts+' problème'+(f.ouverts > 1 ? "s" : "")+' en cours</span>' : '')+(f.nonLus ? ' <span class="tr-nl">'+f.nonLus+' nouveau'+(f.nonLus > 1 ? "x" : "")+'</span>' : '')+
      '<p>'+esc((d.auteur_nom || "") + " : " + d.texte.slice(0, 140))+'</p><small>'+esc(quandFr(d.cree_le))+(f.ch.charge_nom ? ' · chargé d’affaires : '+esc(f.ch.charge_nom) : '')+'</small></div></button></li>'; };
  return '<div class="seg tr-seg2"><button data-tr-filtre="moi" aria-pressed="'+(filtre === "moi")+'">Mes chantiers'+(aMoi.length ? "" : " (aucun à ton nom)")+'</button><button data-tr-filtre="problemes" aria-pressed="'+(filtre === "problemes")+'">Problèmes en cours</button><button data-tr-filtre="tous" aria-pressed="'+(filtre === "tous")+'">Tous</button></div>'+
    (l.length ? '<ul class="list tr-fils">'+l.map(ligne).join("")+'</ul>' : '<p class="empty">Aucun message.</p>');
}
async function ouvrirFil(chId){
  const x = X(); let f = fils().find(y => y.id === chId);
  if(!f){ await lireMessages(); f = fils().find(y => y.id === chId); }
  const ch = f ? f.ch : {}, liste = f ? f.liste : [];
  const photos = liste.filter(m => m.photo_id).map(m => chId + "/" + m.photo_id + ".jpg");
  const urls = photos.length ? await SB().urlsSignees(photos, 600).catch(() => ({})) : {};
  const bulle = m => { const bureau = /\(bureau\)$/.test(m.auteur_nom || ""), u = m.photo_id ? urls[chId + "/" + m.photo_id + ".jpg"] : null;
    return '<li class="'+(bureau ? "moi" : "eux")+(m.probleme ? " pb " + esc(m.statut || "") : "")+'"><div>'+
      (m.probleme ? '<b class="pb-t">'+(m.statut === "resolu" ? "Problème réglé" + (m.resolu_le ? " le " + esc(jourFr(m.resolu_le)) : "") : "Problème signalé")+'</b>' : '')+
      (u ? '<a href="'+esc(u)+'" target="_blank" rel="noopener"><img src="'+esc(u)+'" alt="Photo jointe"></a>' : '')+
      '<p>'+esc(m.texte)+'</p><small>'+esc(m.auteur_nom || "")+' · '+esc(quandFr(m.cree_le))+'</small>'+
      (m.probleme ? '<button class="btn ghost petit" data-tr-statut="'+esc(m.id)+'" data-v="'+(m.statut === "resolu" ? "ouvert" : "resolu")+'">'+(m.statut === "resolu" ? "Rouvrir" : "Marquer comme réglé")+'</button>' : '')+'</div></li>'; };
  const lienFiche = ch.projet_id ? '#c-' + encodeURIComponent(ch.projet_id.split("/")[0]) : "";
  const sh = x.sheet('<h3>'+esc(ch.client_nom || "Chantier")+'</h3><p class="hint">'+esc([ch.titre, ch.ville, ch.charge_nom ? "chargé d’affaires : " + ch.charge_nom : ""].filter(Boolean).join(" · "))+(lienFiche ? ' · <a href="'+lienFiche+'" data-close>ouvrir la fiche client</a>' : '')+'</p>'+
    '<ul class="tr-bulles">'+liste.map(bulle).join("")+'</ul>'+
    '<label class="f">Répondre à l’équipe<textarea id="tr-rep" rows="3" maxlength="2000" placeholder="Ta réponse arrive sur le téléphone de l’équipe"></textarea></label>'+
    '<button class="primary" id="tr-env">Envoyer</button><button class="btn ghost" data-close>Fermer</button>');
  // lu
  const der = liste.map(m => m.cree_le).sort().pop();
  if(der && moi) SB().rest("messages_lus?on_conflict=profil_id,chantier_id", { method:"POST", prefer:"resolution=merge-duplicates,return=minimal", body:{ profil_id:moi.id, chantier_id:chId, lu_le:der } }).then(() => { etat.lus[chId] = der; cloche(); }).catch(() => {});
  sh.querySelector("#tr-env").addEventListener("click", async ev => {
    const t = sh.querySelector("#tr-rep").value.trim(); if(!t) return;
    ev.target.disabled = true;
    try{ await SB().rest("messages", { method:"POST", prefer:"return=minimal", body:{ chantier_id:chId, texte:t } }); x.toast("Réponse envoyée à l’équipe"); await lireMessages(); x.closeSheet(); ouvrirFil(chId); if(location.hash === "#terrain") vueTerrain(x.view, true); else x.rerender(); }
    catch(e){ ev.target.disabled = false; echec(e); }
  });
  sh.querySelectorAll("[data-tr-statut]").forEach(b => b.addEventListener("click", async () => {
    b.disabled = true;
    try{ await SB().rest("messages?id=eq." + b.dataset.trStatut, { method:"PATCH", prefer:"return=minimal", body:{ statut:b.dataset.v } }); x.toast(b.dataset.v === "resolu" ? "Problème marqué comme réglé" : "Problème rouvert"); await lireMessages(); x.closeSheet(); ouvrirFil(chId); if(location.hash === "#terrain") vueTerrain(x.view, true); else x.rerender(); }
    catch(e){ b.disabled = false; echec(e); }
  }));
}
let photosEtat = null;
async function ongletPhotos(){
  if(!photosEtat || Date.now() - photosEtat.t > 8 * 60000){
    const liste = await SB().rest("photos?select=id,chemin,type,element,commentaire,prise_le,cree_le,profiles(nom),chantiers(client_nom,ville,projet_id)&order=cree_le.desc&limit=120");
    photosEtat = { liste, urls: await SB().urlsSignees(liste.map(p => p.chemin), 900), t:Date.now() };
  }
  const q = norm(photosFiltre), l = photosEtat.liste.filter(p => !q || norm([(p.chantiers || {}).client_nom, (p.profiles || {}).nom, TYPES_PHOTO[p.type], ELEMENTS()[p.element], p.commentaire].join(" ")).includes(q));
  return '<label class="f">Filtrer (client, personne, type, élément)<input id="tr-phq" type="search" value="'+esc(photosFiltre)+'" placeholder="Ex. POULIN, pot à boue, problème…"></label>'+
    '<p class="hint">'+l.length+' photo(s) sur les 120 dernières de tous les chantiers.</p>'+
    (l.length ? '<div class="photos">'+l.map(p => { const u = photosEtat.urls[p.chemin] || "";
      return '<figure class="sbi-ph"><a href="'+esc(u)+'" target="_blank" rel="noopener"><img src="'+esc(u)+'" alt="" loading="lazy"></a><figcaption><b class="sbi-t '+esc(p.type)+'">'+esc(p.element ? ELEMENTS()[p.element] || p.element : TYPES_PHOTO[p.type] || p.type)+'</b>'+
        esc((p.chantiers || {}).client_nom || "")+' · '+esc((p.profiles || {}).nom || "")+' · '+esc(quandFr(p.prise_le || p.cree_le))+(p.commentaire ? '<span>'+esc(p.commentaire)+'</span>' : '')+'</figcaption></figure>'; }).join("")+'</div>' : '<p class="empty">Aucune photo.</p>');
}
function lierPhotos(view){
  const i = view.querySelector("#tr-phq"); if(!i) return;
  let t = 0; i.addEventListener("input", () => { clearTimeout(t); t = setTimeout(() => { photosFiltre = i.value; vueTerrain(view, true).then(() => { const j = view.querySelector("#tr-phq"); if(j){ j.focus(); j.setSelectionRange(j.value.length, j.value.length); } }); }, 350); });
}
const ACTIONS = { insert:"ajout", update:"modification", delete:"suppression" };
const CIBLES = { photos:"photo", messages:"message", stock_mouvements:"stock", stock_articles:"article", chantiers:"chantier", chantier_installateurs:"affectation", chantier_documents:"document", rapports:"rapport", comptes:"compte", profiles:"profil" };
async function ongletJournal(){
  const l = await SB().rest("audit_log?select=quand,acteur_nom,action,cible,cible_id,details&order=quand.desc&limit=150");
  return '<p class="hint">Les 150 dernières actions dans l’espace installateurs (connexions, photos, messages, stock, documents, comptes).</p><ul class="sbi-journal">'+
    l.map(j => '<li><small>'+esc(quandFr(j.quand))+'</small> <b>'+esc(j.acteur_nom || "synchronisation")+'</b> · '+esc(ACTIONS[j.action] || j.action.replace(/_/g, " "))+' · '+esc(CIBLES[j.cible] || j.cible)+
      (j.details && (j.details.texte || j.details.client_nom || j.details.identifiant) ? ' <span class="hint">'+esc(String(j.details.texte || j.details.client_nom || j.details.identifiant).slice(0, 80))+'</span>' : '')+'</li>').join("")+'</ul>';
}

/* ---------- page Stock ---------- */
let ongletStock = "stock", moisChoisi = null, stockEtat = null;
const moisDe = d => new Date(d).toLocaleDateString("sv-SE", { timeZone:"Europe/Paris" }).slice(0, 7);
const moisTexte = m => { const s = new Date(m + "-15T12:00:00").toLocaleDateString("fr-FR", { month:"long", year:"numeric" }); return s.charAt(0).toUpperCase() + s.slice(1); };
async function lireStock(force){
  if(stockEtat && !force && Date.now() - stockEtat.t < 60000) return stockEtat;
  const [articles, mvts] = await Promise.all([
    SB().rest("stock_articles?select=*&order=categorie.nullslast,designation"),
    SB().rest("stock_mouvements?select=id,article_id,type,quantite,chantier_id,commentaire,cree_le,profiles(nom),chantiers(client_nom,ville,projet_id)&order=cree_le&limit=20000")]);
  const niveau = new Map(); mvts.forEach(m => niveau.set(m.article_id, (niveau.get(m.article_id) || 0) + Number(m.quantite)));
  stockEtat = { articles, mvts, niveau, t:Date.now() }; return stockEtat;
}
/* Quantité à commander : quand le stock est au seuil ou en dessous, de quoi revenir au niveau visé (arrondi au lot). */
function aCommander(a, stock){
  const seuil = Number(a.seuil_mini) || 0, cible = a.stock_cible != null ? Number(a.stock_cible) : seuil, lot = Number(a.lot_commande) || 1;
  if(!a.actif || stock > seuil || cible <= 0) return 0;
  const besoin = Math.max(cible - stock, 0); return besoin > 0 ? Math.ceil(besoin / lot - 1e-9) * lot : 0;
}
async function vueStock(view){
  const x = X(); x.setHead("Stock", false); x.setTab("terrain");
  if(!x.S.canEdit){ view.innerHTML = '<p class="empty">Page réservée au personnel.</p>'; return; }
  if(!SB().connecte()) return connexionRequise(view, "Stock");
  view.innerHTML = '<p class="status"><span class="spin"></span> Lecture du stock…</p>';
  let s; try{ s = await lireStock(true); }catch(e){ view.innerHTML = '<p class="err">'+esc(e.message)+'</p>'; return; }
  if(location.hash !== "#stock") return;
  if(!moisChoisi) moisChoisi = moisDe(Date.now());
  const corps = ongletStock === "stock" ? htmlStock(s) : ongletStock === "chantiers" ? htmlParChantier(s) : htmlCompteRendu(s);
  view.innerHTML = '<section><div class="sbi-fiche-h"><h2>Stock commun</h2><div class="plan-nav"><button class="btn ghost" data-hash="#terrain">Terrain</button></div></div>'+
    '<p class="hint">Le matériel pris par les équipes est noté depuis leur application, chantier par chantier. Aucun prix ici.</p>'+
    '<div class="seg tr-seg"><button data-st-onglet="stock" aria-pressed="'+(ongletStock === "stock")+'">Stock</button><button data-st-onglet="chantiers" aria-pressed="'+(ongletStock === "chantiers")+'">Par chantier</button><button data-st-onglet="cr" aria-pressed="'+(ongletStock === "cr")+'">Compte rendu et commande</button></div>'+corps+'</section>';
}
function htmlStock(s){
  const l = s.articles, cmd = l.filter(a => aCommander(a, s.niveau.get(a.id) || 0) > 0).length;
  return '<div class="plan-nav" style="margin:10px 0"><button class="primary" data-st-art="">+ Nouvel article</button><button class="btn" data-st-mvt="entree">Réception de commande</button><button class="btn" data-st-mvt="inventaire">Inventaire</button><button class="btn ghost" data-st-import>Importer une liste (Excel)</button></div>'+
    (cmd ? '<p class="warn">'+cmd+' article(s) au seuil ou en dessous : voir « Compte rendu et commande ».</p>' : '')+
    (l.length ? '<div class="tbl-wrap"><table class="sbi-heures st-table"><thead><tr><th>Article</th><th>Catégorie</th><th>Stock</th><th>Seuil</th><th>Visé</th><th>Fournisseur</th><th></th></tr></thead><tbody>'+
      l.map(a => { const st = s.niveau.get(a.id) || 0, bas = a.actif && st <= Number(a.seuil_mini);
        return '<tr class="'+(a.actif ? "" : "off")+(bas ? " bas" : "")+'"><td><b>'+esc(a.designation)+'</b>'+(a.reference ? '<br><small>'+esc(a.reference)+'</small>' : '')+(a.actif ? '' : ' <small>(retiré)</small>')+'</td><td>'+esc(a.categorie || "")+'</td><td><b>'+esc(nb(st))+'</b> '+esc(a.unite)+'</td><td>'+esc(nb(a.seuil_mini))+'</td><td>'+esc(a.stock_cible != null ? nb(a.stock_cible) : "")+'</td><td>'+esc(a.fournisseur || "")+'</td><td><button class="btn ghost petit" data-st-art="'+esc(a.id)+'">Modifier</button></td></tr>'; }).join("")+'</tbody></table></div>'
    : '<p class="empty">Aucun article. Ajoute-les un par un, ou importe ta liste depuis Excel (colonnes : référence ; désignation ; catégorie ; unité ; seuil ; visé ; fournisseur ; stock).</p>');
}
function htmlParChantier(s){
  const m = moisChoisi, l = s.mvts.filter(v => v.chantier_id && moisDe(v.cree_le) === m && (v.type === "sortie" || v.type === "retour"));
  const art = new Map(s.articles.map(a => [a.id, a])), parCh = new Map();
  l.forEach(v => { const k = v.chantier_id; const o = parCh.get(k) || { ch:v.chantiers || {}, lignes:new Map() }; o.lignes.set(v.article_id, (o.lignes.get(v.article_id) || 0) - Number(v.quantite)); parCh.set(k, o); });
  return selecteurMois(s)+(parCh.size ? [...parCh.values()].sort((a, b) => String(a.ch.client_nom).localeCompare(String(b.ch.client_nom))).map(o => '<div class="box"><h3>'+esc(o.ch.client_nom || "Chantier")+(o.ch.ville ? ' <small>'+esc(o.ch.ville)+'</small>' : '')+'</h3><ul class="sbi-docs">'+
      [...o.lignes].filter(([, q]) => q !== 0).map(([id, q]) => { const a = art.get(id) || {}; return '<li><b>'+esc(nb(q))+' '+esc(a.unite || "")+'</b> '+esc(a.designation || "?")+(a.reference ? ' <small>'+esc(a.reference)+'</small>' : '')+'</li>'; }).join("")+'</ul></div>').join("")
    : '<p class="empty">Aucun matériel noté sur les chantiers en '+esc(moisTexte(m).toLowerCase())+'.</p>');
}
function selecteurMois(s){
  const mois = [...new Set(s.mvts.map(v => moisDe(v.cree_le)).concat([moisDe(Date.now())]))].sort().reverse();
  return '<label class="f" style="max-width:280px">Mois<select id="st-mois">'+mois.map(m => '<option value="'+m+'"'+(m === moisChoisi ? " selected" : "")+'>'+esc(moisTexte(m))+'</option>').join("")+'</select></label>';
}
function compteRendu(s, m){
  const avant = m + "-01", art = s.articles, lignes = [];
  for(const a of art){
    const mv = s.mvts.filter(v => v.article_id === a.id);
    const debut = mv.filter(v => moisDe(v.cree_le) < m).reduce((t, v) => t + Number(v.quantite), 0);
    const dans = mv.filter(v => moisDe(v.cree_le) === m), som = t => dans.filter(v => v.type === t).reduce((x, v) => x + Number(v.quantite), 0);
    const fin = debut + dans.reduce((t, v) => t + Number(v.quantite), 0);
    const r = { a, debut, entrees:som("entree"), sorties:-som("sortie"), retours:som("retour"), inventaire:som("inventaire"), fin, conso:-som("sortie") - som("retour") };
    if(dans.length || debut || a.actif) lignes.push(r);
  }
  return { lignes, avant };
}
function htmlCompteRendu(s){
  const m = moisChoisi, cr = compteRendu(s, m), actuel = m === moisDe(Date.now());
  const cmd = s.articles.map(a => ({ a, st:s.niveau.get(a.id) || 0, q:aCommander(a, s.niveau.get(a.id) || 0) })).filter(o => o.q > 0);
  const parF = new Map(); cmd.forEach(o => { const k = o.a.fournisseur || "Fournisseur non précisé"; parF.set(k, (parF.get(k) || []).concat([o])); });
  return selecteurMois(s)+
    '<div class="box"><h3>Matériel à commander <small>stock actuel</small></h3>'+(cmd.length ? [...parF].map(([f, l]) => '<h4>'+esc(f)+'</h4><ul class="sbi-docs">'+l.map(o => '<li><b>'+esc(nb(o.q))+' '+esc(o.a.unite)+'</b> '+esc(o.a.designation)+(o.a.reference ? ' <small>'+esc(o.a.reference)+'</small>' : '')+' <span class="hint">(en stock : '+esc(nb(o.st))+', seuil '+esc(nb(o.a.seuil_mini))+')</span></li>').join("")+'</ul>').join("")+
      '<div class="plan-nav"><button class="btn" data-st-csv="commande">Télécharger la liste à commander (Excel)</button><button class="btn ghost" data-st-copier>Copier pour un mail</button></div>'
      : '<p class="hint">Rien à commander : tous les articles sont au-dessus de leur seuil.</p>')+'</div>'+
    '<div class="box"><h3>Compte rendu de '+esc(moisTexte(m).toLowerCase())+(actuel ? ' <small>mois en cours</small>' : '')+'</h3>'+
      '<div class="tbl-wrap"><table class="sbi-heures st-table"><thead><tr><th>Article</th><th>Début</th><th>Reçu</th><th>Pris</th><th>Rendu</th><th>Inventaire</th><th>Fin</th></tr></thead><tbody>'+
      cr.lignes.map(r => '<tr><td><b>'+esc(r.a.designation)+'</b>'+(r.a.reference ? '<br><small>'+esc(r.a.reference)+'</small>' : '')+'</td><td>'+esc(nb(r.debut))+'</td><td>'+(r.entrees ? "+" + esc(nb(r.entrees)) : "")+'</td><td>'+(r.sorties ? "−" + esc(nb(r.sorties)) : "")+'</td><td>'+(r.retours ? "+" + esc(nb(r.retours)) : "")+'</td><td>'+(r.inventaire ? (r.inventaire > 0 ? "+" : "−") + esc(nb(Math.abs(r.inventaire))) : "")+'</td><td><b>'+esc(nb(r.fin))+'</b> '+esc(r.a.unite)+'</td></tr>').join("")+
      '</tbody></table></div><p class="hint">Début et fin : stock au premier et au dernier jour du mois. « Inventaire » : écart corrigé lors d’un comptage.</p>'+
      '<button class="btn" data-st-csv="mois">Télécharger le compte rendu (Excel)</button></div>';
}
function telecharger(nom, lignes){
  const c = v => { const s = String(v ?? ""); return /[;"\n]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s; };
  const blob = new Blob(["\ufeff" + lignes.map(l => l.map(c).join(";")).join("\r\n") + "\r\n"], { type:"text/csv;charset=utf-8" });
  X().download(blob, nom.replace(/[\\/:*?"<>|]/g, " "));
}
function csvCommande(s){
  const l = s.articles.map(a => ({ a, st:s.niveau.get(a.id) || 0, q:aCommander(a, s.niveau.get(a.id) || 0) })).filter(o => o.q > 0).sort((x, y) => String(x.a.fournisseur || "").localeCompare(String(y.a.fournisseur || "")));
  telecharger("Matériel à commander " + new Date().toLocaleDateString("sv-SE") + ".csv", [["Fournisseur","Référence","Désignation","Quantité","Unité","En stock","Seuil"]].concat(l.map(o => [o.a.fournisseur || "", o.a.reference || "", o.a.designation, nb(o.q), o.a.unite, nb(o.st), nb(o.a.seuil_mini)])));
}
function csvMois(s){
  const cr = compteRendu(s, moisChoisi);
  const parCh = new Map(); s.mvts.filter(v => v.chantier_id && moisDe(v.cree_le) === moisChoisi && (v.type === "sortie" || v.type === "retour")).forEach(v => { const k = ((v.chantiers || {}).client_nom || "?") + "|" + v.article_id; parCh.set(k, (parCh.get(k) || 0) - Number(v.quantite)); });
  const art = new Map(s.articles.map(a => [a.id, a]));
  telecharger("Stock compte rendu " + moisChoisi + ".csv", [["Compte rendu du stock — " + moisTexte(moisChoisi)], [], ["Référence","Désignation","Unité","Stock début","Reçu","Pris","Rendu","Inventaire","Stock fin"]]
    .concat(cr.lignes.map(r => [r.a.reference || "", r.a.designation, r.a.unite, nb(r.debut), nb(r.entrees), nb(r.sorties), nb(r.retours), nb(r.inventaire), nb(r.fin)]))
    .concat([[], ["Matériel utilisé par chantier"], ["Chantier","Référence","Désignation","Quantité","Unité"]])
    .concat([...parCh].filter(([, q]) => q).sort().map(([k, q]) => { const [cl, id] = k.split("|"), a = art.get(id) || {}; return [cl, a.reference || "", a.designation || "", nb(q), a.unite || ""]; })));
}
function texteCommande(s){
  const l = s.articles.map(a => ({ a, q:aCommander(a, s.niveau.get(a.id) || 0) })).filter(o => o.q > 0), parF = new Map();
  l.forEach(o => { const k = o.a.fournisseur || "Fournisseur non précisé"; parF.set(k, (parF.get(k) || []).concat([o])); });
  return [...parF].map(([f, ll]) => f + " :\n" + ll.map(o => "- " + nb(o.q) + " " + o.a.unite + " " + o.a.designation + (o.a.reference ? " (" + o.a.reference + ")" : "")).join("\n")).join("\n\n");
}
function feuilleArticle(a){
  const x = X(), n = !a; a = a || { unite:"u", seuil_mini:0, lot_commande:1, actif:true };
  const sh = x.sheet('<h3>'+(n ? "Nouvel article" : "Modifier l’article")+'</h3><p class="warn">Visible par les équipes dans leur application : pas de prix.</p>'+
    '<label class="f">Désignation<input id="sa-d" maxlength="300" value="'+esc(a.designation || "")+'" placeholder="Ex. Pot à boue magnétique 1&quot;"></label>'+
    '<label class="f">Référence<input id="sa-r" maxlength="120" value="'+esc(a.reference || "")+'"></label>'+
    '<label class="f">Catégorie<input id="sa-c" maxlength="80" value="'+esc(a.categorie || "")+'" placeholder="Hydraulique, Cuivre, Électricité…"></label>'+
    '<label class="f">Unité<input id="sa-u" maxlength="12" value="'+esc(a.unite)+'" placeholder="u, m, rouleau, boîte"></label>'+
    '<label class="f">Seuil de commande <small>(à ce niveau ou en dessous, l’article passe dans la liste à commander)</small><input id="sa-s" inputmode="decimal" value="'+esc(nb(a.seuil_mini))+'"></label>'+
    '<label class="f">Niveau visé après commande <small>(facultatif)</small><input id="sa-v" inputmode="decimal" value="'+esc(a.stock_cible != null ? nb(a.stock_cible) : "")+'"></label>'+
    '<label class="f">Commander par lots de<input id="sa-l" inputmode="decimal" value="'+esc(nb(a.lot_commande))+'"></label>'+
    '<label class="f">Fournisseur habituel<input id="sa-f" maxlength="120" value="'+esc(a.fournisseur || "")+'"></label>'+
    (n ? '<label class="f">Stock actuel <small>(compté aujourd’hui)</small><input id="sa-st" inputmode="decimal" value="0"></label>' : '<label class="f chk"><input type="checkbox" id="sa-a"'+(a.actif ? " checked" : "")+'> Article proposé aux équipes</label>')+
    '<button class="primary" id="sa-ok">Enregistrer</button><button class="btn ghost" data-close>Annuler</button>');
  const num = id => { const v = String(sh.querySelector(id).value).trim().replace(",", "."); return v === "" ? null : Number(v); };
  sh.querySelector("#sa-ok").addEventListener("click", async ev => {
    const corps = { designation:sh.querySelector("#sa-d").value.trim(), reference:sh.querySelector("#sa-r").value.trim() || null, categorie:sh.querySelector("#sa-c").value.trim() || null,
      unite:sh.querySelector("#sa-u").value.trim() || "u", seuil_mini:num("#sa-s") || 0, stock_cible:num("#sa-v"), lot_commande:num("#sa-l") || 1, fournisseur:sh.querySelector("#sa-f").value.trim() || null };
    if(!n) corps.actif = sh.querySelector("#sa-a").checked;
    if(!corps.designation) return x.toast("Indique la désignation.");
    if([corps.seuil_mini, corps.lot_commande, corps.stock_cible].some(v => v != null && !(v >= 0))) return x.toast("Quantités invalides.");
    ev.target.disabled = true;
    try{
      if(n){ const r = await SB().rest("stock_articles", { method:"POST", prefer:"return=representation", body:Object.assign({ actif:true }, corps) }); const st = num("#sa-st");
        if(st) await SB().rest("stock_mouvements", { method:"POST", prefer:"return=minimal", body:{ article_id:r[0].id, type:"inventaire", quantite:st, commentaire:"Stock initial" } }); }
      else await SB().rest("stock_articles?id=eq." + a.id, { method:"PATCH", prefer:"return=minimal", body:corps });
      x.closeSheet(); x.toast("Article enregistré"); vueStock(x.view);
    }catch(e){ ev.target.disabled = false; echec(/duplicate|unique/i.test(e.message) ? { message:"Cette référence existe déjà." } : e); }
  });
}
/* Réception de commande (entrée) ou inventaire (stock compté → écart enregistré). */
function feuilleMouvement(type){
  const x = X(), s = stockEtat, l = s.articles.filter(a => a.actif);
  const sh = x.sheet('<h3>'+(type === "entree" ? "Réception de commande" : "Inventaire")+'</h3><p class="hint">'+(type === "entree" ? "Indique les quantités reçues ; laisse vide les autres articles." : "Indique le stock compté ; l’écart avec le stock calculé est enregistré. Laisse vide les articles non comptés.")+'</p>'+
    '<label class="f">Chercher<input id="sm-q" type="search" placeholder="Filtrer la liste"></label>'+
    '<div class="tbl-wrap"><table class="sbi-heures st-table"><thead><tr><th>Article</th><th>Stock calculé</th><th>'+(type === "entree" ? "Reçu" : "Compté")+'</th></tr></thead><tbody>'+
    l.map(a => '<tr data-nom="'+esc(norm(a.designation + " " + (a.reference || "") + " " + (a.categorie || "")))+'"><td>'+esc(a.designation)+(a.reference ? '<br><small>'+esc(a.reference)+'</small>' : '')+'</td><td>'+esc(nb(s.niveau.get(a.id) || 0))+' '+esc(a.unite)+'</td><td><input class="sm-n" data-id="'+esc(a.id)+'" inputmode="decimal" style="max-width:110px"></td></tr>').join("")+'</tbody></table></div>'+
    '<label class="f">Commentaire <small>(n° de bon de livraison, fournisseur…)</small><input id="sm-c" maxlength="300"></label>'+
    '<button class="primary" id="sm-ok">Enregistrer</button><button class="btn ghost" data-close>Annuler</button>');
  sh.querySelector("#sm-q").addEventListener("input", e => { const q = norm(e.target.value); sh.querySelectorAll("tr[data-nom]").forEach(tr => tr.hidden = !!q && !tr.dataset.nom.includes(q)); });
  sh.querySelector("#sm-ok").addEventListener("click", async ev => {
    const com = sh.querySelector("#sm-c").value.trim() || null, corps = [];
    for(const i of sh.querySelectorAll(".sm-n")){
      const v = String(i.value).trim().replace(",", "."); if(v === "") continue; const q = Number(v);
      if(!(q >= 0)) return x.toast("Quantité invalide.");
      if(type === "entree"){ if(q > 0) corps.push({ article_id:i.dataset.id, type, quantite:q, commentaire:com }); }
      else { const ecart = Math.round((q - (s.niveau.get(i.dataset.id) || 0)) * 100) / 100; if(ecart) corps.push({ article_id:i.dataset.id, type, quantite:ecart, commentaire:com || "Inventaire : " + nb(q) + " compté(s)" }); }
    }
    if(!corps.length) return x.toast(type === "entree" ? "Aucune quantité reçue." : "Aucun écart avec le stock calculé.");
    ev.target.disabled = true;
    try{ await SB().rest("stock_mouvements", { method:"POST", prefer:"return=minimal", body:corps }); x.closeSheet(); x.toast(corps.length + " ligne(s) enregistrée(s)"); vueStock(x.view); }
    catch(e){ ev.target.disabled = false; echec(e); }
  });
}
/* Import d'une liste d'articles copiée depuis Excel (une ligne par article, colonnes séparées par tabulation ou ;). */
function feuilleImport(){
  const x = X();
  const sh = x.sheet('<h3>Importer des articles</h3><p class="hint">Copie les lignes depuis Excel et colle-les ici. Colonnes dans cet ordre : <b>référence ; désignation ; catégorie ; unité ; seuil ; visé ; fournisseur ; stock actuel</b>. Une référence déjà connue met l’article à jour (le stock n’est alors pas modifié).</p>'+
    '<textarea id="si-t" rows="10" placeholder="POT-1&#9;Pot à boue magnétique 1&quot;&#9;Hydraulique&#9;u&#9;2&#9;6&#9;Rexel&#9;3"></textarea><p class="hint" id="si-info"></p>'+
    '<button class="primary" id="si-ok">Importer</button><button class="btn ghost" data-close>Annuler</button>');
  const lire = () => sh.querySelector("#si-t").value.split(/\r?\n/).map(l => l.split(/\t|;/).map(c => c.trim())).filter(c => c.length >= 2 && c[1] && !/^d[ée]signation$/i.test(c[1]));
  const num = v => { v = String(v || "").replace(",", ".").trim(); return v === "" || isNaN(Number(v)) ? null : Number(v); };
  sh.querySelector("#si-t").addEventListener("input", () => { sh.querySelector("#si-info").textContent = lire().length + " article(s) reconnu(s)."; });
  sh.querySelector("#si-ok").addEventListener("click", async ev => {
    const l = lire(); if(!l.length) return x.toast("Aucune ligne reconnue.");
    ev.target.disabled = true; let n = 0;
    const parRef = new Map(stockEtat.articles.filter(a => a.reference).map(a => [norm(a.reference), a]));
    try{
      for(const c of l){
        const corps = { reference:c[0] || null, designation:c[1].slice(0, 300), categorie:c[2] || null, unite:(c[3] || "u").slice(0, 12), seuil_mini:num(c[4]) || 0, stock_cible:num(c[5]), fournisseur:c[6] || null };
        const ex = corps.reference && parRef.get(norm(corps.reference));
        if(ex) await SB().rest("stock_articles?id=eq." + ex.id, { method:"PATCH", prefer:"return=minimal", body:corps });
        else { const r = await SB().rest("stock_articles", { method:"POST", prefer:"return=representation", body:Object.assign({ actif:true, lot_commande:1 }, corps) }); const st = num(c[7]);
          if(st) await SB().rest("stock_mouvements", { method:"POST", prefer:"return=minimal", body:{ article_id:r[0].id, type:"inventaire", quantite:st, commentaire:"Stock initial (import)" } }); }
        n++;
      }
      x.closeSheet(); x.toast(n + " article(s) importé(s)"); vueStock(x.view);
    }catch(e){ ev.target.disabled = false; echec(e); x.toast(n + " importé(s) avant l’erreur : " + e.message); }
  });
}

/* ---------- fiche client (onglet Dossier chantier) : échanges et matériel utilisé ---------- */
function filChantier(e){
  const l = (e.messages || []).slice().sort((a, b) => a.cree_le.localeCompare(b.cree_le));
  const ouverts = l.filter(m => m.probleme && m.statut === "ouvert").length;
  let h = '<h4>Échanges avec l’équipe'+(ouverts ? ' <span class="tr-pb">'+ouverts+' problème'+(ouverts > 1 ? "s" : "")+' en cours</span>' : '')+'</h4>';
  h += l.length ? '<ul class="sbi-docs">'+l.slice(-4).map(m => '<li'+(m.probleme && m.statut === "ouvert" ? ' class="manque"' : '')+'>'+(m.probleme ? '<b>'+(m.statut === "resolu" ? "Problème réglé" : "Problème")+'</b> · ' : '')+'<b>'+esc(m.auteur_nom || "")+'</b> : '+esc(m.texte.slice(0, 160))+' <small>'+esc(quandFr(m.cree_le))+'</small></li>').join("")+'</ul>' : '<p class="hint">Aucun message.</p>';
  return h + '<button class="btn ghost petit" data-tr-fil="'+esc(e.id)+'">'+(l.length ? "Voir tout et répondre" : "Écrire à l’équipe")+'</button>';
}
function materielChantier(e){
  const tot = new Map();
  (e.stock_mouvements || []).filter(m => m.type === "sortie" || m.type === "retour").forEach(m => { const a = m.stock_articles || {}; const o = tot.get(m.article_id) || { a, q:0 }; o.q -= Number(m.quantite); tot.set(m.article_id, o); });
  const l = [...tot.values()].filter(o => o.q);
  return '<h4>Matériel pris dans le stock</h4>'+(l.length ? '<ul class="sbi-docs">'+l.map(o => '<li><b>'+esc(nb(o.q))+' '+esc(o.a.unite || "")+'</b> '+esc(o.a.designation || "?")+(o.a.reference ? ' <small>'+esc(o.a.reference)+'</small>' : '')+'</li>').join("")+'</ul>' : '<p class="hint">Rien de noté par l’équipe pour ce chantier.</p>');
}

/* ---------- clics ---------- */
document.addEventListener("click", async e => {
  const b = e.target.closest("button"); if(!b || !X() || !X().S.ready) return;
  const v = X().view;
  if(b.dataset.trOnglet){ onglet = b.dataset.trOnglet; vueTerrain(v); return; }
  if(b.dataset.trFiltre){ filtre = b.dataset.trFiltre; vueTerrain(v, true); return; }
  if(b.dataset.trFil){ e.preventDefault(); ouvrirFil(b.dataset.trFil).catch(echec); return; }
  if(b.hasAttribute("data-tr-notif")){ Notification.requestPermission().then(() => vueTerrain(v, true)); return; }
  if(b.dataset.stOnglet){ ongletStock = b.dataset.stOnglet; vueStock(v); return; }
  if(b.hasAttribute("data-st-art")){ feuilleArticle(b.dataset.stArt ? stockEtat.articles.find(a => a.id === b.dataset.stArt) : null); return; }
  if(b.dataset.stMvt){ feuilleMouvement(b.dataset.stMvt); return; }
  if(b.hasAttribute("data-st-import")){ feuilleImport(); return; }
  if(b.dataset.stCsv){ if(b.dataset.stCsv === "commande") csvCommande(stockEtat); else csvMois(stockEtat); return; }
  if(b.hasAttribute("data-st-copier")){ try{ await navigator.clipboard.writeText(texteCommande(stockEtat)); X().toast("Liste copiée : colle-la dans ton mail"); }catch(err){ X().toast("Copie impossible sur ce navigateur."); } return; }
}, true);
document.addEventListener("change", e => { if(e.target.id === "st-mois"){ moisChoisi = e.target.value; vueStock(X().view); } });

self.CRMTER = { vueTerrain, vueStock, cloche, filChantier, materielChantier };
// première lecture de la cloche une fois le CRM prêt
const attendre = setInterval(() => { if(X() && X().S && X().S.ready){ clearInterval(attendre); cloche(); } }, 1500);
})();
