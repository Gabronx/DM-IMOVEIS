# Guia de homologação nos portais — DM Consultoria Patrimonial

Este guia é para a **Deborah** usar junto aos portais. A parte técnica já está **pronta e no ar**:
o site gera automaticamente os arquivos (feeds) que os portais leem e recebe os leads de volta.
A partir de agora, basta **cadastrar o site como imóvel no painel** — ele aparece/atualiza nos portais sozinho.

> **Como funciona, em uma frase:** o site vira a "fonte única". A Deborah cadastra ou atualiza
> o imóvel **uma vez, no painel**, e ele é publicado em todos os portais. Nunca mais imóvel por imóvel.

---

## 📍 Endereços (URLs) que você vai entregar aos portais

Guarde estes três endereços — é só o que os portais precisam:

| Para quê | Endereço |
|---|---|
| **Feed Grupo Zap / Viva Real / Chaves na Mão** | `https://dmconsultimoveis.com.br/feed/vrsync.xml` |
| **Feed ImovelWeb / Wimóveis** | `https://dmconsultimoveis.com.br/feed/opennavent.xml` |
| **Webhook de leads (Grupo Zap)** | `https://dmconsultimoveis.com.br/api/leads/zap` |

Os dois primeiros podem ser abertos no navegador: você vai ver uma página de texto (XML).
Isso é normal — é o "catálogo" que os portais leem.

---

## 1) Grupo Zap / OLX (ZAP Imóveis e Viva Real)

**O que entregar:** o **feed VRSync** e a **URL do webhook** (tabela acima).

**Passos:**
1. No painel do integrador do Grupo Zap, informe a URL do **feed VRSync**.
2. Rode o **validador** deles com essa URL (ele confere se o XML está no padrão). Se acusar algo,
   me mande o print que eu ajusto.
3. Preencha o **formulário de homologação** e informe a **URL do webhook de leads**.
4. Após a homologação, eles enviam uma **Secret Key** (uma senha do integrador).
   👉 **Me repasse essa Secret Key** — eu coloco na configuração do site para proteger o recebimento de leads.
5. Pronto: os imóveis passam a sair no ZAP e no Viva Real, e os contatos que chegarem por lá
   caem direto em **Contatos** no painel.

> **Importante:** o Grupo Zap só aceita imóvel com **CEP** e **no mínimo 5 fotos**. Veja a seção "CEP" no fim.

---

## 2) ImovelWeb / Wimóveis

**O que entregar:** o **feed OpenNavent** (tabela acima).

**Passos:**
1. Com o contato da ImovelWeb, informe a URL do **feed OpenNavent**.
2. Na homologação, eles fornecem **dois dados** que preciso receber de você:
   - o **código da imobiliária** (identificador da DM lá dentro);
   - o **catálogo de características** deles (a lista de "comodidades" com os códigos).
   👉 **Me repasse esses dois** — com eles eu completo o feed (nº de quartos, área e comodidades
   detalhadas), que hoje vai de forma simplificada.
3. A ImovelWeb aceita as fotos como já estão (não precisa de conversão).

---

## 3) Chaves na Mão

**O que entregar:** o **mesmo feed VRSync** do Grupo Zap (tabela acima).

**Passos:**
1. Informe ao time da Chaves na Mão que o site publica no **padrão XML da Viva Real / VRSync**.
2. Aponte para a URL do **feed VRSync**.
3. Eles leem o mesmo arquivo — não precisa de nada diferente.

---

## 4) CEP dos imóveis antigos (ação no painel)

Os imóveis cadastrados **antes** de o site passar a pedir endereço completo estão **sem CEP**.
No feed do Grupo Zap, **imóvel sem CEP não é publicado** (hoje, só 2 de 29 imóveis saem por isso).

**O que fazer:** no painel, abrir cada imóvel antigo e **preencher o CEP** (o campo já busca o
endereço automaticamente). Assim que salvar, o imóvel passa a sair nos portais sozinho —
essa ação é sua, acontece quando você quiser.

> O feed da ImovelWeb **não exige CEP**, então lá os imóveis já aparecem mesmo sem endereço completo.

---

## ✅ Resumo do que preciso receber de você (Gabriel)

Conforme as homologações forem acontecendo, me repasse:

- [ ] **Secret Key** do Grupo Zap (após homologar o webhook)
- [ ] **Código da imobiliária** na ImovelWeb
- [ ] **Catálogo de características** da ImovelWeb (lista com os códigos)

Com isso eu finalizo os últimos ajustes. O resto (gerar os feeds, converter fotos, receber leads)
**já está funcionando em produção**.
