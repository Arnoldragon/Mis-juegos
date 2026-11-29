# Mis juegos (PWA)

## 1. Publicar en GitHub Pages
1. Subí `index.html`, `sw.js`, `manifest.webmanifest`, `icon-192.png` e `icon-512.png` a un repositorio (si ya lo tenías, reemplazá los archivos).
2. Settings → Pages → Branch `main` / `/ (root)` → Save.
3. Abrí `https://TU-USUARIO.github.io/TU-REPO/` y elegí “Instalar app”. Abrila una vez con internet para que quede guardada.

## 2. Google Sheets (opcional): tu lista en la nube
Funciona como un cuaderno en internet: la app manda ahí tus cambios y trae los del otro dispositivo, solo con Wi-Fi.
1. Hoja de cálculo nueva → Extensiones → Apps Script → pegá `Code.gs`.
2. Cambiá `CAMBIA-ESTA-CLAVE` por una clave tuya.
3. Implementar → Nueva implementación → Aplicación web → Ejecutar como: yo / Acceso: cualquier persona. Aceptá los permisos y copiá la URL que termina en `/exec`.
4. En la app → “Sincronización con Google Sheets” → pegá la URL y la clave.
Si cambiás el script: Implementar → Administrar implementaciones → editar → Nueva versión.

## 3. Carátulas (opcional)
1. Entrá a steamgriddb.com, iniciá sesión, y en tus preferencias generá una API key (gratis).
2. Pegala en `SGDB_KEY` dentro del script y publicá una nueva versión.
3. La app guarda solo la dirección de la imagen. Con Wi-Fi la muestra desde internet; sin Wi-Fi muestra un ícono.

## 4. Copia de seguridad
“Importar / exportar” → “Descargar copia (.json)”. En otro dispositivo, “Restaurar copia”. Sirve sin Google.
