/* Lightweight offline translations for Workspace Pro. */
(function (window) {
    const translations = {
        es: {
            language: 'Idioma',
            languageSpanish: 'Español',
            languageEnglish: 'English',
            privateOffline: 'Privado · Offline · Sin subir datos',
            history: 'Historial',
            session: 'Sesión',
            activePwa: 'PWA Activa',
            localMode: 'Modo local',
            inputPanel: 'Panel de Entrada',
            outputPanel: 'Panel de Resultado',
            inputData: 'Entrada de Datos',
            result: 'Resultado',
            skipToInput: 'Saltar a la entrada principal',
            resultPlaceholder: 'El resultado aparecerá aquí...',
            maxFileSize: 'Máx. 50 MB',
            fileTooLarge: 'El archivo supera el límite de 50 MB.',
            textFileReadError: 'No se pudo leer el archivo. Comprueba que sea un archivo de texto válido.',
            mediaFileReadError: 'No se pudo convertir el archivo multimedia a Base64.',
            loadFile: 'Cargar archivo',
            orPaste: 'o pegar contenido',
            mediaFilesHint: 'Imágenes, GIFs y vídeos se convierten a Base64 (máx. 50 MB).',
            mediaEncoded: 'Archivo convertido a Base64',
            mediaPreview: 'Vista previa multimedia',
            mediaLocal: 'LOCAL · SIN SUBIR',
            mediaType: 'Formato',
            mediaOriginalSize: 'Tamaño original',
            mediaBase64Size: 'Tamaño Base64',
            mediaDimensions: 'Dimensiones / duración',
            quickStartTitle: 'Empieza en tres pasos',
            quickStartDescription: 'Pega o carga tus datos, elige una herramienta y copia el resultado. Tus archivos no se envían a un servidor.',
            localProcessing: 'Procesamiento local',
            keyboardHelp: 'Ctrl/⌘+K buscar · Ctrl/⌘+Enter formatear JSON',
            searchShortcut: '⌘/Ctrl K',
            sendFeedback: 'Enviar comentario o idea',
            runDemo: 'Ejecutar ejemplo',
            quickExamples: 'Ejemplos rápidos',
            quickDemos: 'Tareas de ejemplo',
            demoFormatJson: 'Formatear JSON',
            demoCsvToJson: 'CSV → JSON',
            demoDecodeJwt: 'Decodificar JWT',
            toolShortcuts: 'Favoritos y herramientas recientes',
            favoriteTools: 'Favoritos',
            favoriteHint: 'Marca ☆ junto a una herramienta para guardarla.',
            recentTools: 'Recientes',
            recentHint: 'Tus herramientas usadas aparecerán aquí.',
            addFavorite: 'Añadir a favoritos',
            removeFavorite: 'Quitar de favoritos',
            favoriteAdded: 'Añadido a favoritos',
            favoriteRemoved: 'Quitado de favoritos',
            toolPrefsReadError: 'No se pudieron leer tus herramientas guardadas.',
            toolPrefsWriteError: 'No se pudieron guardar tus herramientas.',
            toolCountOne: 'herramienta',
            toolCountMany: 'herramientas',
            tryWith: 'Probar con',
            format: 'Formatear JSON',
            formatSql: 'Formatear SQL',
            formatHtml: 'Formatear HTML',
            formatCss: 'Formatear CSS',
            formatJs: 'Formatear JavaScript',
            minimize: 'Minimizar',
            validate: 'Validar',
            jsonToYaml: 'JSON a YAML',
            yamlToJson: 'YAML a JSON',
            jsonToCsv: 'JSON a CSV',
            csvToJson: 'CSV a JSON',
            sortJson: 'Ordenar JSON',
            jsonToTypescript: 'JSON a TS',
            structure: 'Estructura',
            encoding: 'Codificación',
            hashes: 'Hashes',
            formatGroup: 'Formato',
            utilities: 'Utilidades',
            security: 'Seguridad',
            passwordGenerator: 'Generar contraseña',
            toolbox: 'Caja de herramientas',
            chooseTool: 'Elige una transformación',
            searchTools: 'Buscar herramientas...',
            toolCategory: 'Categoría de herramienta',
            allTools: 'Todas las herramientas',
            web: 'Web',
            colorInfo: 'Información de color',
            sqlIndent: 'Indentación SQL',
            fourSpaces: 'SQL 4 espacios',
            twoSpaces: 'SQL 2 espacios',
            tabIndent: 'SQL tabs',
            copy: 'Copiar',
            download: 'Descargar',
            moveToInput: 'Entrada',
            clear: 'Limpiar',
            emptyHistory: 'Historial vacío.',
            clearHistory: 'Historial borrado',
            exported: 'Sesión exportada',
            copied: 'Copiado',
            downloadStarted: 'Descarga iniciada',
            error: 'Error'
        },
        en: {
            language: 'Language',
            languageSpanish: 'Español',
            languageEnglish: 'English',
            privateOffline: 'Private · Offline · No uploads',
            history: 'History',
            session: 'Session',
            activePwa: 'PWA Active',
            localMode: 'Local mode',
            inputPanel: 'Input Panel',
            outputPanel: 'Output Panel',
            inputData: 'Data Input',
            result: 'Result',
            skipToInput: 'Skip to main input',
            resultPlaceholder: 'The result will appear here...',
            maxFileSize: 'Max. 50 MB',
            fileTooLarge: 'The file exceeds the 50 MB limit.',
            textFileReadError: 'Could not read the file. Check that it is a valid text file.',
            mediaFileReadError: 'Could not convert the media file to Base64.',
            loadFile: 'Load file',
            orPaste: 'or paste content',
            mediaFilesHint: 'Images, GIFs and videos are converted to Base64 (max. 50 MB).',
            mediaEncoded: 'File converted to Base64',
            mediaPreview: 'Media preview',
            mediaLocal: 'LOCAL · NO UPLOAD',
            mediaType: 'Format',
            mediaOriginalSize: 'Original size',
            mediaBase64Size: 'Base64 size',
            mediaDimensions: 'Dimensions / duration',
            quickStartTitle: 'Start in three steps',
            quickStartDescription: 'Paste or load your data, choose a tool, then copy the result. Your files are never sent to a server.',
            localProcessing: 'Processed locally',
            keyboardHelp: 'Ctrl/⌘+K search · Ctrl/⌘+Enter format JSON',
            searchShortcut: '⌘/Ctrl K',
            sendFeedback: 'Send feedback or an idea',
            runDemo: 'Run a sample',
            quickExamples: 'Quick examples',
            quickDemos: 'Sample tasks',
            demoFormatJson: 'Format JSON',
            demoCsvToJson: 'CSV → JSON',
            demoDecodeJwt: 'Decode JWT',
            toolShortcuts: 'Favorite and recent tools',
            favoriteTools: 'Favorites',
            favoriteHint: 'Tap ☆ next to a tool to save it.',
            recentTools: 'Recent',
            recentHint: 'Your recently used tools will appear here.',
            addFavorite: 'Add to favorites',
            removeFavorite: 'Remove from favorites',
            favoriteAdded: 'Added to favorites',
            favoriteRemoved: 'Removed from favorites',
            toolPrefsReadError: 'Could not read your saved tools.',
            toolPrefsWriteError: 'Could not save your tools.',
            toolCountOne: 'tool',
            toolCountMany: 'tools',
            tryWith: 'Try with',
            format: 'Format JSON',
            formatSql: 'Format SQL',
            formatHtml: 'Format HTML',
            formatCss: 'Format CSS',
            formatJs: 'Format JavaScript',
            minimize: 'Minify',
            validate: 'Validate',
            jsonToYaml: 'JSON to YAML',
            yamlToJson: 'YAML to JSON',
            jsonToCsv: 'JSON to CSV',
            csvToJson: 'CSV to JSON',
            sortJson: 'Sort JSON',
            jsonToTypescript: 'JSON to TS',
            structure: 'Structure',
            encoding: 'Encoding',
            hashes: 'Hashes',
            formatGroup: 'Format',
            utilities: 'Utilities',
            security: 'Security',
            passwordGenerator: 'Generate password',
            toolbox: 'Toolbox',
            chooseTool: 'Choose a transformation',
            searchTools: 'Search tools...',
            toolCategory: 'Tool category',
            allTools: 'All tools',
            web: 'Web',
            colorInfo: 'Color info',
            sqlIndent: 'SQL indentation',
            fourSpaces: 'SQL 4 spaces',
            twoSpaces: 'SQL 2 spaces',
            tabIndent: 'SQL tabs',
            copy: 'Copy',
            download: 'Download',
            moveToInput: 'Input',
            clear: 'Clear',
            emptyHistory: 'History is empty.',
            clearHistory: 'History cleared',
            exported: 'Session exported',
            copied: 'Copied',
            downloadStarted: 'Download started',
            error: 'Error'
        }
    };

    const storageKey = 'workspace_language';
    const defaultLanguage = 'en';
    let currentLanguage = localStorage.getItem(storageKey) || defaultLanguage;
    document.documentElement.lang = translations[currentLanguage] ? currentLanguage : defaultLanguage;

    function setLanguage(language) {
        currentLanguage = translations[language] ? language : defaultLanguage;
        localStorage.setItem(storageKey, currentLanguage);
        document.documentElement.lang = currentLanguage;
        translatePage();
        window.dispatchEvent(new CustomEvent('workspace-language-changed', { detail: currentLanguage }));
    }

    function translatePage() {
        document.querySelectorAll('[data-i18n]').forEach(element => {
            const key = element.dataset.i18n;
            if (translations[currentLanguage][key]) element.textContent = translations[currentLanguage][key];
        });
        document.querySelectorAll('[data-i18n-placeholder]').forEach(element => {
            const key = element.dataset.i18nPlaceholder;
            if (translations[currentLanguage][key]) element.placeholder = translations[currentLanguage][key];
        });
        document.querySelectorAll('[data-i18n-title]').forEach(element => {
            const key = element.dataset.i18nTitle;
            if (translations[currentLanguage][key]) element.title = translations[currentLanguage][key];
        });
        document.querySelectorAll('[data-i18n-aria-label]').forEach(element => {
            const key = element.dataset.i18nAriaLabel;
            if (translations[currentLanguage][key]) element.setAttribute('aria-label', translations[currentLanguage][key]);
        });
    }

    window.WorkspaceI18n = {
        get language() { return currentLanguage; },
        t(key) { return translations[currentLanguage][key] || translations[defaultLanguage][key] || key; },
        setLanguage,
        translatePage
    };

    document.addEventListener('DOMContentLoaded', translatePage);
})(window);
