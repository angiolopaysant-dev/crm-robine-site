/* Session du CRM, lecture des dossiers et rangement des notes dans le dépôt privé (un seul enregistrement par sauvegarde). */
(function(g){
"use strict";
const C=g.CRMC, JOURS=30;
const slug=s=>String(s||"").normalize("NFD").replace(/[\u0300-\u036f]/g,"").toLowerCase().replace(/[^a-z0-9]+/g,"-").replace(/^-|-$/g,"");
const EQUIPE=["Angiolo Paysant","Jeremy Lecanu","Nicolas Douville","Florian Delasalle"], INIT={ND:"Nicolas Douville",JL:"Jeremy Lecanu",AP:"Angiolo Paysant",FD:"Florian Delasalle"};
const norm=n=>{ n=String(n||"").trim(); for(const [r,x] of [[/^florian/i,3],[/^angiolo/i,0],[/^nicolas/i,2],[/^j[eé]r[eé]my/i,1]]) if(r.test(n)) return EQUIPE[x]; return n; };
const initiales=n=>{ const e=Object.entries(INIT).find(x=>x[1]===norm(n)); return e?e[0]:String(n||"").split(/[\s-]+/).map(x=>x[0]||"").join("").toUpperCase(); };
const bdd=(nom,st)=>{ const ouvrir=()=>new Promise((ok,ko)=>{ const r=indexedDB.open(nom,1); r.onupgradeneeded=()=>r.result.createObjectStore(st); r.onsuccess=()=>ok(r.result); r.onerror=()=>ko(r.error); }); const op=async(m,f)=>{ const d=await ouvrir(); try{ return await new Promise((ok,ko)=>{ const t=d.transaction(st,m), q=f(t.objectStore(st)); t.oncomplete=()=>ok(q&&q.result); t.onerror=()=>ko(t.error); }); } finally{ d.close(); } };
  return {get:k=>op("readonly",s=>s.get(k)),set:(k,v)=>op("readwrite",s=>s.put(v,k)),del:k=>op("readwrite",s=>s.delete(k)),cles:()=>op("readonly",s=>s.getAllKeys())}; };
const SES=bdd("crm-robine","s"), LOC=bdd("robine-dimensionnement","d"); // la session est partagée avec le CRM
const S={key:null,me:null,cfg:{},fiches:[],dossiers:{},index:[],SES};

/* copie locale toujours chiffrée avec la clé du CRM */
const aad=C.te.encode("crm-robine:dimensionnement:v1");
const loc={ async get(k){ try{ const o=await LOC.get(k); return o?await C.decJson(S.key,o,aad):null; }catch(e){ return null; } }, async set(k,v){ try{ await LOC.set(k,await C.encJson(S.key,v,aad)); }catch(e){} }, del:k=>LOC.del(k).catch(()=>{}), cles:()=>LOC.cles().catch(()=>[]) };

async function comptes(){ const r=await fetch("../users.json?t="+Date.now(),{cache:"no-store"}); if(!r.ok) throw new Error("Comptes indisponibles ("+r.status+")."); return r.json(); }
async function connecter(login,pass,rester){ const r=await C.unwrap(await comptes(),login,pass); S.key=await C.importData(r.raw,false); S.me={id:r.id,login}; if(rester) await SES.set("session",{id:r.id,login,key:S.key,exp:Date.now()+JOURS*864e5}).catch(()=>{}); await entrer(); }
async function reprendre(){ let s=null; try{ s=await SES.get("session"); }catch(e){} if(!s||!s.key||!(s.exp>Date.now())) return false; S.key=s.key; S.me={id:s.id,login:s.login}; await entrer(); return true; }
async function quitter(){ await SES.del("session").catch(()=>{}); location.reload(); }
async function entrer(){
  const u=await comptes(); if(!(u.comptes||[]).some(c=>c.id===S.me.id)){ await SES.del("session").catch(()=>{}); throw new Error("Ce compte a été supprimé."); }
  let an=[]; try{ an=u.annuaire?await C.decJson(S.key,u.annuaire,C.AAD.annuaire):[]; }catch(e){} const m=an.find(a=>a.id===S.me.id); S.me.role=m?m.role:"lecture"; S.me.nom=m?(m.nom||m.login):S.me.login;
  await charger();
}
async function charger(){
  const r=await fetch("../data/data.json?t="+Date.now(),{cache:"no-store"}); if(!r.ok) throw new Error("Données du CRM indisponibles ("+r.status+").");
  let d; try{ d=await C.decJson(S.key,await r.json(),C.AAD.data); }catch(e){ throw new Error("Impossible de déchiffrer les données du CRM."); }
  S.cfg=d.config||{}; S.dossiers=d.dossiers||{}; S.docs=(d.documents||[]).filter(x=>x.cat==="devis");
  S.coffre=(d.coffre||[]).filter(x=>/\.xlsx$/i.test(x.nom)&&/dimensionnement/i.test(x.nom));
  S.fiches=(d.fiches||[]).filter(f=>f.type==="client"||/^client-/.test(f.id)).map(f=>({id:f.id,nom:f.nom||f.id,chemin:f.chemin,ville:f.ville||champ(f.contenu,"ville"),statut:f.statut||"",contenu:f.contenu||""}));
  S.edition=!!(S.cfg.token&&S.me.role!=="lecture");
  try{ const t=await lire(P.index); S.index=t?JSON.parse(t):[]; loc.set("index",S.index); const x=await lire("_app/dossiers.json"); if(x) S.dossiers=JSON.parse(x); S.enLigne=true; }catch(e){ S.enLigne=false; S.index=(await loc.get("index"))||[]; if(e.status===401||e.status===403) throw new Error("GitHub refuse l’accès au dépôt (jeton expiré ?)."); }
  for(const n of S.index) if(!S.fiches.some(f=>f.id===n.fiche)) S.fiches.push({id:n.fiche,nom:n.client,chemin:n.chemin||"Clients/"+n.client,ville:"",statut:"prospect",contenu:"",neuf:true});
}
function champ(t,k){ const m=new RegExp("^"+k+":[ \\t]*(.*)$","m").exec(String(t||"")); return m?m[1].trim().replace(/^["']|["']$/g,""):""; }
function chargeDe(f){
  const d=S.dossiers[f.id]||{}, c=d.charges||{}, ps=d.projets||[]; if(norm(c.pac)) return norm(c.pac); const p=ps.find(x=>x.energie!=="bois"&&norm(x.charge)); if(p) return norm(p.charge);
  const re=/\b(ND|JL|AP|FD)\b\s*(?:\/|-|–|—)/, src=[...S.docs.filter(x=>x.dossier===f.id).map(x=>[x.titre,x.intitule,x.nom].join(" ")),d.intitule||"",...f.contenu.split("\n").filter(l=>/devis/i.test(l))]; for(const t of src){ const m=re.exec(String(t)); if(m) return INIT[m[1]]; }
  const n=S.index.find(x=>x.fiche===f.id&&x.charge); if(n) return n.charge; if(norm(c.bois)) return norm(c.bois); return "";
}

/* ---------- GitHub ---------- */
const P={index:"_app/dimensionnement/index.json",note:id=>"_app/dimensionnement/notes/"+id+".json",classeur:"Notes de dimensionnement"};
async function api(m,u,b,brut){
  if(!S.cfg.token) throw Object.assign(new Error("Pas d’accès au dépôt."),{status:0});
  const r=await fetch("https://api.github.com/repos/"+S.cfg.repo+u,{method:m,cache:"no-store",headers:Object.assign({Authorization:"Bearer "+S.cfg.token,Accept:brut?"application/vnd.github.raw":"application/vnd.github+json","X-GitHub-Api-Version":"2022-11-28"},b?{"Content-Type":"application/json"}:{}),body:b?JSON.stringify(b):undefined});
  if(!r.ok) throw Object.assign(new Error("GitHub a répondu "+r.status+"."),{status:r.status}); return brut?new Uint8Array(await r.arrayBuffer()):r.json();
}
const url=(p,ref)=>"/contents/"+p.split("/").map(encodeURIComponent).join("/")+"?ref="+encodeURIComponent(ref||S.cfg.branch||"main");
async function octets(p,ref){ try{ return await api("GET",url(p,ref),null,true); }catch(e){ if(e.status===404) return null; throw e; } }
async function lire(p,ref){ const u=await octets(p,ref); return u?C.td.decode(u):null; }
async function liste(p,ref){ try{ const a=await api("GET",url(p,ref)); return Array.isArray(a)?a:[]; }catch(e){ if(e.status===404) return []; throw e; } }
/* Modèles Excel : lus dans le dépôt privé, gardés chiffrés sur l'appareil pour le hors-ligne. */
const M={};
async function modele(type){ if(M[type]) return M[type]; const ch=g.Notes.TYPES[type].modele; let u=null; try{ u=await octets(ch); if(!u) throw new Error("Le modèle Excel « "+ch.split("/").pop()+" » est absent du dépôt."); loc.set("modele-"+type,C.b64e(u)); }catch(e){ const b=await loc.get("modele-"+type); if(!b) throw e; u=C.b64d(b); } return M[type]=u; }

const jour=()=>{ const d=new Date(); return d.getFullYear()+"-"+String(d.getMonth()+1).padStart(2,"0")+"-"+String(d.getDate()).padStart(2,"0"); };
const nomFichier=s=>String(s||"").replace(/[\\/:*?"<>|#^\[\]]/g," ").replace(/\s+/g," ").trim().replace(/^\.+|\.+$/g,"");

/* ---------- fiche client ---------- */
function inserer(t,titre,ligne){ const L=t.split("\n"), i=L.findIndex(x=>x.trim()===titre); if(i<0) return t.replace(/\s*$/,"")+"\n\n"+titre+"\n"+ligne+"\n"; let j=i+1, fin=i; while(j<L.length&&!/^#{1,2} /.test(L[j])){ if(L[j].trim()) fin=j; j++; } L.splice(fin+1,0,ligne); return L.join("\n"); }
function majFiche(t,n,x){
  const lien="[["+x.xlsx+"|note de dimensionnement "+(n.type==="clim"?"clim":"PAC")+(x.suite||"")+"]]", dossier=x.xlsx.split("/").slice(0,-1).join("/");
  if(!t.includes("[["+x.xlsx)){ const re=/^(- Pièces au dossier[^\n]*)$/m; t=re.test(t)?t.replace(re,(m)=>m.replace(/\s*;?\s*$/,"")+(/\]\]\s*;?\s*$|\)\s*$/.test(m)?" ; ":" ")+lien):inserer(t,"## Coordonnées","- Pièces au dossier (dossier "+dossier+") : "+lien); }
  t=t.replace(/^- \[ \] 2\. Note de dimensionnement[^\n]*$/m,"- [x] 2. Note de dimensionnement ("+x.jour+") — "+lien);
  const quoi="note de dimensionnement "+(n.type==="clim"?"clim":"PAC")+(x.suite||""), res=n.type==="clim"?"puissance froid ":"déperditions majorées ", kw=(x.total/1000).toFixed(2).replace(".",",")+" kW", deb="- "+x.jour+" — "+quoi[0].toUpperCase()+quoi.slice(1), ligne=deb+" enregistrée depuis le site ("+(x.total>0?res+kw:"à compléter")+", par "+S.me.nom+")";
  const L=t.split("\n"), i=L.findIndex(l=>l.startsWith(deb+" enregistrée depuis le site")); if(i>=0){ L[i]=ligne; t=L.join("\n"); } else t=inserer(t,"## Historique",ligne);
  // adresse saisie dans la note : ne complète que ce qui est vide
  const f=n.fixe, ad=n.type==="clim"?[f["FICHE D'ACCUEIL!C9"],f["FICHE D'ACCUEIL!C10"]]:[f["PAGE DE GARDE!D45"],[f["PAGE DE GARDE!D47"],f["PAGE DE GARDE!D48"]].filter(Boolean).join(" ")], a=ad.filter(Boolean).join(", ");
  if(a&&ad[0]&&ad[1]&&/^adresse:[ \t]*$/m.test(t)){ t=t.replace(/^adresse:[ \t]*$/m,()=>"adresse: "+a).replace(/^- Adresse :[ \t]*$/m,()=>"- Adresse : "+a); const v=String(ad[1]).replace(/^\d{5}\s*/,""); if(v) t=t.replace(/^ville:[ \t]*$/m,()=>"ville: "+v); }
  return t;
}
function ficheNeuve(mod,nom){ return mod.replace(/^nom:[ \t]*$/m,()=>"nom: "+nom).replace("{{title}}",()=>nom); }
const PROJET={clim:"PAC air/air",pac:"PAC air/eau"};
function ouvrable(){ const d=new Date(); do d.setDate(d.getDate()+1); while(d.getDay()%6===0); return d.getFullYear()+"-"+String(d.getMonth()+1).padStart(2,"0")+"-"+String(d.getDate()).padStart(2,"0"); }
/* Fiche absente du CRM : modèle + ce que la note sait déjà du client + échéance pour le chargé d'affaires. */
function premiereFiche(mod,nom,n,charge){
  const F=n.fixe, v=k=>String(F[k]==null?"":F[k]).trim(), clim=n.type==="clim", ct=clim?v("FICHE D'ACCUEIL!C8"):[v("PAGE DE GARDE!D43"),v("PAGE DE GARDE!D42")].filter(Boolean).join(" "), vi=(clim?v("FICHE D'ACCUEIL!C10"):v("PAGE DE GARDE!D48")).replace(/^\d{5}\s*/,""), j=ouvrable();
  let t=ficheNeuve(mod,nom);
  if(ct&&slug(ct)!==slug(nom)) t=t.replace(/^contact:[ \t]*$/m,()=>"contact: "+ct).replace(/^- Contact :[ \t]*$/m,()=>"- Contact : "+ct);
  if(vi) t=t.replace(/^ville:[ \t]*$/m,()=>"ville: "+vi);
  t=t.replace(/^prochain_rappel:[ \t]*$/m,()=>"prochain_rappel: "+j);
  t=inserer(t,"## Coordonnées","- Projet : "+PROJET[n.type]); if(charge) t=inserer(t,"## Coordonnées","- Chargé d’affaires : "+charge);
  t=inserer(t,"## Rappels","- [ ] "+j+" — "+nom+" : ajouter les données du client en envoyant la prise de notes à Claude (fiche créée automatiquement avec la note de dimensionnement)");
  return inserer(t,"## Historique","- "+jour()+" — Fiche créée depuis le site de dimensionnement (par "+S.me.nom+")");
}

/* Range la note : JSON + index + Excel dans Clients/<nom>/ + copie dans le classeur + fiche. Rien n'est écrasé sans contrôle. */
class Conflit extends Error{ constructor(genre,info){ super(genre); this.genre=genre; this.info=info; } }
async function enregistrer(n,f,xlsx,tot,forcer){
  const br=S.cfg.branch||"main"; let blob=null;
  for(let essai=0;essai<5;essai++){
    const tete=(await api("GET","/git/ref/heads/"+encodeURIComponent(br))).object.sha, ecr=[];
    const autre=await lire(P.note(n.id),tete); let anc=null; if(autre){ anc=JSON.parse(autre); if((anc.rev||0)!==(n.rev||0)&&anc.jeton!==n.jeton) throw new Conflit("collegue",anc); }
    // fiche client
    let nomF=f.chemin.split("/").pop(), chF=f.chemin+".md", fiche=await lire(chF,tete); const cree=!fiche;
    if(cree){ const tous=await liste("Clients",tete), d=tous.find(x=>x.type==="file"&&slug(x.name.replace(/\.md$/i,""))===f.id.replace(/^client-/,"")&&/\.md$/i.test(x.name)); if(d){ chF=d.path; f.chemin=chF.replace(/\.md$/i,""); nomF=f.chemin.split("/").pop(); fiche=await lire(chF,tete); } }
    const neuve=!fiche; if(neuve){ const m=await lire("Modèles/Modèle client.md",tete); if(!m) throw new Error("Le modèle de fiche client est absent du dépôt."); fiche=premiereFiche(m,f.nom,n,norm(n.charge)||norm(S.me.nom)); }
    // dossier du client (même nom, quelle que soit la casse) et nom du classeur
    let rep=f.chemin; const ds=await liste("Clients",tete), dd=ds.find(x=>x.type==="dir"&&x.name.toLowerCase()===nomF.toLowerCase()); if(dd) rep=dd.path; const pres=dd?await liste(rep,tete):[];
    const ty=g.Notes.TYPES[n.type]; let ch=n.xlsx&&n.xlsx.startsWith(rep+"/")?n.xlsx:null, suite="";
    if(!ch){ for(let i=1;;i++){ const c=ty.fichier(nomFichier(nomF))+(i>1?" ("+i+")":"")+".xlsx"; if(!pres.some(x=>x.name.toLowerCase()===c.toLowerCase())){ ch=rep+"/"+c; break; } } }
    const mm=/ \((\d+)\)\.xlsx$/.exec(ch); if(mm) suite=" ("+mm[1]+")";
    const la=pres.find(x=>x.path===ch); if(la&&n.xlsx===ch&&n.xlsx_sha&&la.sha!==n.xlsx_sha&&!forcer) throw new Conflit("excel",{chemin:ch,sha:la.sha});
    const charge=norm(n.charge)||norm(S.me.nom), copie=P.classeur+"/"+(nomFichier(charge)||"Sans chargé d’affaires")+"/"+ch.split("/").pop();
    if(!blob) blob=(await api("POST","/git/blobs",{content:C.b64e(xlsx),encoding:"base64"})).sha;
    const maj=new Date().toISOString(), jeton=C.hex(C.rnd(8)), N=Object.assign({},n,{client:f.nom,fiche:f.id,charge,xlsx:ch,copie,xlsx_sha:blob,rev:(anc?anc.rev||0:0)+1,jeton,maj,auteur:S.me.nom,cree:n.cree||maj,cree_par:n.cree_par||S.me.nom,total:tot.w,m2:tot.m2});
    const mets=(p,t)=>ecr.push({path:p,mode:"100644",type:"blob",content:t}); mets(P.note(n.id),JSON.stringify(N,null,1)+"\n"); for(const p of [ch,copie]) ecr.push({path:p,mode:"100644",type:"blob",sha:blob});
    if(n.copie&&n.copie!==copie&&(await octets(n.copie,tete))) ecr.push({path:n.copie,mode:"100644",type:"blob",sha:null});
    const ti=await lire(P.index,tete), ix=(ti?JSON.parse(ti):[]).filter(x=>x.id!==n.id); ix.unshift({id:n.id,type:n.type,fiche:f.id,client:f.nom,chemin:f.chemin,charge,total:tot.w,m2:tot.m2,pieces:n.pieces.length,xlsx:ch,auteur:S.me.nom,cree:N.cree,maj}); mets(P.index,JSON.stringify(ix,null,1)+"\n");
    const nf=majFiche(fiche,n,{xlsx:ch,suite,jour:jour(),total:tot.w}); if(neuve||nf!==fiche) mets(chF,nf);
    let dos=null; if(neuve){ const td=await lire("_app/dossiers.json",tete); dos=td?JSON.parse(td):{}; const d0=dos[f.id]||{}; dos[f.id]=Object.assign({etape:"etude",date_creation:jour(),type_projet:PROJET[n.type]},d0,{charges:Object.assign({bois:""},d0.charges,{pac:(d0.charges||{}).pac||charge}),maj}); mets("_app/dossiers.json",JSON.stringify(dos,null,1)+"\n"); }
    const cm=await api("GET","/git/commits/"+tete), tr=await api("POST","/git/trees",{base_tree:cm.tree.sha,tree:ecr}), co=await api("POST","/git/commits",{message:f.nom+" : note de dimensionnement "+(n.type==="clim"?"clim":"PAC")+suite+" "+(anc?"modifiée":"créée")+" (par "+S.me.nom+")",tree:tr.sha,parents:[tete]});
    try{ await api("PATCH","/git/refs/heads/"+encodeURIComponent(br),{sha:co.sha,force:false}); }catch(e){ if(e.status===422||e.status===409){ await new Promise(r=>setTimeout(r,300*(essai+1))); continue; } throw e; }
    if(dos) S.dossiers=dos; S.index=ix; loc.set("index",ix); f.contenu=nf; f.neuf=false; f.creee=neuve; if(!S.fiches.includes(f)) S.fiches.push(f);
    return N;
  }
  throw new Error("Le dépôt change en ce moment : réessaie dans quelques secondes.");
}
async function ouvrirNote(id){ const t=await lire(P.note(id)); if(!t) throw new Error("Cette note n’est plus dans le dépôt."); return JSON.parse(t); }
/* Empreinte actuelle du classeur rangé, pour voir s'il a été modifié à la main dans Excel. */
async function shaClasseur(ch){ const a=await liste(ch.split("/").slice(0,-1).join("/")); const x=a.find(z=>z.path===ch); return x?x.sha:null; }
g.Depot={S,EQUIPE,slug,norm,initiales,loc,connecter,reprendre,quitter,charger,chargeDe,champ,octets,lire,liste,modele,jour,nomFichier,majFiche,ficheNeuve,enregistrer,ouvrirNote,shaClasseur,Conflit};
})(typeof self!=="undefined"?self:globalThis);
