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
- **Endereço completo no site** (pedido da dona, 2026-12-09): a página do imóvel mostra rua, número, bairro,
  cidade/UF e CEP, e o mapa marca o ponto exato. A primeira versão escondia rua e número e arredondava o mapa
  (~150 m); a migração `0004`, que fechava essas colunas para o público, foi descartada antes de ser aplicada.
  As colunas `lat_aprox`/`lng_aprox` da `0003` ficaram sem uso. Os Termos passaram a dizer que o mapa segue o endereço cadastrado.
- **Mapa sem latitude e longitude:** ao salvar, o servidor localiza o endereço no OpenStreetMap (Nominatim) e grava as
  coordenadas. Latitude e longitude continuam editáveis em "Ajuste fino" para quando a localização automática errar.
- **CEP** consultado pelo servidor no ViaCEP (gratuito, sem chave), com a sessão do painel exigida.
- **Login único:** criar só a conta da Deborah no Supabase; a Nicole usa a mesma. Não há tela de cadastro.
  O cadastro público já está desligado (`disable_signup`). O achado 9 da revisão (Nicole com permissão total) deixa de existir.
- **Locação no banco:** nenhum imóvel cadastrado é de locação (conferido em 2026-12-09, 13 imóveis, todos de venda).
  A migração passa a aceitar só "venda" e troca o status "alugado" por "reservado".
- **`/alugar`** redireciona para `/comprar` (301), para links antigos e buscadores.

### Critérios de aceite
- [x] CA1 — Site sem aluguel: menu, busca da home ("Comprar/Alugar"), `/alugar`, formulários (assuntos), página do imóvel, sitemap e textos
- [x] CA2 — Painel sem "Locação", "Alugado" e "Vendidos e alugados"
- [x] CA3 — Status Reservado: editor (4 opções), card (ação rápida), filtro e contagem no painel; selo "Reservado" no site
- [x] CA4 — Campo CEP no editor: ao completar 8 dígitos, preenche rua, bairro, cidade e UF. CEP inválido ou não encontrado avisa sem apagar o que já foi digitado
- [x] CA5 — Rua e número no editor e na página do imóvel, com mapa no ponto exato
- [x] CA6 — Ao salvar com endereço novo, latitude e longitude são preenchidas sozinhas; falha na localização não impede salvar
- [x] CA7 — Regra pública do banco: só "publicado" e "reservado" (corrige o achado 3 da revisão, que liberava vendidos)
- [x] CA8 — Migração `0003` aplicada no Supabase (manual, usuário, 2026-12-09). A `0004` foi descartada (endereço passou a ser público)
- [ ] CA9 — Conta única da Deborah criada no Supabase (manual, usuário)

### Tech
- `supabase/migrations/0003_reservado_endereco.sql`: colunas `cep`, `logradouro`, `numero`; checks de status e finalidade;
  RLS pública; `select` do público por coluna (sem `cep`, `logradouro` e `numero`).
- `src/lib/painel/endereco.ts`: `buscarCep` (ViaCEP) e `localizar` (Nominatim, 1 pedido por salvamento, com tempo-limite).
- Tipos: `Finalidade = "venda"`; `StatusImovel` com `reservado` no lugar de `alugado`.

## QA — 2026-12-09 (local, banco real, imóvel de teste DM015)
| Item | Resultado |
|---|---|
| `/alugar` | ✅ 308 para `/comprar`; home, comprar, anuncie, contato e sitemap sem "alug"/"locação" |
| CEP 80240-210 no editor | ✅ preencheu rua e bairro (Xaxim → Água Verde) e pediu o número |
| ViaCEP lento (1 em 4 pedidos passou de 15 s) | ✅ após 4 s a BrasilAPI responde; CEP inexistente avisa "não encontrado" |
| Salvar com rua e número | ✅ latitude/longitude preenchidas sozinhas (Nominatim); `lat_aprox` calculada |
| Reservado | ✅ selo no card e na página, aviso de negociação, `schema.org/Reserved`; resumo do painel com "Reservados" |
| Página pública do reservado | ✅ selo e aviso (o endereço completo passou a aparecer depois, a pedido da dona) |
| Celular (490 px) | ✅ bairro/cidade/UF e CEP/rua/número em linha (o `w-full` do estilo comum anulava as larguras) |
| Bug encontrado (já existia) | ✅ corrigido: depois de salvar, o React limpava o formulário e a situação voltava para a da abertura; um 2º salvamento gravaria a situação errada |
| DM015 devolvido ao original | ✅ rascunho, Xaxim, sem endereço |
| `tsc` e `eslint` | ✅ |
