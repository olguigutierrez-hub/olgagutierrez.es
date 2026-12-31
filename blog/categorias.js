// Filtros por categoría de /blog/. El mapa lo genera categorias.py: un post nuevo es una línea más.
// MAPA
const CATEGORIAS={
 "usar-ia": "Elegir y usar la IA",
 "proteger-datos": "Proteger datos y accesos",
 "ordenar-procesos": "Ordenar procesos y proyectos",
 "datos-fiables": "Tener datos fiables"
};
const POSTS={"herramientas-ia-rgpd-pymes": ["usar-ia", 1],
 "elegir-modelo-ia-google-gasto-api": ["usar-ia", 1],
 "ideas-hardware-software-conexion-ia": ["usar-ia", 0],
 "barra-libre-inteligencia-artificial": ["usar-ia", 0],
 "arbol-ia-pyme": ["usar-ia", 0],
 "claude-sin-misterio": ["usar-ia", 0],
 "seudonimizar-archivo-antes-de-usar-ia": ["proteger-datos", 1],
 "agentes-ia-permisos-ordenador": ["proteger-datos", 0],
 "pavimentar-la-hierba-shadow-ai": ["proteger-datos", 0],
 "de-pmo-a-bpm": ["ordenar-procesos", 0],
 "espejismo-instrucciones-factor-autobus": ["ordenar-procesos", 0],
 "escalando-negocio-o-caos": ["ordenar-procesos", 0],
 "miopia-del-presentismo": ["ordenar-procesos", 0],
 "kilometro-cero-dato": ["datos-fiables", 0],
 "dato-no-miente-gobernanza-ciencia-datos": ["datos-fiables", 0],
 "talento-invisible-sesgo-datos": ["datos-fiables", 0],
 "lecturas-para-mentores": [null, 0]};
// FIN MAPA
(()=>{
  const lista=document.querySelector(".post-list");
  if(!lista)return;
  const TODOS="todos",UTIL="con-herramienta";
  const items=[...lista.children].map(li=>{
    const slug=li.querySelector("h2 a").getAttribute("href").split("/")[2];
    const [cat,util]=POSTS[slug]||[null,0];
    const p=document.createElement("p");p.className="cat-tags";
    if(cat)p.append(chip(CATEGORIAS[cat],cat));
    if(util)p.append(chip("Con herramienta",UTIL));
    if(p.children.length)li.querySelector("time").before(p);
    return {li,cat,util};
  });
  function chip(texto,id){
    const a=document.createElement("a");
    a.className="cat-tag c-"+id;a.href="#"+id;a.textContent=texto;
    return a;
  }
  const encaja=(it,id)=>id===TODOS||(id===UTIL?!!it.util:it.cat===id);
  const barra=document.createElement("nav");
  barra.className="cat-filtros";barra.setAttribute("aria-label","Filtrar posts por categoría");
  const opciones=[[TODOS,"Todos"],...Object.entries(CATEGORIAS),[UTIL,"Con herramienta"]]
    .map(([id,texto])=>[id,texto,items.filter(it=>encaja(it,id)).length]).filter(o=>o[2]);
  for(const [id,texto,n] of opciones){
    const a=document.createElement("a");
    a.href="#"+id;a.dataset.cat=id;a.className="c-"+id;
    a.append(texto+" ");
    const s=document.createElement("span");s.textContent=n;a.append(s);
    barra.append(a);
  }
  const aviso=document.createElement("p");
  aviso.className="cat-aviso";aviso.setAttribute("role","status");
  lista.before(barra,aviso);
  function filtra(mover){
    const pedido=decodeURIComponent(location.hash.slice(1));
    const id=opciones.some(o=>o[0]===pedido)?pedido:TODOS;
    items.forEach(it=>{it.li.hidden=!encaja(it,id)});
    barra.querySelectorAll("a").forEach(a=>{
      if(a.dataset.cat===id)a.setAttribute("aria-current","true");else a.removeAttribute("aria-current");
    });
    const [,texto,n]=opciones.find(o=>o[0]===id);
    aviso.textContent=id===TODOS?"":`${texto}: ${n} ${n===1?"post":"posts"}.`;
    if(mover&&pedido===id)barra.scrollIntoView({block:"start"});
  }
  addEventListener("hashchange",()=>filtra(true));
  filtra(true);
})();
