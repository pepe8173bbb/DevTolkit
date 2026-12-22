'use strict';

const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const test = require('node:test');
const vm = require('node:vm');

const root = path.resolve(__dirname, '..');

function loadBrowserModule(relativePath, context = {}) {
    const browserWindow = { ...context };
    const source = fs.readFileSync(path.join(root, relativePath), 'utf8');
    vm.runInNewContext(source, {
        window: browserWindow,
        document: { addEventListener() {} },
        Object,
        String,
        JSON,
        Number,
        Set,
        Array,
        RegExp
    });
    return browserWindow;
}

test('format detector identifies JSON, CSV and JWT', () => {
    const browser = loadBrowserModule('lib/format-detector.js');
    const detector = browser.WorkspaceFormatDetector;

    assert.deepEqual(
        JSON.parse(JSON.stringify(detector.detectFormat('{"z":1,"a":2}'))),
        { id: 'json', label: 'JSON', action: 'format' }
    );
    assert.equal(detector.detectFormat('name,role\nAda,admin').id, 'csv');
    assert.equal(detector.detectFormat('eyJhbGciOiJIUzI1NiJ9.eyJuYW1lIjoiQWRhIn0.signature').id, 'jwt');
});

test('workflows expose complete and independent definitions', () => {
    const browser = loadBrowserModule('lib/workflows.js');
    const workflows = browser.WorkspaceWorkflows;
    const list = JSON.parse(JSON.stringify(workflows.list()));

    assert.equal(list.length, 4);
    assert.equal(workflows.find('prepare-json').steps.join(','), 'format,sort-json');
    assert.equal(workflows.find('csv-to-api').steps.join(','), 'csv-to-json,format');
    assert.equal(workflows.find('inspect-jwt').steps.join(','), 'jwt-decode');
    assert.equal(workflows.find('json-types').steps.join(','), 'json-to-typescript');
});

test('HTML loads enhancement modules and service worker caches them', () => {
    const html = fs.readFileSync(path.join(root, 'index.html'), 'utf8');
    const serviceWorker = fs.readFileSync(path.join(root, 'sw.js'), 'utf8');

    for (const asset of [
        'lib/format-detector.js',
        'lib/workflows.js',
        'lib/workspace-enhancements.js'
    ]) {
        assert.ok(html.includes(asset), `index.html does not load ${asset}`);
        assert.ok(serviceWorker.includes(asset), `service worker does not cache ${asset}`);
    }

    assert.ok(!html.includes('fonts.googleapis.com'), 'HTML still depends on an external font');
    assert.ok(html.includes('lib/workspace-enhancements.js?v=1.1'), 'enhancement script is not cache-busted');
    assert.ok(serviceWorker.includes('v5.6-pwa'), 'service worker cache is not versioned for the fix');
    assert.ok(serviceWorker.includes('networkResponse'), 'service worker does not prefer fresh network responses');
});

test('English and Spanish translations include workflow labels', () => {
    const i18nSource = fs.readFileSync(path.join(root, 'lib/i18n.js'), 'utf8');
    assert.equal(typeof i18nSource, 'string');
    assert.match(i18nSource, /workflowPrepareJson:\s*'Preparar JSON'/);
    assert.match(i18nSource, /workflowPrepareJson:\s*'Prepare JSON'/);
});
