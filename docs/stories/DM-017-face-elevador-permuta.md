# DM-017 — Face solar, elevador, selo "Estuda permuta" e aviso de imóvel novo

Status: **In Progress** · Branch: `feature/dm-017-novos-campos` · Origem: novos pedidos da DM (2026-12-09)

---

## New

### Descrição
A DM pediu:
1. **Face solar** (norte, sul, leste, oeste) junto das características (área útil, vagas…).
2. **Elevador:** "Sim" quando tem; "—" quando não tem.
3. **Selo "Estuda permuta"** no card do imóvel, ligado e desligado pelo painel.
4. **Aviso de imóvel novo** no mesmo padrão do aviso escuro do pé da tela, o mesmo de "Voltar ao site" no card do painel.

Regra do usuário: seguir o layout atual do site, sem mudar o design.

---

## Explorer (PM)

### Decisões
- Face solar e elevador entram na grade de características da página do imóvel e do editor, com ícone de linha
  dourado como os outros. Aparecem sempre: sem informação, "—".
- Selo "Estuda permuta": no card do site, abaixo do tipo, no mesmo formato do selo de tipo; na página, ao lado de "Venda".
  No painel é um interruptor igual ao de "Destaque na home".
- Aviso de imóvel novo: o quadro dourado do topo do editor virou o aviso escuro do pé da tela, que agora é um componente
  compartilhado (`AvisoPainel`). Aparece só logo depois do "+" (`?novo=1`, que sai do endereço) e tem "Desfazer",
  que apaga o rascunho vazio e volta ao painel. Isso também evita rascunhos esquecidos.

### Critérios de aceite
- [ ] CA1 — Face solar (—, Norte, Sul, Leste, Oeste) no editor e na página do imóvel
- [ ] CA2 — Elevador (— ou Sim) no editor e na página do imóvel
- [ ] CA3 — Interruptor "Selo Estuda permuta" no editor; selo no card do site e na página
- [ ] CA4 — Botão "+" abre o editor com o aviso escuro no pé da tela; "Desfazer" apaga o rascunho e volta ao painel; recarregar não repete o aviso
- [ ] CA5 — Migração `0004_face_elevador_permuta.sql` aplicada antes do deploy (manual, usuário)

### Tech
- Colunas `face_solar` (check), `elevador` e `aceita_permuta` (boolean, padrão falso).
- Ícones `IconSol` e `IconElevador` em `src/components/ui/Icons.tsx`, no mesmo traço dos demais.
