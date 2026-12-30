// Filtros, tabla y simulador del artículo «Qué modelo de IA de Google elegir». Todo se calcula en el navegador.
(() => {
  const $ = id => document.getElementById(id);

  // Copiar al portapapeles
  const copiar = async (boton, texto) => {
    const antes = boton.dataset.texto || (boton.dataset.texto = boton.textContent);
    try { await navigator.clipboard.writeText(texto); boton.textContent = "Copiado"; }
    catch { boton.textContent = "No se pudo copiar"; }
    setTimeout(() => { boton.textContent = antes; }, 2000);
  };
  document.querySelectorAll("[data-copia]").forEach(b => b.addEventListener("click", () => copiar(b, b.dataset.copia)));
  $("copiaPy").addEventListener("click", e => copiar(e.currentTarget, $("codigoPy").textContent));

  // Botones de filtro: uno pulsado a la vez
  const grupo = (id, alPulsar) => $(id).addEventListener("click", e => {
    const b = e.target.closest("button");
    if (!b) return;
    $(id).querySelectorAll("button").forEach(x => x.setAttribute("aria-pressed", x === b));
    alPulsar(b);
  });
  grupo("ecoFiltros", b => document.querySelectorAll("#ecoGrid > article").forEach(m => {
    m.hidden = !!b.dataset.f && m.dataset.cat !== b.dataset.f;
  }));

  // Tabla de decisión: ámbito y buscador (sin distinguir tildes)
  const plano = s => s.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
  let ambito = "";
  const filtraTabla = () => {
    const q = plano($("tablaBusca").value.trim());
    let vistas = 0;
    document.querySelectorAll("#tablaCuerpo tr").forEach(f => {
      f.hidden = !((!ambito || f.dataset.area === ambito) && plano(f.textContent).includes(q));
      if (!f.hidden) vistas++;
    });
    $("tablaVacia").hidden = vistas > 0;
  };
  grupo("tablaFiltros", b => { ambito = b.dataset.f; filtraTabla(); });
  $("tablaBusca").addEventListener("input", filtraTabla);

  // Simulador: dólares por millón de tokens y descuento por lectura de caché (diciembre de 2026)
  const NIVELES = [
    { n: "T0 · Flash-Lite", ent: 0.30, sal: 2.50, cache: 0.90 },
    { n: "T1 · Helium", ent: 1.50, sal: 7.50, cache: 0.95 },
    { n: "T2 · Neon", ent: 3, sal: 15, cache: 0.95 },
    { n: "T3 · Carbon", ent: 4, sal: 20, cache: 0.95 },
  ];
  const PERFILES = {
    equilibrado: [10000, 2000, 1000, [55, 33, 9, 3], 0, false],
    docencia: [15000, 2500, 1200, [45, 48, 6, 1], 20, false],
    consultoria: [8000, 5000, 1800, [30, 45, 20, 5], 35, false],
    ingenieria: [12000, 4000, 2000, [20, 45, 23, 12], 30, false],
    editorial: [50000, 1500, 700, [70, 25, 4, 1], 15, true],
  };
  const num = (v, d = 0) => v.toLocaleString("es-ES", { minimumFractionDigits: d, maximumFractionDigits: d, useGrouping: "always" });
  const usd = (v, d = 2) => num(v, d) + "\u00a0$";
  const mezcla = ["mixT0", "mixT1", "mixT2", "mixT3"];

  const calcula = () => {
    const vol = +$("simVol").value, tEnt = +$("simIn").value, tSal = +$("simOut").value;
    const cache = +$("simCache").value / 100, mult = $("simBatch").checked ? 0.5 : 1;
    const bruto = mezcla.map(id => +$(id).value), suma = bruto.reduce((a, b) => a + b, 0);
    const partes = suma ? bruto.map(v => v / suma) : [0, 1, 0, 0]; // todo a cero: se calcula con Helium
    $("valVol").textContent = num(vol);
    $("valIn").textContent = num(tEnt);
    $("valOut").textContent = num(tSal);
    $("valCache").textContent = num(cache * 100) + "\u00a0%";
    partes.forEach((p, i) => { $("valT" + i).textContent = num(p * 100) + "\u00a0%"; });

    const coste = (nivel, pet) => {
      const s = NIVELES[nivel];
      const ent = pet * tEnt / 1e6 * s.ent * (1 - cache * s.cache) * mult;
      const sal = pet * tSal / 1e6 * s.sal * mult;
      return { ent, sal, tot: ent + sal };
    };
    const filas = partes.map((p, i) => ({ n: NIVELES[i].n, pet: vol * p, ...coste(i, vol * p) }));
    if ($("simRouter").checked) {
      const ent = vol * 300 / 1e6 * NIVELES[0].ent * mult, sal = vol * 80 / 1e6 * NIVELES[0].sal * mult;
      filas.unshift({ n: "Clasificador", pet: vol, ent, sal, tot: ent + sal });
    }
    const total = filas.reduce((a, f) => a + f.tot, 0);
    const helium = coste(1, vol).tot, neon = coste(2, vol).tot, carbon = coste(3, vol).tot;

    $("kpiTotal").textContent = usd(total);
    $("kpiPerReq").textContent = `${usd(total / vol, 4)} por petición · ${num(vol)} peticiones al mes`;
    const compara = (id, ref) => {
      const d = ref - total;
      $(id).textContent = `${usd(Math.abs(d))} ${d >= 0 ? "menos" : "más"} (${num(Math.abs(d) / ref * 100, 1)}\u00a0%)`;
    };
    compara("saveCarbon", carbon);
    compara("saveHelium", helium);
    const max = Math.max(carbon, total);
    [["barCarbon", carbon], ["barNeon", neon], ["barHelium", helium], ["barRouted", total]].forEach(([id, v]) => {
      $(id).style.width = v / max * 100 + "%";
      $(id + "Txt").textContent = usd(v);
    });
    $("desglose").replaceChildren(...filas.map(f => {
      const tr = document.createElement("tr");
      [f.n, num(f.pet), usd(f.ent), usd(f.sal), usd(f.tot)].forEach(v => { tr.insertCell().textContent = v; });
      return tr;
    }));
  };

  grupo("simPerfiles", b => {
    const [vol, ent, sal, mix, cache, batch] = PERFILES[b.dataset.p];
    $("simVol").value = vol; $("simIn").value = ent; $("simOut").value = sal;
    mezcla.forEach((id, i) => { $(id).value = mix[i]; });
    $("simCache").value = cache; $("simRouter").checked = true; $("simBatch").checked = batch;
    calcula();
  });
  $("simulador").addEventListener("input", () => {
    $("simPerfiles").querySelectorAll("button").forEach(x => x.setAttribute("aria-pressed", "false"));
    calcula();
  });
  calcula();
})();
