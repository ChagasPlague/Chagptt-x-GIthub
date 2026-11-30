import {test} from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import {readFileSync} from 'node:fs';

const ler = path => readFileSync(new URL('../../backend/'+path,import.meta.url),'utf8');
const contexto = () => {
 const consultas=[];
 const c=vm.createContext({
   ContentService:{
     MimeType:{JAVASCRIPT:'js'},
     createTextOutput:(texto)=>({texto,setMimeType(mime){this.mime=mime;return this}})
   },
   HtmlService:{
     XFrameOptionsMode:{ALLOWALL:'ALLOWALL'},
     createHtmlOutput:(html)=>({html,setXFrameOptionsMode(modo){this.modo=modo;return this}})
   },
   obterStatusVotacao:()=>({aberta:true,modo:'DEMONSTRACAO'}),
   obterRanking:modalidade=>({modalidade,projetos:[{id:'NAC-001',titulo:'Projeto A',elegivel:false}]}),
   registrarAvaliacao:dados=>{
     consultas.push(dados);
     return {sucesso:true,recibo:dados.id_requisicao,nota:4.15,repeticao:false};
   }
 });
 vm.runInContext(ler('PublicApi.js'),c);
 return {c,consultas};
};

test('JSONP serve somente status e ranking, sem funções de escrita',()=>{
 const {c,consultas}=contexto();
 const output=c.responderConsultaPublica_({api:'ranking',modalidade:'NAC',callback:'universo_if_cb_abc123'});
 assert.equal(output.mime,'js');
 assert.ok(output.texto.startsWith('universo_if_cb_abc123('));
 assert.ok(output.texto.includes('"modalidade":"NAC"'));
 assert.ok(!output.texto.includes('hash_codigo'));
 const status=c.responderConsultaPublica_({api:'status',callback:'universo_if_cb_abc123'});
 assert.ok(status.texto.includes('"aberta":true'));
 const proibida=c.responderConsultaPublica_({api:'avaliar',callback:'universo_if_cb_abc123'});
 assert.ok(proibida.texto.includes('"sucesso":false'));
 assert.equal(consultas.length,0);
});

test('callback JSONP injecionado é recusado e modalidade inválida não vaza dados',()=>{
 const {c}=contexto();
 const invalida=c.responderConsultaPublica_({api:'ranking',modalidade:'NAC',callback:'alert(1)//'});
 assert.equal(invalida.texto,'Callback inválido.');
 const erro=c.responderConsultaPublica_({api:'ranking',modalidade:'X',callback:'universo_if_cb_abc123'});
 assert.ok(erro.texto.includes('"sucesso":false'));
 assert.ok(!erro.texto.includes('"projetos"'));
});

test('POST registra usando servidor e retorna recibo só para origem do Pages',()=>{
 const {c,consultas}=contexto();
 const id='d82bcb4f-8dba-46df-a20f-95a6add1641e';
 const codigo='A'.repeat(32);
 const resposta=c.doPost({parameter:{api:'avaliar',id_requisicao:id,codigo,
   id_projeto:'NAC-001',notas:'[4,5,4,3]'}});
 assert.equal(resposta.modo,'ALLOWALL');
 assert.match(resposta.html,/window.top.postMessage/);
 assert.match(resposta.html,/https:\/\/chagasplague\.github\.io/);
 assert.ok(resposta.html.includes(id));
 assert.ok(!resposta.html.includes(codigo));
 assert.equal(consultas.length,1);
 assert.equal(consultas[0].codigo,codigo);
 assert.equal(consultas[0].id_projeto,'NAC-001');
 assert.equal(consultas[0].notas.join(','),'4,5,4,3');
});

test('POST inválido nunca registra e não inclui código na resposta',()=>{
 const {c,consultas}=contexto();
 const codigo='F'.repeat(32);
 const resposta=c.doPost({parameter:{api:'outro',id_requisicao:'id-invalido',codigo}});
 assert.ok(resposta.html.includes('Operação inválida.'));
 assert.ok(!resposta.html.includes(codigo));
 assert.equal(consultas.length,0);
});

test('Frontend mantém códigos só no POST e filtra postMessage por origem Google',()=>{
 const client=readFileSync(new URL('../src/appsScriptApi.ts',import.meta.url),'utf8');
 const app=readFileSync(new URL('../src/Avaliacao.tsx',import.meta.url),'utf8');
 const ranking=readFileSync(new URL('../src/Ranking.tsx',import.meta.url),'utf8');
 assert.ok(client.includes("form.method='POST'"));
 assert.ok(client.includes("input.type='hidden'"));
 assert.ok(client.includes("origemConfiavel(evento.origin)"));
 assert.ok(client.includes("r.id!==id"));
 assert.ok(client.includes("window.addEventListener('message',receber)"));
 assert.ok(client.includes("api:'avaliar'"));
 assert.ok(client.includes("JSON.stringify(notas)"));
 assert.ok(!client.includes('localStorage'));
 assert.ok(app.includes('Avaliacao'));
 assert.ok(app.includes('media.toFixed(2)'));
 assert.ok(app.includes('pendente.current'));
 assert.ok(ranking.includes('consultarPublico'));
 assert.ok(ranking.includes('setBusca'));
});
