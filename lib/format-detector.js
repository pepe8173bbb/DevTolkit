/* Lightweight, local format detection for Workspace Pro. */
(function (window) {
    'use strict';

    function detectFormat(text) {
        const value = String(text || '').trim();
        if (!value) return { id: 'empty', label: 'Sin datos', action: null };

        if (/^[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+$/.test(value)) {
            return { id: 'jwt', label: 'JWT', action: 'jwt-decode' };
        }

        try {
            JSON.parse(value);
            return { id: 'json', label: 'JSON', action: 'format' };
        } catch (_) {
            // Continue with less strict format checks.
        }

        if (/^(?:https?:\/\/|mailto:|\/[\w\-./])/i.test(value)) {
            return { id: 'text', label: 'Texto / URL', action: 'url-encode' };
        }

        if (/^-?\d+$/.test(value) && value.length >= 10) {
            return { id: 'timestamp', label: 'Timestamp', action: 'timestamp' };
        }

        const lines = value.split(/\r?\n/).filter(Boolean);
        if (lines.length > 1 && lines[0].includes(',')) {
            const headerColumns = (lines[0].match(/,/g) || []).length + 1;
            const consistent = lines.slice(1).every(line => (line.match(/,/g) || []).length + 1 === headerColumns);
            if (consistent) return { id: 'csv', label: 'CSV', action: 'csv-to-json' };
        }

        if (/^(SELECT|INSERT|UPDATE|DELETE|WITH)\b/i.test(value)) {
            return { id: 'sql', label: 'SQL', action: 'format-sql' };
        }

        if (/^<!DOCTYPE|^<([a-z][\w-]*)(\s|>)/i.test(value)) {
            return { id: 'html', label: 'HTML', action: 'format-html' };
        }

        if (value.includes('\n') && /^[\w.-]+:\s*/m.test(value)) {
            return { id: 'yaml', label: 'YAML', action: 'yaml-to-json' };
        }

        return { id: 'text', label: 'Texto', action: 'unique-lines' };
    }

    window.WorkspaceFormatDetector = Object.freeze({ detectFormat });
})(window);
