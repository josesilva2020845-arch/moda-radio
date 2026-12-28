"use strict";

// Emissão sincronizada pelo relógio: a posição na grelha é calculada a partir
// de um instante de referência (data/playlist.json -> "inicio"), por isso
// todos os ouvintes ouvem o mesmo ponto da mesma música, como numa rádio.
const $ = (id) => document.getElementById(id);
const audio = $("audio");
let faixas = [];
let inicioMs = 0;
let totalSeg = 0;
let faixaAtual = -1;
let aTocar = false;

const fmt = (s) => {
  s = Math.max(0, Math.round(s));
  return Math.floor(s / 60) + ":" + String(s % 60).padStart(2, "0");
};

function posicaoAgora() {
  let pos = ((Date.now() - inicioMs) / 1000) % totalSeg;
  if (pos < 0) pos += totalSeg;
  for (let i = 0; i < faixas.length; i++) {
    if (pos < faixas[i].duracao) return { indice: i, desvio: pos };
    pos -= faixas[i].duracao;
  }
  return { indice: 0, desvio: 0 };
}

function mostrar() {
  const { indice, desvio } = posicaoAgora();
  const faixa = faixas[indice];
  $("titulo").textContent = faixa.titulo;
  $("artista").textContent = faixa.artista;
  $("decorrido").textContent = fmt(desvio);
  $("restante").textContent = "-" + fmt(faixa.duracao - desvio);
  $("progresso").style.width = (100 * desvio / faixa.duracao) + "%";
  $("proximas").innerHTML = [1, 2, 3].map((n) => {
    const f = faixas[(indice + n) % faixas.length];
    return `<li>${f.titulo} — ${f.artista}</li>`;
  }).join("");
  return { indice, desvio };
}

function sincronizar() {
  const { indice, desvio } = mostrar();
  const faixa = faixas[indice];
  const precisaTrocar = indice !== faixaAtual;
  if (precisaTrocar) {
    faixaAtual = indice;
    audio.src = faixa.url;
  }
  const acertar = () => { audio.currentTime = desvio; };
  if (audio.readyState >= 1) acertar();
  else audio.addEventListener("loadedmetadata", acertar, { once: true });
  if ("mediaSession" in navigator) {
    navigator.mediaSession.metadata = new MediaMetadata({
      title: faixa.titulo, artist: faixa.artista, album: "Rádio Online Automatizada",
    });
  }
}

async function ouvir() {
  if (aTocar) {
    audio.pause();
    aTocar = false;
    $("ouvir").textContent = "▶ Ouvir em direto";
    $("direto").hidden = true;
    return;
  }
  sincronizar();
  try {
    await audio.play();
    aTocar = true;
    $("ouvir").textContent = "⏸ Pausar";
    $("direto").hidden = false;
  } catch (e) {
    $("titulo").textContent = "Não foi possível começar a emissão.";
  }
}

function programaAgora(blocos) {
  const hora = Number(new Intl.DateTimeFormat("pt-PT", {
    hour: "numeric", hour12: false, timeZone: "Europe/Lisbon",
  }).format(new Date()));
  const bloco = blocos.find((b) =>
    b.inicio <= b.fim ? (hora >= b.inicio && hora < b.fim)
                      : (hora >= b.inicio || hora < b.fim));
  $("programa").textContent = bloco ? `${bloco.nome} · ${bloco.descricao}` : "";
  $("blocos").innerHTML = blocos.map((b) =>
    `<li class="${b === bloco ? "ativo" : ""}"><span>${b.nome}</span>` +
    `<span>${String(b.inicio).padStart(2, "0")}h–${String(b.fim).padStart(2, "0")}h</span></li>`
  ).join("");
}

async function arrancar() {
  const [playlist, grelha] = await Promise.all([
    fetch("data/playlist.json").then((r) => r.json()),
    fetch("data/grelha.json").then((r) => r.json()),
  ]);
  faixas = playlist.faixas;
  inicioMs = Date.parse(playlist.inicio);
  totalSeg = faixas.reduce((soma, f) => soma + f.duracao, 0);
  $("atualizado").textContent =
    "Grelha gerada automaticamente em " + playlist.gerado_em + ".";
  programaAgora(grelha.blocos);
  mostrar();
  setInterval(() => {
    const { indice } = mostrar();
    // Ao mudar de faixa, quem está a ouvir avança em direto para a seguinte.
    if (aTocar && indice !== faixaAtual) {
      sincronizar();
      audio.play().catch(() => {});
    }
    programaAgora(grelha.blocos);
  }, 1000);
}

$("ouvir").addEventListener("click", ouvir);
$("direto").addEventListener("click", () => { sincronizar(); audio.play().catch(() => {}); });
$("volume").addEventListener("input", (e) => { audio.volume = e.target.value / 100; });
audio.volume = 0.85;
audio.addEventListener("ended", () => { if (aTocar) { sincronizar(); audio.play().catch(() => {}); } });
audio.addEventListener("error", () => {
  // Faixa indisponível: salta para a seguinte sem parar a emissão.
  if (aTocar && faixas.length > 1) {
    faixaAtual = (faixaAtual + 1) % faixas.length;
    audio.src = faixas[faixaAtual].url;
    audio.play().catch(() => {});
  }
});

arrancar().catch(() => { $("programa").textContent = "Erro a carregar a grelha."; });

// Êxitos 70/80/90: playlists de vídeos oficiais incorporadas do YouTube.
// Estes temas têm direitos de autor, por isso não são alojados no
// repositório — tocam no leitor oficial, com a publicidade do YouTube.
const PLAYLISTS_DECADA = {
  "70": "PLzpDKuIv-olmsyNsFU8Ru9wwuxKg3Iboq",
  "80": "PL_UYcRGlLHgNWbDUVld4HzpB2qeE3PY6G",
  "90": "PLYVjGTi85afou-GAHkhC6OgU7Merg0G0B",
};

function fecharDecada() {
  $("video").hidden = true;
  $("video").innerHTML = "";
  $("fechar-decada").hidden = true;
}

document.querySelectorAll("[data-decada]").forEach((botao) => {
  botao.addEventListener("click", () => {
    // Pára a emissão da rádio para não tocar por cima dos êxitos.
    if (aTocar) ouvir();
    const lista = PLAYLISTS_DECADA[botao.dataset.decada];
    $("video").innerHTML =
      `<iframe src="https://www.youtube-nocookie.com/embed/videoseries?list=${lista}&autoplay=1&rel=0" ` +
      `title="Êxitos dos anos ${botao.dataset.decada}" ` +
      `allow="autoplay; encrypted-media; picture-in-picture" allowfullscreen></iframe>`;
    $("video").hidden = false;
    $("fechar-decada").hidden = false;
    $("video").scrollIntoView({ behavior: "smooth", block: "center" });
  });
});
$("fechar-decada").addEventListener("click", fecharDecada);
