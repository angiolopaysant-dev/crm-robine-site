/* Interventions des techniciens (SAV, dépannage, entretien) — côté bureau (CRM).
   Données : _app/dossiers.json → <dossier>.interventions[] (dépôt Git, source de vérité).
   La synchronisation publie dans Supabase une liste blanche de champs techniques (jamais de prix)
   pour les seuls techniciens affectés ; leur rapport d'intervention revient ici (lecture Supabase)
   et en copie texte dans Clients/<Nom>/interventions/.
   Dépend de : self.CRMX (app.js), self.CRMI (installateurs.js), self.TECH (chantiers/technique.js). */
(function(){
"use strict";
const X = () => self.CRMX, T = () => self.TECH, SB = () => self.CRMI && self.CRMI.SB;
const esc = s => String(s ?? "").replace(/[&<>"']/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const STATUTS = { planifiee:"Planifiée", faite:"Faite", annulee:"Annulée" };
const pidDe = (f, it) => f.id + "/i-" + String(it.id).toLowerCase().replace(/^i-/, "").replace(/[^a-z0-9_-]/g, "");
const nouvelId = () => "i-" + Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
const liste = f => ((X().D(f.id).interventions) || []).slice().sort((a, b) => (b.date || "9999").localeCompare(a.date || "9999"));

/* ---------- état des rapports (Supabase, si connecté) ---------- */
const etat = new Map(); // dossier → { t, parPid: {pid: {chantier, rapport}} } | "…" | {erreur}
function chargerEtat(f, force){
  const sb = SB(); if(!sb || !sb.connecte()) return;
  const e = etat.get(f.id);
  if(e === "…" || (!force && e && e.t && Date.now() - e.t < 120000)) return;
  etat.set(f.id, "…");
  sb.rest("chantiers?select=projet_id,statut,maj_le,technique,rapports(statut,resultat,maj_le,contenu)&projet_id=like." + encodeURIComponent(f.id + "/*"))
    .then(r => { const parPid = {}; (r || []).forEach(c => parPid[c.projet_id] = { chantier:c, rapport:(Array.isArray(c.rapports) ? c.rapports[0] : c.rapports) || null }); etat.set(f.id, { t:Date.now(), parPid }); X().rerender(); })
    .catch(err => { etat.set(f.id, { t:Date.now(), erreur:err.message }); });
}
const infoPid = (f, pid) => { const e = etat.get(f.id); return e && e.parPid ? e.parPid[pid] : undefined; };

/* ---------- bloc dans la fiche client ---------- */
function bloc(f){
  if(!f || f.type === "fournisseur") return "";
  const x = X(), l = liste(f), sb = SB(), connecte = sb && sb.connecte();
  if(connecte) chargerEtat(f);
  const ligne = it => {
    const pid = pidDe(f, it), info = connecte ? infoPid(f, pid) : undefined, r = info && info.rapport;
    const e = it.equipement || {}, quoi = [e.marque, e.gamme, e.modele_ext].filter(Boolean).join(" ");
    const rap = !connecte ? "" : info === undefined ? "" : !info ? '<span class="tk-etat">pas encore publiée</span>'
      : r ? '<span class="tk-etat '+(r.statut === "termine" ? esc(r.resultat || "") : "brouillon")+'">'+(r.statut === "termine" ? "Rapport : " + esc(T().RESULTATS[r.resultat] || "terminé") : "Rapport en cours")+'</span>' : '<span class="tk-etat">publiée · pas de rapport</span>';
    return '<li class="box tk-int '+esc(it.type)+(it.statut === "annulee" ? " off" : "")+'"><div class="tk-int-h"><span class="tk-badge '+esc(it.type)+'">'+esc(T().NATURES[it.type])+'</span>'+(it.urgence === "urgente" ? '<span class="tk-badge urgent">Urgent</span>' : "")+
      '<b>'+esc(it.date ? x.frDate(it.date) + (it.demi ? " " + (it.demi === "matin" ? "matin" : "après-midi") : "") : "Date à fixer")+'</b><span class="hint">'+esc((it.techniciens || []).join(", ") || "aucun technicien")+' · '+esc(STATUTS[it.statut] || "Planifiée")+'</span></div>'+
      '<p>'+esc([quoi, (it.panne && it.panne.code_erreur) ? "code " + it.panne.code_erreur : "", ((it.panne && it.panne.categories) || []).slice(0, 2).join(", ")].filter(Boolean).join(" · ") || "—")+'</p>'+rap+
      '<div class="tk-act">'+(r ? '<button class="btn ghost" data-int-rapport="'+esc(it.id)+'">Voir le rapport</button>' : "")+
      (x.S.canEdit && it.statut !== "annulee" ? '<button class="btn ghost" data-int-edit="'+esc(it.id)+'">Modifier</button>'+(it.statut !== "faite" ? '<button class="btn ghost" data-int-faite="'+esc(it.id)+'">Clôturer</button>' : "") : "")+'</div>'+
      (connecte && self.CRMI && self.CRMI.boutonEnvoi && it.statut !== "annulee" && it.statut !== "faite" && (it.techniciens || []).length ? self.CRMI.boutonEnvoi(pid) : "")+'</li>';
  };
  return '<section class="tk-section"><div class="sechead"><h3 style="margin:0">Interventions techniciens <small class="hint">SAV, dépannage, entretien</small></h3>'+(x.S.canEdit ? '<button class="btn ghost" data-int-new="'+esc(f.id)+'">+ Intervention</button>' : "")+'</div>'+
    (l.length ? '<ul class="list">'+l.map(ligne).join("")+'</ul>' : '<p class="empty">Aucune intervention. « + Intervention » crée un SAV, un dépannage ou un entretien et l’envoie au technicien choisi.</p>')+
    (l.length && sb && !connecte ? '<p class="hint">Connecte-toi à l’espace installateurs pour suivre les rapports des techniciens.</p><button class="btn ghost" data-sbi="connexion">Se connecter</button>' : "")+'</section>';
}

/* ---------- formulaire technique ---------- */
function equipementsDuClient(f){
  const x = X(), out = [];
  (x.parcItems ? x.parcItems(f) : []).forEach(it => {
    let refs = it.label || "";
    if(it.pid){ const p = (x.projetsOf(f) || []).find(q => q.id === it.pid); if(p && x.refsOfP) refs = x.refsOfP(f, p) || refs; }
    const g = T().devinerRefs(refs);
    out.push({ label: it.label + (it.marque ? " — " + it.marque : ""), energie: it.energie, marque: it.marque || g.marque, gamme: g.gamme, modele_ext: g.modele_ext, modele_int: g.modele_int, references: g.references, mise_en_service: /^\d{4}-\d{2}-\d{2}$/.test(it.pose || "") ? it.pose : "" });
  });
  return out;
}
function formulaire(f, it){
  const x = X(), t = T(), nouveau = !it;
  it = JSON.parse(JSON.stringify(it || { id:nouvelId(), type:"sav", statut:"planifiee", urgence:"normale", techniciens:[], energie:"aireau", equipement:{}, panne:{ categories:[] } }));
  const e = it.equipement || (it.equipement = {}), p = it.panne || (it.panne = { categories:[] });
  const eqs = equipementsDuClient(f);
  const opt = (v, l, cur) => '<option value="'+esc(v)+'"'+(cur === v ? " selected" : "")+'>'+esc(l)+'</option>';
  const tech = [...new Set([...(x.EQUIPE_MES || []), ...(it.techniciens || [])])];
  const sh = x.sheet('<h3>'+(nouveau ? "Nouvelle intervention" : "Intervention")+' — '+esc(f.nom)+'</h3>'+
    '<p class="warn">Tout ce qui est saisi ici est envoyé au technicien : uniquement du technique, jamais de prix.</p>'+
    '<div class="seg tk-seg" id="ti-type">'+["sav","depannage","entretien"].map(k => '<button type="button" data-v="'+k+'" aria-pressed="'+(it.type === k)+'">'+esc(t.NATURES[k])+'</button>').join("")+'</div>'+
    '<div class="row2"><label class="f">Date<input type="date" id="ti-date" value="'+esc(it.date || "")+'"></label><label class="f">Demi-journée<select id="ti-demi">'+opt("", "Journée / à préciser", it.demi || "")+opt("matin", "Matin", it.demi)+opt("apres-midi", "Après-midi", it.demi)+'</select></label></div>'+
    '<div class="f"><span>Technicien(s)</span><div class="equipe">'+tech.map(n => '<button type="button" class="eqb" data-ti-tech="'+esc(n)+'" aria-pressed="'+(it.techniciens || []).includes(n)+'">'+esc(n)+'</button>').join("")+'</div></div>'+
    '<label class="chk"><input type="checkbox" id="ti-urg"'+(it.urgence === "urgente" ? " checked" : "")+'> Urgent (client sans chauffage ou sans eau chaude…)</label>'+
    '<h4 class="tk-h">Équipement</h4>'+
    (eqs.length ? '<label class="f">Reprendre un équipement du parc du client<select id="ti-parc"><option value="">— choisir —</option>'+eqs.map((q, i) => '<option value="'+i+'">'+esc(q.label)+'</option>').join("")+'</select></label>' : "")+
    '<div class="row2"><label class="f">Énergie<select id="ti-en">'+Object.entries(t.ENERGIES).map(([k, l]) => opt(k, l, it.energie)).join("")+'</select></label>'+
    '<label class="f">Fluide<input id="ti-fluide" list="ti-fl" value="'+esc(e.fluide || "")+'"><datalist id="ti-fl">'+t.FLUIDES.map(v => '<option value="'+esc(v)+'">').join("")+'</datalist></label></div>'+
    '<div class="row2"><label class="f">Marque<input id="ti-marque" list="ti-ma" value="'+esc(e.marque || "")+'"><datalist id="ti-ma">'+Object.keys(t.MARQUES).map(v => '<option value="'+esc(v)+'">').join("")+'</datalist></label>'+
    '<label class="f">Gamme<input id="ti-gamme" list="ti-ga" value="'+esc(e.gamme || "")+'"><datalist id="ti-ga"></datalist></label></div>'+
    '<div class="row2"><label class="f">Unité extérieure (modèle)<input id="ti-mext" value="'+esc(e.modele_ext || "")+'" style="text-transform:uppercase"></label><label class="f">N° de série ext.<input id="ti-sext" value="'+esc(e.serie_ext || "")+'"></label></div>'+
    '<div class="row2"><label class="f">Unité intérieure / module hydraulique<input id="ti-mint" value="'+esc(e.modele_int || "")+'" style="text-transform:uppercase"></label><label class="f">N° de série int.<input id="ti-sint" value="'+esc(e.serie_int || "")+'"></label></div>'+
    '<div class="row2"><label class="f">Puissance (kW)<input id="ti-kw" inputmode="decimal" value="'+esc(e.puissance_kw || "")+'"></label><label class="f">Charge de fluide (kg)<input id="ti-kg" inputmode="decimal" value="'+esc(e.charge_kg || "")+'"></label></div>'+
    '<div class="row2"><label class="f">Mise en service<input type="date" id="ti-mes" value="'+esc(e.mise_en_service || "")+'"></label><label class="f">Garantie<select id="ti-gar">'+opt("", "—", e.garantie || "")+opt("oui", "Sous garantie", e.garantie)+opt("non", "Hors garantie", e.garantie)+opt("a_verifier", "À vérifier", e.garantie)+'</select></label></div>'+
    '<div class="row2"><label class="f">Emplacement<input id="ti-empl" value="'+esc(e.emplacement || "")+'" placeholder="Ex. UE pignon nord, module au garage"></label><label class="chk" style="align-self:end"><input type="checkbox" id="ti-contrat"'+(e.contrat ? " checked" : "")+'> Contrat d’entretien</label></div>'+
    '<div id="ti-panne"><h4 class="tk-h">Panne signalée</h4>'+
      '<div class="chips tk-sym">'+t.SYMPTOMES.map(s => '<button type="button" class="chip" data-ti-sym="'+esc(s)+'" aria-pressed="'+(p.categories || []).includes(s)+'">'+esc(s)+'</button>').join("")+'</div>'+
      '<div class="row2"><label class="f">Code défaut affiché<input id="ti-code" value="'+esc(p.code_erreur || "")+'" placeholder="Ex. U4, H75, E6" style="text-transform:uppercase"></label><label class="f">Depuis<input id="ti-depuis" value="'+esc(p.depuis || "")+'" placeholder="Ex. depuis lundi, après une coupure"></label></div>'+
      '<label class="f">Description par le client<textarea id="ti-desc" rows="3" maxlength="3000">'+esc(p.description || "")+'</textarea></label></div>'+
    '<label class="f">Accès et consignes pour le technicien<textarea id="ti-cons" rows="2" maxlength="2000" placeholder="Code portail, présence du client, clé, animal…">'+esc(it.consignes || "")+'</textarea></label>'+
    '<p class="err" id="ti-err" hidden></p><button class="primary" id="ti-ok">'+(nouveau ? "Créer et envoyer au technicien" : "Enregistrer")+'</button>'+
    (nouveau ? "" : '<button class="btn ghost" id="ti-annuler">Annuler l’intervention</button>')+'<button class="btn ghost" data-close>Fermer</button>');
  const $s = id => sh.querySelector("#" + id);
  const majGammes = () => { $s("ti-ga").innerHTML = (t.MARQUES[$s("ti-marque").value] || []).map(v => '<option value="'+esc(v)+'">').join(""); };
  const majType = () => { const ty = sh.querySelector("#ti-type [aria-pressed=true]").dataset.v; $s("ti-panne").hidden = ty === "entretien"; };
  majGammes(); majType();
  $s("ti-marque").addEventListener("input", majGammes);
  sh.querySelectorAll("#ti-type button").forEach(b => b.addEventListener("click", ev => { ev.preventDefault(); sh.querySelectorAll("#ti-type button").forEach(y => y.setAttribute("aria-pressed", y === b)); majType(); }));
  sh.querySelectorAll("[data-ti-tech],[data-ti-sym]").forEach(b => b.addEventListener("click", ev => { ev.preventDefault(); ev.stopPropagation(); b.setAttribute("aria-pressed", b.getAttribute("aria-pressed") !== "true"); }));
  const remplir = (id, v) => { if(v && !$s(id).value) $s(id).value = v; };
  if($s("ti-parc")) $s("ti-parc").addEventListener("change", () => { const q = eqs[Number($s("ti-parc").value)]; if(!q) return;
    if(q.energie && t.ENERGIES[q.energie]) $s("ti-en").value = q.energie;
    remplir("ti-marque", q.marque); remplir("ti-gamme", q.gamme); remplir("ti-mext", q.modele_ext); remplir("ti-mint", q.modele_int); remplir("ti-mes", q.mise_en_service);
    if(!q.modele_ext && !q.modele_int && q.references) remplir("ti-empl", "");
    it._references = q.references; majGammes(); });
  const err = m => { $s("ti-err").hidden = !m; $s("ti-err").textContent = m || ""; };
  $s("ti-ok").addEventListener("click", async ev => {
    const v = id => $s(id).value.trim(), num = id => v(id).replace(",", ".");
    const n = Object.assign({}, it, {
      type: sh.querySelector("#ti-type [aria-pressed=true]").dataset.v, date: v("ti-date"), demi: v("ti-demi"),
      techniciens: [...sh.querySelectorAll("[data-ti-tech][aria-pressed=true]")].map(b => b.dataset.tiTech),
      urgence: $s("ti-urg").checked ? "urgente" : "normale", energie: v("ti-en"),
      equipement: { marque:v("ti-marque"), gamme:v("ti-gamme"), modele_ext:v("ti-mext").toUpperCase(), modele_int:v("ti-mint").toUpperCase(), serie_ext:v("ti-sext"), serie_int:v("ti-sint"),
        fluide:v("ti-fluide"), charge_kg:num("ti-kg"), puissance_kw:num("ti-kw"), mise_en_service:v("ti-mes"), garantie:v("ti-gar"), contrat:$s("ti-contrat").checked, emplacement:v("ti-empl"),
        references:(it.equipement && it.equipement.references) || it._references || "" },
      consignes: v("ti-cons"), maj: new Date().toISOString(), par: x.S.me ? x.S.me.login : "",
    });
    n.panne = n.type === "entretien" ? {} : { categories:[...sh.querySelectorAll("[data-ti-sym][aria-pressed=true]")].map(b => b.dataset.tiSym), code_erreur:v("ti-code").toUpperCase(), depuis:v("ti-depuis"), description:v("ti-desc") };
    delete n._references; if(nouveau) n.cree = n.maj;
    Object.keys(n.equipement).forEach(k => { if(n.equipement[k] === "" || n.equipement[k] === false) delete n.equipement[k]; });
    const prix = /\d\s*(€|eur\b|euros?\b|\bht\b|\bttc\b)/i;
    if([n.consignes, n.panne.description].some(s => prix.test(s || "")) && !confirm("Un prix semble être écrit. Le technicien le verra. Enregistrer quand même ?")) return;
    if(!n.techniciens.length && !confirm("Aucun technicien choisi : l’intervention ne sera visible par personne. Enregistrer quand même ?")) return;
    ev.target.disabled = true; err("");
    try{ await enregistrer(f, n, (nouveau ? "Intervention créée : " : "Intervention modifiée : ") + t.NATURES[n.type] + " " + f.nom);
      x.closeSheet(); x.toast(n.techniciens.length ? "Intervention enregistrée : chez le technicien d’ici quelques minutes" : "Intervention enregistrée"); x.rerender(); }
    catch(e2){ ev.target.disabled = false; err(e2.message || "Enregistrement impossible"); }
  });
  if($s("ti-annuler")) $s("ti-annuler").addEventListener("click", async () => {
    if(!confirm("Annuler cette intervention ? Le technicien ne la verra plus.")) return;
    try{ await enregistrer(f, Object.assign({}, it, { statut:"annulee", maj:new Date().toISOString() }), "Intervention annulée : " + f.nom); x.closeSheet(); x.toast("Intervention annulée"); x.rerender(); }catch(e2){ x.failToast(e2); }
  });
}
async function enregistrer(f, it, message){
  const x = X(); x.requireEdit();
  const nv = await x.updateJson("_app/dossiers.json", {}, o => { const cur = o[f.id] || {}; const l = (cur.interventions || []).filter(y => y.id !== it.id).concat([it]); o[f.id] = Object.assign({}, cur, { interventions:l, maj:new Date().toISOString() }); return o; }, message);
  if(nv) x.S.dossiers = nv;
}

/* ---------- rapport et clôture ---------- */
function voirRapport(f, it){
  const x = X(), info = infoPid(f, pidDe(f, it)); if(!info || !info.rapport) return;
  x.sheet('<h3>Rapport — '+esc(T().NATURES[it.type])+' — '+esc(f.nom)+'</h3><p class="hint">'+esc(it.date ? x.frDate(it.date) : "")+' · '+esc((it.techniciens || []).join(", "))+' · mis à jour le '+esc(x.frDate(info.rapport.maj_le.slice(0, 10)))+' à '+esc(info.rapport.maj_le.slice(11, 16))+'</p>'+
    T().ficheHtml(info.chantier && info.chantier.technique || { equipement:it.equipement, panne:it.panne }, it.type)+T().rapportHtml(info.rapport, it.energie, it.type)+
    '<p class="hint">Copie texte dans le dossier du client (Clients/'+esc(f.nom)+'/interventions/) dans la demi-heure qui suit la fin du rapport.</p><button class="btn ghost" data-close>Fermer</button>');
}
async function cloturer(f, it){
  const x = X(), info = infoPid(f, pidDe(f, it)), r = info && info.rapport;
  const res = r && r.statut === "termine" ? T().RESULTATS[r.resultat] || "terminé" : "";
  if(!confirm("Marquer cette intervention comme faite ?" + (r && r.statut === "termine" ? "\nRapport du technicien : " + res : "\n(Pas encore de rapport terminé du technicien.)"))) return;
  try{
    const k = (r && r.contenu) || {};
    await enregistrer(f, Object.assign({}, it, { statut:"faite", faite_le:x.today(), maj:new Date().toISOString() }), "Intervention faite : " + f.nom);
    const e = it.equipement || {}, equip = [e.marque, e.gamme, e.modele_ext].filter(Boolean).join(" ");
    const resume = [T().NATURES[it.type] + " (" + ((it.techniciens || []).join(", ") || "technicien") + ")", res, k.codes ? "codes " + k.codes : "", k.travaux ? String(k.travaux).slice(0, 200) : ""].filter(Boolean).join(" — ");
    if(it.type === "entretien" && x.addEntretien) await x.addEntretien(f.id, { date: it.date || x.today(), equip, note: resume });
    if(x.envoyer) await x.envoyer({ client:f.nom, fiche:f.chemin, type:"historique", texte:"- " + (it.date || x.today()) + " — " + resume });
    x.toast("Intervention clôturée"); x.rerender();
  }catch(e2){ x.failToast(e2); }
}

/* ---------- planning : lignes des techniciens ---------- */
function planItems(){
  const x = X(), out = [];
  x.clients().forEach(f => (X().D(f.id).interventions || []).forEach(it => {
    if(!it.date || it.statut === "annulee") return;
    out.push({ f, it, deb:it.date, fin:it.date, eq:(it.techniciens || []).map(c => String(c).toUpperCase()), p:{ id:"i", energie:it.energie || "aireau", deb_h:it.demi === "apres-midi" ? "apres-midi" : "matin", fin_h:it.demi === "matin" ? "matin" : "apres-midi" },
      hash:"#c-" + encodeURIComponent(f.id), label:T().NATURES[it.type] + (it.urgence === "urgente" ? " urgent" : "") });
  }));
  return out;
}

document.addEventListener("click", e => {
  const b = e.target.closest("button"); if(!b || !X() || !X().S.ready) return;
  const f = id => X().S.fiches.find(q => q.id === id), cur = () => X().S.fiches.find(q => q.id === X().routeIds().id);
  const trouve = id => { const fi = cur(); return fi && [fi, (X().D(fi.id).interventions || []).find(y => y.id === id)]; };
  if(b.dataset.intNew){ e.stopPropagation(); const fi = f(b.dataset.intNew); if(fi) formulaire(fi, null); return; }
  if(b.dataset.intEdit){ e.stopPropagation(); const r = trouve(b.dataset.intEdit); if(r && r[1]) formulaire(r[0], r[1]); return; }
  if(b.dataset.intRapport){ e.stopPropagation(); const r = trouve(b.dataset.intRapport); if(r && r[1]) voirRapport(r[0], r[1]); return; }
  if(b.dataset.intFaite){ e.stopPropagation(); const r = trouve(b.dataset.intFaite); if(r && r[1]) cloturer(r[0], r[1]); return; }
}, true);

self.CRMT = { bloc, planItems, pidDe, infoPid, chargerEtat, oublier: id => etat.delete(id) };
})();
