import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {buscarProjetos,sugerirTitulo} from '../src/buscaRapida.ts';
const ler=(p)=>readFileSync(new URL(p,import.meta.url),'utf8');
const projetos=JSON.parse(ler('../src/data/projetos.json'));

test('ranking: sugestão fantasma corresponde ao começo do título digitado',()=>{
 const cons=sugerirTitulo(projetos,'Cons');
 assert.equal(cons?.id,'EXT-001');
 assert.equal(sugerirTitulo(projetos,'Cons '),null);
 assert.equal(sugerirTitulo(projetos,'C'),null);
 assert.equal(sugerirTitulo([{id:'NAC-001',titulo:'PROJETO DE LEITURA'}],'leitura'),null);
});
test('pesquisa instantânea aceita títulos, códigos e palavras em ordem livre',()=>{
 const id=buscarProjetos(projetos,'EXT-001');
 assert.equal(id.length,1);
 assert.equal(id[0].id,'EXT-001');
 const nome=buscarProjetos(projetos,'comunidade leitores');
 assert.ok(nome.some(p=>p.id==='EXT-001'));
 const semAcento=buscarProjetos(projetos,'ciencias humanas',p=>p.area_tematica);
 assert.ok(semAcento.length>=1);
 assert.ok(buscarProjetos(projetos,'palavra-impossivel').length===0);
 assert.equal(buscarProjetos(projetos,'').length,46);
});
test('ranking preserva ordem e posições após a filtragem local',()=>{
 const ranking=[
  {id:'NAC-002',titulo:'Leitura na escola',posicao:1},
  {id:'NAC-003',titulo:'Educação ambiental',posicao:2},
  {id:'NAC-001',titulo:'Leitura e conhecimento',posicao:3}
 ];
 const encontrados=buscarProjetos(ranking,'leitura');
 assert.deepEqual(encontrados.map(p=>p.id),['NAC-002','NAC-001']);
 assert.deepEqual(encontrados.map(p=>p.posicao),[1,3]);
});
test('ranking mantém ghost inline e cartões filtrados, sem dropdown de sugestões',()=>{
 const ranking=ler('../src/Ranking.tsx');
 const css=ler('../src/styles.css');
 assert.ok(ranking.includes('className="ranking-search-ghost"'));
 assert.ok(ranking.includes('buscarProjetos(dados.projetos,busca)'));
 assert.ok(ranking.includes("evento.key==='Tab'||evento.key==='Enter'"));
 assert.ok(ranking.includes("evento.key==='ArrowRight'"));
 assert.ok(ranking.includes('classificados.map(p=><CartaoRanking'));
 assert.ok(ranking.includes('aguardando.map(p=><CartaoRanking'));
 assert.ok(css.includes('.ranking-search-stack'));
 assert.ok(!ranking.includes('role="listbox"'));
});
test('avaliação tem busca, filtros, resultados limitados e escolha confirmada',()=>{
 const avaliacao=ler('../src/Avaliacao.tsx');
 const seletor=ler('../src/SeletorProjeto.tsx');
 const css=ler('../src/styles.css');
 assert.ok(avaliacao.includes('<SeletorProjeto valor={projeto}'));
 assert.ok(avaliacao.includes('setNotas([0,0,0,0])'));
 assert.ok(seletor.includes('const limite=8;'));
 assert.ok(seletor.includes('placeholder="Digite o nome, código ou área do projeto"'));
 assert.ok(seletor.includes("['TODOS','Todas']"));
 assert.ok(seletor.includes("['NAC','Nacional']"));
 assert.ok(seletor.includes("['EXT','Extensão']"));
 assert.ok(seletor.includes("role=\"combobox\""));
 assert.ok(seletor.includes("role=\"listbox\""));
 assert.ok(seletor.includes("role=\"option\""));
 assert.ok(seletor.includes("e.key==='ArrowDown'"));
 assert.ok(seletor.includes("e.key==='Escape'"));
 assert.ok(seletor.includes("e.key==='Enter'"));
 assert.ok(seletor.includes('Trocar projeto'));
 assert.ok(!avaliacao.includes('<select required value={projeto}'));
 assert.ok(css.includes('.avaliacao-resultados{'));
});
