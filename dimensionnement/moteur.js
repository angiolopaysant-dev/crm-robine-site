/* Moteur de classeur : lit un .xlsx, exécute SES formules, modifie des cases et réécrit le .xlsx.
   Le site ne recopie aucune formule de calcul : les résultats viennent toujours du modèle Excel de l'équipe. */
(function(g){
"use strict";
const te=new TextEncoder(), td=new TextDecoder();

/* ---------- ZIP ---------- */
const CRC=(()=>{ const t=new Uint32Array(256); for(let n=0;n<256;n++){ let c=n; for(let k=0;k<8;k++) c=c&1?0xEDB88320^(c>>>1):c>>>1; t[n]=c>>>0; } return t; })();
function crc32(u){ let c=0xFFFFFFFF; for(let i=0;i<u.length;i++) c=CRC[(c^u[i])&255]^(c>>>8); return (c^0xFFFFFFFF)>>>0; }
async function flux(u,T,f){ return new Uint8Array(await new Response(new Blob([u]).stream().pipeThrough(new T(f))).arrayBuffer()); }
function zipLire(u){
  const v=new DataView(u.buffer,u.byteOffset,u.byteLength); let e=u.length-22;
  while(e>=0&&v.getUint32(e,true)!==0x06054b50) e--;
  if(e<0) throw new Error("Ce fichier n’est pas un classeur Excel (.xlsx).");
  const n=v.getUint16(e+10,true); let p=v.getUint32(e+16,true); const out=new Map();
  for(let i=0;i<n;i++){
    const meth=v.getUint16(p+10,true), crc=v.getUint32(p+16,true), cs=v.getUint32(p+20,true), us=v.getUint32(p+24,true), nl=v.getUint16(p+28,true), xl=v.getUint16(p+30,true), cl=v.getUint16(p+32,true), lo=v.getUint32(p+42,true);
    const nom=td.decode(u.subarray(p+46,p+46+nl)); const d=lo+30+v.getUint16(lo+26,true)+v.getUint16(lo+28,true);
    out.set(nom,{meth,crc,us,brut:u.subarray(d,d+cs)}); p+=46+nl+xl+cl;
  }
  return out;
}
const zipDonnees=async f=>f.meth===0?f.brut:flux(f.brut,DecompressionStream,"deflate-raw");
async function zipFichier(u){ return {meth:8,crc:crc32(u),us:u.length,brut:await flux(u,CompressionStream,"deflate-raw")}; }
function zipEcrire(m){
  const parts=[], cent=[]; let off=0;
  for(const [nom,f] of m){
    const n=te.encode(nom), h=new DataView(new ArrayBuffer(30));
    h.setUint32(0,0x04034b50,true); h.setUint16(4,20,true); h.setUint16(6,0x0800,true); h.setUint16(8,f.meth,true); h.setUint16(12,0x21,true); h.setUint32(14,f.crc,true); h.setUint32(18,f.brut.length,true); h.setUint32(22,f.us,true); h.setUint16(26,n.length,true);
    const c=new DataView(new ArrayBuffer(46));
    c.setUint32(0,0x02014b50,true); c.setUint16(4,20,true); c.setUint16(6,20,true); c.setUint16(8,0x0800,true); c.setUint16(10,f.meth,true); c.setUint16(14,0x21,true); c.setUint32(16,f.crc,true); c.setUint32(20,f.brut.length,true); c.setUint32(24,f.us,true); c.setUint16(28,n.length,true); c.setUint32(42,off,true);
    parts.push(new Uint8Array(h.buffer),n,f.brut); cent.push(new Uint8Array(c.buffer),n); off+=30+n.length+f.brut.length;
  }
  const cs=cent.reduce((a,x)=>a+x.length,0), e=new DataView(new ArrayBuffer(22));
  e.setUint32(0,0x06054b50,true); e.setUint16(8,m.size,true); e.setUint16(10,m.size,true); e.setUint32(12,cs,true); e.setUint32(16,off,true);
  const all=[...parts,...cent,new Uint8Array(e.buffer)], out=new Uint8Array(all.reduce((a,x)=>a+x.length,0)); let p=0; for(const x of all){ out.set(x,p); p+=x.length; } return out;
}

/* ---------- XML et adresses ---------- */
const deEsc=s=>String(s).replace(/&(#x[0-9a-f]+|#\d+|amp|lt|gt|quot|apos);/gi,(m,k)=>{ k=k.toLowerCase(); if(k[0]==="#") return String.fromCodePoint(k[1]==="x"?parseInt(k.slice(2),16):+k.slice(1)); return {amp:"&",lt:"<",gt:">",quot:'"',apos:"'"}[k]; });
const xEsc=s=>String(s).replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/g,"").replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/>/g,"&gt;").replace(/"/g,"&quot;");
const attrs=s=>{ const o={}; String(s||"").replace(/([\w:]+)="([^"]*)"/g,(m,k,v)=>{ o[k]=deEsc(v); return ""; }); return o; };
const colN=s=>{ let n=0; for(const c of s) n=n*26+c.charCodeAt(0)-64; return n; };
const colL=n=>{ let s=""; while(n>0){ const r=(n-1)%26; s=String.fromCharCode(65+r)+s; n=(n-1-r)/26; } return s; };
const adr=(c,r)=>colL(c)+r;
const coord=a=>{ const m=/^([A-Z]+)(\d+)$/.exec(a); return {c:colN(m[1]),r:+m[2]}; };
/* Décale les références relatives d'une formule (formules partagées d'Excel). */
function decaler(f,dc,dr){
  return f.split(/("(?:[^"]|"")*"|'(?:[^']|'')*'!)/).map((p,i)=>i%2?p:p.replace(/(\$?)\b([A-Z]{1,3})(\$?)(\d+)\b(?!\()/g,(m,a,c,b,r)=>a+(a?c:colL(colN(c)+dc))+b+(b?r:+r+dr))).join("");
}

/* ---------- formules ---------- */
class Err{ constructor(c){ this.c=c; } toString(){ return this.c; } }
const VAL=new Err("#VALUE!"), DIV=new Err("#DIV/0!"), NA=new Err("#N/A"), REF=new Err("#REF!"), NOM=new Err("#NAME?"), NUM=new Err("#NUM!");
const AST=new Map();
function analyser(src){
  if(AST.has(src)) return AST.get(src);
  const T=[]; const re=/\s+|("(?:[^"]|"")*")|((?:'(?:[^']|'')*'|[A-Za-z_À-ÿ][\wÀ-ÿ.]*)!)?(#REF!|\$?[A-Z]{1,3}\$?\d+(?![\w(]))|(\d+(?:\.\d+)?(?:[eE][+-]?\d+)?|\.\d+)|([A-Za-z_À-ÿ][\wÀ-ÿ.]*)|(<=|>=|<>|[-+*\/^&=<>(),:%;])/gy;
  let i=0; while(i<src.length){ re.lastIndex=i; const m=re.exec(src); if(!m) throw new Error("Formule illisible : "+src.slice(0,80)); i=re.lastIndex;
    if(m[1]!=null) T.push({k:"s",v:m[1].slice(1,-1).replace(/""/g,'"')});
    else if(m[3]!=null) T.push(m[3]==="#REF!"?{k:"e",v:REF}:{k:"r",f:m[2]?m[2].slice(0,-1).replace(/^'|'$/g,"").replace(/''/g,"'"):null,a:m[3].replace(/\$/g,"")});
    else if(m[4]!=null) T.push({k:"n",v:+m[4]}); else if(m[5]!=null) T.push({k:"i",v:m[5].toUpperCase()}); else if(m[6]!=null) T.push({k:"o",v:m[6]===";"?",":m[6]}); }
  let p=0; const op=v=>T[p]&&T[p].k==="o"&&T[p].v===v&&(p++,true);
  const bin=(sub,ops)=>()=>{ let a=sub(); for(;;){ const t=T[p]; if(t&&t.k==="o"&&ops.includes(t.v)){ p++; a={k:"b",o:t.v,a,b:sub()}; } else return a; } };
  const prim=()=>{ const t=T[p++]; if(!t) throw new Error("Formule incomplète : "+src.slice(0,80));
    if(t.k==="o"){ if(t.v==="("){ const e=expr(); if(!op(")")) throw new Error("Parenthèse manquante : "+src.slice(0,80)); return e; } if(t.v==="-") return {k:"u",a:un()}; if(t.v==="+") return un(); throw new Error("Formule illisible : "+src.slice(0,80)); }
    if(t.k==="r"){ if(T[p]&&T[p].k==="o"&&T[p].v===":"){ p++; const b=T[p++]; return {k:"g",f:t.f,a:t.a,b:b.a}; } return t; }
    if(t.k==="i"){ if(op("(")){ const A=[]; if(!op(")")){ do{ A.push(T[p]&&T[p].k==="o"&&(T[p].v===","||T[p].v===")")?{k:"v"}:expr()); }while(op(",")); if(!op(")")) throw new Error("Parenthèse manquante : "+src.slice(0,80)); } return {k:"f",n:t.v,A}; }
      if(t.v==="TRUE"||t.v==="FALSE") return {k:"n",v:t.v==="TRUE"}; return {k:"e",v:NOM}; }
    return t; };
  const un=()=>{ let a=prim(); while(op("%")) a={k:"b",o:"/",a,b:{k:"n",v:100}}; return a; };
  const expr=bin(bin(bin(bin(bin(un,["^"]),["*","/"]),["+","-"]),["&"]),["=","<>","<",">","<=",">="]);
  const r=expr(); if(p<T.length) throw new Error("Formule illisible : "+src.slice(0,80)); AST.set(src,r); return r;
}
const nombre=v=>{ if(v instanceof Err) return v; if(v==null) return 0; if(typeof v==="number") return v; if(typeof v==="boolean") return +v; const s=v.trim().replace(",","."); return s!==""&&isFinite(s)?+s:VAL; };
const vrai=v=>{ if(v instanceof Err) return v; if(v==null) return false; if(typeof v==="string"){ const s=v.toUpperCase(); return s==="TRUE"?true:s==="FALSE"?false:VAL; } return !!v; };
const texte=v=>v==null?"":typeof v==="boolean"?(v?"TRUE":"FALSE"):String(v);
function comparer(a,b){
  if(a==null) a=typeof b==="string"?"":typeof b==="boolean"?false:0; if(b==null) b=typeof a==="string"?"":typeof a==="boolean"?false:0;
  const rg=x=>typeof x==="number"?0:typeof x==="string"?1:2; if(rg(a)!==rg(b)) return rg(a)-rg(b);
  if(typeof a==="string"){ a=a.toLowerCase(); b=b.toLowerCase(); } if(typeof a==="number"&&Math.abs(a-b)<=1e-15*Math.max(Math.abs(a),Math.abs(b))) return 0; return a<b?-1:a>b?1:0;
}

class Classeur{
  static async ouvrir(u8,correctifs){
    const w=new Classeur(); w.zip=zipLire(u8 instanceof Uint8Array?u8:new Uint8Array(u8)); w.xml=new Map(); w.F=new Map(); w.memo=new Map();
    const lire=async n=>{ const f=w.zip.get(n); return f?td.decode(await zipDonnees(f)):""; }; w.lire=lire;
    const wb=await lire("xl/workbook.xml"), rels=await lire("xl/_rels/workbook.xml.rels"), R={};
    rels.replace(/<Relationship\b([^>]*)>/g,(m,a)=>{ const o=attrs(a); R[o.Id]=o.Target.replace(/^\/?(xl\/)?/,"xl/"); return ""; });
    const ss=[]; (await lire("xl/sharedStrings.xml")).replace(/<si>([\s\S]*?)<\/si>|<si\/>/g,(m,x)=>{ ss.push(lireTexte(x||"")); return ""; });
    const L=[]; wb.replace(/<sheet\b([^>]*)>/g,(m,a)=>{ const o=attrs(a); L.push([o.name,R[o["r:id"]],o.state]); return ""; });
    for(const [nom,ch,etat] of L){ const x=await lire(ch); w.xml.set(nom,x); const C=new Map(), P={};
      x.replace(/<c\b([^>]*?)(?:\/>|>([\s\S]*?)<\/c>)/g,(m,a,d)=>{ const o=attrs(a), c={s:o.s}; d=d||"";
        const f=/<f\b([^>]*?)(?:\/>|>([\s\S]*?)<\/f>)/.exec(d), v=/<v\b[^>]*>([\s\S]*?)<\/v>/.exec(d);
        if(f){ const fa=attrs(f[1]); c.f=deEsc(f[2]||""); if(fa.t==="shared"){ if(c.f) P[fa.si]={a:o.r,f:c.f}; else { const q=P[fa.si], A=coord(q.a), B=coord(o.r); c.f=decaler(q.f,B.c-A.c,B.r-A.r); } } }
        const t=o.t; if(t==="inlineStr") c.v=lireTexte(d); else if(v){ const z=deEsc(v[1]); c.v=t==="s"?ss[+z]:t==="str"?z:t==="b"?z==="1":t==="e"?new Err(z):z===""?null:+z; }
        if(c.v===undefined) c.v=null; C.set(o.r,c); return ""; });
      w.F.set(nom,{C,chemin:ch,etat:etat||"visible"}); }
    for(const k of correctifs||[]) k(w);
    return w;
  }
  c(f,a){ const F=this.F.get(f); return F?F.C.get(a):undefined; }
  formule(f,a){ const c=this.c(f,a); return c&&c.f; }
  /* null = vide ; nombre ; texte ; {f:"7.4*2.5"} = formule */
  ecrire(f,a,v){ const F=this.F.get(f); if(!F) throw new Error("Feuille absente du modèle : "+f); let c=F.C.get(a); if(!c){ c={nouv:true}; F.C.set(a,c); }
    if(!c.o) c.o={f:c.f,v:c.v}; if(v===undefined||v==="") v=null; c.mod=true; if(v&&typeof v==="object"&&v.f!=null){ c.f=v.f; c.v=null; } else { delete c.f; c.v=v; } this.memo.clear(); }
  /* Remet la case comme dans le fichier d'origine. */
  retablir(f,a){ const c=this.c(f,a); if(!c||!c.o) return; if(c.o.f!==undefined) c.f=c.o.f; else delete c.f; c.v=c.o.v; c.mod=false; delete c.o; this.memo.clear(); }
  val(f,a){
    const F=this.F.get(f); if(!F) return REF; const c=F.C.get(a); if(!c) return null; if(c.f===undefined) return c.v;
    const k=f+"!"+a; if(this.memo.has(k)) return this.memo.get(k); this.memo.set(k,REF); // coupe une éventuelle boucle
    let v=this.ev(analyser(c.f),f); if(v&&v.plage) v=VAL; if(v==null) v=0; if(typeof v==="number"&&!isFinite(v)) v=NUM; this.memo.set(k,v); return v;
  }
  vals(p){ const o=[]; for(let r=p.r1;r<=p.r2;r++) for(let c=p.c1;c<=p.c2;c++) o.push(this.val(p.f,adr(c,r))); return o; }
  ev(n,f){
    switch(n.k){
      case "n": case "s": return n.v; case "e": return n.v; case "v": return null;
      case "r": return this.val(n.f||f,n.a);
      case "g": { const A=coord(n.a),B=coord(n.b); return {plage:true,f:n.f||f,c1:Math.min(A.c,B.c),c2:Math.max(A.c,B.c),r1:Math.min(A.r,B.r),r2:Math.max(A.r,B.r)}; }
      case "u": { const x=nombre(this.ev(n.a,f)); return x instanceof Err?x:-x; }
      case "b": { const a=this.ev(n.a,f); if(a instanceof Err) return a; const b=this.ev(n.b,f); if(b instanceof Err) return b;
        if(n.o==="&") return texte(a)+texte(b);
        if("=<><=>=".includes(n.o)){ const d=comparer(a,b); return n.o==="="?d===0:n.o==="<>"?d!==0:n.o==="<"?d<0:n.o===">"?d>0:n.o==="<="?d<=0:d>=0; }
        const x=nombre(a), y=nombre(b); if(x instanceof Err) return x; if(y instanceof Err) return y;
        return n.o==="+"?x+y:n.o==="-"?x-y:n.o==="*"?x*y:n.o==="/"?(y===0?DIV:x/y):Math.pow(x,y); }
      case "f": return this.fn(n,f);
    }
  }
  fn(n,f){
    const A=n.A, e=i=>this.ev(A[i],f), num=i=>nombre(e(i));
    switch(n.n){
      case "IF": { const c=vrai(e(0)); if(c instanceof Err) return c; return c?(A.length>1?e(1):true):(A.length>2?e(2):false); }
      case "AND": case "OR": { let r=n.n==="AND"; for(let i=0;i<A.length;i++){ const x=e(i); for(const v of (x&&x.plage?this.vals(x).filter(y=>y!=null&&typeof y!=="string"):[x])){ const b=vrai(v); if(b instanceof Err) return b; r=n.n==="AND"?r&&b:r||b; } } return r; }
      case "SUM": { let s=0; for(let i=0;i<A.length;i++){ const x=e(i); if(x&&x.plage||A[i].k==="r"){ for(const v of (x&&x.plage?this.vals(x):[x])){ if(v instanceof Err) return v; if(typeof v==="number") s+=v; } } else { const v=nombre(x); if(v instanceof Err) return v; s+=v; } } return s; }
      case "MROUND": { const x=num(0), m=num(1); if(x instanceof Err) return x; if(m instanceof Err) return m; if(!m||!x) return 0; if(x*m<0) return NUM; const q=x/m; return Math.floor(q+0.5+1e-12*Math.abs(q))*m; }
      case "DATE": { const a=num(0),m=num(1),j=num(2); for(const x of [a,m,j]) if(x instanceof Err) return x; return Math.round(Date.UTC(a,m-1,j)/864e5)+25569; }
      case "INDEX": { const p=e(0); if(p instanceof Err) return p; if(!p||!p.plage) return VAL; let i=num(1), j=A.length>2?num(2):1; if(i instanceof Err) return i; if(j instanceof Err) return j; if(A.length<3&&p.r1===p.r2){ j=i; i=1; } i=Math.trunc(i); j=Math.trunc(j); if(i<1||j<1||p.r1+i-1>p.r2||p.c1+j-1>p.c2) return REF; return this.val(p.f,adr(p.c1+j-1,p.r1+i-1)); }
      case "MATCH": { const x=e(0), p=e(1), t=A.length>2?num(2):1; if(x instanceof Err) return x; if(!p||!p.plage||t!==0) return VAL; if(x==null) return NA; const i=this.vals(p).findIndex(v=>v!=null&&!(v instanceof Err)&&typeof v===typeof x&&comparer(v,x)===0); return i<0?NA:i+1; }
      case "SUMIF": { const p=e(0), k=e(1), q=A.length>2?e(2):p; if(k instanceof Err) return k; const a=this.vals(p), b=this.vals(q); let s=0; a.forEach((v,i)=>{ if(v!=null&&!(v instanceof Err)&&comparer(v,k)===0&&typeof b[i]==="number") s+=b[i]; }); return s; }
    }
    return NOM;
  }
  /* Classeur complet, valeurs calculées incluses ; Excel recalcule aussi tout à l'ouverture. */
  async exporter(){
    const z=new Map(this.zip);
    for(const [nom,F] of this.F){
      const cell=(a,c,o)=>{ const st=c.s!=null?' s="'+c.s+'"':""; const deb='<c r="'+a+'"'+st;
        if(c.f!==undefined){ const v=this.val(nom,a), f="<f>"+xEsc(c.f)+"</f>";
          if(v instanceof Err) return deb+' t="e">'+f+"<v>"+v.c+"</v></c>"; if(typeof v==="string") return deb+' t="str">'+f+"<v>"+xEsc(v)+"</v></c>"; if(typeof v==="boolean") return deb+' t="b">'+f+"<v>"+(+v)+"</v></c>"; return deb+">"+f+"<v>"+v+"</v></c>"; }
        if(!c.mod) return o; if(c.v==null) return deb+"/>"; if(typeof c.v==="number") return deb+"><v>"+c.v+"</v></c>"; return deb+' t="inlineStr"><is><t xml:space="preserve">'+xEsc(c.v)+"</t></is></c>"; };
      let x=this.xml.get(nom).replace(/<c\b([^>]*?)(?:\/>|>([\s\S]*?)<\/c>)/g,(m,a)=>{ const r=attrs(a).r; return cell(r,F.C.get(r),m); });
      for(const [a,c] of F.C) if(c.nouv&&(c.f!==undefined||c.v!=null)){ const {c:cc,r}=coord(a); let mis=false;
        x=x.replace(new RegExp('(<row\\b[^>]*\\br="'+r+'"[^>]*?)(/>|>([\\s\\S]*?)</row>)'),(m,h,q,d)=>{ mis=true; d=d||""; let pos=d.length; for(const k of d.matchAll(/<c\b[^>]*?\br="([A-Z]+)\d+"/g)) if(colN(k[1])>cc){ pos=k.index; break; } return h+">"+d.slice(0,pos)+cell(a,c)+d.slice(pos)+"</row>"; });
        if(!mis) throw new Error("Ligne absente du modèle : "+nom+"!"+a); }
      z.set(F.chemin,await zipFichier(te.encode(x)));
    }
    const maj=async(n,fn)=>{ if(z.has(n)) z.set(n,await zipFichier(te.encode(fn(await this.lire(n))))); };
    z.delete("xl/calcChain.xml");
    await maj("[Content_Types].xml",x=>x.replace(/<Override\b[^>]*calcChain[^>]*>/g,""));
    await maj("xl/_rels/workbook.xml.rels",x=>x.replace(/<Relationship\b[^>]*calcChain[^>]*>/g,""));
    await maj("xl/workbook.xml",x=>/<calcPr\b/.test(x)?x.replace(/<calcPr\b([^>]*?)(\/?)>/,(m,a,b)=>"<calcPr"+a.replace(/\s*fullCalcOnLoad="[^"]*"/,"")+' fullCalcOnLoad="1"'+b+">"):x);
    return zipEcrire(z);
  }
}
function lireTexte(x){ let s=""; x.replace(/<rPh\b[\s\S]*?<\/rPh>/g,"").replace(/<t\b[^>]*?(?:\/>|>([\s\S]*?)<\/t>)/g,(m,t)=>{ s+=deEsc(t||""); return ""; }); return s; }
g.Moteur={Classeur,Err,attrs,coord,colL,colN,adr,deEsc,zipLire,zipDonnees,analyser};
})(typeof self!=="undefined"?self:globalThis);
