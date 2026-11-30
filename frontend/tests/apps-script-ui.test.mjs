import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';

const html = readFileSync(new URL('../../backend/Index.html', import.meta.url), 'utf8');

test('Apps Script modernizado preserva sintaxe e Google RPC', () => {
 const match = html.match(/<script>([\s\S]*?)<\/script>/);
 assert.ok(match, 'script inline');
 assert.doesNotThrow(() => new vm.Script(match[1]));
 for (const metodo of ['obterProjetos()', 'obterStatusVotacao()', 'registrarAvaliacao(dados)', "obterRanking($('modalidadeRanking').value)"]) {
   assert.ok(match[1].includes(metodo), metodo);
 }
 assert.ok(html.includes('id="formAvaliacao"'));
 assert.ok(html.includes('id="enviar" type="submit" disabled'));
 assert.ok(html.includes('id="notaFinal"'));
 assert.ok(html.includes('id="listaRanking"'));
});

test('Apps Script acompanha catálogo público sem lista de sugestões', () => {
 for (const id of ['buscaGhost','buscaDigitada','buscaSugestao','alternarFiltros','filtros',
                  'modalidade','area','dia','ordenacao','paginacao','paginaAnterior','paginaSeguinte']) {
   assert.ok(html.includes('id="' + id + '"'), id);
 }
 assert.ok(html.includes('Ideias que transformam.'));
 assert.ok(html.includes('sugestaoDeTitulo'));
 assert.ok(html.includes("evento.key === 'Tab'"));
 assert.ok(html.includes("evento.key === 'ArrowRight'"));
 assert.ok(html.includes('projetosPorPagina = 12'));
 assert.ok(html.includes('.filtros[hidden]{display:none!important}'));
 assert.ok(!html.includes('Conheça. Explore. Avalie.'));
 assert.ok(!html.includes('id="listaSugestoes"'));
});

test('Notas exibidas continuam ponderadas com os quatro pesos oficiais', () => {
 assert.ok(html.includes("['Criatividade e inovação', 30]"));
 assert.ok(html.includes("['Clareza da apresentação', 30]"));
 assert.ok(html.includes("['Relevância e impacto', 25]"));
 assert.ok(html.includes("['Demonstração e resultados', 15]"));
 assert.ok(html.includes("s + n * criterios[i][1], 0"));
 assert.ok(html.includes("total.toFixed(2).replace('.', ',')"));
});
