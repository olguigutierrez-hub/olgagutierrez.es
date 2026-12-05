# Cambiar olgagutierrez.es a GitHub Pages sin tocar el correo

El dominio sigue en IONOS. Solo se cambian los registros de la **web**. Los del **correo** (MX, y los TXT de SPF, DKIM y DMARC de Google Workspace) **no se tocan**.

## Antes de empezar
1. Haz una captura de pantalla de la lista completa de registros DNS en IONOS (Dominios y SSL → olgagutierrez.es → DNS). Sirve para volver atrás.
2. Comprueba que el dominio está verificado en GitHub (Settings → Pages → Verified domains) para que nadie más pueda usarlo.

## Registros que se cambian (solo estos)
| Tipo | Nombre | Valor | Acción |
|---|---|---|---|
| A | @ | 185.199.108.153 | sustituye la A actual de IONOS |
| A | @ | 185.199.109.153 | añadir |
| A | @ | 185.199.110.153 | añadir |
| A | @ | 185.199.111.153 | añadir |
| AAAA | @ | 2606:50c0:8000::153, 2606:50c0:8001::153, 2606:50c0:8002::153, 2606:50c0:8003::153 | sustituye la AAAA de IONOS si existe |
| CNAME | www | olguigutierrez-hub.github.io | sustituye el registro www actual |

## Registros que NO se tocan
- MX (aspmx.l.google.com y similares)
- TXT con `v=spf1 include:_spf.google.com …`
- TXT `google._domainkey` (DKIM)
- TXT `_dmarc`
- TXT `google-site-verification` y cualquier otro TXT

## Después
- En GitHub → Settings → Pages: dominio personalizado `olgagutierrez.es` y marcar «Enforce HTTPS» (el certificado tarda de minutos a 24 h).
- Enviar un correo de prueba a yo@olgagutierrez.es y responder desde ella.
- Cuando la web nueva funcione unos días, dar de baja el hosting de WordPress en IONOS (no el dominio).

## Volver atrás
Restaura los registros A, AAAA y www de la captura. El correo no se habrá visto afectado.
