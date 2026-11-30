/**
 * Comunicação do GitHub Pages (frontend) com o Web App.
 * Apps Script não disponibiliza CORS para fetch de origem diferente:
 * - JSONP é usado SOMENTE para leitura pública;
 * - formulário POST envia notas sem expor o código na URL e recebe recibo
 *   via postMessage do documento de resposta, que não mostra controles.
 */
export type RespostaStatus={sucesso:boolean;aberta?:boolean;erro?:string};
export type ResultadoProjeto={
 id:string;titulo:string;modalidade:string;total_avaliacoes:number;
 media_final:number|null;medias_criterios:Record<string,number>|null;
 elegivel:boolean;posicao:number|null;status:string;
};
export type DadosRanking={
 modalidade:'NAC'|'EXT';atualizado_em:string;minimo_avaliacoes:number;projetos:ResultadoProjeto[];
};
export type RespostaRanking={sucesso:boolean;ranking?:DadosRanking;erro?:string};
export type RespostaAvaliacao={
 tipo:string;id:string;sucesso:boolean;recibo?:string;nota?:number;repeticao?:boolean;erro?:string
};
export type Notas=[number,number,number,number];

function urlConsulta(base:string,api:string,callback:string,modalidade?:string){
 const u=new URL(base);
 u.searchParams.set('api',api);
 u.searchParams.set('callback',callback);
 if(modalidade)u.searchParams.set('modalidade',modalidade);
 return u.toString();
}

export function consultarPublico<T>(base:string,api:'status'|'ranking',modalidade?:'NAC'|'EXT'):Promise<T>{
 return new Promise<T>((resolver,rejeitar)=>{
   const callback='universo_if_cb_'+crypto.randomUUID().replace(/-/g,'');
   const etiqueta=document.createElement('script');
   let finalizado=false;
   const global=window as unknown as Record<string,unknown>;
   const timeout=window.setTimeout(()=>falha('O servidor não respondeu à consulta.'),15000);
   function limpar(){
     window.clearTimeout(timeout);
     delete global[callback];
     etiqueta.remove();
   }
   function sucesso(dados:unknown){
     if(finalizado)return;
     finalizado=true;limpar();resolver(dados as T);
   }
   function falha(mensagem:string){
     if(finalizado)return;
     finalizado=true;limpar();rejeitar(new Error(mensagem));
   }
   global[callback]=sucesso;
   etiqueta.onerror=()=>falha('Não foi possível conectar ao Apps Script.');
   etiqueta.src=urlConsulta(base,api,callback,modalidade);
   etiqueta.async=true;
   document.head.appendChild(etiqueta);
 });
}

function origemConfiavel(origem:string){
 try {
   const u=new URL(origem);
   return u.protocol==='https:'&&
     (u.hostname==='script.google.com'||u.hostname.endsWith('.script.googleusercontent.com')||
       u.hostname==='script.googleusercontent.com');
 }catch{return false}
}

/**
 * Só aceita resposta que chegue de domínio Google e que use o UUID
 * desta tentativa. A origem do Google não é a origem do GitHub Pages.
 */
export function enviarAvaliacao(base:string, codigo:string, projeto:string, notas:Notas, requisicao?:string):Promise<RespostaAvaliacao>{
 return new Promise((resolver,rejeitar)=>{
   const id=requisicao||crypto.randomUUID();
   const iframe=document.createElement('iframe');
   iframe.name='universo_retorno_'+id.replace(/-/g,'');
   iframe.title='Confirmação de avaliação';
   iframe.style.display='none';
   const form=document.createElement('form');
   form.method='POST';
   form.action=base;
   form.target=iframe.name;
   form.style.display='none';
   const campos:Record<string,string>={
     api:'avaliar',id_requisicao:id,codigo,id_projeto:projeto,notas:JSON.stringify(notas)
   };
   for(const [nome,valor] of Object.entries(campos)){
     const input=document.createElement('input');
     input.type='hidden';input.name=nome;input.value=valor;
     form.appendChild(input);
   }
   let finalizado=false;
   const timeout=window.setTimeout(()=>{
     terminar(new Error('Sem confirmação do Apps Script. Verifique a implantação e a conexão antes de tentar novamente.'));
   },25000);
   function limpar(){
     window.clearTimeout(timeout);
     window.removeEventListener('message',receber);
     form.remove();iframe.remove();
   }
   function terminar(erro:Error|null, resposta?:RespostaAvaliacao){
     if(finalizado)return;
     finalizado=true;limpar();
     if(erro)rejeitar(erro);
     else if(resposta)resolver(resposta);
   }
   function receber(evento:MessageEvent){
     if(!origemConfiavel(evento.origin))return;
     const r=evento.data as Partial<RespostaAvaliacao>|null;
     if(!r||typeof r!=='object'||r.tipo!=='universo-if-avalia:resultado'||r.id!==id)return;
     terminar(null,r as RespostaAvaliacao);
   }
   window.addEventListener('message',receber);
   document.body.appendChild(iframe);
   document.body.appendChild(form);
   try{form.submit()}catch{
     terminar(new Error('Falha ao enviar o formulário.'));
   }
 });
}
