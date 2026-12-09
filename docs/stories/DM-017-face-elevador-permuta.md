# DM-017 — Face solar, elevador, selo "Estuda permuta" e aviso de imóvel novo

Status: **In Progress** · Branch: `feature/dm-017-novos-campos` · Origem: novos pedidos da DM (2026-12-09)

---

## New

### Descrição
A DM pediu:
1. **Face solar** (norte, sul, leste, oeste) junto das características (área útil, vagas…).
2. **Elevador:** "Sim" quando tem; "—" quando não tem.
3. **Selo "Estuda permuta"** no card do imóvel, ligado e desligado pelo painel.
4. **Avisos do editor** (imóvel novo e "Salvo!") no mesmo padrão do aviso escuro do pé da tela, o mesmo de "Voltar ao site" no card do painel.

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
- [x] CA1 — Face solar (—, Norte, Sul, Leste, Oeste) no editor e na página do imóvel
- [x] CA2 — Elevador: marcado em **Comodidades** como os outros itens (pedido do usuário, 2026-12-09; a lista já tinha "Elevador"). A coluna `elevador` da `0004` ficou sem uso
- [ ] CA3 — Interruptor "Selo Estuda permuta" no editor; selo no card do site e na página
- [x] CA4 — Botão "+" abre o editor com o aviso escuro no pé da tela; "Desfazer" apaga o rascunho e volta ao painel; recarregar não repete o aviso
- [x] CA5 — Migração `0004_face_elevador_permuta.sql` aplicada antes do deploy (manual, usuário, 2026-12-09)

### Tech
- Colunas `face_solar` (check), `elevador` e `aceita_permuta` (boolean, padrão falso).
- Ícones `IconSol` e `IconElevador` em `src/components/ui/Icons.tsx`, no mesmo traço dos demais.

### Ajuste pedido pelo usuário
- As listas do painel (tipo, face solar e elevador) usam a mesma lista da busca da home (`.painel-select` divide as
  regras de `.busca-select` em `globals.css`): caixa branca com sombra, fonte de título em maiúsculas, item escolhido
  dourado. O campo fechado mantém o estilo do editor, com seta fina dourada; o "—" vazio fica claro como nos outros campos.

## QA — 2026-12-09 (local)
| Item | Resultado |
|---|---|
| "+" no painel | ✅ abre o editor com o aviso escuro no pé da tela ("DM014 criado como rascunho…"); `?novo=1` sai do endereço |
| Recarregar o editor | ✅ o aviso não volta |
| "Desfazer" | ✅ apagou o rascunho e voltou ao painel (Rascunhos: 0) |
| Lista de face solar | ✅ mesmo visual da busca da home; seta fina; "—" claro |
| Selo "Estuda permuta" no site | ⏳ conferir no ar (nenhum imóvel publicado tem o selo ligado) |
| Salvar no editor | ✅ a confirmação verde virou o aviso escuro do pé da tela ("DM013 salvo. O site já foi atualizado."); no celular fica acima da barra de salvar |
| `tsc` e `eslint` | ✅ |
