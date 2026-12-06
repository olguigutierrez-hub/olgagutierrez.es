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

/* Reglas por el título de la columna, en orden: gana la primera que encaja. */
const PISTAS_NOMBRE = [
  { re: /search|cache|foto|logo|imagen|firma|contrase|password/i, accion: "eliminar" },
  { re: /\bdni\b|\bnie\b|\bnif\b|\bcif\b|pasaporte|documento|seguridad social|\bss\b|\bnss\b/i, accion: "id" },
  { re: /mail|correo|tel[eé]f|m[oó]vil|phone|whatsapp|\bfax\b/i, accion: "id" },
  { re: /direcci[oó]n|domicilio|calle|address|iban|cuenta bancaria|c[oó]digo cuenta|tarjeta|swift|\bbic\b|matr[ií]cula/i, accion: "eliminar" },
  { re: /instagram|tiktok|twitter|facebook|linkedin|youtube|\bweb\b|\burl\b|redes sociales/i, accion: "eliminar" },
  { re: /nacimiento|fecha|birth|\bedad\b|\bage\b|c[oó]digo postal|\bcp\b|postal/i, accion: "generalizar" },
  // Columnas que describen, no identifican: tipo de cliente, canal de contacto…
  { re: /tipo|motivo|canal|estado|categor|sector|actividad|periodicidad|solicitud|forma de|r[eé]gimen|tarifa|cargo|puesto/i, accion: "mantener" },
  // Códigos internos que enlazan con otro programa (CRM, ERP…): se cambian por otro código
  { re: /^id$|\bid\b|c[oó]digo (de )?(cliente|socio|alumn|paciente|emplead|usuari)|n[uú]mero de (cliente|socio|expediente|historia)|expediente/i, accion: "codigo" },
  { re: /^(nombre|nombres|apellidos?|nombre y apellidos|nombre completo|name|full name)$|apellido|alumn|paciente|usuari|tutor|padre|madre|emplead|trabajador/i, accion: "id" },
  { re: /cliente|proveedor|persona|contacto|empresa|denominaci|raz[oó]n social|autorizad|titular|responsable|nombre/i, accion: "codigo" }
];

function sugerirAccion(nombreColumna, valores) {
  const muestra = valores.filter(v => v && String(v).trim()).slice(0, 50);
  if (!muestra.length) return "eliminar"; // columna vacía
  for (const p of PISTAS_NOMBRE) if (p.re.test(nombreColumna)) return p.accion;
  // Columnas cuyo contenido entero es un correo, teléfono o documento
  const entero = v => /^\[[A-ZÁÉÍÓÚ]+\]$/.test(enmascararTexto(String(v).trim()));
  if (muestra.filter(entero).length / muestra.length > 0.5) return "id";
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

const ALFABETO = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";

function nuevoId(usados, prefijo, largo) {
  let id;
  do {
    const bytes = new Uint8Array(largo || 8);
    crypto.getRandomValues(bytes);
    id = (prefijo || "R") + "-" + Array.from(bytes, b => ALFABETO[b % ALFABETO.length]).join("");
  } while (usados.has(id));
  usados.add(id);
  return id;
}

/* Prefijo de 3 letras a partir del título: «Cliente» → CLI, «Persona de contacto» → PER */
function prefijoColumna(nombre, usados) {
  const base = String(nombre).normalize("NFD").replace(/[^A-Za-z]/g, "").toUpperCase().slice(0, 3) || "COD";
  let p = base === "R" ? "RR" : base, n = 2;
  while (usados.has(p)) p = base.slice(0, 2) + n++;
  usados.add(p);
  return p;
}

const escaparRe = s => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
const normalizar = v => String(v == null ? "" : v).trim().toLowerCase();
const CABECERA_CLAVE = ["Código", "Columna", "Valor original"];

/* acciones: por columna, "mantener" | "id" | "codigo" | "eliminar" | "generalizar".
   - "id": todas esas columnas juntas forman a la persona y se cambian por un único ID_registro.
   - "codigo": cada valor distinto de la columna se cambia por un código propio (CLI-XXXXXX).
   La clave es una tabla Código | Columna | Valor original.
   Devuelve { anonimo, clave, personas, codigos, tapados }. */
function seudonimizar(cabecera, datos, acciones, opciones) {
  const enmascarar = opciones && opciones.enmascararTextos;
  const nombreId = (opciones && opciones.nombreId) || "ID_registro";
  const colsId = acciones.map((a, i) => (a === "id" ? i : -1)).filter(i => i >= 0);
  const colsSalida = acciones.map((a, i) => (["mantener", "generalizar", "codigo"].includes(a) ? i : -1)).filter(i => i >= 0);
  const usados = new Set(), prefijos = new Set();
  const porPersona = new Map(), idsFila = [];
  const codigos = new Map(); // columna → Map(valor normalizado → código)
  const clave = [CABECERA_CLAVE];
  const sustituciones = new Map(); // texto original normalizado → código (para buscarlo dentro de otros textos)

  // 1.ª pasada: asignar ID de persona y códigos
  for (const i of colsSalida) if (acciones[i] === "codigo") codigos.set(i, { prefijo: prefijoColumna(cabecera[i], prefijos), mapa: new Map() });
  for (const fila of datos) {
    if (colsId.length) {
      const valoresId = colsId.map(i => String(fila[i] == null ? "" : fila[i]).trim());
      const llave = valoresId.map(v => v.toLowerCase()).join("\u0001");
      let id = porPersona.get(llave);
      if (!id) {
        id = nuevoId(usados, "R", 8);
        porPersona.set(llave, id);
        colsId.forEach((c, k) => {
          if (!valoresId[k]) return;
          clave.push([id, cabecera[c], valoresId[k]]);
          if (!sustituciones.has(valoresId[k].toLowerCase())) sustituciones.set(valoresId[k].toLowerCase(), id);
        });
      }
      idsFila.push(id);
    }
    for (const [i, c] of codigos) {
      const v = String(fila[i] == null ? "" : fila[i]).trim();
      if (!v || c.mapa.has(v.toLowerCase())) continue;
      const cod = nuevoId(usados, c.prefijo, 6);
      c.mapa.set(v.toLowerCase(), cod);
      clave.push([cod, cabecera[i], v]);
      if (!sustituciones.has(v.toLowerCase())) sustituciones.set(v.toLowerCase(), cod);
    }
  }

  // Buscador de esos mismos nombres, correos o códigos dentro de los textos que se mantienen
  let buscador = null;
  if (enmascarar && sustituciones.size) {
    const candidatos = [...sustituciones.keys()].filter(v => v.length >= 4 && !/^\d{1,4}$/.test(v)).sort((a, b) => b.length - a.length);
    if (candidatos.length) buscador = new RegExp("(?<![\\p{L}\\p{N}])(?:" + candidatos.map(escaparRe).join("|") + ")(?![\\p{L}\\p{N}])", "giu");
  }
  let tapados = 0;
  const tapar = texto => {
    let t = String(texto);
    if (buscador) t = t.replace(buscador, m => { tapados++; return sustituciones.get(m.toLowerCase()) || "[DATO]"; });
    const antes = t;
    t = enmascararTexto(t);
    if (t !== antes) tapados++;
    return t;
  };

  // 2.ª pasada: escribir el archivo para la IA
  const anonimo = [[...(colsId.length ? [nombreId] : []), ...colsSalida.map(i => cabecera[i])]];
  datos.forEach((fila, n) => {
    const salida = colsId.length ? [idsFila[n]] : [];
    for (const i of colsSalida) {
      let v = fila[i] == null ? "" : fila[i];
      if (acciones[i] === "generalizar") v = generalizar(v, cabecera[i]);
      else if (acciones[i] === "codigo") v = String(v).trim() ? codigos.get(i).mapa.get(String(v).trim().toLowerCase()) : "";
      else if (enmascarar) v = tapar(v);
      salida.push(v);
    }
    anonimo.push(salida);
  });
  return { anonimo, clave, personas: porPersona.size, codigos: [...codigos.values()].reduce((s, c) => s + c.mapa.size, 0), tapados };
}

/* Vuelve a poner los datos originales en un archivo devuelto por la IA.
   Añade delante las columnas de la persona (si hay ID_registro) y cambia todos los códigos,
   también los que la IA haya escrito dentro de un texto. Admite la clave antigua (una fila por persona). */
function reidentificar(filasResultado, filasClave) {
  const cabR = filasResultado[0].map(h => String(h));
  const cabC = filasClave[0].map(h => String(h).trim());
  const personas = new Map(), valores = new Map(), columnasPersona = [];
  if (cabC.length === 3 && cabC[0] === CABECERA_CLAVE[0] && cabC[1] === CABECERA_CLAVE[1]) {
    for (const [cod, col, val] of filasClave.slice(1)) {
      const c = String(cod).trim();
      if (!c) continue;
      if (/^R-/.test(c)) {
        if (!columnasPersona.includes(col)) columnasPersona.push(col);
        if (!personas.has(c)) personas.set(c, {});
        personas.get(c)[col] = val;
        if (!valores.has(c)) valores.set(c, val);
      } else valores.set(c, val);
    }
  } else {
    // Clave antigua: ID_registro | columnas de la persona
    columnasPersona.push(...cabC.slice(1));
    for (const f of filasClave.slice(1)) {
      const o = {}; cabC.slice(1).forEach((h, k) => (o[h] = f[k + 1]));
      personas.set(String(f[0]).trim(), o);
      valores.set(String(f[0]).trim(), f[1]);
    }
  }
  const colR = cabR.findIndex(h => /^id_registro$/i.test(h.trim()));
  if (colR < 0 && !valores.size) throw new Error("La clave está vacía.");
  const patron = /\b[A-Z][A-Z0-9]{0,2}-[A-Z2-9]{6,8}\b/g;
  let sinClave = 0, cambiados = 0;
  const salida = [[...(colR >= 0 ? columnasPersona : []), ...cabR]];
  for (const f of filasResultado.slice(1)) {
    const izquierda = [];
    if (colR >= 0) {
      const p = personas.get(String(f[colR] || "").trim());
      if (!p) sinClave++;
      for (const c of columnasPersona) izquierda.push(p ? p[c] ?? "" : "");
    }
    const resto = f.map((v, k) => {
      if (k === colR) return v;
      return String(v == null ? "" : v).replace(patron, m => (valores.has(m) ? (cambiados++, valores.get(m)) : m));
    });
    salida.push([...izquierda, ...resto]);
  }
  if (colR < 0 && !cambiados) throw new Error("No se ha encontrado ninguna columna ID_registro ni ningún código de la clave en el archivo de resultados.");
  return { filas: salida, sinClave, cambiados };
}

/* Fila de títulos: la primera (de las 30 primeras) bastante llena y sin números sueltos.
   Muchos Excel empiezan con un título o unos datos de cabecera antes de la tabla. */
function detectarCabecera(filas) {
  const llenas = f => f.filter(v => String(v).trim() !== "").length;
  const primeras = filas.slice(0, 30);
  const max = Math.max(0, ...primeras.map(llenas));
  for (let i = 0; i < primeras.length; i++) {
    const f = primeras[i], n = llenas(f);
    if (n >= 2 && n >= max * 0.6 && f.every(v => !/^-?\d+([.,]\d+)?$/.test(String(v).trim()))) return i;
  }
  return 0;
}

/* Quita las columnas sin título y sin ningún dato (las que Excel arrastra a la derecha). */
function quitarColumnasVacias(cabecera, datos) {
  const conservar = cabecera.map((h, i) => String(h).trim() !== "" || datos.some(f => String(f[i] == null ? "" : f[i]).trim() !== ""));
  return { cabecera: cabecera.filter((_, i) => conservar[i]), datos: datos.map(f => f.filter((_, i) => conservar[i])) };
}

if (typeof module !== "undefined") {
  module.exports = { decodificar, detectarSeparador, parsearCSV, aCSV, enmascararTexto, sugerirAccion, generalizar, seudonimizar, reidentificar, prefijoColumna, detectarCabecera, quitarColumnasVacias };
}

/* ---------- Interfaz ---------- */

if (typeof document !== "undefined") {
  const $ = id => document.getElementById(id);
  const ACCIONES = [
    ["mantener", "Mantener"],
    ["id", "ID de persona"],
    ["codigo", "Código"],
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
    if (filas.length < 2) throw new Error("No hay filas de datos en esta hoja.");
    estado.filas = filas; estado.nombreHoja = nombreArchivo;
    const sel = $("filaTitulos"); sel.replaceChildren();
    filas.slice(0, 30).forEach((f, i) => {
      const o = document.createElement("option"); o.value = i;
      const texto = f.filter(v => String(v).trim()).join(" · ");
      o.textContent = "Fila " + (i + 1) + ": " + (texto.length > 70 ? texto.slice(0, 70) + "…" : texto);
      sel.append(o);
    });
    const n = detectarCabecera(filas);
    sel.value = n;
    aplicarCabecera(n);
  }

  function aplicarCabecera(n) {
    const filas = estado.filas;
    if (n >= filas.length - 1) { aviso("aviso1", "Debajo de esa fila no hay datos.", "error"); return; }
    const limpio = quitarColumnasVacias(filas[n], filas.slice(n + 1));
    estado.cabecera = limpio.cabecera.map((h, i) => String(h).trim() || "Columna " + (i + 1));
    estado.datos = limpio.datos;
    pintarColumnas();
    aviso("aviso1", estado.nombreHoja + ": " + estado.datos.length + " filas y " + estado.cabecera.length + " columnas" + (n ? ". La tabla empieza en la fila " + (n + 1) + "; si no es así, cámbialo." : "."));
    $("eligeTitulos").hidden = false;
    $("paso2").hidden = false; $("paso3").hidden = true; salidas = null;
  }

  $("filaTitulos").addEventListener("change", e => { if (estado && estado.filas) aplicarCabecera(Number(e.target.value)); });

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
      $("paso2").hidden = true; $("paso3").hidden = true; $("eligeTitulos").hidden = true; salidas = null;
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
    $("filaTitulos").replaceChildren();
    $("eligeTitulos").hidden = true;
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
    const { anonimo, clave, personas, codigos, tapados } = seudonimizar(estado.cabecera, estado.datos, acciones, { enmascararTextos: $("enmascarar").checked });
    const conClave = clave.length > 1;
    salidas = {
      anonimo: empaquetar(anonimo, "Para la IA"),
      clave: conClave ? empaquetar(clave, "Clave") : null,
      pendientes: new Set(conClave ? ["anonimo", "clave"] : ["anonimo"])
    };
    pintarVista(anonimo);
    $("bajarClave").hidden = !conClave;
    $("aviso2").textContent = ""; $("aviso4").textContent = "";
    const partes = [(anonimo.length - 1) + " filas"];
    if (personas) partes.push(personas + " personas distintas");
    if (codigos) partes.push(codigos + " valores cambiados por código");
    if (tapados) partes.push(tapados + " textos con datos tapados");
    aviso("aviso3", partes.join(", ") + ". " + (conClave
      ? "Descarga los dos archivos y guarda la clave aparte."
      : "No has marcado columnas para cambiar por ID o código, así que no hay clave."));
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
      const { filas, sinClave, cambiados } = reidentificar(r.filas, c.filas);
      const base = fr.name.replace(/\.[^.]+$/, "") + "_identificado";
      if (r.sep) descargar(base + ".csv", aCSV(filas, r.sep), "text/csv;charset=utf-8");
      else descargar(base + ".xlsx", crearXLSX([["Resultados", filas]]), MIME_XLSX);
      aviso("aviso5", "Descargado el archivo con los datos originales (" + (filas.length - 1) + " filas" + (cambiados ? ", " + cambiados + " códigos recuperados" : "") + (sinClave ? "; " + sinClave + " filas sin coincidencia en la clave" : "") + ").", "bien");
      $("resultado").value = ""; $("clave").value = "";
    } catch (err) {
      aviso("aviso5", err.message, "error");
    }
  });
}
