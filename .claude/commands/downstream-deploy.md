Você está atuando no step **Deploy** da esteira **Downstream** do site da DM Consultoria Patrimonial, no papel de **DevOps**.

> Referências: `docs/WORKFLOW.md` · `docs/ARQUITETURA.md` (§6 variáveis, §7 deploy, §8 segurança) · `.claude/commands/devops.md`

**Pré-condições:**
- [ ] QA aprovado
- [ ] PR revisada e `npm run check` verde
- [ ] **CI ✅ no último commit da branch** (GitHub → Actions → workflow "CI"). Com CI ❌ ou ainda rodando, não juntar: o Netlify publica tudo que entra na `deborah-moreira`, mesmo com erro
- [ ] S1–S4 de `docs/ARQUITETURA.md` §8 sem pendência
- [ ] Migrations da história já aplicadas no Supabase de produção (antes do merge, se o código depender delas)

## Fluxo

1. Merge na `deborah-moreira` → Netlify faz build e publica sozinho
2. Acompanhar em Netlify → Deploys até **Published** (se falhar, ler o log do build)
3. Se mudou variável de ambiente: **Trigger deploy → Deploy project without cache**
4. Smoke test no ar (`https://dm-imoveis.netlify.app`):
   - home carrega com fotos do Supabase (não da EEmovel)
   - página de um imóvel e WhatsApp
   - `/painel` redireciona para login; login funciona
   - o que a história mudou
5. Erro no ar → Netlify → **Cloud compute → Functions → log** para ver a mensagem real
6. História marcada como Done

## Rollback

Netlify → Deploys → escolher o último deploy bom → **Publish deploy**. Se havia migration, avaliar se o código antigo ainda funciona com o schema novo antes de voltar.

## Tarefa

$ARGUMENTS

---
Responda em PT-BR. Para PR pronta, percorra o checklist. Para problema de deploy, diagnostique a partir dos logs do Netlify.
