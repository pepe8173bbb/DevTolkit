# DevToolkit

Kit privado de herramientas para desarrolladores. Transforma y convierte datos directamente en el navegador sin subir nada a servidores.

## Características

- **Manipulación JSON** – Formatear, minimizar, validar y ordenar
- **Conversión de datos** – JSON, YAML, CSV
- **Generación** – Tipos TypeScript y datos de prueba
- **Búsqueda y comparación** – JSONPath y diff visual
- **Codificación** – Base64, URL, hexadecimal, binario
- **Criptografía** – SHA-1, SHA-256, SHA-512
- **Utilidades** – JWT, regex, UUID, timestamps
- **Almacenamiento local** – Historial en el navegador
- **PWA offline** – Funciona sin conexión (HTTPS)

## Inicio rápido

1. **Clona el repositorio:**
   ```bash
   git clone https://github.com/pepe8173bbb/DevToolkit.git
   cd DevToolkit
   ```

2. **Abre el archivo `index.html`** directamente en tu navegador, o

3. **Sirve localmente:**
   ```bash
   python3 -m http.server 8000
   ```
   Luego accede a `http://localhost:8000`

No necesita instalación ni dependencias de Node.

## Privacidad

- ✅ Todo se procesa en el navegador
- ✅ El historial se guarda solo en `localStorage`
- ✅ Sin backend ni analítica
- ⚠️ No compartas sesiones exportadas con datos sensibles

## Contribuir

Las ideas, correcciones y mejoras son bienvenidas. Consulta [CONTRIBUTING.md](CONTRIBUTING.md).

## Licencia

MIT
