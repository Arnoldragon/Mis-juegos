# Mis juegos (PWA)

## 1. Publicar en GitHub Pages
1. Creá un repositorio y subí `index.html`, `sw.js`, `manifest.webmanifest`, `icon-192.png` e `icon-512.png`.
2. Settings → Pages → Branch: `main` / carpeta `/ (root)` → Save.
3. Abrí la dirección `https://TU-USUARIO.github.io/TU-REPO/` en el celular y elegí “Instalar app” o “Agregar a pantalla de inicio”. Abrila una vez con internet para que quede guardada.

## 2. Sincronizar con Google Sheets
1. Creá una hoja de cálculo nueva → Extensiones → Apps Script → pegá el contenido de `Code.gs`.
2. Cambiá `CAMBIA-ESTA-CLAVE` por una clave tuya.
3. Implementar → Nueva implementación → tipo “Aplicación web”. Ejecutar como: **yo**. Quién tiene acceso: **cualquier persona**. Copiá la URL que termina en `/exec`.
4. En la app: “Sincronización con Google Sheets” → pegá la URL y la clave.
La hoja “Juegos” se crea sola y queda legible: título, plataforma, estado, finalizado.

## Notas
- Carátulas: se buscan en Wikipedia al agregar el juego (sin clave). Si la imagen no es la correcta, tocá la carátula y poné una URL o subí una foto.
- Solo Wi-Fi: la detección automática funciona en Chrome para Android. En iPhone no se puede saber el tipo de red, así que sincroniza con cualquier conexión; el botón “Sincronizar ahora” funciona siempre.
- Si cambiás la clave o el script, volvé a implementar y actualizá la URL en la app.
