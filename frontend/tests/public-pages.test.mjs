import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
const ler = caminho => readFileSync(new URL(caminho,import.meta.url),'utf8');

test('Pages publica as abas com URL /exec aprovada',()=>{
 const workflow=ler('../../.github/workflows/pages.yml');
 const app=ler('../src/App.tsx');
 assert.ok(workflow.includes('apps_script_url:'));
 assert.ok(workflow.includes('VITE_APPS_SCRIPT_URL: ${{ inputs.apps_script_url }}'));
 assert.ok(workflow.includes("VITE_CATALOG_ONLY: 'false'"));
 assert.ok(workflow.includes('[A-Za-z0-9_-]+/exec$'));
 assert.ok(app.includes("import Avaliacao from './Avaliacao'"));
 assert.ok(app.includes("import Ranking from './Ranking'"));
 assert.ok(app.includes("<Avaliacao key={rota} url={url}"));
 assert.ok(app.includes("<Ranking url={url}/>"));
 assert.ok(!app.includes('Abrir formulário de avaliação'));
 assert.ok(!app.includes('pagina=admin'));
});
