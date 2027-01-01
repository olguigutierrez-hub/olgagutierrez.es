#!/usr/bin/env python3
"""Genera el resumen semanal de novedades de la tabla de herramientas de IA.

Uso (desde la raíz del repo):
    python3 herramientas-ia/novedades/generar.py HOJA.csv [--lunes AAAA-MM-DD] [--linkedin RUTA.md]

- HOJA.csv: la pestaña «Tabla IAs Actualizada» exportada a CSV (o herramientas-ia/data.csv).
- --lunes: lunes de publicación. Recoge las novedades fechadas del lunes al domingo anteriores.
  Por defecto, el próximo lunes (o hoy, si hoy es lunes).
- --linkedin: dónde dejar el texto listo para LinkedIn (por defecto, solo se imprime).

- --pub AAAA-MM-DDTHH:MM: solo cambia la fecha de publicación de esa semana (sin leer la hoja).
  Úsalo al fusionar más tarde del lunes a las 9:00, para que Brevo la vea como nueva.

Guarda cada semana en semanas.json (la hoja solo conserva la última novedad de cada
herramienta, así que el archivo histórico vive aquí) y regenera index.html y feed.xml.
Solo usa la biblioteca estándar de Python.
"""
import argparse, csv, datetime as dt, html, json, re, sys
from email.utils import format_datetime
from pathlib import Path

AQUI = Path(__file__).resolve().parent
WEB = "https://olgagutierrez.es"
PAGINA = WEB + "/herramientas-ia/novedades/"
ORDEN = ["Alta", "Media", "Baja", "No recomendable", "No aplica"]
MESES = ["enero", "febrero", "marzo", "abril", "mayo", "junio", "julio", "agosto",
         "septiembre", "octubre", "noviembre", "diciembre"]
MADRID = dt.timezone(dt.timedelta(hours=1))  # hora de invierno; RSS solo necesita un desfase válido


def col(cab, inicio):
    for i, x in enumerate(cab):
        if x.strip().lower().startswith(inicio.lower()):
            return i
    return -1


def fecha(txt):
    m = re.match(r"\s*(\d\d)/(\d\d)/(\d{4})", txt or "")
    return dt.date(int(m[3]), int(m[2]), int(m[1])) if m else None


def leer_novedades(ruta, desde, hasta):
    filas = list(csv.reader(open(ruta, encoding="utf-8-sig", newline="")))
    cab = filas[0]
    c = {k: col(cab, v) for k, v in dict(nom="Herramienta", rel="Relevancia", cat="Categoría",
                                          nov="Novedades", rev="Última revisión").items()}
    if c["nov"] < 0 or c["nom"] < 0:
        sys.exit("La hoja no tiene las columnas «Herramienta» y «Novedades».")
    g = lambda f, k: (f[c[k]] if 0 <= c[k] < len(f) else "").strip()
    items = []
    for f in filas[1:]:
        nov = g(f, "nov")
        if not g(f, "nom") or not nov:
            continue
        m = re.match(r"^(\d\d/\d\d/\d{4}):\s*(.*)$", nov, re.S)
        d, texto = (fecha(m[1]), m[2]) if m else (fecha(g(f, "rev")), nov)
        if not d or not (desde <= d <= hasta):
            continue
        texto = texto.strip()
        items.append(dict(nombre=g(f, "nom"), relevancia=g(f, "rel") or "No aplica",
                          categoria=g(f, "cat"), fecha=d.isoformat(),
                          texto=texto, aviso="⚠️" in texto))
    clave = lambda x: (ORDEN.index(x["relevancia"]) if x["relevancia"] in ORDEN else 9,
                       x["categoria"], x["nombre"].lower())
    return sorted(items, key=clave)


def fecha_larga(d, anio=True):
    return f"{d.day} de {MESES[d.month - 1]}" + (f" de {d.year}" if anio else "")


def titulo_semana(s):
    a, b = dt.date.fromisoformat(s["desde"]), dt.date.fromisoformat(s["hasta"])
    ini = str(a.day) if a.month == b.month else fecha_larga(a, a.year != b.year)
    return f"Semana del {ini} al {fecha_larga(b)}"


def esc(t):
    return html.escape(t, quote=True)


def enlace(nombre):
    return "/herramientas-ia/?q=" + esc(re.split(r"[(/]", nombre)[0].strip().replace(" ", "+"))


def html_semana(s, absoluto=False):
    base = WEB if absoluto else ""
    li = lambda x: (f'<li><a href="{base}{enlace(x["nombre"])}"><strong>{esc(x["nombre"])}</strong></a>'
                    f' <span class="cat">· {esc(x["categoria"])}</span>: {esc(x["texto"])}</li>')
    partes = []
    avisos = [x for x in s["items"] if x["aviso"]]
    if avisos:
        partes.append('<h3 class="aviso">Para tener en cuenta</h3><ul>' + "".join(map(li, avisos)) + "</ul>")
    for rel in ORDEN:
        grupo = [x for x in s["items"] if x["relevancia"] == rel and not x["aviso"]]
        if grupo:
            partes.append(f"<h3>Relevancia {rel.lower()}</h3><ul>" + "".join(map(li, grupo)) + "</ul>")
    return "\n".join(partes)


def resumen(s):
    n = len(s["items"])
    return f"{n} herramienta{'s' if n != 1 else ''} con cambios: precios, planes, modelos nuevos y avisos."


PLANTILLA = AQUI / "plantilla.html"
# Enlace al formulario alojado en Brevo (con doble confirmación). Vacío = no se muestra el botón.
FORMULARIO_CORREO = ""


def escribir_pagina(semanas):
    bloques = []
    for s in semanas:
        bloques.append(
            f'<section class="box semana" id="semana-{s["lunes"]}">\n'
            f'<h2>{esc(titulo_semana(s))}</h2>\n'
            f'<p class="sub">Publicado el {fecha_larga(dt.date.fromisoformat(s["lunes"]))} · {esc(resumen(s))}</p>\n'
            f'{html_semana(s)}\n</section>')
    if not bloques:
        bloques.append('<section class="box"><p>Todavía no hay ningún resumen publicado.</p></section>')
    t = PLANTILLA.read_text(encoding="utf-8")
    if FORMULARIO_CORREO:
        t = t.replace("<!--CORREO-->", f'<a class="btn" href="{esc(FORMULARIO_CORREO)}" target="_blank" '
                      'rel="noopener">✉️ Recíbelo por correo</a>')
    (AQUI / "index.html").write_text(t.replace("<!--SEMANAS-->", "\n".join(bloques)), encoding="utf-8")


def escribir_feed(semanas):
    items = []
    for s in semanas[:20]:
        pub = (dt.datetime.fromisoformat(s["pub"]).replace(tzinfo=MADRID) if s.get("pub")
               else dt.datetime.combine(dt.date.fromisoformat(s["lunes"]), dt.time(9, 0), MADRID))
        url = f"{PAGINA}#semana-{s['lunes']}"
        cuerpo = f"<p>{esc(resumen(s))}</p>" + html_semana(s, absoluto=True)
        items.append(
            f"<item><title>Novedades de herramientas de IA · {esc(titulo_semana(s))}</title>"
            f"<link>{url}</link><guid>{url}</guid><pubDate>{format_datetime(pub)}</pubDate>"
            f"<description><![CDATA[{cuerpo}]]></description></item>")
    feed = ('<?xml version="1.0" encoding="UTF-8"?>\n'
            '<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom"><channel>\n'
            "<title>Novedades de herramientas de IA para pymes · Olga Gutiérrez González</title>"
            f"<link>{PAGINA}</link>\n"
            f'<atom:link href="{PAGINA}feed.xml" rel="self" type="application/rss+xml"/>\n'
            "<description>Cada lunes, lo que ha cambiado esa semana en la tabla de herramientas de IA y RGPD "
            "para pymes: precios, planes, modelos nuevos y avisos.</description><language>es-es</language>\n"
            + "\n".join(items) + "\n</channel></rss>\n")
    (AQUI / "feed.xml").write_text(feed, encoding="utf-8")


def texto_linkedin(s):
    destacados = [x for x in s["items"] if x["aviso"]] + \
                 [x for x in s["items"] if x["relevancia"] == "Alta" and not x["aviso"]]
    vistos, lineas = set(), []
    for x in destacados:
        if x["texto"] in vistos:
            continue
        vistos.add(x["texto"])
        lineas.append(f"✔ {x['nombre']}: {x['texto'].replace('⚠️ ', '')}")
    lineas = lineas[:8]
    resto = len(s["items"]) - len(lineas)
    return "\n".join([
        f"# LinkedIn · Novedades de herramientas de IA · {titulo_semana(s)}",
        f"Publicar: lunes {fecha_larga(dt.date.fromisoformat(s['lunes']))}, después de la web.",
        "", "---", "",
        "Si trabajas en una pyme o eres una persona autónoma y usas IA, ¿sabes qué ha cambiado esta semana en las herramientas que pagas (o que estás pensando pagar)?",
        "",
        f"Esta semana he revisado mi tabla de herramientas de IA y RGPD para pymes y hay {len(s['items'])} con cambios. Lo más importante:",
        "",
        *lineas,
        "",
        (f"Y {resto} cambios más en el resto de herramientas." if resto > 0 else ""),
        "",
        "Todas las novedades de la semana, gratis y sin registro 👇",
        f"{PAGINA}#semana-{s['lunes']}",
        "",
        "Cada lunes, un resumen nuevo. Si usas un lector de RSS, también puedes seguirlo ahí.",
        "",
        "#InteligenciaArtificial #Pymes #RGPD #HerramientasIA #TransformaciónDigital",
    ]) + "\n"


def main():
    p = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    p.add_argument("csv", nargs="?")
    p.add_argument("--lunes")
    p.add_argument("--linkedin")
    p.add_argument("--pub")
    a = p.parse_args()
    hoy = dt.date.today()
    lunes = dt.date.fromisoformat(a.lunes) if a.lunes else hoy + dt.timedelta(days=(7 - hoy.weekday()) % 7)
    if lunes.weekday() != 0:
        sys.exit("--lunes tiene que ser un lunes.")
    desde, hasta = lunes - dt.timedelta(days=7), lunes - dt.timedelta(days=1)
    ruta = AQUI / "semanas.json"
    semanas = json.loads(ruta.read_text(encoding="utf-8")) if ruta.exists() else []
    if a.pub:
        dt.datetime.fromisoformat(a.pub)
        for x in semanas:
            if x["lunes"] == lunes.isoformat():
                x["pub"] = a.pub
        ruta.write_text(json.dumps(semanas, ensure_ascii=False, indent=1) + "\n", encoding="utf-8")
        escribir_pagina(semanas)
        escribir_feed(semanas)
        print(f"Fecha de publicación de la semana del {lunes} cambiada a {a.pub}.")
        return
    if not a.csv:
        sys.exit("Falta la hoja en CSV.")
    items = leer_novedades(a.csv, desde, hasta)
    semanas = [s for s in semanas if s["lunes"] != lunes.isoformat()]
    s = dict(lunes=lunes.isoformat(), desde=desde.isoformat(), hasta=hasta.isoformat(), items=items)
    if items:
        semanas.append(s)
    semanas.sort(key=lambda x: x["lunes"], reverse=True)
    ruta.write_text(json.dumps(semanas, ensure_ascii=False, indent=1) + "\n", encoding="utf-8")
    escribir_pagina(semanas)
    escribir_feed(semanas)
    if not items:
        print(f"Sin novedades entre el {desde} y el {hasta}: no se publica resumen esta semana.")
        return
    txt = texto_linkedin(s)
    if a.linkedin:
        Path(a.linkedin).write_text(txt, encoding="utf-8")
    print(f"{len(items)} novedades entre el {desde} y el {hasta}.\n")
    print(txt)


if __name__ == "__main__":
    main()
