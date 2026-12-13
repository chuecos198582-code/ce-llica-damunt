# Com publicar i automatitzar la web a Cloudflare (Pas a pas)

Ja tens tots els fitxers preparats dins d'aquesta carpeta (`wrangler.jsonc`, `scripts/build-bundle.mjs`, `.github/workflows/actualitzar.yml` i `.gitignore`).

## Pas 1: Pujar aquesta carpeta a GitHub (nomes un cop)
1. Obre https://github.com/new i inicia sessió (o crea un compte gratuït).
2. Posa el nom **`ce-llica-damunt`** i tria **Private** (privat) o **Public**.
3. Clica **Create repository**.
4. A la pàgina nova, clica **uploading an existing file** (o utilitza GitHub Desktop) i puja tot el contingut de la carpeta:
   `C:\Users\Usuari\.gemini\antigravity\scratch\ce-llica-damunt`
   *(Assegura't que es pugen `public/`, `data/`, `scripts/`, `.github/` i `wrangler.jsonc`.)*

## Pas 2: Connectar GitHub amb Cloudflare (nomes un cop)
1. Obre el teu projecte **`cellicadamunt`** a Cloudflare (la pantalla de la teva captura).
2. A baix a la dreta, clica **`Automatizar su CI`** (*Conecte su repositorio Git*).
3. Autoritza GitHub i selecciona el repositori **`ce-llica-damunt`**.
4. Verifica que el nom del Worker sigui **`cellicadamunt`** i desa.
   - A partir d'ara, **cada cop que canviï un fitxer al repositori, Cloudflare publicarà la web sola** en segons!

## Pas 3: Quan compris el domini `.com`
1. Dins del mateix projecte **`cellicadamunt`** a Cloudflare, ves a **`Dominios`**.
2. Clica **`Conectar un dominio personalizado`**.
3. Escriu el teu domini `.com` (ex.: `cellicadamunt.com`) i confirma. Cloudflare hi posa el cadenat HTTPS gratuït automàticament.

## Nota important sobre `fcf.cat`
Com que `fcf.cat` bloqueja peticions automàtiques directes (`HTTP 403`), el workflow de GitHub Actions **no falseja ni esborra mai dades** si no pot llegir la FCF: només reconstrueix `public/js/data-bundle.js` i publica els canvis reals del repositori. Sempre que tinguis resultats nous (o me'ls demanis aquí), en actualitzar els fitxers `data/*.json` i pujar-los a GitHub, Cloudflare actualitza la web a l'instant.
