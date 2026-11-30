const normalizar=(texto:string)=>texto.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().trim();
const restanteTitulo=(titulo:string,texto:string)=>{
 const q=texto.trim();
 if(q.length<2||!titulo.toLocaleLowerCase('pt-BR').startsWith(q.toLocaleLowerCase('pt-BR')))return '';
 return titulo.slice(q.length);
};

export type ProjetoPesquisavel={id:string;titulo:string};

/** Pesquisa por palavras em qualquer ordem, sem acentos e com código opcional. */
export function buscarProjetos<T extends ProjetoPesquisavel>(
  itens:readonly T[],texto:string,camposExtras?:(p:T)=>string
):T[]{
  const termos=normalizar(texto).split(/\s+/).filter(Boolean);
  if(!termos.length)return [...itens];
  return itens.filter(p=>{
    const base=normalizar([p.titulo,p.id,camposExtras?.(p)||''].join(' '));
    return termos.every(termo=>base.includes(termo));
  });
}

/** Só completa o título quando o começo da digitação coincide com ele. */
export function sugerirTitulo<T extends ProjetoPesquisavel>(itens:readonly T[],texto:string):T|null{
  if(texto.trim()!==texto||texto.length<2||texto.length>120)return null;
  return itens
    .filter(p=>restanteTitulo(p.titulo,texto).length>0)
    .sort((a,b)=>a.id.localeCompare(b.id))[0]||null;
}
