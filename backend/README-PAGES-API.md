# Avaliação e ranking dentro do GitHub Pages

A interface pública usa React no GitHub Pages e o Apps Script como backend. Projetos, Sobre, Avaliar e Ranking são exibidos **na mesma página**; não há redirecionamento para o aplicativo Web em uso normal.

## Por que não usamos `fetch` diretamente?
Google Apps Script não implementa automaticamente cabeçalhos CORS para chamadas de outros domínios. Usamos dois mecanismos previstos pelos navegadores:

- **Leitura pública (`GET ?api=status|ranking`)**: JSONP por tag `script`. Somente retorna status de votação e ranking público, já sujeito à amostra mínima de cinco avaliações. Nunca incluir códigos, hashes ou dados administrativos em JSONP.
- **Gravação (`POST`)**: formulário HTML submetido a um iframe oculto. A resposta do Apps Script é uma página HTML sem controles, que entrega apenas sucesso/erro/recibo usando `window.top.postMessage` para `https://chagasplague.github.io`. Nenhuma informação sensível é retornada.

O frontend verifica origem Google e o UUID específico da submissão. A validação **real** das notas, código individual, vínculo opcional com projeto, duplicidade e abertura de votação permanece em `registrarAvaliacao` no Apps Script, sob lock.

## Implantação do Apps Script
Enviar os arquivos `backend/PublicApi.js` (novo) e `backend/WebApp.js` ao Apps Script via `clasp push`, preservando os demais arquivos do projeto. Depois, **criar nova versão e atualizar a implantação /exec**. A implantação precisa permitir acesso aos visitantes autorizados sem login incompatível com o navegador.

**Importante:** a resposta ao POST usa `HtmlService.XFrameOptionsMode.ALLOWALL` SOMENTE em uma página de resposta sem interação. Isso habilita o recebimento da confirmação no Pages, mas o Google pode restringir o comportamento de iframes conforme suas políticas; é obrigatório validar no navegador real antes de disponibilizar a votação ao professor. Se o navegador bloquear a resposta, o Pages não indicará sucesso e exibirá erro por timeout.

## Publicação do Pages
Após testar o Apps Script, abra o workflow manual `.github/workflows/pages.yml` na branch `main`. Digite `PUBLICAR` e informe a URL completa `https://script.google.com/macros/s/.../exec`. O build usa `VITE_CATALOG_ONLY=false` e `VITE_APPS_SCRIPT_URL` com essa URL pública. Não adicionar tokens ou códigos a arquivos `.env`.

## Validação antes de compartilhar
1. Abra o Pages em janela anônima. Verifique Projetos, Sobre, Avaliar e Ranking **sem sair do Pages**.
2. Confira as modalidades do ranking, busca por ID e classificação respeitando cinco avaliações.
3. Teste o estado da votação: aberta/fechada.
4. Faça uma avaliação **apenas com código de teste válido e autorização**, confirme o recibo e verifique a planilha.
5. Repita a mesma requisição de forma controlada para conferir o bloqueio de duplicidades.
6. Feche a votação quando a demonstração terminar.

Em caso de timeout, não repita automaticamente com um novo código: o servidor pode ter registrado a avaliação antes da resposta ser bloqueada. O cliente preserva o identificador da tentativa para repetir de maneira idempotente.

## Limitações
- A plataforma não é o julgamento oficial do evento.
- JSONP é um recurso de leitura deliberadamente público, não serve para dados confidenciais.
- O comportamento de HTML Service em iframe depende do Google. Testes CI são estáticos e **não comprovam** a integração com o Apps Script implantado.
- O backend e a planilha continuam no Google; o Pages não acessa diretamente dados privados.
