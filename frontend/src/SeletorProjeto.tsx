import {useEffect,useMemo,useRef,useState} from 'react';
import type {KeyboardEvent} from 'react';
import projetos from './data/projetos.json';
import {buscarProjetos} from './buscaRapida';

type Projeto=typeof projetos[number];
type Modalidade='TODOS'|'NAC'|'EXT';
const limite=8;

export default function SeletorProjeto({valor,aoSelecionar,desabilitado=false}:{
 valor:string;aoSelecionar:(id:string)=>void;desabilitado?:boolean
}){
 const [busca,setBusca]=useState('');
 const [aberto,setAberto]=useState(false);
 const [modalidade,setModalidade]=useState<Modalidade>('TODOS');
 const [ativo,setAtivo]=useState(0);
 const entrada=useRef<HTMLInputElement>(null);
 const selecionado=projetos.find(p=>p.id===valor);
 const encontrados=useMemo(()=>buscarProjetos(
   projetos.filter(p=>modalidade==='TODOS'||p.id.startsWith(modalidade+'-')),
   busca,p=>p.area_tematica+' '+p.modalidade
 ),[busca,modalidade]);
 const visiveis=encontrados.slice(0,limite);

 useEffect(()=>{if(aberto&&!valor)entrada.current?.focus()},[aberto,valor]);

 const escolher=(p:Projeto)=>{
   aoSelecionar(p.id);
   setBusca('');setAberto(false);setAtivo(0);
 };
 const teclado=(e:KeyboardEvent<HTMLInputElement>)=>{
   if(e.key==='Escape'){setAberto(false);return}
   if(e.key==='ArrowDown'){
     e.preventDefault();setAberto(true);
     setAtivo(i=>aberto?Math.min(i+1,visiveis.length-1):0);
   }else if(e.key==='ArrowUp'){
     e.preventDefault();setAberto(true);
     setAtivo(i=>Math.max(0,i-1));
   }else if(e.key==='Enter'&&aberto&&visiveis[ativo]){
     e.preventDefault();escolher(visiveis[ativo]);
   }
 };
 return <div className="avaliacao-seletor avaliacao-field"
   onBlur={e=>{if(!e.currentTarget.contains(e.relatedTarget as Node))window.setTimeout(()=>setAberto(false),120)}}>
   <span className="avaliacao-seletor-label">Projeto</span>
   {selecionado?<div className="avaliacao-selecionado" role="status">
      <div className="avaliacao-selecionado-meta">
        <span className="avaliacao-selecionado-id">{selecionado.id}</span>
        <span>{selecionado.modalidade}</span>
      </div>
      <strong>{selecionado.titulo}</strong>
      <p>{selecionado.area_tematica} · {selecionado.local}</p>
      <button type="button" className="avaliacao-trocar" disabled={desabilitado}
        onClick={()=>{aoSelecionar('');setBusca('');setAberto(true);setAtivo(0)}}>
        Trocar projeto
      </button>
    </div>:<>
     <label className="sr-only" htmlFor="projeto-busca">Buscar projeto por nome, código ou área</label>
     <div className="avaliacao-busca-container">
       <svg width="19" height="19" viewBox="0 0 24 24" aria-hidden="true"
         fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round">
         <circle cx="10.5" cy="10.5" r="6.5"/><path d="m16 16 4.5 4.5"/>
       </svg>
       <input id="projeto-busca" ref={entrada} type="search" role="combobox"
         aria-expanded={aberto} aria-autocomplete="list" aria-controls="lista-projetos"
         aria-activedescendant={aberto&&visiveis.length?'projeto-opcao-'+visiveis[ativo]?.id:undefined}
         aria-describedby="ajuda-selecao-projeto" autoComplete="off" spellCheck={false}
         placeholder="Digite o nome, código ou área do projeto"
         value={busca} disabled={desabilitado}
         onFocus={()=>setAberto(true)} onChange={e=>{setBusca(e.target.value);setAtivo(0);setAberto(true)}}
         onKeyDown={teclado}/>
     </div>
     <span id="ajuda-selecao-projeto" className="avaliacao-ajuda">Pesquise por exemplo: CONSTRUINDO, EXT-001 ou Ciências Humanas. Use ↑ ↓ e Enter para escolher.</span>
     <div className="avaliacao-modalidades" aria-label="Filtrar modalidade">
       {([['TODOS','Todas'],['NAC','Nacional'],['EXT','Extensão']] as const).map(([id,nome])=>
         <button key={id} type="button" disabled={desabilitado}
           className={modalidade===id?'ativa':''} aria-pressed={modalidade===id}
           onClick={()=>{setModalidade(id);setAtivo(0);setAberto(true)}}>
           {nome}
         </button>)}
     </div>
     {aberto&&<div className="avaliacao-resultados" id="lista-projetos" role="listbox" aria-label="Projetos disponíveis">
       <p className="avaliacao-resultado-contagem" role="status">
         {encontrados.length} {encontrados.length===1?'projeto encontrado':'projetos encontrados'}
         {encontrados.length>limite?' · mostrando os primeiros '+limite:''}
       </p>
       {visiveis.length?visiveis.map((p,i)=><button type="button"
          role="option" aria-selected={ativo===i} id={'projeto-opcao-'+p.id} key={p.id}
          className="avaliacao-resultado-item" data-active={ativo===i}
          onMouseEnter={()=>setAtivo(i)} onClick={()=>escolher(p)}>
          <span className="avaliacao-resultado-linha"><strong>{p.id}</strong><small>{p.modalidade}</small></span>
          <span className="avaliacao-resultado-titulo">{p.titulo}</span>
          <small className="avaliacao-resultado-area">{p.area_tematica}</small>
        </button>):<p className="avaliacao-sem-projetos">Nenhum projeto encontrado. Tente outro termo ou modalidade.</p>}
     </div>}
   </>}
 </div>;
}
