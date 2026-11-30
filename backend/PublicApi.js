/**
 * Integração de leitura com GitHub Pages.
 * JSONP SOMENTE para consultas públicas. Nunca incluir hashes, códigos,
 * respostas individuais, dados administrativos ou operações de escrita.
 */
function responderConsultaPublica_(params) {
  const callback = String(params.callback || '');
  if (!/^universo_if_cb_[A-Za-z0-9_]{1,64}$/.test(callback)) {
    return ContentService.createTextOutput('Callback inválido.');
  }
  const operacao = String(params.api || '');
  let resposta;
  try {
    if (operacao === 'status') {
      const status = obterStatusVotacao();
      resposta = {sucesso:true, aberta:status.aberta === true};
    } else if (operacao === 'ranking') {
      const modalidade = String(params.modalidade || '');
      if (modalidade !== 'NAC' && modalidade !== 'EXT') {
        throw new Error('Modalidade inválida.');
      }
      resposta = {sucesso:true, ranking:obterRanking(modalidade)};
    } else {
      throw new Error('Consulta indisponível.');
    }
  } catch (_) {
    resposta = {sucesso:false, erro:'Não foi possível consultar os dados.'};
  }
  return ContentService.createTextOutput(callback + '(' + JSON.stringify(resposta) + ');')
    .setMimeType(ContentService.MimeType.JAVASCRIPT);
}

/**
 * Formulário POST tradicional: dispensa CORS e usa iframe oculto.
 * A resposta é endereçada APENAS ao Pages autorizado e não contém
 * código, hash ou qualquer dado privado do avaliador.
 */
function doPost(e) {
  const params = (e && e.parameter) || {};
  const id = String(params.id_requisicao || '');
  let resposta = {tipo:'universo-if-avalia:resultado', id:id, sucesso:false};
  try {
    if (params.api !== 'avaliar') throw new Error('Operação inválida.');
    if (!/^[a-zA-Z0-9][a-zA-Z0-9-]{15,63}$/.test(id)) {
      throw new Error('Identificador de requisição inválido.');
    }
    const notas = JSON.parse(String(params.notas || ''));
    const registro = registrarAvaliacao({
      codigo:String(params.codigo || ''),
      id_projeto:String(params.id_projeto || ''),
      id_requisicao:id,
      notas:notas
    });
    resposta = {tipo:'universo-if-avalia:resultado',id:id,sucesso:registro.sucesso === true,
      recibo:String(registro.recibo || ''),nota:registro.nota,repeticao:registro.repeticao === true};
  } catch (erro) {
    resposta.erro = String(erro && erro.message || 'Falha no registro.').slice(0,180);
  }
  // Não executar HTML arbitrário ao interpolar JSON na página de resposta.
  const json = JSON.stringify(resposta).replace(/</g, '\\u003c');
  const pagina = '<!doctype html><html lang="pt-BR"><head><meta charset="utf-8">' +
    '<title>Resposta da avaliação</title></head><body><script>' +
    'window.top.postMessage(' + json + ', "https://chagasplague.github.io");' +
    '</script><p>Resposta enviada ao Universo IF Avalia.</p></body></html>';
  return HtmlService.createHtmlOutput(pagina)
    .setXFrameOptionsMode(HtmlService.XFrameOptionsMode.ALLOWALL);
}
