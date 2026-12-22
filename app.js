(function(){
"use strict";
const C = self.CRMC;
const $ = id => document.getElementById(id);
const view = $("view");
const PDFV = "3.11.174", PDFLIB = "https://cdnjs.cloudflare.com/ajax/libs/pdf.js/"+PDFV+"/pdf.min.js", PDFWK = "https://cdnjs.cloudflare.com/ajax/libs/pdf.js/"+PDFV+"/pdf.worker.min.js";
const XLSX_JS="https://cdn.jsdelivr.net/npm/xlsx@0.18.5/dist/xlsx.full.min.js", MAMMOTH_JS="https://cdn.jsdelivr.net/npm/mammoth@1.6.0/mammoth.browser.min.js";
const STAGES = [["etude","En étude"],["attente","Attente retour client"],["accepte","Accepté"],["chantier","En chantier"]];
const STAGE_L = {etude:"En étude",attente:"Attente client",accepte:"Accepté",chantier:"En chantier",termine:"Chantier fini"};
const STAGES5 = STAGES.concat([["termine","Chantier fini"]]);
const CATS = {preprojet:"Pré-projet",devis:"Devis",admin:"Administratif",technique:"Technique",photo:"Photo",chantier:"Dossier chantier"};
const TYPES = {rappel:"Rappel",historique:"Note",devis:"Devis",installation:"Matériel",fiche:"Fiche",fournisseur:"Fournisseur","dossier-chantier":"Dossier chantier","dossier-signe":"Dossier signé","fiche-commande":"Fiche matériel"};
const ROLES = {admin:"Administrateur",edition:"Modification",lecture:"Lecture seule"};
const SOURCE = "site CRM";
const ENERGIES = {airair:"PAC air/air",aireau:"PAC air/eau",bois:"Poêle bois"};
const E_ORDER = ["airair","aireau","bois"];
const CHARGES_PAC = ["Nicolas Douville","Jeremy Lecanu","Angiolo Paysant"], CHARGE_BOIS = "Florian Delasalle";
const INIT_CH = {ND:"Nicolas Douville",JL:"Jeremy Lecanu",AP:"Angiolo Paysant",FD:"Florian Delasalle"};
const EQUIPE_PAC = ["JIMMY","JEROME","VINCENT","MOHAMED","DAMIEN","ANTHONY","CHAHID","RUBEN"], EQUIPE_BOIS = ["SAMUEL","MICKAEL","PATRICK","BERTRAND","ROMUALD"], EQUIPE_MES = ["CARLOS","MIRLAN","PIERRE"]; // MES : techniciens (mise en service, SAV, dépannage, entretien)
const normCharge = n => { n=String(n||"").trim(); if(/^florian/i.test(n)) return CHARGE_BOIS; if(/^angiolo/i.test(n)) return "Angiolo Paysant"; if(/^nicolas/i.test(n)) return "Nicolas Douville"; if(/^j[eé]r[eé]my/i.test(n)) return "Jeremy Lecanu"; return n; };
const LEGACY_KEYS = new Set(["etape","date_creation","date_signature","chantier_debut","chantier_fin","intitule","type_projet","ref_pac"]);
const APPAREILS = ["","Poêle à bûches","Poêle à granulés","Insert","Foyer fermé","Poêle de masse","Cuisinière bois","Chaudière bois / granulés","Autre"];
const ICON_AA = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="4" width="18" height="8" rx="2.5"/><path d="M3 9h18M6 16c1.4 1.4-1.4 2.2 0 3.8M12 16c1.4 1.4-1.4 2.2 0 3.8M18 16c1.4 1.4-1.4 2.2 0 3.8"/></svg>';
const ICON_AE = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="4" width="13" height="16" rx="2"/><circle cx="9.5" cy="12" r="3.5"/><path d="M20 8.5c-1.6 2-2.2 3.2-2.2 4.2a2.2 2.2 0 004.4 0c0-1-.6-2.2-2.2-4.2z"/></svg>';
const ART_AA = '<svg viewBox="0 0 240 150" class="artsvg" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><g stroke-width=".5" opacity=".28"><path d="M0 30H240M0 60H240M0 90H240M0 120H240M30 0V150M60 0V150M90 0V150M120 0V150M150 0V150M180 0V150M210 0V150"/></g><path d="M14 16H226" stroke-width="1.8"/><path d="M24 16l-7-8M44 16l-7-8M64 16l-7-8M84 16l-7-8M104 16l-7-8M124 16l-7-8M144 16l-7-8M164 16l-7-8M184 16l-7-8M204 16l-7-8M224 16l-7-8" stroke-width=".8" opacity=".7"/><path d="M120 18V146" stroke-width=".6" stroke-dasharray="9 3 2 3" opacity=".7"/><rect x="46" y="36" width="148" height="44" rx="10" stroke-width="1.9" fill="currentColor" fill-opacity=".09"/><path d="M46 66Q120 75 194 66" stroke-width="1.2"/><path d="M62 45H150M62 51H150M62 57H150" stroke-width=".9" opacity=".8"/><rect x="160" y="45" width="24" height="9" rx="2.5" stroke-width="1.1"/><circle cx="166" cy="49.5" r="1.4" fill="currentColor" stroke="none"/><path d="M60 80Q120 94 180 80L174 90Q120 102 66 90Z" stroke-width="1.7" fill="currentColor" fill-opacity=".16"/><path d="M80 104c11 8-11 14 0 24M120 108c11 8-11 14 0 24M160 104c11 8-11 14 0 24" stroke-width="1.3" stroke-dasharray="3 4"/><path d="M80 132l-3-5M80 132l4-4M120 136l-3-5M120 136l4-4M160 132l-3-5M160 132l4-4" stroke-width="1.1"/><path d="M46 28H194M46 24V32M194 24V32" stroke-width=".9"/><text x="120" y="25.5" font-size="7.5" text-anchor="middle" fill="currentColor" stroke="none" font-family="Barlow Semi Condensed,sans-serif">900</text><path d="M208 36V80M204 36H212M204 80H212" stroke-width=".9"/><text x="217" y="60" font-size="7.5" fill="currentColor" stroke="none" font-family="Barlow Semi Condensed,sans-serif">290</text></svg>';
const ART_AE = '<svg viewBox="0 0 240 150" class="artsvg" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><g stroke-width=".5" opacity=".28"><path d="M0 30H240M0 60H240M0 90H240M0 120H240M30 0V150M60 0V150M90 0V150M120 0V150M150 0V150M180 0V150M210 0V150"/></g><path d="M12 134H228" stroke-width="1.8"/><path d="M22 134l-6 7M42 134l-6 7M62 134l-6 7M82 134l-6 7M102 134l-6 7M122 134l-6 7M142 134l-6 7M162 134l-6 7M182 134l-6 7M202 134l-6 7M222 134l-6 7" stroke-width=".8" opacity=".7"/><rect x="34" y="40" width="108" height="86" rx="7" stroke-width="1.9" fill="currentColor" fill-opacity=".09"/><path d="M34 40l9-9H133l9 9" stroke-width="1.4"/><circle cx="80" cy="83" r="31" stroke-width="1.5"/><circle cx="80" cy="83" r="24" stroke-width=".9" stroke-dasharray="2 3"/><circle cx="80" cy="83" r="5" fill="currentColor" fill-opacity=".5"/><g stroke-width="1.5" fill="currentColor" fill-opacity=".14"><path d="M80 83c-2-13 5-20 14-19-1 11-6 17-14 19z"/><path d="M80 83c13-2 20 5 19 14-11-1-17-6-19-14z" /><path d="M80 83c2 13-5 20-14 19 1-11 6-17 14-19z"/><path d="M80 83c-13 2-20-5-19-14 11 1 17 6 19 14z"/></g><path d="M120 54h14M120 62h14M120 70h14M120 78h14M120 86h14M120 94h14M120 102h14M120 110h14" stroke-width="1"/><path d="M48 126v8M128 126v8M40 134H62M118 134H140" stroke-width="1.5"/><path d="M142 72H168M142 98H168" stroke-width="1.8"/><circle cx="154" cy="72" r="3" stroke-width="1.2" fill="currentColor" fill-opacity=".2"/><circle cx="154" cy="98" r="3" stroke-width="1.2" fill="currentColor" fill-opacity=".2"/><path d="M168 56a20 7 0 0 1 40 0V124a20 7 0 0 1-40 0Z" stroke-width="1.9" fill="currentColor" fill-opacity=".09"/><path d="M168 56a20 7 0 0 0 40 0" stroke-width="1.2"/><path d="M175 92q6-5 12 0t12 0M175 104q6-5 12 0t12 0" stroke-width="1.1"/><path d="M188 36V49" stroke-width="1.5"/><path d="M34 26H142M34 22V30M142 22V30" stroke-width=".9"/><text x="88" y="23.5" font-size="7.5" text-anchor="middle" fill="currentColor" stroke="none" font-family="Barlow Semi Condensed,sans-serif">1100</text><path d="M222 56V130M218 56H226M218 130H226" stroke-width=".9"/></svg>';
const ART_BOIS = '<svg viewBox="0 0 240 150" class="artsvg" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><g stroke-width=".5" opacity=".28"><path d="M0 30H240M0 60H240M0 90H240M0 120H240M30 0V150M60 0V150M90 0V150M120 0V150M150 0V150M180 0V150M210 0V150"/></g><path d="M14 12H226" stroke-width="1.8"/><path d="M24 12l-7-8M44 12l-7-8M64 12l-7-8M84 12l-7-8M104 12l-7-8M124 12l-7-8M144 12l-7-8M164 12l-7-8M184 12l-7-8M204 12l-7-8" stroke-width=".8" opacity=".7"/><path d="M12 136H228" stroke-width="1.8"/><path d="M22 136l-6 7M42 136l-6 7M62 136l-6 7M82 136l-6 7M102 136l-6 7M122 136l-6 7M142 136l-6 7M162 136l-6 7M182 136l-6 7M202 136l-6 7" stroke-width=".8" opacity=".7"/><path d="M120 14V136" stroke-width=".6" stroke-dasharray="9 3 2 3" opacity=".7"/><rect x="110" y="12" width="20" height="56" stroke-width="1.6" fill="currentColor" fill-opacity=".07"/><path d="M108 28H132M108 44H132M108 58H132" stroke-width="1.3"/><rect x="76" y="68" width="88" height="9" rx="2.5" stroke-width="1.7" fill="currentColor" fill-opacity=".12"/><rect x="82" y="77" width="76" height="52" rx="4" stroke-width="1.9" fill="currentColor" fill-opacity=".09"/><path d="M88 84H152" stroke-width=".9" stroke-dasharray="2 3"/><rect x="94" y="90" width="52" height="34" rx="3" stroke-width="1.5"/><rect x="99" y="95" width="42" height="24" rx="2" stroke-width=".9" fill="#2b1008" fill-opacity=".92"/><path d="M120 117c-11 0-14-11-8-18 1 5 4 6 6 4-2-7 2-12 8-15 0 7 6 9 8 15 2 6 0 14-14 14z" fill="#ef4444" stroke="none"/><path d="M120 117c-7 0-9-7-5-12 1 3 3 3 4 1 0-4 2-7 6-9 0 4 4 6 5 10 1 5-2 10-10 10z" fill="#f97316" stroke="none"/><path d="M120 117c-4 0-5-4-2-8 1 2 2 2 3 1 1 2 4 4 2 6-1 1-2 1-3 1z" fill="#fde047" stroke="none"/><path d="M146 107h3" stroke-width="1.6"/><path d="M96 129v7M148 129v7M92 136H104M140 136H152" stroke-width="1.5"/><path d="M62 78c-8 8 8 12 0 22s8 12 0 22M178 78c8 8-8 12 0 22s-8 12 0 22" stroke-width="1.1" stroke-dasharray="3 4"/><path d="M40 12V136M36 12H44M36 136H44" stroke-width=".9"/><text x="34" y="78" font-size="7.5" text-anchor="middle" fill="currentColor" stroke="none" transform="rotate(-90 34 78)" font-family="Barlow Semi Condensed,sans-serif">2500</text><path d="M200 77V129M196 77H204M196 129H204" stroke-width=".9"/></svg>';
const E_ICON = {airair:ICON_AA,aireau:ICON_AE,bois:null};
const E_ART = {airair:ART_AA,aireau:ART_AE,bois:ART_BOIS};
const eIcon = e => e==="bois"?FLAME_SVG:(E_ICON[e]||ICON_AA);
const FLAME_SVG = '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M12.6 2.2c.4 2.6-.6 4.2-2 5.8C9 9.7 7.5 11.3 7.5 14a4.6 4.6 0 001.6 3.5c-.2-1.4.2-2.6 1.3-3.7 1.2-1.2 2-2.6 1.8-4.6 2.6 1.7 4.3 4.3 4.3 7.2a5.5 5.5 0 11-11 0c0-1.7.5-3.3 1.5-4.8C8.8 6.7 12.9 5.6 12.6 2.2z"/></svg>';
const SNOW_SVG = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 2v20M4.2 7l15.6 10M4.2 17L19.8 7"/></svg>';
const S = { fiches:[], rappels:[], envois:[], dossiers:{}, docs:[], recents:[], names:{}, agenda:[], rappelsRaw:[], over:{}, agendaDb:[], mailsDb:[], vus:{}, prevSeen:{}, blobs:{}, coffre:[],
  cfg:null, key:null, rawKey:null, me:null, canEdit:false, genere:"",
  filt:"tous", efilt:"tous", q:"", dtab:"client", pid:null, curP:null, form:{type:"rappel"}, ready:false, seen:new Set() };

/* ---------- utilitaires ---------- */
const esc = s => String(s ?? "").replace(/[&<>"']/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const slug = s => String(s||"").normalize("NFD").replace(/[̀-ͯ]/g,"").toLowerCase().replace(/[^a-z0-9]+/g,"-").replace(/^-|-$/g,"");
const pad = n => String(n).padStart(2,"0");
const isoDay = d => d.getFullYear()+"-"+pad(d.getMonth()+1)+"-"+pad(d.getDate());
const today = () => isoDay(new Date());
const addDays = (iso,n) => { const d=new Date(iso+"T12:00:00"); d.setDate(d.getDate()+n); return isoDay(d); };
const monday = () => { const d=new Date(); const k=(d.getDay()+6)%7; d.setDate(d.getDate()-k); return isoDay(d); };
const frDate = iso => { if(!/^\d{4}-\d{2}-\d{2}/.test(iso||"")) return iso||""; const [y,m,d]=iso.slice(0,10).split("-"); return d+"/"+m+"/"+y; };
const frShort = iso => { if(!/^\d{4}-\d{2}-\d{2}/.test(iso||"")) return iso||""; const [y,m,d]=iso.slice(0,10).split("-"); return d+"/"+m; };
const frLong = iso => { try{ return new Date(iso.slice(0,10)+"T12:00:00").toLocaleDateString("fr-FR",{weekday:"short",day:"numeric",month:"short"}); }catch(e){ return iso; } };
const frStamp = iso => { try{ return new Date(iso).toLocaleString("fr-FR",{day:"2-digit",month:"2-digit",hour:"2-digit",minute:"2-digit"}); }catch(e){ return iso||""; } };
const relDay = iso => { const n=Math.round((new Date(iso+"T12:00:00")-new Date(today()+"T12:00:00"))/864e5);
  if(n===0) return "aujourd’hui"; if(n===1) return "demain"; if(n===-1) return "hier"; if(n<0) return "il y a "+(-n)+" j"; if(n<7) return "dans "+n+" j"; return frLong(iso); };
const euro = n => (n==null||n===""||isNaN(n)) ? "" : Number(n).toLocaleString("fr-FR",{style:"currency",currency:"EUR"});
const num = s => { if(typeof s==="number") return s; const m=String(s||"").replace(/\s| | /g,"").replace(/€/g,"").match(/-?\d+(?:[.,]\d+)?/); return m?Number(m[0].replace(",",".")):null; };
const rid = () => Math.random().toString(36).slice(2,6);
function nextSync(){ const n=new Date(), m=n.getHours()*60+n.getMinutes(); return m<445?"7h25":m<745?"12h25":"demain 7h25"; }
function toast(msg){ const t=document.createElement("div"); t.className="toast"; t.textContent=msg; document.body.append(t); setTimeout(()=>t.remove(),2800); }
const initials = s => String(s||"?").replace(/^(m\.|mme|cabinet)\s+/i,"").split(/\s+/).slice(0,2).map(w=>w[0]||"").join("").toUpperCase();
const ICON_OK = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12l5 5L19 7"/></svg>';
const REF_RE = /\b((?:WH|PUZ|SUZ|PUMY|PUHZ|MXZ|MSZ|SLZ|PEAD|ERST|EHST|EHSD|ERSD|EHPT|WH-?SXC|WH-?SDC|WH-?MXC|WH-?UDZ)[- ]?[A-Z0-9]{2,}[A-Z0-9-]*)\b/g;
function typeProjet(s){ s=String(s||""); if(/air\s*[\/-]\s*eau|hydro|ecodan|aquarea/i.test(s)) return "PAC air/eau"; if(/gainable/i.test(s)) return "PAC air/air gainable"; if(/air\s*[\/-]\s*air|multi\s*split|mono\s*split|clim|drv|mural/i.test(s)) return "PAC air/air"; if(/po[eê]le|granul|pellet|cuisini[eè]re|foyer ferm/i.test(s)) return "Poêle bois"; if(/chaudi/i.test(s)) return "Chaudière"; if(/ballon|thermodyn/i.test(s)) return "Chauffe-eau"; return ""; }
function refsIn(s){ const out=[]; String(s||"").replace(REF_RE,(m)=>{ if(!out.includes(m)) out.push(m); }); return out; }
const lsGet=(k,d)=>{ try{ const v=localStorage.getItem(k); return v==null?d:JSON.parse(v); }catch(e){ return d; } };
const lsSet=(k,v)=>{ try{ localStorage.setItem(k,JSON.stringify(v)); }catch(e){} };

/* ---------- fichiers chiffrés ---------- */
const EXT_MIME={pdf:"application/pdf",jpg:"image/jpeg",jpeg:"image/jpeg",png:"image/png",webp:"image/webp",gif:"image/gif",heic:"image/heic",svg:"image/svg+xml",txt:"text/plain",csv:"text/csv",md:"text/markdown",json:"application/json",mp4:"video/mp4",mov:"video/quicktime",webm:"video/webm",
  doc:"application/msword",docx:"application/vnd.openxmlformats-officedocument.wordprocessingml.document",xls:"application/vnd.ms-excel",xlsx:"application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",xlsm:"application/vnd.ms-excel.sheet.macroEnabled.12",odt:"application/vnd.oasis.opendocument.text",ods:"application/vnd.oasis.opendocument.spreadsheet"};
const extOf = n => (String(n||"").split(".").pop()||"").toLowerCase();
function mimeOf(file){ if(file.type && !/octet-stream/.test(file.type)) return file.type.split(";")[0]; return EXT_MIME[extOf(file.name)]||"application/octet-stream"; }
const docMime = d => d.mime || EXT_MIME[extOf(d.nom||d.fichier)] || "application/octet-stream";
const LOCAL = new Map();   // fichier → Blob ajouté pendant cette session (pas encore publié)
const URLS = new Map();    // fichier → URL objet déchiffrée
async function getBlob(path,mime){
  if(!path) return null;
  if(LOCAL.has(path)) return LOCAL.get(path);
  const info=S.blobs[path]; if(!info) return null;
  const r=await fetch("data/f/"+info.b); if(!r.ok) throw new Error("fichier "+r.status);
  const plain=await C.decFile(S.key,await r.arrayBuffer());
  return new Blob([plain],{type:mime||EXT_MIME[extOf(path)]||"application/octet-stream"});
}
async function blobUrl(path,mime){
  if(URLS.has(path)) return URLS.get(path);
  const p=getBlob(path,mime).then(b=>b?URL.createObjectURL(b):"").catch(()=>"");
  URLS.set(path,p); const u=await p; if(!u) URLS.delete(path); return u;
}
const blobAttr = (path,bg) => path ? (bg?' data-bg="':' data-src="')+esc(path)+'"' : "";
let hydrIO=null;
function hydrate(root){
  const els=(root||document).querySelectorAll("[data-bg],[data-src]");
  if(!hydrIO) hydrIO=new IntersectionObserver(es=>es.forEach(e=>{ if(!e.isIntersecting) return; hydrIO.unobserve(e.target); fill(e.target); }),{rootMargin:"200px"});
  els.forEach(el=>{ if(el.dataset.h) return; el.dataset.h="1"; hydrIO.observe(el); });
}
async function fill(el){
  const p=el.dataset.bg||el.dataset.src; const u=await blobUrl(p); if(!u) return;
  if(el.dataset.bg){ el.style.backgroundImage="url('"+u+"')"; el.querySelectorAll(".init").forEach(x=>x.remove()); if(el.classList.contains("av")) el.textContent=""; }
  else el.src=u;
}

/* ---------- API GitHub (écritures dans crm-robine) ---------- */
const utf8b64 = s => C.b64e(C.te.encode(s));
const GH = {
  async req(method,url,body){
    if(!S.cfg||!S.cfg.token) { const e=new Error("Pas de jeton d’écriture"); e.status=0; throw e; }
    const r=await fetch("https://api.github.com"+url,{method,cache:"no-store",headers:Object.assign({Authorization:"Bearer "+S.cfg.token,Accept:"application/vnd.github+json","X-GitHub-Api-Version":"2022-11-28"},body?{"Content-Type":"application/json"}:{}),body:body?JSON.stringify(body):undefined});
    if(!r.ok){ const e=new Error("GitHub "+r.status); e.status=r.status; try{ e.info=await r.json(); }catch(x){} throw e; }
    return r.status===204?null:r.json();
  },
  p(path){ return "/repos/"+S.cfg.repo+"/contents/"+path.split("/").map(encodeURIComponent).join("/"); },
  async get(path){
    try{ const o=await GH.req("GET",GH.p(path)+"?ref="+encodeURIComponent(S.cfg.branch));
      let b64=o.content; if(!b64 || o.encoding==="none"){ const bl=await GH.req("GET","/repos/"+S.cfg.repo+"/git/blobs/"+o.sha); b64=bl.content; }
      return {sha:o.sha,text:C.td.decode(C.b64d(b64))};
    }catch(e){ if(e.status===404) return null; throw e; }
  },
  put(path,b64,message,sha){ return GH.req("PUT",GH.p(path),Object.assign({message,content:b64,branch:S.cfg.branch},sha?{sha}:{})); },
  del(path,sha,message){ return GH.req("DELETE",GH.p(path),{message,sha,branch:S.cfg.branch}); }
};
let QUEUE=Promise.resolve(), busy=0;
function enqueue(fn){ busy++; syncLabel(); const p=QUEUE.then(fn); QUEUE=p.catch(()=>{}).then(()=>{ busy--; syncLabel(); }); return p; }
function syncLabel(){ const el=$("sync"); if(!el) return; el.classList.toggle("busy",busy>0); el.textContent=busy>0?"enregistrement…":(S.genere?"données du "+frStamp(S.genere):""); }
const who = () => S.me ? (S.me.nom||S.me.login) : "";
const msg = t => t+(who()?" (par "+who()+")":"");
/* Lit le JSON à jour dans le dépôt, applique fn, réécrit. fn renvoie undefined = rien à changer. */
function updateJson(path,def,fn,message){
  return enqueue(async()=>{
    for(let i=0;i<4;i++){
      const cur=await GH.get(path); let val=def; if(cur){ try{ val=JSON.parse(cur.text); }catch(e){ throw new Error(path+" est illisible dans le dépôt"); } }
      val=JSON.parse(JSON.stringify(val)); const nv=fn(val); if(nv===undefined) return val;
      try{ await GH.put(path,utf8b64(JSON.stringify(nv,null,1)+"\n"),msg(message),cur&&cur.sha); return nv; }
      catch(e){ if((e.status===409||e.status===422) && i<3){ await new Promise(r=>setTimeout(r,400+Math.random()*600)); continue; } throw e; }
    }
  });
}
function requireEdit(){ if(!S.canEdit){ toast("Ton compte est en lecture seule"); throw Object.assign(new Error("lecture"),{user:true}); } }

/* ---------- fiches markdown ---------- */
function parseFiche(md){
  md=String(md||"").replace(/\r/g,""); const fm={}; let body=md;
  if(md.startsWith("---")){ const end=md.indexOf("\n---",3); if(end>0){ md.slice(3,end).split("\n").forEach(l=>{ const i=l.indexOf(":"); if(i>0) fm[l.slice(0,i).trim()]=l.slice(i+1).trim().replace(/^"(.*)"$/,"$1"); }); body=md.slice(end+4); } }
  const sections=[]; let cur={titre:"",lignes:[]};
  body.split("\n").forEach(l=>{ const m=/^##\s+(.*)$/.exec(l); if(m){ sections.push(cur); cur={titre:m[1].trim(),lignes:[]}; } else cur.lignes.push(l); });
  sections.push(cur);
  return { fm, sections: sections.filter(s=>s.titre || s.lignes.some(x=>x.trim() && !/^#\s/.test(x))) };
}
const PCACHE=new Map(); function P(f){ const k=f.id+"|"+(f.maj||"")+"|"+f.contenu.length; if(!PCACHE.has(k)) PCACHE.set(k,parseFiche(f.contenu)); return PCACHE.get(k); }
function parseTable(lines){
  const rows=lines.filter(l=>/^\s*\|/.test(l)).map(l=>l.trim().replace(/^\||\|$/g,"").split("|").map(c=>c.trim()));
  if(rows.length<2) return null; const head=rows[0];
  const data=rows.slice(1).filter(r=>!r.every(c=>/^:?-{2,}:?$/.test(c)||c===""));
  return { head, rows:data.map(r=>{ const o={}; head.forEach((h,i)=>o[h]=r[i]||""); return o; }) };
}
const col=(row,...names)=>{ for(const k of Object.keys(row)){ const kk=slug(k); if(names.some(n=>kk.startsWith(n))) return row[k]; } return ""; };
const sec=(f,re)=>P(f).sections.find(s=>re.test(slug(s.titre)));
function inline(s){
  let h=esc(s);
  h=h.replace(/\[\[([^\]|]+)(?:\|([^\]]+))?\]\]/g,(m,t,a)=>{
    if(/\.[a-z0-9]{2,5}$/i.test(t) && !/\.md$/i.test(t)){ const raw=t.replace(/&amp;/g,"&"); const doc=S.coffre.find(d=>d.chemin===raw||d.chemin.endsWith("/"+raw)||d.nom===raw.split("/").pop()); const lab=a||raw.split("/").pop();
      return doc?'<a href="#" class="linkbtn" data-viewfile="'+esc(doc.id)+'">'+lab+'</a>':'<span>'+lab+'</span>'; }
    const name=t.split("/").pop().replace(/\.md$/,""); const f=findByName(name); const label=a||name;
    return f?'<button class="linkbtn" data-open="'+esc(f.id)+'">'+label+'</button>':'<span>'+label+'</span>'; });
  return h.replace(/\*\*([^*]+)\*\*/g,"<strong>$1</strong>").replace(/(^|[^*])\*([^*\s][^*]*)\*/g,"$1<em>$2</em>");
}
function mdBlock(lines){
  let out="",list=false,tbl=[];
  const flushT=()=>{ if(!tbl.length) return; const t=parseTable(tbl); tbl=[]; if(!t) return;
    out+='<div class="tbl"><table><thead><tr>'+t.head.map(h=>"<th>"+inline(h)+"</th>").join("")+'</tr></thead><tbody>'+t.rows.map(r=>"<tr>"+t.head.map(h=>"<td>"+inline(r[h])+"</td>").join("")+"</tr>").join("")+"</tbody></table></div>"; };
  const closeL=()=>{ if(list){ out+="</ul>"; list=false; } };
  for(const l of lines){
    if(/^\s*<!--.*-->\s*$/.test(l)) continue;
    if(/^\s*\|/.test(l)){ closeL(); tbl.push(l); continue; } flushT();
    const h=/^(#{1,6})\s+(.*)$/.exec(l); if(h){ closeL(); if(h[1].length>1) out+="<h4>"+inline(h[2])+"</h4>"; continue; }
    const li=/^\s*[-*]\s+(.*)$/.exec(l); if(li){ if(!list){ out+="<ul>"; list=true; } out+="<li>"+inline(li[1])+"</li>"; continue; }
    closeL(); if(l.trim()) out+="<p>"+inline(l)+"</p>";
  }
  flushT(); closeL(); return out;
}

/* ---------- modèle de dossier ---------- */
const clients=()=>S.fiches.filter(f=>f.type==="client");
const fournisseurs=()=>S.fiches.filter(f=>f.type==="fournisseur");
function findByName(name){ const s=slug(name); return S.fiches.find(f=>slug(f.nom)===s && (f.type==="client"||f.type==="fournisseur")) || S.fiches.find(f=>slug(f.nom)===s); }
const D=id=>S.dossiers[id]||{};
const allDocs=()=>S.docs.concat(S.coffre);
const docsOf=(id,cat,pid)=>{ pid=pid===undefined?S.pid:pid; return allDocs().filter(d=>d.dossier===id && (!cat || d.cat===cat) && (!pid || (d.projet||"p0")===pid)).sort((a,b)=>(b.date||b.ajoute_le||"").localeCompare(a.date||a.ajoute_le||"")); };
function ficheDevis(f){ const s=sec(f,/^devis/); const t=s&&parseTable(s.lignes); return t?t.rows.filter(r=>col(r,"objet")||col(r,"statut")):[]; }
function linkedNotes(f){ return S.fiches.filter(d=>d.type!=="client"&&d.type!=="fournisseur"&&d.id!=="tableau-de-bord"&&slug((P(d).fm.client||"").replace(/[\[\]]/g,""))===slug(f.nom)); }
function projet(f){
  const d=D(f.id), dv=docsOf(f.id,"devis","p0");
  const lines=ficheDevis(f).filter(r=>!/abandonn|refus|annul/i.test(col(r,"statut")));
  const withRef=lines.find(r=>refsIn(col(r,"objet")).length) || lines[lines.length-1];
  let intitule=d.intitule || (dv[0]&&dv[0].intitule) || (withRef?col(withRef,"objet").split(/[;:—]/)[0].replace(/^Devis Codial n°\s*\d+\s*/i,"").trim():"");
  let refs=d.ref_pac || (dv[0]&&dv[0].ref_pac) || (withRef?refsIn(col(withRef,"objet")).slice(0,3).join(" + "):"");
  let type=d.type_projet || (dv[0]&&dv[0].type_projet) || typeProjet(intitule+" "+refs);
  if(intitule.length>90) intitule=intitule.slice(0,88)+"…";
  return {intitule, refs, type};
}
const chantierFini=f=>{ const d=D(f.id); return !!(d.chantier_fin && d.chantier_fin<today()); };
function stageOf(f){
  const d=D(f.id); if(chantierFini(f)) return "termine"; if(d.etape) return d.etape;
  const st=slug(f.statut||"");
  if(/chantier/.test(st)) return "chantier"; if(/termin|entretien/.test(st)) return "termine";
  const dv=docsOf(f.id,"devis","p0"); if(dv.some(x=>/sign|accept/i.test(x.statut||""))) return "accepte";
  if(dv.length || ficheDevis(f).some(r=>/envoy/i.test(col(r,"statut")))) return "attente";
  return "etude";
}
function dateCreation(f){ const d=D(f.id); if(d.date_creation) return d.date_creation; const all=(f.contenu.match(/\b20\d{2}-\d{2}-\d{2}\b/g)||[]).sort(); return all[0]||""; }
function dateSignature(f){ const d=D(f.id); if(d.date_signature) return d.date_signature; const s=docsOf(f.id,"devis","p0").find(x=>/sign|accept/i.test(x.statut||"")); return s?(s.signe_le||""):""; }

/* ---------- projets d'un client (PAC / poêle bois) ---------- */
function classEnergie(t){ t=String(t||""); if(/air\s*[\/-]\s*eau|hydro|ecodan|aquarea|chaudi|ballon|thermodyn|\bWH-|\bERST|\bEHST/i.test(t)) return "aireau"; if(/air\s*[\/-]\s*air|multi\s*split|mono\s*split|bi\s*split|\bclim|gainable|\bdrv\b|\bmural|\bMSZ|\bMXZ|\bMUZ/i.test(t)) return "airair"; if(/po[eê]le|granul|pellet|cuisini[eè]re|foyer ferm|\bbois\b/i.test(t)) return "bois"; return ""; }
function detectEnergie(f){
  const d=D(f.id), c=f.contenu||"";
  const m1=c.match(/^\s*-\s*[ÉEé]nergie\s*:\s*(.+)$/im), m2=c.match(/^\s*-\s*Projet\s*:\s*(.+)$/im);
  for(const t of [d.type_projet,d.intitule,d.ref_pac,m1&&m1[1],m2&&m2[1]]){ const e=classEnergie(t); if(e) return e; }
  return "airair";
}
const legacyOf=f=>({id:"p0",legacy:true,energie:detectEnergie(f),charge:""});
function projetsOf(f){ const a=D(f.id).projets; if(!(a&&a.length)) return [legacyOf(f)]; return a.map(p=>E_ORDER.includes(p.energie)?p:Object.assign({},p,{energie:p.legacy?detectEnergie(f):(p.bois?"bois":"airair")})); }
const getP=(f,pid)=>projetsOf(f).find(p=>p.id===pid);
const pget=(f,p,k)=>(p.legacy&&LEGACY_KEYS.has(k))?D(f.id)[k]:p[k];
const chantierFiniP=(f,p)=>{ if(p.legacy) return chantierFini(f); const e=p.chantier_fin; return !!(e&&e<today()); };
function stageP(f,p){ if(p.legacy) return stageOf(f); if(chantierFiniP(f,p)) return "termine"; return p.etape||"etude"; }
function projLabel(f,p){ if(p.legacy){ const pj=projet(f); return p.titre||pj.intitule||pj.type||ENERGIES[p.energie]; } return p.titre||p.bois&&p.bois.modele||ENERGIES[p.energie]; }
async function setProjet(id,pid,patch){
  requireEdit(); const f=S.fiches.find(x=>x.id===id); patch=Object.assign({},patch);
  const own={}, dos={};
  Object.keys(patch).forEach(k=>{ const p=getP(f,pid); if(p&&p.legacy&&LEGACY_KEYS.has(k)) dos[k]=patch[k]; else own[k]=patch[k]; });
  const stamp=new Date().toISOString();
  const nv=await updateJson("_app/dossiers.json",{},o=>{ const cur=o[id]||{}; let arr=(cur.projets&&cur.projets.length)?cur.projets.slice():[legacyOf(f)];
    arr=arr.map(p=>p.id===pid?Object.assign({},p,own):p);
    o[id]=Object.assign({},cur,dos,{projets:arr,maj:stamp}); return o; },"Projet "+(f?f.nom:id)+" : "+Object.keys(patch).join(", "));
  if(nv) S.dossiers=nv;
}
async function addProjet(id,proj){
  requireEdit(); const f=S.fiches.find(x=>x.id===id); const stamp=new Date().toISOString();
  const nv=await updateJson("_app/dossiers.json",{},o=>{ const cur=o[id]||{}; const arr=(cur.projets&&cur.projets.length)?cur.projets.slice():[legacyOf(f)]; arr.push(proj); o[id]=Object.assign({},cur,{projets:arr,maj:stamp}); return o; },"Nouveau projet "+ENERGIES[proj.energie]+" : "+(f?f.nom:id));
  if(nv) S.dossiers=nv;
}
async function patchCur(id,patch){ if(S.curP&&!S.curP.legacy) return setProjet(id,S.curP.id,patch); return setDossier(id,patch); }
const curVals=id=>(S.curP&&!S.curP.legacy)?S.curP:D(id);
function routeIds(){ const h=lastRoute||""; if(h.startsWith("p-")){ const [id,pid]=h.slice(2).split("~"); return {id:decodeURIComponent(id),pid}; } if(h.startsWith("c-")) return {id:decodeURIComponent(h.slice(2)),pid:null}; return {id:"",pid:null}; }

/* ---------- chargés d'affaires ---------- */
function chargeFromDevis(f,p){
  const re=/\b(ND|JL|AP|FD)\b\s*(?:\/|-|–|—)/;
  const src=[]; if(p) docsOf(f.id,"devis",p.id).forEach(d=>src.push((d.titre||"")+" "+(d.intitule||"")+" "+(d.nom||"")));
  docsOf(f.id,"devis",null).forEach(d=>src.push((d.titre||"")+" "+(d.intitule||"")+" "+(d.nom||"")));
  src.push(D(f.id).intitule||""); (f.contenu||"").split("\n").filter(l=>/devis/i.test(l)).forEach(l=>src.push(l));
  for(const t of src){ const m=String(t).match(re); if(m) return INIT_CH[m[1]]; }
  return "";
}
function chargeOf(f,p){
  const c=D(f.id).charges||{}; const own=normCharge(p&&p.charge);
  if(own) return own;
  if(p&&p.energie==="bois") return normCharge(c.bois)||CHARGE_BOIS;
  return normCharge(c.pac)||(()=>{ const x=chargeFromDevis(f,p); return x&&x!==CHARGE_BOIS?x:""; })();
}
function ownersOf(f){
  const out=[], ps=projetsOf(f); const pacP=ps.filter(p=>p.energie!=="bois"), boisP=ps.filter(p=>p.energie==="bois");
  const c=D(f.id).charges||{};
  if(pacP.length){ const n=normCharge(c.pac)||pacP.map(p=>chargeOf(f,p)).find(Boolean)||""; if(n) out.push({name:n,k:"PAC / clim",e:"airair"}); }
  if(boisP.length){ const n=normCharge(c.bois)||boisP.map(p=>chargeOf(f,p)).find(Boolean)||CHARGE_BOIS; out.push({name:n,k:"Poêle bois",e:"bois"}); }
  return out;
}
const chargeOpts=en=>en==="bois"?[CHARGE_BOIS]:CHARGES_PAC;
function chargeSel(id,en,val){ val=normCharge(val); const o=chargeOpts(en).slice(); if(val&&!o.includes(val)) o.push(val); return '<select id="'+id+'"><option value="">Automatique</option>'+o.map(x=>'<option'+(x===val?" selected":"")+'>'+esc(x)+'</option>').join("")+'</select>'; }
function ownersStrip(f){
  const ow=ownersOf(f);
  return '<section class="owners"><span class="owners-l">Client suivi par</span>'+(ow.length?ow.map(o=>'<span class="owner '+o.e+'"><b>« '+esc(o.name)+' »</b><small>'+esc(o.k)+'</small></span>').join(""):'<span class="hint">personne pour l’instant</span>')+(S.canEdit?'<button class="linkbtn" data-owners="'+esc(f.id)+'">modifier</button>':"")+'</section>';
}
function openOwners(id){
  const f=S.fiches.find(x=>x.id===id); if(!f) return; const c=D(id).charges||{};
  const ow=ownersOf(f), cur=k=>normCharge(c[k]);
  const sh=sheet('<h3>Qui suit '+esc(f.nom)+' ?</h3><p class="hint">Jusqu’à deux chargés d’affaires : un pour la clim / PAC, un pour le poêle. « Automatique » lit les initiales des devis (ND, JL, AP, FD).</p><label class="f">Chargé d’affaires PAC / clim'+('<span class="hint"> (actuellement : '+esc((ow.find(o=>o.e==="airair")||{name:"—"}).name)+')</span>')+chargeSel("ow-pac","airair",cur("pac"))+'</label><label class="f">Chargé d’affaires poêle bois'+chargeSel("ow-bois","bois",cur("bois"))+'</label><button class="primary" id="ow-save">Enregistrer</button><button class="btn ghost" data-close>Annuler</button>');
  sh.querySelector("#ow-save").addEventListener("click",async ev=>{ ev.target.disabled=true; const ch={pac:$("ow-pac").value,bois:$("ow-bois").value};
    try{ await setDossier(id,{charges:ch}); const txt=[ch.pac&&"PAC / clim : "+ch.pac, ch.bois&&"poêle : "+ch.bois].filter(Boolean).join(" ; ");
      if(txt) await envoyer({client:f.nom,fiche:f.chemin,type:"historique",texte:"- "+today()+" — Chargé d’affaires du client — "+txt});
      closeSheet(); toast("Enregistré"); rerender(); }catch(e){ ev.target.disabled=false; failToast(e); } });
}

/* ---------- parc du client : matériel posé (fiche) + projets terminés + entretiens ---------- */
function refsOfP(f,p){
  if(p.energie==="bois"){ const b=p.bois||{}; return [b.appareil,b.modele,b.puissance?b.puissance+" kW":""].filter(Boolean).join(" · "); }
  const own=p.legacy?(projet(f).refs||""):(p.ref_pac||"");
  if(own) return own;
  return [...new Set(docsOf(f.id,"devis",p.id).flatMap(d=>String(d.ref_pac||"").split(/\s*\+\s*/)).filter(Boolean))].join(" + ");
}
function parcItems(f){
  const out=[];
  const s=sec(f,/^installations/), t=s&&parseTable(s.lignes);
  (t?t.rows.filter(r=>Object.values(r).some(Boolean)):[]).forEach(r=>{ const rest=Object.entries(r).filter(([k,v])=>v && !/equipement|marque|mise-en-service|pose/.test(slug(k)));
    out.push({label:col(r,"equipement")||"Équipement",marque:col(r,"marque"),pose:col(r,"mise-en-service","pose"),rest,energie:classEnergie((col(r,"equipement")||"")+" "+(col(r,"marque")||"")),edit:"ligne:"+f.id,txt:Object.entries(r).filter(([k,v])=>v).map(([k,v])=>k+" : "+v).join(" ; ")}); });
  projetsOf(f).filter(p=>stageP(f,p)==="termine").forEach(p=>{ const refs=refsOfP(f,p), lab=ENERGIES[p.energie]+(refs?" — "+refs:"");
    out.push({label:lab,marque:"",pose:pget(f,p,"chantier_fin")||"",rest:[],energie:p.energie,pid:p.id,projet:projLabel(f,p)}); });
  return out;
}
const entretiensOf=f=>(D(f.id).entretiens||[]).slice().sort((a,b)=>(b.date||"").localeCompare(a.date||""));
async function addEntretien(id,row){
  requireEdit(); const stamp=new Date().toISOString();
  const nv=await updateJson("_app/dossiers.json",{},o=>{ const cur=o[id]||{}; o[id]=Object.assign({},cur,{entretiens:(cur.entretiens||[]).concat([row]),maj:stamp}); return o; },"Entretien noté : "+id);
  if(nv) S.dossiers=nv;
}
function parcSection(f){ return parcSection0(f)+(self.CRMT?self.CRMT.bloc(f):""); }
function parcSection0(f){
  const items=parcItems(f), ent=entretiensOf(f), id=f.id;
  const lastOf=lab=>ent.find(e=>slug(e.equip||"")===slug(lab));
  let h='<section><div class="sechead"><h3 style="margin:0">Parc en place <small class="hint">géré par ROBINE ÉNERGIE</small></h3>'+(S.canEdit?'<button class="btn ghost" data-newentretien="'+esc(id)+'">+ Entretien</button>':"")+'</div>';
  h+=items.length?'<ul class="list">'+items.map(it=>{ const le=lastOf(it.label);
    return '<li class="box equip pe '+(it.energie||"")+'"'+(it.edit?' data-edit="'+esc(it.edit)+'" data-txt="'+esc(it.txt||"")+'"':"")+'><span class="equip-ic">'+eIcon(it.energie||"airair")+'</span><div><b>'+inline(it.label)+'</b>'+(it.marque?'<span>'+inline(it.marque)+'</span>':"")+'<br><span>Posé le <strong>'+esc(it.pose?frDate(it.pose):"—")+'</strong>'+(it.rest&&it.rest.length?", "+it.rest.map(([k,v])=>esc(k)+" : "+inline(v)).join(", "):"")+'</span><br><span class="ent">'+(le?'Dernier entretien : <strong>'+esc(frDate(le.date))+'</strong>'+(le.note?" — "+esc(le.note):""):'Aucun entretien noté')+'</span>'+
      (it.pid?'<br><button class="linkbtn" data-hash="#p-'+esc(encodeURIComponent(id))+'~'+esc(it.pid)+'">Archives du projet</button>':"")+'</div></li>'; }).join("")+'</ul>'
    :'<p class="empty">Aucun matériel en place enregistré. Il se range ici tout seul quand un chantier passe en « Chantier fini ».</p>';
  if(ent.length) h+='<div class="box" style="margin-top:8px"><strong>Derniers entretiens</strong><ul class="tl" style="margin-top:8px">'+ent.slice(0,5).map(e=>'<li><time>'+esc(frLong(e.date))+'</time><p>'+(e.equip?'<b>'+esc(e.equip)+'</b> — ':"")+esc(e.note||"Entretien effectué")+'</p></li>').join("")+'</ul></div>';
  if(S.canEdit) h+='<div style="margin-top:8px;display:flex;gap:8px;flex-wrap:wrap"><button class="btn ghost" data-new="installation" data-for="'+esc(id)+'">+ Matériel posé</button><button class="btn ghost" data-new="historique" data-for="'+esc(id)+'">+ Note</button><button class="btn ghost" data-new="rappel" data-for="'+esc(id)+'">+ Rappel</button></div>';
  return h+'</section>';
}
const VUES=()=>S.me?lsGet("crm-vues-"+S.me.id,{}):{};
function score(f){ const v=VUES()[f.id]||{}; let s=(v.n||0); if(v.t){ const age=(Date.now()-new Date(v.t))/864e5; s+=Math.max(0,30-age); } if(f.maj){ const a=(Date.now()-new Date(f.maj))/864e5; s+=Math.max(0,20-a); }
  s+=S.envois.filter(e=>e.statut!=="rangé"&&slug(e.client)===slug(f.nom)).length*3; if(stageOf(f)==="chantier") s+=15; if(stageOf(f)==="termine") s-=40; return s; }
function pendingFor(f){ return S.envois.filter(e=>e.statut!=="rangé"&&(e.fiche===f.chemin||slug(e.client)===slug(f.nom))); }
function doneMarks(){ const s=new Set(); S.envois.forEach(e=>{ if(e.statut!=="rangé"&&e.rappel) s.add(e.rappel); }); return s; }
function matchClient(text){ const t=slug(text); if(!t) return null;
  return clients().find(f=>{ const n=slug(f.nom); if(n.length>=3 && t.includes(n)) return true; const c=slug((P(f).fm.contact||"").replace(/^(m|mme|m-et-mme)-/,"")); const last=c.split("-").find(w=>w.length>=4 && !["mme","monsieur","madame"].includes(w)); return last && t.includes(last); }); }
function evDate(e){ const s=(e.debut||"")+" "+(e.jours||""); let m=s.match(/(\d{4}-\d{2}-\d{2})/); if(m) return m[1]; m=s.match(/(\d{2})\/(\d{2})\/(\d{4})/); return m?m[3]+"-"+m[2]+"-"+m[1]:""; }
function evEnd(e){ const m=(e.jours||"").match(/->\s*(\d{4}-\d{2}-\d{2})/); return m?m[1]:evDate(e); }
function evTime(e){ const m=(e.debut||"").match(/(\d{1,2})[:h](\d{2})/); return m?m[1]+"h"+m[2]:""; }
function evClient(e){ if(e.dossier){ const f=S.fiches.find(x=>x.id===e.dossier); if(f) return f; } return matchClient((e.sujet||"")+" "+(e.lieu||"")); }
const WEEK_AGO=()=>new Date(Date.now()-7*864e5).toISOString();
const mine=x=>!!(S.me && x.par && (x.par===S.me.login||x.par===S.me.id));
function newsFor(f,since){
  since=since||S.vus[f.id]||WEEK_AGO(); const out=[];
  S.docs.forEach(d=>{ if(d.dossier===f.id && (d.ajoute_le||"")>since && !mine(d)) out.push({t:d.ajoute_le,l:(CATS[d.cat]||"Document")+" : "+(d.titre||d.nom)}); });
  S.mailsDb.forEach(m=>{ if(m.dossier===f.id && (m.ajoute_le||"")>since && !mine(m)) out.push({t:m.ajoute_le,l:"Mail : "+(m.sujet||"(sans objet)")}); });
  S.agendaDb.forEach(e=>{ if(e.dossier===f.id && (e.ajoute_le||"")>since && !mine(e)) out.push({t:e.ajoute_le,l:"Agenda : "+(e.sujet||"")+(evDate(e)?" ("+frShort(evDate(e))+")":"")}); });
  S.envois.forEach(e=>{ if((e.fiche===f.chemin||slug(e.client)===slug(f.nom)) && (e.cree||"")>since && !mine(e) && e.source!=="app CRM" && e.source!==SOURCE) out.push({t:e.cree,l:(TYPES[e.type]||"Info")+" : "+String(e.texte||"").split("\n")[0].slice(0,140)}); });
  return out.sort((a,b)=>(b.t||"").localeCompare(a.t||""));
}
const bubble=f=>{ if(chantierFini(f)) return ""; const n=newsFor(f).length; return n?'<span class="notif" aria-label="'+n+' nouveauté'+(n>1?"s":"")+'">'+(n>99?"99+":n)+'</span>':""; };
function coordOf(f){ const fm=P(f).fm, d=D(f.id), o=Object.assign({},fm); ["contact","telephone","email","adresse"].forEach(k=>{ if(d[k]) o[k]=d[k]; }); return o; }
function applyOver(){ S.rappels=S.rappelsRaw.map(r=>{ const o=S.over[r.id]; if(o && (o.old_date||"")===(r.date||"") && (o.old_action||"")===(r.action||"")) return Object.assign({},r,{date:o.date,action:o.action,modif:true}); return r; }); }
function mergeAgenda(){ S.agenda=S.agendaDb.slice(); }
const agKey=e=>"db:"+e._id;
const nameOf = par => par ? (S.names[par] || (/^u_/.test(par)?"":par)) : "";

/* ---------- écritures ---------- */
async function envoyer(doc){
  requireEdit();
  const id=today()+"-"+(slug(doc.client||"divers").slice(0,24)||"divers")+"-"+doc.type+"-"+rid();
  const row=Object.assign({cree:new Date().toISOString(),source:SOURCE,statut:"en attente"},doc,{par:S.me.login});
  await enqueue(()=>GH.put("_inbox/"+id+".json",utf8b64(JSON.stringify(row,null,1)+"\n"),msg("Envoi CRM : "+(TYPES[doc.type]||doc.type)+" pour "+(doc.client||"divers"))));
  S.envois.unshift(Object.assign({_id:id,_fichier:"_inbox/"+id+".json"},row)); badge();
  return id;
}
async function setDossier(id,patch){
  requireEdit(); patch=Object.assign({},patch,{maj:new Date().toISOString()});
  S.dossiers[id]=Object.assign({},S.dossiers[id],patch);
  const f=S.fiches.find(x=>x.id===id);
  const nv=await updateJson("_app/dossiers.json",{},o=>{ o[id]=Object.assign({},o[id],patch); return o; },"Dossier "+(f?f.nom:id)+" : "+Object.keys(patch).filter(k=>k!=="maj").join(", "));
  if(nv) S.dossiers=nv;
}
async function setDocs(fn,message){ requireEdit(); const nv=await updateJson("_app/documents.json",[],fn,message); if(nv) S.docs=nv; return nv; }
async function setRows(file,fn,message){ requireEdit(); const nv=await updateJson("_app/"+file,[],fn,message); if(nv) S[file==="mails.json"?"mailsDb":"agendaDb"]=withIds(nv); mergeAgenda(); return nv; }
const withIds = arr => (Array.isArray(arr)?arr:[]).map(x=>Object.assign({},x,{_id:x.doc_id||x.id}));
const cleanName = n => String(n||"fichier").normalize("NFC").replace(/[\\/:*?"<>|\u0000-\u001f]+/g,"_").replace(/^\.+/,"").slice(0,120) || "fichier";
async function shrinkPhoto(file){
  if(!/^image\/(jpeg|png|webp|heic|heif)$/.test(mimeOf(file)) || file.size<1.2*1024*1024) return file;
  try{ const bmp=await createImageBitmap(file); const M=2400, r=Math.min(1,M/Math.max(bmp.width,bmp.height));
    const c=document.createElement("canvas"); c.width=Math.round(bmp.width*r); c.height=Math.round(bmp.height*r); c.getContext("2d").drawImage(bmp,0,0,c.width,c.height);
    const b=await new Promise(ok=>c.toBlob(ok,"image/jpeg",0.85)); if(!b||b.size>=file.size) return file;
    return new File([b],file.name.replace(/\.[^.]+$/,"")+".jpg",{type:"image/jpeg"});
  }catch(e){ return file; }
}
async function uploadFile(file,dossierId,cat){
  requireEdit();
  if(cat==="photo"||/^image\//.test(mimeOf(file))) file=await shrinkPhoto(file);
  if(file.size>40*1024*1024){ const e=new Error("« "+file.name+" » dépasse 40 Mo : allège-le ou envoie-le en PDF."); e.user=true; throw e; }
  const b64=C.b64e(new Uint8Array(await file.arrayBuffer()));
  let nom=cleanName(file.name); const base=nom.replace(/(\.[^.]*)?$/,""), ext=(nom.match(/\.[^.]*$/)||[""])[0];
  for(let i=1;i<20;i++){
    const fichier="fichiers/"+dossierId+"/"+cat+"/"+nom;
    if(!S.docs.some(d=>d.fichier===fichier) && !S.blobs[fichier] && !LOCAL.has(fichier)){
      try{ await enqueue(()=>GH.put("_app/"+fichier,b64,msg("Fichier ajouté : "+fichier)));
        LOCAL.set(fichier,new Blob([file],{type:mimeOf(file)})); return {fichier,nom,mime:mimeOf(file),taille:file.size}; }
      catch(e){ if(e.status!==422) throw e; }
    }
    nom=base+"-"+(i+1)+ext;
  }
  throw new Error("nom de fichier");
}
async function addDocs(dossierId,cat,files,extra){
  const done=[];
  for(const file of files){
    try{ const r=await uploadFile(file,dossierId,cat);
      const row=Object.assign({ajoute_le:new Date().toISOString(),cat,date:today(),dossier:dossierId,mime:r.mime,nom:r.nom,source:SOURCE,taille:r.taille,id:"d"+Date.now().toString(36)+rid(),fichier:r.fichier,par:S.me.login},(S.pid&&S.pid!=="p0")?{projet:S.pid}:{},extra||{});
      await setDocs(arr=>{ arr.push(row); return arr; },"Document ajouté au dossier "+dossierId+" : "+r.nom); done.push(row);
    }catch(e){ toast(e.user?e.message:"« "+file.name+" » n’a pas pu être ajouté. Réessaie."); }
  }
  if(done.length){ toast(done.length>1?done.length+" fichiers ajoutés":"Fichier ajouté"); rerender(); }
  return done;
}
async function removeDoc(docId){
  const d=S.docs.find(x=>x.id===docId); if(!d) return;
  await setDocs(arr=>arr.filter(x=>x.id!==docId),"Document retiré : "+(d.titre||d.nom));
  if(d.fichier && !S.docs.some(x=>x.fichier===d.fichier)){
    enqueue(async()=>{ const cur=await GH.req("GET",GH.p("_app/"+d.fichier)+"?ref="+encodeURIComponent(S.cfg.branch)).catch(()=>null); if(cur&&cur.sha) await GH.del("_app/"+d.fichier,cur.sha,msg("Fichier retiré : "+d.fichier)); }).catch(()=>{});
  }
}

/* ---------- lecture automatique d'un devis PDF ---------- */
function loadScript(src){ return new Promise((ok,ko)=>{ if(document.querySelector('script[src="'+src+'"]')) return ok(); const s=document.createElement("script"); s.src=src; s.crossOrigin="anonymous"; s.onload=ok; s.onerror=()=>ko(new Error("script")); document.head.append(s); }); }
async function pdfLib(){ await loadScript(PDFLIB); const lib=window.pdfjsLib||window["pdfjs-dist/build/pdf"]; lib.GlobalWorkerOptions.workerSrc=PDFWK; return lib; }
async function pdfText(file){
  const lib=await pdfLib();
  const pdf=await lib.getDocument({data:new Uint8Array(await file.arrayBuffer()),isEvalSupported:false}).promise;
  let txt=""; for(let i=1;i<=Math.min(pdf.numPages,5);i++){ const p=await pdf.getPage(i); const c=await p.getTextContent(); txt+=c.items.map(x=>x.str+(x.hasEOL?"\n":" ")).join("")+"\n"; }
  return txt;
}
function regexDevis(t){
  const g=re=>{ const m=t.match(re); return m?m[1]:""; };
  const ht=num(g(/total\s*(?:net\s*)?h\.?\s*t\.?\s*[:\s]*([\d\s.,  ]+)/i)), ttc=num(g(/(?:total|net\s*à\s*payer)\s*t\.?\s*t\.?\s*c\.?\s*[:\s]*([\d\s.,  ]+)/i));
  let date=g(/(\d{2}\/\d{2}\/\d{4})/); if(date){ const [d,m,y]=date.split("/"); date=y+"-"+m+"-"+d; }
  const refs=refsIn(t).slice(0,3);
  const tp=typeProjet(t);
  return {numero:g(/devis\s*(?:n[°o]\.?|num[ée]ro)\s*:?\s*([A-Z0-9-]+)/i), date, ht, ttc, ref_pac:refs.join(" + "), type_projet:tp, intitule:[tp,refs[0]].filter(Boolean).join(" ")};
}
async function lireDevis(file,onStep){
  let t=""; try{ onStep("Lecture du PDF…"); t=await pdfText(file); }catch(e){ return {err:"Je n’arrive pas à lire ce PDF ici : remplis les champs à la main."}; }
  return regexDevis(t);
}

/* ---------- rendu commun ---------- */
function setHead(title,back){ $("title").textContent=title; $("back").hidden=!back; document.title=title==="CRM Robine"?"CRM Robine":title+" · CRM Robine"; }
function setTab(t){ document.querySelectorAll("[data-tab]").forEach(a=>{ if(a.dataset.tab===t) a.setAttribute("aria-current","page"); else a.removeAttribute("aria-current"); }); }
function badge(){ const n=S.envois.filter(e=>e.statut!=="rangé").length; document.querySelectorAll(".badge").forEach(b=>{ b.hidden=!n; b.textContent=n; }); }
function stageSteps(st){ const i=STAGES.findIndex(s=>s[0]===st); return '<div class="steps" aria-hidden="true">'+STAGES.map((s,k)=>'<i class="'+(k<=i||st==="termine"?"on":"")+'"></i>').join("")+'</div>'; }
function card(f){
  const fm=coordOf(f), d=D(f.id), pj=projet(f), ps=projetsOf(f), st=stageP(f,ps[0]), cr=dateCreation(f), sg=dateSignature(f);
  return '<button class="card" data-open="'+esc(f.id)+'"><div class="card-ph"'+blobAttr(d.photo,true)+'><span class="init">'+esc(initials(f.nom))+'</span><span class="stage st-'+st+'">'+esc(STAGE_L[st])+'</span></div>'+
    '<div class="card-b"><span class="card-n">'+esc(f.nom)+'</span><span class="pchips">'+ps.map(p=>'<span class="pchip '+p.energie+'">'+eIcon(p.energie)+esc(ENERGIES[p.energie])+'</span>').join("")+'</span><span class="card-p">'+esc([pj.type!==pj.intitule&&!slug(pj.intitule).includes(slug(pj.type))?pj.type:"",pj.intitule].filter(Boolean).join(" — ")||"Projet à préciser")+(pj.refs?'<br><small>'+esc(pj.refs)+'</small>':"")+'</span>'+
    (ownersOf(f).length?'<span class="card-l owners-mini">'+esc(ownersOf(f).map(o=>"« "+o.name+" »").join("  ·  "))+'</span>':"")+
    (fm.adresse?'<span class="card-l">'+esc(fm.adresse)+'</span>':"")+
    ((fm.telephone||fm.email)?'<span class="card-l">'+esc([fm.telephone,fm.email].filter(Boolean).join("  ·  "))+'</span>':"")+
    '<span class="card-d"><span>Créé <b>'+esc(cr?frDate(cr):"—")+'</b></span><span>Signé <b>'+esc(sg?frDate(sg):"—")+'</b></span></span>'+stageSteps(st)+'</div></button>';
}

/* ---------- ACCUEIL ---------- */
function weekItems(){
  const m=monday(), sun=addDays(m,6), out=[];
  clients().forEach(f=>{ const d=D(f.id); if(d.chantier_debut){ const fin=d.chantier_fin||d.chantier_debut; if(d.chantier_debut<=sun && fin>=m) out.push({edit:"chantier:"+f.id,date:d.chantier_debut<m?m:d.chantier_debut,f,txt:"Chantier "+(d.chantier_fin?"du "+frShort(d.chantier_debut)+" au "+frShort(d.chantier_fin):"le "+frShort(d.chantier_debut))}); } });
  clients().forEach(f=>projetsOf(f).filter(p=>!p.legacy&&p.chantier_debut).forEach(p=>{ const fin=p.chantier_fin||p.chantier_debut; if(p.chantier_debut<=sun && fin>=m) out.push({edit:"projet:"+f.id+"~"+p.id,open:"p-"+f.id+"~"+p.id,date:p.chantier_debut<m?m:p.chantier_debut,f,txt:ENERGIES[p.energie]+" : chantier "+(p.chantier_fin?"du "+frShort(p.chantier_debut)+" au "+frShort(p.chantier_fin):"le "+frShort(p.chantier_debut))}); }));
  S.agenda.forEach(e=>{ const dt=evDate(e); if(!dt||dt>sun||evEnd(e)<m) return; const f=evClient(e); if(!f) return; if(out.some(o=>o.f===f&&o.date===dt)) return; out.push({edit:"agenda:"+agKey(e),date:dt<m?m:dt,f,txt:(evTime(e)?evTime(e)+" — ":"")+e.sujet}); });
  clients().forEach(f=>{ if(stageOf(f)==="chantier" && !out.some(o=>o.f===f)) out.push({edit:"chantier:"+f.id,date:"",f,txt:"En chantier, dates à fixer"}); });
  return out.sort((a,b)=>(a.date||"9").localeCompare(b.date||"9"));
}
function vAccueil(){
  setHead("CRM Robine"); setTab("accueil");
  const wk=weekItems(), m=monday();
  let h='<section class="week"><h2>Chantiers de la semaine <small>du '+frShort(m)+' au '+frShort(addDays(m,6))+'</small></h2>'+
    (wk.length?'<ul>'+wk.map(w=>'<li><button data-open="'+esc(w.f.id)+'"'+(w.open?' data-hash="#'+esc(w.open)+'"':"")+' data-edit="'+esc(w.edit||"dossier:"+w.f.id)+'"><span class="wd">'+esc(w.date?new Date(w.date+"T12:00").toLocaleDateString("fr-FR",{weekday:"long",day:"numeric"}):"À caler")+'</span><span class="wn">'+esc(w.f.nom)+'</span><span class="wt">'+esc(w.txt)+'</span></button></li>').join("")+'</ul>'
      :'<p class="empty">Aucun chantier prévu cette semaine. Indique les dates de chantier dans chaque dossier.</p>')+'</section>';
  const rec=S.recents.map(id=>S.fiches.find(f=>f.id===id)).filter(Boolean).slice(0,10);
  if(rec.length) h+='<section><h2>Consultés récemment</h2><div class="recent">'+rec.map(f=>{ const d=D(f.id); return '<button data-open="'+esc(f.id)+'"><span class="av"'+blobAttr(d.photo,true)+'>'+esc(initials(f.nom))+'</span>'+esc(f.nom)+bubble(f)+'</button>'; }).join("")+'</div></section>';
  h+='<section><button class="btn" data-goto="clients">Voir tous les clients ('+clients().length+')</button></section>';
  const fo=fournisseurs(); if(fo.length) h+='<section><h2>Fournisseurs <small><a href="#fournisseurs">voir les fiches</a></small></h2><div class="recent">'+fo.map(f=>'<button data-open="'+esc(f.id)+'"><span class="av">'+esc(initials(f.nom))+'</span>'+esc(f.nom)+'</button>').join("")+'</div></section>';
  if(S.fiches.some(f=>f.id==="tableau-de-bord")) h+='<section><button class="btn ghost" data-open="tableau-de-bord">Tableau de bord Obsidian</button></section>';
  view.innerHTML=h; hydrate(view);
}

/* ---------- PLANNING des installateurs (format demi-journées : matin / après-midi) ---------- */
function planItems(){
  const out=[]; clients().forEach(f=>projetsOf(f).forEach(p=>{ const deb=pget(f,p,"chantier_debut"); if(!deb) return; let fin=pget(f,p,"chantier_fin")||deb; if(fin<deb) fin=deb; out.push({f,p,deb,fin,eq:(p.equipe||[]).map(x=>String(x).toUpperCase())}); })); return out;
}
const initCharge=n=>{ const k=Object.keys(INIT_CH).find(k=>INIT_CH[k]===n); return k||""; };
function villeOf(f){ const a=(coordOf(f).adresse||"").trim(); if(!a) return ""; const m=a.match(/\b\d{5}\s+([^,]+)/); if(m) return m[1].trim(); const parts=a.split(",").map(x=>x.trim()).filter(Boolean); return parts[parts.length-1]||""; }
function isoWeek(iso){ const d=new Date(iso+"T12:00:00"); d.setDate(d.getDate()+3-((d.getDay()+6)%7)); const w1=new Date(d.getFullYear(),0,4); return 1+Math.round(((d-w1)/864e5-3+((w1.getDay()+6)%7))/7); }
function vPlan(){
  setHead("Planning"); setTab("planning");
  const m=S.iw||monday(), n=S.ispan||1, days=[]; for(let w=0;w<n;w++) for(let i=0;i<6;i++) days.push(addDays(m,w*7+i));
  const all=planItems().concat(self.CRMT?self.CRMT.planItems():[]), td=today(), last=addDays(m,n*7-1);
  /* Mises en service : une case par technicien choisi, à la date de mise en service */
  clients().forEach(f=>projetsOf(f).forEach(p=>{ const md=p.mes_date, eq=(p.mes||[]).map(x=>String(x).toUpperCase()); if(!md||!eq.length) return; all.push({f,p:Object.assign({},p,{deb_h:"matin",fin_h:"apres-midi"}),deb:md,fin:md,eq,label:"Mise en service"}); }));
  const ord=iso=>Math.round((new Date(iso+"T12:00:00")-new Date(m+"T12:00:00"))/864e5);
  const s0n=(x,nm)=>{ const d=x.p.equipe_deb&&x.p.equipe_deb[nm]; return d&&d>x.deb?ord(d)*2:x.s0; };
  all.forEach(x=>{ x.s0=ord(x.deb)*2+(x.p.deb_h==="apres-midi"?1:0); x.s1=ord(x.fin)*2+(x.p.fin_h==="matin"?0:1); });
  const lab=x=>x.label?x.label+(x.it?"":" · "+(x.p.legacy?(projet(x.f).intitule||ENERGIES[x.p.energie]):projLabel(x.f,x.p))):x.p.legacy?(projet(x.f).intitule||projet(x.f).type||ENERGIES[x.p.energie]):projLabel(x.f,x.p);
  const slots=[]; days.forEach(d=>[0,1].forEach(h=>slots.push({d,h,v:ord(d)*2+h})));
  const tone=id=>{ let h=0; for(const c of String(id)) h=(h*31+c.charCodeAt(0))%97; return h%3; };
  const cellHtml=x=>'<button class="pl-b '+x.p.energie+' t'+tone(x.f.id)+(x.it?' tk '+esc(x.it.type):'')+'" data-hash="'+esc(x.hash||('#p-'+encodeURIComponent(x.f.id)+'~'+x.p.id))+'" title="'+esc(x.f.nom+" — "+lab(x))+'"><b>'+esc(x.f.nom)+'</b><span>'+esc(lab(x))+'</span><span>'+esc(villeOf(x.f))+'</span><em>'+esc(initCharge(chargeOf(x.f,x.p)))+'</em></button>';
  const cls=(sl,i)=>(sl.d===td?"today ":"")+(sl.h===0?"am ":"pm ")+(i>0&&sl.h===0&&(i/2)%6===0?"wk":"");
  const rows=(team,ro)=>team.map(nm=>{
    let tr='<tr><th class="pn">'+nm+'</th>', i=0;
    /* Un chantier court (demi-journée…) posé pendant un long chantier de la même personne passe devant : le long chantier se « découpe » autour au lieu de se superposer. */
    const at=v=>{ const c=all.filter(x=>x.eq.includes(nm)&&s0n(x,nm)<=v&&x.s1>=v); if(c.length<2) return c; const len=x=>x.s1-s0n(x,nm), m=Math.min(...c.map(len)); return c.filter(x=>len(x)===m); };
    while(i<slots.length){ const sl=slots[i], its=at(sl.v);
      if(its.length===1){ let k=1; while(i+k<slots.length){ const nx=at(slots[i+k].v); if(nx.length===1&&nx[0]===its[0]) k++; else break; }
        tr+='<td colspan="'+k+'" class="'+cls(sl,i)+'">'+cellHtml(its[0])+'</td>'; i+=k; continue; }
      tr+='<td class="'+cls(sl,i)+(its.length>1?" conflit":"")+'">'+(its.length?its.map(cellHtml).join(""):(S.canEdit&&!ro?'<button class="pl-add" data-icell="'+nm+'" data-day="'+sl.d+'" data-half="'+sl.h+'" aria-label="Affecter un chantier à '+nm+'">+</button>':""))+'</td>'; i++; }
    return tr+'</tr>'; }).join("");
  const colspan=slots.length+1;
  const head='<tr><th class="pn" rowspan="2"></th>'+days.map((d,i)=>'<th colspan="2" class="dh '+(d===td?"today ":"")+(i%6===0&&i>0?"wk":"")+'">'+esc(new Date(d+"T12:00").toLocaleDateString("fr-FR",{weekday:"long"}))+'<small>'+frShort(d)+'</small></th>').join("")+'</tr><tr>'+slots.map((sl,i)=>'<th class="hh '+cls(sl,i)+'">'+(sl.h===0?"Matin":"Après-midi")+'</th>').join("")+'</tr>';
  const nodate=all.filter(x=>!x.it&&!x.label&&!x.eq.length && x.fin>=m && x.deb<=last);
  const sem=isoWeek(m);
  let h='<div class="plan-bar"><div class="plan-nav"><button class="btn ghost" data-iw="-7">← Précédente</button><button class="btn ghost" data-iw="0">Aujourd’hui</button><button class="btn ghost" data-iw="7">Suivante →</button>'+(self.CRMI?'<button class="btn ghost" data-hash="#installateurs">Comptes installateurs</button>':"")+'</div><div class="plan-nav"><strong>Semaine '+sem+(n>1?" et "+(sem+1):"")+' · du '+frShort(m)+' au '+frShort(addDays(m,n*7-2))+'</strong><div class="seg" style="grid-template-columns:repeat(2,auto)"><button data-ispan="1" aria-pressed="'+(n===1)+'">1 semaine</button><button data-ispan="2" aria-pressed="'+(n===2)+'">2 semaines</button></div></div></div>'+
    '<div class="legend"><span class="lg airair"></span>PAC air/air<span class="lg aireau"></span>PAC air/eau<span class="lg bois"></span>Poêle bois<span class="hint">· chaque case : client, travaux, ville, initiales du chargé d’affaires · « + » pour affecter un chantier</span></div>'+
    '<div class="plan-wrap"><table class="plan"><thead>'+head+'</thead><tbody><tr class="band pac"><th colspan="'+colspan+'">Installateurs PAC — air/air et air/eau</th></tr>'+rows(EQUIPE_PAC)+'<tr class="band bois"><th colspan="'+colspan+'">POÊLE</th></tr>'+rows(EQUIPE_BOIS)+'<tr class="band tech"><th colspan="'+colspan+'">TECHNICIENS — mise en service, SAV, dépannage, entretien</th></tr>'+rows(EQUIPE_MES,true)+'</tbody></table></div>';
  if(nodate.length) h+='<section><h2>Chantiers datés sans équipe <small>à affecter</small></h2><div class="chips">'+nodate.map(x=>'<button class="pl-b free '+x.p.energie+'" data-hash="#p-'+esc(encodeURIComponent(x.f.id))+'~'+esc(x.p.id)+'"><b>'+esc(x.f.nom)+'</b><span>'+esc(frShort(x.deb)+(x.fin!==x.deb?" → "+frShort(x.fin):""))+" · "+esc(ENERGIES[x.p.energie])+'</span></button>').join("")+'</div></section>';
  view.innerHTML=h;
}
function openAffecter(nm,day,half){
  const bois=EQUIPE_BOIS.includes(nm), team=bois?EQUIPE_BOIS:EQUIPE_PAC;
  const opts=[]; clients().forEach(f=>projetsOf(f).forEach(p=>{ if((p.energie==="bois")!==bois) return; if(stageP(f,p)==="termine") return; opts.push({f,p}); }));
  opts.sort((a,b)=>a.f.nom.localeCompare(b.f.nom,"fr"));
  if(!opts.length){ toast("Aucun projet "+(bois?"poêle":"PAC")+" en cours à affecter"); return; }
  const sh=sheet('<h3>Affecter un chantier — '+nm+'</h3><label class="f">Projet<select id="af-p">'+opts.map((o,i)=>'<option value="'+i+'">'+esc(o.f.nom+" — "+(o.p.legacy?(projet(o.f).intitule||projet(o.f).type||ENERGIES[o.p.energie]):projLabel(o.f,o.p)))+'</option>').join("")+'</select></label><div class="row2"><label class="f">Début<input type="date" id="af-d" value="'+day+'"></label><label class="f">&nbsp;<select id="af-dh"><option value="matin"'+(half==="1"?"":" selected")+'>Matin</option><option value="apres-midi"'+(half==="1"?" selected":"")+'>Après-midi</option></select></label></div><div class="row2"><label class="f">Fin<input type="date" id="af-f" value="'+day+'"></label><label class="f">&nbsp;<select id="af-fh"><option value="matin">Matin</option><option value="apres-midi" selected>Après-midi</option></select></label></div><div class="f"><span>Équipe</span><div class="equipe" id="af-eq">'+team.map(n=>'<button type="button" class="eqb '+(bois?"bois":"airair")+'" data-afi="'+n+'" aria-pressed="'+(n===nm)+'">'+n+'</button>').join("")+'</div></div><button class="primary" id="af-save">Enregistrer au planning</button><button class="btn ghost" data-close>Annuler</button>');
  sh.querySelectorAll("[data-afi]").forEach(b=>b.addEventListener("click",e=>{ e.stopPropagation(); b.setAttribute("aria-pressed",b.getAttribute("aria-pressed")!=="true"); }));
  const pre=()=>{ const o=opts[Number($("af-p").value)]; const cd=pget(o.f,o.p,"chantier_debut"); if(cd){ $("af-d").value=cd; $("af-f").value=pget(o.f,o.p,"chantier_fin")||cd; $("af-dh").value=o.p.deb_h||"matin"; $("af-fh").value=o.p.fin_h||"apres-midi"; } sh.querySelectorAll("[data-afi]").forEach(b=>b.setAttribute("aria-pressed",(o.p.equipe||[]).map(x=>String(x).toUpperCase()).concat(cd?[]:[nm]).includes(b.dataset.afi))); };
  $("af-p").addEventListener("change",pre);
  sh.querySelector("#af-save").addEventListener("click",async ev=>{ const o=opts[Number($("af-p").value)], d1=$("af-d").value, d2=$("af-f").value||d1; if(!d1){ toast("Indique le début"); return; } if(d2<d1){ toast("La fin est avant le début"); return; }
    const eq=[...sh.querySelectorAll("[data-afi]")].filter(b=>b.getAttribute("aria-pressed")==="true").map(b=>b.dataset.afi); if(!eq.length){ toast("Choisis au moins un installateur"); return; }
    ev.target.disabled=true;
    try{ await setProjet(o.f.id,o.p.id,{chantier_debut:d1,chantier_fin:d2,deb_h:$("af-dh").value,fin_h:$("af-fh").value,equipe:eq});
      await envoyer({client:o.f.nom,fiche:o.f.chemin,type:"historique",texte:"- "+today()+" — ["+ENERGIES[o.p.energie]+"] Chantier prévu du "+d1+" au "+d2+" avec "+eq.join(", ")});
      closeSheet(); toast("Ajouté au planning"); rerender(); }catch(e){ ev.target.disabled=false; failToast(e); } });
}
function vClients(){
  setHead("Clients"); setTab("clients");
  const counts={}; clients().forEach(f=>{ const set=new Set(projetsOf(f).map(p=>stageP(f,p))); set.forEach(k=>counts[k]=(counts[k]||0)+1); });
  const ec={airair:0,aireau:0,bois:0}; clients().forEach(f=>{ new Set(projetsOf(f).map(p=>p.energie)).forEach(e=>ec[e]++); });
  let h='<section><h2>Clients <small>un dossier par client, avec ses projets PAC ou poêle bois. Clic droit (ou appui long) pour modifier.</small></h2><div style="display:flex;flex-direction:column;gap:10px;margin-bottom:12px"><div class="search"><input type="search" id="q" placeholder="Chercher : nom, ville, téléphone, référence, poêle…" value="'+esc(S.q)+'" aria-label="Chercher un client"></div>'+
    '<div class="filters" role="group" aria-label="Filtrer par énergie"><button data-efilt="tous" aria-pressed="'+(S.efilt==="tous")+'">Toutes énergies</button><button data-efilt="airair" class="e-airair" aria-pressed="'+(S.efilt==="airair")+'">PAC air/air '+ec.airair+'</button><button data-efilt="aireau" class="e-aireau" aria-pressed="'+(S.efilt==="aireau")+'">PAC air/eau '+ec.aireau+'</button><button data-efilt="bois" class="e-bois" aria-pressed="'+(S.efilt==="bois")+'">Poêle bois '+ec.bois+'</button></div>'+
    '<div class="filters" role="group" aria-label="Filtrer par étape"><button data-filt="tous" aria-pressed="'+(S.filt==="tous")+'">Tous</button>'+STAGES5.map(([k,l])=>'<button data-filt="'+k+'" aria-pressed="'+(S.filt===k)+'">'+l+' '+(counts[k]||0)+'</button>').join("")+'</div></div><div class="grid" id="grid"></div>'+
    (S.canEdit?'<p style="margin-top:12px"><button class="btn ghost" data-new="fiche">+ Nouveau client</button> <button class="btn" data-hash="#signe">Dossier signé en un clic</button></p>':"")+'</section>';
  view.innerHTML=h; drawGrid(); hydrate(view);
  $("q").addEventListener("input",e=>{ S.q=e.target.value; drawGrid(); });
}
function drawGrid(){
  const g=$("grid"); if(!g) return; const q=slug(S.q);
  const l=clients().filter(f=>{ const ps=projetsOf(f).filter(p=>S.efilt==="tous"||p.energie===S.efilt); if(!ps.length) return false; const sts=ps.map(p=>stageP(f,p)); return S.filt==="tous"?(sts.some(x=>x!=="termine")||!!q):sts.includes(S.filt); }).filter(f=>(!q || slug(f.nom+" "+f.contenu+" "+JSON.stringify(D(f.id))).includes(q) || f.contenu.replace(/\s/g,"").includes(S.q.replace(/\s/g,""))))
    .sort((a,b)=>score(b)-score(a));
  g.innerHTML=l.length?l.map(f=>'<div class="cardw" data-edit="dossier:'+esc(f.id)+'">'+bubble(f)+card(f)+'</div>').join(""):'<p class="empty">Aucun dossier ici. Crée-le depuis « Noter » → Nouveau dossier.</p>';
  hydrate(g);
}

/* ---------- ÉCHÉANCES (30 jours) : une bulle par personne, classées par type ---------- */
const bp=(inner,w)=>'<svg class="bp" viewBox="0 0 64 64" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path class="ct" d="M4 10h6M4 10v6M60 54h-6M60 54v-6M4 54h6M4 54v-6M60 10h-6M60 10v6"/><circle class="ct" cx="32" cy="32" r="27" stroke-dasharray="2 3"/>'+inner+'</svg>';
const ECH_CATS=[
 {k:"retard",t:"À rattraper",c1:"#b3261e",c2:"#e8603c",ic:bp('<circle cx="32" cy="33" r="14"/><path d="M32 24v10l7 4M27 14h10"/>')},
 {k:"relance",t:"Relances clients",c1:"#0e6b8f",c2:"#3bb4d6",ic:bp('<path d="M20 16h8l3 9-5 3a21 21 0 0010 10l3-5 9 3v8a4 4 0 01-4 4A32 32 0 0116 20a4 4 0 014-4z"/><path d="M40 14a10 10 0 019 9M40 20a5 5 0 014 4"/>')},
 {k:"devis",t:"Devis & études",c1:"#5b3fb0",c2:"#9a86e6",ic:bp('<path d="M18 12h20l8 8v32H18z"/><path d="M38 12v8h8M24 28h16M24 34h12M24 40h8"/><path d="M42 50l10-10 4 4-10 10-5 1z"/>')},
 {k:"aides",t:"Aides & financement",c1:"#177a4a",c2:"#52c08a",ic:bp('<circle cx="32" cy="32" r="16"/><path d="M38 25a8 8 0 00-12 2M24 31h13M24 36h13M26 39a8 8 0 0012 2"/>')},
 {k:"commande",t:"Commandes & livraisons",c1:"#8a5a12",c2:"#d9a441",ic:bp('<path d="M12 22l20-9 20 9v22L32 53 12 44z"/><path d="M12 22l20 9 20-9M32 31v22M22 17l20 9"/>')},
 {k:"pose",t:"Poses & chantiers",c1:"#eb620b",c2:"#f6a05a",ic:bp('<path d="M10 52h44M16 52V30l16-12 16 12v22"/><path d="M26 52V38h12v14M10 30l22-18 22 18"/>')},
 {k:"technique",t:"Technique & dossiers chantier",c1:"#2d4a5a",c2:"#6d93a8",ic:bp('<path d="M14 50L38 26M34 14a10 10 0 0012 12l-8 8-12-12z"/><path d="M44 50l6-6M20 44l-4 4"/>')},
 {k:"compta",t:"Compta & facturation",c1:"#7a3d62",c2:"#c07fa6",ic:bp('<path d="M18 12h28v40l-5-3-4 3-5-3-5 3-4-3-5 3z"/><path d="M24 22h16M24 29h16M24 36h10"/>')},
 {k:"entretien",t:"Entretien & SAV",c1:"#2a6f6a",c2:"#79c4bb",ic:bp('<circle cx="32" cy="32" r="8"/><path d="M32 12v8M32 44v8M12 32h8M44 32h8M18 18l6 6M40 40l6 6M46 18l-6 6M24 40l-6 6"/>')},
 {k:"rdv",t:"Rendez-vous",c1:"#3b57a6",c2:"#7e98e0",ic:bp('<rect x="12" y="16" width="40" height="36" rx="3"/><path d="M12 26h40M22 12v8M42 12v8M22 34h6M32 34h6M22 42h6"/>')},
 {k:"autre",t:"Autres",c1:"#5f6b74",c2:"#a3adb5",ic:bp('<circle cx="20" cy="32" r="3"/><circle cx="32" cy="32" r="3"/><circle cx="44" cy="32" r="3"/>')}
];
const ECH_PEOPLE=[{n:"Nicolas Douville",c1:"#4b3fae",c2:"#8f7fe3"},{n:"Jeremy Lecanu",c1:"#0f7b7b",c2:"#46bfae"},{n:"Angiolo Paysant",c1:"#8c5a36",c2:"#e29a5a"},{n:"Florian Delasalle",c1:"#8a1c12",c2:"#f0643a"},{n:"",c1:"#56636d",c2:"#a9b4bc"}];
const noAcc=t=>String(t||"").normalize("NFD").replace(/[̀-ͯ]/g,"").toLowerCase();
function echCat(i){
  if(i.kind==="Chantier") return "pose"; if(i.kind==="Agenda") return "rdv";
  const t=noAcc(i.txt);
  if(/\b(aide|aides|prime|cee|maprimerenov|edf|simulat|financ|eco-?ptz|pret)/.test(t)) return "aides";
  if(/relanc|rappeler|appeler|recontact|telephon|attente client|reponse|repondre|prevenir|confirmer avec/.test(t)) return "relance";
  if(/entretien|\bsav\b|maintenance|mise en service|garantie/.test(t)) return "entretien";
  if(/command|livraison|livrer|\bar\b|accuse|fournisseur|sonepar|ouest isol|delai/.test(t)) return "commande";
  if(/factur|compta|solde|recap|envoi compta|reglement|acompte|chloe|aurelie/.test(t)) return "compta";
  if(/dossier chantier|schema|alimentation|circulateur|notice|calibre|section|disjoncteur|dimension.*(circ|chauff)|liaison|technique|releve/.test(t)) return "technique";
  if(/devis|etude|chiffrage|dimensionnement|note de dim|visite|rdv|rendez-vous|proposition|metre/.test(t)) return "devis";
  if(/date de pose|pose|chantier|planning|installation|travaux/.test(t)) return "pose";
  return "autre";
}
function echOwner(i){
  if(!i.f) return "";
  const ow=ownersOf(i.f); if(!ow.length) return "";
  const bois=ow.find(o=>o.e==="bois"), pac=ow.find(o=>o.e!=="bois");
  if(bois&&(!pac||/po[eê]le|bois|granul|insert/i.test(i.txt||""))) return bois.name;
  return (pac||bois).name;
}
function vEcheances(){
  setHead("Échéances à 1 mois"); setTab("echeances");
  const t=today(), lim=addDays(t,31), marks=doneMarks(), items=[];
  S.rappels.filter(r=>!r.fait).forEach(r=>{ const f=findByName(r.client); const dt=/^\d{4}/.test(r.date||"")?r.date:""; if(dt && dt>lim) return; items.push({edit:"rappel:"+r.id,date:dt,f,nom:r.client,txt:r.action,kind:"Rappel",rem:r}); });
  clients().forEach(f=>{ const d=D(f.id);
    if(d.chantier_debut && d.chantier_debut<=lim && (d.chantier_fin||d.chantier_debut)>=t) items.push({edit:"chantier:"+f.id,date:d.chantier_debut<t?t:d.chantier_debut,f,nom:f.nom,txt:"Chantier"+(d.chantier_fin?" jusqu’au "+frDate(d.chantier_fin):""),kind:"Chantier"});
    if(d.chantier_fin && d.chantier_fin>=t && d.chantier_fin<=lim) items.push({edit:"chantier:"+f.id,date:d.chantier_fin,f,nom:f.nom,txt:"Fin de chantier prévue",kind:"Chantier"});
  });
  S.agenda.forEach(e=>{ const dt=evDate(e); if(!dt||dt<t||dt>lim) return; const f=evClient(e); if(f) items.push({edit:"agenda:"+agKey(e),date:dt,f,nom:f.nom,txt:(evTime(e)?evTime(e)+" — ":"")+e.sujet,kind:"Agenda"}); });
  items.forEach(i=>{ i.who=echOwner(i); i.cat=echCat(i); });
  const st=i=>!i.date?"":i.date<t?"hot":i.date===t?"warm":"";
  const late=items.filter(i=>i.date&&i.date<t).length, tod=items.filter(i=>i.date===t).length, up=items.filter(i=>i.date>t).length;
  let h='<div class="gauge"><div class="g-hot"><b>'+late+'</b><span>en retard</span></div><div class="g-warm"><b>'+tod+'</b><span>aujourd’hui</span></div><div class="g-cold"><b>'+up+'</b><span>d’ici le '+frShort(lim)+'</span></div></div>';
  const sel=S.ech===undefined?"*":S.ech;
  const people=ECH_PEOPLE.filter(p=>p.n||items.some(i=>!i.who));
  const cnt=w=>items.filter(i=>w==="*"||i.who===w);
  const bub=(p,k)=>{ const l=cnt(k); const hot=l.filter(i=>st(i)==="hot").length, wm=l.filter(i=>st(i)==="warm").length;
    const name=k==="*"?"Toute l’équipe":(p.n||"Sans responsable"), ini=k==="*"?"ÉQ":(p.n?initials(p.n):"?");
    const cats=ECH_CATS.map(c=>[c,l.filter(i=>i.cat===c.k).length]).filter(x=>x[1]);
    return '<button class="pbub'+(sel===k?" on":"")+'" data-ech="'+esc(k)+'" style="--c1:'+p.c1+';--c2:'+p.c2+'" aria-pressed="'+(sel===k)+'"><span class="pb-art">'+bp('<circle cx="32" cy="32" r="13"/><path d="M32 12v8M32 44v8M12 32h8M44 32h8" class="ct"/>')+'<b>'+esc(ini)+'</b></span><span class="pb-n">'+esc(name)+'</span><span class="pb-c"><strong>'+l.length+'</strong> échéance'+(l.length>1?"s":"")+'</span><span class="pb-s">'+(hot?'<i class="hot">'+hot+' en retard</i>':"")+(wm?'<i class="warm">'+wm+' aujourd’hui</i>':"")+(!hot&&!wm?'<i>rien d’urgent</i>':"")+'</span><span class="pb-k">'+cats.slice(0,4).map(x=>'<em style="--c1:'+x[0].c1+';--c2:'+x[0].c2+'">'+x[1]+' '+esc(x[0].t.split(" ")[0].toLowerCase())+'</em>').join("")+'</span></button>'; };
  h+='<div class="pbubs">'+bub({c1:"#1f3a4d",c2:"#4f7d99"},"*")+people.map(p=>bub(p,p.n)).join("")+'</div>';
  const cur=cnt(sel);
  const who=p=>{ const x=ECH_PEOPLE.find(y=>y.n===p); return x||ECH_PEOPLE[4]; };
  if(!cur.length) h+='<p class="empty">Rien d’ici un mois pour '+(sel==="*"?"l’équipe":esc(sel||"cette ligne"))+'. Ajoute des dates de chantier dans les dossiers, ou des rappels depuis « Noter ».</p>';
  else{
    h+='<div class="ccats">'+ECH_CATS.map(c=>{ const l=cur.filter(i=>i.cat===c.k).sort((a,b)=>(a.date||"9").localeCompare(b.date||"9")); if(!l.length) return "";
      const hot=l.filter(i=>st(i)==="hot").length;
      return '<section class="ccat" style="--c1:'+c.c1+';--c2:'+c.c2+'"><header><span class="cc-ic">'+c.ic+'</span><h2>'+esc(c.t)+'</h2><span class="cc-n">'+l.length+(hot?' · <b>'+hot+' en retard</b>':"")+'</span></header><ul class="list">'+
        l.map(i=>{ const done=i.rem&&marks.has(i.rem.id);
          return '<li class="due '+st(i)+(done?" done":"")+'" data-edit="'+esc(i.edit||"")+'"><span class="due-d">'+esc(i.date?relDay(i.date):"sans date")+'</span><div class="due-b"><span class="due-k">'+(i.f?'<button class="linkbtn" data-open="'+esc(i.f.id)+'">'+esc(i.nom)+'</button>':esc(i.nom))+(sel==="*"&&i.who?' <span class="wtag" style="--c1:'+who(i.who).c1+';--c2:'+who(i.who).c2+'">'+esc(initials(i.who))+'</span>':"")+'</span><br>'+inline(i.txt)+'</div>'+
          (i.rem?'<button class="tick" aria-pressed="'+!!done+'" aria-label="Marquer comme fait" data-tick="'+esc(i.rem.id)+'" '+(done||!S.canEdit?"disabled":"")+'>'+(done?ICON_OK:"")+'</button>':"")+'</li>'; }).join("")+'</ul></section>'; }).join("")+'</div>';
  }
  view.innerHTML=h;
}

/* ---------- DOSSIER ---------- */
const PTABS_BASE=[["client","Client"],["preprojet","Pré-projet"],["devis","Devis & équipement"],["chantier","Dossier chantier"],["admin","Admin & technique"],["photos","Photos"]];
const ptabs=()=>PTABS_BASE.concat(S.curP&&S.curP.energie==="aireau"?[["aides","Aides"]]:[]);
const IC={tel:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M22 16.9v3a2 2 0 01-2.2 2 19.8 19.8 0 01-8.6-3.1 19.5 19.5 0 01-6-6A19.8 19.8 0 012.1 4.2 2 2 0 014.1 2h3a2 2 0 012 1.7c.1.9.4 1.8.7 2.7a2 2 0 01-.5 2.1L8 9.8a16 16 0 006 6l1.3-1.3a2 2 0 012.1-.4c.9.3 1.8.6 2.7.7a2 2 0 011.7 2z"/></svg>',
  mail:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="2" y="4" width="20" height="16" rx="2"/><path d="M22 6l-10 7L2 6"/></svg>',
  map:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 22s7-6.2 7-12a7 7 0 10-14 0c0 5.8 7 12 7 12z"/><circle cx="12" cy="10" r="2.5"/></svg>'};
function contactActions(fm){
  const tel=(fm.telephone||"").trim(), mail=(fm.email||"").trim(), adr=(fm.adresse||"").trim();
  return '<div class="actions">'+(tel?'<a href="tel:'+esc(tel.replace(/[^\d+]/g,""))+'">'+IC.tel+esc(tel)+'</a>':'<span>'+IC.tel+'Pas de n°</span>')+
    (mail?'<a href="mailto:'+esc(mail)+'">'+IC.mail+'Écrire</a>':'<span>'+IC.mail+'Pas d’email</span>')+
    (adr?'<a href="https://www.google.com/maps/dir/?api=1&destination='+encodeURIComponent(adr)+'" target="_blank" rel="noopener noreferrer">'+IC.map+'Itinéraire</a>':'<span>'+IC.map+'Pas d’adresse</span>')+'</div>';
}
function newsBlocks(f,id){
  let h=""; const nw=S.prevSeen[id]?newsFor(f,S.prevSeen[id]):[];
  if(nw.length) h+='<div class="news"><strong>'+nw.length+' nouveauté'+(nw.length>1?"s":"")+' depuis ta dernière visite</strong>'+nw.slice(0,8).map(x=>'<p>'+esc(x.l)+' <small class="hint">'+esc(frStamp(x.t))+'</small></p>').join("")+'</div>';
  const pend=pendingFor(f);
  if(pend.length) h+='<div class="pending"><strong>'+pend.length+' info'+(pend.length>1?"s":"")+' en attente de rangement dans la fiche ('+nextSync()+')</strong>'+pend.slice(0,4).map(e=>'<p>'+esc(TYPES[e.type]||e.type)+' : '+esc(e.texte)+'</p>').join("")+'</div>';
  return h;
}
function cmdBlock(p,ro){ const on=!!p.materiel_commande; return '<div class="cmdrow"><label class="cmdbox"><input type="checkbox" data-cmd="1"'+(on?" checked":"")+ro+'><span>Matériel commandé</span></label><label class="cmddate">Date de commande<input type="date" data-cmddate="1" value="'+esc(p.materiel_commande_le||"")+'"'+ro+'></label></div>'; }
function projCard(f,p){
  const st=stageP(f,p), pj=projet(f), done=st==="termine";
  const lab=p.legacy?(pj.intitule||pj.type||ENERGIES[p.energie]):projLabel(f,p);
  const nd=docsOf(f.id,undefined,p.id).length, cs=pget(f,p,"chantier_debut"), refs=refsOfP(f,p);
  return '<button class="pcard '+p.energie+(done?" done":"")+'" data-hash="#p-'+esc(encodeURIComponent(f.id))+'~'+esc(p.id)+'"><span class="pcard-art">'+E_ART[p.energie]+'<span class="stage st-'+st+'">'+esc(STAGE_L[st])+'</span></span><span class="pcard-b"><span class="pcard-k">'+esc(ENERGIES[p.energie])+(chargeOf(f,p)?' · '+esc(chargeOf(f,p)):"")+'</span><span class="pcard-t">'+esc(lab||"Projet à préciser")+'</span>'+
    (refs?'<span class="pcard-s">'+esc(refs)+'</span>':"")+'<span class="pcard-m">'+(cs?'Chantier le '+esc(frDate(cs))+' · ':"")+nd+' document'+(nd>1?"s":"")+(p.materiel_commande?' · Matériel commandé ✓':'')+'</span>'+stageSteps(st)+'</span></button>';
}
function vDossier(id){
  const f=S.fiches.find(x=>x.id===id);
  if(!f){ setHead("Dossier introuvable",true); view.innerHTML='<p class="empty">Ce dossier n’existe pas encore. S’il vient d’être créé, il apparaîtra après la synchro de '+nextSync()+'.</p>'; return; }
  if(f.type!=="client"&&f.type!=="fournisseur"){ setHead(f.nom,true); view.innerHTML='<article class="box md">'+mdBlock(P(f).sections.flatMap(s=>(s.titre?["## "+s.titre]:[]).concat(s.lignes)))+'</article>'; return; }
  setHead(f.nom,true); setTab("clients");
  if(!S.seen.has(id)){ S.seen.add(id); S.prevSeen[id]=S.vus[id]||WEEK_AGO(); bumpView(id); }
  const fm=coordOf(f), d=D(id), isC=f.type==="client", adr=(fm.adresse||"").trim();
  let h='<section class="dhead" data-edit="dossier:'+esc(id)+'"><div class="cover"'+blobAttr(d.photo,true)+'><span class="init">'+esc(initials(f.nom))+'</span>'+
    (S.canEdit?'<label>'+(d.photo?"Changer la photo":"Ajouter une photo")+'<input type="file" accept="image/*" data-cover="'+esc(id)+'"></label>':"")+'</div>'+
    (S.canEdit?'<button class="btn dhead-edit" data-editdossier="'+esc(id)+'">✎ Modifier</button>':"")+'<div class="dinfo"><div><h2 class="dname">'+esc(f.nom)+'</h2>'+(isC?'<p class="hint">Dossier client</p>':'<p class="hint">Fournisseur</p>')+'<p class="hint">'+esc([fm.contact,adr].filter(Boolean).join(", "))+'</p></div>'+contactActions(fm)+'</div></section>';
  h+=newsBlocks(f,id);
  if(!isC){ view.innerHTML=h+'<div id="dpane">'+paneClient(f)+'</div>'; hydrate(view); return; }
  const ps=projetsOf(f), ong=ps.filter(p=>stageP(f,p)!=="termine"), arc=ps.filter(p=>stageP(f,p)==="termine");
  h+=ownersStrip(f);
  h+=paneClient(f,"top");
  h+='<section><div class="sechead"><h2>Projets en cours <small>'+ong.length+'</small></h2>'+(S.canEdit?'<button class="btn" data-newproj="'+esc(id)+'">+ Nouveau projet</button>':"")+'</div>'+
    '<div class="legend"><span class="lg airair"></span>PAC air/air<span class="lg aireau"></span>PAC air/eau<span class="lg bois"></span>Poêle bois</div>'+
    (ong.length?'<div class="pgrid">'+ong.map(p=>projCard(f,p)).join("")+'</div>':'<p class="empty">Aucun projet en cours. Crée-en un avec « + Nouveau projet ».</p>')+
    (arc.length?'<details class="arch"><summary>Archives : projets terminés ('+arc.length+')</summary><div class="pgrid">'+arc.map(p=>projCard(f,p)).join("")+'</div></details>':"")+'</section>';
  h+=paneClient(f,"bottom");
  view.innerHTML=h; hydrate(view);
}
function vProjet(id,pid){
  const f=S.fiches.find(x=>x.id===id), p=f&&getP(f,pid);
  if(!f||!p){ setHead("Projet introuvable",true); view.innerHTML='<p class="empty">Ce projet n’existe pas (ou pas encore synchronisé).</p>'; return; }
  S.pid=pid; S.curP=p; document.documentElement.dataset.proj=p.energie; const tc=document.querySelector('meta[name="theme-color"]'); if(tc) tc.setAttribute("content",THEME_C[p.energie]);
  const pj=projet(f);
  setHead(f.nom+" · "+ENERGIES[p.energie],true); setTab("clients");
  if(!S.seen.has(id)){ S.seen.add(id); S.prevSeen[id]=S.vus[id]||WEEK_AGO(); bumpView(id); }
  const fm=coordOf(f), st=stageP(f,p), ro=S.canEdit?"":" disabled";
  const lab=p.legacy?(pj.intitule||pj.type||ENERGIES[p.energie]):projLabel(f,p);
  const cr=p.legacy?dateCreation(f):(p.date_creation||""), sg=p.legacy?dateSignature(f):(p.date_signature||"");
  const adr=(fm.adresse||"").trim();
  let h='<section class="pban '+p.energie+'"><div class="pban-ic">'+eIcon(p.energie)+'</div><div class="pban-b"><p class="pban-k">'+esc(ENERGIES[p.energie])+(chargeOf(f,p)?' · chargé d’affaires : « '+esc(chargeOf(f,p))+' »':"")+'</p><h2 class="dname">'+esc(lab||"Projet à préciser")+'</h2>'+
    '<p class="pban-c"><button class="linkbtn" data-hash="#c-'+esc(encodeURIComponent(id))+'">'+esc(f.nom)+'</button>'+(fm.contact||adr?' — '+esc([fm.contact,adr].filter(Boolean).join(", ")):"")+(S.canEdit?' <button class="linkbtn" data-editproj="'+esc(id)+'">modifier le projet</button>':"")+'</p></div><div class="pban-art">'+E_ART[p.energie]+'</div></section>'+
    '<section class="pctl"><div class="stagebar five" role="group" aria-label="Étape du projet">'+STAGES5.map(([k,l])=>'<button class="st-'+k+'" data-stage="'+k+'" aria-pressed="'+(st===k)+'"'+ro+'>'+l+'</button>').join("")+'</div>'+
    (st==="termine"?'<p class="fini">Chantier fini : le matériel est rangé dans le parc du client. Le projet et tous ses fichiers restent ici, en archives.</p>':'')+
    '<div class="dates"><label>Création du dossier<input type="date" data-date="date_creation" value="'+esc(cr)+'"'+ro+'></label><label>Signature du devis<input type="date" data-date="date_signature" value="'+esc(sg)+'"'+ro+'></label><label>Début de chantier<input type="date" data-date="chantier_debut" value="'+esc(pget(f,p,"chantier_debut")||"")+'"'+ro+'></label><label>Fin de chantier<input type="date" data-date="chantier_fin" value="'+esc(pget(f,p,"chantier_fin")||"")+'"'+ro+'></label></div><div class="dates half"><label>Début : demi-journée<select data-half="deb_h"'+ro+'><option value="matin"'+(p.deb_h==="apres-midi"?"":" selected")+'>Matin</option><option value="apres-midi"'+(p.deb_h==="apres-midi"?" selected":"")+'>Après-midi</option></select></label><label>Fin : demi-journée<select data-half="fin_h"'+ro+'><option value="matin"'+(p.fin_h==="matin"?" selected":"")+'>Matin</option><option value="apres-midi"'+(p.fin_h==="matin"?"":" selected")+'>Après-midi</option></select></label></div>'+cmdBlock(p,ro)+equipeBlock(p)+contactActions(fm)+'</section>';
  h+=projetInfo(f,p);
  h+=newsBlocks(f,id);
  if(!ptabs().some(t=>t[0]===S.dtab)) S.dtab="client";
  const n={preprojet:docsOf(id,"preprojet").length+(p.legacy?linkedNotes(f).length:0), devis:docsOf(id,"devis").length, chantier:docsOf(id,"chantier").length, admin:docsOf(id,"admin").length+docsOf(id,"technique").length, photos:docsOf(id,"photo").length, aides:aideAlerts(p).length};
  h+='<div class="dtabs" role="tablist">'+ptabs().map(([k,l])=>'<button role="tab" data-dtab="'+k+'" aria-selected="'+(S.dtab===k)+'">'+l+(n[k]?'<span class="n">'+n[k]+'</span>':"")+'</button>').join("")+'</div><div id="dpane"></div>';
  view.innerHTML=h; drawPane(f); hydrate(view);
}
function equipeBlock(p){
  const team=p.energie==="bois"?EQUIPE_BOIS:EQUIPE_PAC, eq=(p.equipe||[]).map(x=>String(x).toUpperCase());
  const equipe='<div class="equipe"><span class="eq-l">Équipe de pose</span>'+team.map(n=>'<button class="eqb '+p.energie+'" data-inst="'+n+'" aria-pressed="'+eq.includes(n)+'"'+(S.canEdit?"":" disabled")+'>'+n+'</button>').join("")+'</div>'
  const mes=(p.mes||[]).map(x=>String(x).toUpperCase());
  return equipe+(p.energie==="bois"?"":'<div class="equipe"><span class="eq-l">Mise en service <small>(technicien)</small></span>'+EQUIPE_MES.map(n=>'<button class="eqb '+p.energie+'" data-mes="'+n+'" aria-pressed="'+mes.includes(n)+'"'+(S.canEdit?"":" disabled")+'>'+n+'</button>').join("")+
    '<label class="eq-date">le <input type="date" data-mesdate value="'+esc(p.mes_date||"")+'"'+(S.canEdit?"":" disabled")+'></label></div>');
}
const THEME_C={airair:"#16384d",aireau:"#212121",bois:"#3a1208"};
function projetInfo(f,p){
  const isB=p.energie==="bois", pj=projet(f), b=p.bois||{};
  const kv=a=>a.filter(x=>x[1]).map(([k,v])=>'<span class="chip"><small>'+esc(k)+'</small>'+esc(v)+'</span>').join("");
  let rows;
  if(isB) rows=[["Appareil",b.appareil],["Modèle",b.modele],["Puissance",b.puissance?b.puissance+" kW":""],["Pièce",b.piece],["Surface",b.surface?b.surface+" m²":""],["Conduit",b.conduit],["Ø conduit",b.diametre?b.diametre+" mm":""],["Sortie",b.sortie],["Air extérieur",b.air],["Sol",b.sol],["Ramonage",b.conformite]];
  else rows=p.legacy?[["Type",pj.type],["Réf. PAC",pj.refs]]:[["Type",p.type_projet],["Réf. PAC",p.ref_pac]];
  const body=kv(rows);
  return '<section class="pinfo"><div class="pinfo-h"><strong>'+(isB?"Fiche poêle":"Fiche du projet")+'</strong>'+(S.canEdit?'<button class="linkbtn" data-editproj="'+esc(f.id)+'">'+(body?"modifier":"renseigner")+'</button>':"")+'</div>'+(body?'<div class="chips">'+body+'</div>':'<p class="hint">Rien de renseigné pour l’instant.</p>')+((isB&&b.notes)?'<p class="hint" style="margin-top:6px">'+esc(b.notes)+'</p>':"")+'</section>';
}
/* ---------- Aides (PAC air/eau uniquement) ---------- */
const AIDES=[
 ["cee","Coup de pouce / CEE (EDF)",["Devis signé","Avis d’imposition","Taxe foncière ou justificatif de propriété","Simulation EDF faite","Fiche EPREL","Agrément Préférence Européenne","Facture de fin de travaux"]],
 ["mpr","MaPrimeRénov’",["Devis signé","Avis d’imposition","Taxe foncière ou justificatif de propriété","Identité numérique du client faite","RIB du client","Facture de fin de travaux"]],
 ["ecoptz","Éco-PTZ",["Devis signé","Avis d’imposition","Formulaire de la banque","Facture de fin de travaux"]]];
const AIDE_ST=[["amonter","À monter"],["envoye","Envoyé"],["attente","En attente"]];
const AIDE_STAG=21;
const daysSince=iso=>iso?Math.floor((Date.now()-new Date(iso).getTime())/864e5):0;
function aideAlerts(p){ const a=(p&&p.aides)||{}; const out=[]; AIDES.forEach(([k,l])=>{ const s=a[k]; if(s&&s.statut&&s.statut!=="amonter"&&daysSince(s.maj)>=AIDE_STAG) out.push(l+" : « "+AIDE_ST.find(x=>x[0]===s.statut)[1].toLowerCase()+" » depuis "+daysSince(s.maj)+" jours"); }); return out; }
function paneAides(f){
  const p=S.curP, a=p.aides||{}, fm=coordOf(f), ro=S.canEdit?"":" disabled", al=aideAlerts(p);
  let h='<div style="margin-top:14px;display:flex;flex-direction:column;gap:12px">';
  if(al.length) h+='<p class="pending"><strong>Dossier qui stagne</strong>'+al.map(x=>'<span>'+esc(x)+' : à relancer.</span>').join("")+'</p>';
  AIDES.forEach(([k,l,pieces])=>{ const s=a[k]||{}, pc=s.pieces||{}, done=pieces.filter(x=>pc[x]).length;
    h+='<section class="box" style="display:flex;flex-direction:column;gap:8px"><h3 style="margin:0">'+esc(l)+' <small>'+done+'/'+pieces.length+' pièces</small></h3>'+
     '<div class="seg" role="group" aria-label="Statut '+esc(l)+'">'+AIDE_ST.map(([v,t])=>'<button data-aide="'+k+'" data-ast="'+v+'" aria-pressed="'+((s.statut||"amonter")===v)+'"'+ro+'>'+t+'</button>').join("")+'</div>'+
     (s.maj?'<p class="hint">Statut mis à jour le '+esc(frDate(String(s.maj).slice(0,10)))+'</p>':"")+
     '<ul class="list">'+pieces.map(x=>'<li><label style="display:flex;gap:8px;align-items:center"><input type="checkbox" data-apiece="'+k+'" data-pn="'+esc(x)+'"'+(pc[x]?" checked":"")+ro+'> '+esc(x)+'</label></li>').join("")+'</ul></section>'; });
  const rows=[["Client",f.nom],["Adresse des travaux",fm.adresse],["Téléphone",fm.telephone||fm.contact],["Email",fm.email],["Réf. PAC",p.legacy?projet(f).refs:p.ref_pac],["Chargé d’affaires",chargeOf(f,p)]].filter(r=>r[1]);
  h+='<section class="box" style="display:flex;flex-direction:column;gap:8px"><h3 style="margin:0">Infos préremplies pour les formulaires</h3><div class="chips">'+rows.map(r=>'<span class="chip"><small>'+esc(r[0])+'</small>'+esc(r[1])+'</span>').join("")+'</div><button class="btn ghost" data-copyaide="1">Copier ces infos</button></section></div>';
  return h;
}
/* ---------- Dossier signé en un clic ---------- */
function signeChecks(f,p){
  const id=f.id, fm=coordOf(f), docs=allDocs().filter(d=>d.dossier===id), has=re=>docs.some(d=>re.test((d.nom||"")+" "+(d.titre||"")+" "+(d.cat||"")));
  const air=p.energie==="aireau", ref=p.legacy?projet(f).refs:p.ref_pac;
  const c=[["Devis signé (PDF)",docs.some(d=>d.cat==="devis"),"devis"],["Preuve d’acompte (chèque ou virement)",has(/acompte|ch[eè]que|virement/i),"admin"],["RIB",has(/\brib\b/i),"admin"],["Avis d’imposition",has(/avis|imp[oô]t/i),"admin"],["Taxe foncière",has(/taxe|fonci/i),"admin"],["Adresse des travaux",!!fm.adresse,"client"],["Téléphone ou email",!!(fm.telephone||fm.contact||fm.email),"client"],["Référence PAC",!!ref,"client"]];
  if(!air) return c.filter(x=>!/imp[oô]t|Taxe/.test(x[0])||true);
  return c;
}
function vSigne(){
  setHead("Dossier signé"); setTab("signe");
  const cl=clients().slice().sort((a,b)=>a.nom.localeCompare(b.nom,"fr"));
  const f=S.signeId&&cl.find(x=>x.id===S.signeId), ps=f?projetsOf(f):[], p=f&&(ps.find(x=>x.id===S.signePid)||ps[0]);
  let h='<section><h2>Dossier devis signé en un clic <small>choisis le client : le CRM reprend sa fiche, te dit ce qui manque, puis lance la création.</small></h2><label class="f">Client<select id="signecl"><option value="">— choisir —</option>'+cl.map(x=>'<option value="'+esc(x.id)+'"'+(f&&f.id===x.id?" selected":"")+'>'+esc(x.nom)+'</option>').join("")+'</select></label>';
  if(f){
    if(ps.length>1) h+='<label class="f" style="margin-top:8px">Projet<select id="signepr">'+ps.map(x=>'<option value="'+esc(x.id)+'"'+(x.id===p.id?" selected":"")+'>'+esc(ENERGIES[x.energie]+" — "+(x.legacy?(projet(f).intitule||""):projLabel(f,x)))+'</option>').join("")+'</select></label>';
    const ck=signeChecks(f,p), miss=ck.filter(x=>!x[1]), fm=coordOf(f), pend=S.envois.some(e=>e.type==="dossier-signe"&&e.statut!=="rangé"&&slug(e.client)===slug(f.nom));
    h+='<div class="box" style="margin-top:12px"><h3 style="margin:0 0 6px">Données reprises de la fiche</h3><div class="chips">'+[["Adresse",fm.adresse],["Tél.",fm.telephone||fm.contact],["Email",fm.email],["Réf. PAC",p.legacy?projet(f).refs:p.ref_pac],["Énergie",ENERGIES[p.energie]]].filter(r=>r[1]).map(r=>'<span class="chip"><small>'+esc(r[0])+'</small>'+esc(r[1])+'</span>').join("")+'</div></div>';
    h+='<ul class="list" style="margin-top:12px">'+ck.map(x=>'<li>'+(x[1]?'✅ ':'⚠️ ')+esc(x[0])+(x[1]?"":' — <button class="linkbtn" data-signego="'+x[2]+'">ajouter</button>')+'</li>').join("")+'</ul>';
    h+=pend?'<p class="pending"><strong>Demande envoyée.</strong> Le dossier (scans découpés, fiche récap, feuille de suivi, Géoportail, EPREL, mail compta, fiche matériel à commander) sera généré et déposé dans le dossier du client.</p>':
      (miss.length?'<p class="pending"><strong>'+miss.length+' élément'+(miss.length>1?"s":"")+' manquant'+(miss.length>1?"s":"")+'</strong><span>Ajoute-les avant la création, ou crée le dossier quand même : les manques seront notés dans l’historique, jamais sur les fiches.</span></p>':'<p class="hint" style="margin-top:12px">Tout est là.</p>')+
      '<label style="display:flex;gap:8px;margin-top:10px"><input type="checkbox" id="signefm" checked> Fiche « matériel à commander » pour les patrons</label>'+
      '<div style="display:flex;gap:8px;flex-wrap:wrap;margin-top:12px"><button class="primary" data-signe="'+(miss.length?"0":"1")+'"'+(S.canEdit?"":" disabled")+'>'+(miss.length?"Créer quand même (forcé)":"Générer le dossier signé")+'</button></div>';
  }
  view.innerHTML=h+'</section>'; hydrate(view);
  $("signecl").addEventListener("change",e=>{ S.signeId=e.target.value; S.signePid=null; vSigne(); });
  const pr=$("signepr"); if(pr) pr.addEventListener("change",e=>{ S.signePid=e.target.value; vSigne(); });
}
const FM_TXT="Générer la fiche PDF « matériel à commander » pour les patrons (charte ROBINE) : liste du matériel du devis signé avec référence exacte et intitulé, quantités, fournisseur ; la ranger dans le CRM (_app/fichiers, catégorie commande) et dans Obsidian.";
async function demandeSigne(f,p,forcer,fm){
  const ck=signeChecks(f,p), manque=ck.filter(x=>!x[1]).map(x=>x[0]), c=coordOf(f);
  await envoyer({client:f.nom,fiche:f.chemin,type:"dossier-signe",forcer:!!forcer,projet:p.id,energie:p.energie,manquants:manque,fiche_materiel:!!fm,
    donnees:{adresse:c.adresse||"",telephone:c.telephone||c.contact||"",email:c.email||"",ref_pac:p.legacy?projet(f).refs:p.ref_pac||"",charge_affaires:chargeOf(f,p)||""},
    texte:"Générer le dossier devis signé complet (skill dossier-devis-signe-complet) pour "+f.nom+(forcer&&manque.length?" — CRÉATION FORCÉE, éléments manquants : "+manque.join(", ")+" (à noter dans l’historique, pas sur les fiches)":"")+(fm?" — "+FM_TXT:"")});
}
function drawPane(f){
  const el=$("dpane"); if(!el) return; const t=S.dtab, p=S.curP;
  el.innerHTML = t==="preprojet"?paneDocs(f,["preprojet"],isBoisP()?"Plan de l’implantation, relevés de cotes, photos du conduit, notes de visite…":"Plans scannés, étude thermique, note de dimensionnement, relevés, notes de visite…",!p||p.legacy)
    : t==="devis"?paneDevis(f)+(S.canEdit?'<p style="margin-top:12px"><button class="btn ghost" data-askmateriel="'+esc(f.id)+'">Fiche matériel à commander (PDF pour les patrons)</button></p>':"") : t==="chantier"?paneChantier(f) : t==="admin"?paneAdmin(f) : t==="photos"?panePhotos(f) : t==="aides"?paneAides(f) : paneClient(f);
  hydrate(el);
}
const isBoisP=()=>!!(S.curP&&S.curP.energie==="bois");
function docRow(d){
  const img=/^image\//.test(docMime(d)); const w=nameOf(d.par); const who2=d.coffre?", rangé dans le coffre Obsidian":(w?" par "+w:"");
  return '<li class="doc"'+(d.coffre?"":' data-edit="doc:'+esc(d.id)+'"')+'><span class="doc-ic'+(img?" img":"")+'"'+(img?blobAttr(d.fichier,true):"")+'>'+(img?"":esc(((d.nom||"").split(".").pop()||"DOC").toUpperCase().slice(0,4)))+'</span>'+
    '<div class="doc-b"><a class="doc-n" href="#" data-viewfile="'+esc(d.id)+'">'+esc(d.titre||d.nom)+'</a><div class="doc-m">'+esc(CATS[d.cat]||"")+", "+esc(frDate(d.date||(d.ajoute_le||"").slice(0,10)))+esc(who2)+(d.source==="mail"?esc(", reçu par mail"):"")+(d.taille?", "+Math.max(1,Math.round(d.taille/1024))+" Ko":"")+(!S.blobs[d.fichier]&&!LOCAL.has(d.fichier)?esc(", en cours de publication"):"")+'</div></div>'+
    (S.canEdit&&!d.coffre?'<button class="doc-x" data-deldoc="'+esc(d.id)+'" aria-label="Retirer du dossier">×</button>':"")+'</li>';
}
function dropZone(id,cat,label,accept){
  if(!S.canEdit) return '<p class="conn">L’ajout de fichiers n’est pas disponible pour ton accès. Demande à Angi de te donner le droit de modifier.</p>';
  return '<div class="drop" data-drop="'+esc(cat)+'" data-for="'+esc(id)+'"><span>'+esc(label)+'</span><label class="btn">Ajouter des fichiers<input type="file" multiple '+(accept?'accept="'+accept+'"':"")+' data-up="'+esc(cat)+'" data-for="'+esc(id)+'"></label><small class="hint">Tous formats : PDF, photos, vidéos, Word, Excel… Tout s’ouvre d’un clic dans le site.</small></div>';
}
function paneDocs(f,cats,label,withNotes){
  const list=cats.flatMap(c=>docsOf(f.id,c));
  let h='<div class="cols" style="margin-top:14px"><section style="display:flex;flex-direction:column;gap:10px">'+dropZone(f.id,cats[0],label)+(list.length?'<ul class="list">'+list.map(docRow).join("")+'</ul>':'<p class="empty">Aucun document pour l’instant.</p>')+'</section>';
  if(withNotes){
    const std=/^(coordonnees|contact|installations|devis|rappels|historique|fournisseurs-lies|dossiers-clients-lies|ce-qu-on-y-commande)$/;
    const notes=P(f).sections.filter(s=>s.titre && !std.test(slug(s.titre)));
    const devSec=sec(f,/^devis/); const devExtra=devSec?devSec.lignes.filter(l=>!/^\s*\|/.test(l)&&!/^\s*<!--/.test(l)):[];
    const ln=linkedNotes(f);
    h+='<section style="display:flex;flex-direction:column;gap:10px"><h3>Notes du dossier</h3>';
    if(!notes.length && !devExtra.join("").trim() && !ln.length) h+='<p class="empty">Pas de notes d’étude dans la fiche. Ajoute-les depuis « Noter » → Note.</p>';
    if(devExtra.join("").trim()) h+='<details class="box md" open><summary>Étude et métré</summary>'+mdBlock(devExtra)+'</details>';
    notes.forEach(s=>{ h+='<details class="box md"><summary>'+esc(s.titre)+'</summary>'+mdBlock(s.lignes)+'</details>'; });
    if(ln.length) h+='<ul class="list">'+ln.map(d=>'<li><button class="doc" data-open="'+esc(d.id)+'" style="width:100%;text-align:left;cursor:pointer"><span class="doc-ic">NOTE</span><div class="doc-b"><span class="doc-n">'+esc(d.nom)+'</span><div class="doc-m">'+esc(d.statut||"")+'</div></div></button></li>').join("")+'</ul>';
    h+='</section>';
  }
  return h+'</div>';
}
function paneClient(f,part){
  const fm=coordOf(f), id=f.id;
  const coord=(sec(f,/^coordonnees|^contact$/)||{lignes:[]}).lignes.filter(l=>/^\s*-\s/.test(l));
  const kv=[["Contact",fm.contact],["Téléphone",fm.telephone],["Email",fm.email],["Adresse",fm.adresse]].filter(x=>x[1]);
  const extra=coord.filter(l=>!/^\s*-\s*(contact|t[ée]l[ée]phone|email|e-mail|adresse)\s*:/i.test(l));
  let left='<section><h3>Coordonnées</h3><div class="box"><dl class="kv">'+kv.map(([k,v])=>'<dt>'+k+'</dt><dd>'+esc(v)+'</dd>').join("")+'</dl>'+(extra.length?'<div class="md" style="margin-top:8px">'+mdBlock(extra)+'</div>':"")+'</div></section>';
  const inst=(()=>{ const s=sec(f,/^installations/); const t=s&&parseTable(s.lignes); return t?t.rows.filter(r=>Object.values(r).some(Boolean)):[]; })();
  const eqIc='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="5" width="18" height="14" rx="2"/><circle cx="14" cy="12" r="4"/><path d="M14 8v8M10 12h8M6 9h2M6 13h2"/></svg>';
  const coordH=left; let parcH=""; if(f.type!=="fournisseur"){ parcH=parcSection(f); left+=parcH; }
  const hist=((sec(f,/^historique/)||{lignes:[]}).lignes).map(l=>/^\s*-\s*(\d{4}-\d{2}-\d{2})?\s*[—-]?\s*(.*)$/.exec(l)).filter(m=>m&&m[2]).map(m=>({d:m[1]||"",t:m[2]}));
  S.agenda.forEach(e=>{ const dt=evDate(e); if(dt && dt<=today() && evClient(e)===f) hist.push({d:dt,t:"Agenda : "+e.sujet}); });
  hist.sort((a,b)=>(b.d||"").localeCompare(a.d||""));
  const marks=doneMarks();
  const rem=S.rappels.filter(r=>slug(r.client)===slug(f.nom)&&!r.fait).sort((a,b)=>(a.date||"9").localeCompare(b.date||"9"));
  let right='';
  if(rem.length) right+='<section><h3>Rappels</h3><ul class="list">'+rem.map(r=>{ const dn=marks.has(r.id); const s=!/^\d{4}/.test(r.date||"")?"":r.date<today()?"hot":r.date===today()?"warm":"";
    return '<li class="due '+s+(dn?" done":"")+'" data-edit="rappel:'+esc(r.id)+'"><span class="due-d">'+esc(/^\d{4}/.test(r.date||"")?relDay(r.date):"sans date")+'</span><div class="due-b">'+inline(r.action)+'</div><button class="tick" aria-pressed="'+dn+'" data-tick="'+esc(r.id)+'" aria-label="Marquer comme fait" '+(dn||!S.canEdit?"disabled":"")+'>'+(dn?ICON_OK:"")+'</button></li>'; }).join("")+'</ul></section>';
  const tl=i=>'<li data-edit="ligne:'+esc(id)+'" data-txt="'+esc((i.d?i.d+" — ":"")+i.t)+'"><time>'+esc(i.d?frLong(i.d):"")+'</time><p>'+inline(i.t)+'</p></li>';
  right+='<section><h3>Dernières interventions</h3>'+(hist.length?'<div class="box"><ul class="tl">'+hist.slice(0,8).map(tl).join("")+'</ul>'+(hist.length>8?'<details style="margin-top:10px"><summary class="linkbtn">Tout l’historique ('+hist.length+')</summary><ul class="tl" style="margin-top:10px">'+hist.slice(8).map(tl).join("")+'</ul></details>':"")+'</div>':'<p class="empty">Pas encore d’intervention notée.</p>')+'</section>';
  const ml=S.mailsDb.filter(m=>m.dossier===f.id).sort((a,b)=>mailKey(b).localeCompare(mailKey(a)));
  right+='<section><h3>Mails pro</h3><div id="mails">'+(ml.length?'<ul class="list">'+ml.slice(0,10).map(m=>'<li><button class="mail" data-mail="'+esc(m._id)+'" data-edit="mail:'+esc(m._id)+'" style="width:100%;text-align:left;cursor:pointer"><span class="mail-t"><span>'+esc((m.de||"").replace(/<.*>/,"").trim())+'</span><span>'+esc(m.recu||"")+'</span></span><b>'+esc(m.sujet||"(sans objet)")+'</b><p>'+esc((m.apercu||"").replace(/\s+/g," ").slice(0,220))+'</p></button></li>').join("")+'</ul>'+(ml.length>10?'<p class="hint">'+(ml.length-10)+' mail(s) plus ancien(s)</p>':""):'<p class="empty">Aucun mail rattaché à ce dossier. Ta synchro Claude les rattache depuis ta boîte OVH.</p>')+'</div></section>';
  const isF=f.type==="fournisseur";
  if(isF){
    const cmd=(sec(f,/^ce-qu-on-y-commande/)||{lignes:[]}).lignes.filter(l=>l.trim()&&l.trim()!=="-");
    const lies=linkedClients(f);
    left+='<section><h3>Ce qu’on y commande</h3>'+(cmd.length?'<div class="box md">'+mdBlock(cmd)+'</div>':'<p class="empty">Rien de noté.</p>')+'</section>';
    left+='<section><h3>Dossiers clients liés</h3>'+(lies.length?'<div class="recent">'+lies.map(c=>'<button data-open="'+esc(c.id)+'"><span class="av">'+esc(initials(c.nom))+'</span>'+esc(c.nom)+'</button>').join("")+'</div>':'<p class="empty">Aucun dossier client lié.</p>')+'</section>';
  }
  const docs=isF?docsOf(id):[];
  const full='<details class="box md fullfiche"'+(isF?"":"")+'><summary>Fiche complète (telle que dans Obsidian)</summary>'+mdBlock(P(f).sections.flatMap(s=>(s.titre?["## "+s.titre]:[]).concat(s.lignes)))+'</details>';
  if(part==="top") return '<div class="cols" style="margin-top:14px"><div style="display:flex;flex-direction:column;gap:18px">'+coordH+'</div><div style="display:flex;flex-direction:column;gap:18px">'+parcH+'</div></div>';
  if(part==="bottom") return '<div class="cols" style="margin-top:14px"><div style="display:flex;flex-direction:column;gap:18px">'+right+'</div></div>'+full;
  return '<div class="cols" style="margin-top:14px"><div style="display:flex;flex-direction:column;gap:18px">'+left+(docs.length?'<section><h3>Documents</h3><ul class="list">'+docs.map(docRow).join("")+'</ul></section>':"")+'</div><div style="display:flex;flex-direction:column;gap:18px">'+right+'</div></div>'+full;
}
/* Clients liés à un fournisseur : section « Dossiers clients liés » + fiches clients qui le citent. */
function linkedClients(f){
  const out=new Map(); const s=sec(f,/^dossiers-clients-lies/);
  (s?s.lignes.join("\n"):"").replace(/\[\[([^\]|]+)/g,(m,t)=>{ const c=findByName(t.split("/").pop()); if(c&&c.type==="client") out.set(c.id,c); });
  const re=new RegExp("\\[\\[(?:Fournisseurs/)?"+f.nom.replace(/[.*+?^${}()|[\]\\]/g,"\\$&")+"(?:\\|[^\\]]*)?\\]\\]","i");
  clients().forEach(c=>{ if(re.test(c.contenu)) out.set(c.id,c); });
  return [...out.values()].sort((a,b)=>a.nom.localeCompare(b.nom,"fr"));
}

/* ---------- EMPLOI DU TEMPS (agendas de l’équipe, _app/planning.json) ---------- */
const PCOL=["cold","warm","ok","hot"];
function planEvents(){ return ((S.planning||{}).evenements||[]); }
/* Planning publié à part (data/planning.json) : lu au chargement, puis actualisé à la demande. */
async function lirePlanning(texte){
  const o=typeof texte==="string"?JSON.parse(texte):texte;
  const pl=await C.decJson(S.key,o,C.AAD.planning); S.planning=pl; S.planH=o.h; return pl;
}
async function loadPlanning(){ try{ const r=await fetch("data/planning.json?t="+Date.now(),{cache:"no-store"}); if(r.ok) await lirePlanning(await r.json()); }catch(e){} }
S.agendaEtat="";
async function actualiserAgenda(force){
  if(!S.cfg||!S.cfg.token||!S.cfg.site) return;
  const k="crm-agenda-demande", last=lsGet(k,0);
  if(!force && Date.now()-last<5*60e3) return;
  lsSet(k,Date.now()); S.agendaEtat="actualisation…"; if(lastRoute==="agenda") vPlanning();
  try{ const r=await fetch("https://api.github.com/repos/"+S.cfg.repo+"/dispatches",{method:"POST",cache:"no-store",headers:{Authorization:"Bearer "+S.cfg.token,Accept:"application/vnd.github+json","Content-Type":"application/json"},body:JSON.stringify({event_type:"agenda"})});
    if(!r.ok) throw new Error(r.status); }catch(e){ S.agendaEtat="actualisation impossible pour le moment"; if(lastRoute==="agenda") vPlanning(); return; }
  const avant=S.planH, t0=Date.now();
  while(Date.now()-t0<180e3){
    await new Promise(ok=>setTimeout(ok,10e3));
    try{ const r=await fetch("https://api.github.com/repos/"+S.cfg.site+"/contents/data/planning.json?t="+Date.now(),{cache:"no-store",headers:{Accept:"application/vnd.github.raw"}});
      if(!r.ok) continue; const o=JSON.parse(await r.text());
      if(o.h && o.h!==avant){ await lirePlanning(o); S.agendaEtat="à jour"; toast("Emploi du temps mis à jour"); if(lastRoute==="planning"||lastRoute==="accueil") rerender(); return; }
    }catch(e){}
  }
  S.agendaEtat="vérifié, aucun changement"; if(lastRoute==="agenda") vPlanning();
}
function vPlanning(){
  setHead("Agenda de l’équipe"); setTab("agenda");
  const pl=S.planning||{personnes:[],evenements:[]}, pers=pl.personnes||[];
  const col=id=>PCOL[Math.max(0,pers.findIndex(p=>p.id===id))%PCOL.length];
  const nomP=id=>{ const p=pers.find(x=>x.id===id); return p?p.nom:id; };
  const m=S.pw||monday(), sun=addDays(m,6), sel=S.pp||"tous";
  const days=[...Array(7)].map((_,i)=>addDays(m,i));
  const evs=planEvents().filter(e=>sel==="tous"||e.personne===sel);
  const per={}; days.forEach(d=>per[d]=[]);
  evs.forEach((e,i)=>{ const a=evDate(e), b=evEnd(e)||a; if(!a) return; days.forEach(d=>{ if(d>=a&&d<=b) per[d].push(Object.assign({_i:planEvents().indexOf(e)},e)); }); });
  const tk=e=>/journ/i.test(e.debut||"")?"0":(toTime(e.debut)||"9");
  let h='<p class="hint">'+(pl.maj?"Dernier changement d’agenda relevé le "+esc(frStamp(pl.maj)):"Agendas pas encore relevés")+(S.agendaEtat?" · "+(S.agendaEtat==="actualisation…"?'<span class="spin"></span> ':"")+esc(S.agendaEtat):"")+' <button class="linkbtn" data-agendaref="1">Actualiser</button></p>';
  h+='<div style="display:flex;gap:8px;align-items:center;flex-wrap:wrap"><button class="btn ghost" data-pw="-7">← Semaine préc.</button><button class="btn ghost" data-pw="0">Cette semaine</button><button class="btn ghost" data-pw="7">Semaine suiv. →</button><span class="hint">du '+esc(frLong(m))+' au '+esc(frLong(sun))+'</span></div>';
  h+='<div class="filters" role="group" aria-label="Personne"><button data-pp="tous" aria-pressed="'+(sel==="tous")+'">Tout le monde</button>'+pers.map(p=>'<button data-pp="'+esc(p.id)+'" aria-pressed="'+(sel===p.id)+'"><span class="pdot p-'+col(p.id)+'"></span>'+esc(p.nom)+'</button>').join("")+'</div>';
  const vides=pers.filter(p=>!p.importe_le);
  if(vides.length) h+='<p class="conn">Pas encore relevé : '+vides.map(p=>esc(p.nom)).join(", ")+'.</p>';
  h+='<div class="planweek">'+days.map(d=>{ const l=per[d].sort((a,b)=>tk(a).localeCompare(tk(b))); const td=d===today();
    return '<section class="pday'+(td?" today":"")+'"><h3>'+esc(new Date(d+"T12:00").toLocaleDateString("fr-FR",{weekday:"long",day:"numeric",month:"long"}))+(td?' <small>aujourd’hui</small>':"")+'</h3>'+
      (l.length?'<ul class="list">'+l.map(e=>'<li><button class="pev p-'+col(e.personne)+'" data-pev="'+e._i+'"><span class="pev-t">'+esc(/journ/i.test(e.debut||"")?"Journée":(evTime(e)||"")+(e.fin&&toTime(e.fin)?" – "+toTime(e.fin).replace(":","h"):""))+'</span><span class="pev-b"><b>'+esc(e.sujet||"(sans objet)")+'</b>'+(e.lieu?'<small>'+esc(e.lieu)+'</small>':"")+'</span><span class="pev-p">'+esc(nomP(e.personne).split(" ")[0])+'</span></button></li>').join("")+'</ul>':'<p class="hint">Rien.</p>')+'</section>'; }).join("")+'</div>';
  if(pl.periode) h+='<p class="hint">Période relevée : '+esc(pl.periode.replace("->","→"))+'. Les agendas se mettent à jour à chaque ouverture du site et toutes les 30 minutes en journée.</p>';
  const err=pers.filter(p=>p.erreur); if(err.length) h+='<p class="conn">Dernière lecture impossible pour : '+err.map(p=>esc(p.nom)).join(", ")+' (version précédente affichée).</p>';
  view.innerHTML=h;
}
function openPlanEvent(i){
  const e=planEvents()[i]; if(!e) return; const pers=((S.planning||{}).personnes||[]).find(p=>p.id===e.personne);
  const f=e.dossier?S.fiches.find(x=>x.id===e.dossier):evClient(e);
  const allDay=/journ/i.test(e.debut||"");
  const quand=allDay?(e.jours?e.jours.split("->").map(x=>frDate(x.trim())).join(" → "):"journée entière"):[e.debut,e.fin].filter(Boolean).join(" → ");
  const rows=[["Personne",pers?pers.nom:e.personne],["Quand",quand],["Lieu",e.lieu],["Organisateur",e.organisateur],["Participants",(e.participants||[]).map(p=>typeof p==="string"?p:(p.nom||p.name||p.email||"")).filter(Boolean).join(", ")],["Catégorie",e.categorie],["Statut",e.statut||e.disponibilite],["Rappel",e.rappel]].filter(r=>r[1]);
  sheet('<h3>'+esc(e.sujet||"Événement")+'</h3><dl class="kv">'+rows.map(([k,v])=>'<dt>'+k+'</dt><dd>'+esc(v)+'</dd>').join("")+'</dl>'+(e.description?'<div class="box" style="white-space:pre-wrap;overflow-wrap:anywhere;max-height:40vh;overflow:auto">'+esc(e.description)+'</div>':"")+
    (e.lieu?'<a class="btn ghost" href="https://www.google.com/maps/dir/?api=1&destination='+encodeURIComponent(e.lieu)+'" target="_blank" rel="noopener noreferrer">Itinéraire</a>':"")+(f?'<button class="btn" data-open="'+esc(f.id)+'">Ouvrir le dossier '+esc(f.nom)+'</button>':"")+'<button class="btn ghost" data-close>Fermer</button>');
}

/* ---------- FOURNISSEURS ---------- */
function vFournisseurs(){
  setHead("Fournisseurs"); setTab("fournisseurs");
  const q=slug(S.fq||"");
  const list=fournisseurs().filter(f=>!q||slug(f.nom+" "+f.contenu).includes(q)).sort((a,b)=>a.nom.localeCompare(b.nom,"fr"));
  const icT='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M22 16.9v3a2 2 0 01-2.2 2 19.8 19.8 0 01-8.6-3.1 19.5 19.5 0 01-6-6A19.8 19.8 0 012.1 4.2 2 2 0 014.1 2h3a2 2 0 012 1.7c.1.9.4 1.8.7 2.7a2 2 0 01-.5 2.1L8 9.8a16 16 0 006 6l1.3-1.3a2 2 0 012.1-.4c.9.3 1.8.6 2.7.7a2 2 0 011.7 2z"/></svg>';
  const icM='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="2" y="4" width="20" height="16" rx="2"/><path d="M22 6l-10 7L2 6"/></svg>';
  const vide=v=>!v||/^\*?à compléter\*?$/i.test(String(v).trim());
  const card=f=>{ const c=coordOf(f), p=P(f).fm, lies=linkedClients(f);
    const cmd=(sec(f,/^ce-qu-on-y-commande/)||{lignes:[]}).lignes.map(l=>l.replace(/^\s*[-*]\s*/,"").trim()).filter(Boolean).slice(0,3);
    const hist=((sec(f,/^historique/)||{lignes:[]}).lignes).map(l=>/^\s*-\s*(\d{4}-\d{2}-\d{2})\s*[—-]\s*(.*)$/.exec(l)).filter(Boolean).sort((a,b)=>b[1].localeCompare(a[1]))[0];
    const tel=vide(c.telephone)?"":c.telephone.trim(), mail=vide(c.email)?"":c.email.trim(), pend=pendingFor(f).length;
    return '<article class="fcard"><button class="fcard-h" data-open="'+esc(f.id)+'"><span class="av">'+esc(initials(f.nom))+'</span><span><b>'+esc(f.nom)+'</b>'+(p.marques?'<small>'+esc(p.marques)+'</small>':"")+'</span>'+(pend?'<span class="notif" style="position:static;box-shadow:none">'+pend+'</span>':"")+'</button>'+
      '<dl class="kv"><dt>Contact</dt><dd>'+(vide(c.contact)?'<span class="hint">à compléter</span>':esc(c.contact))+'</dd>'+
      (cmd.length?'<dt>Commande</dt><dd>'+cmd.map(x=>inline(x)).join("<br>")+'</dd>':"")+
      (lies.length?'<dt>Dossiers</dt><dd>'+lies.map(x=>'<button class="linkbtn" data-open="'+esc(x.id)+'">'+esc(x.nom)+'</button>').join(", ")+'</dd>':"")+
      (hist?'<dt>Dernier échange</dt><dd>'+esc(frDate(hist[1]))+' — '+inline(hist[2])+'</dd>':"")+'</dl>'+
      '<div class="fcard-a">'+(tel?'<a class="btn ghost" href="tel:'+esc(tel.replace(/[^\d+]/g,""))+'">'+icT+esc(tel)+'</a>':'<span class="btn ghost" aria-disabled="true">'+icT+'Pas de n°</span>')+(mail?'<a class="btn ghost" href="mailto:'+esc(mail)+'">'+icM+'Écrire</a>':'<span class="btn ghost" aria-disabled="true">'+icM+'Pas d’email</span>')+'</div></article>'; };
  view.innerHTML='<section><div style="display:flex;gap:10px;flex-wrap:wrap;align-items:center;margin-bottom:12px"><div class="search" style="flex:1;min-width:220px"><input type="search" id="fq" placeholder="Chercher : fournisseur, marque, contact…" value="'+esc(S.fq||"")+'" aria-label="Chercher un fournisseur"></div>'+(S.canEdit?'<button class="btn" data-newfourn="1">+ Nouveau fournisseur</button>':"")+'</div>'+
    '<div class="grid" id="fgrid">'+(list.length?list.map(card).join(""):'<p class="empty">Aucun fournisseur'+(q?" pour cette recherche":"")+'.</p>')+'</div></section>';
  const qi=$("fq"); qi.addEventListener("input",e=>{ S.fq=e.target.value; const pos=e.target.selectionStart; vFournisseurs(); const n=$("fq"); n.focus(); try{ n.setSelectionRange(pos,pos); }catch(x){} });
}
const mailKey=m=>{ const r=(m.recu||"").match(/(\d{2})\/(\d{2})\/(\d{4})\s*(\d{2}:\d{2})?/); return r?r[3]+r[2]+r[1]+(r[4]||""):(m.ajoute_le||""); };
function paneDevis(f){
  const id=f.id, dv=docsOf(id,"devis"), own=S.curP&&!S.curP.legacy, lines=own?[]:ficheDevis(f), pj=own?{intitule:S.curP.titre||"",refs:"",type:""}:projet(f);
  let h='<div class="cols" style="margin-top:14px"><section style="display:flex;flex-direction:column;gap:10px"><div style="display:flex;justify-content:space-between;align-items:center;gap:10px;flex-wrap:wrap"><h3 style="margin:0">Devis</h3>'+(S.canEdit?'<button class="btn" data-devis="'+esc(id)+'">+ Ajouter un devis PDF</button>':"")+'</div>';
  h+=dv.length?'<ul class="list">'+dv.map(d=>{ const sg=/sign|accept/i.test(d.statut||"");
    return '<li class="devis'+(sg?" signe":"")+'" data-edit="devis:'+esc(d.id)+'"><span class="devis-d">'+esc(frDate(d.date)||"—")+'</span><a class="devis-t" href="#" data-viewfile="'+esc(d.id)+'">'+esc(d.intitule||d.titre||d.nom)+'</a><span class="devis-p"><b>'+esc(euro(d.ht))+(d.ht!=null&&d.ht!==""?" HT":"")+'</b><span>'+esc(euro(d.ttc))+(d.ttc?" TTC":"")+'</span></span>'+
      '<span class="devis-s">'+esc(["N° "+(d.numero||"—"),d.statut||"",d.ref_pac||""].filter(Boolean).join(", "))+(S.canEdit?' <button class="linkbtn" data-editdevis="'+esc(d.id)+'">modifier</button>':"")+'</span></li>'; }).join("")+'</ul>'
    :'<p class="empty">Aucun devis PDF. Ajoute le PDF sorti de Codial : je lis la référence PAC et les montants HT/TTC automatiquement.</p>';
  if(lines.length) h+='<details class="box"><summary>Suivi noté dans la fiche</summary><div class="md" style="margin-top:8px"><p><strong>'+esc(pj.intitule||"Projet")+'</strong></p><ul>'+lines.map(r=>'<li>'+inline([col(r,"date")&&frDate(col(r,"date")),col(r,"objet"),col(r,"montant"),col(r,"statut"),col(r,"fournisseur")].filter(Boolean).join(" — "))+'</li>').join("")+'</ul></div></details>';
  h+='</section><section style="display:flex;flex-direction:column;gap:10px"><h3 style="margin:0">Équipement chiffré</h3>';
  const refs=[...new Set(dv.flatMap(d=>String(d.ref_pac||"").split(/\s*\+\s*/)).concat(String(own?"":(D(id).ref_pac||pj.refs||"")).split(/\s*\+\s*/)).filter(Boolean))];
  h+=refs.length?'<ul class="list">'+refs.map(r=>'<li class="box equip"><span class="equip-ic"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="3" y="5" width="18" height="14" rx="2"/><circle cx="14" cy="12" r="4"/></svg></span><div><b>'+esc(r)+'</b><span>'+esc(pj.type||"")+'</span></div></li>').join("")+'</ul>':'<p class="empty">Les références apparaîtront ici dès qu’un devis est ajouté.</p>';
  return h+'</section></div>';
}
function paneChantier(f){ return paneChantier0(f)+(self.CRMI?self.CRMI.blocChantier(f,S.curP):""); }
function paneChantier0(f){
  if(isBoisP()){ const id=f.id, list=docsOf(id,"chantier"); return '<div class="cols" style="margin-top:14px"><section style="display:flex;flex-direction:column;gap:10px"><h3 style="margin:0">Dossier chantier</h3><p class="hint">Plan d’implantation, schéma du conduit / tubage, fiche de pose, certificat de ramonage et PV de réception du poêle.</p>'+(list.length?'<ul class="list">'+list.map(docRow).join("")+'</ul>':'<p class="empty">Pas encore de document de chantier.</p>')+'</section><section style="display:flex;flex-direction:column;gap:10px"><h3 style="margin:0">Ajouter un document de chantier</h3>'+dropZone(id,"chantier","Plan d’implantation, fiche de pose, PV de réception…")+'</section></div>'; }
  const id=f.id, list=docsOf(id,"chantier"), dv=docsOf(id,"devis"), pj=projet(f), asked=S.envois.some(e=>e.type==="dossier-chantier"&&e.statut!=="rangé"&&slug(e.client)===slug(f.nom));
  let h='<div class="cols" style="margin-top:14px"><section style="display:flex;flex-direction:column;gap:10px"><h3 style="margin:0">Dossier chantier</h3><p class="hint">Fiche de préparation à cocher, alimentations électriques constructeur (câbles, disjoncteurs) et schéma de principe, établis à partir du devis.</p>';
  h+=list.length?'<ul class="list">'+list.map(docRow).join("")+'</ul>':'<p class="empty">Pas encore de dossier chantier.</p>';
  if(S.canEdit) h+=asked?'<p class="pending"><strong>Demande envoyée.</strong> Le dossier sera généré à partir de « '+esc(pj.refs||pj.intitule)+' » et déposé ici.</p>'
     :'<button class="primary" data-askchantier="'+esc(id)+'"'+(dv.length||pj.refs?"":" disabled")+'>Générer le dossier chantier</button>'+(dv.length||pj.refs?"":'<p class="hint">Ajoute d’abord le devis (onglet Devis & équipement) pour que les références PAC soient connues.</p>');
  h+='</section><section style="display:flex;flex-direction:column;gap:10px"><h3 style="margin:0">Ajouter un document de chantier</h3>'+dropZone(id,"chantier","Fiche signée, PV de réception, plan d’implantation…")+'</section></div>';
  return h;
}
function paneAdmin(f){
  const id=f.id;
  const g=(cat,t,l)=>'<section style="display:flex;flex-direction:column;gap:10px"><h3 style="margin:0">'+t+'</h3>'+dropZone(id,cat,l)+(docsOf(id,cat).length?'<ul class="list">'+docsOf(id,cat).map(docRow).join("")+'</ul>':'<p class="empty">Aucun document.</p>')+'</section>';
  return '<div class="cols" style="margin-top:14px">'+g("admin","Administratif","Devis signé, attestation TVA, facture, aides (MaPrimeRénov’, CEE), PV de réception…")+g("technique","Technique","Notices constructeur, fiches techniques, certificats, attestation de mise en service…")+'</div>';
}
function panePhotos(f){ return panePhotos0(f)+(self.CRMI?self.CRMI.blocPhotos(f,S.curP):""); }
function panePhotos0(f){
  const id=f.id, ph=docsOf(id,"photo"), cover=D(id).photo;
  return '<div style="display:flex;flex-direction:column;gap:12px;margin-top:14px">'+dropZone(id,"photo","Photos de visite, de chantier, de la plaque signalétique…","image/*,video/*")+
    (ph.length?'<div class="photos">'+ph.map(d=>/^video/.test(docMime(d))?'<figure><video'+blobAttr(d.fichier)+' controls playsinline style="width:100%;height:100%;object-fit:cover"></video>'+(S.canEdit?'<figcaption><button data-deldoc="'+esc(d.id)+'">Retirer</button></figcaption>':"")+'</figure>':
      '<figure'+(d.coffre?"":' data-edit="doc:'+esc(d.id)+'"')+'><a href="#" data-viewfile="'+esc(d.id)+'"><img'+blobAttr(d.fichier)+' alt="'+esc(d.nom)+'"></a><figcaption>'+(cover===d.fichier?'<button disabled>Photo du dossier</button>':(S.canEdit?'<button data-setcover="'+esc(d.fichier)+'" data-for="'+esc(id)+'">En couverture</button>':""))+(S.canEdit&&!d.coffre?'<button data-deldoc="'+esc(d.id)+'">Retirer</button>':"")+'</figcaption></figure>').join("")+'</div>':'<p class="empty">Aucune photo.</p>')+'</div>';
}
function openMail(id){
  const m=findMail(id);
  sheet('<h3>'+esc(m?m.sujet:"Mail")+'</h3><p class="hint">'+esc(m?[m.de,m.recu].filter(Boolean).join(", "):"")+'</p><div class="box" style="white-space:pre-wrap;overflow-wrap:anywhere;max-height:60vh;overflow:auto">'+esc(m?(m.contenu||m.apercu||""):"")+'</div><p class="hint">Résumé relevé par ta synchro Claude. Le mail complet est dans ta boîte OVH.</p><button class="btn ghost" data-close>Fermer</button>');
}

/* ---------- ouverture des fichiers (aperçu PDF, image, Word, Excel) ---------- */
function download(file,name){ const u=URL.createObjectURL(file); const a=document.createElement("a"); a.href=u; a.download=name||"fichier"; document.body.append(a); a.click(); a.remove(); setTimeout(()=>URL.revokeObjectURL(u),60000); }
async function openFile(docId){
  const d=allDocs().find(x=>x.id===docId); if(!d) return;
  const ext=extOf(d.nom||d.fichier), mime=docMime(d);
  const sh=sheet('<h3>'+esc(d.titre||d.nom)+'</h3><p class="hint"><span class="spin"></span> Ouverture…</p>'); sh.style.maxWidth="980px";
  let file; try{ file=await getBlob(d.fichier,mime); if(!file) throw new Error("absent"); }catch(e){ sh.innerHTML='<h3>'+esc(d.titre||d.nom)+'</h3><p class="conn">'+(S.blobs[d.fichier]?"Impossible de récupérer ce fichier. Réessaie dans un instant.":"Ce fichier vient d’être ajouté et sera disponible dans une minute environ (publication en cours).")+'</p><button class="btn ghost" data-close>Fermer</button>'; return; }
  const app=/xls|csv|ods/.test(ext)?"Excel":/docx?|odt|rtf/.test(ext)?"Word":"l’application";
  const foot='<div style="display:flex;gap:8px;flex-wrap:wrap"><button class="btn" id="fv-dl">'+(/^(pdf|jpe?g|png|webp|gif|mp4|mov|webm)$/.test(ext)?"Télécharger":"Ouvrir dans "+app)+'</button><button class="btn ghost" data-close>Fermer</button></div>';
  const head='<h3>'+esc(d.titre||d.nom)+'</h3><p class="hint">'+esc(CATS[d.cat]||"")+", ajouté le "+esc(frDate((d.ajoute_le||"").slice(0,10)))+'</p>';
  let body='<p class="conn">Pas d’aperçu possible pour ce format ici : ouvre-le avec le bouton ci-dessous.</p>';
  const bind=()=>{ const b=sh.querySelector("#fv-dl"); if(b) b.addEventListener("click",()=>download(file,d.nom)); };
  try{
    if(/^image\//.test(mime) && !/heic|heif/.test(mime)){ const u=await blobUrl(d.fichier,mime); sh.innerHTML=head+'<div class="viewer"><img src="'+esc(u)+'" alt="'+esc(d.nom)+'"></div>'+foot; }
    else if(/^video\//.test(mime)){ const u=await blobUrl(d.fichier,mime); sh.innerHTML=head+'<div class="viewer"><video src="'+esc(u)+'" controls playsinline></video></div>'+foot; }
    else if(ext==="pdf"){ sh.innerHTML=head+'<div class="pdfv" id="fv-pdf" style="max-height:66vh;overflow:auto"><p class="hint"><span class="spin"></span> Mise en page…</p></div>'+foot; bind(); await renderPdf(file,$("fv-pdf")); return; }
    else if(/^(xlsx|xlsm|xls|ods|csv)$/.test(ext)){ await loadScript(XLSX_JS); const wb=XLSX.read(await file.arrayBuffer(),{type:"array",cellDates:true});
      const names=wb.SheetNames; const html=n=>XLSX.utils.sheet_to_html(wb.Sheets[n],{header:"",footer:""}).replace(/^[\s\S]*?<table/i,"<table").replace(/<\/table>[\s\S]*$/i,"</table>");
      body=(names.length>1?'<div class="filters" role="tablist">'+names.map((n,i)=>'<button data-xsheet="'+i+'" aria-pressed="'+(i===0)+'">'+esc(n)+'</button>').join("")+'</div>':"")+'<div class="tbl xl" id="fv-x" style="max-height:62vh;overflow:auto">'+sanitize(html(names[0]))+'</div>';
      sh.innerHTML=head+body+foot;
      sh.querySelectorAll("[data-xsheet]").forEach(b=>b.addEventListener("click",()=>{ sh.querySelectorAll("[data-xsheet]").forEach(x=>x.setAttribute("aria-pressed",x===b)); $("fv-x").innerHTML=sanitize(html(names[+b.dataset.xsheet])); }));
    } else if(ext==="docx"){ await loadScript(MAMMOTH_JS); const r=await mammoth.convertToHtml({arrayBuffer:await file.arrayBuffer()});
      body='<div class="box md word" style="max-height:62vh;overflow:auto">'+sanitize(r.value)+'</div>'; sh.innerHTML=head+body+foot;
    } else sh.innerHTML=head+body+foot;
  }catch(e){ sh.innerHTML=head+'<p class="conn">L’aperçu n’a pas pu s’afficher : ouvre le fichier avec le bouton ci-dessous.</p>'+foot; }
  bind();
}
function sanitize(html){ const t=document.createElement("template"); t.innerHTML=html; t.content.querySelectorAll("script,iframe,object,embed,link,meta,style,base,form").forEach(x=>x.remove());
  t.content.querySelectorAll("*").forEach(el=>[...el.attributes].forEach(a=>{ if(/^on/i.test(a.name)||/^\s*(javascript|vbscript):/i.test(a.value)||(a.name==="src"&&!/^data:image\//i.test(a.value))) el.removeAttribute(a.name); }));
  const d=document.createElement("div"); d.append(t.content); return d.innerHTML; }
async function renderPdf(file,el){
  try{ const lib=await pdfLib(); const pdf=await lib.getDocument({data:new Uint8Array(await file.arrayBuffer()),isEvalSupported:false}).promise; el.innerHTML="";
    const w=Math.min(el.clientWidth||800,1400), dpr=Math.min(window.devicePixelRatio||1,2);
    for(let i=1;i<=Math.min(pdf.numPages,60);i++){ if(!el.isConnected) return; const p=await pdf.getPage(i); const v1=p.getViewport({scale:1}); const vp=p.getViewport({scale:(w/v1.width)*dpr});
      const c=document.createElement("canvas"); c.width=vp.width; c.height=vp.height; el.append(c); await p.render({canvasContext:c.getContext("2d"),viewport:vp}).promise; }
    if(pdf.numPages>60) el.insertAdjacentHTML("beforeend",'<p class="hint">Aperçu limité aux 60 premières pages : télécharge le PDF pour la suite.</p>');
  }catch(e){ el.innerHTML='<p class="conn">L’aperçu PDF n’a pas pu s’afficher : télécharge le fichier.</p>'; }
}

/* ---------- clic droit / appui long : modifier ---------- */
const STAGE_OPTS=[["etude","En étude"],["attente","Attente retour client"],["accepte","Accepté"],["chantier","En chantier"],["termine","Chantier fini"]];
const dossierOpts=sel=>clients().concat(fournisseurs()).sort((a,b)=>a.nom.localeCompare(b.nom,"fr")).map(f=>'<option value="'+esc(f.id)+'"'+(f.id===sel?" selected":"")+'>'+esc(f.nom)+'</option>').join("");
let ctxEl=null, suppressClick=false;
function closeCtx(){ if(ctxEl){ ctxEl.remove(); ctxEl=null; } }
function openCtx(key,x,y,el){
  closeCtx(); if(!key||!S.canEdit) return; const kind=key.split(":")[0];
  const fid=kind==="dossier"||kind==="chantier"||kind==="ligne"||kind==="projet"?key.split(":")[1].split("~")[0]:((el.closest("[data-open]")||{}).dataset||{}).open;
  const m=document.createElement("div"); m.className="ctx"; m.setAttribute("role","menu");
  m.innerHTML='<button role="menuitem" data-ctx="edit">Modifier</button>'+(kind==="chantier"?'<button role="menuitem" data-ctx="dossier">Modifier tout le dossier</button>':"")+(fid&&!lastRoute.startsWith("c-")?'<button role="menuitem" data-ctx="open">Ouvrir le dossier</button>':"")+(["doc","mail","agenda"].includes(kind)?'<button role="menuitem" class="danger" data-ctx="del">Retirer</button>':"");
  document.body.append(m); ctxEl=m;
  const r=m.getBoundingClientRect(); m.style.left=Math.max(8,Math.min(x,innerWidth-r.width-8))+"px"; m.style.top=Math.max(8,Math.min(y,innerHeight-r.height-8))+"px";
  m.addEventListener("click",ev=>{ const b=ev.target.closest("[data-ctx]"); if(!b) return; ev.stopPropagation(); closeCtx(); const a=b.dataset.ctx;
    if(a==="edit") openEdit(key,el); else if(a==="dossier") openEdit("dossier:"+key.split(":")[1],el); else if(a==="open") location.hash="#c-"+fid; else if(a==="del") removeItem(key); });
  m.querySelector("button").focus();
}
document.addEventListener("contextmenu",e=>{ const el=e.target.closest("[data-edit]"); if(!el||!el.dataset.edit||!S.canEdit) return; e.preventDefault(); openCtx(el.dataset.edit,e.clientX,e.clientY,el); });
let lp=null;
document.addEventListener("touchstart",e=>{ const el=e.target.closest("[data-edit]"); if(!el||!el.dataset.edit||!S.canEdit||e.touches.length>1) return; const t=e.touches[0];
  lp=setTimeout(()=>{ lp=null; if(ctxEl) return; suppressClick=true; openCtx(el.dataset.edit,t.clientX,t.clientY,el); if(navigator.vibrate) navigator.vibrate(15); },550); },{passive:true});
["touchmove","touchend","touchcancel"].forEach(ev=>document.addEventListener(ev,()=>{ if(lp){ clearTimeout(lp); lp=null; } },{passive:true}));
document.addEventListener("click",e=>{ if(suppressClick){ suppressClick=false; e.preventDefault(); e.stopPropagation(); return; } if(ctxEl && !ctxEl.contains(e.target)) closeCtx(); },true);
document.addEventListener("keydown",e=>{ if(e.key==="Escape"){ closeCtx(); closeSheet(); } });
window.addEventListener("scroll",closeCtx,{passive:true});

function findAgenda(ref){ const k=ref.replace(/^db:/,""); return S.agendaDb.find(e=>e._id===k); }
function findMail(id){ return S.mailsDb.find(m=>m._id===id||m.id===id); }
const toTime=s=>{ const m=String(s||"").match(/(\d{1,2})[:h](\d{2})/); return m?pad(m[1])+":"+m[2]:""; };
const failToast=e=>toast(e&&e.user?e.message:e&&e.status===401?"Jeton GitHub refusé : préviens Angi":e&&e.status===403?"Écriture refusée par GitHub (droits du jeton)":"Pas enregistré : vérifie ta connexion et réessaie");
function openEdit(key,el){
  const [kind,...rest]=key.split(":"), ref=rest.join(":");
  if(kind==="projet"){ location.hash="#p-"+ref; return; }
  if(kind==="devis") return openEditDevis(ref);
  if(kind==="dossier"||kind==="chantier"){
    const f=S.fiches.find(x=>x.id===ref); if(!f) return; const d=D(f.id), c=coordOf(f), pj=projet(f), only=kind==="chantier";
    const sh=sheet('<h3>'+esc(f.nom)+(only?" — dates de chantier":"")+'</h3>'+
      (only?"":'<label class="f">Étape<select id="e-etape">'+STAGE_OPTS.map(([k,l])=>'<option value="'+k+'"'+(stageOf(f)===k?" selected":"")+'>'+l+'</option>').join("")+'</select></label><label class="f">Intitulé du projet<input id="e-int" value="'+esc(pj.intitule)+'"></label><div class="row2"><label class="f">Type<select id="e-type">'+["","PAC air/eau","PAC air/air","PAC air/air gainable","Chaudière","Chauffe-eau","Autre"].map(t=>'<option'+(t===pj.type?" selected":"")+'>'+t+'</option>').join("")+'</select></label><label class="f">Réf. PAC<input id="e-ref" value="'+esc(pj.refs)+'"></label></div>')+
      '<div class="row2"><label class="f">Début de chantier<input type="date" id="e-cd" value="'+esc(d.chantier_debut||"")+'"></label><label class="f">Fin de chantier<input type="date" id="e-cf" value="'+esc(d.chantier_fin||"")+'"></label></div>'+
      (only?"":'<div class="row2"><label class="f">Création du dossier<input type="date" id="e-cr" value="'+esc(dateCreation(f))+'"></label><label class="f">Signature<input type="date" id="e-sg" value="'+esc(dateSignature(f))+'"></label></div><label class="f">Contact<input id="e-ct" value="'+esc(c.contact||"")+'"></label><div class="row2"><label class="f">Téléphone<input type="tel" id="e-tel" value="'+esc(c.telephone||"")+'"></label><label class="f">Email<input type="email" id="e-em" value="'+esc(c.email||"")+'"></label></div><label class="f">Adresse<input id="e-ad" value="'+esc(c.adresse||"")+'"></label>')+
      '<button class="primary" id="e-save">Enregistrer</button><button class="btn ghost" data-close>Annuler</button>');
    sh.querySelector("#e-save").addEventListener("click",async ev=>{
      const g=k=>{ const x=$("e-"+k); return x?x.value.trim():undefined; }; const patch={}, notes=[];
      const cd=g("cd"), cf=g("cf"); if(cf && cd && cf<cd){ toast("La fin est avant le début"); return; }
      if(cd!==(d.chantier_debut||"")||cf!==(d.chantier_fin||"")){ patch.chantier_debut=cd; patch.chantier_fin=cf; notes.push(cd?"Chantier prévu "+(cf&&cf!==cd?"du "+cd+" au "+cf:"le "+cd):"Dates de chantier retirées"); }
      let coordMsg="";
      if(!only){
        const et=g("etape"); if(et!==stageOf(f)){ patch.etape=et; if(et==="accepte"&&!g("sg")) patch.date_signature=today(); notes.push("Étape du dossier : "+STAGE_L[et]); }
        if(g("int")!==pj.intitule) patch.intitule=g("int"); if(g("type")!==pj.type) patch.type_projet=g("type"); if(g("ref")!==pj.refs) patch.ref_pac=g("ref");
        if(g("cr")!==dateCreation(f)) patch.date_creation=g("cr"); if(g("sg")!==dateSignature(f)){ patch.date_signature=g("sg"); if(g("sg")) notes.push("Devis signé le "+g("sg")); }
        const cc=[]; [["ct","contact","Contact"],["tel","telephone","Téléphone"],["em","email","Email"],["ad","adresse","Adresse"]].forEach(([k,f2,l])=>{ if(g(k)!==(c[f2]||"")){ patch[f2]=g(k); cc.push(l+" : "+(g(k)||"(vide)")); } });
        if(cc.length) coordMsg="Coordonnées corrigées dans le site : "+cc.join(" ; ");
      }
      if(!Object.keys(patch).length){ closeSheet(); return; }
      ev.target.disabled=true; ev.target.innerHTML='<span class="spin"></span> Enregistrement…';
      try{ await setDossier(f.id,patch);
        if(coordMsg) await envoyer({client:f.nom,fiche:f.chemin,type:"fiche",texte:coordMsg});
        if(notes.length) await envoyer({client:f.nom,fiche:f.chemin,type:"historique",texte:"- "+today()+" — "+notes.join(" ; ")});
        closeSheet(); toast("Modifié"); rerender(); }catch(e){ ev.target.disabled=false; ev.target.textContent="Enregistrer"; failToast(e); } });
    return;
  }
  if(kind==="agenda"){
    const e=findAgenda(ref); if(!e) return; const dt=evDate(e), allDay=/journ/i.test(e.debut||""), f=evClient(e);
    const sh=sheet('<h3>Rendez-vous</h3><label class="f">Objet<input id="e-suj" value="'+esc(e.sujet||"")+'"></label><div class="row2"><label class="f">Date<input type="date" id="e-dt" value="'+esc(dt)+'"></label><label class="f">Jusqu’au<input type="date" id="e-df" value="'+esc(allDay?evEnd(e):"")+'"><small>Pour plusieurs jours</small></label></div><div class="row2"><label class="f">Début<input type="time" id="e-h1" value="'+esc(allDay?"":toTime(e.debut))+'"></label><label class="f">Fin<input type="time" id="e-h2" value="'+esc(allDay?"":toTime(e.fin))+'"></label></div><label class="f">Lieu<input id="e-lieu" value="'+esc(e.lieu||"")+'"></label><label class="f">Dossier<select id="e-dos"><option value="">Aucun</option>'+dossierOpts(f&&f.id)+'</select></label><p class="hint">La modification est faite dans le site. Ton agenda Outlook garde l’ancienne version : pense à le mettre à jour aussi.</p><button class="primary" id="e-save">Enregistrer</button><button class="btn ghost" data-close>Annuler</button>');
    sh.querySelector("#e-save").addEventListener("click",async()=>{
      const d2=$("e-dt").value; if(!d2){ toast("Indique la date"); return; } const h1=$("e-h1").value, h2=$("e-h2").value, df=$("e-df").value; const fr=x=>x.split("-").reverse().join("/");
      const row={id:e.id||("app-"+Date.now()),sujet:$("e-suj").value.trim(),lieu:$("e-lieu").value.trim(),dossier:$("e-dos").value,ajoute_le:new Date().toISOString(),source:"modifié dans le site",
        debut:h1?fr(d2)+" "+h1:"journée entière", fin:h2?fr(d2)+" "+h2:"", jours:h1?"":d2+" -> "+(df&&df>=d2?df:d2),doc_id:e.doc_id||e._id,par:S.me.login};
      try{ await setRows("agenda.json",arr=>{ const i=arr.findIndex(x=>(x.doc_id||x.id)===e._id); if(i>=0) arr[i]=Object.assign({},arr[i],row); else arr.push(row); return arr; },"Agenda : "+row.sujet);
        closeSheet(); toast("Rendez-vous modifié"); rerender(); }catch(err){ failToast(err); } });
    return;
  }
  if(kind==="rappel"){
    const raw=S.rappelsRaw.find(r=>r.id===ref), cur=S.rappels.find(r=>r.id===ref); if(!raw||!cur) return;
    const sh=sheet('<h3>Rappel — '+esc(cur.client||"")+'</h3><label class="f">Date<input type="date" id="e-dt" value="'+esc(/^\d{4}/.test(cur.date||"")?cur.date:"")+'"><small>Vide = sans date</small></label><label class="f">Quoi faire<textarea id="e-act">'+esc(cur.action||"")+'</textarea></label><button class="primary" id="e-save">Enregistrer</button><button class="btn ghost" data-close>Annuler</button>');
    sh.querySelector("#e-save").addEventListener("click",async()=>{ const nd=$("e-dt").value, na=$("e-act").value.trim(); if(!na){ toast("Le rappel est vide"); return; }
      try{ requireEdit(); const nv=await updateJson("_app/surcharges.json",{},o=>{ o[ref]={date:nd,action:na,old_date:raw.date||"",old_action:raw.action||"",maj:new Date().toISOString()}; return o; },"Rappel modifié : "+raw.client);
        if(nv){ S.over=nv; applyOver(); }
        await envoyer({client:raw.client,fiche:raw.fiche,type:"rappel",rappel_modifie:ref,texte:"Modifier le rappel « "+(raw.date||raw.date_texte||"(sans date)")+" — "+raw.action+" » en : - [ ] "+(nd||"(sans date)")+" — "+na});
        closeSheet(); toast("Rappel modifié"); rerender(); }catch(err){ failToast(err); } });
    return;
  }
  if(kind==="doc"){
    const d=S.docs.find(x=>x.id===ref); if(!d) return;
    const sh=sheet('<h3>Document</h3><label class="f">Nom affiché<input id="e-nom" value="'+esc(d.titre||d.nom)+'"></label><div class="row2"><label class="f">Rubrique<select id="e-cat">'+Object.entries(CATS).map(([k,l])=>'<option value="'+k+'"'+(k===d.cat?" selected":"")+'>'+l+'</option>').join("")+'</select></label><label class="f">Date<input type="date" id="e-dt" value="'+esc(d.date||"")+'"></label></div><label class="f">Dossier<select id="e-dos">'+dossierOpts(d.dossier)+'</select></label><button class="primary" id="e-save">Enregistrer</button><button class="btn ghost" data-close>Annuler</button>');
    sh.querySelector("#e-save").addEventListener("click",async()=>{ const p={titre:$("e-nom").value.trim()||d.nom,cat:$("e-cat").value,date:$("e-dt").value,dossier:$("e-dos").value};
      try{ await setDocs(arr=>{ const x=arr.find(y=>y.id===ref); if(!x) return undefined; Object.assign(x,p); return arr; },"Document modifié : "+p.titre); closeSheet(); toast("Document modifié"); rerender(); }catch(err){ failToast(err); } });
    return;
  }
  if(kind==="mail"){
    const m=findMail(ref); if(!m) return; const cur=m.dossier||routeIds().id;
    const sh=sheet('<h3>'+esc(m.sujet||"Mail")+'</h3><p class="hint">'+esc([m.de,m.recu].filter(Boolean).join(", "))+'</p><label class="f">Rattaché au dossier<select id="e-dos">'+dossierOpts(cur)+'</select></label><label class="f">Résumé<textarea id="e-ap">'+esc(m.apercu||"")+'</textarea></label><button class="primary" id="e-save">Enregistrer</button><button class="btn ghost" data-close>Annuler</button>');
    sh.querySelector("#e-save").addEventListener("click",async()=>{ const row={dossier:$("e-dos").value,apercu:$("e-ap").value.trim()};
      try{ await setRows("mails.json",arr=>{ const x=arr.find(y=>(y.doc_id||y.id)===m._id); if(!x) return undefined; Object.assign(x,row); return arr; },"Mail rattaché : "+(m.sujet||""));
        closeSheet(); toast("Mail rattaché"); rerender(); }catch(err){ failToast(err); } });
    return;
  }
  if(kind==="ligne"){
    const f=S.fiches.find(x=>x.id===ref); if(!f) return; const old=el.dataset.txt||"";
    const sh=sheet('<h3>Corriger — '+esc(f.nom)+'</h3><label class="f">Texte<textarea id="e-txt">'+esc(old)+'</textarea></label><p class="hint">La correction est rangée dans la fiche Obsidian à la synchro de '+nextSync()+'.</p><button class="primary" id="e-save">Envoyer la correction</button><button class="btn ghost" data-close>Annuler</button>');
    sh.querySelector("#e-save").addEventListener("click",async()=>{ const nv=$("e-txt").value.trim(); if(nv===old){ closeSheet(); return; }
      try{ await envoyer({client:f.nom,fiche:f.chemin,type:"fiche",texte:"Corriger dans la fiche : « "+old+" » → « "+(nv||"(supprimer la ligne)")+" »"}); closeSheet(); toast("Correction envoyée"); rerender(); }catch(err){ failToast(err); } });
  }
}
async function removeItem(key){
  const [kind,...rest]=key.split(":"), ref=rest.join(":");
  if(!confirm(kind==="mail"?"Retirer ce mail du dossier ? (il reste dans ta boîte)":"Retirer cet élément du site ?")) return;
  try{
    if(kind==="doc") await removeDoc(ref);
    else if(kind==="mail"){ const m=findMail(ref); if(m) await setRows("mails.json",arr=>arr.filter(x=>(x.doc_id||x.id)!==m._id),"Mail retiré du dossier : "+(m.sujet||"")); }
    else if(kind==="agenda"){ const e=findAgenda(ref); if(e) await setRows("agenda.json",arr=>arr.filter(x=>(x.doc_id||x.id)!==e._id),"Rendez-vous retiré : "+(e.sujet||"")); }
    toast("Retiré"); rerender();
  }catch(e){ failToast(e); }
}

/* ---------- feuilles modales ---------- */
function sheet(html){ closeSheet(); const bg=document.createElement("div"); bg.className="sheet-bg"; bg.id="sheetbg"; bg.innerHTML='<div class="sheet" role="dialog" aria-modal="true">'+html+'</div>';
  bg.addEventListener("click",e=>{ if(e.target===bg||e.target.closest("[data-close]")) closeSheet(); }); document.body.append(bg); return bg.firstChild; }
function closeSheet(){ const b=$("sheetbg"); if(b){ b.remove(); if(pendingRerender){ pendingRerender=false; rerender(); } } }
function devisForm(v){ v=v||{};
  return '<label class="f">Intitulé du projet<input id="dv-int" value="'+esc(v.intitule||"")+'" placeholder="PAC air/eau Panasonic 9 kW + ballon ECS"></label>'+
    '<div class="row2"><label class="f">Type<select id="dv-type">'+["","PAC air/eau","PAC air/air","PAC air/air gainable","Chaudière","Chauffe-eau","Autre"].map(t=>'<option'+(t===(v.type_projet||"")?" selected":"")+'>'+t+'</option>').join("")+'</select></label><label class="f">Réf. PAC chiffrée<input id="dv-ref" value="'+esc(v.ref_pac||"")+'"></label></div>'+
    '<div class="row2"><label class="f">N° de devis<input id="dv-num" value="'+esc(v.numero||"")+'"></label><label class="f">Date<input type="date" id="dv-date" value="'+esc(v.date||today())+'"></label></div>'+
    '<div class="row2"><label class="f">Total HT (€)<input id="dv-ht" inputmode="decimal" value="'+esc(v.ht??"")+'"></label><label class="f">Total TTC (€)<input id="dv-ttc" inputmode="decimal" value="'+esc(v.ttc??"")+'"></label></div>'+
    '<label class="f">Statut<select id="dv-st">'+["envoyé","en préparation","signé","refusé"].map(s=>'<option'+(s===(v.statut||"envoyé")?" selected":"")+'>'+s+'</option>').join("")+'</select></label>';
}
function readDevisForm(){ const g=k=>($("dv-"+k)||{}).value||""; return {intitule:g("int").trim(),type_projet:g("type"),ref_pac:g("ref").trim(),numero:g("num").trim(),date:g("date"),ht:num(g("ht")),ttc:num(g("ttc")),statut:g("st")}; }
function openDevisSheet(id){
  const f=S.fiches.find(x=>x.id===id); let file=null;
  const sh=sheet('<h3>Ajouter un devis</h3><p class="hint">Choisis le PDF du devis (Codial). Je remplis les champs, tu vérifies.</p><label class="btn" style="align-self:flex-start">Choisir le PDF<input type="file" accept="application/pdf" id="dv-file" hidden></label><p class="hint" id="dv-step"></p><div id="dv-fields">'+devisForm({})+'</div><button class="primary" id="dv-save" disabled>Enregistrer le devis</button><button class="btn ghost" data-close>Annuler</button>');
  sh.querySelector("#dv-file").addEventListener("change",async e=>{ file=e.target.files[0]; if(!file) return; $("dv-save").disabled=true;
    const step=$("dv-step"); step.innerHTML='<span class="spin"></span> '+esc(file.name);
    const v=await lireDevis(file,s=>{ step.innerHTML='<span class="spin"></span> '+esc(s); });
    $("dv-fields").innerHTML=devisForm(v); step.textContent=v.err?v.err:"Vérifie les informations lues dans « "+file.name+" »."; $("dv-save").disabled=false; });
  sh.querySelector("#dv-save").addEventListener("click",async()=>{ if(!file) return; const v=readDevisForm(); const b=$("dv-save"); b.disabled=true; b.innerHTML='<span class="spin"></span> Enregistrement…';
    if(v.statut==="signé") v.signe_le=today();
    const out=await addDocs(id,"devis",[file],Object.assign({titre:v.intitule||file.name},v));
    if(!out.length){ b.disabled=false; b.textContent="Enregistrer le devis"; return; }
    try{ const d=curVals(id), patch={}; if(!(d.intitule||d.titre)&&v.intitule) patch.intitule=v.intitule; if(!d.ref_pac&&v.ref_pac) patch.ref_pac=v.ref_pac; if(!d.type_projet&&v.type_projet) patch.type_projet=v.type_projet;
      if(v.statut==="signé"){ patch.etape="accepte"; patch.date_signature=d.date_signature||today(); } else if(!d.etape||d.etape==="etude") patch.etape="attente";
      await patchCur(id,patch);
      await envoyer({client:f.nom,fiche:f.chemin,type:"devis",texte:"| "+(v.date||today())+" | "+(v.numero?"Devis Codial n°"+v.numero+" — ":"")+(v.intitule||"")+(v.ref_pac?" ("+v.ref_pac+")":"")+" | "+(v.ht!=null?euro(v.ht)+" HT":"")+(v.ttc!=null?" ("+euro(v.ttc)+" TTC)":"")+" | "+v.statut+" | |\nPDF joint dans le site CRM."});
    }catch(e){ failToast(e); }
    closeSheet(); rerender(); });
}
function openEditDevis(docId){
  const d=S.docs.find(x=>x.id===docId); if(!d) return;
  const sh=sheet('<h3>Modifier le devis</h3>'+devisForm(d)+'<button class="primary" id="dv-save">Enregistrer</button><button class="btn ghost" data-close>Annuler</button>');
  sh.querySelector("#dv-save").addEventListener("click",async()=>{ const v=readDevisForm(); if(v.statut==="signé"&&!d.signe_le) v.signe_le=today();
    try{ await setDocs(arr=>{ const x=arr.find(y=>y.id===docId); if(!x) return undefined; Object.assign(x,{titre:v.intitule||d.nom},v); return arr; },"Devis modifié : "+(v.numero||d.nom));
      if(v.statut==="signé"&&!/sign/.test(d.statut||"")){ const f=S.fiches.find(x=>x.id===d.dossier); await setDossier(d.dossier,{etape:"accepte",date_signature:D(d.dossier).date_signature||today()}); if(f) await envoyer({client:f.nom,fiche:f.chemin,type:"devis",texte:"Devis "+(v.numero?"n°"+v.numero+" ":"")+"signé le "+today()+"."}); }
      closeSheet(); toast("Devis mis à jour"); rerender(); }catch(e){ failToast(e); } });
}
function openEditProj(id,over){
  const f=S.fiches.find(x=>x.id===id), p0=S.curP||legacyOf(f), p=(over&&over.en)?Object.assign({},p0,{energie:over.en}):p0, isB=p.energie==="bois", pj=projet(f), bo=p.bois||{};
  const inp=(k,l,v,ph)=>'<label class="f">'+l+'<input id="pj-'+k+'" value="'+esc(v||"")+'"'+(ph?' placeholder="'+esc(ph)+'"':"")+'></label>';
  const sel=(k,l,opts,v)=>'<label class="f">'+l+'<select id="pj-'+k+'">'+opts.map(o=>'<option'+(o===(v||"")?" selected":"")+'>'+esc(o)+'</option>').join("")+'</select></label>';
  const titre=(over&&over.int!==undefined)?over.int:(p.legacy?pj.intitule:(p.titre||"")), charge=(over&&over.ch!==undefined)?over.ch:(p.charge||"");
  let h='<h3>'+(isB?"Fiche poêle":"Projet")+'</h3><label class="f">Énergie<select id="pj-en">'+E_ORDER.map(e=>'<option value="'+e+'"'+(e===p.energie?" selected":"")+'>'+ENERGIES[e]+'</option>').join("")+'</select></label>'+inp("int","Intitulé du projet",titre,isB?"Poêle à granulés — séjour":"")+'<label class="f">Chargé d’affaires'+chargeSel("pj-ch",p.energie,charge)+'</label>';
  if(isB){
    h+=sel("app","Type d’appareil",APPAREILS,bo.appareil)+'<div class="row2">'+inp("mod","Marque / modèle",bo.modele)+inp("pu","Puissance (kW)",bo.puissance)+'</div><div class="row2">'+inp("pi","Pièce / emplacement",bo.piece)+inp("su","Surface à chauffer (m²)",bo.surface)+'</div>'+
      sel("cond","Conduit de fumée",["","Existant conforme","Existant à tuber","À créer (conduit isolé)","À créer (tubage)","Sortie en façade (ventouse)"],bo.conduit)+'<div class="row2">'+inp("dia","Diamètre (mm)",bo.diametre)+sel("sor","Sortie",["","Toiture","Façade","Autre"],bo.sortie)+'</div>'+
      '<div class="row2">'+sel("air","Arrivée d’air extérieure",["","Oui","Non","À prévoir"],bo.air)+sel("sol","Protection du sol",["","Existante","À prévoir (plaque / dalle)","Non nécessaire"],bo.sol)+'</div>'+
      '<div class="row2">'+sel("comb","Combustible",["","Bûches","Granulés","Bûches et granulés"],bo.combustible)+inp("conf","Ramonage / conformité",bo.conformite)+'</div><label class="f">Notes<textarea id="pj-no">'+esc(bo.notes||"")+'</textarea></label>';
  } else {
    const ty=p.legacy?pj.type:(p.type_projet||""), rf=p.legacy?pj.refs:(p.ref_pac||"");
    h+=sel("type","Type",p.energie==="aireau"?["","PAC air/eau","Chaudière","Chauffe-eau","Autre"]:["","PAC air/air","PAC air/air gainable","Autre"],ty)+inp("ref","Réf. PAC chiffrée",rf);
  }
  const sh=sheet(h+'<button class="primary" id="pj-save">Enregistrer</button><button class="btn ghost" data-close>Annuler</button>');
  $("pj-en").addEventListener("change",e=>openEditProj(id,{en:e.target.value,int:$("pj-int").value,ch:$("pj-ch").value}));
  sh.querySelector("#pj-save").addEventListener("click",async()=>{ const g=k=>(($("pj-"+k)||{}).value||"").trim(); const patch={charge:g("ch"),energie:g("en")||p.energie};
    if(p.legacy) patch.intitule=g("int"); else patch.titre=g("int");
    if(isB) patch.bois={appareil:g("app"),modele:g("mod"),puissance:g("pu"),piece:g("pi"),surface:g("su"),conduit:g("cond"),diametre:g("dia"),sortie:g("sor"),air:g("air"),sol:g("sol"),combustible:g("comb"),conformite:g("conf"),notes:g("no")};
    else { patch.type_projet=g("type"); patch.ref_pac=g("ref"); }
    try{ await setProjet(id,p.id,patch); closeSheet(); toast("Projet enregistré"); rerender();
      if(isB) await envoyer({client:f.nom,fiche:f.chemin,type:"historique",texte:"- "+today()+" — [Poêle bois] Fiche mise à jour"+(patch.bois.appareil||patch.bois.modele?" : "+[patch.bois.appareil,patch.bois.modele].filter(Boolean).join(" ")+(patch.bois.puissance?" "+patch.bois.puissance+" kW":""):"")+(patch.charge?" (chargé d’affaires : "+patch.charge+")":"")});
    }catch(e){ failToast(e); } });
}
function openNewEntretien(id){
  const f=S.fiches.find(x=>x.id===id); if(!f) return; const labs=parcItems(f).map(i=>i.label);
  const sh=sheet('<h3>Entretien — '+esc(f.nom)+'</h3><div class="row2"><label class="f">Date<input type="date" id="en-d" value="'+today()+'"></label><label class="f">Équipement<input id="en-e" list="en-l" placeholder="Choisir ou écrire"><datalist id="en-l">'+labs.map(l=>'<option value="'+esc(l)+'">').join("")+'</datalist></label></div><label class="f">Ce qui a été fait<textarea id="en-n" placeholder="Nettoyage filtres, contrôle pression, remplacement…"></textarea></label><button class="primary" id="en-save">Enregistrer l’entretien</button><button class="btn ghost" data-close>Annuler</button>');
  sh.querySelector("#en-save").addEventListener("click",async ev=>{ const row={id:"e"+Date.now().toString(36)+rid(),date:$("en-d").value||today(),equip:$("en-e").value.trim(),note:$("en-n").value.trim(),par:S.me.login}; ev.target.disabled=true;
    try{ await addEntretien(id,row); await envoyer({client:f.nom,fiche:f.chemin,type:"historique",texte:"- "+row.date+" — Entretien"+(row.equip?" "+row.equip:"")+(row.note?" : "+row.note:"")}); closeSheet(); toast("Entretien noté"); rerender(); }
    catch(e){ ev.target.disabled=false; failToast(e); } });
}
function openNewProj(id){
  const f=S.fiches.find(x=>x.id===id); if(!f) return;
  const sh=sheet('<h3>Nouveau projet pour '+esc(f.nom)+'</h3><div class="seg" role="group" aria-label="Énergie">'+E_ORDER.map(e=>'<button type="button" data-np="'+e+'" class="e-'+e+'" aria-pressed="false">'+ENERGIES[e]+'</button>').join("")+'</div><label class="f">Intitulé<input id="np-int" placeholder="Ex. : multisplit 3 pièces, poêle à granulés séjour"></label><label class="f">Chargé d’affaires<span id="np-chw"></span></label><button class="primary" id="np-save">Créer le projet</button><button class="btn ghost" data-close>Annuler</button>');
  let en="airair"; const fillCh=()=>{ $("np-chw").innerHTML=chargeSel("np-ch",en,""); }; fillCh(); const mark=()=>sh.querySelectorAll("[data-np]").forEach(x=>x.setAttribute("aria-pressed",x.dataset.np===en)); mark();
  sh.querySelectorAll("[data-np]").forEach(b=>b.addEventListener("click",e=>{ e.stopPropagation(); en=b.dataset.np; mark(); fillCh(); }));
  sh.querySelector("#np-save").addEventListener("click",async ev=>{ ev.target.disabled=true; const proj={id:"p"+rid()+Date.now().toString(36).slice(-3),energie:en,titre:$("np-int").value.trim(),charge:$("np-ch").value.trim(),etape:"etude",date_creation:today()};
    try{ await addProjet(id,proj); await envoyer({client:f.nom,fiche:f.chemin,type:"historique",texte:"- "+today()+" — Nouveau projet "+ENERGIES[en]+(proj.titre?" : "+proj.titre:"")+(proj.charge?" (chargé d’affaires : "+proj.charge+")":"")}); closeSheet(); location.hash="#p-"+encodeURIComponent(id)+"~"+proj.id; }
    catch(e){ ev.target.disabled=false; failToast(e); } });
}

/* ---------- NOTER ---------- */
function vAjouter(pre){
  setHead("Noter quelque chose"); setTab("ajouter");
  if(!S.canEdit){ view.innerHTML='<p class="empty">Ton compte est en lecture seule : demande à Angi de te donner le droit de modifier.</p>'; return; }
  if(pre) S.form=Object.assign({},S.form,pre);
  const F=S.form, list=clients().concat(fournisseurs()).sort((a,b)=>a.nom.localeCompare(b.nom,"fr")), isNew=F.type==="fiche";
  let h='<form id="form" novalidate style="max-width:640px"><div class="seg" role="group" aria-label="Type">'+["rappel","historique","installation","fiche"].map(t=>'<button type="button" data-type="'+t+'" aria-pressed="'+(F.type===t)+'">'+({rappel:"Rappel",historique:"Note",installation:"Matériel posé",fiche:"Nouveau dossier"})[t]+'</button>').join("")+'</div>';
  if(!isNew) h+='<label class="f">Dossier<select id="f-cli"><option value="">Choisir…</option>'+list.map(f=>'<option value="'+esc(f.id)+'"'+(F.cli===f.id?" selected":"")+'>'+esc(f.nom)+'</option>').join("")+'</select></label>';
  if(F.type==="rappel"){
    h+='<label class="f">Quand<input type="date" id="f-date" value="'+esc(F.date||"")+'"><small>Vide = sans date.</small></label><div class="seg">'+[["Demain",1],["Dans 3 j",3],["Dans 1 sem.",7]].map(([l,n])=>'<button type="button" data-plus="'+n+'">'+l+'</button>').join("")+'</div>';
    h+='<label class="f">Quoi faire<textarea id="f-txt" placeholder="Ex. : relancer sur le devis n°…">'+esc(F.txt||"")+'</textarea></label>';
  } else if(F.type==="installation"){
    h+='<label class="f">Équipement<input id="f-eq" placeholder="PAC air/eau" value="'+esc(F.eq||"")+'"></label><label class="f">Marque / modèle<input id="f-mo" placeholder="Panasonic WH-UDZ09KE5" value="'+esc(F.mo||"")+'"></label>';
    h+='<div class="row2"><label class="f">N° de série<input id="f-sn" value="'+esc(F.sn||"")+'"></label><label class="f">Date de pose<input type="date" id="f-ms" value="'+esc(F.ms||today())+'"></label></div><label class="f">Autres infos<textarea id="f-txt" placeholder="Puissance, fluide, garantie…">'+esc(F.txt||"")+'</textarea></label>';
  } else if(isNew){
    h+='<div class="seg"><button type="button" data-kind="client" aria-pressed="'+(F.kind!=="fournisseur")+'">Client</button><button type="button" data-kind="fournisseur" aria-pressed="'+(F.kind==="fournisseur")+'">Fournisseur</button></div>';
    if(F.kind!=="fournisseur") h+='<div class="seg" role="group" aria-label="Énergie du premier projet">'+E_ORDER.map(e=>'<button type="button" data-energie="'+e+'" class="e-'+e+'" aria-pressed="'+((F.energie||"airair")===e)+'">'+ENERGIES[e]+'</button>').join("")+'</div>';
    h+='<label class="f">Nom du dossier<input id="f-nom" placeholder="DUPONT ou Cabinet XYZ" value="'+esc(F.nom||"")+'"></label><label class="f">Contact<input id="f-ct" value="'+esc(F.ct||"")+'"></label>';
    h+='<div class="row2"><label class="f">Téléphone<input type="tel" id="f-tel" value="'+esc(F.tel||"")+'"></label><label class="f">Email<input type="email" id="f-em" value="'+esc(F.em||"")+'"></label></div><label class="f">Adresse<input id="f-ad" value="'+esc(F.ad||"")+'"></label><label class="f">Projet<textarea id="f-txt" placeholder="Ex. : remplacement chaudière fioul par PAC air/eau">'+esc(F.txt||"")+'</textarea></label>';
  } else {
    h+='<label class="f">Date<input type="date" id="f-date" value="'+esc(F.date||today())+'"></label><label class="f">Ce qui s’est passé<textarea id="f-txt" placeholder="Visite technique, relevés, accord du client…">'+esc(F.txt||"")+'</textarea></label>';
  }
  h+='<button class="primary" type="submit" id="go">Envoyer au CRM</button><p class="hint">Visible tout de suite dans le dossier, rangé dans la fiche Obsidian à '+nextSync()+'. Les devis et documents s’ajoutent directement dans le dossier.</p></form>';
  view.innerHTML=h;
}
function readForm(){ ["cli","date","txt","eq","mo","sn","ms","nom","ct","tel","em","ad"].forEach(k=>{ const el=$("f-"+k); if(el) S.form[k]=el.value; }); }
async function submitForm(){
  readForm(); const F=S.form, txt=(F.txt||"").trim(); let doc;
  if(F.type==="fiche"){ const nom=(F.nom||"").trim(); if(!nom){ toast("Donne un nom au dossier"); return; } const kind=F.kind==="fournisseur"?"fournisseur":"client";
    const l=[["Énergie",kind==="client"?ENERGIES[F.energie||"airair"]:""],["Contact",F.ct],["Téléphone",F.tel],["Email",F.em],["Adresse",F.ad]].filter(([k,v])=>(v||"").trim()).map(([k,v])=>"- "+k+" : "+v.trim());
    doc={client:nom,fiche:(kind==="client"?"Clients/":"Fournisseurs/")+nom,type:kind==="client"?"fiche":"fournisseur",texte:"Nouvelle fiche "+kind+"\n"+l.join("\n")+(txt?"\n- Projet : "+txt:"")};
  } else { const f=S.fiches.find(x=>x.id===F.cli); if(!f){ toast("Choisis le dossier"); return; } const base={client:f.nom,fiche:f.chemin};
    if(F.type==="rappel"){ if(!txt){ toast("Écris le rappel"); return; } doc=Object.assign(base,{type:"rappel",date:F.date||"",texte:"- [ ] "+(F.date||"(sans date)")+" — "+txt}); }
    else if(F.type==="installation"){ if(!F.eq&&!F.mo){ toast("Indique l’équipement"); return; } doc=Object.assign(base,{type:"installation",texte:[["Équipement",F.eq],["Marque / modèle",F.mo],["N° de série",F.sn],["Mise en service",F.ms],["Autres",txt]].filter(([k,v])=>(v||"").trim()).map(([k,v])=>k+" : "+v.trim()).join(" ; ")}); }
    else { if(!txt){ toast("Écris la note"); return; } doc=Object.assign(base,{type:"historique",texte:"- "+(F.date||today())+" — "+txt}); }
  }
  const go=$("go"); go.disabled=true; go.textContent="Envoi…";
  try{ await envoyer(doc); toast("Envoyé, rangé à "+nextSync()); const back=F.cli; S.form={type:F.type}; location.hash=(doc.type!=="fiche"&&doc.type!=="fournisseur"&&back)?"#c-"+back:"#envois"; }
  catch(e){ go.disabled=false; go.textContent="Envoyer au CRM"; failToast(e); }
}

/* ---------- ENVOIS ---------- */
function vEnvois(){
  setHead("Boîte d’envoi"); setTab("envois");
  const pend=S.envois.filter(e=>e.statut!=="rangé");
  const it=e=>'<li class="env"><div class="env-top"><b>'+esc(e.client||"Sans client")+'</b><span>'+esc(TYPES[e.type]||e.type||"")+'</span><span>'+esc(frStamp(e.cree))+(e.source?", "+esc(e.source):"")+(nameOf(e.par)?", "+esc(nameOf(e.par)):"")+'</span></div><p>'+esc(e.texte)+'</p>'+(S.canEdit&&e.source===SOURCE&&mine(e)?'<button class="linkbtn" data-undo="'+esc(e._id)+'">Annuler cet envoi</button>':"")+'</li>';
  view.innerHTML='<p class="hint">Ce que l’équipe note ici, ou que Claude note pour vous, passe par cette boîte (dossier _inbox du coffre) avant d’être rangé dans les fiches Obsidian par ta synchro Claude, qui le retire ensuite de la boîte. Prochaine synchro : '+nextSync()+'.</p><section><h2>À ranger <small>'+pend.length+'</small></h2>'+(pend.length?'<ul class="list">'+pend.map(it).join("")+'</ul>':'<p class="empty">Rien en attente.</p>')+'</section>';
}

/* ---------- ADMINISTRATION ---------- */
async function fetchUsers(){ const r=await fetch("users.json?t="+Date.now(),{cache:"no-store"}); if(!r.ok) throw new Error("Comptes indisponibles ("+r.status+")"); return r.json(); }
async function readAnnuaire(users,key){ if(!users||!users.annuaire) return []; try{ return await C.decJson(key,users.annuaire,C.AAD.annuaire); }catch(e){ return []; } }
const passMeter = id => '<div class="meter" aria-hidden="true"><i id="'+id+'-m" style="width:0"></i></div><small id="'+id+'-h">Au moins '+C.MIN_PASS+' caractères. Une phrase de plusieurs mots est idéale.</small>';
function bindMeter(id){ const el=$(id); if(!el) return; el.addEventListener("input",()=>{ const n=[...el.value].length, ok=n>=C.MIN_PASS; const m=$(id+"-m"); m.style.width=Math.min(100,n/C.MIN_PASS*100)+"%"; m.classList.toggle("ok",ok); $(id+"-h").textContent=ok?n+" caractères : OK":n+" / "+C.MIN_PASS+" caractères minimum"; }); }
async function ensureRawKey(){
  if(S.rawKey) return true;
  return new Promise(res=>{ const sh=sheet('<h3>Confirme ton mot de passe</h3><p class="hint">Pour créer ou modifier des comptes, la clé de données doit être déverrouillée avec ton mot de passe.</p><label class="f">Mot de passe<input type="password" id="rk-p" autocomplete="current-password"></label><p class="err" id="rk-e" hidden></p><button class="primary" id="rk-go">Déverrouiller</button><button class="btn ghost" data-close>Annuler</button>');
    let done=false; const obs=new MutationObserver(()=>{ if(!sh.isConnected&&!done){ done=true; obs.disconnect(); res(false); } }); obs.observe(document.body,{childList:true});
    $("rk-go").addEventListener("click",async()=>{ const b=$("rk-go"); b.disabled=true; b.innerHTML='<span class="spin"></span> Vérification…';
      try{ const u=await fetchUsers(); const r=await C.unwrap(u,S.me.login,$("rk-p").value); S.rawKey=r.raw; done=true; obs.disconnect(); closeSheet(); res(true); }
      catch(e){ $("rk-e").hidden=false; $("rk-e").textContent=e.message; b.disabled=false; b.textContent="Déverrouiller"; } }); });
}
async function vAdmin(){
  setHead("Administration",true); setTab("");
  if(!S.me||S.me.role!=="admin"){ view.innerHTML='<p class="empty">Cette page est réservée à l’administrateur.</p>'; return; }
  view.innerHTML='<p class="status"><span class="spin"></span> Lecture des comptes…</p>';
  let users, ann;
  try{ const cur=await GH.get("_site/users.json"); users=cur?JSON.parse(cur.text):await fetchUsers(); ann=await readAnnuaire(users,S.key); }
  catch(e){ try{ users=await fetchUsers(); ann=await readAnnuaire(users,S.key); }catch(x){ view.innerHTML='<p class="err">Impossible de lire les comptes : '+esc(e.message)+'</p>'; return; } }
  S.names={}; ann.forEach(a=>{ S.names[a.login]=a.nom||a.login; S.names[a.id]=a.nom||a.login; });
  const ids=new Set((users.comptes||[]).map(c=>c.id));
  const rows=ann.slice().sort((a,b)=>(a.nom||a.login).localeCompare(b.nom||b.login,"fr"));
  let h='<section><h2>Comptes <small>'+rows.length+'</small></h2><p class="hint">Les mots de passe ne sont jamais stockés : chaque compte contient la clé de données, chiffrée avec son mot de passe (PBKDF2-SHA256, '+C.ITER.toLocaleString("fr-FR")+' itérations, sel unique). Les changements sont publiés en une minute environ.</p><ul class="list" style="margin-top:10px">'+
    rows.map(a=>'<li class="user"><span class="av">'+esc(initials(a.nom||a.login))+'</span><div class="user-b"><b>'+esc(a.nom||a.login)+'</b><span>'+esc(a.login)+(a.maj?" · modifié le "+esc(frDate(a.maj)):"")+(ids.has(a.id)?"":" · clé absente")+'</span></div><span class="role '+esc(a.role)+'">'+esc(ROLES[a.role]||a.role)+'</span><button class="btn ghost" data-uedit="'+esc(a.id)+'">Modifier</button></li>').join("")+'</ul></section>'+
    '<section><button class="primary" data-unew="1" style="width:100%;max-width:420px">+ Créer un compte</button></section>'+
    '<section class="box"><h3>Révoquer vraiment un accès</h3><p class="hint">Supprimer un compte l’empêche de se connecter. Mais une personne qui a déjà eu accès a pu garder la clé de données ou le jeton GitHub : en cas de départ ou de doute, change aussi le jeton (CRM_SITE_TOKEN) et la clé (DATA_KEY), puis recrée les comptes (voir INSTALLATION.md).</p></section>';
  view.innerHTML=h;
  view.querySelectorAll("[data-uedit]").forEach(b=>b.addEventListener("click",async()=>{ if(await ensureRawKey()) userSheet(ann.find(a=>a.id===b.dataset.uedit)); }));
  view.querySelector("[data-unew]").addEventListener("click",async()=>{ if(await ensureRawKey()) userSheet(null); });
}
function userSheet(a){
  const isNew=!a;
  const sh=sheet('<h3>'+(isNew?"Nouveau compte":"Modifier "+esc(a.nom||a.login))+'</h3>'+
    '<label class="f">Identifiant<input id="u-login" autocomplete="off" autocapitalize="none" spellcheck="false" value="'+esc(a?a.login:"")+'"><small>Sert à se connecter (sans majuscules ni espaces de préférence).</small></label>'+
    '<label class="f">Nom affiché<input id="u-nom" value="'+esc(a?a.nom||"":"")+'"></label>'+
    '<label class="f">Rôle<select id="u-role">'+Object.entries(ROLES).map(([k,l])=>'<option value="'+k+'"'+((a?a.role:"edition")===k?" selected":"")+'>'+l+'</option>').join("")+'</select><small>Lecture seule : voit tout, ne modifie rien. Modification : peut tout modifier sauf les comptes.</small></label>'+
    '<label class="f">'+(isNew?"Mot de passe":"Nouveau mot de passe")+'<input type="password" id="u-p1" autocomplete="new-password">'+(isNew?"":'<small>Laisse vide pour le garder (obligatoire si tu changes l’identifiant).</small>')+passMeter("u-p1")+'</label>'+
    '<label class="f">Confirmation<input type="password" id="u-p2" autocomplete="new-password"></label>'+
    '<p class="err" id="u-e" hidden></p><button class="primary" id="u-save">'+(isNew?"Créer le compte":"Enregistrer")+'</button>'+
    (isNew?"":'<button class="btn ghost" id="u-del" style="color:var(--hot);border-color:var(--hot)">Supprimer ce compte</button>')+'<button class="btn ghost" data-close>Annuler</button>');
  bindMeter("u-p1");
  const err=m=>{ const e=$("u-e"); e.hidden=!m; e.textContent=m||""; };
  $("u-save").addEventListener("click",async()=>{
    const login=$("u-login").value.trim(), nom=$("u-nom").value.trim(), role=$("u-role").value, p1=$("u-p1").value, p2=$("u-p2").value;
    if(!login||/\s/.test(login)){ err("Identifiant obligatoire, sans espace."); return; }
    const loginChanged=!isNew && login.toLowerCase()!==a.login.toLowerCase();
    if(isNew||p1||loginChanged){ const e=C.checkPass(p1); if(e){ err(e); return; } if(p1!==p2){ err("Les deux mots de passe ne sont pas identiques."); return; } }
    if(!S.rawKey){ err("Clé de données verrouillée : rouvre cette fenêtre."); return; }
    const b=$("u-save"); b.disabled=true; b.innerHTML='<span class="spin"></span> Chiffrement…';
    try{
      const newId=await C.userId(login); const wrapped=(isNew||p1||loginChanged)?await C.wrap(login,p1,S.rawKey):null;
      await saveUsers(async(users,ann)=>{
        if(ann.some(x=>x.id===newId && (isNew||x.id!==a.id))) throw Object.assign(new Error("Cet identifiant existe déjà."),{user:true});
        if(!isNew && a.role==="admin" && role!=="admin" && ann.filter(x=>x.role==="admin").length<2) throw Object.assign(new Error("Il faut garder au moins un administrateur."),{user:true});
        const now=new Date().toISOString();
        if(!isNew){ users.comptes=users.comptes.filter(c=>c.id!==a.id||(!wrapped&&c.id===a.id)); ann=ann.filter(x=>x.id!==a.id); }
        if(wrapped){ users.comptes=users.comptes.filter(c=>c.id!==wrapped.id); users.comptes.push(wrapped); }
        ann.push({id:newId,login,nom:nom||login,role,cree:a?a.cree:now,maj:now});
        return ann;
      },(isNew?"Compte créé : ":"Compte modifié : ")+login);
      if(!isNew && a.id===S.me.id){ S.me.role=role; S.me.nom=nom||login; if(loginChanged){ S.me.login=login; S.me.id=newId; } }
      closeSheet(); toast(isNew?"Compte créé":"Compte modifié"); vAdmin();
    }catch(e){ b.disabled=false; b.textContent=isNew?"Créer le compte":"Enregistrer"; err(e.user?e.message:"Pas enregistré : "+(e.message||"erreur")); }
  });
  const del=$("u-del"); if(del) del.addEventListener("click",async()=>{
    if(a.id===S.me.id){ err("Tu ne peux pas supprimer ton propre compte."); return; }
    if(!confirm("Supprimer le compte « "+(a.nom||a.login)+" » ? La personne ne pourra plus se connecter.")) return;
    try{ await saveUsers(async(users,ann)=>{ users.comptes=users.comptes.filter(c=>c.id!==a.id); return ann.filter(x=>x.id!==a.id); },"Compte supprimé : "+a.login); closeSheet(); toast("Compte supprimé"); vAdmin(); }
    catch(e){ err(e.user?e.message:"Pas supprimé : "+(e.message||"erreur")); }
  });
}
/* Lit _site/users.json à jour, déchiffre l’annuaire, applique fn, rechiffre et réécrit. */
function saveUsers(fn,message){
  requireEdit();
  return enqueue(async()=>{
    for(let i=0;i<4;i++){
      const cur=await GH.get("_site/users.json"); if(!cur) throw new Error("_site/users.json introuvable dans le dépôt");
      const users=JSON.parse(cur.text); users.comptes=users.comptes||[];
      const ann=await readAnnuaire(users,S.key);
      const nann=await fn(users,ann);
      users.annuaire=await C.encJson(S.key,nann,C.AAD.annuaire);
      const out={v:1,kdf:"PBKDF2-SHA256",iter:C.ITER,comptes:users.comptes.map(c=>({id:c.id,sel:c.sel,iv:c.iv,cle:c.cle})),annuaire:users.annuaire};
      try{ await GH.put("_site/users.json",utf8b64(JSON.stringify(out,null,1)+"\n"),msg(message),cur.sha); return; }
      catch(e){ if((e.status===409||e.status===422)&&i<3){ await new Promise(r=>setTimeout(r,500)); continue; } throw e; }
    }
  });
}

/* ---------- vues, récents ---------- */
function bumpView(id){
  if(!S.me) return; const k="crm-vues-"+S.me.id, v=lsGet(k,{}); v[id]={n:((v[id]||{}).n||0)+1,t:new Date().toISOString()}; lsSet(k,v);
  S.recents=[id].concat(S.recents.filter(x=>x!==id)).slice(0,12);
  S.vus=Object.assign({},S.vus,{[id]:new Date().toISOString()});
  lsSet("crm-recents-"+S.me.id,S.recents); lsSet("crm-vus-"+S.me.id,S.vus);
}

/* ---------- menu compte ---------- */
$("acct").addEventListener("click",()=>{
  const sh=sheet('<h3>'+esc(S.me?(S.me.nom||S.me.login):"")+'</h3><p class="hint">'+esc(S.me?S.me.login+" · "+(ROLES[S.me.role]||""):"")+'</p><p class="hint">'+(S.genere?"Données publiées le "+esc(frStamp(S.genere))+".":"")+'</p>'+
    (S.me&&S.me.role==="admin"?'<button class="btn" id="m-admin">Administration des comptes</button>':"")+'<button class="btn ghost" id="m-reload">Recharger les données</button><button class="btn ghost" id="m-out">Se déconnecter</button><button class="btn ghost" data-close>Fermer</button>');
  const a=$("m-admin"); if(a) a.addEventListener("click",()=>{ closeSheet(); location.hash="#admin"; });
  $("m-reload").addEventListener("click",async()=>{ closeSheet(); toast("Rechargement…"); try{ await loadData(); rerender(); toast("Données à jour"); }catch(e){ toast("Rechargement impossible"); } });
  $("m-out").addEventListener("click",logout);
});

/* ---------- routeur ---------- */
let lastRoute="", pendingRerender=false;
function route(force){
  const h=(location.hash||"#clients").slice(1);
  if(!S.ready) return;
  if(!force && h===lastRoute) return; const changed=h!==lastRoute;
  if((h.startsWith("c-")||h.startsWith("p-")) && S.dtabFor!==h){ S.dtab="client"; S.dtabFor=h; }
  lastRoute=h; closeCtx(); S.pid=null; S.curP=null; delete document.documentElement.dataset.proj; { const tc=document.querySelector('meta[name="theme-color"]'); if(tc) tc.setAttribute("content","#16384d"); }
  if(h.startsWith("c-")) vDossier(decodeURIComponent(h.slice(2))); else if(h.startsWith("p-")){ const [i,pp]=h.slice(2).split("~"); vProjet(decodeURIComponent(i),pp); } else if(h==="accueil"||h==="planning") vPlan(); else if(h==="echeances") vEcheances(); else if(h==="ajouter") vAjouter(); else if(h==="envois") vEnvois(); else if(h==="admin") vAdmin(); else if(h==="installateurs"&&self.CRMI) self.CRMI.vue(view); else if(h==="terrain"&&self.CRMTER) self.CRMTER.vueTerrain(view); else if(h==="stock"&&self.CRMTER) self.CRMTER.vueStock(view); else if(h==="fournisseurs") vFournisseurs(); else if(h==="signe") vSigne(); else if(h==="agenda") vPlanning(); else vClients();
  if(changed) window.scrollTo(0,0);
}
let rr=0; function rerender(){ cancelAnimationFrame(rr); rr=requestAnimationFrame(()=>{ if(!S.ready) return; if(lastRoute==="ajouter"&&$("form")) return; if(lastRoute==="admin") return; if(lastRoute==="fournisseurs"&&document.activeElement&&document.activeElement.id==="fq") return; if($("sheetbg")){ pendingRerender=true; return; } const ae=document.activeElement; if(ae&&ae.id==="q") { drawGrid(); return; } if(ae&&ae.matches&&ae.matches("input[type=date]")) return; const y=window.scrollY; const keep=lastRoute; lastRoute=""; route(true); if(lastRoute===keep) window.scrollTo(0,y); }); }
window.addEventListener("hashchange",()=>{ closeSheet(); route(); });
$("back").addEventListener("click",()=>{ if(history.length>1) history.back(); else location.hash="#accueil"; });

/* ---------- interactions ---------- */
document.addEventListener("click",async e=>{
  const fv=e.target.closest("a[data-viewfile]"); if(fv){ e.preventDefault(); openFile(fv.dataset.viewfile); return; }
  const t=e.target.closest("button"); if(!t||t.closest(".tabs,.deskmenu")||!S.ready) return;
  if(t.dataset.mail){ openMail(t.dataset.mail); return; }
  if(t.dataset.hash){ closeSheet(); location.hash=t.dataset.hash; return; }
  if(t.dataset.goto){ location.hash="#"+t.dataset.goto; return; }
  if(t.dataset.ech!==undefined){ S.ech=t.dataset.ech; const y=window.scrollY; vEcheances(); window.scrollTo(0,y); return; }
  if(t.dataset.efilt){ S.efilt=t.dataset.efilt; document.querySelectorAll("[data-efilt]").forEach(b=>b.setAttribute("aria-pressed",b===t)); drawGrid(); return; }
  if(t.dataset.newproj){ openNewProj(t.dataset.newproj); return; }
  if(t.dataset.iw!=null){ S.iw=t.dataset.iw==="0"?monday():addDays(S.iw||monday(),Number(t.dataset.iw)); vPlan(); return; }
  if(t.dataset.ispan){ S.ispan=Number(t.dataset.ispan); vPlan(); return; }
  if(t.dataset.icell){ openAffecter(t.dataset.icell,t.dataset.day,t.dataset.half); return; }
  if(t.dataset.owners){ openOwners(t.dataset.owners); return; }
  if(t.dataset.inst&&S.curP){ const id=routeIds().id, cur=(S.curP.equipe||[]).map(x=>String(x).toUpperCase()), k=t.dataset.inst; const nv=cur.includes(k)?cur.filter(x=>x!==k):cur.concat([k]); t.setAttribute("aria-pressed",!cur.includes(k));
    try{ await setProjet(id,S.curP.id,{equipe:nv}); toast("Équipe de pose enregistrée"); rerender(); }catch(err){ failToast(err); rerender(); } return; }
  if(t.dataset.mes&&S.curP){ const id=routeIds().id, cur=(S.curP.mes||[]).map(x=>String(x).toUpperCase()), k=t.dataset.mes; const nv=cur.includes(k)?cur.filter(x=>x!==k):cur.concat([k]); t.setAttribute("aria-pressed",!cur.includes(k));
    try{ await setProjet(id,S.curP.id,{mes:nv}); toast("Mise en service enregistrée"); rerender(); }catch(err){ failToast(err); rerender(); } return; }
  if(t.dataset.newentretien){ openNewEntretien(t.dataset.newentretien); return; }
  if(t.dataset.open){ closeSheet(); location.hash="#c-"+t.dataset.open; return; }
  if(t.dataset.filt){ S.filt=t.dataset.filt; document.querySelectorAll("[data-filt]").forEach(b=>b.setAttribute("aria-pressed",b===t)); drawGrid(); return; }
  if(t.dataset.dtab){ S.dtab=t.dataset.dtab; document.querySelectorAll("[data-dtab]").forEach(b=>b.setAttribute("aria-selected",b===t)); const f=S.fiches.find(x=>x.id===routeIds().id); if(f) drawPane(f); return; }
  if(t.dataset.stage){ const id=routeIds().id, f=S.fiches.find(x=>x.id===id); const k=t.dataset.stage; const patch={etape:k}, cvv=curVals(id); if(k==="accepte"&&!cvv.date_signature) patch.date_signature=today();
    if(k==="termine"&&!cvv.chantier_fin) patch.chantier_fin=today(); if(k!=="termine"&&cvv.chantier_fin&&cvv.chantier_fin<today()) patch.chantier_fin="";
    document.querySelectorAll("[data-stage]").forEach(b=>b.setAttribute("aria-pressed",b===t));
    try{ await patchCur(id,patch); rerender(); toast(k==="termine"?"Chantier fini : matériel rangé dans le parc du client":"Étape : "+STAGE_L[k]); if(f) await envoyer({client:f.nom,fiche:f.chemin,type:"fiche",texte:(S.curP&&!S.curP.legacy?"["+ENERGIES[S.curP.energie]+"] ":"")+"Étape du dossier : "+STAGE_L[k]+(patch.date_signature?" (devis signé le "+patch.date_signature+")":"")}); }catch(err){ failToast(err); rerender(); } return; }
  if(t.dataset.agendaref){ actualiserAgenda(true); return; }
  if(t.dataset.pw!=null){ S.pw=t.dataset.pw==="0"?monday():addDays(S.pw||monday(),Number(t.dataset.pw)); vPlanning(); return; }
  if(t.dataset.pp){ S.pp=t.dataset.pp; vPlanning(); return; }
  if(t.dataset.pev!=null){ openPlanEvent(Number(t.dataset.pev)); return; }
  if(t.dataset.newfourn){ S.form={type:"fiche",kind:"fournisseur"}; lastRoute="ajouter"; location.hash="#ajouter"; vAjouter(); return; }
  if(t.dataset.new){ S.form={type:t.dataset.new,cli:t.dataset.for}; lastRoute="ajouter"; location.hash="#ajouter"; vAjouter(); return; }
  if(t.dataset.type){ readForm(); S.form.type=t.dataset.type; vAjouter(); return; }
  if(t.dataset.energie){ readForm(); S.form.energie=t.dataset.energie; vAjouter(); return; }
  if(t.dataset.kind){ readForm(); S.form.kind=t.dataset.kind; vAjouter(); return; }
  if(t.dataset.plus){ $("f-date").value=addDays(today(),Number(t.dataset.plus)); return; }
  if(t.dataset.devis){ openDevisSheet(t.dataset.devis); return; }
  if(t.dataset.editdevis){ openEditDevis(t.dataset.editdevis); return; }
  if(t.dataset.editdossier){ openEdit("dossier:"+t.dataset.editdossier,t); return; }
  if(t.dataset.editproj){ openEditProj(t.dataset.editproj); return; }
  if(t.dataset.setcover){ try{ await setDossier(t.dataset.for,{photo:t.dataset.setcover}); toast("Photo du dossier changée"); rerender(); }catch(err){ failToast(err); } return; }
  if(t.dataset.deldoc){ if(!confirm("Retirer ce fichier du dossier ?")) return; try{ await removeDoc(t.dataset.deldoc); toast("Fichier retiré"); rerender(); }catch(err){ failToast(err); } return; }
  if(t.dataset.signego){ const f=S.fiches.find(x=>x.id===S.signeId); S.dtab={devis:"devis",admin:"admin",client:"client"}[t.dataset.signego]||"client"; const ps=f?projetsOf(f):[]; const p=ps.find(x=>x.id===S.signePid)||ps[0]; S.dtabFor=null; location.hash="#p-"+encodeURIComponent(f.id)+"~"+p.id; S.dtab={devis:"devis",admin:"admin",client:"client"}[t.dataset.signego]; S.dtabFor="p-"+encodeURIComponent(f.id)+"~"+p.id; return; }
  if(t.dataset.signe!==undefined){ const f=S.fiches.find(x=>x.id===S.signeId); if(!f) return; const ps=projetsOf(f), p=ps.find(x=>x.id===S.signePid)||ps[0]; const forcer=t.dataset.signe==="0"; if(forcer&&!confirm("Des éléments manquent. Créer le dossier quand même ?")) return; t.disabled=true;
    try{ await demandeSigne(f,p,forcer,$("signefm")&&$("signefm").checked); toast("Demande envoyée, traitée à "+nextSync()); vSigne(); }catch(err){ t.disabled=false; failToast(err); } return; }
  if(t.dataset.ast){ const k=t.dataset.aide, p=S.curP; if(!p||!S.canEdit) return; const a=Object.assign({},p.aides||{}); a[k]=Object.assign({},a[k],{statut:t.dataset.ast,maj:new Date().toISOString()});
    try{ await setProjet(routeIds().id,p.id,{aides:a}); toast("Statut enregistré"); rerender(); }catch(err){ failToast(err); } return; }
  if(t.dataset.copyaide){ const f=S.fiches.find(x=>x.id===routeIds().id), p=S.curP, fm=coordOf(f); const txt=[["Client",f.nom],["Adresse",fm.adresse],["Téléphone",fm.telephone||fm.contact],["Email",fm.email],["Réf. PAC",p.legacy?projet(f).refs:p.ref_pac]].filter(r=>r[1]).map(r=>r[0]+" : "+r[1]).join("\n"); try{ await navigator.clipboard.writeText(txt); toast("Copié"); }catch(x){ toast("Copie impossible"); } return; }
  if(t.dataset.askmateriel){ const f=S.fiches.find(x=>x.id===t.dataset.askmateriel); t.disabled=true; try{ await envoyer({client:f.nom,fiche:f.chemin,type:"fiche-commande",projet:S.pid,texte:FM_TXT}); toast("Demande envoyée"); rerender(); }catch(err){ t.disabled=false; failToast(err); } return; }
  if(t.dataset.askchantier){ const f=S.fiches.find(x=>x.id===t.dataset.askchantier); const pj=projet(f), dv=docsOf(f.id,"devis")[0]; t.disabled=true;
    try{ await envoyer({client:f.nom,fiche:f.chemin,type:"dossier-chantier",texte:"Générer le dossier chantier (fiche de préparation, alimentations électriques, schéma de principe) pour : "+[pj.type,pj.intitule,pj.refs].filter(Boolean).join(" — ")+(dv?" — devis n°"+(dv.numero||"?")+" du "+frDate(dv.date)+" (PDF dans le site, document "+dv.id+", fichier _app/"+dv.fichier+")":"")}); toast("Demande envoyée"); rerender(); }catch(err){ t.disabled=false; failToast(err); } return; }
  if(t.dataset.tick){ const r=S.rappels.find(x=>x.id===t.dataset.tick); if(!r) return; t.disabled=true; t.setAttribute("aria-pressed","true"); t.innerHTML=ICON_OK;
    try{ await envoyer({client:r.client,fiche:r.fiche,type:"rappel",rappel:r.id,texte:"Marquer comme fait le "+today()+" : "+(r.date||r.date_texte||"(sans date)")+" — "+r.action}); toast("Noté comme fait"); }catch(err){ t.disabled=false; t.setAttribute("aria-pressed","false"); t.innerHTML=""; failToast(err); } return; }
  if(t.dataset.undo){ if(!confirm("Annuler cet envoi ?")) return; const ev=S.envois.find(x=>x._id===t.dataset.undo); if(!ev) return;
    try{ await enqueue(async()=>{ const cur=await GH.req("GET",GH.p(ev._fichier)+"?ref="+encodeURIComponent(S.cfg.branch)); await GH.del(ev._fichier,cur.sha,msg("Envoi annulé : "+ev._id)); });
      S.envois=S.envois.filter(x=>x!==ev); badge(); toast("Envoi annulé"); rerender(); }catch(err){ toast(err.status===404?"Il a déjà été rangé":"Impossible d’annuler pour le moment"); } return; }
});
document.addEventListener("change",async e=>{
  const el=e.target; if(!S.ready) return;
  if(el.dataset.date){ const id=routeIds().id, f=S.fiches.find(x=>x.id===id); const k=el.dataset.date, cv=curVals(id);
    if(k==="chantier_fin" && el.value && cv.chantier_debut && el.value<cv.chantier_debut){ toast("La fin est avant le début"); el.value=cv.chantier_fin||""; return; }
    try{ await patchCur(id,{[k]:el.value}); toast("Date enregistrée");
      if(f && el.value && /chantier/.test(k)) await envoyer({client:f.nom,fiche:f.chemin,type:"historique",texte:"- "+today()+" — "+(S.curP&&!S.curP.legacy?"["+ENERGIES[S.curP.energie]+"] ":"")+(k==="chantier_debut"?"Début de chantier prévu le ":"Fin de chantier prévue le ")+el.value});
      rerender(); }catch(err){ failToast(err); } return; }
  if(el.dataset.mesdate!==undefined&&S.curP){ const id=routeIds().id; try{ await setProjet(id,S.curP.id,{mes_date:el.value}); toast(el.value?"Date de mise en service enregistrée":"Date de mise en service retirée"); rerender(); }catch(err){ failToast(err); } return; }
  if(el.dataset.cmddate&&S.curP){ const id=routeIds().id, f=S.fiches.find(x=>x.id===id), v=el.value; try{ await setProjet(id,S.curP.id,{materiel_commande:!!v||!!S.curP.materiel_commande,materiel_commande_le:v}); toast(v?"Date de commande enregistrée":"Date retirée");
      if(v&&f) await envoyer({client:f.nom,fiche:f.chemin,type:"historique",texte:"- "+today()+" — "+(S.curP.legacy?"":"["+ENERGIES[S.curP.energie]+"] ")+"Matériel commandé le "+v}); rerender(); }catch(err){ failToast(err); } return; }
  if(el.dataset.cmd&&S.curP){ const id=routeIds().id, f=S.fiches.find(x=>x.id===id), on=el.checked; try{ await setProjet(id,S.curP.id,{materiel_commande:on,materiel_commande_le:on?today():""}); toast(on?"Matériel marqué commandé":"Matériel marqué non commandé");
      if(f) await envoyer({client:f.nom,fiche:f.chemin,type:"historique",texte:"- "+today()+" — "+(S.curP.legacy?"":"["+ENERGIES[S.curP.energie]+"] ")+(on?"Matériel commandé (case cochée dans le CRM)":"Case « matériel commandé » décochée dans le CRM")}); rerender(); }catch(err){ el.checked=!on; failToast(err); } return; }
  if(el.dataset.half&&S.curP){ try{ await setProjet(routeIds().id,S.curP.id,{[el.dataset.half]:el.value}); toast("Planning mis à jour"); rerender(); }catch(err){ failToast(err); } return; }
  if(el.dataset.cover && el.files[0]){ const id=el.dataset.cover; toast("Envoi de la photo…"); const out=await addDocs(id,"photo",[el.files[0]]); if(out[0]){ try{ await setDossier(id,{photo:out[0].fichier}); }catch(err){ failToast(err); } rerender(); } return; }
  if(el.dataset.up && el.files.length){ const files=[...el.files]; el.value=""; toast("Envoi de "+files.length+" fichier"+(files.length>1?"s":"")+"…"); await addDocs(el.dataset.for,el.dataset.up,files); return; }
});
["dragover","dragleave","drop"].forEach(ev=>document.addEventListener(ev,e=>{ const z=e.target.closest&&e.target.closest("[data-drop]"); if(!z) return; e.preventDefault();
  if(ev==="dragover") z.classList.add("over"); else z.classList.remove("over");
  if(ev==="drop" && e.dataTransfer.files.length) addDocs(z.dataset.for,z.dataset.drop,[...e.dataTransfer.files]); }));
view.addEventListener("submit",e=>{ e.preventDefault(); if(e.target.id==="form") submitForm(); });
document.querySelectorAll('[data-tab="ajouter"]').forEach(a=>a.addEventListener("click",ev=>{ S.form={type:S.form.type||"rappel"}; if(lastRoute==="ajouter"){ ev.preventDefault(); vAjouter(); } }));

/* ---------- session (clé non exportable gardée sur l’appareil si demandé) ---------- */
const IDB={ open(){ return new Promise((ok,ko)=>{ const r=indexedDB.open("crm-robine",1); r.onupgradeneeded=()=>r.result.createObjectStore("s"); r.onsuccess=()=>ok(r.result); r.onerror=()=>ko(r.error); }); },
  async get(k){ const db=await IDB.open(); return new Promise(ok=>{ const r=db.transaction("s").objectStore("s").get(k); r.onsuccess=()=>ok(r.result); r.onerror=()=>ok(null); }); },
  async set(k,v){ const db=await IDB.open(); return new Promise(ok=>{ const t=db.transaction("s","readwrite"); t.objectStore("s").put(v,k); t.oncomplete=()=>ok(); t.onerror=()=>ok(); }); },
  async del(k){ const db=await IDB.open(); return new Promise(ok=>{ const t=db.transaction("s","readwrite"); t.objectStore("s").delete(k); t.oncomplete=()=>ok(); t.onerror=()=>ok(); }); } };
const SESSION_DAYS=30;
async function logout(){ try{ await IDB.del("session"); }catch(e){} location.hash=""; location.reload(); }

async function loadData(){
  const r=await fetch("data/data.json?t="+Date.now(),{cache:"no-store"});
  if(!r.ok) throw new Error(r.status===404?"Les données ne sont pas encore publiées (l’Action GitHub n’a pas encore tourné).":"Données indisponibles ("+r.status+")");
  let data; try{ data=await C.decJson(S.key,await r.json(),C.AAD.data); }catch(e){ throw new Error("Impossible de déchiffrer les données : la clé ne correspond pas (DATA_KEY changée ?)."); }
  S.cfg=data.config||{}; S.genere=data.genere||"";
  S.fiches=(data.fiches||[]).map(f=>Object.assign(f,{nom:f.nom||f.id,contenu:f.contenu||""}));
  S.rappelsRaw=data.rappels||[]; S.over=data.surcharges||{}; applyOver();
  S.envois=(data.inbox||[]); S.dossiers=data.dossiers||{};
  S.docs=(data.documents||[]).map((d,i)=>Object.assign({},d,{id:d.id||("doc-"+slug(d.fichier||d.nom||String(i)))}));
  S.mailsDb=withIds(data.mails); S.agendaDb=withIds(data.agenda); mergeAgenda();
  S.blobs=data.blobs||{}; S.coffre=(data.coffre||[]);
  S.canEdit=!!(S.cfg.token && S.me && S.me.role!=="lecture");
  badge(); syncLabel();
  freshOverlay();
}
/* Lit directement dans le dépôt les fichiers que le site modifie (_app, _inbox), plus frais que data.json pendant la minute de publication. */
async function freshOverlay(){ try{ await overlay(); } finally { autoTermine(); } }
async function overlay(){
  if(!S.cfg||!S.cfg.token||!S.cfg.repo) return;
  const [owner,name]=S.cfg.repo.split("/"), br=S.cfg.branch||"main";
  const q='query($o:String!,$n:String!,$d:String!,$c:String!,$m:String!,$a:String!,$s:String!,$i:String!){repository(owner:$o,name:$n){d:object(expression:$d){...on Blob{text}} c:object(expression:$c){...on Blob{text}} m:object(expression:$m){...on Blob{text}} a:object(expression:$a){...on Blob{text}} s:object(expression:$s){...on Blob{text}} i:object(expression:$i){...on Tree{entries{name object{...on Blob{text}}}}}}}';
  const v={o:owner,n:name,d:br+":_app/dossiers.json",c:br+":_app/documents.json",m:br+":_app/mails.json",a:br+":_app/agenda.json",s:br+":_app/surcharges.json",i:br+":_inbox"};
  try{
    const r=await fetch("https://api.github.com/graphql",{method:"POST",cache:"no-store",headers:{Authorization:"Bearer "+S.cfg.token,"Content-Type":"application/json"},body:JSON.stringify({query:q,variables:v})});
    if(!r.ok) return; const j=await r.json(); const R=j&&j.data&&j.data.repository; if(!R) return;
    const P2=(o,def)=>{ try{ return o&&typeof o.text==="string"?JSON.parse(o.text):def; }catch(e){ return def; } };
    const dd=P2(R.d,null); if(dd) S.dossiers=dd;
    const dc=P2(R.c,null); if(Array.isArray(dc)) S.docs=dc.map((d,i)=>Object.assign({},d,{id:d.id||("doc-"+slug(d.fichier||d.nom||String(i)))}));
    const mm=P2(R.m,null); if(Array.isArray(mm)) S.mailsDb=withIds(mm);
    const aa=P2(R.a,null); if(Array.isArray(aa)){ S.agendaDb=withIds(aa); mergeAgenda(); }
    const ss=P2(R.s,null); if(ss){ S.over=ss; applyOver(); }
    if(R.i===null) S.envois=[];
    else if(R.i&&Array.isArray(R.i.entries)){ S.envois=R.i.entries.filter(e=>/\.json$/.test(e.name)).map(e=>{ const o=P2(e.object,null); return o?Object.assign({_id:e.name.replace(/\.json$/,""),_fichier:"_inbox/"+e.name},o):null; }).filter(Boolean).sort((a,b)=>String(b.cree||"").localeCompare(String(a.cree||""))); }
    badge(); rerender();
  }catch(e){}
}
/* Dossiers dont la fin de chantier est dépassée : étape « Terminé » enregistrée une fois. */
let autoDone=false;
async function autoTermine(){
  if(autoDone||!S.canEdit) return; autoDone=true;
  const list=clients().filter(f=>chantierFini(f) && D(f.id).etape!=="termine");
  if(!list.length) return;
  try{
    const now=new Date().toISOString();
    const nv=await updateJson("_app/dossiers.json",{},o=>{ let ch=false; list.forEach(f=>{ const d=o[f.id]||{}; if(d.chantier_fin && d.chantier_fin<today() && d.etape!=="termine"){ o[f.id]=Object.assign({},d,{etape:"termine",maj:now}); ch=true; } }); return ch?o:undefined; },"Dossiers passés en Terminé (fin de chantier dépassée) : "+list.map(f=>f.nom).join(", "));
    if(nv) S.dossiers=nv;
    for(const f of list){ if(pendingFor(f).some(e=>/termin/i.test(e.texte||""))) continue;
      await envoyer({client:f.nom,fiche:f.chemin,type:"fiche",texte:"Étape du dossier : Terminé (fin de chantier le "+D(f.id).chantier_fin+" dépassée) : passer le statut de la fiche à « terminé »."}); }
    rerender();
  }catch(e){}
}

async function afterLogin(){
  S.me.role="lecture";
  try{ const users=await fetchUsers(); const ann=await readAnnuaire(users,S.key); ann.forEach(a=>{ S.names[a.login]=a.nom||a.login; S.names[a.id]=a.nom||a.login; });
    const me=ann.find(a=>a.id===S.me.id); S.me.role=me?me.role:"lecture"; S.me.nom=me?(me.nom||me.login):S.me.login; if(me) S.me.login=me.login;
    if(!(users.comptes||[]).some(c=>c.id===S.me.id)){ await IDB.del("session"); throw new Error("Ce compte a été supprimé."); }
  }catch(e){ if(/supprimé/.test(e.message)) throw e; }
  view.innerHTML='<p class="status"><span class="spin"></span> Déchiffrement des données…</p>';
  await loadData(); await loadPlanning();
  S.recents=lsGet("crm-recents-"+S.me.id,[]); S.vus=lsGet("crm-vus-"+S.me.id,{});
  $("tabs").hidden=false; $("deskmenu").hidden=false; $("acct").hidden=false;
  S.ready=true; lastRoute=""; route(true);
  actualiserAgenda(false);
}
function vLogin(errMsg){
  setHead("CRM Robine"); $("tabs").hidden=true; $("deskmenu").hidden=true; $("acct").hidden=true;
  const last=lsGet("crm-dernier-login","");
  view.innerHTML='<form class="login" id="login" autocomplete="on"><div class="logo"><img src="icons/icon-192.png" alt=""><div><b>CRM Robine</b><span>Accès réservé à l’équipe</span></div></div>'+
    (errMsg?'<p class="err">'+esc(errMsg)+'</p>':"")+
    '<label class="f">Identifiant<input id="l-u" name="username" autocomplete="username" autocapitalize="none" spellcheck="false" required value="'+esc(last)+'"></label>'+
    '<label class="f">Mot de passe<input id="l-p" name="password" type="password" autocomplete="current-password" required></label>'+
    '<label class="chk"><input type="checkbox" id="l-r"> Rester connecté sur cet appareil ('+SESSION_DAYS+' jours)</label>'+
    '<button class="primary" id="l-go" type="submit">Se connecter</button><p class="hint">Les données sont chiffrées : rien n’est lisible sans ton mot de passe. Coche « rester connecté » uniquement sur ton propre téléphone ou PC.</p></form>';
  $(last?"l-p":"l-u").focus();
  $("login").addEventListener("submit",async e=>{
    e.preventDefault(); const b=$("l-go"); b.disabled=true; b.innerHTML='<span class="spin"></span> Vérification…';
    const login=$("l-u").value.trim(), pass=$("l-p").value, remember=$("l-r").checked;
    try{
      const users=await fetchUsers(); const r=await C.unwrap(users,login,pass);
      S.rawKey=r.raw; S.key=await C.importData(r.raw,false); S.me={id:r.id,login};
      lsSet("crm-dernier-login",login);
      if(remember) await IDB.set("session",{id:r.id,login,key:await C.importData(r.raw,false),exp:Date.now()+SESSION_DAYS*864e5}).catch(()=>{});
      else await IDB.del("session").catch(()=>{});
      await afterLogin();
    }catch(err){ S.key=null; S.rawKey=null; vLogin(err.message||"Connexion impossible"); }
  });
}
(async()=>{
  if(!window.crypto||!crypto.subtle){ view.innerHTML='<p class="err">Ce navigateur ne permet pas le chiffrement : ouvre le site en https dans un navigateur à jour.</p>'; return; }
  if("serviceWorker" in navigator){
    // nouvelle version du site installée : on recharge une fois pour l'utiliser tout de suite
    const avait=!!navigator.serviceWorker.controller; let fait=false;
    navigator.serviceWorker.addEventListener("controllerchange",()=>{ if(avait&&!fait){ fait=true; location.reload(); } });
    navigator.serviceWorker.register("sw.js",{updateViaCache:"none"}).then(r=>r.update()).catch(()=>{});
  }
  try{ const s=await IDB.get("session");
    if(s && s.key && s.exp>Date.now()){ S.key=s.key; S.me={id:s.id,login:s.login}; await afterLogin(); return; }
    if(s) await IDB.del("session");
  }catch(e){ S.key=null; S.me=null; return vLogin(e.message); }
  vLogin();
})();
/* Passerelle vers installateurs.js (espace installateurs Supabase) */
self.CRMX={S,$,view,GH,allDocs,getBlob,P,esc,toast,failToast,sheet,closeSheet,rerender,setProjet,coordOf,getP,pget,projetsOf,projet,projLabel,routeIds,today,frShort,frDate,clients,D,equipeBlock,ENERGIES,EQUIPE_PAC,EQUIPE_BOIS,EQUIPE_MES,updateJson,envoyer,addEntretien,parcItems,refsOfP,requireEdit,setHead,setTab,download};
})();

document.addEventListener("change",async e=>{ const c=e.target.closest&&e.target.closest("input[data-apiece]"); if(!c||!S.ready||!S.canEdit) return; const p=S.curP; if(!p) return; const k=c.dataset.apiece, a=Object.assign({},p.aides||{}); const cur=Object.assign({},a[k]); cur.pieces=Object.assign({},cur.pieces,{[c.dataset.pn]:c.checked}); a[k]=cur;
  try{ await setProjet(routeIds().id,p.id,{aides:a}); }catch(err){ c.checked=!c.checked; failToast(err); } });
