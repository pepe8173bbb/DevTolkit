if ('serviceWorker' in navigator) {
    window.addEventListener('load', () => {
        const statusText = document.getElementById('status-text');
        navigator.serviceWorker.register('./sw.js')
            .then(() => { if (statusText) statusText.textContent = window.WorkspaceI18n ? window.WorkspaceI18n.t('activePwa') : 'PWA Active'; })
            .catch(() => { if (statusText) statusText.textContent = window.WorkspaceI18n ? window.WorkspaceI18n.t('localMode') : 'Local mode'; });
    });
} else {
    window.addEventListener('DOMContentLoaded', () => {
        const statusText = document.getElementById('status-text');
        if (statusText) statusText.textContent = window.WorkspaceI18n ? window.WorkspaceI18n.t('localMode') : 'Local mode';
    });
}

function parseJSONSafe(text) {
    const sanitized = text.replace(
        /([:\,\[]\s*)(-?\d{15,}(?:\.\d+)?|-?\d+(?:\.\d+)?[eE][+-]?[1-9]\d{1,})/g, 
        '$1"$2"'
    );
    return JSON.parse(sanitized);
}

function parseCsvRows(text) {
    const rows = [];
    let row = [];
    let field = '';
    let quoted = false;

    for (let index = 0; index < text.length; index++) {
        const character = text[index];
        if (quoted) {
            if (character === '"' && text[index + 1] === '"') {
                field += '"';
                index++;
            } else if (character === '"') {
                quoted = false;
            } else {
                field += character;
            }
        } else if (character === '"' && field === '') {
            quoted = true;
        } else if (character === ',') {
            row.push(field);
            field = '';
        } else if (character === '\n') {
            row.push(field.replace(/\r$/, ''));
            rows.push(row);
            row = [];
            field = '';
        } else {
            field += character;
        }
    }

    if (quoted) throw new Error('CSV inválido: comillas sin cerrar.');
    if (field || row.length) {
        row.push(field.replace(/\r$/, ''));
        rows.push(row);
    }
    return rows;
}

function csvToJson(text) {
    const rows = parseCsvRows(text.trim());
    if (!rows.length || !rows[0].length || rows[0].some(header => !header.trim())) {
        throw new Error('CSV vacío o sin encabezados.');
    }
    const headers = rows[0];
    if (new Set(headers).size !== headers.length) throw new Error('CSV con encabezados repetidos.');
    return JSON.stringify(rows.slice(1).map(row => Object.fromEntries(
        headers.map((header, index) => [header, row[index] ?? ''])
    )), null, 4);
}

function jsonToCsv(text) {
    const data = parseJSONSafe(text);
    if (!Array.isArray(data) || data.some(item => !item || typeof item !== 'object' || Array.isArray(item))) {
        throw new Error('JSON a CSV requiere un array de objetos.');
    }
    const headers = [...new Set(data.flatMap(item => Object.keys(item)))];
    if (!headers.length) throw new Error('No hay columnas para convertir.');
    const escapeCell = value => {
        const cell = value == null ? '' : typeof value === 'object' ? JSON.stringify(value) : String(value);
        return /[",\n\r]/.test(cell) ? `"${cell.replace(/"/g, '""')}"` : cell;
    };
    return [headers.map(escapeCell).join(','), ...data.map(item => headers.map(header => escapeCell(item[header])).join(','))].join('\n');
}

function generateMockValue(value) {
    if (Array.isArray(value)) return value.length ? [generateMockValue(value[0]), generateMockValue(value[0])] : [];
    if (value && typeof value === 'object') {
        return Object.fromEntries(Object.entries(value).map(([key, nestedValue]) => [key, generateMockValue(nestedValue)]));
    }
    if (typeof value === 'string') return 'Texto de ejemplo';
    if (typeof value === 'number') return 123;
    if (typeof value === 'boolean') return true;
    return value;
}

function generateMockJson(text) {
    return JSON.stringify(generateMockValue(parseJSONSafe(text)), null, 4);
}

function sortJsonValue(value) {
    if (Array.isArray(value)) return value.map(sortJsonValue);
    if (value && typeof value === 'object') {
        return Object.fromEntries(Object.keys(value).sort().map(key => [key, sortJsonValue(value[key])]));
    }
    return value;
}

function sortJson(text) {
    return JSON.stringify(sortJsonValue(parseJSONSafe(text)), null, 4);
}

function jsonToTypeScript(text) {
    const value = parseJSONSafe(text);
    const interfaces = new Map();
    const typeName = value => {
        const words = String(value).replace(/[^a-zA-Z0-9]+/g, ' ').trim().split(/\s+/).filter(Boolean);
        return words.map(word => word[0].toUpperCase() + word.slice(1)).join('') || 'Value';
    };
    const inferType = (current, name) => {
        if (Array.isArray(current)) {
            if (!current.length) return 'unknown[]';
            return `${inferType(current[0], `${name}Item`)}[]`;
        }
        if (current && typeof current === 'object') {
            addInterface(name, current);
            return name;
        }
        if (current === null) return 'null';
        if (typeof current === 'string') return 'string';
        if (typeof current === 'number') return 'number';
        if (typeof current === 'boolean') return 'boolean';
        return 'unknown';
    };
    const addInterface = (name, object) => {
        if (interfaces.has(name)) return;
        interfaces.set(name, '');
        const fields = Object.entries(object).map(([key, fieldValue]) => {
            const fieldName = /^[a-zA-Z_$][\w$]*$/.test(key) ? key : JSON.stringify(key);
            return `    ${fieldName}: ${inferType(fieldValue, `${name}${typeName(key)}`)};`;
        });
        interfaces.set(name, `interface ${name} {\n${fields.join('\n')}\n}`);
    };
    const rootType = inferType(value, 'Root');
    const rootAlias = rootType === 'Root' ? '' : `type Root = ${rootType};`;
    return [...interfaces.values(), rootAlias].filter(Boolean).join('\n\n');
}

function uniqueLines(text) {
    return [...new Set(text.split('\n'))].join('\n');
}

function queryJsonPath(text, query) {
    const root = parseJSONSafe(text);
    const path = query.trim();
    if (!path.startsWith('$')) throw new Error('JSONPath debe comenzar con $.');
    if (path === '$') return JSON.stringify([{ path: '$', value: root }], null, 4);

    const tokens = [];
    let position = 1;
    while (position < path.length) {
        if (path[position] === '.') {
            if (path[position + 1] === '*') {
                tokens.push({ type: 'wildcard' });
                position += 2;
                continue;
            }
            const keyMatch = path.slice(position + 1).match(/^[A-Za-z_$][\w$]*/);
            if (!keyMatch) throw new Error('Ruta JSONPath inválida.');
            tokens.push({ type: 'key', value: keyMatch[0] });
            position += keyMatch[0].length + 1;
            continue;
        }
        if (path[position] === '[') {
            const end = path.indexOf(']', position);
            if (end === -1) throw new Error('JSONPath sin cierre de corchete.');
            const selector = path.slice(position + 1, end).trim();
            if (selector === '*') tokens.push({ type: 'wildcard' });
            else if (/^\d+$/.test(selector)) tokens.push({ type: 'index', value: Number(selector) });
            else if (/^(['"]).*\1$/.test(selector)) tokens.push({ type: 'key', value: selector.slice(1, -1) });
            else throw new Error('Selector JSONPath inválido.');
            position = end + 1;
            continue;
        }
        throw new Error('Ruta JSONPath inválida.');
    }

    let matches = [{ path: '$', value: root }];
    tokens.forEach(token => {
        matches = matches.flatMap(match => {
            if (token.type === 'key') {
                if (match.value && typeof match.value === 'object' && Object.prototype.hasOwnProperty.call(match.value, token.value)) {
                    return [{ path: `${match.path}.${token.value}`, value: match.value[token.value] }];
                }
                return [];
            }
            if (token.type === 'index') {
                if (Array.isArray(match.value) && token.value < match.value.length) {
                    return [{ path: `${match.path}[${token.value}]`, value: match.value[token.value] }];
                }
                return [];
            }
            if (!match.value || typeof match.value !== 'object') return [];
            return Object.entries(match.value).map(([key, value]) => ({
                path: Array.isArray(match.value) ? `${match.path}[${key}]` : `${match.path}.${key}`,
                value
            }));
        });
        if (matches.length > 10000) throw new Error('La consulta devuelve demasiados resultados.');
    });
    return JSON.stringify(matches, null, 4);
}

function calculateLineDiff(leftText, rightText) {
    const left = leftText.split('\n');
    const right = rightText.split('\n');
    if (left.length > 2000 || right.length > 2000) throw new Error('Diff limitado a 2.000 líneas por panel.');
    const matrix = Array.from({ length: left.length + 1 }, () => new Uint32Array(right.length + 1));
    for (let leftIndex = left.length - 1; leftIndex >= 0; leftIndex--) {
        for (let rightIndex = right.length - 1; rightIndex >= 0; rightIndex--) {
            matrix[leftIndex][rightIndex] = left[leftIndex] === right[rightIndex]
                ? matrix[leftIndex + 1][rightIndex + 1] + 1
                : Math.max(matrix[leftIndex + 1][rightIndex], matrix[leftIndex][rightIndex + 1]);
        }
    }
    const diff = [];
    let leftIndex = 0;
    let rightIndex = 0;
    while (leftIndex < left.length && rightIndex < right.length) {
        if (left[leftIndex] === right[rightIndex]) {
            diff.push({ type: 'same', text: left[leftIndex++] });
        } else if (matrix[leftIndex + 1][rightIndex] >= matrix[leftIndex][rightIndex + 1]) {
            diff.push({ type: 'removed', text: left[leftIndex++] });
        } else {
            diff.push({ type: 'added', text: right[rightIndex++] });
        }
    }
    while (leftIndex < left.length) diff.push({ type: 'removed', text: left[leftIndex++] });
    while (rightIndex < right.length) diff.push({ type: 'added', text: right[rightIndex++] });
    return diff;
}

function formatHtml(text) {
    const blockTags = new Set(['html', 'head', 'body', 'main', 'section', 'div', 'header', 'footer', 'nav', 'ul', 'ol', 'li', 'form', 'script', 'style']);
    const tokens = text.replace(/>\s*</g, '><').trim().split(/(?=<)|(?<=>)/).filter(Boolean);
    let depth = 0;
    return tokens.map(token => {
        const tagMatch = token.match(/^<\/?([\w-]+)/);
        const tagName = tagMatch ? tagMatch[1].toLowerCase() : '';
        const closing = /^<\//.test(token);
        const selfClosing = /\/?>$/.test(token) && (/\/>$/.test(token) || /^(br|hr|img|input|meta|link|source)$/i.test(tagName));
        if (closing && blockTags.has(tagName)) depth = Math.max(0, depth - 1);
        const formatted = `${'    '.repeat(depth)}${token.trim()}`;
        if (!closing && blockTags.has(tagName) && !selfClosing && !/^<[^>]+>[^<]*<\//.test(token)) depth++;
        return formatted;
    }).join('\n');
}

function formatDelimitedCode(text, separatorPattern) {
    let depth = 0;
    let line = '';
    const lines = [];
    let quote = '';
    const flush = () => { if (line.trim()) lines.push(`${'    '.repeat(depth)}${line.trim()}`); line = ''; };
    for (let index = 0; index < text.length; index++) {
        const character = text[index];
        if (quote) {
            line += character;
            if (character === '\\') line += text[++index] || '';
            else if (character === quote) quote = '';
            continue;
        }
        if (character === '"' || character === "'" || character === '`') { quote = character; line += character; continue; }
        if (character === '{') { line = `${line.trim()} {`; flush(); depth++; continue; }
        if (character === '}') { flush(); depth = Math.max(0, depth - 1); line = '}'; if (text[index + 1] !== ';' && text[index + 1] !== ',') flush(); continue; }
        line += character;
        if (separatorPattern.test(character) && !line.trim().startsWith('//')) flush();
    }
    flush();
    return lines.join('\n').replace(/[ \t]+$/gm, '');
}

function formatCss(text) { return formatDelimitedCode(text, /;/); }
function formatJavaScript(text) { return formatDelimitedCode(text, /;/); }

function generatePassword(lengthText) {
    const length = Math.min(128, Math.max(8, Number.parseInt(lengthText, 10) || 24));
    const alphabet = 'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz23456789!@#$%&*_-+=';
    const values = new Uint32Array(length);
    crypto.getRandomValues(values);
    return Array.from(values, value => alphabet[value % alphabet.length]).join('');
}

function colorInfo(value) {
    const normalized = value.trim().replace(/^#/, '');
    if (!/^(?:[\da-f]{3}|[\da-f]{6})$/i.test(normalized)) throw new Error('Use a HEX color such as #10b981.');
    const hex = normalized.length === 3 ? normalized.split('').map(character => character + character).join('') : normalized;
    const red = Number.parseInt(hex.slice(0, 2), 16);
    const green = Number.parseInt(hex.slice(2, 4), 16);
    const blue = Number.parseInt(hex.slice(4, 6), 16);
    const max = Math.max(red, green, blue) / 255;
    const min = Math.min(red, green, blue) / 255;
    const lightness = (max + min) / 2;
    const saturation = max === min ? 0 : (max - min) / (1 - Math.abs(2 * lightness - 1));
    let hue = 0;
    if (max !== min) {
        if (max === red / 255) hue = 60 * (((green - blue) / 255) / (max - min) % 6);
        else if (max === green / 255) hue = 60 * (((blue - red) / 255) / (max - min) + 2);
        else hue = 60 * (((red - green) / 255) / (max - min) + 4);
    }
    if (hue < 0) hue += 360;
    return `HEX: #${hex.toUpperCase()}\nRGB: rgb(${red}, ${green}, ${blue})\nHSL: hsl(${Math.round(hue)}, ${Math.round(saturation * 100)}%, ${Math.round(lightness * 100)}%)`;
}

document.addEventListener('DOMContentLoaded', () => {
    const dropZone = document.getElementById('pane-input');
    const dropzoneBox = document.getElementById('dropzoneBox');
    const fileInput = document.getElementById('file-input');
    const mainInput = document.getElementById('main-input');
    const mainOutput = document.getElementById('main-output');
    const mediaPreviewCard = document.getElementById('media-preview-card');
    const mediaPreviewImage = document.getElementById('media-preview-image');
    const mediaPreviewVideo = document.getElementById('media-preview-video');
    const mediaFileName = document.getElementById('media-file-name');
    const mediaFileType = document.getElementById('media-file-type');
    const mediaOriginalSize = document.getElementById('media-original-size');
    const mediaBase64Size = document.getElementById('media-base64-size');
    const mediaDimensions = document.getElementById('media-dimensions');
    const errorBox = document.getElementById('error-box');
    const errorMessage = document.getElementById('error-message');
    const statsInfo = document.getElementById('stats-info');
    const toast = document.getElementById('toast');
    const themeSelect = document.getElementById('theme-select');
    const languageSelect = document.getElementById('language-select');
    const toolSearch = document.getElementById('tool-search');
    const toolCategory = document.getElementById('tool-category');
    const sqlIndent = document.getElementById('sql-indent');
    const toolCount = document.getElementById('tool-count');
    const favoriteTools = document.getElementById('favorite-tools');
    const recentTools = document.getElementById('recent-tools');
    const gridSplit = document.getElementById('grid-split');
    const regexModal = document.getElementById('regex-modal');
    const regexPatternInput = document.getElementById('regex-pattern');
    const regexTestText = document.getElementById('regex-test-text');
    const regexResultsPanel = document.getElementById('regex-results-panel');
    const applyRegexBtn = document.getElementById('apply-regex-btn');
    const cancelRegexBtn = document.getElementById('cancel-regex-btn');
    const closeRegexBtn = document.getElementById('close-modal-btn');
    const diffModal = document.getElementById('diff-modal');
    const diffResultsPanel = document.getElementById('diff-results-panel');
    const diffSummary = document.getElementById('diff-summary');
    const closeDiffBtn = document.getElementById('close-diff-btn');
    const cancelDiffBtn = document.getElementById('cancel-diff-btn');
    const jsonpathModal = document.getElementById('jsonpath-modal');
    const jsonpathQuery = document.getElementById('jsonpath-query');
    const jsonpathResultsPanel = document.getElementById('jsonpath-results-panel');
    const closeJsonpathBtn = document.getElementById('close-jsonpath-btn');
    const closeJsonpathFooter = document.getElementById('close-jsonpath-footer');
    const applyJsonpathBtn = document.getElementById('apply-jsonpath-btn');
    const historyModal = document.getElementById('history-modal');
    const historyList = document.getElementById('history-list');
    const btnHistoryToggle = document.getElementById('btn-history-toggle');
    const closeHistoryBtn = document.getElementById('close-history-btn');
    const closeHistoryFooter = document.getElementById('close-history-footer');
    const clearHistoryBtn = document.getElementById('clear-history-btn');
    const MAX_FILE_SIZE = 50 * 1024 * 1024;
    const FAVORITES_STORAGE_KEY = 'workspace_favorite_tools';
    const RECENT_STORAGE_KEY = 'workspace_recent_tools';
    let mediaPreviewUrl = '';
    let activeMediaReader = null;
    
    const savedTheme = localStorage.getItem('workspace_theme') || 'default';
    document.documentElement.setAttribute('data-theme', savedTheme);
    themeSelect.value = savedTheme;
    themeSelect.addEventListener('change', (e) => {
        const theme = e.target.value;
        document.documentElement.setAttribute('data-theme', theme);
        localStorage.setItem('workspace_theme', theme);
        showToast(`Tema: ${theme.toUpperCase()}`);
    });

    if (window.WorkspaceI18n && languageSelect) {
        languageSelect.value = window.WorkspaceI18n.language;
        languageSelect.addEventListener('change', e => window.WorkspaceI18n.setLanguage(e.target.value));
    }

    function filterTools() {
        const query = toolSearch.value.trim().toLowerCase();
        const category = toolCategory.value;
        const groups = [...document.querySelectorAll('.action-group')];
        let visibleTools = 0;
        groups.forEach(group => {
            const matchesCategory = category === 'all' || group.dataset.category === category;
            const buttons = [...group.querySelectorAll('[data-action]')];
            const matchesQuery = button => {
                const visibleLabel = button.textContent.toLowerCase();
                const translationKey = (button.dataset.i18n || '').toLowerCase();
                return visibleLabel.includes(query) || translationKey.includes(query);
            };
            const matchingButtons = buttons.filter(matchesQuery);
            buttons.forEach(button => {
                const hidden = Boolean(query) && !matchesQuery(button);
                button.hidden = hidden;
                const entry = button.closest('.tool-entry');
                if (entry) entry.hidden = hidden;
            });
            const visible = matchesCategory && (!query || matchingButtons.length > 0);
            group.classList.toggle('tool-hidden', !visible);
            if (visible) visibleTools += query ? matchingButtons.length : buttons.length;
        });
        const countLabel = window.WorkspaceI18n.t(visibleTools === 1 ? 'toolCountOne' : 'toolCountMany');
        toolCount.textContent = `${visibleTools} ${countLabel}`;
    }
    toolSearch.addEventListener('input', filterTools);
    toolCategory.addEventListener('change', filterTools);
    initializeToolShortcuts();
    filterTools();

    function getToolLabel(button) {
        const translationKey = button.dataset.i18n;
        return translationKey && window.WorkspaceI18n
            ? window.WorkspaceI18n.t(translationKey)
            : button.textContent.trim();
    }

    function findToolAction(action) {
        return [...document.querySelectorAll('#actions-container [data-action]')]
            .find(button => button.dataset.action === action);
    }

    function readStoredToolList(key) {
        try {
            const value = JSON.parse(localStorage.getItem(key) || '[]');
            if (!Array.isArray(value)) throw new Error('Saved tool list is not an array.');
            return [...new Set(value.filter(action => typeof action === 'string'))];
        } catch (error) {
            console.error(`Could not read saved tool list: ${key}`, error);
            showError(window.WorkspaceI18n.t('toolPrefsReadError'));
            return [];
        }
    }

    function writeStoredToolList(key, actions) {
        try {
            localStorage.setItem(key, JSON.stringify(actions));
            return true;
        } catch (error) {
            console.error(`Could not save tool list: ${key}`, error);
            showError(window.WorkspaceI18n.t('toolPrefsWriteError'));
            return false;
        }
    }

    function initializeToolShortcuts() {
        document.querySelectorAll('#actions-container [data-action]').forEach(button => {
            const entry = document.createElement('span');
            entry.className = 'tool-entry';
            button.before(entry);
            entry.appendChild(button);

            const favoriteToggle = document.createElement('button');
            favoriteToggle.type = 'button';
            favoriteToggle.className = 'tool-favorite-toggle';
            favoriteToggle.dataset.favoriteToggle = button.dataset.action;
            entry.appendChild(favoriteToggle);
        });
        updateFavoriteToggles();
        renderToolShortcuts();
    }

    function updateFavoriteToggles() {
        const favorites = new Set(readStoredToolList(FAVORITES_STORAGE_KEY));
        document.querySelectorAll('[data-favorite-toggle]').forEach(toggle => {
            const isFavorite = favorites.has(toggle.dataset.favoriteToggle);
            const label = getToolLabel(findToolAction(toggle.dataset.favoriteToggle));
            const actionLabel = window.WorkspaceI18n.t(isFavorite ? 'removeFavorite' : 'addFavorite');
            toggle.textContent = isFavorite ? '★' : '☆';
            toggle.setAttribute('aria-pressed', String(isFavorite));
            toggle.setAttribute('aria-label', `${actionLabel}: ${label}`);
            toggle.title = `${actionLabel}: ${label}`;
        });
    }

    function renderToolShortcutList(container, actions, marker) {
        container.replaceChildren();
        actions.forEach(action => {
            const tool = findToolAction(action);
            if (!tool) return;
            const shortcut = document.createElement('button');
            shortcut.type = 'button';
            shortcut.className = 'quick-tool-chip';
            shortcut.dataset.runTool = action;
            shortcut.setAttribute('aria-label', getToolLabel(tool));
            shortcut.textContent = `${marker} ${getToolLabel(tool)}`;
            container.appendChild(shortcut);
        });
    }

    function renderToolShortcuts() {
        const favorites = readStoredToolList(FAVORITES_STORAGE_KEY);
        const recent = readStoredToolList(RECENT_STORAGE_KEY);
        renderToolShortcutList(favoriteTools, favorites, '★');
        renderToolShortcutList(recentTools, recent, '↻');
    }

    function rememberRecentTool(action) {
        if (!findToolAction(action)) return;
        const recent = readStoredToolList(RECENT_STORAGE_KEY);
        const updated = [action, ...recent.filter(item => item !== action)].slice(0, 5);
        if (writeStoredToolList(RECENT_STORAGE_KEY, updated)) renderToolShortcuts();
    }

    document.addEventListener('click', event => {
        const favoriteToggle = event.target.closest('[data-favorite-toggle]');
        if (favoriteToggle) {
            const favorites = readStoredToolList(FAVORITES_STORAGE_KEY);
            const action = favoriteToggle.dataset.favoriteToggle;
            const updated = favorites.includes(action)
                ? favorites.filter(item => item !== action)
                : [...favorites, action];
            if (writeStoredToolList(FAVORITES_STORAGE_KEY, updated)) {
                updateFavoriteToggles();
                renderToolShortcuts();
                showToast(window.WorkspaceI18n.t(updated.includes(action) ? 'favoriteAdded' : 'favoriteRemoved'));
            }
            return;
        }

        const shortcut = event.target.closest('[data-run-tool]');
        if (shortcut) findToolAction(shortcut.dataset.runTool)?.click();
    });

    window.addEventListener('workspace-language-changed', () => {
        updateFavoriteToggles();
        renderToolShortcuts();
        filterTools();
    });

    function saveToHistory(text, type = 'Transformación') {
        if (!text || text.length < 3) return;
        try {
            let history = JSON.parse(localStorage.getItem('workspace_history') || '[]');
            const entry = {
                id: Date.now(),
                date: new Date().toLocaleTimeString(),
                type: type,
                snippet: text.slice(0, 100),
                fullText: text
            };
            history.unshift(entry);
            if (history.length > 10) history.pop();
            localStorage.setItem('workspace_history', JSON.stringify(history));
        } catch (e) {}
    }

    function renderHistory() {
        try {
            const history = JSON.parse(localStorage.getItem('workspace_history') || '[]');
            historyList.innerHTML = '';
            if (history.length === 0) {
                historyList.innerHTML = `<p class="file-hint">${window.WorkspaceI18n.t('emptyHistory')}</p>`;
                return;
            }
            history.forEach(item => {
                const div = document.createElement('div');
                div.className = 'history-item';
                const summary = document.createElement('div');
                const type = document.createElement('strong');
                const snippet = document.createElement('span');
                const date = document.createElement('small');
                type.textContent = `[${item.type}]`;
                snippet.className = 'history-snippet';
                snippet.textContent = item.snippet;
                date.textContent = item.date;
                summary.append(type, ' ', snippet);
                div.append(summary, date);
                div.addEventListener('click', () => {
                    mainInput.value = item.fullText;
                    updateStats();
                    historyModal.classList.add('hidden');
                });
                historyList.appendChild(div);
            });
        } catch (e) {
            historyList.innerHTML = '<p class="file-hint">Error al cargar historial.</p>';
        }
    }

    btnHistoryToggle.addEventListener('click', () => { renderHistory(); historyModal.classList.remove('hidden'); });
    closeHistoryBtn.addEventListener('click', () => historyModal.classList.add('hidden'));
    closeHistoryFooter.addEventListener('click', () => historyModal.classList.add('hidden'));
    clearHistoryBtn.addEventListener('click', () => {
        localStorage.removeItem('workspace_history');
        renderHistory();
        showToast(window.WorkspaceI18n.t('clearHistory'));
    });

    mainInput.addEventListener('input', () => {
        clearMediaPreview();
        updateStats();
    });
    mainOutput.addEventListener('input', updateStats);

    const examples = {
        json: '{\n  "user": "Ada",\n  "active": true,\n  "roles": ["admin", "editor"]\n}',
        yaml: 'user: Ada\nactive: true\nroles:\n  - admin\n  - editor',
        csv: 'name,role,active\nAda,admin,true\nGrace,editor,true',
        jwt: 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJzdWIiOiIxMjMiLCJuYW1lIjoiQWRhIn0.demo-signature'
    };
    document.querySelectorAll('[data-example]').forEach(button => {
        button.addEventListener('click', () => {
            clearMediaPreview();
            mainInput.value = examples[button.dataset.example];
            mainOutput.value = '';
            hideError();
            updateStats();
            mainInput.focus();
        });
    });
    const demoExamples = { format: 'json', 'csv-to-json': 'csv', 'jwt-decode': 'jwt' };
    document.querySelectorAll('[data-demo-action]').forEach(button => {
        button.addEventListener('click', () => {
            const action = button.dataset.demoAction;
            const example = examples[demoExamples[action]];
            if (!example) return;
            clearMediaPreview();
            mainInput.value = example;
            mainOutput.value = '';
            hideError();
            updateStats();
            findToolAction(action)?.click();
        });
    });

    function updateStats(byteLength) {
        const text = mainOutput.value || mainInput.value;
        const bytes = byteLength ?? new TextEncoder().encode(text).length;
        statsInfo.innerText = `${formatBytes(bytes)}`;
    }

    function formatBytes(bytes) {
        if (bytes === 0) return '0 B';
        const k = 1024;
        const sizes = ['B', 'KB', 'MB'];
        const i = Math.floor(Math.log(bytes) / Math.log(k));
        return parseFloat((bytes / Math.pow(k, i)).toFixed(1)) + ' ' + sizes[i];
    }

    function openRegexModal() {
        regexModal.classList.remove('hidden');
        if (mainInput.value && !regexTestText.value) regexTestText.value = mainInput.value;
        runLiveRegex();
    }
    function closeRegexModal() { regexModal.classList.add('hidden'); }
    
    [regexPatternInput, regexTestText, document.getElementById('flag-g'), document.getElementById('flag-i'), document.getElementById('flag-m')].forEach(el => {
        el.addEventListener('input', runLiveRegex);
    });

    function runLiveRegex() {
        const pattern = regexPatternInput.value;
        const text = regexTestText.value;
        regexResultsPanel.innerHTML = '';
        if (!pattern) return;
        const isG = document.getElementById('flag-g').checked;
        const isI = document.getElementById('flag-i').checked;
        const isM = document.getElementById('flag-m').checked;
        let flags = (isG ? 'g' : '') + (isI ? 'i' : '') + (isM ? 'm' : '');
        try {
            const regex = new RegExp(pattern, flags);
            let match;
            let count = 0;
            if (!isG) {
                match = regex.exec(text);
                if (match) renderMatchResult(match, count++);
            } else {
                while ((match = regex.exec(text)) !== null) {
                    renderMatchResult(match, count++);
                    if (match.index === regex.lastIndex) regex.lastIndex++;
                    if (count > 100) break;
                }
            }
        } catch (err) {
            const error = document.createElement('span');
            error.textContent = `Error: ${err.message}`;
            regexResultsPanel.replaceChildren(error);
        }
    }

    function renderMatchResult(match, index) {
        const div = document.createElement('div');
        const label = document.createElement('strong');
        const value = document.createElement('code');
        div.className = 'match-item';
        label.textContent = `#${index + 1}:`;
        value.textContent = match[0];
        div.append(label, ' ', value);
        regexResultsPanel.appendChild(div);
    }

    function closeDiffModal() { diffModal.classList.add('hidden'); }
    function openDiffModal() {
        if (!mainOutput.value) throw new Error('Necesita un resultado para comparar.');
        const diff = calculateLineDiff(mainInput.value, mainOutput.value);
        const fragment = document.createDocumentFragment();
        let added = 0;
        let removed = 0;
        diff.forEach(line => {
            const element = document.createElement('span');
            element.className = `diff-line ${line.type}`;
            element.textContent = `${line.type === 'added' ? '+ ' : line.type === 'removed' ? '- ' : '  '}${line.text}`;
            if (line.type === 'added') added++;
            if (line.type === 'removed') removed++;
            fragment.appendChild(element);
        });
        diffResultsPanel.replaceChildren(fragment);
        diffSummary.textContent = `${added} añadidas · ${removed} eliminadas`;
        diffModal.classList.remove('hidden');
    }

    function closeJsonpathModal() { jsonpathModal.classList.add('hidden'); }
    function renderJsonPathResults() {
        try {
            const matches = JSON.parse(queryJsonPath(mainInput.value, jsonpathQuery.value));
            jsonpathResultsPanel.replaceChildren();
            if (!matches.length) {
                const empty = document.createElement('span');
                empty.textContent = 'Sin coincidencias.';
                jsonpathResultsPanel.appendChild(empty);
                return;
            }
            const fragment = document.createDocumentFragment();
            matches.forEach(match => {
                const result = document.createElement('div');
                const path = document.createElement('strong');
                const value = document.createElement('code');
                result.className = 'jsonpath-result';
                path.textContent = match.path;
                value.textContent = JSON.stringify(match.value, null, 2);
                result.append(path, value);
                fragment.appendChild(result);
            });
            jsonpathResultsPanel.appendChild(fragment);
        } catch (error) {
            const message = document.createElement('span');
            message.textContent = `Error: ${error.message}`;
            jsonpathResultsPanel.replaceChildren(message);
        }
    }

    function openJsonpathModal() {
        jsonpathModal.classList.remove('hidden');
        renderJsonPathResults();
        jsonpathQuery.focus();
        jsonpathQuery.select();
    }

    function exportSession() {
        const session = {
            version: 1,
            exportedAt: new Date().toISOString(),
            theme: document.documentElement.getAttribute('data-theme') || 'default',
            input: mainInput.value,
            output: mainOutput.value
        };
        const blob = new Blob([JSON.stringify(session, null, 4)], { type: 'application/json;charset=utf-8' });
        const url = URL.createObjectURL(blob);
        const link = document.createElement('a');
        link.href = url;
        link.download = `workspace-session-${Date.now()}.json`;
        document.body.appendChild(link);
        link.click();
        link.remove();
        setTimeout(() => URL.revokeObjectURL(url), 0);
        showToast(window.WorkspaceI18n.t('exported'));
    }

    applyRegexBtn.addEventListener('click', () => {
        mainOutput.value = regexResultsPanel.innerText;
        updateStats();
        saveToHistory(mainOutput.value, 'REGEX');
        closeRegexModal();
    });
    cancelRegexBtn.addEventListener('click', closeRegexModal);
    closeRegexBtn.addEventListener('click', closeRegexModal);
    closeDiffBtn.addEventListener('click', closeDiffModal);
    cancelDiffBtn.addEventListener('click', closeDiffModal);
    closeJsonpathBtn.addEventListener('click', closeJsonpathModal);
    closeJsonpathFooter.addEventListener('click', closeJsonpathModal);
    jsonpathQuery.addEventListener('input', renderJsonPathResults);
    applyJsonpathBtn.addEventListener('click', () => {
        try {
            const matches = JSON.parse(queryJsonPath(mainInput.value, jsonpathQuery.value));
            mainOutput.value = JSON.stringify(matches.map(match => match.value), null, 4);
            updateStats();
            saveToHistory(mainOutput.value, 'JSONPATH');
            closeJsonpathModal();
        } catch (error) {
            showError('Error: ' + error.message);
        }
    });

    document.addEventListener('keydown', e => {
        if (e.key === 'Escape') {
            closeRegexModal();
            closeDiffModal();
            closeJsonpathModal();
        }
        if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
            e.preventDefault();
            toolSearch.focus();
            toolSearch.select();
            return;
        }
        if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') {
            e.preventDefault();
            document.querySelector('[data-action="format"]').click();
        }
    });

    function validateAndLintStructure(text) {
        if (!text.trim()) throw new Error('Campo vacío.');
        try {
            parseJSONSafe(text);
            return 'JSON Válido ✅';
        } catch (jsonErr) {
            if (window.jsyaml) {
                try {
                    window.jsyaml.load(text);
                    return 'YAML Válido ✅';
                } catch (yamlErr) {
                    throw new Error(`Sintaxis inválida.`);
                }
            }
            throw new Error('Error JSON');
        }
    }

    function toHex(str) { return Array.from(new TextEncoder().encode(str)).map(b => b.toString(16).padStart(2, '0')).join(' '); }
    function toBinary(str) { return Array.from(new TextEncoder().encode(str)).map(b => b.toString(2).padStart(8, '0')).join(' '); }
    
    async function cryptoHash(algorithm, str) {
        const buf = await crypto.subtle.digest(algorithm, new TextEncoder().encode(str));
        return Array.from(new Uint8Array(buf)).map(b => b.toString(16).padStart(2, '0')).join('');
    }

    document.addEventListener('click', async (e) => {
        const btn = e.target.closest('[data-action]');
        if (!btn) return;
        const action = btn.dataset.action;
        if (btn.closest('#actions-container')) rememberRecentTool(action);
        if (action === 'open-regex-modal') { openRegexModal(); return; }
        if (action === 'open-diff-modal') {
            hideError();
            try { openDiffModal(); } catch (error) { showError('Error: ' + error.message); }
            return;
        }
        if (action === 'open-jsonpath-modal') { openJsonpathModal(); return; }
        if (action === 'export-session') { exportSession(); return; }
        if (action === 'toggle-swap-columns') { gridSplit.classList.toggle('swapped'); return; }
        if (action === 'toggle-fullscreen') {
            const target = document.getElementById(btn.dataset.target);
            if (target) target.classList.toggle('fullscreen');
            return;
        }
        if (action !== 'copy' && action !== 'download') clearMediaPreview();
        
        const text = mainInput.value;
        hideError();
        try {
            let result = '';
            switch (action) {
                case 'format': result = JSON.stringify(parseJSONSafe(text), null, 4); break;
                case 'format-sql': {
                    const indent = sqlIndent.value === 'tab' ? '\t' : ' '.repeat(Number(sqlIndent.value));
                    result = window.SqlFormatter.format(text, { indent });
                    break;
                }
                case 'format-html': result = formatHtml(text); break;
                case 'format-css': result = formatCss(text); break;
                case 'format-js': result = formatJavaScript(text); break;
                case 'color-info': result = colorInfo(text); break;
                case 'minify': result = JSON.stringify(parseJSONSafe(text)); break;
                case 'lint-check': result = validateAndLintStructure(text); break;
                case 'json-to-yaml': result = window.jsyaml ? window.jsyaml.dump(parseJSONSafe(text)) : ''; break;
                case 'yaml-to-json': result = window.jsyaml ? JSON.stringify(window.jsyaml.load(text), null, 4) : ''; break;
                case 'json-to-csv': result = jsonToCsv(text); break;
                case 'csv-to-json': result = csvToJson(text); break;
                case 'mock-json': result = generateMockJson(text); break;
                case 'sort-json': result = sortJson(text); break;
                case 'json-to-typescript': result = jsonToTypeScript(text); break;
                case 'encode': result = btoa(unescape(encodeURIComponent(text))); break;
                case 'decode': result = decodeURIComponent(escape(atob(text.trim()))); break;
                case 'url-encode': result = encodeURIComponent(text); break;
                case 'url-decode': result = decodeURIComponent(text); break;
                case 'jwt-decode': result = decodeJWT(text); break;
                case 'hex-encode': result = toHex(text); break;
                case 'bin-encode': result = toBinary(text); break;
                case 'sha1-hash': result = await cryptoHash('SHA-1', text); break;
                case 'sha256-hash': result = await cryptoHash('SHA-256', text); break;
                case 'sha512-hash': result = await cryptoHash('SHA-512', text); break;
                case 'html-entities': result = escapeHtml(text); break;
                case 'camelcase': result = toCamelCase(text); break;
                case 'snakecase': result = toSnakeCase(text); break;
                case 'kebabcase': result = toKebabCase(text); break;
                case 'upper': result = text.toUpperCase(); break;
                case 'lower': result = text.toLowerCase(); break;
                case 'diff-check':
                    if (!mainOutput.value) throw new Error('Necesita un resultado para comparar.');
                    result = text === mainOutput.value
                        ? 'Los textos son iguales.'
                        : `Los textos son diferentes.\nEntrada: ${text.split('\n').length} líneas\nResultado: ${mainOutput.value.split('\n').length} líneas`;
                    break;
                case 'timestamp': result = convertTimestamp(text); break;
                case 'timestamp-now': result = String(Math.floor(Date.now() / 1000)); break;
                case 'unique-lines': result = uniqueLines(text); break;
                case 'uuid': result = crypto.randomUUID(); break;
                case 'generate-password': result = generatePassword(text); break;
                case 'clear':
                    mainInput.value = '';
                    mainOutput.value = '';
                    updateStats();
                    return;
                case 'swap':
                    if (mainOutput.value) {
                        mainInput.value = mainOutput.value;
                        mainOutput.value = '';
                        updateStats();
                    }
                    return;
                case 'copy':
                    if (mainOutput.value) {
                        await copyText(mainOutput.value);
                        showToast(window.WorkspaceI18n.t('copied'));
                    }
                    return;
                case 'download':
                    if (!mainOutput.value) return;
                    const blob = new Blob([mainOutput.value], { type: 'text/plain;charset=utf-8' });
                    const url = URL.createObjectURL(blob);
                    const a = document.createElement('a'); a.href = url; a.download = 'data.txt'; a.click();
                    setTimeout(() => URL.revokeObjectURL(url), 0);
                    showToast(window.WorkspaceI18n.t('downloadStarted'));
                    return;
            }
            mainOutput.value = result;
            updateStats();
            saveToHistory(result, action.toUpperCase());
        } catch (err) {
            mainOutput.value = '';
            updateStats();
            showError('Error: ' + err.message);
        }
    });

    function decodeJWT(token) {
        const parts = token.trim().split('.');
        if (parts.length !== 3) throw new Error('JWT inválido');
        const parsePart = (str) => {
            const base64 = str.replace(/-/g, '+').replace(/_/g, '/');
            const padded = base64.padEnd(Math.ceil(base64.length / 4) * 4, '=');
            return parseJSONSafe(decodeURIComponent(escape(atob(padded))));
        };
        return JSON.stringify({ header: parsePart(parts[0]), payload: parsePart(parts[1]), signature: parts[2] }, null, 4);
    }

    async function copyText(text) {
        if (navigator.clipboard && window.isSecureContext) {
            await navigator.clipboard.writeText(text);
            return;
        }
        const copyArea = document.createElement('textarea');
        copyArea.value = text;
        copyArea.setAttribute('readonly', '');
        copyArea.style.position = 'fixed';
        copyArea.style.opacity = '0';
        document.body.appendChild(copyArea);
        copyArea.select();
        const copied = document.execCommand('copy');
        copyArea.remove();
        if (!copied) throw new Error('No se pudo copiar al portapapeles.');
    }

    function escapeHtml(str) {
        return str.replace(/[&<>"']/g, character => ({
            '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
        })[character]);
    }
    function toCamelCase(str) { return str.replace(/[^a-zA-Z0-9]+(.)/g, (_, c) => c.toUpperCase()).replace(/^[A-Z]/, c => c.toLowerCase()); }
    function toSnakeCase(str) { return str.replace(/([a-z])([A-Z])/g, "$1_$2").replace(/[^a-zA-Z0-9]+/g, "_").toLowerCase(); }
    function toKebabCase(str) { return str.replace(/([a-z])([A-Z])/g, "$1-$2").replace(/[^a-zA-Z0-9]+/g, "-").toLowerCase(); }
    
    function convertTimestamp(input) {
        const value = input.trim();
        if (!/^-?\d+$/.test(value)) throw new Error('Timestamp inválido.');
        const num = Number(value);
        if (!Number.isSafeInteger(num)) throw new Error('Timestamp fuera de rango.');
        const date = new Date(num > 9999999999 ? num : num * 1000);
        if (Number.isNaN(date.getTime())) throw new Error('Timestamp inválido.');
        return date.toISOString();
    }

    dropZone.addEventListener('dragover', e => { e.preventDefault(); dropZone.classList.add('dragover'); });
    dropZone.addEventListener('dragleave', () => dropZone.classList.remove('dragover'));
    dropZone.addEventListener('drop', e => {
        e.preventDefault(); dropZone.classList.remove('dragover');
        if (e.dataTransfer.files.length > 0) handleFile(e.dataTransfer.files[0]);
    });
    
    dropzoneBox.addEventListener('click', () => fileInput.click());
    dropzoneBox.addEventListener('keydown', e => {
        if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            fileInput.click();
        }
    });
    fileInput.addEventListener('change', e => {
        if (e.target.files.length > 0) handleFile(e.target.files[0]);
        fileInput.value = '';
    });
    
    function handleFile(file) {
        if (!mediaPreviewCard.classList.contains('hidden')) {
            mainOutput.value = '';
            updateStats();
        }
        clearMediaPreview();
        hideError();
        if (file.size > MAX_FILE_SIZE) { showError(window.WorkspaceI18n.t('fileTooLarge')); return; }
        if (isMediaFile(file)) { handleMediaFile(file); return; }
        const reader = new FileReader();
        reader.onload = e => { mainInput.value = e.target.result; updateStats(); };
        reader.onerror = () => showError(window.WorkspaceI18n.t('textFileReadError'));
        reader.readAsText(file);
    }

    function isMediaFile(file) {
        return file.type.startsWith('image/')
            || isVideoFile(file)
            || /\.(avif|bmp|gif|jpe?g|png|svg|webp)$/i.test(file.name);
    }

    function isVideoFile(file) {
        return file.type.startsWith('video/') || /\.(3gp|m4v|mkv|mov|mp4|ogv|webm)$/i.test(file.name);
    }

    function handleMediaFile(file) {
        mediaPreviewUrl = URL.createObjectURL(file);
        mediaPreviewCard.classList.remove('hidden');
        mediaFileName.textContent = file.name;
        mediaFileType.textContent = file.type || 'application/octet-stream';
        mediaOriginalSize.textContent = formatBytes(file.size);
        mediaBase64Size.textContent = '…';
        mediaDimensions.textContent = '—';

        if (isVideoFile(file)) {
            mediaPreviewVideo.classList.remove('hidden');
            mediaPreviewVideo.src = mediaPreviewUrl;
            mediaPreviewVideo.onloadedmetadata = () => {
                const dimensions = `${mediaPreviewVideo.videoWidth} × ${mediaPreviewVideo.videoHeight} px`;
                mediaDimensions.textContent = Number.isFinite(mediaPreviewVideo.duration)
                    ? `${dimensions} · ${formatMediaDuration(mediaPreviewVideo.duration)}`
                    : dimensions;
            };
        } else {
            mediaPreviewImage.classList.remove('hidden');
            mediaPreviewImage.alt = file.name;
            mediaPreviewImage.src = mediaPreviewUrl;
            mediaPreviewImage.onload = () => {
                mediaDimensions.textContent = `${mediaPreviewImage.naturalWidth} × ${mediaPreviewImage.naturalHeight} px`;
            };
        }

        const reader = new FileReader();
        activeMediaReader = reader;
        reader.onload = e => {
            if (activeMediaReader !== reader) return;
            activeMediaReader = null;
            if (typeof e.target.result !== 'string') {
                clearMediaPreview();
                showError(window.WorkspaceI18n.t('mediaFileReadError'));
                return;
            }
            mainOutput.value = e.target.result;
            mediaBase64Size.textContent = formatBytes(e.target.result.length);
            updateStats(e.target.result.length);
            showToast(window.WorkspaceI18n.t('mediaEncoded'));
        };
        reader.onerror = () => {
            if (activeMediaReader !== reader) return;
            activeMediaReader = null;
            clearMediaPreview();
            showError(window.WorkspaceI18n.t('mediaFileReadError'));
        };
        reader.readAsDataURL(file);
    }

    function clearMediaPreview() {
        if (activeMediaReader?.readyState === FileReader.LOADING) activeMediaReader.abort();
        activeMediaReader = null;
        if (mediaPreviewUrl) URL.revokeObjectURL(mediaPreviewUrl);
        mediaPreviewUrl = '';
        mediaPreviewImage.onload = null;
        mediaPreviewImage.removeAttribute('src');
        mediaPreviewImage.classList.add('hidden');
        mediaPreviewVideo.pause();
        mediaPreviewVideo.onloadedmetadata = null;
        mediaPreviewVideo.removeAttribute('src');
        mediaPreviewVideo.load();
        mediaPreviewVideo.classList.add('hidden');
        mediaPreviewCard.classList.add('hidden');
    }

    function formatMediaDuration(seconds) {
        const totalSeconds = Math.floor(seconds);
        const hours = Math.floor(totalSeconds / 3600);
        const minutes = Math.floor((totalSeconds % 3600) / 60);
        const remainingSeconds = totalSeconds % 60;
        const formattedTime = `${String(minutes).padStart(2, '0')}:${String(remainingSeconds).padStart(2, '0')}`;
        return hours ? `${hours}:${formattedTime}` : formattedTime;
    }
    
    function showError(msg) { errorMessage.innerText = msg; errorBox.classList.remove('hidden'); }
    function hideError() {
        errorBox.classList.add('hidden');
        errorMessage.textContent = '';
    }
    
    function showToast(msg) {
        toast.innerText = msg; toast.classList.add('show');
        setTimeout(() => toast.classList.remove('show'), 2500);
    }
});


