import {useEffect,useRef,useState} from 'react';
import type {FormEvent} from 'react';
import projetos from './data/projetos.json';
import {consultarPublico,enviarAvaliacao,type Notas,type RespostaStatus,type RespostaAvaliacao} from './appsScriptApi';

const criterios=[
 ['Criatividade e inovação',30],
 ['Clareza da apresentação',30],
 ['Relevância e impacto',25],
 ['Demonstração e resultados',15]
] as const;

export default function Avaliacao({url,projetoInicial}:{url?:string;projetoInicial?:string}){
 const [projeto,setProjeto]=useState(projetoInicial||'');
 const [codigo,setCodigo]=useState('');
 const [notas,setNotas]=useState<Notas>([0,0,0,0]);
 const [status,setStatus]=useState<'verificando'|'aberta'|'fechada'|'erro'>('verificando');
 const [envio,setEnvio]=useState<'pronto'|'enviando'>('pronto');
 const [mensagem,setMensagem]=useState('');
 const [recibo,setRecibo]=useState<RespostaAvaliacao|null>(null);
 const pendente=useRef<{assinatura:string;id:string}|null>(null);

 useEffect(()=>{if(projetoInicial)setProjeto(projetoInicial)},[projetoInicial]);
 useEffect(()=>{
   if(!url){setStatus('erro');return}
   let ativo=true;
   setStatus('verificando');
   consultarPublico<RespostaStatus>(url,'status')
     .then(r=>{if(ativo)setStatus(r.sucesso?r.aberta?'aberta':'fechada':'erro':'erro')})
     .catch(()=>{if(ativo)setStatus('erro')});
   return()=>{ativo=false};
 },[url]);

 const preenchidas=notas.filter(n=>Number.isInteger(n)&&n>=1&&n<=5).length;
 const media=preenchidas===4?notas.reduce((total,nota,i)=>total+nota*criterios[i][1],0)/100:null;
 const podeEnviar=!!url&&status==='aberta'&&envio!=='enviando';
 const mudarNota=(i:number,n:number)=>{
   setNotas(anteriores=>anteriores.map((valor,index)=>index===i?n:valor) as Notas);
   pendente.current=null;setRecibo(null);setMensagem('');
 };
 const enviar=async(evento:FormEvent<HTMLFormElement>)=>{
   evento.preventDefault();
   if(!url||status!=='aberta'||envio==='enviando')return;
   if(!projetos.some(p=>p.id===projeto)){setMensagem('Selecione um projeto válido.');return}
   if(!/^[A-F0-9]{32}$/.test(codigo.trim().toUpperCase())){setMensagem('Informe o código individual de 32 caracteres.');return}
   if(preenchidas!==4){setMensagem('Preencha os quatro critérios antes de enviar.');return}
   if(!window.confirm('Confirma o envio desta avaliação?'))return;
   const assinatura=JSON.stringify([codigo.trim().toUpperCase(),projeto,notas]);
   if(!pendente.current||pendente.current.assinatura!==assinatura){
     pendente.current={assinatura,id:crypto.randomUUID()};
   }
   setEnvio('enviando');setMensagem('Enviando avaliação...');setRecibo(null);
   try{
     const resposta=await enviarAvaliacao(url,codigo.trim().toUpperCase(),projeto,notas,pendente.current.id);
     if(resposta.sucesso&&resposta.recibo){
       setRecibo(resposta);setMensagem('');
       setNotas([0,0,0,0]);setCodigo('');pendente.current=null;
     }else{
       setMensagem(resposta.erro||'A avaliação não foi confirmada.');
     }
   }catch(e){setMensagem(e instanceof Error?e.message:'Falha ao registrar avaliação.')}
   finally{setEnvio('pronto')}
 };
 return <section className="avaliacao-shell panel">
   <p className="eyebrow">AVALIAÇÃO INDIVIDUAL</p>
   <h1>Avaliar projeto</h1>
   <p className="avaliacao-intro">Selecione o projeto, informe seu código individual e atribua uma nota de 1 a 5 em cada critério.</p>
   <div className={'avaliacao-status '+(status==='aberta'?'aberta':'')} role="status">
     {status==='verificando'?'Verificando disponibilidade da votação...':
       status==='aberta'?'Votação de demonstração aberta. Você pode enviar uma avaliação.':
       status==='fechada'?'Votação fechada. O formulário está disponível para consulta, mas o envio está bloqueado.':
       'Não foi possível conectar ao Apps Script. Verifique a implantação antes de avaliar.'}
   </div>
   <form autoComplete="off" onSubmit={enviar}>
     <label className="avaliacao-field">Projeto
       <select required value={projeto} disabled={envio==='enviando'} onChange={e=>{setProjeto(e.target.value);pendente.current=null;setMensagem('');setRecibo(null)}}>
         <option value="">Selecione um projeto</option>
         {projetos.map(p=><option value={p.id} key={p.id}>{p.id} · {p.titulo}</option>)}
       </select>
     </label>
     <label className="avaliacao-field">Código individual de avaliação
       <input required type="password" autoComplete="off" spellCheck={false}
         placeholder="Código de 32 caracteres" disabled={envio==='enviando'}
         maxLength={32} value={codigo}
         onChange={e=>{setCodigo(e.target.value);pendente.current=null;setMensagem('');setRecibo(null)}}/>
       <span className="avaliacao-ajuda">Use seu código original. Não compartilhe esse código publicamente.</span>
     </label>
     <div className="avaliacao-criterios">
       {criterios.map(([nome,peso],i)=><fieldset key={nome} className="avaliacao-criterio">
         <legend>{nome} <span>{peso}%</span></legend>
         <div className="avaliacao-escala">
           {[1,2,3,4,5].map(n=><label className="avaliacao-opcao" key={n}>
             <input type="radio" name={'criterio'+i} value={n} required
               checked={notas[i]===n} disabled={envio==='enviando'}
               onChange={()=>mudarNota(i,n)} aria-label={nome+': '+n}/>
             <span>{n}</span>
           </label>)}
         </div>
         <div className="avaliacao-extremos"><span>1 · Muito ruim</span><span>5 · Excelente</span></div>
       </fieldset>)}
     </div>
     <div className="avaliacao-resumo" aria-live="polite">
       <div><small>Nota final ponderada</small><strong>{media===null?'—':media.toFixed(2).replace('.',',')} / 5</strong></div>
       <span>{preenchidas}/4 critérios</span>
     </div>
     <button className="btn avaliacao-enviar" type="submit" disabled={!podeEnviar}>
       {envio==='enviando'?'Enviando...':'Enviar avaliação'}
     </button>
     {mensagem&&<p className="avaliacao-mensagem" role="status">{mensagem}</p>}
     {recibo&&<div className="avaliacao-confirmacao" role="status">
       <strong>Avaliação confirmada!</strong>
       <p>Guarde seu recibo:</p>
       <code>{recibo.recibo}</code>
       {recibo.repeticao&&<p>Esta requisição já havia sido registrada anteriormente.</p>}
     </div>}
   </form>
   <p className="avaliacao-nota">Protótipo acadêmico — não corresponde ao julgamento oficial do evento.</p>
 </section>;
}
