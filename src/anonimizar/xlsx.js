/* Lectura y escritura mínima de archivos Excel (.xlsx) — olgagutierrez.es
   Sin librerías externas y sin conexiones: descomprime con DecompressionStream del navegador
   y escribe un .xlsx sin comprimir (método «store» de ZIP). */
"use strict";

/* ---------- ZIP ---------- */

async function inflarRaw(bytes) {
  const ds = new DecompressionStream("deflate-raw");
  const flujo = new Blob([bytes]).stream().pipeThrough(ds);
  return new Uint8Array(await new Response(flujo).arrayBuffer());
}

/* Devuelve un Map nombre → función async que da los bytes del archivo. */
function leerZip(buffer) {
  const b = new Uint8Array(buffer);
  const dv = new DataView(b.buffer, b.byteOffset, b.byteLength);
  let eocd = -1;
  for (let i = b.length - 22; i >= Math.max(0, b.length - 65557); i--) {
    if (dv.getUint32(i, true) === 0x06054b50) { eocd = i; break; }
  }
  if (eocd < 0) throw new Error("No es un archivo .xlsx válido.");
  const total = dv.getUint16(eocd + 10, true);
  let p = dv.getUint32(eocd + 16, true);
  const dec = new TextDecoder();
  const entradas = new Map();
  for (let n = 0; n < total; n++) {
    if (dv.getUint32(p, true) !== 0x02014b50) throw new Error("El archivo .xlsx está dañado.");
    const metodo = dv.getUint16(p + 10, true);
    const tamComp = dv.getUint32(p + 20, true);
    const lnom = dv.getUint16(p + 28, true), lext = dv.getUint16(p + 30, true), lcom = dv.getUint16(p + 32, true);
    const local = dv.getUint32(p + 42, true);
    const nombre = dec.decode(b.subarray(p + 46, p + 46 + lnom));
    entradas.set(nombre, async () => {
      const inicio = local + 30 + dv.getUint16(local + 26, true) + dv.getUint16(local + 28, true);
      const datos = b.subarray(inicio, inicio + tamComp);
      if (metodo === 0) return datos;
      if (metodo === 8) return inflarRaw(datos);
      throw new Error("Compresión no admitida en el archivo .xlsx.");
    });
    p += 46 + lnom + lext + lcom;
  }
  return entradas;
}

const TABLA_CRC = (() => {
  const t = new Uint32Array(256);
  for (let n = 0; n < 256; n++) {
    let c = n;
    for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    t[n] = c >>> 0;
  }
  return t;
})();

function crc32(bytes) {
  let c = 0xffffffff;
  for (let i = 0; i < bytes.length; i++) c = TABLA_CRC[(c ^ bytes[i]) & 0xff] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}

/* archivos: [[nombre, texto]] → Uint8Array con el ZIP */
function crearZip(archivos) {
  const enc = new TextEncoder();
  const partes = [], central = [];
  let desp = 0;
  for (const [nombre, texto] of archivos) {
    const nom = enc.encode(nombre), datos = enc.encode(texto), crc = crc32(datos);
    const cab = new DataView(new ArrayBuffer(30));
    cab.setUint32(0, 0x04034b50, true); cab.setUint16(4, 20, true); cab.setUint16(6, 0x0800, true);
    cab.setUint16(8, 0, true); cab.setUint16(10, 0, true); cab.setUint16(12, 0x21, true);
    cab.setUint32(14, crc, true); cab.setUint32(18, datos.length, true); cab.setUint32(22, datos.length, true);
    cab.setUint16(26, nom.length, true); cab.setUint16(28, 0, true);
    partes.push(new Uint8Array(cab.buffer), nom, datos);
    const cen = new DataView(new ArrayBuffer(46));
    cen.setUint32(0, 0x02014b50, true); cen.setUint16(4, 20, true); cen.setUint16(6, 20, true); cen.setUint16(8, 0x0800, true);
    cen.setUint16(10, 0, true); cen.setUint16(12, 0, true); cen.setUint16(14, 0x21, true);
    cen.setUint32(16, crc, true); cen.setUint32(20, datos.length, true); cen.setUint32(24, datos.length, true);
    cen.setUint16(28, nom.length, true); cen.setUint32(42, desp, true);
    central.push(new Uint8Array(cen.buffer), nom);
    desp += 30 + nom.length + datos.length;
  }
  const tamCentral = central.reduce((s, x) => s + x.length, 0);
  const fin = new DataView(new ArrayBuffer(22));
  fin.setUint32(0, 0x06054b50, true); fin.setUint16(8, archivos.length, true); fin.setUint16(10, archivos.length, true);
  fin.setUint32(12, tamCentral, true); fin.setUint32(16, desp, true);
  const todo = [...partes, ...central, new Uint8Array(fin.buffer)];
  const salida = new Uint8Array(todo.reduce((s, x) => s + x.length, 0));
  let o = 0;
  for (const x of todo) { salida.set(x, o); o += x.length; }
  return salida;
}

/* ---------- XML ---------- */

function desescaparXML(s) {
  return s.replace(/&(#x[0-9a-f]+|#\d+|amp|lt|gt|quot|apos);/gi, (m, e) => {
    if (e[0] === "#") return String.fromCodePoint(e[1] === "x" || e[1] === "X" ? parseInt(e.slice(2), 16) : parseInt(e.slice(1), 10));
    return { amp: "&", lt: "<", gt: ">", quot: '"', apos: "'" }[e.toLowerCase()];
  });
}

function escaparXML(s) {
  return String(s)
    .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F]/g, "")
    .replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
}

function atributo(attrs, nombre) {
  const m = attrs.match(new RegExp("(?:^|\\s)(?:\\w+:)?" + nombre + '\\s*=\\s*"([^"]*)"'));
  return m ? desescaparXML(m[1]) : null;
}

/* Texto de un <si> o <is>: une los <t>, sin la guía fonética (<rPh>). */
function textoRico(xml) {
  const limpio = xml.replace(/<(?:\w+:)?rPh\b[\s\S]*?<\/(?:\w+:)?rPh>/g, "");
  let t = "";
  for (const m of limpio.matchAll(/<(?:\w+:)?t\b[^>]*?(?:\/>|>([\s\S]*?)<\/(?:\w+:)?t>)/g)) t += desescaparXML(m[1] || "");
  return t;
}

/* ---------- Fechas ---------- */

function esFormatoFecha(codigo) {
  const c = codigo.replace(/"[^"]*"|\\.|\[[^\]]*\]/g, "");
  return /[dmyhs]/i.test(c) && !/[#0?]/.test(c.replace(/s+\.0+/i, ""));
}

const MESES = ["enero", "febrero", "marzo", "abril", "mayo", "junio", "julio", "agosto", "septiembre", "octubre", "noviembre", "diciembre"];
const DIAS = ["domingo", "lunes", "martes", "miércoles", "jueves", "viernes", "sábado"];
const FORMATOS_INTEGRADOS = { 14: "dd/mm/yyyy", 15: "d-mmm-yy", 16: "d-mmm", 17: "mmm-yy", 18: "hh:mm", 19: "hh:mm:ss", 20: "hh:mm", 21: "hh:mm:ss",
  22: "dd/mm/yyyy hh:mm", 27: "dd/mm/yyyy", 30: "dd/mm/yyyy", 36: "dd/mm/yyyy", 45: "mm:ss", 46: "[h]:mm:ss", 47: "mm:ss", 50: "dd/mm/yyyy", 57: "dd/mm/yyyy" };

/* Escribe la fecha como la ve la persona en Excel: «dddd» → lunes, «mmmm» → diciembre, « yy» → 21… */
function fechaDesdeSerie(n, es1904, formato) {
  const d = new Date(Math.round((n - (es1904 ? 24107 : 25569)) * 86400000)), dos = x => String(x).padStart(2, "0");
  let cod = formato || "dd/mm/yyyy";
  // Fecha completa (día y mes): siempre dd/mm/aaaa, aunque Excel la muestre sin año, para no perderlo.
  // Si el formato enseña una sola parte (« yy», «mmmm», «dddd»), se respeta: suelen ser columnas de año, mes o día.
  const limpio = cod.replace(/"[^"]*"|\\.|\[[^\]]*\]/g, "").toLowerCase();
  if (/(^|[^d])d{1,2}([^d]|$)/.test(limpio) && /m/.test(limpio.replace(/h+[^a-z]*m+|m+[^a-z]*s+/g, ""))) {
    cod = /h/.test(limpio) ? "dd/mm/yyyy hh:mm" : "dd/mm/yyyy";
  }
  const piezas = cod.match(/"[^"]*"|\\.|\[[^\]]*\]|yyyy|yy|mmmmm|mmmm|mmm|mm|m|dddd|ddd|dd|d|hh|h|ss|s|AM\/PM|A\/P|./gi) || [];
  const tipos = piezas.map(p => p.toLowerCase());
  let salida = "";
  piezas.forEach((p, i) => {
    const t = tipos[i];
    const anterior = tipos.slice(0, i).reverse().find(x => /^[ymdhs]+$/.test(x));
    const siguiente = tipos.slice(i + 1).find(x => /^[ymdhs]+$/.test(x));
    const minutos = (t === "m" || t === "mm") && ((anterior && anterior[0] === "h") || (siguiente && siguiente[0] === "s"));
    if (p[0] === '"') salida += p.slice(1, -1);
    else if (p[0] === "\\") salida += p.slice(1);
    else if (p[0] === "[") salida += /^\[h+\]$/i.test(p) ? String(Math.floor(n * 24)) : "";
    else if (t === "yyyy") salida += d.getUTCFullYear();
    else if (t === "yy") salida += dos(d.getUTCFullYear() % 100);
    else if (minutos) salida += t === "mm" ? dos(d.getUTCMinutes()) : d.getUTCMinutes();
    else if (t === "mmmmm") salida += MESES[d.getUTCMonth()][0];
    else if (t === "mmmm") salida += MESES[d.getUTCMonth()];
    else if (t === "mmm") salida += MESES[d.getUTCMonth()].slice(0, 3);
    else if (t === "mm") salida += dos(d.getUTCMonth() + 1);
    else if (t === "m") salida += d.getUTCMonth() + 1;
    else if (t === "dddd") salida += DIAS[d.getUTCDay()];
    else if (t === "ddd") salida += DIAS[d.getUTCDay()].slice(0, 3);
    else if (t === "dd") salida += dos(d.getUTCDate());
    else if (t === "d") salida += d.getUTCDate();
    else if (t === "hh") salida += dos(d.getUTCHours());
    else if (t === "h") salida += d.getUTCHours();
    else if (t === "ss") salida += dos(d.getUTCSeconds());
    else if (t === "s") salida += d.getUTCSeconds();
    else if (t === "am/pm" || t === "a/p") salida += "";
    else salida += p;
  });
  return salida.trim();
}

function numeroComoTexto(v) {
  const n = Number(v);
  if (!Number.isFinite(n)) return v;
  // Quita los decimales fantasma de la coma flotante (0.1+0.2) sin perder precisión real
  return String(Number(n.toPrecision(15)));
}

/* ---------- Lectura ---------- */

function columnaANumero(ref) {
  const letras = (ref.match(/^[A-Z]+/i) || ["A"])[0].toUpperCase();
  let n = 0;
  for (const ch of letras) n = n * 26 + (ch.charCodeAt(0) - 64);
  return n - 1;
}

function rutaRelacion(base, destino) {
  if (destino.startsWith("/")) return destino.slice(1);
  const partes = base.split("/"); partes.pop();
  for (const p of destino.split("/")) {
    if (p === "..") partes.pop(); else if (p !== ".") partes.push(p);
  }
  return partes.join("/");
}

/* Devuelve { hojas: [{ nombre, leer: async () => filas }] } */
async function abrirXLSX(buffer) {
  const zip = leerZip(buffer);
  const texto = async nombre => {
    const f = zip.get(nombre);
    return f ? new TextDecoder().decode(await f()) : null;
  };
  const libro = await texto("xl/workbook.xml");
  if (!libro) throw new Error("No es un libro de Excel (.xlsx). Si es .xls antiguo u .ods, guárdalo como .xlsx o CSV.");
  const es1904 = /date1904\s*=\s*"(1|true)"/i.test(libro);
  const rels = (await texto("xl/_rels/workbook.xml.rels")) || "";
  const destinos = new Map();
  for (const m of rels.matchAll(/<(?:\w+:)?Relationship\b([^>]*)\/?>/g)) {
    destinos.set(atributo(m[1], "Id"), rutaRelacion("xl/workbook.xml", atributo(m[1], "Target") || ""));
  }

  const comp = await texto("xl/sharedStrings.xml");
  const compartidas = comp ? [...comp.matchAll(/<(?:\w+:)?si\b[^>]*>([\s\S]*?)<\/(?:\w+:)?si>/g)].map(m => textoRico(m[1])) : [];

  const estilos = (await texto("xl/styles.xml")) || "";
  const propios = new Map();
  for (const m of estilos.matchAll(/<(?:\w+:)?numFmt\b([^>]*)\/?>/g)) propios.set(Number(atributo(m[1], "numFmtId")), atributo(m[1], "formatCode") || "");
  const xfs = (estilos.match(/<(?:\w+:)?cellXfs\b[^>]*>([\s\S]*?)<\/(?:\w+:)?cellXfs>/) || ["", ""])[1];
  // Por estilo de celda: el formato de fecha que usa, o "" si no es una fecha
  const estiloFecha = [...xfs.matchAll(/<(?:\w+:)?xf\b([^>]*?)\/?>/g)].map(m => {
    const id = Number(atributo(m[1], "numFmtId") || 0);
    if (propios.has(id)) {
      const cod = propios.get(id).split(";")[0];
      return esFormatoFecha(cod) ? cod : "";
    }
    return FORMATOS_INTEGRADOS[id] || "";
  });

  const hojas = [];
  for (const m of libro.matchAll(/<(?:\w+:)?sheet\b([^>]*)\/?>/g)) {
    const nombre = atributo(m[1], "name") || "Hoja " + (hojas.length + 1);
    const ruta = destinos.get(atributo(m[1], "id"));
    if (!ruta || !zip.has(ruta)) continue;
    hojas.push({
      nombre,
      leer: async () => leerHoja(await texto(ruta), compartidas, estiloFecha, es1904)
    });
  }
  if (!hojas.length) throw new Error("El libro no tiene hojas con datos.");
  return { hojas };
}

function leerHoja(xml, compartidas, estiloFecha, es1904) {
  const filas = [];
  const datos = (xml.match(/<(?:\w+:)?sheetData\b[^>]*>([\s\S]*?)<\/(?:\w+:)?sheetData>/) || ["", ""])[1];
  let siguienteFila = 0;
  for (const mf of datos.matchAll(/<(?:\w+:)?row\b([^>]*?)(?:\/>|>([\s\S]*?)<\/(?:\w+:)?row>)/g)) {
    const r = atributo(mf[1], "r");
    const nFila = r ? Number(r) - 1 : siguienteFila;
    siguienteFila = nFila + 1;
    const fila = [];
    let siguienteCol = 0;
    for (const mc of (mf[2] || "").matchAll(/<(?:\w+:)?c\b([^>]*?)(?:\/>|>([\s\S]*?)<\/(?:\w+:)?c>)/g)) {
      const attrs = mc[1], cuerpo = mc[2] || "";
      const ref = atributo(attrs, "r");
      const col = ref ? columnaANumero(ref) : siguienteCol;
      siguienteCol = col + 1;
      const tipo = atributo(attrs, "t") || "n";
      const vm = cuerpo.match(/<(?:\w+:)?v\b[^>]*>([\s\S]*?)<\/(?:\w+:)?v>/);
      const v = vm ? desescaparXML(vm[1]) : "";
      let valor = "";
      if (tipo === "s") valor = compartidas[Number(v)] ?? "";
      else if (tipo === "inlineStr") valor = textoRico((cuerpo.match(/<(?:\w+:)?is\b[^>]*>([\s\S]*?)<\/(?:\w+:)?is>/) || ["", ""])[1]);
      else if (tipo === "b") valor = v === "1" ? "VERDADERO" : v === "0" ? "FALSO" : v;
      else if (tipo === "str" || tipo === "e") valor = v;
      else if (v !== "") {
        const formato = estiloFecha[Number(atributo(attrs, "s") || 0)];
        valor = formato ? fechaDesdeSerie(Number(v), es1904, formato) : numeroComoTexto(v);
      }
      while (fila.length < col) fila.push("");
      fila[col] = valor;
    }
    while (filas.length < nFila) filas.push([]);
    filas[nFila] = fila;
  }
  const ancho = Math.max(0, ...filas.map(f => f.length));
  return filas.map(f => { const c = f.slice(); while (c.length < ancho) c.push(""); return c; })
    .filter(f => f.some(v => String(v).trim() !== ""));
}

/* ---------- Escritura ---------- */

function numeroALetras(n) {
  let s = "";
  for (n++; n > 0; n = Math.floor((n - 1) / 26)) s = String.fromCharCode(65 + ((n - 1) % 26)) + s;
  return s;
}

function xmlHoja(filas) {
  const ancho = Math.max(1, ...filas.map(f => f.length));
  let x = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n'
    + '<worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main">'
    + '<sheetViews><sheetView workbookViewId="0"><pane ySplit="1" topLeftCell="A2" activePane="bottomLeft" state="frozen"/></sheetView></sheetViews>'
    + '<cols><col min="1" max="' + ancho + '" width="20" customWidth="1"/></cols><sheetData>';
  filas.forEach((fila, i) => {
    x += '<row r="' + (i + 1) + '">';
    fila.forEach((v, j) => {
      const ref = numeroALetras(j) + (i + 1);
      const s = v == null ? "" : String(v);
      const estilo = i === 0 ? ' s="1"' : "";
      // Números «limpios» como número (sin ceros a la izquierda, para no estropear códigos postales)
      if (i > 0 && /^-?(0|[1-9]\d{0,14})(\.\d+)?$/.test(s)) x += '<c r="' + ref + '"' + estilo + "><v>" + s + "</v></c>";
      else if (s !== "") x += '<c r="' + ref + '" t="inlineStr"' + estilo + '><is><t xml:space="preserve">' + escaparXML(s) + "</t></is></c>";
    });
    x += "</row>";
  });
  return x + "</sheetData></worksheet>";
}

/* hojas: [[nombre, filas]] → Uint8Array (.xlsx) */
function crearXLSX(hojas) {
  const nombreSeguro = (n, i) => (String(n).replace(/[\\\/?*\[\]:]/g, " ").slice(0, 31).trim() || "Hoja" + (i + 1));
  const archivos = [
    ["[Content_Types].xml", '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n'
      + '<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types">'
      + '<Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/>'
      + '<Default Extension="xml" ContentType="application/xml"/>'
      + '<Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/>'
      + '<Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/>'
      + hojas.map((_, i) => '<Override PartName="/xl/worksheets/sheet' + (i + 1) + '.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/>').join("")
      + "</Types>"],
    ["_rels/.rels", '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n'
      + '<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">'
      + '<Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/>'
      + "</Relationships>"],
    ["xl/workbook.xml", '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n'
      + '<workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"><sheets>'
      + hojas.map(([n], i) => '<sheet name="' + escaparXML(nombreSeguro(n, i)) + '" sheetId="' + (i + 1) + '" r:id="rId' + (i + 1) + '"/>').join("")
      + "</sheets></workbook>"],
    ["xl/_rels/workbook.xml.rels", '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n'
      + '<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">'
      + hojas.map((_, i) => '<Relationship Id="rId' + (i + 1) + '" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet' + (i + 1) + '.xml"/>').join("")
      + '<Relationship Id="rId' + (hojas.length + 1) + '" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/>'
      + "</Relationships>"],
    ["xl/styles.xml", '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n'
      + '<styleSheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main">'
      + '<fonts count="2"><font><sz val="11"/><name val="Calibri"/></font><font><b/><sz val="11"/><name val="Calibri"/></font></fonts>'
      + '<fills count="2"><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill></fills>'
      + '<borders count="1"><border><left/><right/><top/><bottom/><diagonal/></border></borders>'
      + '<cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs>'
      + '<cellXfs count="2"><xf numFmtId="0" fontId="0" fillId="0" borderId="0" xfId="0"/><xf numFmtId="0" fontId="1" fillId="0" borderId="0" xfId="0" applyFont="1"/></cellXfs>'
      + '<cellStyles count="1"><cellStyle name="Normal" xfId="0" builtinId="0"/></cellStyles>'
      + "</styleSheet>"],
    ...hojas.map(([, filas], i) => ["xl/worksheets/sheet" + (i + 1) + ".xml", xmlHoja(filas)])
  ];
  return crearZip(archivos);
}

if (typeof module !== "undefined") {
  module.exports = { leerZip, crearZip, crc32, abrirXLSX, crearXLSX, esFormatoFecha, fechaDesdeSerie, numeroALetras, columnaANumero };
}
