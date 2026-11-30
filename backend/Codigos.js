
function gerarCodigosDemonstracao_() {
  const quantidade = 10;

  const id = PropertiesService
    .getScriptProperties()
    .getProperty('SPREADSHEET_ID');

  const planilha = SpreadsheetApp.openById(id);
  const aba = planilha.getSheetByName('Codigos');
  const lock = LockService.getScriptLock();

  lock.waitLock(30000);

  try {
    const registros = [];
    const codigos = [];

    for (let i = 0; i < quantidade; i++) {
      const codigo = Utilities.getUuid()
        .replace(/-/g, '')
        .toUpperCase();

      registros.push([
        gerarHash_(codigo),
        true,
        new Date()
      ]);

      codigos.push(codigo);
    }

    const arquivo = DriveApp.createFile(
      'Codigos-DEMO-' + Utilities.getUuid() + '.txt',
      codigos.join('\n'),
      MimeType.PLAIN_TEXT
    );

    aba.getRange(
      aba.getLastRow() + 1,
      1,
      registros.length,
      3
    ).setValues(registros);

    SpreadsheetApp.flush();

    Logger.log('PASS: 10 códigos cadastrados.');
    Logger.log('Arquivo privado criado no Google Drive.');
    Logger.log('Nome do arquivo: ' + arquivo.getName());

  } finally {
    lock.releaseLock();
  }
}


/**
 * Emite a MESMA quantidade de códigos para cada projeto da planilha.
 * Operação exclusivamente administrativa: a função termina em '_' e não pode
 * ser chamada pelo navegador via google.script.run.
 *
 * Antes de executar no editor:
 * - rode inicializarBanco_() para migrar a estrutura;
 * - configure Script Properties CODIGOS_POR_PROJETO (inteiro 5..20);
 * - configure CONFIRMAR_EMISSAO_EQUILIBRADA = EMITIR-CODIGOS-VINCULADOS.
 *
 * A confirmação é removida após o sucesso. O arquivo TXT fica no Drive
 * do proprietário e contém os códigos originais: NÃO compartilhar publicamente.
 */
function gerarCodigosEquilibrados_() {
  const props = PropertiesService.getScriptProperties();
  const confirmar = props.getProperty('CONFIRMAR_EMISSAO_EQUILIBRADA');
  if (confirmar !== 'EMITIR-CODIGOS-VINCULADOS') {
    throw new Error('Confirme a emissão em Script Properties antes de executar.');
  }
  const qtd = Number(props.getProperty('CODIGOS_POR_PROJETO'));
  if (!Number.isInteger(qtd) || qtd < 5 || qtd > 20) {
    throw new Error('CODIGOS_POR_PROJETO deve ser um inteiro entre 5 e 20.');
  }
  const id = props.getProperty('SPREADSHEET_ID');
  if (!id) throw new Error('SPREADSHEET_ID não configurado.');
  const lock = LockService.getScriptLock();
  lock.waitLock(30000);
  try {
    const planilha = SpreadsheetApp.openById(id);
    const aba = planilha.getSheetByName('Codigos');
    const cabecalho = aba.getRange(1, 1, 1, 4).getValues()[0];
    if (JSON.stringify(cabecalho) !== JSON.stringify([
      'hash_codigo','ativo','criado_em','projeto_autorizado'
    ])) {
      throw new Error('Execute inicializarBanco_() antes da emissão.');
    }
    const projetos = planilha.getSheetByName('Projetos').getDataRange()
      .getValues().slice(1).map(r => String(r[0]).trim());
    if (!projetos.length || new Set(projetos).size !== projetos.length ||
        !projetos.every(p => /^(NAC|EXT)-\d{3}$/.test(p))) {
      throw new Error('Catálogo inválido para emissão equilibrada.');
    }
    const existentes = new Set(
      aba.getDataRange().getValues().slice(1).map(r => String(r[0]))
    );
    const linhas = [], originais = [], agora = new Date();
    projetos.sort().forEach(projeto => {
      for (let i = 0; i < qtd; i++) {
        const codigo = Utilities.getUuid().replace(/-/g, '').toUpperCase();
        const hash = gerarHash_(codigo);
        if (existentes.has(hash)) throw new Error('Colisão de código. Tente novamente.');
        existentes.add(hash);
        linhas.push([hash, true, agora, projeto]);
        originais.push(projeto + ' | ' + codigo);
      }
    });
    // Primeiro protege os originais no Drive; sem arquivo, não registra hashes.
    const arquivo = DriveApp.createFile(
      'Codigos-VINCULADOS-' + Utilities.getUuid() + '.txt',
      originais.join('\n'),
      MimeType.PLAIN_TEXT
    );
    const destino = aba.getRange(aba.getLastRow() + 1, 1, linhas.length, 4);
    destino.setValues(linhas);
    SpreadsheetApp.flush();
    const gravados = destino.getValues();
    if (!gravados.every((r, i) => r[0] === linhas[i][0] &&
        r[1] === true && r[3] === linhas[i][3])) {
      throw new Error('Registro de códigos não confirmado; confira a planilha antes de repetir.');
    }
    props.deleteProperty('CONFIRMAR_EMISSAO_EQUILIBRADA');
    Logger.log('Emissão concluída: ' + qtd + ' códigos por projeto.');
    Logger.log('Arquivo privado: ' + arquivo.getName());
  } finally {
    lock.releaseLock();
  }
}
