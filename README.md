# Rádio Anos 70 · 80 · 90

Rádio online gratuita no GitHub Pages, só áudio, sem vídeo: um botão
para ouvir em direto e quatro canais — Mix 70·80·90, Anos 70, Anos 80
e Anos 90.

A emissão é dos canais digitais da **M80 Rádio** (Bauer Media Audio
Portugal), a estação portuguesa dos anos 70, 80 e 90, que tem as
licenças destas músicas. O leitor liga-se diretamente ao stream da
estação (`stream-icy.bauermedia.pt`); nada é alojado nem retransmitido
por este repositório. O YouTube não serve para isto: as regras do
leitor incorporado obrigam o vídeo a estar visível, por isso não dá
para tocar só o áudio escondendo o vídeo.

## Emissão própria (alternativa guardada)

O repositório mantém também a base de uma emissão própria
automatizada, para músicas próprias ou licenciadas em `musicas/`:

O GitHub não mantém um servidor de streaming ligado 24/7 (cada job do
Actions pára ao fim de 6 horas), por isso a emissão é **sincronizada pelo
relógio**: a posição na grelha é calculada a partir da meia-noite de
Lisboa, e todos os ouvintes ouvem o mesmo ponto da mesma música, como
numa rádio a sério. Quem entra a meio entra a meio da faixa.

A automação (`.github/workflows/automatizar.yml`) corre:

- **todos os dias de manhã** — baralha a ordem das faixas com a data do
  dia como semente e publica a nova grelha;
- **sempre que juntares músicas** a `musicas/` — lê as durações reais e
  regenera a grelha.

## Ligar o site (uma vez)

1. No repositório: **Settings → Pages**.
2. Em **Build and deployment → Source**, escolhe **Deploy from a branch**.
3. Branch: **main**, pasta: **/ (root)** → **Save**.
4. Ao fim de 1–2 minutos, a rádio fica em
   `https://<utilizador>.github.io/radio-online-automatizada/`.

## Pôr as tuas músicas

1. Copia os ficheiros para a pasta `musicas/` (mp3, ogg, m4a, wav, opus).
2. Faz commit/push. A grelha atualiza-se sozinha.

Sem músicas tuas, toca a demonstração legal: Kevin MacLeod
(incompetech.com), CC BY 4.0, com créditos no site.

**Direitos de autor:** só emitas músicas tuas ou licenciadas para emissão
pública. Não ponhas música comercial sem licença.

## Êxitos dos anos 70, 80 e 90

Os canais do site são a emissão digital da M80 Rádio por década
(Mix, 70s, 80s, 90s). É a forma legal de ter os êxitos a tocar em
direto, só áudio, sem licença própria: quem emite e licencia é a
estação. Uma emissão própria só com estes temas exigiria licença de
emissão (em Portugal, SPA/PassMúsica) e um servidor de streaming.

## Limites do GitHub Pages

- Site publicado até 1 GB; banda flexível de 100 GB/mês.
- Cada ficheiro no Git até 100 MB.
- Repositório público (o Pages gratuito exige-o).

Se um dia a audiência crescer, o passo seguinte é um servidor de streaming
a sério (Icecast/AzuraCast num VPS barato) — a grelha e as músicas
aproveitam-se tal como estão.

## Estrutura

- `index.html`, `assets/` — o leitor (telemóvel e PC, com controlos no
  ecrã de bloqueio via Media Session).
- `data/playlist.json`, `data/grelha.json` — grelha gerada automaticamente.
- `musicas/` — as tuas faixas.
- `scripts/gerar_playlist.py` — o gerador da grelha.
- `.github/workflows/automatizar.yml` — a automação diária.
