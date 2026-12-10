/* Contador de visitas sin cookies (GoatCounter). No guarda nada en el navegador
   ni identifica a nadie: solo anota la página, el título y de qué web llega la visita. */
(function () {
  "use strict";
  if (location.hostname !== "olgagutierrez.es" || navigator.doNotTrack === "1") return;
  var ref = document.referrer && document.referrer.indexOf(location.origin) !== 0 ? document.referrer : "";
  var q = "p=" + encodeURIComponent(location.pathname + location.search) +
          "&t=" + encodeURIComponent(document.title) +
          "&r=" + encodeURIComponent(ref) +
          "&s=" + encodeURIComponent([screen.width, screen.height, window.devicePixelRatio || 1].join(",")) +
          "&rnd=" + Math.random().toString(36).slice(2);
  new Image().src = "https://olgagutierrez.goatcounter.com/count?" + q;
})();
