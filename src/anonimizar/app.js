/* Seudonimizador de archivos Excel (.xlsx) y CSV — olgagutierrez.es
   Todo el proceso ocurre en el navegador. Este archivo no hace ninguna petición de red
   y la página bloquea cualquier conexión con su política de seguridad de contenido (CSP). */
"use strict";

/* ---------- Lectura y escritura de CSV ---------- */

function decodificar(buffer) {
  try {
    return new TextDecoder("utf-8", { fatal: true }).decode(buffer).replace(/^﻿/, "");
  } catch (e) {
    // Excel en Windows suele guardar los CSV en Windows-1252
    return new TextDecoder("windows-1252").decode(buffer);
  }
}

function detectarSeparador(texto) {
  const primera = texto.split(/\r?\n/).find(l => l.trim() !== "") || "";
  const candidatos = [";", ",", "\t", "|"];
  let mejor = ",", max = -1;
  for (const c of candidatos) {
    let n = 0, comillas = false;
    for (const ch of primera) {
      if (ch === '"') comillas = !comillas;
      else if (ch === c && !comillas) n++;
    }
    if (n > max) { max = n; mejor = c; }
  }
  return mejor;
}

function parsearCSV(texto, sep) {
  const filas = []; let fila = []; let campo = ""; let comillas = false;
  for (let i = 0; i < texto.length; i++) {
    const c = texto[i];
    if (comillas) {
      if (c === '"') { if (texto[i + 1] === '"') { campo += '"'; i++; } else comillas = false; }
      else campo += c;
    } else if (c === '"') comillas = true;
    else if (c === sep) { fila.push(campo); campo = ""; }
    else if (c === "\n") { fila.push(campo); filas.push(fila); fila = []; campo = ""; }
    else if (c !== "\r") campo += c;
  }
  if (campo !== "" || fila.length) { fila.push(campo); filas.push(fila); }
  return filas.filter(f => f.some(v => v.trim() !== ""));
}

function aCSV(filas, sep) {
  const escapar = v => {
    v = v == null ? "" : String(v);
    return /["\r\n]/.test(v) || v.includes(sep) ? '"' + v.replace(/"/g, '""') + '"' : v;
  };
  // BOM para que Excel abra bien las tildes
  return "﻿" + filas.map(f => f.map(escapar).join(sep)).join("\r\n") + "\r\n";
}

/* ---------- Detección de datos personales ---------- */

const PATRONES = [
  { etiqueta: "[CORREO]", re: /[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}/g },
  { etiqueta: "[IBAN]", re: /\bES\d{2}(?:[ ]?\d{4}){5}\b/gi },
  { etiqueta: "[TARJETA]", re: /\b(?:\d{4}[ -]?){3}\d{4}\b/g },
  { etiqueta: "[DNI]", re: /\b\d{8}[ -]?[A-HJ-NP-TV-Z]\b/gi },
  { etiqueta: "[NIE]", re: /\b[XYZ][ -]?\d{7}[ -]?[A-HJ-NP-TV-Z]\b/gi },
  { etiqueta: "[TELÉFONO]", re: /(?:\+34[ -]?|0034[ -]?)?(?<![\d+])[6789](?:[ -]?\d){8}(?!\d)/g }
];

function enmascararTexto(texto) {
  let t = String(texto);
  for (const p of PATRONES) t = t.replace(p.re, p.etiqueta);
  return t;
}

const PISTAS_NOMBRE = [
  { re: /nombre|apellido|name|alumn|cliente|usuari|persona|contacto|tutor|padre|madre/i, accion: "id" },
  { re: /dni|nie|nif|pasaporte|documento|ss\b|seguridad social/i, accion: "id" },
  { re: /mail|correo|tel[eé]f|m[oó]vil|phone|whatsapp/i, accion: "id" },
  { re: /direcci[oó]n|domicilio|calle|address|iban|cuenta|tarjeta/i, accion: "eliminar" },
  { re: /nacimiento|fecha|birth/i, accion: "generalizar" },
  { re: /\bedad\b|age\b/i, accion: "generalizar" },
  { re: /c[oó]digo postal|\bcp\b|postal/i, accion: "generalizar" }
];

function sugerirAccion(nombreColumna, valores) {
  for (const p of PISTAS_NOMBRE) if (p.re.test(nombreColumna)) return p.accion;
  const muestra = valores.filter(v => v && v.trim()).slice(0, 50);
  // Columnas cuyo contenido entero es un correo, teléfono o documento
  const entero = v => /^\[[A-ZÁÉÍÓÚ]+\]$/.test(enmascararTexto(v.trim()));
  if (muestra.length && muestra.filter(entero).length / muestra.length > 0.5) return "id";
  return "mantener";
}

/* ---------- Generalización ---------- */

function generalizar(valor, nombreColumna) {
  const v = String(valor).trim();
  if (!v) return "";
  // Fechas: dd/mm/aaaa, dd-mm-aaaa, aaaa-mm-dd → año
  let m = v.match(/^(\d{1,2})[\/.-](\d{1,2})[\/.-](\d{4})/) || null;
  if (m) return m[3];
  m = v.match(/^(\d{4})-(\d{1,2})-(\d{1,2})/);
  if (m) return m[1];
  // Código postal: 5 dígitos → provincia (2 primeros dígitos)
  if (/^\d{5}$/.test(v) && /postal|\bcp\b/i.test(nombreColumna)) return v.slice(0, 2) + "XXX";
  // Números (edades, importes) → tramos de 10
  const n = Number(v.replace(",", "."));
  if (!Number.isNaN(n) && /^-?\d+([.,]\d+)?$/.test(v)) {
    const base = Math.floor(n / 10) * 10;
    return base + "-" + (base + 9);
  }
  // Texto: se queda solo la inicial
  return v.charAt(0).toUpperCase() + ".";
}

/* ---------- Seudonimización ---------- */

function nuevoId(usados) {
  const alfabeto = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  let id;
  do {
    const bytes = new Uint8Array(8);
    crypto.getRandomValues(bytes);
    id = "R-" + Array.from(bytes, b => alfabeto[b % alfabeto.length]).join("");
  } while (usados.has(id));
  usados.add(id);
  return id;
}

/* acciones: array con "mantener" | "id" | "eliminar" | "generalizar" por columna.
   Devuelve { anonimo: filas, clave: filas } con cabecera en la primera fila. */
function seudonimizar(cabecera, datos, acciones, opciones) {
  const enmascarar = opciones && opciones.enmascararTextos;
  const nombreId = (opciones && opciones.nombreId) || "ID_registro";
  const colsId = acciones.map((a, i) => (a === "id" ? i : -1)).filter(i => i >= 0);
  const colsSalida = acciones.map((a, i) => (a === "mantener" || a === "generalizar" ? i : -1)).filter(i => i >= 0);
  const usados = new Set();
  const porPersona = new Map();
  const clave = [[nombreId, ...colsId.map(i => cabecera[i])]];
  const anonimo = [[...(colsId.length ? [nombreId] : []), ...colsSalida.map(i => cabecera[i])]];

  for (const fila of datos) {
    const salida = [];
    if (colsId.length) {
      const valoresId = colsId.map(i => (fila[i] || "").trim());
      const llave = valoresId.map(v => v.toLowerCase()).join("\u0001");
      let id = porPersona.get(llave);
      if (!id) {
        id = nuevoId(usados);
        porPersona.set(llave, id);
        clave.push([id, ...valoresId]);
      }
      salida.push(id);
    }
    for (const i of colsSalida) {
      let v = fila[i] == null ? "" : fila[i];
      if (acciones[i] === "generalizar") v = generalizar(v, cabecera[i]);
      else if (enmascarar) v = enmascararTexto(v);
      salida.push(v);
    }
    anonimo.push(salida);
  }
  return { anonimo, clave };
}

/* Vuelve a unir un archivo con ID (p. ej., el resultado de una IA) con la clave guardada. */
function reidentificar(filasResultado, filasClave) {
  const cabR = filasResultado[0], cabC = filasClave[0];
  const nombreId = cabC[0];
  const colR = cabR.findIndex(h => h.trim().toLowerCase() === nombreId.trim().toLowerCase());
  if (colR < 0) throw new Error("El archivo de resultados no tiene la columna «" + nombreId + "».");
  const mapa = new Map(filasClave.slice(1).map(f => [f[0], f.slice(1)]));
  const salida = [[...cabC.slice(1), ...cabR]];
  let sinClave = 0;
  for (const f of filasResultado.slice(1)) {
    const orig = mapa.get((f[colR] || "").trim());
    if (!orig) sinClave++;
    salida.push([...(orig || cabC.slice(1).map(() => "")), ...f]);
  }
  return { filas: salida, sinClave };
}

if (typeof module !== "undefined") {
  module.exports = { decodificar, detectarSeparador, parsearCSV, aCSV, enmascararTexto, sugerirAccion, generalizar, seudonimizar, reidentificar };
}

/* ---------- Interfaz ---------- */

if (typeof document !== "undefined") {
  const $ = id => document.getElementById(id);
  const ACCIONES = [
    ["mantener", "Mantener"],
    ["id", "Sustituir por ID"],
    ["generalizar", "Generalizar"],
    ["eliminar", "Eliminar"]
  ];
  const MIME_XLSX = "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet";
  let estado = null, salidas = null, libro = null;

  function descargar(nombre, contenido, tipo) {
    const blob = new Blob([contenido], { type: tipo });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url; a.download = nombre;
    document.body.append(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 2000);
  }

  function aviso(id, texto, clase) {
    const el = $(id); el.textContent = texto; el.className = "aviso" + (clase ? " " + clase : "");
  }

  const esExcel = archivo => /\.xlsx$/i.test(archivo.name) || archivo.type === MIME_XLSX;

  /* Devuelve { filas, sep|null, hojas|null } */
  async function leerArchivo(archivo) {
    if (/\.(xls|ods|numbers)$/i.test(archivo.name)) {
      throw new Error("Este formato no se puede abrir aquí. Guárdalo desde tu programa como Excel (.xlsx) o CSV.");
    }
    const buffer = await archivo.arrayBuffer();
    if (esExcel(archivo)) {
      const { hojas } = await abrirXLSX(buffer);
      return { hojas, filas: await hojas[0].leer(), sep: null };
    }
    const texto = decodificar(buffer);
    const sep = detectarSeparador(texto);
    return { filas: parsearCSV(texto, sep), sep, hojas: null };
  }

  function cargarFilas(filas, nombreArchivo) {
    if (filas.length < 2) throw new Error("No hay filas de datos debajo de los títulos.");
    const cabecera = filas[0].map((h, i) => String(h).trim() || "Columna " + (i + 1));
    const datos = filas.slice(1);
    estado.cabecera = cabecera; estado.datos = datos;
    pintarColumnas();
    aviso("aviso1", nombreArchivo + ": " + datos.length + " filas y " + cabecera.length + " columnas.");
    $("paso2").hidden = false; $("paso3").hidden = true; salidas = null;
  }

  async function abrir(archivo) {
    borrarTodo(true);
    try {
      const r = await leerArchivo(archivo);
      estado = { sep: r.sep, excel: !r.sep, nombre: archivo.name.replace(/\.[^.]+$/, ""), archivo: archivo.name };
      libro = r.hojas;
      if (libro && libro.length > 1) {
        const sel = $("hoja"); sel.replaceChildren();
        libro.forEach((h, i) => { const o = document.createElement("option"); o.value = i; o.textContent = h.nombre; sel.append(o); });
        $("eligeHoja").hidden = false;
      }
      cargarFilas(r.filas, archivo.name);
    } catch (err) {
      aviso("aviso1", "No se ha podido leer el archivo. " + err.message, "error");
    }
  }

  $("archivo").addEventListener("change", e => { if (e.target.files[0]) abrir(e.target.files[0]); });

  const zona = $("zona");
  ["dragenter", "dragover"].forEach(t => zona.addEventListener(t, e => { e.preventDefault(); zona.classList.add("encima"); }));
  ["dragleave", "drop"].forEach(t => zona.addEventListener(t, () => zona.classList.remove("encima")));
  zona.addEventListener("drop", e => {
    e.preventDefault();
    const f = e.dataTransfer.files[0];
    if (f) abrir(f);
  });

  $("hoja").addEventListener("change", async e => {
    if (!libro || !estado) return;
    try {
      cargarFilas(await libro[Number(e.target.value)].leer(), estado.archivo + " · " + libro[Number(e.target.value)].nombre);
    } catch (err) {
      aviso("aviso1", "No se ha podido leer la hoja. " + err.message, "error");
    }
  });

  function pintarColumnas() {
    const cuerpo = $("columnas");
    cuerpo.replaceChildren();
    estado.cabecera.forEach((nombre, i) => {
      const valores = estado.datos.map(f => (f[i] == null ? "" : String(f[i])));
      const tr = document.createElement("tr");
      const td1 = document.createElement("td"); td1.textContent = nombre;
      const td2 = document.createElement("td"); td2.className = "muestra";
      td2.textContent = valores.filter(v => v.trim()).slice(0, 3).join(" · ");
      const ej = document.createElement("span"); ej.className = "ej-movil";
      ej.textContent = valores.filter(v => v.trim()).slice(0, 2).join(" · ");
      td1.append(ej);
      const td3 = document.createElement("td");
      const sel = document.createElement("select");
      sel.setAttribute("aria-label", "Qué hacer con " + nombre);
      for (const [v, t] of ACCIONES) { const o = document.createElement("option"); o.value = v; o.textContent = t; sel.append(o); }
      sel.value = sugerirAccion(nombre, valores);
      tr.className = "ac-" + sel.value;
      sel.addEventListener("change", () => { tr.className = "ac-" + sel.value; $("paso3").hidden = true; salidas = null; });
      td3.append(sel);
      tr.append(td1, td2, td3);
      cuerpo.append(tr);
    });
  }

  function pintarVista(filas) {
    const t = $("vista"); t.replaceChildren();
    const cab = document.createElement("thead"), tr = document.createElement("tr");
    for (const h of filas[0]) { const th = document.createElement("th"); th.textContent = h; tr.append(th); }
    cab.append(tr);
    const cuerpo = document.createElement("tbody");
    for (const f of filas.slice(1, 6)) {
      const r = document.createElement("tr");
      for (const v of f) { const td = document.createElement("td"); td.textContent = v; r.append(td); }
      cuerpo.append(r);
    }
    t.append(cab, cuerpo);
  }

  function borrarTodo(silencio) {
    estado = null; salidas = null; libro = null;
    $("archivo").value = "";
    $("columnas").replaceChildren();
    $("vista").replaceChildren();
    $("hoja").replaceChildren();
    $("eligeHoja").hidden = true;
    $("paso2").hidden = true;
    $("paso3").hidden = true;
    $("aviso1").textContent = ""; $("aviso2").textContent = ""; $("aviso3").textContent = "";
    if (silencio) $("aviso4").textContent = "";
  }

  function comprobarFin() {
    if (salidas && salidas.pendientes.size === 0) {
      borrarTodo();
      aviso("aviso4", "Listo. Los datos se han borrado de la página.", "bien");
    }
  }

  function empaquetar(filas, nombreHoja) {
    return estado.excel ? crearXLSX([[nombreHoja, filas]]) : aCSV(filas, estado.sep);
  }

  $("generar").addEventListener("click", () => {
    if (!estado) return;
    const acciones = [...document.querySelectorAll("#columnas select")].map(s => s.value);
    if (acciones.every(a => a === "eliminar")) { aviso("aviso2", "Has eliminado todas las columnas.", "error"); return; }
    const { anonimo, clave } = seudonimizar(estado.cabecera, estado.datos, acciones, { enmascararTextos: $("enmascarar").checked });
    const conClave = clave[0].length > 1;
    salidas = {
      anonimo: empaquetar(anonimo, "Para la IA"),
      clave: conClave ? empaquetar(clave, "Clave") : null,
      pendientes: new Set(conClave ? ["anonimo", "clave"] : ["anonimo"])
    };
    pintarVista(anonimo);
    $("bajarClave").hidden = !conClave;
    $("aviso2").textContent = ""; $("aviso4").textContent = "";
    aviso("aviso3", conClave
      ? (anonimo.length - 1) + " filas y " + (clave.length - 1) + " personas distintas. Descarga los dos archivos y guarda la clave aparte."
      : (anonimo.length - 1) + " filas. No has marcado columnas para sustituir por ID, así que no hay clave.");
    $("paso3").hidden = false;
    $("paso3").scrollIntoView({ behavior: "smooth", block: "start" });
  });

  const ext = () => (estado.excel ? ".xlsx" : ".csv");
  const tipo = () => (estado.excel ? MIME_XLSX : "text/csv;charset=utf-8");

  $("bajarAnonimo").addEventListener("click", () => {
    if (!salidas) return;
    descargar(estado.nombre + "_para_IA" + ext(), salidas.anonimo, tipo());
    salidas.pendientes.delete("anonimo"); comprobarFin();
  });

  $("bajarClave").addEventListener("click", () => {
    if (!salidas || !salidas.clave) return;
    descargar(estado.nombre + "_CLAVE_no_compartir" + ext(), salidas.clave, tipo());
    salidas.pendientes.delete("clave"); comprobarFin();
  });

  $("borrar").addEventListener("click", () => { borrarTodo(); aviso("aviso4", "Datos borrados de la página.", "bien"); });

  $("reunir").addEventListener("click", async () => {
    const fr = $("resultado").files[0], fc = $("clave").files[0];
    if (!fr || !fc) { aviso("aviso5", "Elige los dos archivos.", "error"); return; }
    try {
      const r = await leerArchivo(fr), c = await leerArchivo(fc);
      const { filas, sinClave } = reidentificar(r.filas, c.filas);
      const base = fr.name.replace(/\.[^.]+$/, "") + "_identificado";
      if (r.sep) descargar(base + ".csv", aCSV(filas, r.sep), "text/csv;charset=utf-8");
      else descargar(base + ".xlsx", crearXLSX([["Resultados", filas]]), MIME_XLSX);
      aviso("aviso5", "Descargado el archivo con los datos originales (" + (filas.length - 1) + " filas" + (sinClave ? "; " + sinClave + " filas sin coincidencia en la clave" : "") + ").", "bien");
      $("resultado").value = ""; $("clave").value = "";
    } catch (err) {
      aviso("aviso5", err.message, "error");
    }
  });
}
