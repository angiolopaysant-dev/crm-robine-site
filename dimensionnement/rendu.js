/* Dessine une feuille du classeur telle qu'Excel l'affiche (polices, fonds, bordures, fusions, largeurs, logo). */
(function(g){
"use strict";
const {Err,attrs,coord,colN,adr,deEsc,zipDonnees}=g.Moteur;
const esc=s=>String(s).replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/>/g,"&gt;").replace(/"/g,"&quot;");
const INDEXE=("000000 FFFFFF FF0000 00FF00 0000FF FFFF00 FF00FF 00FFFF 000000 FFFFFF FF0000 00FF00 0000FF FFFF00 FF00FF 00FFFF 800000 008000 000080 808000 800080 008080 C0C0C0 808080 9999FF 993366 FFFFCC CCFFFF 660066 FF8080 0066CC CCCCFF 000080 FF00FF FFFF00 00FFFF 800080 800000 008080 0000FF 00CCFF CCFFFF CCFFCC FFFF99 99CCFF FF99CC CC99FF FFCC99 3366FF 33CCCC 99CC00 FFCC00 FF9900 FF6600 666699 969696 003366 339966 003300 333300 993300 993366 333399 333333").split(" ");
const fils=(x,t)=>{ const o=[]; x.replace(new RegExp("<"+t+"\\b([^>]*?)(?:/>|>([\\s\\S]*?)</"+t+">)","g"),(m,a,b)=>{ o.push({a:attrs(a),b:b||"",x:m}); return ""; }); return o; };
const un=(x,t)=>fils(x,t)[0];
const bloc=(x,t)=>{ const m=new RegExp("<"+t+"\\b[^>]*>([\\s\\S]*?)</"+t+">").exec(x); return m?m[1]:""; };
async function styles(w){
  if(w._st) return w._st;
  const x=await w.lire("xl/styles.xml"), th=await w.lire("xl/theme/theme1.xml"), nm=["dk1","lt1","dk2","lt2","accent1","accent2","accent3","accent4","accent5","accent6","hlink","folHlink"];
  const T=nm.map(n=>{ const b=bloc(th,"a:"+n), m=/lastClr="(\w{6})"/.exec(b)||/val="(\w{6})"/.exec(b); return m?m[1]:"000000"; }); [T[0],T[1]]=[T[1],T[0]]; [T[2],T[3]]=[T[3],T[2]];
  const coul=a=>{ if(!a||a.auto) return null; let h=a.rgb?a.rgb.slice(-6):a.theme!=null?T[+a.theme]:a.indexed!=null?INDEXE[+a.indexed]:null; if(!h) return null; const t=+a.tint||0; if(t){ h=[0,2,4].map(i=>parseInt(h.substr(i,2),16)).map(v=>Math.round(t<0?v*(1+t):v+(255-v)*t).toString(16).padStart(2,"0")).join(""); } return "#"+h; };
  const F=fils(bloc(x,"fonts"),"font").map(f=>({b:/<b\s*\/>|<b val="(1|true)"/.test(f.b),i:/<i\s*\/>|<i val="(1|true)"/.test(f.b),u:/<u\s*\/>|<u val="(single|double)"/.test(f.b),sz:+((un(f.b,"sz")||{a:{}}).a.val||11),c:coul((un(f.b,"color")||{}).a),n:(un(f.b,"name")||{a:{}}).a.val}));
  const L=fils(bloc(x,"fills"),"fill").map(f=>{ const p=un(f.b,"patternFill"); return p&&p.a.patternType==="solid"?coul((un(p.b,"fgColor")||{}).a):null; });
  const ep={thin:"1px solid",hair:"1px dotted",dotted:"1px dotted",dashed:"1px dashed",dashDot:"1px dashed",dashDotDot:"1px dashed",medium:"2px solid",mediumDashed:"2px dashed",thick:"3px solid",double:"3px double"};
  const B=fils(bloc(x,"borders"),"border").map(f=>{ const o={}; for(const c of ["left","right","top","bottom"]){ const e=un(f.b,c); if(e&&ep[e.a.style]) o[c]=ep[e.a.style]+" "+(coul((un(e.b,"color")||{}).a)||"#000"); } return o; });
  const N={}; fils(bloc(x,"numFmts")||"","numFmt").forEach(n=>N[n.a.numFmtId]=n.a.formatCode); const base={0:"General",1:"0",2:"0.00",9:"0%",10:"0.00%",14:"dd/mm/yyyy"};
  const X=fils(bloc(x,"cellXfs"),"xf").map(f=>{ const al=(un(f.b,"alignment")||{a:{}}).a; return {f:F[+f.a.fontId]||F[0],l:L[+f.a.fillId],b:B[+f.a.borderId]||{},n:N[f.a.numFmtId]||base[f.a.numFmtId]||"General",h:al.horizontal,v:al.vertical,w:al.wrapText==="1"||al.wrapText==="true",ind:+al.indent||0}; });
  return w._st=X;
}
function format(v,code){
  if(v==null) return ""; if(v instanceof Err) return v.c; if(typeof v==="boolean") return v?"VRAI":"FAUX"; if(typeof v==="string") return v;
  if(/[dmy]{2}/i.test(code.replace(/"[^"]*"/g,""))){ const d=new Date((v-25569)*864e5), z=n=>String(n).padStart(2,"0"); return z(d.getUTCDate())+"/"+z(d.getUTCMonth()+1)+"/"+d.getUTCFullYear(); }
  if(code==="General"||code==="@"){ const s=String(+v.toPrecision(10)); return s.replace(".",","); }
  const c=code.split(";")[0]; let pre="",suf="",m=null, i=0, s=""; const lit=[]; // sépare les textes entre guillemets du masque
  while(i<c.length){ if(c[i]==='"'){ const j=c.indexOf('"',i+1); s+="\u0001"+lit.push(c.slice(i+1,j))+"\u0002"; i=j+1; } else if(c[i]==="\\"){ s+="\u0001"+lit.push(c[i+1])+"\u0002"; i+=2; } else if(c[i]==="_"){ i+=2; } else s+=c[i++]; }
  s=s.replace(/\[[^\]]*\]/g,""); const li=t=>t.replace(/\u0001(\d+)\u0002/g,(q,n)=>lit[n-1]); m=/[#0][#0, ]*(?:\.([0#]+))?/.exec(s.replace(/\u0001\d+\u0002/g,q=>"\u0003".repeat(q.length))); if(!m) return li(s);
  pre=li(s.slice(0,m.index)); suf=li(s.slice(m.index+m[0].length)); const pc=/%/.test(s.slice(m.index+m[0].length)), n=(m[1]||"").length, x=pc?v*100:v;
  const r=Math.abs(x), t=(Math.round(r*10**n*(1+1e-14))/10**n).toFixed(n).replace(".",","); return (x<0&&+t.replace(",",".")!==0?"-":"")+pre+t+suf;
}
/* zone "B1:I99" ; renvoie {html, l, h} en pixels à l'échelle 1 */
async function feuille(w,nom,zone,coupures){
  const X=await styles(w), F=w.F.get(nom), x=w.xml.get(nom), [a,b]=zone.split(":").map(coord);
  const L=[], H=[], sf=(un(x,"sheetFormatPr")||{a:{}}).a, dl=sf.defaultColWidth?+sf.defaultColWidth:11.42578125;
  for(let c=1;c<=b.c+1;c++) L[c]=Math.round(dl*7); fils(bloc(x,"cols"),"col").forEach(({a:o})=>{ for(let c=+o.min;c<=Math.min(+o.max,b.c+1);c++) L[c]=/^(1|true)$/.test(o.hidden||"")?0:Math.round(+(o.width||dl)*7); });
  const hd=(+sf.defaultRowHeight||15)*4/3; for(let r=1;r<=b.r+1;r++) H[r]=hd; x.replace(/<row\b([^>]*?)\/?>/g,(m,q)=>{ const o=attrs(q); if(+o.r<=b.r) H[+o.r]=/^(1|true)$/.test(o.hidden||"")?0:o.ht?+o.ht*4/3:hd; return ""; });
  const px=c=>{ let s=1; for(let i=a.c;i<c;i++) s+=L[i]; return s; }, py=r=>{ let s=1; for(let i=a.r;i<r;i++) s+=H[i]; return s; };
  const fus=new Map(), pris=new Set(), dans=new Map(); fils(bloc(x,"mergeCells"),"mergeCell").forEach(({a:o})=>{ const [p,q]=o.ref.split(":").map(coord); fus.set(adr(p.c,p.r),q); for(let r=p.r;r<=q.r;r++) for(let c=p.c;c<=q.c;c++) dans.set(adr(c,r),[p,q]); for(let r=p.r;r<=q.r;r++) for(let c=p.c;c<=q.c;c++) if(r!==p.r||c!==p.c) pris.add(adr(c,r)); });
  const plein=(c,r)=>{ const k=F.C.get(adr(c,r)); if(!k) return false; const v=w.val(nom,adr(c,r)); return v!=null&&v!==""; };
  let fonds="",traits="",textes=""; const st=(c,r)=>X[+((F.C.get(adr(c,r))||{}).s||0)]||X[0];
  for(let r=a.r;r<=b.r;r++){ if(!H[r]) continue; for(let c=a.c;c<=b.c;c++){ if(!L[c]) continue; const k=adr(c,r); if(!F.C.has(k)&&!fus.has(k)) continue; const s=st(c,r), l=px(c), t=py(r), cl="left:"+l+"px;top:"+t+"px;";
      if(s.l&&s.l.toUpperCase()!=="#FFFFFF") fonds+='<i style="'+cl+"width:"+L[c]+"px;height:"+H[r]+"px;background:"+s.l+'"></i>';
      const o=Object.assign({},s.b), z0=dans.get(k); if(z0){ if(c>z0[0].c) delete o.left; if(c<z0[1].c) delete o.right; if(r>z0[0].r) delete o.top; if(r<z0[1].r) delete o.bottom; } if(o.left||o.right||o.top||o.bottom){ traits+='<i style="left:'+(l-(o.left?1:0))+"px;top:"+(t-(o.top?1:0))+"px;width:"+(L[c]+(o.left?1:0)+.6)+"px;height:"+(H[r]+(o.top?1:0))+"px;"+["left","right","top","bottom"].filter(z=>o[z]).map(z=>"border-"+z+":"+o[z]).join(";")+'"></i>'; }
      if(pris.has(k)) continue; const v=w.val(nom,k), tx=format(v,s.n); if(tx==="") continue;
      const q=fus.get(k); let W=q?px(q.c+1)-l:L[c], G=q?py(q.r+1)-t:H[r], al=s.h&&s.h!=="general"?s.h:typeof v==="number"?"right":typeof v==="boolean"||v instanceof Err?"center":"left"; let x0=l;
      if(!q&&!s.w&&typeof v==="string"){ if(al==="left"||al==="center") for(let i=c+1;i<=b.c&&!plein(i,r)&&!pris.has(adr(i,r));i++) W+=L[i]; if(al==="center"){ W=L[c]; } if(al==="right") for(let i=c-1;i>=a.c&&!plein(i,r)&&!pris.has(adr(i,r));i--){ W+=L[i]; x0-=L[i]; } }
      const f=s.f; textes+='<b style="left:'+x0+"px;top:"+t+"px;width:"+W+"px;height:"+G+"px;justify-content:"+({left:"flex-start",right:"flex-end"}[al]||"center")+";text-align:"+(al==="right"?"right":al==="left"?"left":"center")+";align-items:"+({top:"flex-start",center:"center"}[s.v]||"flex-end")+";font:"+(f.i?"italic ":"")+(f.b?"700 ":"400 ")+(f.sz*4/3).toFixed(2)+"px "+(/arial/i.test(f.n||"")?"Arial,Helvetica,sans-serif":"Calibri,Carlito,Arial,sans-serif")+";color:"+(f.c||"#000")+(f.u?";text-decoration:underline":"")+(s.w?";white-space:pre-wrap":";white-space:pre")+'"><span>'+esc(tx)+"</span></b>";
  } }
  // logo et zones de texte
  let des=""; const dr=un(x,"drawing"); if(dr){ const base=F.chemin.replace("worksheets/","worksheets/_rels/")+".rels", R1=await w.lire(base), lien=(xml,id)=>{ const q=fils(xml,"Relationship").find(o=>o.a.Id===id); return q?q.a.Target.replace(/^\.\.\//,"xl/"):null; };
    const dch=lien(R1,dr.a["r:id"]); if(dch){ const d=await w.lire(dch), R2=await w.lire(dch.replace("drawings/","drawings/_rels/")+".rels"); const an=fils(d,"xdr:twoCellAnchor").reverse();
      for(const o of an){ const pt=t=>{ const z=bloc(o.b,t), n=k=>+bloc(z,"xdr:"+k); return {x:px(n("col")+1)+n("colOff")/9525,y:py(n("row")+1)+n("rowOff")/9525}; }, p=pt("xdr:from"), q=pt("xdr:to"); if(p.y>=py(b.r+1)) continue; const pos="left:"+p.x+"px;top:"+p.y+"px;width:"+(q.x-p.x)+"px;height:"+(q.y-p.y)+"px";
        const im=/r:embed="([^"]+)"/.exec(o.b); if(im){ const ch=lien(R2,im[1]); w._img=w._img||{}; if(!w._img[ch]) w._img[ch]=URL.createObjectURL(new Blob([await zipDonnees(w.zip.get(ch))],{type:/png$/i.test(ch)?"image/png":"image/jpeg"})); des+='<img alt="" src="'+w._img[ch]+'" style="'+pos+'">'; }
        else { const tx=fils(o.b,"a:t").map(z=>deEsc(z.b)).join(""), fd=/<a:solidFill><a:srgbClr val="(\w{6})"/.exec(bloc(o.b,"xdr:spPr")), ct=/<a:solidFill><a:srgbClr val="(\w{6})"/.exec(bloc(o.b,"xdr:txBody")), sz=/ sz="(\d+)" b="/.exec(o.b); if(tx) des+='<b style="'+pos+";z-index:4;justify-content:center;align-items:center;background:#"+(fd?fd[1]:"fff")+";color:#"+(ct?ct[1]:"000")+";font:700 "+((sz?+sz[1]:1000)/75).toFixed(1)+'px Arial,sans-serif"><span>'+esc(tx)+"</span></b>"; } } } }
  const l=px(b.c+1)+1, h=py(b.r+1)+1, tout=fonds+traits+textes+des, bornes=[0,...(coupures||[]).map(r=>py(r+1)),h];
  return {l,h,pages:bornes.slice(1).map((y,i)=>({y:bornes[i],h:y-bornes[i]})),html:tout};
}
/* Un texte à peine trop long est resserré plutôt que coupé. */
function ajuster(z){ z.querySelectorAll(".xl b").forEach(b=>{ const t=b.firstElementChild; if(!t||b.style.whiteSpace!=="pre") return; const d=b.clientWidth-4, l=t.scrollWidth; if(l>d&&d>40){ const k=Math.max(.8,d/l); if(d/l>=.8) b.style.fontSize=parseFloat(b.style.fontSize)*k+"px"; } }); }
g.Rendu={feuille,format,esc,ajuster};
})(typeof self!=="undefined"?self:globalThis);
