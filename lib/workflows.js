/* Reusable, local transformation workflows for Workspace Pro. */
(function (window) {
    'use strict';

    const WORKFLOWS = [
        {
            id: 'prepare-json',
            name: 'Preparar JSON',
            description: 'Formatea y ordena las claves.',
            nameKey: 'workflowPrepareJson',
            descriptionKey: 'workflowPrepareJsonDescription',
            formats: ['json'],
            steps: ['format', 'sort-json'],
            icon: '{ }'
        },
        {
            id: 'csv-to-api',
            name: 'CSV a API',
            description: 'Convierte CSV a JSON limpio.',
            nameKey: 'workflowCsvApi',
            descriptionKey: 'workflowCsvApiDescription',
            formats: ['csv'],
            steps: ['csv-to-json', 'format'],
            icon: 'CSV'
        },
        {
            id: 'inspect-jwt',
            name: 'Inspeccionar JWT',
            description: 'Decodifica cabecera y payload.',
            nameKey: 'workflowInspectJwt',
            descriptionKey: 'workflowInspectJwtDescription',
            formats: ['jwt'],
            steps: ['jwt-decode'],
            icon: 'JWT'
        },
        {
            id: 'json-types',
            name: 'JSON a TypeScript',
            description: 'Infiere interfaces desde un objeto.',
            nameKey: 'workflowJsonTypes',
            descriptionKey: 'workflowJsonTypesDescription',
            formats: ['json'],
            steps: ['json-to-typescript'],
            icon: 'TS'
        }
    ];

    window.WorkspaceWorkflows = Object.freeze({
        list: () => WORKFLOWS.map(workflow => ({ ...workflow, steps: [...workflow.steps], formats: [...workflow.formats] })),
        find: id => {
            const workflow = WORKFLOWS.find(item => item.id === id);
            return workflow ? { ...workflow, steps: [...workflow.steps], formats: [...workflow.formats] } : null;
        }
    });
})(window);
