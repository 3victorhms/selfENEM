# selfENEM

Plataforma **gratuita** de autoestudo para o ENEM, feita para estudar sem gastar dinheiro.
Funciona no navegador e pode ser instalada no celular como app (PWA).

## O que faz

- **Rotina de estudos automática**: a partir da data da prova, das horas por semana, dos dias disponíveis e das matérias com mais dificuldade, monta a semana em sessões de 50 minutos (teoria + videoaula, exercícios, redação; nas 4 semanas finais, revisão e simulados). Tópicos com mais erros voltam com mais frequência.
- **Matriz do ENEM**: 4 áreas, 11 matérias e 58 tópicos com peso de incidência (`src/data/matriz.ts`).
- **Exercícios de provas anteriores**: questões oficiais via [API enem.dev](https://enem.dev) (dados públicos, GPL-2.0), com filtro por ano, área e tópico, correção na hora e histórico de acertos.
- **Videoaulas por tópico**: canais gratuitos curados (`src/data/videos.ts`) e, com uma chave da YouTube Data API, um índice automático de vídeos por tópico.
- **Contas grátis**: cada aluno entra com e-mail e senha (ou código por e-mail) e o progresso fica salvo na conta, sincronizado entre celular e computador. Login e banco usam o plano gratuito do Neon (Neon Auth + Data API); a tabela `progresso` tem regra de segurança para cada aluno ver só a própria linha.

## Rodar no computador

```bash
npm install
npm run dev        # abre em http://localhost:5173
npm test           # testes
```

Opcional, para ter as questões offline e mais rápidas:

```bash
node scripts/baixar-questoes.mjs          # todas as provas (cerca de 1 minuto)
YOUTUBE_API_KEY=sua_chave node scripts/indexar-videos.mjs
```

## Publicar de graça (GitHub Pages)

1. Em **Settings → Pages**, escolha **Source: GitHub Actions**. (No plano gratuito do GitHub, o Pages exige repositório público.)
2. Opcional: em **Settings → Secrets and variables → Actions**, crie `YOUTUBE_API_KEY` com uma chave gratuita da YouTube Data API v3 (Google Cloud Console).
3. Cada push na `main` testa, baixa as questões, indexa os vídeos e publica em `https://<usuario>.github.io/selfENEM/`. Toda segunda-feira os dados são atualizados sozinhos.

## Próximos passos possíveis

- Correção de redação guiada pelas 5 competências.
- Classificação das questões por tópico mais precisa (hoje é por palavras-chave).
