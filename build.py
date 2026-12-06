#!/usr/bin/env python3
"""Genera la web estática de olgagutierrez.es en ./site a partir de las plantillas de este archivo.

Uso: python3 build.py   (sin dependencias; solo biblioteca estándar)
Para cambiar un texto, edita el contenido de la página correspondiente más abajo y vuelve a ejecutarlo.
"""
import html, json, os, pathlib, re, shutil

ROOT = pathlib.Path(__file__).parent
OUT = ROOT / "site"
SRC = ROOT / "src"
DOMAIN = "https://olgagutierrez.es"
EMAIL = "yo@olgagutierrez.es"
LINKEDIN = "https://www.linkedin.com/in/olgagutierrez/"
# Si más adelante se usa Formspree u otro servicio, pon aquí su dirección (https://formspree.io/f/xxxx).
# Vacío = el formulario prepara un correo en el programa de correo de la persona (sin terceros).
FORM_ENDPOINT = ""
# Prefijo de las rutas internas. Vacío con dominio propio; "/olgagutierrez" mientras se sirve en usuario.github.io/olgagutierrez/.
# El flujo de publicación lo rellena solo con lo que dice GitHub Pages.
BASE = os.environ.get("BASE_PATH", "").rstrip("/")

NAV = [
    ("/", "Inicio"),
    ("/servicios/", "Servicios"),
    ("/mentoring/", "Mentoring"),
    ("/sobre-mi/", "Sobre mí"),
    ("/charlas/", "Charlas y formación"),
    ("/prensa/", "Prensa"),
    ("/herramientas/", "Caja de herramientas"),
]

# Menú agrupado: tres desplegables y Contacto
NAV_GROUPS = [
    ("Qué hago", [("/servicios/", "Servicios"), ("/mentoring/", "Mentoring")]),
    ("Sobre mí", [("/sobre-mi/", "Trayectoria"), ("/charlas/", "Charlas y formación"), ("/prensa/", "Prensa")]),
    ("Recursos", [("/herramientas/", "Caja de herramientas"), ("/herramientas-ia/", "Herramientas de IA")]),
]

def esc(s):
    return html.escape(s, quote=True)

def page(path, title, description, body, *, schema=None):
    def a(href, label):
        cur = ' aria-current="page"' if href == path else ""
        return f'<a href="{href}"{cur}>{label}</a>'
    nav = ""
    for group, links in NAV_GROUPS:
        active = " active" if any(h == path for h, _ in links) else ""
        items = "".join(f"<li>{a(h, l)}</li>" for h, l in links)
        nav += f'<li class="grp{active}"><details><summary>{group}</summary><ul>{items}</ul></details></li>'
    nav += '<li><a class="cta" href="/contacto/">Contacto</a></li>'
    ld = f'<script type="application/ld+json">{json.dumps(schema, ensure_ascii=False)}</script>' if schema else ""
    full_title = title if path == "/" else f"{title} · Olga Gutiérrez González"
    return f"""<!doctype html>
<html lang="es">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>{esc(full_title)}</title>
<meta name="description" content="{esc(description)}">
<meta name="author" content="Olga Gutiérrez González">
<link rel="canonical" href="{DOMAIN}{path}">
<meta property="og:type" content="website">
<meta property="og:locale" content="es_ES">
<meta property="og:title" content="{esc(full_title)}">
<meta property="og:description" content="{esc(description)}">
<meta property="og:url" content="{DOMAIN}{path}">
<meta property="og:image" content="{DOMAIN}/assets/olga-gutierrez.jpg">
<meta name="theme-color" content="#0f4c5c">
<link rel="icon" href="/assets/favicon.svg" type="image/svg+xml">
<link rel="preload" href="/assets/fonts/inter.woff2" as="font" type="font/woff2" crossorigin>
<link rel="stylesheet" href="/assets/estilo.css">
{ld}
</head>
<body>
<a class="skip" href="#contenido">Saltar al contenido</a>
<header class="site-head">
  <div class="wrap">
    <a class="logo" href="/" aria-label="Olga Gutiérrez González, inicio">
      <img class="logo-mark" src="/assets/olga-avatar.webp" width="38" height="38" alt="">
      <span class="logo-txt">Olga Gutiérrez González<small>@olguigu · Transformación digital y datos</small></span>
    </a>
    <button class="menu-btn" aria-expanded="false" aria-controls="menu">Menú</button>
    <nav class="nav" id="menu" aria-label="Principal"><ul>{nav}</ul></nav>
  </div>
</header>
<main id="contenido">
{body}
</main>
<footer class="site-foot">
  <div class="wrap">
    <div class="cols">
      <div>
        <h2>Olga Gutiérrez González · @olguigu</h2>
        <p>Consultora en transformación digital, gestión de proyectos (PMO) y gobernanza del dato para pymes e instituciones. Gijón, Asturias.</p>
      </div>
      <div>
        <h2>Contacto</h2>
        <ul>
          <li><a href="mailto:{EMAIL}">{ic("mail")} {EMAIL}</a></li>
          <li><a href="{LINKEDIN}" rel="me noopener" target="_blank">{ic("linkedin")} LinkedIn</a></li>
          <li class="social"><a href="https://x.com/Olguigu" rel="me noopener" target="_blank">X</a> · <a href="https://www.instagram.com/olguigu" rel="me noopener" target="_blank">Instagram</a> · <a href="https://www.facebook.com/olguigu" rel="me noopener" target="_blank">Facebook</a></li>
          <li><a href="/contacto/#dolor">¿Cuál es tu mayor dolor de cabeza?</a></li>
        </ul>
      </div>
      <div>
        <h2>Web</h2>
        <ul>
          <li><a href="/herramientas/">Caja de herramientas</a></li>
          <li><a href="/aviso-legal/">Aviso legal</a></li>
          <li><a href="/privacidad/">Privacidad</a></li>
        </ul>
      </div>
    </div>
    <div class="legal">
      <span>© 2026 Olga Gutiérrez González</span>
      <span>Web sin cookies ni rastreadores.</span>
    </div>
  </div>
</footer>
<script src="/assets/web.js" defer></script>
</body>
</html>
"""

# ---------------------------------------------------------------- Datos

PERSON = {
    "@context": "https://schema.org",
    "@type": "Person",
    "name": "Olga Gutiérrez González",
    "alternateName": "Olguigu",
    "url": DOMAIN + "/",
    "image": DOMAIN + "/assets/olga-gutierrez.jpg",
    "email": "mailto:" + EMAIL,
    "jobTitle": "Consultora en transformación digital, gestión de proyectos y gobernanza del dato",
    "address": {"@type": "PostalAddress", "addressLocality": "Gijón", "addressRegion": "Asturias", "addressCountry": "ES"},
    "sameAs": [LINKEDIN, "https://x.com/Olguigu", "https://www.instagram.com/olguigu", "https://www.facebook.com/olguigu"],
    "alumniOf": {"@type": "CollegeOrUniversity", "name": "Universidad de Oviedo"},
    "knowsAbout": ["Transformación digital", "Gobernanza del dato", "Gestión de proyectos", "PMO", "Pymes", "Inteligencia artificial", "RGPD"],
}

SERVICES = [
    ("Auditoría digital exprés",
     "En una o dos semanas reviso cuentas y accesos, medición, cookies, publicidad, web y proveedor.",
     "Informe en lenguaje sencillo para dirección y plan con prioridades. Precio cerrado."),
    ("¿De quién es tu Google?",
     "Ordeno cuentas y accesos: que la empresa sea la propietaria de sus herramientas, con gestor de contraseñas y verificación en dos pasos.",
     "Tabla de herramientas, propietario y accesos, entregada a la empresa."),
    ("Medir lo que importa",
     "Formularios, llamadas y correos medidos como contactos; conversiones en publicidad y coste por contacto.",
     "Panel e informe mensual que se entiende sin ser técnico."),
    ("Revisión de la inversión en publicidad",
     "Recorto lo que no rinde y centro el gasto en los productos prioritarios, con páginas de destino propias.",
     "Menos gasto improductivo y decisiones con datos."),
    ("Interlocución con proveedores tecnológicos",
     "Traduzco entre la pyme y su agencia o mantenedor web: guion de reuniones, presupuestos y contrato de mantenimiento.",
     "Proveedores coordinados y compromisos por escrito."),
    ("Privacidad básica en la web",
     "Consentimiento de cookies, formularios y política de privacidad en orden.",
     "Web que cumple el RGPD y no carga etiquetas sin permiso."),
    ("Acompañamiento mensual",
     "Dirección digital a tiempo parcial: informe, decisiones y coordinación de proveedores, cada mes.",
     "Una persona de referencia para lo digital, sin contratar a tiempo completo."),
]

ORGS_HOME = ["Ayuntamiento de Gijón · Gijón Impulsa", "Cámara de Comercio de Gijón", "EOI", "Grupo ATU", "COIIAS",
             "Andalucía Emprende", "Extremadura Avante", "FEVAL", "Dicampus", "Agencia Domingo", "ASOCIAS",
             "Oviedo Emprende", "Valnalón", "Sodeco Nalón", "La Curtidora Avilés", "Andalucía Lab",
             "La Unión de Inmobiliarias", "Agencia Andaluza de la Energía", "IMFE Málaga", "CyL Digital",
             "Talento Corporativo", "Dock d_space", "FADE", "IAAP", "ALSA"]

# Logotipos (archivo en src/assets/logos). Si falta el archivo, se muestra el nombre.
LOGOS = {
    "Ayuntamiento de Gijón · Gijón Impulsa": "gijon-impulsa.webp", "Cámara de Comercio de Gijón": "camara-gijon.webp",
    "EOI": "eoi.webp", "COIIAS": "coiias.webp", "FADE": "fade.webp", "IAAP": "iaap.webp", "FEVAL": "feval.webp",
    "Grupo ATU": "atu.webp", "Dicampus": "dicampus.webp", "ALSA": "alsa.webp",
    "Andalucía Emprende": "andalucia-emprende.webp", "Extremadura Avante": "extremadura-avante.webp",
    "Agencia Domingo": "agencia-domingo.webp", "ASOCIAS": "asocias.webp", "Oviedo Emprende": "oviedo-emprende.webp",
    "Valnalón": "valnalon.webp", "Sodeco Nalón": "sodeco.webp", "La Curtidora Avilés": "curtidora.webp",
    "Andalucía Lab": "andalucia-lab.webp", "La Unión de Inmobiliarias": "union-inmobiliarias.webp",
    "Dock d_space": "dock.webp", "Agencia Andaluza de la Energía": "aae.webp", "IMFE Málaga": "imfe.webp",
    "CyL Digital": "cyl-digital.webp", "Talento Corporativo": "talento-corporativo.webp",
}

ORGS_ALL = {
    "Instituciones": ["Ayuntamiento de Gijón / Gijón Impulsa (CMESA)", "Cámara de Comercio de Gijón", "Cámara de Comercio de Santa Cruz de Tenerife", "Parque Científico y Tecnológico de Tenerife", "Andalucía Emprende",
                      "IAAP – Instituto Asturiano de Administración Pública", "EOI", "Red Araña / INCYDE",
                      "FEVAL Gestión de Servicios (encargos del SEXPE)", "Extremadura Avante", "Cámara de Comercio de León · Oficina Acelera Pyme", "Cámara de Comercio de Oviedo", "IMFE · Ayuntamiento de Málaga", "IFEF · Ayuntamiento de Cádiz", "CyL Digital", "Agencia Andaluza de la Energía", "Andalucía Lab", "Oviedo Emprende", "Centro de Empresas Valnalón (Langreo)", "Centro de Empresas Sodeco Nalón", "Centro de Empresas La Curtidora (Avilés)", "Asturias Emprende · Principado de Asturias", "Centro de Innovación y Economía en Igualdad (antes Escuela de Emprendedoras)", "CECOEC"],
    "Colegios y asociaciones": ["COIIAS – Colegio Oficial de Ingenieros Industriales del Principado de Asturias",
                                "FADE – Federación Asturiana de Empresarios", "ASOCIAS", "La Unión de Inmobiliarias", "Startup Grind Asturias", "TEDxGijón", "TEDxGijón Youth", "TEDxAvilésWomen"],
    "Redes de mentoring": ["Red de Mentoring de España", "FEDA Mentoring", "Emprendamos Asturias (Red Araña / INCYDE)"],
    "Centros de formación": ["Grupo ATU", "Dicampus", "CESUGA", "NTFOR", "ASATA", "Mentiona", "Talento Corporativo"],
    "Empresas": ["ALSA Grupo", "Dock d_space", "Punto Mom", "Blogever", "Agencia Domingo"],
}

VIDEOS = [
    ("GefLUGZWMoc", "Teletrabajo: cómo adaptar tu empresa al nuevo entorno con Kit Digital", "Oficina Acelera Pyme · Cámara de Comercio de León, 2025"),
    ("xyGHv09etYQ", "Firma digital y sistemas de firma digital", "Píldora tecnológica"),
    ("v4KVoOP8MGU", "Facturación con medios digitales y factura electrónica", "Píldora tecnológica"),
    ("MpX-aJrdhhg", "WhatsApp para marketing, ventas y atención al cliente", "Oficina de Transformación Digital · COIIAS"),
    ("bnX5FEO-kYA", "Sitio web y presencia básica en internet", "Oficina de Transformación Digital · COIIAS"),
    ("6oR8Cdi3GBU", "Servicios y herramientas de oficina virtual", "Oficina de Transformación Digital · COIIAS"),
    ("LACVE68WCVM", "Firma electrónica y certificado digital", "Oficina de Transformación Digital · COIIAS"),
    ("reT6tEuWlnE", "El centro de la transformación digital: las personas", "Webinar"),
    ("NhT2TLhmHfg", "Trabajo en equipo y trabajo colaborativo. Herramientas de trabajo online", "Formación"),
    ("nLCLlV9ZL6w", "Presencia en internet: atrae al nuevo cliente digital", "Formación"),
    ("qYgWt0kF5tA", "Conoce a tu nuevo cliente digital", "Formación"),
    ("pwxON72LQug", "Marketing estratégico y marketing operativo", "Formación"),
    ("Riwrx-I0_yE", "Fundamentos del marketing digital", "Formación"),
    ("oXhim9Z1LzM", "I-Sen, ganador del Gijón Socialweekend 2017", "Innovación social"),
]


MENTORING = [
    ("Gijón Impulsa · Ayuntamiento de Gijón", "2016 – hoy",
     "Mentora acreditada en las líneas Incentivo Lean y Aceleración de Proyectos Innovadores. Acompaño a personas emprendedoras en la fase de diseño del producto mínimo viable y en la de validación con clientes, con informes mensuales y un informe final de recomendación.",
     "Proyectos de sectores muy distintos: inmobiliaria online, moda, formación sanitaria, impresión 3D, turismo y, ahora, una aplicación de compañía con IA para personas mayores."),
    ("Andalucía Emprende · Magallanes ICC", "2020 – 2023",
     "Asesoramiento y hojas de ruta digitales para más de veinte proyectos emprendedores andaluces, y mentoring a proyectos culturales y creativos (Magallanes ICC), a través de Dicampus.",
     "330 horas de asesoramiento solo en 2021."),
    ("Tenerife · PCTT y Cámara de Comercio", "2022 – 2023",
     "Mentora de Talentum Woman (womenIN) del Parque Científico y Tecnológico de Tenerife en 2022 y del Programa de Tutorización y Apoyo a las Empresas de Reciente Creación de la Cámara de Comercio de Santa Cruz de Tenerife en 2023.",
     "Mentorización y webinarios para emprendedoras y empresas nuevas."),
    ("Extremadura Avante · comercio minorista", "2021",
     "Formación en digitalización del comercio minorista (100 h) con mentoring 1 a 1 a agentes locales, a través de Dicampus.",
     "Acompañamiento individual para llevar lo aprendido a cada comercio y territorio."),
    ("Emprendamos Asturias · Red Araña e INCYDE", "2017 – 2018",
     "Formadora y tutora de personas emprendedoras en el programa de la Fundación INCYDE y las Cámaras de Comercio, cofinanciado por el Fondo Social Europeo.",
     "Acompañamiento desde la idea hasta el plan de empresa."),
    ("Mentiona", "2017 – 2024",
     "Programas de empoderamiento, innovación y marketing digital para mujeres emprendedoras y directivas (Plan Local de Formación del Ayuntamiento de Gijón) y formación en mentoring.",
     "Marca personal, elevator pitch y presentación del proyecto ante un público real."),
    ("FEDA Mentoring", "2024",
     "Formación de mentoras en la III edición del programa: fundamentos del mentoring, competencias de la mentora y habilidades clave.",
     "Formar a quienes van a acompañar a otras personas."),
]


# ---------------------------------------------------------------- Iconos (SVG propios, sin terceros)
_IC = {
 "digital": '<rect x="2" y="3" width="20" height="14" rx="2"/><path d="M8 21h8M12 17v4"/>',
 "pmo": '<rect x="5" y="4" width="14" height="18" rx="2"/><path d="M9 2h6v4H9z"/><path d="m9 14 2 2 4-4"/>',
 "data": '<ellipse cx="12" cy="5" rx="8" ry="3"/><path d="M4 5v14c0 1.7 3.6 3 8 3s8-1.3 8-3V5"/><path d="M4 12c0 1.7 3.6 3 8 3s8-1.3 8-3"/>',
 "search": '<circle cx="11" cy="11" r="7"/><path d="m21 21-4.3-4.3"/>',
 "key": '<circle cx="7.5" cy="15.5" r="4.5"/><path d="m10.7 12.3 9.3-9.3M17 6l3 3M14 9l2 2"/>',
 "chart": '<path d="M3 3v18h18"/><path d="M8 17v-5M13 17V8M18 17v-9"/>',
 "megaphone": '<path d="M3 11v2a1 1 0 0 0 1 1h2l5 4V6L6 10H4a1 1 0 0 0-1 1z"/><path d="M15 9a4 4 0 0 1 0 6M18 6a8 8 0 0 1 0 12"/>',
 "people": '<circle cx="9" cy="8" r="4"/><path d="M2 21c0-4 3-6 7-6s7 2 7 6"/><path d="M16 4a4 4 0 0 1 0 8M22 21c0-3-1.5-5-4-5.7"/>',
 "shield": '<path d="M12 2 4 5v6c0 5 3.4 9.4 8 11 4.6-1.6 8-6 8-11V5z"/><path d="m9 12 2 2 4-4"/>',
 "calendar": '<rect x="3" y="4" width="18" height="18" rx="2"/><path d="M16 2v4M8 2v4M3 10h18"/>',
 "sprout": '<path d="M12 22V12"/><path d="M12 12C12 7 8 4 3 4c0 5 4 8 9 8z"/><path d="M12 14c0-4 3-7 9-7 0 5-4 7-9 7z"/>',
 "mail": '<rect x="2" y="4" width="20" height="16" rx="2"/><path d="m22 6-10 7L2 6"/>',
 "linkedin": '<rect x="2" y="2" width="20" height="20" rx="3"/><path d="M7 10v7M7 7v.01M11 17v-4a2 2 0 0 1 4 0v4M11 10v7"/>',
 "award": '<circle cx="12" cy="8" r="6"/><path d="M8.5 13 7 22l5-3 5 3-1.5-9"/>',
 "chat": '<path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/>',
 "news": '<path d="M4 4h13v16H6a2 2 0 0 1-2-2z"/><path d="M17 8h3v10a2 2 0 0 1-2 2"/><path d="M7 8h7M7 12h7M7 16h4"/>',
 "radio": '<rect x="9" y="2" width="6" height="12" rx="3"/><path d="M5 11a7 7 0 0 0 14 0M12 18v4M8 22h8"/>',
 "factory": '<path d="M2 20h20V9l-6 4V9l-6 4V4H4z"/><path d="M7 16h2M12 16h2M17 16h2"/>',
 "bulb": '<path d="M9 18h6M10 22h4"/><path d="M12 2a7 7 0 0 0-4 12.7V16h8v-1.3A7 7 0 0 0 12 2z"/>',
 "pin": '<path d="M12 22s7-6.2 7-12a7 7 0 0 0-14 0c0 5.8 7 12 7 12z"/><circle cx="12" cy="10" r="2.5"/>',
}
def icon(name, cls="ico"):
    return (f'<span class="{cls}" aria-hidden="true"><svg viewBox="0 0 24 24" width="24" height="24" fill="none" '
            f'stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">{_IC[name]}</svg></span>')
def ic(name):
    return (f'<svg class="i" aria-hidden="true" viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" '
            f'stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">{_IC[name]}</svg>')
SERVICE_ICONS = ["search", "key", "chart", "megaphone", "people", "shield", "calendar"]
MENTORING_LINKS = {"Emprendamos Asturias · Red Araña e INCYDE": "https://emprendamosasturias.wordpress.com/"}
MENTORING_ICONS = ["sprout", "pin", "pin", "pin", "people", "chat", "award"]

# ---------------------------------------------------------------- Páginas

def p_home():
    pillars = f"""
<div class="grid g3">
  <article class="card pillar">
    {icon("digital")}
    <span class="tag">Transformación digital</span>
    <h3>Tecnología que la empresa entiende y usa</h3>
    <ul><li>Diagnóstico y plan priorizado</li><li>Kit Digital, Acelera Pyme y programas públicos</li><li>Formación de equipos y dirección</li></ul>
  </article>
  <article class="card pillar">
    {icon("pmo")}
    <span class="tag">Gestión de proyectos · PMO</span>
    <h3>Proyectos que llegan a término</h3>
    <ul><li>Oficina de proyectos (PMO)</li><li>Cuadros de mando</li><li>Coordinación de equipos grandes</li></ul>
  </article>
  <article class="card pillar">
    {icon("data")}
    <span class="tag">Gobernanza del dato e IA</span>
    <h3>Datos con dueño, calidad y propósito</h3>
    <ul><li>Propiedad de cuentas y accesos</li><li>Medición fiable para decidir</li><li>Uso responsable de la IA</li></ul>
  </article>
</div>"""
    def org_li(o):
        f = LOGOS.get(o)
        if f and os.path.exists(os.path.join(SRC, "assets", "logos", f)):
            return f'<li class="logo"><img src="/assets/logos/{f}" alt="{esc(o)}" loading="lazy"></li>'
        return f'<li class="txt">{esc(o)}</li>'
    orgs = "".join(org_li(o) for o in ORGS_HOME)
    services = "".join(
        f'<article class="card service">{icon(i)}<h3>{esc(t)}</h3><p class="what">{esc(w)}</p></article>'
        for (t, w, o), i in zip(SERVICES[:3], SERVICE_ICONS))
    body = f"""
<section class="hero">
  <div class="wrap">
    <div>
      <p class="eyebrow">Consultora independiente · Gijón, Asturias</p>
      <h1>Ordeno lo digital de tu empresa para que puedas decidir con datos.</h1>
      <p class="lead hand">Soy Olga Gutiérrez. Transformación digital, gestión de proyectos y gobernanza del dato para pymes e instituciones, con más de 25 años de oficio.</p>
      <div class="btns">
        <a class="btn primary" href="/contacto/#dolor">Cuéntame tu mayor dolor de cabeza</a>
        <a class="btn" href="/servicios/">Ver servicios</a>
      </div>
    </div>
    <aside class="hero-card" aria-label="Algunas cifras">
      <img class="photo" src="/assets/olga-gutierrez.jpg" width="120" height="120" alt="Olga Gutiérrez González" style="margin-bottom:16px">
      <h2>Trayectoria en cifras</h2>
      <ul>
        <li><span class="n">25+</span><span class="t">años de experiencia en operaciones, calidad, marketing y transformación digital</span></li>
        <li><span class="n">196</span><span class="t">ediciones de Generación Digital coordinadas desde la PMO (2023-2026)</span></li>
        <li><span class="n">5.932</span><span class="t">personas matriculadas en ese programa para pymes</span></li>
        <li><span class="n">+6.000</span><span class="t">horas de formación impartida</span></li>
      </ul>
    </aside>
  </div>
</section>

<section class="alt">
  <div class="wrap">
    <div class="section-head">
      <p class="eyebrow">En qué trabajo</p>
      <h2>Que la tecnología sirva al negocio</h2>
          </div>
    {pillars}
  </div>
</section>

<section>
  <div class="wrap">
    <div class="section-head">
      <p class="eyebrow">Casos</p>
      <h2>Lo que he hecho, con cifras</h2>
    </div>
    <div class="grid cases">
      <details class="card case-d">
        <summary>
          <div class="fig key"><b>196</b><span>ediciones dirigidas desde la PMO</span></div>
          <div class="sum"><span class="tag">Gestión de proyectos · PMO</span><h3>Generación Digital (Grupo ATU), 2023-2026</h3><span class="more">Ver detalle</span></div>
        </summary>
        <div class="case-body">
          <div class="figs"><div class="fig"><b>5.932</b><span>matriculados</span></div><div class="fig"><b>3.102</b><span>aptos</span></div><div class="fig"><b>+115</b><span>docentes coordinados</span></div></div>
          <div><p>Jefa de proyecto y responsable de la PMO del programa nacional para pymes de EOI y Red.es, además de consultora tecnológica y profesora especialista: 109 ediciones para directivos y 87 para agentes del cambio.</p>
          <ul class="ticks"><li>Planificación, KPIs y justificación técnica ante EOI y Red.es</li><li>Selección, formación y coordinación de más de 115 docentes</li><li>Diagnósticos de madurez digital y hojas de ruta tecnológicas</li><li>Docencia en datos y gobernanza de la información, y en el proyecto práctico de transformación digital</li></ul></div>
        </div>
      </details>
      <details class="card case-d">
        <summary>
          <div class="fig key"><b>7</b><span>comunidades autónomas con programas de digitalización</span></div>
          <div class="sum"><span class="tag">Transformación digital · Consultoría</span><h3>Consultora independiente, desde 2013</h3><span class="more">Ver detalle</span></div>
        </summary>
        <div class="case-body">
          <div class="figs"><div class="fig"><b>+50</b><span>personas emprendedoras y pymes en mentoring</span></div><div class="fig"><b>330 h</b><span>de asesoramiento en Andalucía Emprende (2021)</span></div><div class="fig"><b>2019</b><span>ponente de las oficinas Acelera Pyme</span></div></div>
          <div><p>Consultoría de transformación digital, marketing y calidad para pymes, personas autónomas e instituciones.</p>
          <ul class="ticks"><li>Consultora homologada por la EOI en TIC, marketing y creación de empresas</li><li>Mentora de Gijón Impulsa desde 2016, Andalucía Emprende y Tenerife</li><li>Diseño de planes formativos y proyectos para convocatorias autonómicas y nacionales</li><li>Oficinas Acelera Pyme del COIIAS y de las Cámaras de Gijón y León</li><li>Formación online para el SEXPE con FEVAL (2021-2025) y digitalización del comercio con mentoring 1 a 1 a agentes locales con Extremadura Avante</li><li>Programas de digitalización en Asturias, Andalucía, Extremadura, Canarias, Castilla y León, Cantabria y Madrid</li></ul></div>
        </div>
      </details>
      <details class="card case-d">
        <summary>
          <div class="fig key"><b>2011</b><span>sistema integrado de calidad, prevención y medio ambiente certificado</span></div>
          <div class="sum"><span class="tag">Gobernanza del dato · Calidad</span><h3>Grupo Domingo, 2004-2012</h3><span class="more">Ver detalle</span></div>
        </summary>
        <div class="case-body">
          <div class="figs"><div class="fig"><b>690 h</b><span>de formación interna</span></div></div>
          <div><p>Responsable de marketing, calidad y transformación digital de las empresas del grupo.</p>
          <ul class="ticks"><li>Sistema integrado de calidad, prevención y medio ambiente, certificado en 2011</li><li>Servidor y red local con accesos por usuario (protección de datos)</li><li>Datos de clientes compartidos con ASOCIAS, nacida de ese trabajo en 2011</li><li>Asesora de ambas como consultora independiente desde 2013</li></ul></div>
        </div>
      </details>
      <details class="card case-d">
        <summary>
          <div class="fig key"><b>6</b><span>provincias con la red de ventas a mi cargo: las 4 gallegas, León y Valladolid</span></div>
          <div class="sum"><span class="tag">Operaciones · Dirección comercial</span><h3>ALSA, 2000-2003</h3><span class="more">Ver detalle</span></div>
        </summary>
        <div class="case-body">
          <div class="figs"><div class="fig"><b>11</b><span>puntos de venta</span></div><div class="fig"><b>40</b><span>agentes de venta</span></div></div>
          <div><p>Jefa de tráfico en Asturias y después jefa de ventas en A Coruña, Lugo, Ourense, Pontevedra, León y Valladolid.</p>
          <ul class="ticks"><li>Asignación de conductores y autobuses a concesiones y servicios discrecionales</li><li>Dirección de la red de venta y de su equipo</li><li>Marketing en el punto de venta, adaptado a cada producto y oficina</li></ul></div>
        </div>
      </details>
      <details class="card case-d">
        <summary>
          <div class="fig key"><b>+50</b><span>personas emprendedoras y pymes acompañadas</span></div>
          <div class="sum"><span class="tag">Mentoring</span><h3>Mentora de emprendimiento, desde 2016</h3><span class="more">Ver detalle</span></div>
        </summary>
        <div class="case-body">
          <div class="figs"><div class="fig"><b>2016</b><span>mentora de Gijón Impulsa</span></div></div>
          <div><p>Gijón Impulsa, Andalucía Emprende, Cámara de Tenerife, Extremadura Avante, Emprendamos Asturias y Mentiona.</p>
          <p>{ic("pin")} Asturias · Andalucía · Extremadura · Canarias</p>
        <p><a href="/mentoring/">Ver los programas de mentoring</a></p></div>
        </div>
      </details>
      <a class="card case-d case-cta" href="/contacto/#dolor">
        <div class="fig key"><b>¿El tuyo?</b><span>tu proyecto puede ser el próximo caso</span></div>
        <div class="sum"><span class="tag">Hablemos</span><h3>Cuéntame tu mayor dolor de cabeza</h3><span class="more">Escríbeme</span></div>
      </a>
    </div>
  </div>
</section>

<section class="alt">
  <div class="wrap">
    <div class="section-head">
      <p class="eyebrow">Servicios</p>
      <h2>Para pymes que quieren saber qué tienen, qué funciona y qué sobra</h2>
    </div>
    <div class="grid g3">{services}</div>
    <div class="btns"><a class="btn" href="/servicios/">Ver los siete servicios</a></div>
  </div>
</section>

<section>
  <div class="wrap">
    <div class="section-head">
      <p class="eyebrow">Con quién he trabajado</p>
      <h2>Instituciones, asociaciones, centros de formación y empresas</h2>
    </div>
    <ul class="orgs">{orgs}</ul>
    <p class="muted" style="margin-top:18px">También he trabajado en programas de SEDIA y Red.es. <a href="/charlas/#entidades">Lista completa de entidades</a>.</p>
  </div>
</section>

<section>
  <div class="wrap">
    <div class="callout">
      <div>
        <h2>¿Cuál es tu mayor dolor de cabeza en el trabajo?</h2>
        <p>Cuéntame la tarea que más tiempo te come y cómo la haces ahora. Te respondo yo, gratis, con una propuesta concreta para ese problema.</p>
      </div>
      <div><a class="btn primary" href="/contacto/#dolor">Contármelo ahora</a></div>
    </div>
  </div>
</section>
"""
    return page("/", "Olga Gutiérrez González · Consultora en transformación digital, PMO y gobernanza del dato",
                "Consultora en transformación digital, gestión de proyectos (PMO) y gobernanza del dato para pymes e instituciones en Asturias. Más de 25 años acompañando cada ola digital.",
                body, schema=PERSON)


def p_servicios():
    cards = "".join(
        f'<article class="card service">{icon(i)}<h3>{esc(t)}</h3><p class="what">{esc(w)}</p><p class="out">{ic("award")} {esc(o)}</p></article>'
        for (t, w, o), i in zip(SERVICES, SERVICE_ICONS))
    body = f"""
<section class="page-head">
  <div class="wrap">
    <p class="eyebrow">Servicios</p>
    <h1>Consultoría digital para pymes</h1>
    <p class="lead">Muchas pymes tienen sus herramientas repartidas entre varias cuentas, contraseñas compartidas por correo, publicidad que nadie sabe si trae clientes y un proveedor web sin contrato. Mi trabajo es poner orden: propiedad, accesos, medición, cumplimiento y decisiones basadas en datos.</p>
  </div>
</section>
<section style="padding-top:20px">
  <div class="wrap">
    <div class="grid g3">{cards}</div>
  </div>
</section>
<section class="alt">
  <div class="wrap grid g2">
    <div>
      <h2>Cómo trabajo</h2>
      <ol>
        <li><b>Escucho primero.</b> Una pregunta concreta, como «¿qué te llevó más tiempo hoy?», dice más que un cuestionario largo.</li>
        <li><b>Hago inventario.</b> Qué herramientas hay, de quién son, quién accede y qué se mide.</li>
        <li><b>Priorizo.</b> Un plan corto, con lo urgente primero y el coste de cada paso.</li>
        <li><b>Explico en lenguaje sencillo.</b> Informes que la dirección entiende sin ser técnica.</li>
        <li><b>Acompaño la puesta en marcha</b> y coordino a los proveedores.</li>
      </ol>
    </div>
    <div>
      <h2>Para quién</h2>
      <p>Pymes industriales, comercios, despachos y talleres; asociaciones empresariales; centros de formación y administraciones que impulsan la digitalización de su tejido empresarial.</p>
      <p>Trabajo desde Gijón, en Asturias, y en remoto para toda España.</p>
      <div class="btns"><a class="btn primary" href="/contacto/">Hablemos</a></div>
    </div>
  </div>
</section>
"""
    return page("/servicios/", "Servicios de consultoría digital para pymes",
                "Auditoría digital exprés, orden en cuentas y accesos, medición, revisión de la inversión en publicidad, interlocución con proveedores, privacidad web y acompañamiento mensual para pymes en Asturias.",
                body)


def p_mentoring():
    items = "".join(
        f'<li><p class="when">{esc(when)}</p><h3>{ic(i)} {esc(org)}</h3><p>{esc(what)}</p><p class="muted">{esc(out)}</p>'
        + (f'<p><a href="{MENTORING_LINKS[org]}" target="_blank" rel="noopener">Ver la web del proyecto</a></p>' if org in MENTORING_LINKS else "")
        + '</li>'
        for (org, when, what, out), i in zip(MENTORING, MENTORING_ICONS))
    body = f"""
<section class="page-head">
  <div class="wrap">
    <p class="eyebrow">Mentoring</p>
    <h1>Acompañar a quien emprende</h1>
    <p class="lead">Desde 2016 acompaño a personas emprendedoras y a pequeñas empresas en programas públicos de Asturias, Andalucía, Extremadura y Canarias. Más de 50 personas emprendedoras y pymes acompañadas en mentoring individual, desde la idea hasta la validación con clientes, y programas grupales con Gijón Impulsa, Mentiona, FEDA, ASATA y Generación Digital.</p>
    <p class="msg" style="font-style:italic;color:var(--brand);font-size:1.1rem;max-width:62ch">Las preguntas son difíciles de responder, a veces. Pero más difícil es saber hacer las preguntas correctas.</p>
  </div>
</section>
<section style="padding-top:10px">
  <div class="wrap grid g2" style="align-items:start">
    <ol class="timeline">{items}</ol>
    <div>
      <div class="card">
        <h2>Cómo acompaño</h2>
        <ol>
          <li><b>Una sola pregunta para empezar:</b> qué te está costando más ahora mismo.</li>
          <li><b>Fase de diseño:</b> definir el producto mínimo viable, el cliente y el modelo de negocio.</li>
          <li><b>Fase de validación:</b> probar con clientes reales y medir.</li>
          <li><b>Informe final</b> con una recomendación clara: seguir, ajustar o parar.</li>
        </ol>
      </div>
      <div class="card" style="margin-top:20px">
        <h2>Acreditaciones y homologaciones</h2>
        <p>Mentora organizacional acreditada por la Red de Mentoring de España (programa «Mujeres con S», 2022), mentora acreditada de Gijón Impulsa desde 2016, consultora homologada por la Escuela de Organización Industrial (EOI) en TIC, marketing y creación de empresas y experta homologada en el listado de consultores de la Cámara de Comercio.</p>
      </div>
      <div class="btns"><a class="btn primary" href="/contacto/">Quiero una mentoría</a></div>
    </div>
  </div>
</section>
"""
    return page("/mentoring/", "Mentoring para personas emprendedoras",
                "Mentora acreditada de Gijón Impulsa desde 2016 y de la Red de Mentoring de España. Más de 50 personas emprendedoras y pymes acompañadas en Gijón Impulsa, Andalucía Emprende, Cámara de Tenerife, Extremadura Avante, Emprendamos Asturias y Mentiona.",
                body)


def p_sobre():
    body = """
<section class="page-head">
  <div class="wrap">
    <p class="eyebrow">Sobre mí</p>
    <h1>25 años acompañando cada ola digital</h1>
    <p class="lead">No llegué a la tecnología con la inteligencia artificial. Empecé implantando sistemas en la operativa de una empresa de transporte en el año 2000 y desde entonces he vivido cada cambio desde dentro: la calidad y los primeros sistemas de gestión, la web 2.0 y las redes sociales, la digitalización de las pymes y, ahora, el dato y la IA.</p>
  </div>
</section>
<section style="padding-top:20px">
  <div class="wrap grid g2" style="align-items:start">
    <ol class="timeline">
      <li>
        <p class="when">2000 – 2012</p>
        <h3>Operaciones, calidad y primeros sistemas</h3>
        <ul>
          <li><b>ALSA Grupo (2000-2003):</b> jefa de tráfico en las estaciones de Oviedo y Avilés y jefa de ventas de 11 puntos de venta con 40 agentes en 6 provincias: A Coruña, Lugo, Ourense, Pontevedra, León y Valladolid.</li>
          <li><b>Grupo Domingo (2004-2012):</b> responsable de marketing y comunicación, transformación digital, atención al cliente, calidad y prevención de riesgos. Red de ventas en Gijón, protocolos comerciales, plan de medios, servidor y red local con niveles de acceso por usuario, sistema integrado de gestión certificado en 2011, cuadro de mando estratégico y 690 horas de formación interna.</li>
          <li><b>ASOCIAS (2011):</b> la Asociación de Inmobiliarias de Asturias nació en 2011 del trabajo en equipo que impulsé desde la agencia, con datos de clientes y productos compartidos entre las inmobiliarias asociadas.</li>
        </ul>
      </li>
      <li>
        <p class="when">2013 – 2019</p>
        <h3>Web 2.0 y redes sociales</h3>
        <ul>
          <li><b>Consultora independiente desde 2013:</b> seguí asesorando a Agencia Domingo y a ASOCIAS.</li>
          <li>Marca personal @olguigu, los proyectos Social Mas y el blog Social House Manager.</li>
          <li>Social media manager de Punto Mom (primera edición) y de Blogever.</li>
          <li>Comunicación y difusión de <a href="https://www.startupgrind.com/asturias/" target="_blank" rel="noopener">Startup Grind Asturias</a>, <a href="https://www.ted.com/tedx/events/17896" target="_blank" rel="noopener">TEDxGijón</a> (2013–2019), <a href="https://www.ted.com/tedx/events/19533" target="_blank" rel="noopener">TEDxGijón Youth</a> y <a href="https://www.ted.com/tedx/events/20382" target="_blank" rel="noopener">TEDxAvilésWomen</a>, y participación en Agile Open Spain 2015.</li>
          <li>Máster en Social Media Management y evaluadora EFQM (2013).</li>
        </ul>
      </li>
      <li>
        <p class="when">2016 – 2022</p>
        <h3>Transformación digital de pymes</h3>
        <ul>
          <li>Mentora acreditada de Gijón Impulsa desde 2016 (Incentivo Lean) y mentora en Emprendamos Asturias, Andalucía Emprende y la Cámara de Comercio de Tenerife. <a href="/mentoring/">Ver mentoring</a>.</li>
          <li>Consultora y docente en Dicampus y Talento Corporativo desde 2017.</li>
          <li>Acelera Pyme y Oficina de Transformación Digital de COIIAS (2019-2022); consultora homologada por EOI.</li>
          <li>Acompañamiento a la periodista Carmen Osorio en su reinvención profesional (2022-2023).</li>
        </ul>
        <p class="msg">La tecnología es una herramienta; el reto es la cultura de la organización.</p>
      </li>
      <li>
        <p class="when">2023 – hoy</p>
        <h3>Dato, gobernanza e inteligencia artificial</h3>
        <ul>
          <li><b>Grupo ATU (2023-2026):</b> jefa de proyecto y responsable de la PMO de Generación Digital: 196 ediciones, 5.932 personas matriculadas y más de 115 docentes coordinados.</li>
          <li><b>Desde 2026, de nuevo consultora independiente:</b> transformación digital, PMO y gobernanza del dato para pymes e instituciones.</li>
          <li>Consultoría digital y de gobernanza del dato para pymes industriales.</li>
          <li>Serie de artículos «Gobernanza Real» en LinkedIn.</li>
          <li>Formación continua en Big Data, Machine Learning, ciberseguridad e IA.</li>
        </ul>
      </li>
    </ol>
    <div>
      <img src="/assets/olga-gutierrez.jpg" width="240" height="240" alt="Olga Gutiérrez González" style="border-radius:18px;margin-bottom:24px">
      <h2>Formación</h2>
      <ul class="creds">
        <li><b>MBA en Dirección de IT (CTO)</b><span>TECH · 2022 · 1.500 h</span></li>
        <li><b>Diplomada en Ciencias Empresariales</b><span>Universidad de Oviedo · 1999/2000 · con correspondencia MECES</span></li>
        <li><b>Máster en Social Media Management</b><span>Cámara de Comercio de Gijón · 2013 · 378 h</span></li>
        <li><b>Curso Superior de Big Data</b><span>Deusto Formación – Universidad de Salamanca · 2025 · 200 h</span></li>
        <li><b>Curso Superior de Machine Learning</b><span>2026 · 350 h</span></li>
        <li><b>Microcredenciales de la Universidad de Oviedo</b><span>IA y educación · Ciberseguridad y gestión del riesgo · Sistemas seguros y rol CISO · Python para ciencia de datos y ML</span></li>
        <li><b>Auditora interna de sistemas de gestión de la calidad ISO 9001:2015</b><span>2024 · 55 h</span></li>
        <li><b>Técnico Superior en Prevención de Riesgos Laborales</b><span>Tres especialidades · 2008-2010 · 1.100 h</span></li>
        <li><b>Mentora organizacional acreditada</b><span>Red de Mentoring de España · 2022</span></li>
        <li><b>Habilitación docente SSCE0110</b><span>2018 · 380 h</span></li>
      </ul>
      <div class="btns"><a class="btn" href="https://www.linkedin.com/in/olgagutierrez/" target="_blank" rel="me noopener">Ver perfil en LinkedIn</a></div>
    </div>
  </div>
</section>
"""
    return page("/sobre-mi/", "Sobre mí: trayectoria y formación",
                "Trayectoria de Olga Gutiérrez González por etapas tecnológicas: ALSA, Grupo Domingo, transformación digital de pymes y PMO de Generación Digital. MBA en Dirección de IT.",
                body, schema=PERSON)


ALL_LOGOS = {  # nombre en la lista completa -> logotipo
    "Ayuntamiento de Gijón / Gijón Impulsa (CMESA)": "gijon-impulsa.webp", "Cámara de Comercio de Gijón": "camara-gijon.webp",
    "Andalucía Emprende": "andalucia-emprende.webp", "IAAP – Instituto Asturiano de Administración Pública": "iaap.webp",
    "EOI": "eoi.webp", "FEVAL Gestión de Servicios (encargos del SEXPE)": "feval.webp", "Extremadura Avante": "extremadura-avante.webp",
    "IMFE · Ayuntamiento de Málaga": "imfe.webp", "CyL Digital": "cyl-digital.webp", "Agencia Andaluza de la Energía": "aae.webp",
    "Andalucía Lab": "andalucia-lab.webp", "Oviedo Emprende": "oviedo-emprende.webp",
    "Centro de Empresas Valnalón (Langreo)": "valnalon.webp", "Centro de Empresas Sodeco Nalón": "sodeco.webp",
    "Centro de Empresas La Curtidora (Avilés)": "curtidora.webp",
    "COIIAS – Colegio Oficial de Ingenieros Industriales del Principado de Asturias": "coiias.webp",
    "FADE – Federación Asturiana de Empresarios": "fade.webp", "ASOCIAS": "asocias.webp", "La Unión de Inmobiliarias": "union-inmobiliarias.webp",
    "Grupo ATU": "atu.webp", "Dicampus": "dicampus.webp", "Talento Corporativo": "talento-corporativo.webp",
    "ALSA Grupo": "alsa.webp", "Dock d_space": "dock.webp", "Agencia Domingo": "agencia-domingo.webp",
    "Startup Grind Asturias": "startup-grind.webp", "TEDxGijón": "tedx-gijon.webp", "TEDxGijón Youth": "tedx-youth-gijon.webp",
    "TEDxAvilésWomen": "tedx-aviles-women.webp", "Emprendamos Asturias (Red Araña / INCYDE)": "emprendamos.webp",
    "Escuela de Mentoring": "escuela-mentoring.webp", "IFEF · Ayuntamiento de Cádiz": "ifef.webp",
    "Asturias Emprende · Principado de Asturias": "asturias-emprende.webp",
    "Centro de Innovación y Economía en Igualdad (antes Escuela de Emprendedoras)": "ciei.webp", "NTFOR": "ntfor.webp", "CESUGA": "cesuga.webp",
    "Cámara de Comercio de Oviedo": "camara-oviedo.webp", "CECOEC": "cecoec.webp", "ASATA": "asata.webp", "Mentiona": "mentiona.webp",
}


def all_li(o):
    f = ALL_LOGOS.get(o)
    if f and os.path.exists(os.path.join(SRC, "assets", "logos", f)):
        return f'<li class="with-logo"><img src="/assets/logos/{f}" alt="" loading="lazy">{esc(o)}</li>'
    return f"<li>{esc(o)}</li>"


def p_charlas():
    vids = "".join(
        f'''<article class="video">
  <div class="frame" data-yt="{vid}"><span class="series">{esc(series)}</span><button class="play" type="button" aria-label="Reproducir: {esc(t)}"></button></div>
  <div class="body"><h3>{esc(t)}</h3><a class="yt" href="https://www.youtube.com/watch?v={vid}" target="_blank" rel="noopener">Ver en YouTube</a></div>
</article>''' for vid, t, series in VIDEOS)
    ents = "".join(
        f'<div><h3>{esc(cat)}</h3><ul class="orgs">{"".join(all_li(o) for o in items)}</ul></div>'
        for cat, items in ORGS_ALL.items())
    body = f"""
<section class="page-head">
  <div class="wrap">
    <p class="eyebrow">Charlas y formación</p>
    <h1>Formar para transformar</h1>
    <p class="lead">Más de 6.000 horas de formación impartida a personas directivas, equipos de pymes, personas desempleadas y docentes. Aquí tienes una selección de charlas, webinars y píldoras tecnológicas.</p>
  </div>
</section>
<section style="padding-top:10px">
  <div class="wrap">
    <p class="note">Los vídeos se cargan desde YouTube solo cuando pulsas el botón de reproducir. Hasta entonces esta página no conecta con YouTube.</p>
    <div class="videos" style="margin-top:22px">{vids}</div>
  </div>
</section>
<section style="padding-top:0">
  <div class="wrap">
    <article class="card" style="display:flex;gap:20px;align-items:center;flex-wrap:wrap">
      {icon("megaphone")}
      <div style="flex:1;min-width:240px">
        <p class="eyebrow" style="margin:0">Generación Digital · Grupo ATU</p>
        <h2 style="margin:.2em 0">Webinarios para pymes</h2>
        <p style="margin:0">Muchos de los webinarios del programa Generación Digital, que dirigí desde la PMO entre 2023 y 2026, están publicados en el canal de YouTube del programa.</p>
      </div>
      <a class="btn" href="https://www.youtube.com/@atuGeneraci%C3%B3nDigital" target="_blank" rel="noopener">Ver el canal en YouTube</a>
    </article>
  </div>
</section>
<section class="alt" id="entidades">
  <div class="wrap">
    <div class="section-head"><h2>Entidades con las que he trabajado</h2></div>
    <div class="grid g2">{ents}</div>
    <p class="muted" style="margin-top:20px">También he colaborado en programas de SEDIA y Red.es, la Oficina de Transformación Digital de Asturias (COIIAS) y el curso online gratuito «Transformación digital y nuevos modelos de negocio» del COIIAS (ediciones <a href="https://formacion.coiias.es/course/view.php?id=4" target="_blank" rel="noopener">2021-2023</a> y <a href="https://formacion.coiias.es/course/view.php?id=100" target="_blank" rel="noopener">2023-2025</a>).</p>
  </div>
</section>
"""
    return page("/charlas/", "Charlas y formación en transformación digital",
                "Vídeos de charlas, webinars y píldoras tecnológicas de Olga Gutiérrez sobre transformación digital, firma electrónica, factura electrónica, marketing digital y trabajo colaborativo.",
                body)


def p_prensa():
    body = """
<section class="page-head">
  <div class="wrap">
    <p class="eyebrow">Prensa</p>
    <h1>Entrevistas y apariciones en medios</h1>
  </div>
</section>
<section style="padding-top:10px">
  <div class="wrap prose">
    <ul class="press">
      <li id="el-comercio">
        <p class="src">El Comercio · 18 de marzo de 2026</p>
        <h3>Webinar con El Comercio: oportunidades de negocio para pymes y autónomos en la digitalización del sector servicios</h3>
        <p>Webinar del programa Generación Digital, coordinado y presentado por el diario El Comercio, con Marisa González, directora de Grupo ATU Asturias, y conmigo como coordinadora docente del programa.</p>
        <p><a href="https://atugeneraciondigital.es/noticia-directivos/reserva-la-fecha%F0%9F%97%93%EF%B8%8F-%F0%9F%91%89-webinar-con-el-comercio-oportunidades-de-negocio-para-pymes-y-autonomos-en-la-digitalizacion-del-sector-servicios/" target="_blank" rel="noopener">Ver la presentación del webinar</a> · <a href="https://www.youtube.com/watch?v=18dUCkxQdAo" target="_blank" rel="noopener">Ver la grabación</a></p>
      </li>
      <li id="conecta-industria">
        <p class="src">Conecta Industria · 9 de diciembre de 2019</p>
        <h3>Olga Gutiérrez, consultora de marketing y transformación digital</h3>
        <p>Entrevista en la sección «Mujer en la industria».</p>
        <p><a href="https://www.conectaindustria.es/mujer_en_la_industria/000510/olga-gutierrez-consultora-de-marketing-y-transformacion-digital" target="_blank" rel="noopener">Leer la entrevista</a></p>
      </li>
      <li id="radio">
        <p class="src">RTPA · La Buena Tarde · octubre de 2019</p>
        <h3>Intervenciones en radio</h3>
        <p><b>Fake news (30 de octubre de 2019).</b> ¿Qué son las noticias falsas? ¿Cómo aprender a detectarlas y comprobar si son verdad? <a href="http://rtpavod.shooowit.net/audios/2019/10/20191030LBT_4.mp3" target="_blank" rel="noopener">Escuchar el audio</a></p>
        <p><b>Fortnite (16 de octubre de 2019).</b> Por qué juegan mis hijos a Fortnite y qué conviene saber como familia. <a href="http://rtpavod.shooowit.net/audios/2019/10/20191016LBT_4.mp3" target="_blank" rel="noopener">Escuchar el audio</a></p>
      </li>
      <li id="ciberacoso">
        <p class="src">La Nueva España, edición Cuencas · 6 de octubre de 2017</p>
        <h3>La educación es la clave para prevenir el ciberacoso, aseguran los expertos</h3>
        <p>Las jornadas sobre juventud y tecnología de Langreo inciden en el papel de las familias y en la dificultad de controlar medios en constante cambio.</p>
        <p><a href="https://www.lne.es/cuencas/2017/10/06/educacion-clave-prevenir-ciberacoso-aseguran-19198679.html" target="_blank" rel="noopener">Leer la noticia</a></p>
      </li>
      <li id="i-sen">
        <p class="src">La Nueva España, edición Gijón · 27 de marzo de 2017</p>
        <h3>Una aplicación para detectar el bullying, la innovación más social</h3>
        <p>El proyecto I-Sen, del que formé parte, ganó el Gijón Socialweekend, un evento que desarrolla ideas con la premisa del beneficio común.</p>
        <p><a href="https://www.lne.es/gijon/2017/03/27/aplicacion-detectar-bullying-innovacion-social-19354241.html" target="_blank" rel="noopener">Leer la noticia</a> · <a href="https://www.youtube.com/watch?v=oXhim9Z1LzM" target="_blank" rel="noopener">Ver el vídeo del proyecto</a></p>
      </li>
      <li id="sintetia">
        <p class="src">Sintetia · 12 de mayo de 2014</p>
        <h3>Andy Stalman: «Una marca es lo que eres a partir de lo que creas, de cómo lo vives y cómo lo comunicas»</h3>
        <p>Entrevista sobre su libro <i>Brand Off On</i>, que preparé junto a Javier García, editor de Sintetia.</p>
        <p><a href="https://www.sintetia.com/andy-stalman-una-marca-es-lo-que-eres-a-partir-de-lo-que-creas-de-como-lo-vives-y-como-lo-comunicas/" target="_blank" rel="noopener">Leer la entrevista</a></p>
      </li>
    </ul>
  </div>
</section>
<section class="alt" id="webinarios">
  <div class="wrap">
    <div class="section-head">
      <p class="eyebrow">Webinarios en directo</p>
      <h2>«Pyme o autónomo: o te digitalizas o desapareces»</h2>
      <p>Directos del programa Generación Digital (Grupo ATU), de marzo a mayo de 2026, sector por sector.</p>
    </div>
    <div class="grid webinars">
__WEBINARS__
    </div>
    <p style="margin-top:22px"><a class="btn" href="https://www.youtube.com/@atuGeneraci%C3%B3nDigital/streams" target="_blank" rel="noopener">Todos los directos en YouTube</a></p>
  </div>
</section>
"""
    PRESS_ICONS = {"el-comercio": "news", "conecta-industria": "factory", "radio": "radio",
                   "ciberacoso": "shield", "i-sen": "bulb", "sintetia": "chat"}
    for k, v in PRESS_ICONS.items():
        body = body.replace(f'<li id="{k}">', f'<li id="{k}">{icon(v)}<div>', 1)
    body = re.sub(r'(<li id="[a-z0-9-]+">.*?)(\n      </li>)', r'\1</div>\2', body, flags=re.S)
    WEBINARS = [  # (id, fecha, sector, icono) — más reciente primero
        ("gzlq__Zm7b8", "28 de mayo de 2026", "Servicios", "people"),
        ("ofGetvenjHE", "21 de mayo de 2026", "Servicios", "people"),
        ("Q55g-fHTjSo", "7 de mayo de 2026", "Agroalimentario", "sprout"),
        ("yw1WIPMoNDU", "23 de abril de 2026", "Comercio y consumo", "chart"),
        ("-d-yx9WO2_w", "16 de abril de 2026", "Industria manufacturera", "factory"),
        ("Gu8BGAp6snY", "9 de abril de 2026", "Agroalimentario", "sprout"),
        ("1LjC3hs0qg8", "24 de marzo de 2026", "Industria manufacturera", "factory"),
        ("18dUCkxQdAo", "18 de marzo de 2026", "Servicios · con El Comercio", "people"),
        ("Lb0GSwDxNuQ", "11 de marzo de 2026", "Comercio y consumo", "chart"),
    ]
    cards = "\n".join(
        f'      <a class="card webinar" href="https://www.youtube.com/watch?v={vid}" target="_blank" rel="noopener">'
        f'{icon(ico)}<span class="w-date">{fecha}</span><b>{sector}</b><span class="more">Ver el directo</span></a>'
        for vid, fecha, sector, ico in WEBINARS)
    body = body.replace("__WEBINARS__", cards)
    return page("/prensa/", "Prensa: entrevistas y apariciones",
                "Entrevistas, apariciones en medios y webinarios en directo de Olga Gutiérrez: El Comercio, Conecta Industria, RTPA, La Nueva España y Generación Digital.",
                body)


def p_herramientas():
    tools = [
        ("ok", "Disponible", "Herramientas de IA y RGPD para pymes", "/herramientas-ia/",
         "Más de 60 herramientas de inteligencia artificial: para qué sirve cada una en una pequeña empresa, cuánto cuesta, si cumple el RGPD y vídeos explicativos."),
        ("ok", "Versión de prueba", "Seudonimizar un archivo antes de usar una IA", "/anonimizar/",
         "Sustituye nombres, correos, teléfonos y otros datos personales de un CSV por códigos antes de subirlo a una IA. Funciona en tu navegador: el archivo no sale de tu ordenador."),
        ("", "En preparación", "Plantilla «Herramientas, propietario y accesos»", None,
         "Hoja de cálculo para saber qué herramientas usa tu empresa, de quién es cada cuenta y quién tiene acceso."),
        ("", "En preparación", "Checklist «¿Mide tu web los contactos?»", None,
         "Diez comprobaciones para saber si tu web registra formularios, llamadas y correos."),
        ("", "En preparación", "Checklist de seguridad de cuentas", None,
         "Contraseñas, verificación en dos pasos y cuentas de personas que ya no trabajan contigo."),
        ("", "En preparación", "Guion de reunión con tu proveedor web", None,
         "Las preguntas que conviene hacer sobre mantenimiento, copias de seguridad y propiedad de la web."),
        ("", "En preparación", "Calculadora del coste por contacto", None,
         "Cuánto te cuesta de verdad cada contacto que llega por publicidad en Google Ads."),
        ("", "En preparación", "Glosario «Qué es cada herramienta»", None,
         "Analytics, Tag Manager, Search Console, Ads… explicado en lenguaje sencillo."),
    ]
    cards = "".join(
        f'<article class="card tool"><span class="state {cls}">{esc(st)}</span><h3 style="padding-right:110px">{esc(t)}</h3><p>{esc(d)}</p>'
        + (f'<p><a class="btn" href="{href}">Abrir</a></p>' if href else "") + "</article>"
        for cls, st, t, href, d in tools)
    body = f"""
<section class="page-head">
  <div class="wrap">
    <p class="eyebrow">Caja de herramientas para pymes</p>
    <h1>Herramientas gratuitas para ordenar lo digital</h1>
    <p class="lead">Plantillas, checklists y aplicaciones sencillas que puedes usar en tu propio ordenador. Las aplicaciones funcionan en el navegador y tus archivos no se envían a ningún servidor.</p>
  </div>
</section>
<section style="padding-top:10px">
  <div class="wrap"><div class="grid g2">{cards}</div></div>
</section>
"""
    return page("/herramientas/", "Caja de herramientas para pymes",
                "Herramientas gratuitas para pymes: tabla de herramientas de IA y RGPD, plantillas y checklists de cuentas, accesos y medición, y aplicaciones que funcionan en local.",
                body)


def p_contacto():
    mode = "endpoint" if FORM_ENDPOINT else "mailto"
    action = FORM_ENDPOINT or f"mailto:{EMAIL}"
    body = f"""
<section class="page-head">
  <div class="wrap">
    <p class="eyebrow">Contacto</p>
    <h1>Hablemos</h1>
    <p class="lead">Escríbeme a <a href="mailto:{EMAIL}">{EMAIL}</a> o por <a href="{LINKEDIN}" target="_blank" rel="me noopener">LinkedIn</a>. Respondo personalmente.</p>
  </div>
</section>
<section id="dolor" class="alt">
  <div class="wrap grid g2" style="align-items:start">
    <div>
      <p class="eyebrow">Gratis · una pregunta</p>
      <h2>¿Cuál es tu mayor dolor de cabeza en el trabajo?</h2>
      <p>Cuéntame <b>una sola</b> tarea que te come tiempo y cómo la haces ahora, paso a paso. Te respondo yo, con apoyo de herramientas de IA pero nunca de forma automática, con una propuesta concreta: qué se puede organizar, qué se puede automatizar y por dónde empezar.</p>
      <p class="muted">Respondo a un número limitado de consultas cada semana, por orden de llegada.</p>
      <p class="warn">No incluyas datos personales de otras personas (clientes, empleados, proveedores). Describe la tarea, no a quién afecta.</p>
    </div>
    <form class="form card" id="form-dolor" data-mode="{mode}" action="{esc(action)}" method="post">
      <div class="row">
        <div><label for="f-nombre">Nombre</label><input type="text" id="f-nombre" name="nombre" autocomplete="given-name" required></div>
        <div><label for="f-correo">Correo electrónico</label><input type="email" id="f-correo" name="correo" autocomplete="email" required></div>
      </div>
      <div class="row">
        <div><label for="f-sector">Sector</label><input type="text" id="f-sector" name="sector" placeholder="Taller, comercio, despacho…"></div>
        <div><label for="f-tam">Tamaño de la empresa</label>
          <select id="f-tam" name="tamano"><option value="">Elige</option><option>Solo yo</option><option>2 a 9 personas</option><option>10 a 49 personas</option><option>50 a 249 personas</option><option>Más de 250</option></select></div>
      </div>
      <div><label for="f-tarea">¿Qué tarea te come más tiempo?</label><textarea id="f-tarea" name="tarea" required></textarea></div>
      <div><label for="f-como">¿Cómo la haces ahora, paso a paso? <span class="hint">(qué programas usas, quién interviene, cuánto tarda)</span></label><textarea id="f-como" name="como" required></textarea></div>
      <label class="consent"><input type="checkbox" name="consentimiento" required> He leído la <a href="/privacidad/" target="_blank">política de privacidad</a> y acepto que Olga Gutiérrez trate estos datos solo para responder a mi consulta.</label>
      <div><button class="btn primary" type="submit">Enviar mi consulta</button></div>
      <p class="muted" id="form-msg" role="status" style="margin:0;font-size:.88rem">{"Al enviar se abrirá tu programa de correo con el mensaje preparado; solo tienes que pulsar Enviar." if mode == "mailto" else ""}</p>
    </form>
  </div>
</section>
"""
    return page("/contacto/", "Contacto y consulta gratuita",
                "Contacta con Olga Gutiérrez González o cuéntale tu mayor dolor de cabeza en el trabajo y recibe gratis una propuesta concreta.",
                body)


def p_privacidad():
    body = f"""
<section class="page-head"><div class="wrap"><h1>Política de privacidad</h1></div></section>
<section style="padding-top:0"><div class="wrap prose">
<h2>Responsable</h2>
<p>Olga Gutiérrez González. Correo: <a href="mailto:{EMAIL}">{EMAIL}</a>.</p>
<h2>Qué datos trato y para qué</h2>
<p>Solo los que me envías por correo o con el formulario «¿Cuál es tu mayor dolor de cabeza?»: nombre, correo electrónico, sector, tamaño de la empresa y la descripción de tu consulta. Los uso únicamente para responderte.</p>
<h2>Base legal</h2>
<p>Tu consentimiento, que das al marcar la casilla del formulario o al escribirme. Puedes retirarlo cuando quieras.</p>
<h2>Cuánto tiempo los conservo</h2>
<p>Hasta responder a tu consulta y, como máximo, doce meses después de la última comunicación, salvo que iniciemos una relación profesional. Pasado ese plazo los borro.</p>
<h2>Con quién los comparto</h2>
<p>Con nadie. Los mensajes llegan a mi buzón de correo profesional (Google Workspace). Si uso herramientas de IA para preparar la respuesta, quito antes cualquier dato que te identifique.</p>
<h2>Tus derechos</h2>
<p>Puedes pedir acceso, rectificación, supresión, oposición, limitación y portabilidad escribiendo a <a href="mailto:{EMAIL}">{EMAIL}</a>. Si crees que no he atendido bien tu solicitud, puedes reclamar ante la Agencia Española de Protección de Datos (<a href="https://www.aepd.es" target="_blank" rel="noopener">aepd.es</a>).</p>
<h2>Cookies</h2>
<p>Esta web no usa cookies ni herramientas de analítica o publicidad. Los vídeos de YouTube solo se cargan si pulsas el botón de reproducir; a partir de ese momento se aplica la política de privacidad de YouTube (modo de privacidad mejorada, youtube-nocookie.com).</p>
</div></section>
"""
    return page("/privacidad/", "Política de privacidad", "Política de privacidad de olgagutierrez.es.", body)


def p_aviso():
    body = f"""
<section class="page-head"><div class="wrap"><h1>Aviso legal</h1></div></section>
<section style="padding-top:0"><div class="wrap prose">
<p>En cumplimiento de la Ley 34/2002, de servicios de la sociedad de la información y de comercio electrónico:</p>
<ul>
<li><b>Titular:</b> Olga Gutiérrez González</li>
<li><b>NIF:</b> <!-- PENDIENTE: NIF --> pendiente</li>
<li><b>Domicilio profesional:</b> Gijón (Asturias)</li>
<li><b>Correo:</b> <a href="mailto:{EMAIL}">{EMAIL}</a></li>
</ul>
<h2>Propiedad intelectual</h2>
<p>Los textos, plantillas y herramientas de esta web son de Olga Gutiérrez González salvo que se indique otra cosa. Puedes usar las herramientas de la Caja de herramientas en tu empresa; para reproducirlas o distribuirlas, pide permiso.</p>
<h2>Enlaces</h2>
<p>Las noticias, audios y vídeos enlazados pertenecen a sus medios y autores.</p>
</div></section>
"""
    return page("/aviso-legal/", "Aviso legal", "Aviso legal de olgagutierrez.es.", body)


def p_404():
    body = """
<section class="page-head"><div class="wrap prose">
<p class="eyebrow">Error 404</p>
<h1>Esta página no existe</h1>
<p class="lead">Puede que la dirección haya cambiado con la web nueva.</p>
<div class="btns"><a class="btn primary" href="/">Ir al inicio</a><a class="btn" href="/prensa/">Prensa</a><a class="btn" href="/contacto/">Contacto</a></div>
</div></section>"""
    return page("/404.html", "Página no encontrada", "Página no encontrada.", body)


# Direcciones antiguas de WordPress → destino nuevo (GitHub Pages no hace redirecciones de servidor)
REDIRECTS = {
    "blog-olga-gutierrez-marketing-y-transformacion-digital": "/prensa/",
    "conecta-industria-entrevisa-a-olga-gutierrez-transformacion-digital-asturias": "/prensa/#conecta-industria",
    "poscast-e-intervenciones-en-la-radio-de-olga-gutierrez": "/prensa/#radio",
    "olga-gutierrez-conferencia-para-prevenir-el-ciberacoso": "/prensa/#ciberacoso",
    "olga-gutierrez-educacion-ciberacoso": "/prensa/#ciberacoso",
    "ganadores-de-socialweekend-con-una-aplicacion-para-detectar-bullying": "/prensa/#i-sen",
    "ganadores-de-socialweekend-con-una-aplicacion-para-detectar-bullying/equipo-i-sen-olga-gutierez-ganadores-social-weekend-2017": "/prensa/#i-sen",
    **{f"category/{c}": "/prensa/" for c in ["educacion", "marketing", "prensa", "radio", "startup", "tecnologia", "transformacion-digital"]},
    "author/olguigu": "/sobre-mi/",
    **{d: "/prensa/" for d in ["2019/12", "2019/10", "2017/10", "2017/03"]},
    "feed": "/",
}

def redirect_page(target):
    t = esc(target)
    return f"""<!doctype html>
<html lang="es"><head><meta charset="utf-8">
<title>Esta página se ha movido</title>
<link rel="canonical" href="{DOMAIN}{t}">
<meta name="robots" content="noindex">
<meta http-equiv="refresh" content="0; url={t}">
<script>location.replace("{t}")</script>
</head><body><p>Esta página se ha movido a <a href="{t}">{DOMAIN}{t}</a>.</p></body></html>
"""


def main():
    if OUT.exists():
        shutil.rmtree(OUT)
    shutil.copytree(SRC, OUT)
    pages = {
        "index.html": p_home(), "servicios/index.html": p_servicios(), "mentoring/index.html": p_mentoring(), "sobre-mi/index.html": p_sobre(),
        "charlas/index.html": p_charlas(), "prensa/index.html": p_prensa(), "herramientas/index.html": p_herramientas(),
        "contacto/index.html": p_contacto(), "privacidad/index.html": p_privacidad(), "aviso-legal/index.html": p_aviso(),
        "404.html": p_404(),
    }
    for rel, content in pages.items():
        f = OUT / rel
        f.parent.mkdir(parents=True, exist_ok=True)
        f.write_text(content, encoding="utf-8")
    for old, new in REDIRECTS.items():
        f = OUT / old / "index.html"
        f.parent.mkdir(parents=True, exist_ok=True)
        f.write_text(redirect_page(new), encoding="utf-8")
    urls = [p for p, _ in NAV] + ["/contacto/", "/herramientas-ia/", "/anonimizar/", "/privacidad/", "/aviso-legal/"]
    (OUT / "sitemap.xml").write_text(
        '<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n'
        + "".join(f"  <url><loc>{DOMAIN}{u}</loc></url>\n" for u in urls) + "</urlset>\n", encoding="utf-8")
    (OUT / "robots.txt").write_text(f"User-agent: *\nAllow: /\nSitemap: {DOMAIN}/sitemap.xml\n", encoding="utf-8")
    if BASE:
        for f in OUT.rglob("*.html"):
            h = f.read_text(encoding="utf-8")
            h = re.sub(r'((?:href|src)=")/(?!/)', r"\1" + BASE + "/", h)
            h = re.sub(r'(url=|location\.replace\(")/(?!/)', r"\1" + BASE + "/", h)
            f.write_text(h, encoding="utf-8")
    print(f"OK (base '{BASE}'): {len(pages)} páginas y {len(REDIRECTS)} redirecciones en {OUT}")

if __name__ == "__main__":
    main()
