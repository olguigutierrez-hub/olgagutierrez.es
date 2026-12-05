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

def esc(s):
    return html.escape(s, quote=True)

def page(path, title, description, body, *, schema=None):
    nav = "".join(
        f'<li><a href="{href}"{" aria-current=\"page\"" if href == path else ""}>{label}</a></li>'
        for href, label in NAV
    )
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
<link rel="stylesheet" href="/assets/estilo.css">
{ld}
</head>
<body>
<a class="skip" href="#contenido">Saltar al contenido</a>
<header class="site-head">
  <div class="wrap">
    <a class="logo" href="/" aria-label="Olga Gutiérrez González, inicio">
      <span class="logo-mark" aria-hidden="true">OG</span>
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
          <li><a href="mailto:{EMAIL}">{EMAIL}</a></li>
          <li><a href="{LINKEDIN}" rel="me noopener" target="_blank">LinkedIn</a></li>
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
    "sameAs": [LINKEDIN, "https://twitter.com/Olguigu"],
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

ORGS_HOME = ["Ayuntamiento de Gijón · Gijón Impulsa", "Cámara de Comercio de Gijón", "EOI", "COIIAS",
             "FADE", "IAAP", "FEVAL", "Onda Cero Asturias", "Grupo ATU", "Dicampus", "ALSA"]

ORGS_ALL = {
    "Instituciones": ["Ayuntamiento de Gijón / Gijón Impulsa (CMESA)", "Cámara de Comercio de Gijón", "Cámara de Comercio de Santa Cruz de Tenerife", "Andalucía Emprende",
                      "IAAP – Instituto Asturiano de Administración Pública", "EOI", "Red Araña / INCYDE",
                      "FEVAL – Institución Ferial de Extremadura"],
    "Colegios y asociaciones": ["COIIAS – Colegio Oficial de Ingenieros Industriales del Principado de Asturias",
                                "FADE – Federación Asturiana de Empresarios", "ASOCIAS", "TEDxGijón", "TEDxAvilésWomen"],
    "Redes de mentoring": ["Red de Mentoring de España", "FEDA Mentoring", "Emprendamos Asturias (Red Araña / INCYDE)"],
    "Centros de formación": ["Grupo ATU", "Dicampus", "NTFOR", "ASATA", "Mentiona", "Talento Corporativo",
                             "Talent Enterprise", "Forma Avilés", "Meforma", "Escuela de Emprendedoras"],
    "Empresas": ["ALSA Grupo", "Dock d_space", "Onda Cero Asturias", "Blogever", "Agencia Domingo"],
}

VIDEOS = [
    ("GefLUGZWMoc", "Teletrabajo: cómo adaptar tu empresa al nuevo entorno con Kit Digital", "Píldora tecnológica"),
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
    ("Andalucía Emprende · programa Magallanes", "2020 – 2022",
     "Diagnóstico y hoja de ruta digital para más de veinte proyectos emprendedores andaluces, a través de Dicampus: turismo, hostelería, alimentación, bienestar, formación y ocio.",
     "Cada proyecto terminó con un plan priorizado de presencia digital, captación de clientes y herramientas."),
    ("Cámara de Comercio de Santa Cruz de Tenerife", "2023",
     "Asesoramiento en marketing y publicidad dentro del Programa de Tutorización y Apoyo a las Empresas de Reciente Creación.",
     "Público objetivo, canales tradicionales y digitales, y herramientas para vender en internet."),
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

# ---------------------------------------------------------------- Páginas

def p_home():
    pillars = """
<div class="grid g3">
  <article class="card pillar">
    <span class="tag">Transformación digital</span>
    <h3>Tecnología que la empresa entiende y usa</h3>
    <p>Elegir, implantar y adoptar herramientas digitales sin perder de vista a las personas que las van a usar.</p>
    <ul><li>Diagnóstico y plan priorizado</li><li>Kit Digital, Acelera Pyme y programas públicos</li><li>Formación de equipos y dirección</li></ul>
  </article>
  <article class="card pillar">
    <span class="tag">Gestión de proyectos · PMO</span>
    <h3>Proyectos que llegan a término</h3>
    <p>Planificación, indicadores, control documental y coordinación de equipos y proveedores.</p>
    <ul><li>Oficina de proyectos (PMO)</li><li>Cuadros de mando</li><li>Coordinación de equipos grandes</li></ul>
  </article>
  <article class="card pillar">
    <span class="tag">Gobernanza del dato e IA</span>
    <h3>Datos con dueño, calidad y propósito</h3>
    <p>Quién es propietario de cada cuenta y cada dato, quién accede, qué se mide y cómo se cumple el RGPD.</p>
    <ul><li>Propiedad de cuentas y accesos</li><li>Medición fiable para decidir</li><li>Uso responsable de la IA</li></ul>
  </article>
</div>"""
    orgs = "".join(f"<li>{esc(o)}</li>" for o in ORGS_HOME)
    services = "".join(
        f'<article class="card service"><h3>{esc(t)}</h3><p class="what">{esc(w)}</p><p class="out">{esc(o)}</p></article>'
        for t, w, o in SERVICES[:3])
    body = f"""
<section class="hero">
  <div class="wrap">
    <div>
      <p class="eyebrow">Consultora · Gijón, Asturias</p>
      <h1>Ordeno lo digital de tu empresa para que puedas decidir con datos.</h1>
      <p class="lead">Soy Olga Gutiérrez González. Acompaño a pymes e instituciones en su transformación digital, en la gestión de sus proyectos y en la gobernanza de sus datos. Llevo más de 25 años trabajando con cada ola tecnológica, desde los primeros sistemas de gestión hasta la inteligencia artificial.</p>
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
      <h2>Tres especialidades, un mismo objetivo: que la tecnología sirva al negocio</h2>
      <p class="lead">La tecnología es una herramienta. El reto de verdad es la cultura de la organización: quién decide, con qué datos y cómo se trabaja cada día.</p>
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
    <div class="grid">
      <article class="card case">
        <div class="figs">
          <div class="fig"><b>196</b><span>ediciones</span></div>
          <div class="fig"><b>5.932</b><span>matriculados</span></div>
          <div class="fig"><b>3.102</b><span>aptos</span></div>
          <div class="fig"><b>+115</b><span>docentes coordinados</span></div>
        </div>
        <div>
          <span class="tag">Gestión de proyectos · PMO</span>
          <h3>Generación Digital (Grupo ATU), 2023-2026</h3>
          <p>Como jefa de proyecto y responsable de la PMO coordiné un programa de formación en transformación digital para pymes, impulsado por SEDIA y Red.es y coordinado por EOI: 109 ediciones para personas directivas de pymes y 87 para agentes del cambio.</p>
          <p class="muted">Indicadores, control documental, selección y coordinación de un equipo docente grande, y seguimiento de cada edición hasta su cierre.</p>
        </div>
      </article>
      <article class="card case">
        <div class="figs">
          <div class="fig"><b>2011</b><span>sistema integrado certificado</span></div>
          <div class="fig"><b>690 h</b><span>de formación interna</span></div>
        </div>
        <div>
          <span class="tag">Gobernanza del dato · Calidad</span>
          <h3>Grupo Domingo, 2004-2012</h3>
          <p>Responsable de marketing y comunicación y de las áreas de transformación digital, atención al cliente, calidad y prevención de riesgos para las empresas del grupo. Implanté un sistema integrado de calidad, prevención y medio ambiente, certificado en 2011, y un cuadro de mando estratégico.</p>
          <p>Monté el servidor central y la red local, con niveles de acceso por usuario conforme a la normativa de protección de datos, coordiné a los proveedores de publicidad, CRM y web, y formé a la plantilla y a las inmobiliarias de ASOCIAS en la plataforma común de oferta inmobiliaria.</p>
          <p class="muted">Los datos de clientes y productos se gestionaban en común entre la red propia de agencias y la de ASOCIAS, la asociación de inmobiliarias que nació de ese trabajo en 2011: gobernanza del dato antes de que se llamara así. Desde 2013, ya como consultora independiente, seguí asesorando a ambas.</p>
        </div>
      </article>
    </div>
  </div>
</section>

<section>
  <div class="wrap">
    <article class="card case">
      <div class="figs">
        <div class="fig"><b>+30</b><span>proyectos acompañados</span></div>
        <div class="fig"><b>2016</b><span>mentora de Gijón Impulsa</span></div>
      </div>
      <div>
        <span class="tag">Mentoring</span>
        <h3>Gijón Impulsa, Andalucía Emprende, Cámara de Tenerife, Emprendamos Asturias y Mentiona</h3>
        <p>Acompaño a personas emprendedoras desde la idea hasta la validación con clientes, en programas públicos de Asturias, Andalucía y Canarias.</p>
        <p><a href="/mentoring/">Ver los programas de mentoring</a></p>
      </div>
    </article>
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
        f'<article class="card service"><h3>{esc(t)}</h3><p class="what">{esc(w)}</p><p class="out"><b>Resultado:</b> {esc(o)}</p></article>'
        for t, w, o in SERVICES)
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
        f'<li><p class="when">{esc(when)}</p><h3>{esc(org)}</h3><p>{esc(what)}</p><p class="muted">{esc(out)}</p></li>'
        for org, when, what, out in MENTORING)
    body = f"""
<section class="page-head">
  <div class="wrap">
    <p class="eyebrow">Mentoring</p>
    <h1>Acompañar a quien emprende</h1>
    <p class="lead">Desde 2016 acompaño a personas emprendedoras y a pequeñas empresas en programas públicos de Asturias, Andalucía y Canarias. Más de 30 proyectos acompañados, desde la idea hasta la validación con clientes.</p>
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
        <h2>Acreditación</h2>
        <p>Mentora organizacional acreditada por la Red de Mentoring de España (programa «Mujeres con S», 2022) y mentora acreditada de Gijón Impulsa desde 2016.</p>
      </div>
      <div class="btns"><a class="btn primary" href="/contacto/">Quiero una mentoría</a></div>
    </div>
  </div>
</section>
"""
    return page("/mentoring/", "Mentoring para personas emprendedoras",
                "Mentora acreditada de Gijón Impulsa desde 2016 y de la Red de Mentoring de España. Más de 30 proyectos acompañados en Gijón Impulsa, Andalucía Emprende, Cámara de Tenerife, Emprendamos Asturias y Mentiona.",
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
          <li><b>ALSA Grupo (2000-2003):</b> jefa de tráfico en las estaciones de Oviedo y Avilés y jefa de ventas de 11 puntos de venta con 40 agentes en Galicia, León y Valladolid.</li>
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
          <li>Social media manager del blog «Escarabajos, bichos y mariposas» de María Cañal (Blogever).</li>
          <li>Comunicación y difusión de TEDxGijón y TEDxAvilésWomen.</li>
          <li>Máster en Social Media Management y evaluadora EFQM (2013).</li>
        </ul>
      </li>
      <li>
        <p class="when">2016 – 2022</p>
        <h3>Transformación digital de pymes</h3>
        <ul>
          <li>Mentora acreditada de Gijón Impulsa desde 2016 (Incentivo Lean) y mentora en Emprendamos Asturias, Andalucía Emprende y la Cámara de Comercio de Tenerife. <a href="/mentoring/">Ver mentoring</a>.</li>
          <li>Consultora y docente en Dicampus desde 2017, incluido un programa de 200 horas para el Ayuntamiento de Gijón (2018).</li>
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


def p_charlas():
    vids = "".join(
        f'''<article class="video">
  <div class="frame" data-yt="{vid}"><span class="series">{esc(series)}</span><button class="play" type="button" aria-label="Reproducir: {esc(t)}"></button></div>
  <div class="body"><h3>{esc(t)}</h3><a class="yt" href="https://www.youtube.com/watch?v={vid}" target="_blank" rel="noopener">Ver en YouTube</a></div>
</article>''' for vid, t, series in VIDEOS)
    ents = "".join(
        f'<div><h3>{esc(cat)}</h3><ul class="orgs">{"".join(f"<li>{esc(o)}</li>" for o in items)}</ul></div>'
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
<section class="alt" id="entidades">
  <div class="wrap">
    <div class="section-head"><h2>Entidades con las que he trabajado</h2></div>
    <div class="grid g2">{ents}</div>
    <p class="muted" style="margin-top:20px">También he colaborado en programas de SEDIA y Red.es, la Oficina de Transformación Digital de Asturias (COIIAS) y el curso online gratuito «Transformación digital y nuevos modelos de negocio».</p>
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
        <p class="src">El Comercio · marzo de 2026</p>
        <h3>Webinar con Grupo ATU sobre transformación digital de pymes</h3>
        <p>Noticia sobre el webinar de Generación Digital en el que participé como jefa de proyecto del programa.</p>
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
    </ul>
  </div>
</section>
"""
    return page("/prensa/", "Prensa: entrevistas y apariciones",
                "Entrevistas y apariciones de Olga Gutiérrez en Conecta Industria, RTPA, La Nueva España y El Comercio.",
                body)


def p_herramientas():
    tools = [
        ("ok", "Disponible", "Herramientas de IA y RGPD para pymes", "/herramientas-ia/",
         "Más de 60 herramientas de inteligencia artificial: para qué sirve cada una en una pequeña empresa, cuánto cuesta, si cumple el RGPD y vídeos explicativos."),
        ("", "En preparación", "Minimizador de datos personales", None,
         "Quita o enmascara los datos personales de un documento antes de compartirlo. Funciona en tu navegador: el archivo no sale de tu ordenador."),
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
    urls = [p for p, _ in NAV] + ["/contacto/", "/herramientas-ia/", "/privacidad/", "/aviso-legal/"]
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
