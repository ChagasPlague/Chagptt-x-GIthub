# Busca no ranking e equilíbrio opcional de códigos

## Busca no ranking
O Apps Script mantém o ranking por modalidade, ordenado pela **média das notas**. Na aba Ranking, digite parte do título ou o identificador do projeto (ex.: `NAC-001` ou `EXT-001`). A busca ignora acentos e diferenciação de maiúsculas. Códigos com prefixo NAC-/EXT- trocam automaticamente de modalidade. Use `Situação` para mostrar classificados ou projetos aguardando avaliações. Buscar/filtrar não altera a posição no ranking.

## Controle de autorização de avaliação
O código continua com 32 caracteres e armazenado na planilha exclusivamente como hash SHA-256. Agora a aba `Codigos` pode ter a quarta coluna `projeto_autorizado`, preenchida com exatamente um ID como `NAC-001`.

- Um código vinculado só pode avaliar aquele projeto, independentemente da configuração.
- Os códigos já existentes (sem vínculo) **continuam funcionando** enquanto `exigir_vinculo_codigo_projeto` estiver como `FALSE` na aba `Configuracao`.
- Ao definir `exigir_vinculo_codigo_projeto = TRUE`, todos os códigos sem vínculo são recusados. **Não ativar antes de distribuir novos códigos vinculados.**
- O bloqueio de duplicidade por hash/projeto, o período da votação, o limite de requisições, os quatro pesos e a amostra mínima de 5 avaliações permanecem.

## Migração (proprietário)
Após `clasp push`, execute `inicializarBanco_()` no Apps Script. Isso acrescenta `Codigos!D1 = projeto_autorizado`, sem apagar hashes existentes, e cria `Configuracao.exigir_vinculo_codigo_projeto = FALSE`. Faça backup da planilha antes de executar.

## Emissão igualitária opcional
O proprietário pode emitir **o mesmo número de códigos para cada projeto** com `gerarCodigosEquilibrados_()` (função privada, não disponível via RPC da página).

1. Execute a migração acima.
2. Em **Configurações do projeto → Propriedades do script**, defina:
   - `CODIGOS_POR_PROJETO`: inteiro de 5 a 20, por exemplo `5`.
   - `CONFIRMAR_EMISSAO_EQUILIBRADA`: `EMITIR-CODIGOS-VINCULADOS` (confirmação explícita).
3. Execute `gerarCodigosEquilibrados_()` uma única vez. Os novos hashes são armazenados na aba Codigos; o TXT com originais `projeto | codigo` é salvo **privadamente** no Drive do proprietário.
4. Verifique a quantidade e os vínculos, distribua cada código somente a avaliadores autorizados e, **apenas depois de testar**, ajuste `exigir_vinculo_codigo_projeto` para `TRUE` se quiser tornar a vinculação obrigatória.

A propriedade de confirmação é apagada após emissão concluída. Se a operação falhar, **verifique primeiro a planilha e o Drive para evitar emitir códigos adicionais acidentalmente**. Não publique os códigos ou o TXT no GitHub.

### Limitações do equilíbrio
Igualdade no número de *códigos emitidos* não significa igualdade no número de *avaliações efetivamente enviadas*. O ranking continua usando a média e a amostra mínima de cinco votos válidos; códigos vinculados não asseguram identidade única do avaliador, impedimento de voto próprio ou notas imparciais. Para uma avaliação oficial, defina critérios de distribuição, supervisão e controles adicionais com a organização do evento.

## Apps Script e GitHub Pages
Esses recursos dependem da implantação atualizada do Apps Script. O GitHub Pages apenas abre o formulário e o ranking hospedados pelo Apps Script. Não confunda `git push` ou `clasp push` com implantar uma nova versão do Web App `/exec`. O painel administrativo não precisa ser exposto.
