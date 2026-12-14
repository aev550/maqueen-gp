# Autódromo Maqueen GP

Jogo web em português (Portugal): quiz de robótica com corridas 2D, perfis de professor e aluno, jogos editáveis, classificação em tempo real por polling e armazenamento Supabase. Esta pasta é o projeto completo para GitHub + Supabase + Cloudflare Pages.

## O que está incluído

- `src/`: aplicação React, páginas de autenticação, painel, editor de quizzes, pista e vista de aluno.
- `supabase/schema.sql`: tabelas, políticas RLS e funções seguras para as corridas. As respostas corretas ficam no servidor; o aluno só recebe as opções.
- `supabase/functions/manage-account/`: criação e remoção de contas sem expor a chave administrativa no navegador.
- `src/lib/templates.ts`: 4 modelos de quiz, incluindo 10 perguntas sobre o Maqueen.
- `.env.example`: variáveis públicas necessárias para desenvolvimento e publicação.

## Publicação, passo a passo

### 1. Criar o projeto Supabase

1. Cria uma conta em [supabase.com](https://supabase.com/) e cria um projeto. Guarda a palavra-passe da base de dados num gestor de palavras-passe.
2. No painel do projeto, abre **SQL Editor → New query**.
3. Abre `supabase/schema.sql` deste pacote, copia o conteúdo inteiro para o editor e carrega em **Run**. Espera pela confirmação de sucesso.
4. Abre **Project Settings → API** e copia o **Project URL** e a chave **anon / publishable**. Esta chave é pública por desenho; as políticas RLS do SQL limitam o que cada sessão pode ver e alterar.

### 2. Instalar a função de gestão de contas

A função só trata da criação/remoção de contas. A chave `service_role`/`secret` fica dentro do Supabase e nunca é colocada no GitHub nem no frontend.

1. Instala Node.js LTS e Git no computador, se ainda não estiverem instalados.
2. No terminal, instala a CLI do Supabase: `npm install --global supabase`.
3. Entra na pasta descomprimida deste projeto e executa:

   ```sh
   supabase login
   supabase link --project-ref O_ID_DO_TEU_PROJETO
   ```

   O ID aparece no URL do painel Supabase, entre `https://` e `.supabase.co`.
4. Cria um código de instalação longo e privado (por exemplo, uma frase aleatória de pelo menos 32 caracteres). Define-o como segredo e publica a função:

   ```sh
   supabase secrets set BOOTSTRAP_CODE="COLOCA_AQUI_UM_CODIGO_ALEATORIO"
   supabase functions deploy manage-account
   ```

5. Não publiques nem partilhes esse código. O formulário inicial pede-o; depois de criada a primeira conta de administrador principal, a inscrição inicial fica bloqueada. Os professores criam as contas dos restantes administradores e alunos no painel.

### 3. Enviar o código para o GitHub

1. Cria um repositório no GitHub. Pode ser privado.
2. Copia esta pasta para uma pasta local com o nome que preferires. Na pasta do projeto executa:

   ```sh
   git init
   git add .
   git commit -m "Adicionar Autódromo Maqueen GP"
   git branch -M main
   git remote add origin https://github.com/TEU_UTILIZADOR/TEU_REPOSITORIO.git
   git push -u origin main
   ```

   Substitui o endereço pelo URL do repositório. O `.gitignore` exclui `.env`, dependências e ficheiros gerados.

### 4. Publicar gratuitamente no Cloudflare Pages

1. Cria uma conta em [Cloudflare](https://dash.cloudflare.com/), abre **Workers & Pages → Create → Pages → Connect to Git** e autoriza o repositório GitHub.
2. Seleciona o repositório e configura:
   - Framework preset: **Vite** (ou **None**)
   - Build command: `npm run build`
   - Build output directory: `dist`
3. Em **Environment variables** adiciona para produção:
   - `VITE_SUPABASE_URL` = Project URL do Supabase
   - `VITE_SUPABASE_ANON_KEY` = chave anon/publishable do Supabase
4. Carrega em **Save and Deploy**. O Cloudflare mostra um endereço como `https://nome-do-projeto.pages.dev`. Cada push à branch `main` publica a versão nova.

Não coloques `SUPABASE_SERVICE_ROLE_KEY`, `SUPABASE_SECRET_KEYS`, palavra-passe da base de dados ou `BOOTSTRAP_CODE` nas variáveis do Cloudflare nem no código. Só os dois valores `VITE_...` acima são do browser.

### 5. Criar a primeira conta e experimentar

1. Abre o endereço `pages.dev` e entra em **Administrador → Primeira utilização**.
2. Usa o código `BOOTSTRAP_CODE` definido nos segredos da função e escolhe uma palavra-passe forte, com pelo menos 10 caracteres.
3. No painel, abre **Jogos** para editar o modelo Maqueen ou adicionar um dos outros modelos.
4. Abre **Alunos**, cria contas para a turma e partilha os números e palavras-passe com os alunos por um canal privado.
5. Abre **Corrida → Abrir corrida**. Os alunos entram em **Aluno**, escolhem a corrida, nome e cor. O professor inicia e acompanha no painel/quadro.

## Desenvolvimento local

1. Copia `.env.example` para `.env` e preenche o URL e chave pública do Supabase.
2. Na pasta do projeto executa `npm install` e depois `npm run dev`.
3. Para validar o pacote de produção executa `npm run build`; publica sempre o diretório `dist`.

## Limites e segurança

- O serviço usa o plano gratuito do Supabase e o plano gratuito do Cloudflare Pages. Os limites e regras dos planos podem mudar; no plano gratuito do Supabase, projetos podem ser pausados após uma semana sem atividade e há quotas de base de dados/uso. Consulta a página de preços antes de usar numa turma grande ou em produção contínua.
- A aplicação usa polling de 1 segundo para atualizar a corrida. Para uma turma pequena/média funciona sem configurar Realtime.
- O editor permite alterar título, nome da corrida, descrição, texto das perguntas e opção correta. O esquema inicial oferece modelos de quatro temas.
- Para proteger alunos, cria apenas contas necessárias e usa nomes/números que a escola autorize a guardar num fornecedor cloud. Não coloques dados pessoais sensíveis de menores sem autorização da escola/encarregado responsável.
- O endereço gratuito será `*.pages.dev`; para usar um domínio próprio é preciso ter esse domínio. Não existe um domínio `chatgpt.site` automático incluído neste pacote.
- A conta principal não é eliminável pelo painel. A função administrativa usa segredo Supabase e valida a sessão antes de executar qualquer operação privada.

## Estrutura

```text
src/                         aplicação web
supabase/schema.sql          base de dados e políticas de acesso
supabase/config.toml         configuração da Edge Function
supabase/functions/manage-account/index.ts
```

Se uma publicação falhar, verifica primeiro que as duas variáveis `VITE_...` estão definidas no Cloudflare, que o SQL foi executado e que a função `manage-account` aparece como **Deployed** no painel Supabase.
