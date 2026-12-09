# Evidências de linha de comando — 2026-12-08 (chaves omitidas)

## Supabase Auth: cadastro público
{'disable_signup': True, 'mailer_autoconfirm': False}

## Anônimo (chave pública) lendo leads
{"code":"42501","details":null,"hint":"Grant the required privileges to the current role with: GRANT SELECT ON public.leads TO anon;","message":"permission denied for table leads"} HTTP 401

## Anônimo lendo imóveis: status visíveis pela API pública
{'publicado': 12, 'vendido': 1}
[{"codigo":"DM015","status":"vendido","bairro":"Xaxim","preco":1000000.00}]

## Site: imóvel vendido por URL direta / sitemap / listagem
URL direta DM015: HTTP 404
DM015 no sitemap: 0
DM015 em /comprar: 0

## Painel sem sessão
/painel -> 307 https://dm-imoveis.netlify.app/painel/entrar?volta=%2Fpainel
/painel/contatos -> 307 https://dm-imoveis.netlify.app/painel/entrar?volta=%2Fpainel%2Fcontatos
/keystatic -> 404 

## Login com volta externo
name="volta" value="//evil.example"/
(o servidor só aceita destino que começa com /painel: src/app/painel/acoes.ts:38)

## Cabeçalhos
Content-Security-Policy: default-src 'self'; script-src 'self' 'unsafe-inline' https://www.googletagmanager.com https://connect.facebook.net; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob: https://*.supabase.co https://brokers.eemovel.com.br https://*.google-analytics.com https://*.googletagmanager.com https://*.g.doubleclick.net https://www.google.com https://www.google.com.br https://www.facebook.com; font-src 'self'; connect-src 'self' https://*.supabase.co wss://*.supabase.co https://*.google-analytics.com https://*.analytics.google.com https://*.googletagmanager.com https://*.g.doubleclick.net https://www.google.com https://www.google.com.br https://connect.facebook.net https://www.facebook.com; frame-src https://www.google.com https://maps.google.com; frame-ancestors 'self'; object-src 'none'; base-uri 'self'; form-action 'self'; report-uri /api/csp
Permissions-Policy: camera=(), microphone=(), geolocation=()
Referrer-Policy: strict-origin-when-cross-origin
Strict-Transport-Security: max-age=31536000; includeSubDomains; preload
X-Content-Type-Options: nosniff
X-Frame-Options: SAMEORIGIN

## robots.txt
User-Agent: *
Disallow: /


## Repositório GitHub
GET api.github.com/repos/Gabronx/DM-IMOVEIS sem login: HTTP 200 (200 = público)

## Chave secreta no bundle do navegador (.next/static)
valor da chave: 0 arquivos; 'sb_secret_' só no supabase-js (teste de prefixo): 1 arquivo

## npm audit --omit=dev
1 low severity vulnerability

To address all issues, run:
  npm audit fix
