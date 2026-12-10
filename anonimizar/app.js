/* Seudonimizador de archivos CSV — olgagutierrez.es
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
  let estado = null;

  function descargar(nombre, contenido) {
    const blob = new Blob([contenido], { type: "text/csv;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url; a.download = nombre;
    document.body.append(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 2000);
  }

  async function leerArchivo(archivo) {
    const buffer = await archivo.arrayBuffer();
    const b = new Uint8Array(buffer.slice(0, 4));
    const esZip = b[0] === 0x50 && b[1] === 0x4b; // los .xlsx empiezan por «PK»
    const esXlsViejo = b[0] === 0xd0 && b[1] === 0xcf; // .xls de Excel 97-2003
    if (esXlsViejo || /\.(xls|ods|numbers)$/i.test(archivo.name)) {
      throw new Error("este formato no se puede abrir aquí. Ábrelo en Excel y guárdalo como «Libro de Excel (.xlsx)» o como «CSV UTF-8».");
    }
    if (esZip || /\.xlsx$/i.test(archivo.name)) {
      if (typeof XLSX === "undefined") throw new Error("no se ha cargado el lector de Excel. Recarga la página o guarda el archivo como CSV.");
      const libro = XLSX.read(buffer, { type: "array" });
      const hoja = libro.SheetNames[0];
      const filas = XLSX.utils.sheet_to_json(libro.Sheets[hoja], { header: 1, raw: false, defval: "", blankrows: false })
        .map(f => f.map(v => (v == null ? "" : String(v))))
        .filter(f => f.some(v => v.trim() !== ""));
      // Igualar la longitud de las filas a la de la más larga
      const ancho = Math.max(0, ...filas.map(f => f.length));
      filas.forEach(f => { while (f.length < ancho) f.push(""); });
      return { filas, sep: ";", hoja, hojas: libro.SheetNames.length };
    }
    const texto = decodificar(buffer);
    const sep = detectarSeparador(texto);
    return { filas: parsearCSV(texto, sep), sep };
  }

  function aviso(id, texto, error) {
    const el = $(id); el.textContent = texto; el.className = error ? "aviso error" : "aviso";
  }

  $("archivo").addEventListener("change", async e => {
    const archivo = e.target.files[0];
    if (!archivo) return;
    try {
      const { filas, sep, hoja, hojas } = await leerArchivo(archivo);
      if (filas.length < 2) throw new Error("El archivo no tiene filas de datos.");
      const cabecera = filas[0].map((h, i) => h.trim() || "Columna " + (i + 1));
      const datos = filas.slice(1);
      estado = { cabecera, datos, sep, nombre: archivo.name.replace(/\.[^.]+$/, "") };
      pintarColumnas();
      aviso("aviso1", archivo.name + ": " + datos.length + " filas y " + cabecera.length + " columnas." +
        (hojas > 1 ? " Solo se usa la primera hoja («" + hoja + "»); si tus datos están en otra, muévela al principio." : "") +
        " Revisa ahora el paso 2.");
      $("contenido2").hidden = false; $("espera2").hidden = true; $("paso2").open = true;
      $("paso2").scrollIntoView({ behavior: "smooth", block: "start" });
    } catch (err) {
      aviso("aviso1", "No se ha podido leer el archivo: " + err.message, true);
    }
  });

  function pintarColumnas() {
    const cuerpo = $("columnas");
    cuerpo.replaceChildren();
    estado.cabecera.forEach((nombre, i) => {
      const valores = estado.datos.map(f => f[i] || "");
      const tr = document.createElement("tr");
      const td1 = document.createElement("td"); td1.textContent = nombre;
      const td2 = document.createElement("td"); td2.className = "muestra";
      td2.textContent = valores.filter(v => v.trim()).slice(0, 3).join(" · ");
      const td3 = document.createElement("td");
      const sel = document.createElement("select");
      sel.setAttribute("aria-label", "Qué hacer con " + nombre);
      sel.dataset.col = i;
      for (const [v, t] of ACCIONES) { const o = document.createElement("option"); o.value = v; o.textContent = t; sel.append(o); }
      sel.value = sugerirAccion(nombre, valores);
      td3.append(sel);
      tr.append(td1, td2, td3);
      cuerpo.append(tr);
    });
  }

  let salidas = null;

  function borrarTodo() {
    estado = null; salidas = null;
    $("archivo").value = "";
    $("columnas").replaceChildren();
    $("contenido2").hidden = true; $("espera2").hidden = false;
    $("descargas").hidden = true;
    $("aviso1").textContent = "";
  }

  function comprobarFin() {
    if (salidas && salidas.pendientes.size === 0) {
      borrarTodo();
      aviso("aviso4", "Listo. Los datos se han borrado de la página. Sigue con el paso 3.");
      const p3 = $("paso3"); p3.open = true;
      p3.scrollIntoView({ behavior: "smooth", block: "start" });
    }
  }

  $("generar").addEventListener("click", () => {
    if (!estado) return;
    const acciones = [...document.querySelectorAll("#columnas select")].map(s => s.value);
    const { anonimo, clave } = seudonimizar(estado.cabecera, estado.datos, acciones, { enmascararTextos: $("enmascarar").checked });
    const conClave = clave[0].length > 1;
    salidas = {
      anonimo: aCSV(anonimo, estado.sep),
      clave: conClave ? aCSV(clave, estado.sep) : null,
      nombre: estado.nombre,
      pendientes: new Set(conClave ? ["anonimo", "clave"] : ["anonimo"])
    };
    $("bajarClave").hidden = !conClave;
    $("descargas").hidden = false;
    $("aviso4").textContent = "";
    aviso("aviso2", conClave
      ? "Preparados: el archivo anónimo (" + (anonimo.length - 1) + " filas, " + (clave.length - 1) + " personas distintas) y la clave. Descarga los dos."
      : "Preparado el archivo anónimo (" + (anonimo.length - 1) + " filas). No has marcado columnas para sustituir por ID, así que no hay clave.");
    $("descargas").scrollIntoView({ behavior: "smooth", block: "center" });
  });

  $("bajarAnonimo").addEventListener("click", () => {
    if (!salidas) return;
    descargar(salidas.nombre + "_anonimo.csv", salidas.anonimo);
    salidas.pendientes.delete("anonimo"); comprobarFin();
  });

  $("bajarClave").addEventListener("click", () => {
    if (!salidas || !salidas.clave) return;
    descargar(salidas.nombre + "_CLAVE_no_compartir.csv", salidas.clave);
    salidas.pendientes.delete("clave"); comprobarFin();
  });

  $("borrar").addEventListener("click", () => { borrarTodo(); aviso("aviso4", "Datos borrados de la página."); });

  $("reunir").addEventListener("click", async () => {
    const fr = $("resultado").files[0], fc = $("clave").files[0];
    if (!fr || !fc) { aviso("aviso3", "Elige los dos archivos.", true); return; }
    try {
      const r = await leerArchivo(fr), c = await leerArchivo(fc);
      const { filas, sinClave } = reidentificar(r.filas, c.filas);
      descargar(fr.name.replace(/\.[^.]+$/, "") + "_identificado.csv", aCSV(filas, r.sep));
      aviso("aviso3", "Descargado el archivo con los datos originales (" + (filas.length - 1) + " filas" + (sinClave ? "; " + sinClave + " filas sin coincidencia en la clave" : "") + ").");
      $("resultado").value = ""; $("clave").value = "";
    } catch (err) {
      aviso("aviso3", err.message, true);
    }
  });

  /* ---------- Compartir ---------- */
  const URL_HERRAMIENTA = "https://olgagutierrez.es/anonimizar/";
  if (navigator.share) {
    $("compartirNativo").hidden = false;
    $("compartirNativo").addEventListener("click", () => {
      navigator.share({ title: document.title, text: "Seudonimiza un Excel con datos de personas antes de usar una IA. Los datos no salen de tu equipo.", url: URL_HERRAMIENTA }).catch(() => {});
    });
  }
  $("copiarEnlace").addEventListener("click", async () => {
    try {
      await navigator.clipboard.writeText(URL_HERRAMIENTA);
      aviso("avisoCompartir", "Enlace copiado: " + URL_HERRAMIENTA);
    } catch (e) {
      aviso("avisoCompartir", "Copia este enlace: " + URL_HERRAMIENTA);
    }
  });
}
