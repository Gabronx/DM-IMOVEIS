# DM-016 — Ajustes da reunião de 2026-12-08 (sem aluguel, Reservado, endereço por CEP, login único)

Status: **In Progress** · Branch: `feature/dm-016-ajustes-reuniao` · Origem: anotações do usuário na reunião com a DM (2026-12-08)

---

## New

### Descrição
Na reunião, a DM pediu quatro mudanças:
1. **A DM não aluga imóveis.** Tudo sobre aluguel e locação sai do site e do painel.
2. **Novo status "Reservado"** para imóveis em fechamento de negócio.
3. **Endereço mais rápido no painel.** Hoje a localização só entra por latitude e longitude. O pedido é um campo de CEP
   que preenche sozinho rua, bairro, cidade e UF.
4. **Um único usuário no painel.** A Nicole usa o mesmo login da Deborah.

### Persona
Consultora e assistente (cadastro mais rápido), visitante (não vê serviço que a DM não oferece).

---

## Explorer (PM)

### Decisões
- **Reservado** continua no site com o selo "Reservado" no card e na página. Assim o visitante vê que o imóvel saiu
  do mercado sem a página sumir. No painel ganha filtro próprio e ação rápida no card.
  Sequência no card: Publicar → Reservar → Marcar vendido → Voltar ao site.
- **Rua e número são internos.** O site continua mostrando só bairro e cidade, com o mapa aproximado (~150 m), como hoje.
  Endereço exato na internet expõe o proprietário, e o mapa aproximado já é a regra do site.
  O banco não entrega rua, número e CEP para o público (permissão por coluna).
- **Mapa sem latitude e longitude:** ao salvar, o servidor localiza o endereço no OpenStreetMap (Nominatim) e grava as
  coordenadas. Latitude e longitude continuam editáveis em "Ajuste fino" para quando a localização automática errar.
- **CEP** consultado pelo servidor no ViaCEP (gratuito, sem chave), com a sessão do painel exigida.
- **Login único:** criar só a conta da Deborah no Supabase; a Nicole usa a mesma. Não há tela de cadastro.
  O cadastro público já está desligado (`disable_signup`). O achado 9 da revisão (Nicole com permissão total) deixa de existir.
- **Locação no banco:** nenhum imóvel cadastrado é de locação (conferido em 2026-12-09, 13 imóveis, todos de venda).
  A migração passa a aceitar só "venda" e troca o status "alugado" por "reservado".
- **`/alugar`** redireciona para `/comprar` (301), para links antigos e buscadores.

### Critérios de aceite
- [ ] CA1 — Site sem aluguel: menu, busca da home ("Comprar/Alugar"), `/alugar`, formulários (assuntos), página do imóvel, sitemap e textos
- [ ] CA2 — Painel sem "Locação", "Alugado" e "Vendidos e alugados"
- [ ] CA3 — Status Reservado: editor (4 opções), card (ação rápida), filtro e contagem no painel; selo "Reservado" no site
- [ ] CA4 — Campo CEP no editor: ao completar 8 dígitos, preenche rua, bairro, cidade e UF. CEP inválido ou não encontrado avisa sem apagar o que já foi digitado
- [ ] CA5 — Rua e número no editor; o site não mostra e o público não lê pela API
- [ ] CA6 — Ao salvar com endereço novo, latitude e longitude são preenchidas sozinhas; falha na localização não impede salvar
- [ ] CA7 — Regra pública do banco: só "publicado" e "reservado" (corrige o achado 3 da revisão, que liberava vendidos)
- [ ] CA8 — Migração `0003` aplicada no Supabase (manual, usuário)
- [ ] CA9 — Conta única da Deborah criada no Supabase (manual, usuário)

### Tech
- `supabase/migrations/0003_reservado_endereco.sql`: colunas `cep`, `logradouro`, `numero`; checks de status e finalidade;
  RLS pública; `select` do público por coluna (sem `cep`, `logradouro` e `numero`).
- `src/lib/painel/endereco.ts`: `buscarCep` (ViaCEP) e `localizar` (Nominatim, 1 pedido por salvamento, com tempo-limite).
- Tipos: `Finalidade = "venda"`; `StatusImovel` com `reservado` no lugar de `alugado`.
