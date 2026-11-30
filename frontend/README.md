# Frontend Universo IF Avalia

Na pasta `frontend`, execute `npm ci`, `npm test`, `npm run build` e `npm run dev`. O catálogo foi extraído dos registros do importador `backend/Catalogo.js`.

## Publicação GitHub Pages

O workflow `.github/workflows/pages.yml` é **manual** e só publica a partir de `main`, mediante confirmação `PUBLICAR`. Ao executá-lo, informe também `apps_script_url`: a URL completa da implantação autorizada do Google Apps Script, terminada em `/exec` e sem parâmetros.

O build é configurado pelo workflow com `VITE_CATALOG_ONLY=false` e `VITE_APPS_SCRIPT_URL` preenchida no formulário. **Não é necessário commitar arquivos `.env.production` com a URL**. Essa URL fará parte do JavaScript público: use apenas uma implantação revisada para acesso público, nunca um endpoint administrativo ou dados sigilosos.

As abas **Avaliar** e **Ranking** são visíveis no GitHub Pages e encaminham o usuário para o aplicativo de avaliação existente no Apps Script. O GitHub Pages é estático: ele não registra votos diretamente e não recebe os dados da planilha.

Antes de publicar, revise a implantação do Apps Script (`/exec`), as permissões de acesso e as configurações de votação. O backend hospedado deve impor todas as validações (código individual, bloqueio de duplicidade, período de votação e amostra mínima do ranking). O painel administrativo permanece fora do frontend público.

Sem uma URL válida, não execute o workflow de publicação. Para desenvolvimento local, configure a URL em `frontend/.env.local` e `VITE_CATALOG_ONLY=false` somente num ambiente autorizado.
