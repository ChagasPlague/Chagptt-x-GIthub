import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';

const file = path => readFileSync(new URL('../../backend/' + path, import.meta.url), 'utf8');

test('código associado a um projeto não autoriza outro', () => {
 const contexto = vm.createContext({});
 vm.runInContext(file('Avaliacoes.js'), contexto);
 const validar = contexto.validarVinculoCodigo_;
 const registro = ['hash', true, new Date(), 'NAC-001'];
 assert.equal(validar(registro, 'NAC-001', false), true);
 assert.equal(validar(registro, 'NAC-001', true), true);
 assert.throws(() => validar(registro, 'NAC-002', false), /não autoriza/);
 assert.throws(() => validar(registro, 'EXT-001', true), /não autoriza/);
 assert.throws(() => validar(['hash', false, null, 'NAC-001'], 'NAC-001', false), /não autorizado/);
 assert.throws(() => validar(null, 'NAC-001', false), /não autorizado/);
});

test('códigos antigos só são bloqueados quando o vínculo for obrigatório', () => {
 const contexto = vm.createContext({});
 vm.runInContext(file('Avaliacoes.js'), contexto);
 const validar = contexto.validarVinculoCodigo_;
 const antigo = ['hash', true, new Date()];
 assert.equal(validar(antigo, 'NAC-001', false), true);
 assert.equal(validar(antigo, 'EXT-001', false), true);
 assert.throws(() => validar(antigo, 'NAC-001', true), /vinculado/);
 assert.throws(() => validar(['hash', true, null, 'qualquer'], 'NAC-001', false), /Vínculo/);
 assert.equal(validar(['hash', true, null, ' ext-005 '], 'EXT-005', true), true);
});

test('o servidor consulta vínculo e configuração antes de gravar avaliação', () => {
 const fonte = file('Avaliacoes.js');
 assert.ok(fonte.includes('validarVinculoCodigo_('));
 assert.ok(fonte.includes('configuracao.exigir_vinculo_codigo_projeto === true'));
 assert.ok(fonte.indexOf('validarVinculoCodigo_(', fonte.indexOf('function registrarAvaliacao')) <
   fonte.indexOf("aba.getRange(linha, 1, 1, registro.length)"));
 assert.ok(fonte.includes("a[1] === hash &&") && fonte.includes("a[2] === projeto"));
});

test('migração adiciona coluna e configuração sem descartar dados antigos', () => {
 const db = file('Database.js');
 assert.ok(db.includes("'projeto_autorizado'"));
 assert.ok(db.includes("'exigir_vinculo_codigo_projeto', false"));
 assert.ok(db.includes("aba.getRange(1, 4).setValue('projeto_autorizado')"));
 assert.ok(db.includes("if (!existentes.length)"));
});

test('emissão equilibrada exige autorização do dono e associa cada código a um projeto', () => {
 const contexto = vm.createContext({PropertiesService:{
   getScriptProperties: () => ({getProperty: () => null})
 }});
 vm.runInContext(file('Codigos.js'), contexto);
 assert.throws(() => contexto.gerarCodigosEquilibrados_(), /Confirme a emissão/);
 const fonte = file('Codigos.js');
 assert.ok(fonte.includes('originais.push(projeto'));
 assert.ok(fonte.includes('linhas.push([hash, true, agora, projeto])'));
 assert.ok(fonte.includes("props.deleteProperty('CONFIRMAR_EMISSAO_EQUILIBRADA')"));
 assert.ok(!/^function gerarCodigosEquilibrados\(/m.test(fonte));
});

test('ranking permite pesquisa e filtros sem recalcular posições', () => {
 const html = readFileSync(new URL('../../backend/Index.html', import.meta.url),'utf8');
 const script = html.match(/<script>([\s\S]*?)<\/script>/)?.[1];
 assert.ok(script);
 assert.doesNotThrow(() => new vm.Script(script));
 for (const id of ['buscaRanking', 'situacaoRanking', 'contagemRanking']) {
   assert.ok(html.includes('id="' + id + '"'), id);
 }
 assert.ok(script.includes("normalizar(p.id + ' ' + p.titulo).includes(termo)"));
 assert.ok(script.includes("valor.startsWith('EXT-')"));
 assert.ok(script.includes("valor.startsWith('NAC-')"));
 assert.ok(script.includes("p.posicao + 'º'"));
 assert.ok(script.includes('rankingCarregado = resposta'));
});
