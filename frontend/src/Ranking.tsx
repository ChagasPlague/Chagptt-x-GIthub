import {useEffect,useMemo,useState} from 'react';
import {consultarPublico,type DadosRanking,type RespostaRanking,type ResultadoProjeto} from './appsScriptApi';
import {buscarProjetos,sugerirTitulo} from './buscaRapida';
import {restanteTitulo} from './catalogo';
import type {KeyboardEvent} from 'react';

const criterios=[
 ['criatividade','Criatividade e inovação'],
 ['clareza','Clareza da apresentação'],
 ['relevancia','Relevância e impacto'],
 ['demonstracao','Demonstração e resultados']
] as const;
const nota=(n:number|null)=>typeof n==='number'&&Number.isFinite(n)?n.toFixed(2).replace('.',','):'—';

function CartaoRanking({p,minimo}:{p:ResultadoProjeto;minimo:number}){
 return <article className="ranking-projeto panel">
   <div className={'ranking-posicao '+(p.elegivel?'elegivel':'')}>
     {p.elegivel&&Number.isInteger(p.posicao)?p.posicao+'º':'—'}
   </div>
   <div className="ranking-conteudo">
     <div className="ranking-titulo"><h3>{p.titulo}</h3><span>{p.id}</span></div>
     <p>{p.total_avaliacoes} {p.total_avaliacoes===1?'avaliação válida':'avaliações válidas'}</p>
     {!p.elegivel&&<div className="ranking-amostra">
       <progress value={Math.min(Math.max(0,p.total_avaliacoes),minimo)} max={minimo} aria-label="Progresso até a amostra mínima"/>
       <span>{p.total_avaliacoes}/{minimo} avaliações para classificar</span>
     </div>}
     {p.elegivel&&p.medias_criterios&&<details className="ranking-detalhes">
       <summary>Ver médias por critério</summary>
       {criterios.map(([key,label])=><div className="ranking-linha" key={key}>
         <span>{label}</span>
         <strong>{nota(p.medias_criterios?.[key]??null)}</strong>
         <progress aria-label={label} value={p.medias_criterios?.[key]??0} max={5}/>
       </div>)}
     </details>}
   </div>
   <div className="ranking-nota">{p.elegivel?nota(p.media_final):'—'}<small> / 5</small></div>
 </article>;
}

export default function Ranking({url}:{url?:string}){
 const [modalidade,setModalidade]=useState<'NAC'|'EXT'>('NAC');
 const [busca,setBusca]=useState('');
 const [buscaEmFoco,setBuscaEmFoco]=useState(false);
 const [situacao,setSituacao]=useState('todos');
 const [dados,setDados]=useState<DadosRanking|null>(null);
 const [erro,setErro]=useState('');
 const [carregando,setCarregando]=useState(false);
 const [atualizacao,setAtualizacao]=useState(0);

 useEffect(()=>{
   if(!url){setErro('Integração com o Apps Script não configurada.');setDados(null);return}
   let ativo=true;setCarregando(true);setErro('');setDados(null);
   consultarPublico<RespostaRanking>(url,'ranking',modalidade).then(r=>{
     if(!ativo)return;
     if(!r.sucesso||!r.ranking||!Array.isArray(r.ranking.projetos)){
       setErro(r.erro||'Não foi possível carregar o ranking.');
     }else setDados(r.ranking);
   }).catch(e=>{if(ativo)setErro(e instanceof Error?e.message:'Falha ao consultar ranking.')})
     .finally(()=>{if(ativo)setCarregando(false)});
   return()=>{ativo=false};
 },[url,modalidade,atualizacao]);

 const resultados=useMemo(()=>{
   if(!dados)return [];
   return buscarProjetos(dados.projetos,busca).filter(p=>
     situacao==='todos'||(situacao==='classificados'&&p.elegivel)||
     (situacao==='aguardando'&&!p.elegivel));
 },[dados,busca,situacao]);
 const sugestao=useMemo(()=>dados?sugerirTitulo(dados.projetos,busca):null,[dados,busca]);
 const restante=buscaEmFoco&&sugestao?restanteTitulo(sugestao.titulo,busca):'';
 const completar=()=>{if(sugestao&&restante)buscar(sugestao.titulo)};
 const tecla=(evento:KeyboardEvent<HTMLInputElement>)=>{
   if(!sugestao||!restante)return;
   const campo=evento.currentTarget;
   if(evento.key==='Tab'||evento.key==='Enter'||
      (evento.key==='ArrowRight'&&campo.selectionStart===busca.length&&campo.selectionEnd===busca.length)){
     if(evento.key!=='Tab')evento.preventDefault();
     completar();
   }
 };
 const classificados=resultados.filter(p=>p.elegivel);
 const aguardando=resultados.filter(p=>!p.elegivel);
 const buscar=(texto:string)=>{
   setBusca(texto);
   const normal=texto.trim().toUpperCase();
   if(normal.startsWith('NAC-')&&modalidade!=='NAC')setModalidade('NAC');
   if(normal.startsWith('EXT-')&&modalidade!=='EXT')setModalidade('EXT');
 };
 const minimo=Math.max(1,Number(dados?.minimo_avaliacoes)||5);
 return <section className="ranking-shell">
   <div className="ranking-intro panel">
     <div><p className="eyebrow">RESULTADOS EDUCATIVOS</p><h1>Ranking dos projetos</h1>
       <p>Classificação pela média ponderada, separada por modalidade. São necessárias pelo menos cinco avaliações válidas para um projeto ser classificado.</p>
     </div>
     <label>Modalidade
       <select value={modalidade} onChange={e=>setModalidade(e.target.value as 'NAC'|'EXT')}>
         <option value="NAC">Mostra Nacional</option>
         <option value="EXT">Mostra de Extensão</option>
       </select>
     </label>
   </div>
   <div className="ranking-filtros-pages panel">
     <label htmlFor="busca-ranking">Buscar projeto
       <span className="ranking-search-stack">
         {restante&&<span className="ranking-search-ghost" aria-hidden="true">
           <span className="search-typed">{busca}</span><span className="search-hint">{restante}</span>
         </span>}
         <input id="busca-ranking" type="search" value={busca} onChange={e=>buscar(e.target.value)}
           onFocus={()=>setBuscaEmFoco(true)} onBlur={()=>setBuscaEmFoco(false)} onKeyDown={tecla}
           autoComplete="off" spellCheck={false}
           aria-describedby="ajuda-ranking" placeholder="Nome ou código, ex.: EXT-001"/>
       </span>
       <span id="ajuda-ranking" className="sr-only">Se aparecer uma sugestão cinza, pressione Tab, Enter ou seta para a direita para completar. Os resultados abaixo são filtrados enquanto você digita.</span>
     </label>
     <label>Situação
       <select value={situacao} onChange={e=>setSituacao(e.target.value)}>
         <option value="todos">Todos</option>
         <option value="classificados">Classificados</option>
         <option value="aguardando">Aguardando avaliações</option>
       </select>
     </label>
   </div>
   <div className="ranking-barra">
     <div role="status">
       {dados&&<><p>Atualizado em: {new Date(dados.atualizado_em).toLocaleString('pt-BR')}</p><p>{resultados.length} {resultados.length===1?'projeto encontrado':'projetos encontrados'}</p></>}
     </div>
     <button type="button" className="ranking-atualizar" disabled={carregando||!url} onClick={()=>setAtualizacao(n=>n+1)}>
       Atualizar ranking
     </button>
   </div>
   {carregando&&<p role="status" className="ranking-info">Carregando resultados do Apps Script...</p>}
   {erro&&<p role="alert" className="ranking-info">{erro}</p>}
   {dados&&!carregando&&<>
     {!resultados.length&&<p className="ranking-info">Nenhum projeto encontrado com estes filtros.</p>}
     {!!resultados.length&&<>
       <div className="ranking-grupo"><h2>Classificados · {classificados.length}</h2>
         <p>Ordem decrescente da média final.</p>
         {classificados.length?classificados.map(p=><CartaoRanking key={p.id} p={p} minimo={minimo}/>):<p className="ranking-vazio">Nenhum projeto nesta situação.</p>}
       </div>
       <div className="ranking-grupo"><h2>Aguardando avaliações · {aguardando.length}</h2>
         <p>Sem posição ou média publicada antes de atingir a amostra mínima.</p>
         {aguardando.length?aguardando.map(p=><CartaoRanking key={p.id} p={p} minimo={minimo}/>):<p className="ranking-vazio">Nenhum projeto nesta situação.</p>}
       </div>
     </>}
   </>}
 </section>;
}
