# DM-012 — Lançamento: site novo no domínio dmconsultimoveis.com.br

Status: **Ready** (aguarda acesso ao registro.br) · Branch: `feature/dm-012-lancamento` (quando começar) · Origem: pedido do usuário em 2026-12-08

---

## New

### Descrição
O site novo está no ar só em `dm-imoveis.netlify.app`, fora do Google (versão de apresentação).
O domínio da DM, `dmconsultimoveis.com.br`, ainda abre o site antigo, hospedado na Vercel.
Lançar = o domínio passa a abrir o site novo, o Google passa a indexá-lo e o site antigo é desligado.

### Persona
Visitante (acha a DM no Google pelo endereço dela), consultora (um só site, sem pagar dois).

### Situação em 2026-12-08
- Domínio no **registro.br**, titular DM, vence em **26/02/2028**. DNS do próprio registro.br
  (`a.sec.dns.br` / `c.sec.dns.br`).
- `dmconsultimoveis.com.br` → A `216.150.1.1` (Vercel); `www` → CNAME para o domínio sem www.
- **Sem e-mail no domínio** (sem registro MX): nada de e-mail quebra na troca.
- No site novo: `NEXT_PUBLIC_SITE_URL` vazio (usa o endereço do Netlify) e `NEXT_PUBLIC_INDEXAR` vazio (fora do Google).

---

## Explorer (PM)

### História
Como **consultora**, quero que `dmconsultimoveis.com.br` abra o site novo e apareça no Google, para
que os clientes me encontrem pelo meu endereço e eu deixe de manter o site antigo.

### Pré-requisitos (dependem da Deborah)
- [ ] Usuário como **contato técnico** do domínio no registro.br (ou ela logada na hora da troca)
- [ ] Deborah aprovou o site (textos "A consultoria" e serviços, logo)
- [ ] Saber quem cuida do site antigo na Vercel e quem paga (para desligar sem susto)
- [ ] DM-002 concluída (aviso de contato por e-mail funcionando)
- [ ] "DM-015 TESTE" e outros dados de teste apagados do painel

### Passo a passo
1. **Netlify → Domain management → Add a domain:** `dmconsultimoveis.com.br` e `www.dmconsultimoveis.com.br`.
   Principal: **www** (o sem www redireciona para ele).
2. **registro.br → DNS do domínio** (manter o DNS do registro.br; não precisa trocar para o Netlify):
   - `dmconsultimoveis.com.br` A → `75.2.60.5` (balanceador do Netlify; confirmar o valor que o Netlify mostrar);
   - `www` CNAME → `dm-imoveis.netlify.app`;
   - apagar o A antigo `216.150.1.1`.
   A troca leva de minutos a algumas horas para valer em todo lugar.
3. **Netlify → HTTPS:** esperar o certificado (Let's Encrypt) ser emitido para os dois endereços.
4. **Netlify → Environment variables** (produção) e novo deploy:
   - `NEXT_PUBLIC_SITE_URL = https://www.dmconsultimoveis.com.br`
   - `NEXT_PUBLIC_INDEXAR = true`
   (são lidas no build: sem novo deploy não valem.) Melhor mover as duas para o `netlify.toml`, em
   `[context.production.environment]`, junto do GA: não são segredo e ficam versionadas.
5. **Supabase → Authentication → URL Configuration:** Site URL = o domínio novo; em Redirect URLs, manter
   o endereço do Netlify e incluir o novo (senão os links de "esqueci a senha" do painel apontam para o lugar errado).
6. **Google Analytics → Fluxo "Métricas DM":** trocar a URL do fluxo para o domínio novo.
7. **Google Search Console:** adicionar o domínio (verificação por registro TXT no registro.br), enviar
   `https://www.dmconsultimoveis.com.br/sitemap.xml`.
8. **Site antigo:** antes de desligar, listar as páginas dele que aparecem no Google
   (`site:dmconsultimoveis.com.br`) e, se valer, criar redirecionamentos 301 para as páginas equivalentes do site novo.
   Depois, cancelar o projeto/plano na Vercel.
9. Atualizar `docs/dados-empresa.md`, `.env.example` (tirar o TODO do domínio) e o `site.ts` (comentário do TODO).

### Fluxos alternativos / exceções
- A. Certificado HTTPS não sai: quase sempre é DNS ainda propagando ou o A antigo esquecido. Conferir com
  `nslookup www.dmconsultimoveis.com.br` e esperar.
- B. Algo dá errado depois da troca: voltar o A para `216.150.1.1` traz o site antigo de volta (por isso só
  cancelar a Vercel depois de alguns dias com o site novo estável).
- C. Sem acesso ao registro.br na data: nada muda; o site segue no endereço do Netlify.

### Critérios de aceite
- [ ] CA1 — `https://dmconsultimoveis.com.br` e `https://www.dmconsultimoveis.com.br` abrem o site novo, com cadeado
- [ ] CA2 — O endereço sem www redireciona para o www (um endereço só para o Google)
- [ ] CA3 — Páginas com `<link rel="canonical">`, `sitemap.xml` e `robots.txt` usando o domínio novo; `robots.txt` libera o Google
- [ ] CA4 — Formulários, painel (login e "esqueci a senha") e aviso por e-mail funcionando no domínio novo; o botão "Ver no painel" do e-mail aponta para o domínio novo
- [ ] CA5 — Search Console verificado e sitemap enviado
- [ ] CA6 — GA4 recebendo visitas do domínio novo
- [ ] CA7 — Site antigo na Vercel desligado (depois de alguns dias estável)

### Riscos
- Baixo. Não há e-mail no domínio, e a volta é trocar um registro de DNS.
- Fazer de preferência **depois da apresentação**, num dia útil de manhã, para acompanhar a propagação.
