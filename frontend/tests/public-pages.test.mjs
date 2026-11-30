import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';

const ler = caminho => readFileSync(new URL(caminho,import.meta.url),'utf8');

test('GitHub Pages publica abas e exige endpoint validado',()=>{
 const workflow=ler('../../.github/workflows/pages.yml');
 const app=ler('../src/App.tsx');
 assert.ok(workflow.includes('apps_script_url:'));
 assert.ok(workflow.includes('APP_SCRIPT_URL: ${{ inputs.apps_script_url }}'));
 assert.ok(workflow.includes('VITE_APPS_SCRIPT_URL: ${{ inputs.apps_script_url }}'));
 assert.ok(workflow.includes("VITE_CATALOG_ONLY: 'false'"));
 assert.ok(workflow.includes('[A-Za-z0-9_-]+/exec$'));
 assert.ok(app.includes('rel="noopener noreferrer"'));
 assert.ok(app.includes("rota==='ranking'?'?pagina=ranking'"));
 assert.ok(app.includes("rota.startsWith('avaliar/')"));
 assert.ok(!app.includes('pagina=admin'));
});
