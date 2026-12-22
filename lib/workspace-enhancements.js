/* UI bridge for format detection and reusable local workflows. */
(function () {
    'use strict';

    function wait(milliseconds) {
        return new Promise(resolve => setTimeout(resolve, milliseconds));
    }

    document.addEventListener('DOMContentLoaded', () => {
        const input = document.getElementById('main-input');
        const output = document.getElementById('main-output');
        const detector = document.getElementById('format-detector');
        const detectorLabel = document.getElementById('detected-format');
        const detectorAction = document.getElementById('detector-action');
        const workflowList = document.getElementById('workflow-list');
        const workflowStatus = document.getElementById('workflow-status');

        if (!input || !output || !detector || !workflowList) return;

        let activeWorkflow = null;
        let detection = null;

        function translate(key, fallback) {
            if (!window.WorkspaceI18n) return fallback;
            const translated = window.WorkspaceI18n.t(key);
            return translated && translated !== key ? translated : fallback;
        }

        function updateDetection() {
            if (!window.WorkspaceFormatDetector) return;
            detection = window.WorkspaceFormatDetector.detectFormat(input.value);
            detector.dataset.format = detection.id;
            detectorLabel.textContent = detection.id === 'empty'
                ? translate('waitingForData', 'Esperando datos')
                : `${translate('detectedFormat', 'Detectado')}: ${detection.label}`;
            detectorAction.hidden = !detection.action;
            detectorAction.textContent = detection.action
                ? `${translate('useTool', 'Usar herramienta')} · ${detection.label}`
                : '';
            detectorAction.dataset.action = detection.action || '';
        }

        function renderWorkflows() {
            if (!window.WorkspaceWorkflows) return;
            const fragment = document.createDocumentFragment();
            window.WorkspaceWorkflows.list().forEach(workflow => {
                const card = document.createElement('article');
                card.className = 'workflow-card';

                const icon = document.createElement('span');
                icon.className = 'workflow-icon';
                icon.textContent = workflow.icon;

                const copy = document.createElement('div');
                copy.className = 'workflow-copy';
                const title = document.createElement('strong');
                title.textContent = translate(workflow.nameKey, workflow.name);
                const description = document.createElement('span');
                description.textContent = translate(workflow.descriptionKey, workflow.description);
                copy.append(title, description);

                const button = document.createElement('button');
                button.type = 'button';
                button.className = 'workflow-run';
                button.dataset.workflowId = workflow.id;
                button.textContent = translate('workflowRun', 'Ejecutar');

                card.append(icon, copy, button);
                fragment.appendChild(card);
            });
            workflowList.replaceChildren(fragment);
        }

        async function runWorkflow(workflowId) {
            if (activeWorkflow) return;
            const workflow = window.WorkspaceWorkflows.find(workflowId);
            if (!workflow) return;
            if (!input.value.trim()) {
                workflowStatus.textContent = 'Carga o pega datos para ejecutar el workflow.';
                input.focus();
                return;
            }

            activeWorkflow = workflowId;
            workflowStatus.textContent = `Ejecutando ${workflow.name}…`;
            workflowList.setAttribute('aria-busy', 'true');
            output.value = '';

            try {
                for (const step of workflow.steps) {
                    const button = document.querySelector(`#actions-container [data-action="${step}"]`);
                    if (!button) throw new Error(`Herramienta no disponible: ${step}`);
                    button.click();
                    await wait(30);
                    if (!output.value) {
                        const error = document.getElementById('error-message');
                        if (error && error.textContent) throw new Error(error.textContent);
                    }
                    input.value = output.value;
                    output.value = '';
                }
                output.value = input.value;
                workflowStatus.textContent = `${workflow.name} completado localmente.`;
            } catch (error) {
                workflowStatus.textContent = `No se pudo completar: ${error.message}`;
            } finally {
                workflowList.removeAttribute('aria-busy');
                activeWorkflow = null;
            }
        }

        input.addEventListener('input', updateDetection);
        detectorAction.addEventListener('click', () => {
            if (!detection || !detection.action) return;
            const button = document.querySelector(`#actions-container [data-action="${detection.action}"]`);
            button?.click();
        });
        workflowList.addEventListener('click', event => {
            const button = event.target.closest('[data-workflow-id]');
            if (!button) return;
            runWorkflow(button.dataset.workflowId);
        });
        window.addEventListener('workspace-language-changed', () => {
            renderWorkflows();
            updateDetection();
        });

        renderWorkflows();
        updateDetection();
    });
})();
