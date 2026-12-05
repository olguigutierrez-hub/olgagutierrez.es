// Menú móvil
document.addEventListener("DOMContentLoaded",()=>{
  const b=document.querySelector(".menu-btn"),n=document.getElementById("menu");
  if(b&&n)b.addEventListener("click",()=>{const o=n.classList.toggle("open");b.setAttribute("aria-expanded",o)});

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
