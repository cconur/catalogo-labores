# Catálogo de Labores de Flores

Instagram → Google Sheets → GitHub Actions → web en GitHub Pages.

- Cada 30 minutos, el script de la hoja lee Instagram. Si hay cambios, avisa a GitHub.
- GitHub clasifica lo nuevo, comprime las fotos y publica la web en unos minutos.
- Las fotos no se guardan en el repositorio, solo en la web publicada.

## Instalación (una sola vez)

Los nombres de los menús de Meta, Google y GitHub pueden variar un poco.
**No pegues nunca los tokens en el código ni en un chat.** Solo van donde se indica.

### 1. Repositorio de GitHub
1. Crea un repositorio **público**, por ejemplo `catalogo` (el plan gratuito lo exige para Pages).
2. Sube el contenido de esta carpeta a la rama `main`. Lo más cómodo es GitHub Desktop.
   Comprueba que se ha subido `.github`: es una carpeta oculta (en Mac se ve con Cmd + Mayús + punto).
3. En **Settings > Pages > Source**, elige **GitHub Actions**.

La primera ejecución saldrá en rojo porque aún faltan los secretos. Es normal.

### 2. Token de GitHub (para que la hoja pueda avisar)
1. **Settings de tu perfil > Developer settings > Fine-grained tokens > Generate new token**.
2. Da acceso solo a este repositorio, con el permiso **Actions: Read and write**.
3. Copia el token. Caduca en la fecha que elijas: apúntala para renovarlo.

### 3. Token de Instagram
1. En developers.facebook.com crea una app y añade **Instagram**, opción **API con inicio de sesión de Instagram**.
2. Añade tu cuenta (como evaluadora de Instagram, si te lo pide) y acepta la invitación desde Instagram.
3. En la sección de generación de tokens, conecta la cuenta y copia el token. Basta el permiso `instagram_business_basic`.

El script lo renueva solo cada semana.

### 4. Hoja de Google
1. Crea una hoja nueva y abre **Extensiones > Apps Script**.
2. Borra lo que haya, pega el contenido de `apps-script/Codigo.gs` y guarda.
3. Recarga la hoja. En el menú **Catálogo**, pulsa **1. Configurar**, acepta los permisos y pega los datos que pide.
   Si solo te pide permisos, vuelve a pulsar **Configurar** después de aceptarlos.
4. En Apps Script: **Implementar > Nueva implementación > Aplicación web**. Ejecutar como **yo**, acceso **cualquier usuario**. Copia la URL que termina en `/exec`.

La URL está protegida por una clave: sin ella no devuelve datos. La hoja sigue siendo privada.

### 5. Secretos de GitHub
En el repositorio, **Settings > Secrets and variables > Actions**, crea:

| Nombre | Valor |
|---|---|
| `HOJA_URL` | La URL que termina en `/exec` |
| `HOJA_CLAVE` | La que muestra **Catálogo > Ver la clave para GitHub** |

### 6. Primera publicación
Pulsa **Catálogo > 2. Sincronizar ahora**. Sigue el progreso en la pestaña **Actions** de GitHub.
La dirección de la web aparece ahí y en **Settings > Pages**.

## Uso diario

Solo tienes que tocar las tres columnas azules de la hoja:

| Columna | Qué hace |
|---|---|
| **Categorías** | Una o varias, separadas por comas. Sustituye a la automática. |
| **Visible** | `no` oculta la pieza, `sí` la muestra, vacío es automático. |
| **Precio** | Sustituye al detectado en el texto. |

Los cambios salen en la siguiente sincronización, o al momento con **Publicar la web ahora**.

- **REVISAR** en "Categoría automática": no hay seguridad y la pieza no aparece en la web hasta que pongas una categoría.
- **Recordatorios**: no aparecen hasta que pongas `sí`, porque muestran nombre completo, fecha y parroquia.

## Cómo clasifica

1. Busca el nombre de la pieza en el texto y, si no aparece, en los hashtags.
2. Si no lo encuentra, analiza la primera foto con SigLIP.
3. Si duda, escribe REVISAR.

Reglas de la casa:
- Rosario + "cinta de ramo", "novia", "boda" o `#cintaderamo` = **solo Cintas de ramo**.
- Recordatorio con virgencita = **solo Recordatorios**.
- Tres o más piezas nombradas en el texto = foto de conjunto, aparece en todas.
- Tres o más categorías solo en hashtags = bloque repetido, se ignora.

Las palabras, categorías, descripción de la web y confianza mínima se cambian en `config.json`.

## Para probar en tu ordenador (opcional)

Con Node 22: `npm ci` y `npm test`. Para probar SigLIP sin textos, pon fotos en `fotos-prueba/` y ejecuta `npm run probar-modelo`.

## Si algo falla

| Mensaje | Solución |
|---|---|
| "La hoja no ha devuelto datos" | Revisa `HOJA_URL` y que el acceso sea "Cualquier usuario". |
| "clave incorrecta" | Copia otra vez `HOJA_CLAVE`. |
| "GitHub ha respondido 401, 403 o 404" | El token ha caducado, le falta el permiso o el repositorio está mal escrito. |
| Error de token de Instagram | Genera otro y ejecuta **Configurar**. |
| Has cambiado `Codigo.gs` | **Implementar > Gestionar implementaciones > Editar > Nueva versión**. La URL no cambia. |

Si cambias de proveedor de alojamiento, la carpeta `dist/` es una web estática y sirve en cualquiera.
