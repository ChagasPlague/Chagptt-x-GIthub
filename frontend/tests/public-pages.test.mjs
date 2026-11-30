import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';

const ler = caminho => readFileSync(new URL(caminho,import.meta.url),'utf8');

test('GitHub Pages disponibiliza avaliar e ranking apenas com URL validada',()=>{
 const workflow=ler('../../.github/workflows/pages.yml');
 const app=ler('../src/App.tsx');
 assert.match(workflow,/apps_script_url:/);
 assert.match(workflow,/APP_SCRIPT_URL: \\\$\\{\\{ inputs\\.apps_script_url \\}\\}/);
 assert.match(workflow,/VITE_APPS_SCRIPT_URL: \\\$\\{\\{ inputs\\.apps_script_url \\}\\}/);
 assert.match(workflow,/VITE_CATALOG_ONLY: 'false'/);
 assert.match(workflow,/\/exec\\$/);
 assert.match(app,/rel="noopener noreferrer"/);
 assert.match(app,/rota==='ranking'\\?'\\?pagina=ranking'/);
 assert.match(app,/rota\\.startsWith\\('avaliar\\/'\\)/);
 assert.doesNotMatch(app,/pagina=admin/);
});
