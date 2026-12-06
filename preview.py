#!/usr/bin/env python3
"""Copia ./site a ./preview con enlaces relativos (para verla como artefacto o abriendo los archivos sin servidor)."""
import pathlib, re, shutil
SITE = pathlib.Path(__file__).parent / "site"; OUT = SITE.parent / "preview"
PAGES = ["index.html","servicios/index.html","mentoring/index.html","sobre-mi/index.html","charlas/index.html","prensa/index.html",
         "herramientas/index.html","herramientas-ia/index.html","contacto/index.html","privacidad/index.html","aviso-legal/index.html"]
if OUT.exists(): shutil.rmtree(OUT)
for rel in PAGES + ["assets/olga-gutierrez.jpg","assets/olga-avatar.webp","anonimizar/index.html","anonimizar/app.js","anonimizar/xlsx.js","assets/estilo.css","assets/web.js","assets/favicon.svg","assets/fonts/inter.woff2","assets/fonts/inter-italic.woff2","assets/fonts/kalam.woff2","assets/fonts/kalam-700.woff2","herramientas-ia/data.csv"] + [str(p.relative_to(SITE)) for p in sorted((SITE/"assets/logos").glob("*"))]:
    src = SITE/rel; dst = OUT/rel; dst.parent.mkdir(parents=True, exist_ok=True)
    if not rel.endswith(".html"): shutil.copy(src, dst); continue
    up = "../" * rel.count("/")
    def fix(m):
        attr, path, frag = m.group(1), m.group(2), m.group(3) or ""
        if path == "" or path.endswith("/"): path += "index.html"
        return f'{attr}="{up}{path}{frag}"'
    h = re.sub(r'(href|src)="/(?!/)([^"#]*)(#[^"]*)?"', fix, src.read_text(encoding="utf-8"))
    dst.write_text(h, encoding="utf-8")
print("OK", OUT)
