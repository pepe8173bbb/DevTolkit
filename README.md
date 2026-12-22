# Workspace Pro

[![Deploy to GitHub Pages](https://github.com/OWNER/REPOSITORY/actions/workflows/deploy-pages.yml/badge.svg)](https://github.com/OWNER/REPOSITORY/actions/workflows/deploy-pages.yml)

Kit privado para desarrolladores: transforma JSON, YAML, CSV, JWT y texto directamente en el navegador. Tus datos no se suben a ningún servidor de Workspace Pro.

## Demo

'https://pepe8173bbb.github.io/DevTolkit/'
## Funciones

- Formatear, minimizar, validar y ordenar JSON.
- Formatear SQL de distintos dialectos comunes directamente en el navegador.
- Formatear HTML, CSS y JavaScript desde el navegador.
- Generar contraseñas aleatorias seguras y convertir colores HEX, RGB y HSL.
- Buscar herramientas por nombre, filtrarlas por categoría y elegir la indentación SQL.
- Detectar automáticamente JSON, YAML, CSV, JWT, SQL y otros formatos al pegar datos.
- Ejecutar workflows locales encadenados como preparar JSON, convertir CSV a API o inspeccionar JWT.
- Probar tareas guiadas con un clic, guardar herramientas favoritas y volver a las recientes.
- Atajos de teclado: `Ctrl/⌘ + K` para buscar y `Ctrl/⌘ + Enter` para formatear JSON.
- Convertir JSON, YAML y CSV.
- Generar tipos TypeScript y JSON de prueba.
- Explorar JSONPath y comparar cambios con diff visual.
- Codificar Base64, URL, hexadecimal y binario.
- Convertir imágenes, GIFs y vídeos a Base64 desde el navegador (hasta 50 MB, sin subirlos) con vista previa y detalles del archivo.
- Decodificar JWT y convertir timestamps.
- Calcular SHA-1, SHA-256 y SHA-512.
- Probar Regex, limpiar líneas duplicadas y generar UUID.
- Historial local, exportación de sesión y descarga de resultados.
- Selector de idioma offline con inglés y español, guardado localmente.
- Interfaz adaptable que cambia automáticamente entre móvil y escritorio.
- PWA preparada para funcionar offline cuando se sirve desde HTTPS.

## Uso local

No necesita instalación ni dependencias de Node:

1. Clona el repositorio.
2. Abre `index.html` directamente, o sirve la carpeta con cualquier servidor estático.
3. Para probar la PWA y el service worker usa un servidor local, por ejemplo `python3 -m http.server 8000`.

## Privacidad

El procesamiento ocurre en el navegador. Las imágenes, GIFs y vídeos se convierten localmente y no se guardan en el historial. El historial, los favoritos y las herramientas recientes se guardan únicamente en `localStorage`; la exportación de sesión solo ocurre cuando la solicitas. No hay backend ni analítica incluida.

No pegues secretos en herramientas de terceros ni compartas una sesión exportada si contiene datos sensibles.

## Contribuir

Consulta [CONTRIBUTING.md](CONTRIBUTING.md). Las ideas, correcciones y mejoras de accesibilidad son bienvenidas.
También puedes [enviar una idea o reportar un problema](https://github.com/pepe8173bbb/DevTolkit/issues/new).

## Licencia

MIT. Consulta [LICENSE](LICENSE).
