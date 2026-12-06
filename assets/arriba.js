// Botón «Volver arriba»: aparece al bajar en páginas largas. Autónomo (trae su estilo).
(function(){
  if(document.querySelector(".arriba"))return;
  var css=".arriba{position:fixed;right:18px;bottom:18px;z-index:40;width:48px;height:48px;border-radius:50%;border:0;cursor:pointer;"+
    "background:#d35f00;color:#fff;display:grid;place-items:center;box-shadow:0 10px 24px -8px rgba(0,0,0,.35);"+
    "opacity:0;transform:translateY(12px);pointer-events:none;transition:opacity .25s ease,transform .25s ease}"+
    ".arriba.ver{opacity:1;transform:none;pointer-events:auto}.arriba:hover{background:#a94c00}"+
    ".arriba:focus-visible{outline:3px solid #0f4c5c;outline-offset:3px}"+
    "@media (max-width:700px){body.con-barra .arriba{bottom:84px}}"+
    "@media (prefers-reduced-motion:reduce){.arriba{transition:none}}@media print{.arriba{display:none}}";
  var s=document.createElement("style");s.textContent=css;document.head.appendChild(s);
  var b=document.createElement("button");
  b.className="arriba";b.type="button";b.setAttribute("aria-label","Volver arriba");b.title="Volver arriba";
  b.innerHTML='<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 19V5M5 12l7-7 7 7"/></svg>';
  b.addEventListener("click",function(){
    var r=window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    window.scrollTo({top:0,behavior:r?"auto":"smooth"});
  });
  function init(){document.body.appendChild(b);upd();}
  function upd(){b.classList.toggle("ver",window.scrollY>window.innerHeight*0.9);}
  window.addEventListener("scroll",upd,{passive:true});
  if(document.body)init();else document.addEventListener("DOMContentLoaded",init);
})();
