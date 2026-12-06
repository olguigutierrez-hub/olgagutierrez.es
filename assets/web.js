document.documentElement.classList.add("js");
// Menú móvil
document.addEventListener("DOMContentLoaded",()=>{
  // Aparición suave al hacer scroll
  const els=document.querySelectorAll(".section-head,.card,.case-d,.orgs,.timeline>li,.video");
  if("IntersectionObserver" in window){
    const io=new IntersectionObserver(es=>es.forEach(e=>{if(e.isIntersecting){e.target.classList.add("in");io.unobserve(e.target)}}),{threshold:.12});
    els.forEach(el=>{el.classList.add("reveal");io.observe(el)});
  }
  // Botón «Volver arriba»
  const sa=document.createElement("script");sa.src="/assets/arriba.js";document.body.appendChild(sa);

  // Barra fija «Escríbeme» en móvil (no en Contacto); aparece al pasar la portada
  if(!location.pathname.startsWith("/contacto")){
    const bar=document.createElement("a");
    bar.className="barra-cta";bar.href="/contacto/#dolor";
    bar.innerHTML='<span>¿Un dolor de cabeza digital?</span><b>Escríbeme</b>';
    document.body.appendChild(bar);document.body.classList.add("con-barra");
    const foot=document.querySelector(".site-foot");let pie=false;
    const upd=()=>bar.classList.toggle("ver",window.scrollY>window.innerHeight*0.6&&!pie);
    if(foot&&"IntersectionObserver" in window)new IntersectionObserver(es=>{pie=es[0].isIntersecting;upd()}).observe(foot);
    window.addEventListener("scroll",upd,{passive:true});upd();
  }

  const b=document.querySelector(".menu-btn"),n=document.getElementById("menu");
  if(b&&n)b.addEventListener("click",()=>{const o=n.classList.toggle("open");b.setAttribute("aria-expanded",o)});
  // Desplegables del menú: uno abierto a la vez; se cierran al pulsar fuera o con Escape
  const ds=[...document.querySelectorAll(".nav details")];
  ds.forEach(d=>d.addEventListener("toggle",()=>{if(d.open)ds.forEach(o=>{if(o!==d)o.open=false})}));
  document.addEventListener("click",e=>{if(!e.target.closest(".nav details"))ds.forEach(d=>d.open=false)});
  document.addEventListener("keydown",e=>{if(e.key==="Escape")ds.forEach(d=>d.open=false)});

  // Vídeos: se cargan desde youtube-nocookie solo al pulsar
  document.querySelectorAll(".video .frame[data-yt]").forEach(f=>{
    f.querySelector(".play").addEventListener("click",()=>{
      const i=document.createElement("iframe");
      i.src="https://www.youtube-nocookie.com/embed/"+f.dataset.yt+"?autoplay=1&rel=0";
      i.title=f.closest(".video").querySelector("h3").textContent;
      i.allow="autoplay; encrypted-media; picture-in-picture";i.allowFullscreen=true;
      f.innerHTML="";f.appendChild(i);
    });
  });

  // Formulario «dolor de cabeza»
  const form=document.getElementById("form-dolor");
  if(form)form.addEventListener("submit",async e=>{
    e.preventDefault();
    const d=new FormData(form),msg=document.getElementById("form-msg");
    if(form.dataset.mode==="mailto"){
      const body=`Nombre: ${d.get("nombre")}\nCorreo: ${d.get("correo")}\nSector: ${d.get("sector")||"-"}\nTamaño: ${d.get("tamano")||"-"}\n\n¿Qué tarea me come más tiempo?\n${d.get("tarea")}\n\n¿Cómo la hago ahora, paso a paso?\n${d.get("como")}\n\nHe leído y acepto la política de privacidad.`;
      location.href=form.getAttribute("action")+"?subject="+encodeURIComponent("Mi mayor dolor de cabeza · "+d.get("nombre"))+"&body="+encodeURIComponent(body);
      msg.textContent="Se ha abierto tu programa de correo con el mensaje preparado. Si no se abre, escribe a yo@olgagutierrez.es.";
      return;
    }
    msg.textContent="Enviando…";
    try{const r=await fetch(form.action,{method:"POST",body:d,headers:{Accept:"application/json"}});
      if(!r.ok)throw 0;form.reset();msg.textContent="Recibido. Te responderé personalmente por correo.";}
    catch(_){msg.textContent="No se ha podido enviar. Escríbeme a yo@olgagutierrez.es.";}
  });
});
