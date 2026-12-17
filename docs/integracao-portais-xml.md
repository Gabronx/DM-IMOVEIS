# Integração com portais via feed XML — documento técnico

> Mapeamento de campos e plano de implementação para publicar os imóveis da DM
> nos portais **Grupo Zap (ZAP + VivaReal)**, **Chaves na Mão** e **ImovelWeb /
> Wimoveis** a partir do nosso banco (Supabase), sem cadastro manual em cada portal.
>
> Status (17/12/2026): a Deborah confirmou adotar o site como fonte única.
> **Implementado:** feed VRSync (`/feed/vrsync.xml`) + conversão de fotos para JPG
> (`/feed/foto.jpg`); feed OpenNavent (`/feed/opennavent.xml`); webhook de leads do
> Zap (`/api/leads/zap`, Basic Auth + idempotência por `originLeadId`). **Pendente:**
> bloco `caracteristicas` do OpenNavent (catálogo da API deles), homologação e
> validação oficial, Secret Keys. Branch `feat/integracao-portais-xml`.

---

## 1. Arquitetura (como funciona)

O XML é **de mão única**: o nosso site é a **fonte**, os portais **consomem**.

```
Painel (Deborah cadastra)  →  Banco Supabase (imoveis + fotos)
        │
        ├─ /feed/vrsync.xml       → Grupo Zap (ZAP + VivaReal) + Chaves na Mão
        └─ /feed/opennavent.xml   → ImovelWeb / Wimoveis
        │
        └─ /api/leads/zap (webhook)  ← Grupo Zap envia os leads (POST JSON)
```

- O robô de cada portal lê a URL do feed **de tempos em tempos** (o Zap processa ~2×/dia).
- **O feed é a verdade total:** imóvel que **não aparecer** no XML é tirado do ar no portal.
- **Leads** voltam pelo caminho inverso (webhook/API) e entram em *Contatos* do painel.
- Não existe "importar" imóveis dos portais para o site — ver seção 7.

São **dois dialetos de XML diferentes** → **dois geradores de feed**.

---

## 2. Nosso modelo de dados (`src/lib/imoveis.ts` → tipo `Imovel`)

Campos relevantes (origem: tabelas `imoveis` e `fotos` do Supabase):

| Campo nosso | Tipo | Observação |
|---|---|---|
| `codigo` | string | Ex.: "DM031". Único. → ID do anúncio nos dois portais |
| `titulo` | string | |
| `finalidade` | `"venda"` | **A DM só trabalha com venda** |
| `tipo` | string | Um de: Apartamento, Casa, Sobrado, Cobertura, Casa em condomínio, Chácara, Terreno, Comercial (`EditorImovel.tsx`) |
| `descricao` | string[] | Parágrafos |
| `quartos` `suites` `banheiros` `vagas` | number \| null | |
| `areaUtil` `areaTotal` | number \| null | m² |
| `preco` | number \| null | BRL, inteiro |
| `condominio` `iptu` | number \| null | BRL |
| `comodidades` | string[] | Lista pt-BR (`src/data/comodidades.json`) |
| `fotos` | string[] | URLs públicas do Supabase Storage (bucket `imoveis`) |
| `legendas` | (string\|null)[] | Mesma ordem de `fotos` |
| `endereco` | string \| null | "Rua X, 100" (logradouro + número) |
| `cep` | string \| null | ⚠️ pode estar vazio |
| `lat` `lng` | number \| null | |
| `bairro` `cidade` `uf` | string | |
| `reservado` | boolean | Em fechamento; segue no site |
| `atualizadoEm` | string | |

Dados da imobiliária (contato/corretor): `src/content/site.ts` → `empresa`
(consultora, CRECI, e-mail, telefone).

---

## 3. Feed VRSYNC — Grupo Zap (+ VivaReal + Chaves na Mão)

- Namespace/raiz: `<ListingDataFeed xmlns="http://www.vivareal.com/schemas/1.0/VRSync" ...>`
- Estrutura: `ListingDataFeed` → `<Header>` + `<Listings>` → vários `<Listing>`.
- Só aceitam VRSYNC. Validador: https://developers.grupozap.com/feeds/xml_validator/
- XSD: `http://xml.vivareal.com/vrsync.xsd`

### 3.1 Header (obrigatório) — dados do desenvolvedor do feed
```xml
<Header>
  <Provider>DM Consultoria Patrimonial</Provider>
  <Email>contato@dmconsultimoveis.com.br</Email>
  <ContactName>Deborah Moreira</ContactName>
  <PublishDate>2026-12-17T10:00:00</PublishDate>
  <Telephone>41-xxxx-xxxx</Telephone>
</Header>
```

### 3.2 Mapa campo a campo (`<Listing>`)

| VRSYNC | Origem nossa | Regras / transformação |
|---|---|---|
| `ListingID` | `codigo` | 1–50 chars, único |
| `Title` | `titulo` | **10–100 chars**, sem HTML, em CDATA |
| `TransactionType` | `finalidade` | `venda` → **`For Sale`** |
| `DetailViewUrl` | `urlImovel()` | `https://dmconsultimoveis.com.br/imovel/{slug}` |
| `Details/ListPrice currency="BRL"` | `preco` | inteiro, sem separador |
| `Details/PropertyAdministrationFee currency="BRL"` | `condominio` | inteiro; `0` = isento |
| `Details/Iptu currency="BRL" period="Yearly"` | `iptu` | inteiro |
| `Details/PropertyType` | `tipo` | **de-para** (3.3) |
| `Details/UsageType` | `tipo` | Comercial→`Commercial`; demais→`Residential` |
| `Details/LivingArea unit="square metres"` | `areaUtil` | sempre enviar ao menos um |
| `Details/LotArea unit="square metres"` | `areaTotal` | usar p/ Terreno/Chácara |
| `Details/Bedrooms` | `quartos` | |
| `Details/Suites` | `suites` | |
| `Details/Bathrooms` | `banheiros` | |
| `Details/Garage type="Parking Space"` | `vagas` | |
| `Details/UnitFloor` | `andar` | se numérico |
| `Details/Description` | `descricao` | **50–3000 chars**, sem HTML, CDATA |
| `Details/Features/Feature` | `comodidades` | **de-para** (3.4) |
| `Location displayAddress="All"` | — | ver abaixo |
| `Location/Country abbreviation="BR"` | — | "Brasil" |
| `Location/State abbreviation="PR"` | `uf` | |
| `Location/City` | `cidade` | CDATA se tiver acento |
| `Location/Neighborhood` | `bairro` | |
| `Location/Address` | `endereco` (logradouro) | |
| `Location/StreetNumber` | `endereco` (número) | |
| `Location/PostalCode` | `cep` | ⚠️ **obrigatório em todo imóvel** |
| `Location/Latitude` `Longitude` | `lat` `lng` | |
| `Media/Item medium="image" primary="true"` | `fotos[0]` | capa |
| `Media/Item medium="image"` | `fotos[1..]` | ordem do XML; `caption`=`legendas` |
| `ContactInfo/Name` | `empresa.consultora` | **obrigatório** |
| `ContactInfo/Email` | `empresa.email` | **obrigatório** |
| `ContactInfo/OfficeName` `Telephone` `Logo` | `empresa` | opcionais |
| `PublicationType` | — | `STANDARD` (padrão) ou conforme contrato |

### 3.3 De-para `tipo` → `PropertyType`

| Nosso `tipo` | VRSYNC `PropertyType` |
|---|---|
| Apartamento | `Residential / Apartment` |
| Casa | `Residential / Home` |
| Sobrado | `Residential / Sobrado` |
| Cobertura | `Residential / Penthouse` |
| Casa em condomínio | `Residential / Condo` |
| Chácara | `Residential / Farm Ranch` |
| Terreno | `Residential / Land Lot` |
| Comercial | `Commercial / Business` *(revisar por caso)* |

### 3.4 De-para comodidades → `Feature` (valores fixos em inglês)

> ⚠️ A lista oficial completa está em
> https://developers.grupozap.com/feeds/vrsync/elements/details.html
> — confirmar os valores abaixo e completar o restante contra ela. Comodidade
> sem equivalente na lista do Zap é simplesmente **omitida** (não inventar valor).

| Nossa comodidade | `Feature` (provisório) |
|---|---|
| Piscina (e variações) | `Pool` |
| Academia | `Gym` |
| Elevador | `Elevator` |
| Varanda / Sacada | `Balcony` |
| Mobiliado | `Furnished` |
| Pet | `Pets Allowed` |
| Portão Eletrônico | `Electronic Gate` |
| Portaria 24 horas / Segurança 24h | `Concierge 24h` |
| Playground | `Playground` |
| Churrasqueira | `Barbecue Balcony` |
| Espaço/Cozinha/Varanda Gourmet | `Gourmet Area` |
| Adega, Closet, Lareira, Sauna, Hidromassagem, Quadra… | *confirmar na lista oficial* |

### 3.5 Fotos (regras do Zap)
- **Só JPG** (webp/png **não** importam). Mín. **5**, máx. 7 MB cada.
- URL funciona como identidade: mudou a imagem, muda a URL.
- ⚠️ **2 pendências** (seção 6): converter nossos webp em JPG e tratar imóveis com <5 fotos.

---

## 4. Feed OpenNavent — ImovelWeb / Wimoveis

- Doc oficial (Grupo QuintoAndar): https://open-classifieds.notion.site/bra
- Raiz `<OpenNavent>` → `<dataModificacao>` (Unix ms) → `<Imoveis>` → `<Imovel>`.
- **Aceita API REST além do XML** (publicar/consultar/leads) — ver seção 7.
- **XSD oficial:** `OpenNaventAvisoBR.xsd` (v1.1).
- Remover anúncio = **não enviar** no XML.

### 4.1 Mapa campo a campo (`<Imovel>`)

| OpenNavent | Origem nossa | Regras |
|---|---|---|
| `dataModificacao` (nível arquivo) | `Date.now()` | Unix **ms**, em CDATA |
| `codigoAnuncio` | `codigo` | único, ≤100, **sem acento** |
| `codigoReferencia` | `codigo` | opcional |
| `tipoPropriedade/idTipo` ou `/tipo` | `tipo` | id/nome do catálogo deles (4.2) |
| `titulo` | `titulo` | **10–100 chars**, CDATA |
| `descricao` | `descricao` | texto livre, CDATA |
| `precos/preco/quantidade` | `preco` | inteiro (Brasil **não** aceita 0) |
| `precos/preco/moeda` | — | `BRL` |
| `precos/preco/operacao` | `finalidade` | `venda` → **`Venda`** |
| `localizacao/endereco` | `endereco` | string |
| `localizacao/localidade` | `bairro,cidade,uf` | `"{bairro},{cidade},{uf},Brasil"` (dispensa `idLocalidade`) |
| `localizacao/codigoPostal` | `cep` | |
| `localizacao/mostrarMapa` | — | `EXACTO` se tiver lat/lng, senão `APROXIMADO`/`NO` |
| `localizacao/latitude` `longitude` | `lat` `lng` | |
| `multimidia/imagens/imagem/urlImagem` | `fotos[]` | **aceita jpeg/png/webp/heic** ✅, até 50 |
| `multimidia/imagens/imagem/titulo` | `legendas[]` | |
| `caracteristicas/caracteristica` | `quartos`, `banheiros`, `vagas`, `areaUtil`, `areaTotal`, `comodidades`, `condominio`, `iptu` | via **id/idValor** do catálogo deles (4.2) |
| `publicador/codigoImobiliaria` | *conta da Deborah na ImovelWeb* | ela fornece |
| `publicador/emailContato` `nomeContato` `telefoneContato` | `empresa` | sobrescreve o painel |

### 4.2 Catálogos da ImovelWeb (via API deles)
Diferente do Zap (strings fixas), a ImovelWeb usa **IDs** que precisamos buscar
uma vez na API deles e guardar como "de-para":
- Tipos: `GET /v1/tipopropriedade` (e `/subtipos`)
- Localidades: `GET /v1/ubicaciones` *(ou mandar `localidade` como string — mais simples)*
- Características (quartos, área, comodidades, condomínio…): `GET /v1/tipopropriedades/{idTipo}/caracteristicas` → cada uma tem `id`, `tipoDeCaracteristica` e `valoresAdmitidos`.
- Moedas/operações: `GET /v1/monedas`, `/v1/operaciones`.

### 4.3 Campos obrigatórios (Brasil)
`codigoAnuncio`, `tipoPropriedade`, `preco` (quantidade + `BRL` + operação),
`localizacao` (endereço/localidade), `titulo` (10–100), `descricao`. Podem ser
exigidos: quartos, banheiros, vagas, área, **≥1 imagem**, lat/long.

---

## 5. Webhook de leads do Grupo Zap

- Eles mandam **1 POST por lead**, `Content-Type: application/json`.
- Responder **2xx** (qualquer outra coisa = falha; reenvio até 3×, retêm 14 dias).
- **Idempotente**: deduplicar por `originLeadId`.
- Validar `clientListingId` em leads de anúncio (responder 4xx se faltar);
  leads de financiamento (`leadType: LEAD_FINANCING`) não têm anúncio.
- Campos: `leadOrigin`, `timestamp`, `originLeadId`, `originListingId`,
  `clientListingId`, `name`, `email`, `ddd`, `phone`, `message`, `temperature`,
  `transactionType` (`RENT`/`SELL`), `extraData`, `leadType`.
- Endpoint nosso sugerido: `POST /api/leads/zap` → grava na tabela de contatos.
- Validador: https://developers.grupozap.com/webhooks/endpoint_validator/

A ImovelWeb trata leads por **API/callbacks** (modo "somente leitura") — avaliar
na fase 2.

---

## 6. Pendências e decisões antes de implementar

| # | Pendência | Onde pega |
|---|---|---|
| 1 | **Fotos JPG para o Zap** — nossas são webp. Gerar JPG (rota de conversão on-the-fly ou derivada salva no Storage). *A ImovelWeb aceita webp, só o Zap exige JPG.* | decisão técnica nossa |
| 2 | **Imóveis com <5 fotos** não entram no Zap (mín. 5). Definir: avisar no painel / só publicar no Zap os que têm ≥5. | regra de negócio |
| 3 | **CEP obrigatório** no VRSYNC. Hoje `cep` é opcional — preencher os que faltam. | Deborah / dados |
| 4 | **Descrição 50–3000 e título 10–100** — validar/limitar antes de emitir. | gerador |
| 5 | **Catálogo de IDs da ImovelWeb** (tipo, características) via API deles. | API ImovelWeb |
| 6 | **Dados de homologação**: `codigoImobiliaria` (ImovelWeb) e Secret Keys (Zap, após o formulário). | contas da Deborah |
| 7 | **De-para de comodidades do Zap** — confirmar contra a lista oficial completa. | doc VRSYNC |
| 8 | Imóvel **reservado**: decidir se sai do feed ou segue publicado. | regra de negócio |
| 9 | Condomínio/IPTU na ImovelWeb vão como **características** (precisa dos IDs). | API ImovelWeb |

---

## 7. Importar × exportar (para alinhar com a Deborah)

- **Exportar (site → portais): sim** — é o que estes feeds fazem.
- **Importar (portais → site): não** — nenhum portal devolve um feed dos imóveis
  que estão dentro dele. O que foi digitado direto no portal **fica lá**.
- Logo, o **site vira a fonte única**. Imóveis que hoje só existem nos portais
  precisam de uma **migração única** para o painel.
- *Exceção parcial:* a **API da ImovelWeb** permite **consultar** os anúncios que
  já estão no ar e os **leads/contatos**, e associar anúncios ao CRM — mas ainda
  são os **nossos** anúncios, não "puxar de terceiros".

---

## 8. Plano de implementação (por etapas)

1. **Feed VRSYNC** (`/feed/vrsync.xml`) — maior alcance (Zap + VivaReal + Chaves na Mão).
   Resolver pendências 1–4 e 7. Validar no validador do Zap até "Arquivo válido".
2. **Webhook de leads do Zap** (`/api/leads/zap`) → Contatos. Validar no endpoint validator.
3. **Homologação Zap**: formulário → Secret Key → ativa. Apontar a URL do feed.
4. **Chaves na Mão**: testar o mesmo feed VivaReal; ajustar com a doc do time deles.
5. **Feed OpenNavent** (`/feed/opennavent.xml`) — buscar catálogos (4.2), montar de-para,
   validar no XSD. Registrar a URL no painel da ImovelWeb.
6. **(Fase 2)** API/callbacks da ImovelWeb para leads e consulta de estoque.

### Notas de arquitetura
- Reaproveitar `getImoveis("venda")` como fonte; cada feed é uma Route Handler
  que serve `Content-Type: application/xml` com cache (tag `imoveis`, revalida no save do painel).
- Escapar XML / usar CDATA onde a doc pede (título, descrição, cidade com acento).
- Feeds e webhook servem **só em produção** (não expor dados/contatos reais em dev).
