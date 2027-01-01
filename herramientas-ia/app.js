const LIVE_CSV="https://docs.google.com/spreadsheets/d/e/2PACX-1vT1-lSTnvpNpLyoj30PmcuWpXmig83aDBzQFIZ8rlphnbCpflfxRFVWHJGo3p1mGl9yuxm303o6hHv3/pub?gid=1766649452&single=true&output=csv";
const SNAPSHOT_DATE="18/12/2026";
function parseCSV(t){const rows=[];let row=[],f="",q=false;for(let i=0;i<t.length;i++){const c=t[i];if(q){if(c=='"'){if(t[i+1]=='"'){f+='"';i++}else q=false}else f+=c}else if(c=='"')q=true;else if(c==','){row.push(f);f=""}else if(c=='\n'||c=='\r'){if(c=='\r'&&t[i+1]=='\n')i++;row.push(f);rows.push(row);row=[];f=""}else f+=c}if(f!==""||row.length){row.push(f);rows.push(row)}return rows}
function col(h,start){const i=h.findIndex(x=>x.trim().toLowerCase().startsWith(start.toLowerCase()));return i}
const ORDER={"alta":1,"media":2,"baja":3,"no recomendable":4,"no aplica":5};
let DATA=[];
function build(rows,origin){
  const h=rows[0];const C={rel:col(h,"Relevancia"),name:col(h,"Herramienta"),cat:col(h,"Categoría"),desc:col(h,"Tipo"),lvl:col(h,"Nivel necesario"),cost:col(h,"Coste"),func:col(h,"Funcionalidad"),rgpd:col(h,"Cumple RGPD"),sens:(col(h,"¿Puedo usar datos")>=0?col(h,"¿Puedo usar datos"):col(h,"¿Vale para datos")),sens2:col(h,"¿Datos sensibles"),url:col(h,"URL oficial"),notes:col(h,"Notas"),rev:col(h,"Última revisión"),vtxt:col(h,"Vídeo explicativo"),vurl:col(h,"URL del vídeo"),blo:col(h,"Bloque"),use:col(h,"¿En qué ayuda"),mod:col(h,"Modalidad de pago"),desde:col(h,"Desde"),purl:col(h,"Página de precios"),nov:col(h,"Novedades")};
  const g=(r,k)=>C[k]>=0?(r[C[k]]||"").trim():"";
  DATA=rows.slice(1).filter(r=>g(r,"name")).map(r=>({rel:g(r,"rel"),name:g(r,"name"),cat:g(r,"cat"),desc:g(r,"desc"),lvl:g(r,"lvl"),cost:g(r,"cost"),func:g(r,"func"),rgpd:g(r,"rgpd"),sens:g(r,"sens"),sens2:g(r,"sens2"),url:g(r,"url"),notes:g(r,"notes"),rev:g(r,"rev"),vtxt:g(r,"vtxt"),vurl:g(r,"vurl"),blo:g(r,"blo"),use:g(r,"use"),mod:g(r,"mod"),desde:g(r,"desde"),purl:g(r,"purl"),nov:g(r,"nov")}));
  DATA.sort((a,b)=>(ORDER[a.rel.toLowerCase()]||9)-(ORDER[b.rel.toLowerCase()]||9)||a.cat.localeCompare(b.cat,"es")||a.name.localeCompare(b.name,"es"));
  const fill=(id,key)=>{const s=document.getElementById(id);[...new Set(DATA.map(d=>d[key]).filter(Boolean))].sort((a,b)=>key=="rel"?(ORDER[a.toLowerCase()]||9)-(ORDER[b.toLowerCase()]||9):a.localeCompare(b,"es")).forEach(v=>{const o=document.createElement("option");o.value=o.textContent=v;s.appendChild(o)})};
  fill("fRel","rel");fill("fCat","cat");
  const revs=DATA.map(d=>d.rev).filter(x=>/^\d\d\/\d\d\/\d{4}$/.test(x)).map(x=>x.split("/").reverse().join("-")).sort();
  const last=revs.length?revs[revs.length-1].split("-").reverse().join("/"):SNAPSHOT_DATE;
  document.getElementById("rev").textContent="Revisión: "+last;
  document.getElementById("cite").innerHTML="Gutiérrez González, O. ("+last.slice(-4)+"). <em>Herramientas de IA y RGPD para pymes</em> (rev. "+last+"). https://olgagutierrez.es/herramientas-ia/";
  document.getElementById("status").dataset.origin=origin;render();
}
function esc(s){return s.replace(/[&<>"]/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]))}
function cls(rel){rel=rel.toLowerCase();return rel=="alta"?"alta":rel=="media"?"media":rel=="no recomendable"?"norec":""}
function sem(t){const x=t.replace(/^[^\p{L}]+/u,"").toLowerCase();if(/^sí, pero/.test(x)||/^🟡/u.test(t))return"anon";if(/^sí/.test(x))return"ok";if(/^no(?! aplica)/.test(x))return"no";return""}
function semTxt(t){return t.replace(/^[^\p{L}]+/u,"")}
function coste(d){if(!d.mod)return esc(d.cost||"—");let t=`<strong>${esc(d.mod)}</strong>`;if(d.desde&&d.desde.toLowerCase()!=d.mod.toLowerCase())t+=` · ${/^[≈\d]/.test(d.desde)?"desde ":""}${esc(d.desde)}`;if(/^https:\/\//.test(d.purl))t+=` · <a href="${esc(d.purl)}" target="_blank" rel="noopener">Ver precios</a>`;return t}
function novedad(n){if(!n)return"";const m=n.match(/^(\d\d\/\d\d\/\d{4}):\s*(.*)$/s);const f=m?m[1]:"",t=m?m[2]:n;return `<p class="nov"><strong>Novedad${f?" ("+esc(f)+")":""}:</strong> ${esc(t.charAt(0).toUpperCase()+t.slice(1))}</p>`}
function render(){
  const q=document.getElementById("q").value.toLowerCase(),fr=fRel.value,fc=fCat.value,fd=fDat.checked,fv=fVid.checked,fn=fNov.checked;
  const nn=DATA.filter(d=>d.nov).length;const out=DATA.filter(d=>(!fr||d.rel==fr)&&(!fc||d.cat==fc)&&(!fd||["ok","anon"].includes(sem(d.sens)))&&(!fv||/·\s*ES\s*·/.test(d.vtxt))&&(!fn||d.nov)&&(!q||(d.name+" "+d.use+" "+d.cat+" "+d.desc+" "+d.func+" "+d.nov).toLowerCase().includes(q)));
  const st=document.getElementById("status");
  st.textContent=out.length+" de "+DATA.length+" herramientas"+(nn?" · "+nn+" con novedades":"")+(st.dataset.origin=="live"?" · datos en directo desde la hoja de la autora":" · copia guardada del "+SNAPSHOT_DATE);
  document.getElementById("list").innerHTML=out.map(d=>{const c=cls(d.rel);const v=/^https:\/\//.test(d.vurl||"")?`<a href="${esc(d.vurl)}" target="_blank" rel="noopener">${esc(d.vtxt.split(" — ")[0]||"Ver vídeo")}</a> <span style="color:var(--muted)">${esc(d.vtxt.split(" — ").slice(1).join(" — "))}</span>`:esc(d.vtxt||"—");
  return `<article class="card ${c}"><div class="top"><h3>${esc(d.name)}</h3><span class="badge ${c}">Relevancia: ${esc(d.rel||"—")}</span></div>
  <div class="tags">${esc(d.cat)}${d.lvl?" · Nivel "+esc(d.lvl.toLowerCase()):""}</div>
  ${novedad(d.nov)}
  ${d.use?`<p class="use"><strong>En qué ayuda a la pyme:</strong> ${esc(d.use)}</p>`:""}
  <dl><dt>Coste</dt><dd>${coste(d)}</dd><dt>Cumple RGPD</dt><dd>${esc(d.rgpd||"—")}</dd><dt>Datos personales</dt><dd>${d.sens?(sem(d.sens)?`<span class="sem ${sem(d.sens)}">${esc(semTxt(d.sens))}</span>`:esc(d.sens)):"—"}${sem(d.sens)=="anon"?`<br><a class="prep" href="/anonimizar/">Prepara tu archivo →</a>`:""}</dd><dt>Datos sensibles</dt><dd>${esc(d.sens2||"—")}</dd><dt>Vídeo</dt><dd>${v}</dd><dt>Web oficial</dt><dd>${/^https:\/\//.test(d.url||"")?`<a href="${esc(d.url)}" target="_blank" rel="noopener">${esc(d.url.replace(/^https?:\/\//,""))}</a>`:"—"}</dd></dl>
  <details><summary>Más detalles</summary><p>${esc(d.desc)}</p><p>${esc(d.func)}</p>${d.notes?`<p><strong>Notas:</strong> ${esc(d.notes)}</p>`:""}<p style="color:var(--muted)">Última revisión: ${esc(d.rev||"—")}</p></details></article>`}).join("");
}
{const q0=new URLSearchParams(location.search).get("q");if(q0)document.getElementById("q").value=q0}
["q","fRel","fCat","fDat","fVid","fNov"].forEach(id=>document.getElementById(id).addEventListener("input",render));
const snap=()=>build(parseCSV(document.getElementById("snapshot").textContent.trim()),"snapshot");
if(LIVE_CSV){const ctl=new AbortController();setTimeout(()=>ctl.abort(),8000);
fetch(LIVE_CSV,{signal:ctl.signal}).then(r=>{if(!r.ok)throw 0;return r.text()}).then(t=>{const rows=parseCSV(t);if(rows.length<2||col(rows[0],"Herramienta")<0)throw 0;build(rows,"live")}).catch(snap)}else snap();
