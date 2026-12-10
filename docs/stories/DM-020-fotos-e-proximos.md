# DM-020 — Lista de fotos, imóveis mais próximos e capa sem subtítulo

Status: **In Progress** · Branch: `feature/DM-020-fotos-e-proximos` · Origem: reunião com a dona (2026-12-10)

---

## Decisões
- **Capa:** sai "Estamos aqui para ajudar você a encontrar seu novo lar."; o título fica igual. Ela ainda vai escolher outra frase (`subtitulo` em `content/home.json`; vazio = não aparece).
- **Fotos do imóvel:** clicar no mosaico (ou no carrossel do celular) abre a lista com todas as fotos empilhadas, na foto clicada: uma grande e duas menores no computador, uma por linha no celular. Clicar em uma foto da lista abre a tela cheia que já existia.
- **Card ao lado da lista (só computador):** mensagens prontas e texto; ao tocar em "Enviar" abrem nome, telefone, e-mail e LGPD (mesmo envio do "Tenho interesse"). Sem rolagem própria. No celular, só as fotos.
- **Mosaico:** o botão "Ver as N fotos" saiu; o total aparece sobre a última foto, com uma camada leve, e abre a lista do início.
- **Confirmação de envio animada** (círculo, ✓ desenhado, texto subindo) em todos os formulários: Tenho interesse, card das fotos, Contato e Anuncie.
- O "voltar" do navegador fecha a tela cheia, depois a lista, sem sair do imóvel.
- **Imóveis semelhantes:** os 3 mais próximos em linha reta. Com a mesma distância (mesmo prédio), vem antes o mais parecido em tipo, preço e quartos. Sem coordenadas, vale mesmo bairro, depois mesma cidade.

## Critérios de aceite
- [x] CA1 — Capa sem o subtítulo e com o mesmo título
- [x] CA2 — Lista de fotos no computador e no celular; tela cheia igual à anterior
- [x] CA3 — Esc, botão e "voltar" fecham um nível por vez
- [x] CA4 — Os 3 semelhantes são os mais próximos em todas as páginas de imóveis
- [x] CA5 — Card de contato em duas etapas cabe na tela sem rolagem própria
- [x] CA6 — Confirmação animada nos quatro formulários; aparece pronta com "reduzir movimento"
