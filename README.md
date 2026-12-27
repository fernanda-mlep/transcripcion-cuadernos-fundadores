# Visor de manuscritos · FCP 72 – C4. Ciudad Abierta. Vestales.

Prototipo local para Visual Studio Code. No requiere instalar paquetes ni utilizar un servidor externo. Utiliza HTML, CSS y JavaScript nativos.

## Abrir

1. Descomprime el ZIP.
2. Abre la carpeta `cuadernos-visor` en Visual Studio Code.
3. Abre `index.html` con Live Server o directamente en un navegador moderno. Live Server es recomendable para conservar las correcciones de vínculos en el mismo origen.
4. El sitio inicia en la página 5, la primera página transcrita del TXT.

## Contenido

- 79 facsímiles, renderizados del PDF aportado, con miniaturas.
- 48 secciones de transcripción provenientes del TXT aportado (la numeración de página coincide con el PDF). No se completaron páginas ausentes ni se corrigió el texto.
- Se mantienen los renglones no vacíos, espacios de indentación y saltos interiores del TXT. Los encabezados y separadores entre páginas no se presentan como parte del manuscrito.
- 210 renglones con regiones marcadas manualmente (páginas 5, 6, 8, 9, 10, 11, 12, 13, 14, 15, 22 y 25); algunas filas agrupan varias regiones. Las marcas son aproximaciones visuales iniciales y requieren la revisión archivística correspondiente.
- 23 vínculos automáticos tentativos, ocultos por defecto. Actívalos desde Transcripción > Opciones > Mostrar sugerencias automáticas. No constituyen correspondencias validadas.
- Los otros renglones quedan sin vincular, en vez de asignarles un lugar ficticio en la imagen.

## Uso

- El índice admite filtrar por páginas que tienen sección de transcripción.
- Toca una región vinculada del facsímil para resaltar la línea en el texto, y viceversa. En escritorio también funciona al pasar el cursor.
- La barra del manuscrito permite acercar, alejar, ajustar, girar, desplazar, pantalla completa, brillo y contraste.
- La barra de transcripción permite cambiar el tamaño, mostrar números de línea, copiar y gestionar vínculos.
- Para completar la vinculación: pulsa **Vincular líneas**, selecciona el renglón de la transcripción, y arrastra un rectángulo ajustado sobre la línea manuscrita. Puedes usar **Añadir otra región** para un renglón con notas marginales. Si quieres validar una sugerencia explícitamente, seleccionala y usa **Validar vínculo** solo si coincide con la línea real.
- Los cambios se guardan en localStorage del navegador (si está disponible) y no modifican automáticamente el código original. Exporta las correcciones desde Opciones > Exportar vínculos JSON y luego impórtalas en otro navegador. La importación sustituye las correcciones locales existentes.
- Usa el botón **Invertir columnas** para mostrar primero la transcripción y luego el manuscrito.

## Archivos

- `index.html`: estructura y controles.
- `styles.css`: estilos, adaptación responsiva y resaltado sincronizado.
- `app.js`: navegación, interacción, herramientas y editor.
- `data.js`: datos del cuaderno y vínculos iniciales.
- `assets/pages/`: imágenes de lectura (máximo 1550 px en su lado mayor).
- `assets/thumbs/`: miniaturas.

## Formato de datos e integración

`window.CUADERNO.pages` es una lista de páginas numeradas desde 1. Cada página contiene las rutas de la imagen y miniatura, dimensiones, las líneas del TXT y los vínculos. Las claves de `regions` coinciden con el índice (base 0) de `lines`, incluidos renglones vacíos. Cada región tiene `status` (manual/suggested) y una lista `boxes` con rectángulos normalizados [x, y, ancho, alto] respecto a la imagen sin rotar. La convención de coordenadas facilita el escalado sin perder correspondencia.

El archivo de exportación incluye las correcciones (overrides) y también una vista completa de las regiones de cada página, útil para persistir datos en el futuro backend. Un valor null en overrides elimina una región inicial. Las correcciones no se sincronizan con Google Docs ni con Cuadernograma: este es un prototipo estático, listo para adaptar al sistema existente. No se realizó ningún cambio al sitio original.

Fuentes:
- https://wiki.ead.pucv.cl/FCP_72_-_C4._Ciudad_Abierta._Vestales
- https://cuadernograma.ead.pucv.cl/search
- https://docs.google.com/document/d/1oHe7ajzYihpj71OdGN0WGOPVHELwXrpWQLpeKTqXT7w/edit?tab=t.0#heading=h.klotbdh12egy

El facsímil conserva las marcas del archivo. Antes de publicar el prototipo o distribuir públicamente las imágenes y transcripciones, verifica las autorizaciones de uso con el Archivo Histórico José Vial Armstrong, tal como indica la ficha de Casiopea.
