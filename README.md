# olgagutierrez.es

Web estática de Olga Gutiérrez González (@olguigu). Sin WordPress, sin base de datos, sin cookies.

- `build.py` genera la web en `site/` (solo Python 3, sin dependencias). Los textos están dentro de `build.py`.
- `src/` contiene lo que se copia tal cual: estilos, script, icono y la página `/herramientas-ia/` con su `data.csv`.
- `preview.py` crea `preview/` con enlaces relativos, para verla sin servidor.
- Publicación: GitHub Pages sirve la carpeta `site/` (ver `.github/workflows/pages.yml`).

## Cambiar un texto
Edita `build.py`, ejecuta `python3 build.py` y sube los cambios. GitHub Pages publica solo.

## Alojamiento y dominio
Ver `DNS-IONOS.md`. El correo (Google Workspace) no se toca.
