"use strict";

// Rádio online só áudio: canais digitais da M80 Rádio (Bauer Media),
// a estação portuguesa dos anos 70/80/90, com as licenças das músicas.
// O leitor liga-se diretamente à emissão da estação — sem vídeo.
const CANAIS = {
  "mix": {
    nome: "Mix 70 · 80 · 90",
    url: "https://stream-icy.bauermedia.pt/m80.aac",
  },
  "70": {
    nome: "Anos 70",
    url: "https://stream-icy.bauermedia.pt/m8070.aac",
  },
  "80": {
    nome: "Anos 80",
    url: "https://stream-icy.bauermedia.pt/m8080.aac",
  },
  "90": {
    nome: "Anos 90",
    url: "https://stream-icy.bauermedia.pt/m8090.aac",
  },
  // Outras estações portuguesas (emissão direta de cada estação).
  "comercial": {
    nome: "Rádio Comercial",
    url: "https://stream-hls.bauermedia.pt/comercial.aac/playlist.m3u8",
  },
  "rfm": {
    nome: "RFM",
    url: "https://23603.live.streamtheworld.com/RFMAAC.aac",
  },
  "renascenca": {
    nome: "Renascença",
    url: "https://22593.live.streamtheworld.com/RADIO_RENASCENCAAAC.aac",
  },
  "cidade": {
    nome: "Cidade FM",
    url: "https://stream-icy.rayo.pt/cidade.aac",
  },
  "smooth": {
    nome: "Smooth FM",
    url: "https://stream-icy.bauermedia.pt/smooth.aac",
  },
  "tsf": {
    nome: "TSF",
    url: "https://directo.tsf.pt/tsfdirecto.mp3",
  },
  "baladas": {
    nome: "M80 Baladas",
    url: "https://stream-icy.bauermedia.pt/m80ballads.aac",
  },
  "dance": {
    nome: "M80 Dance",
    url: "https://stream-icy.bauermedia.pt/m80dance.aac",
  },
  "disco": {
    nome: "M80 Disco",
    url: "https://stream-icy.rayo.pt/m80disco.aac",
  },
};

const $ = (id) => document.getElementById(id);
const audio = $("audio");
let canalAtual = "mix";
let aTocar = false;

function mostrarEstado(texto) {
  $("estado").textContent = texto;
}

async function tocar() {
  // Pára o YouTube para não tocarem os dois ao mesmo tempo.
  if (typeof leitorYT !== "undefined" && leitorYT && leitorYT.pauseVideo) {
    try { leitorYT.pauseVideo(); } catch (e) { /* leitor ainda a carregar */ }
  }
  const canal = CANAIS[canalAtual];
  if (audio.src !== canal.url) audio.src = canal.url;
  mostrarEstado("A ligar à emissão…");
  try {
    await audio.play();
    aTocar = true;
    document.body.classList.add("tocando");
    $("ouvir").textContent = "⏸ Pausar";
    mostrarEstado("A tocar em direto · " + canal.nome);
    if ("mediaSession" in navigator) {
      navigator.mediaSession.metadata = new MediaMetadata({
        title: canal.nome, artist: canal.nome, album: "Rádio Onda Retro",
      });
    }
  } catch (e) {
    aTocar = false;
    document.body.classList.remove("tocando");
    $("ouvir").textContent = "▶ Ouvir em direto";
    mostrarEstado("Não foi possível ligar. Tenta outra vez daqui a pouco.");
  }
}

function parar() {
  audio.pause();
  // Larga a ligação ao direto para, ao retomar, entrar no ponto atual.
  audio.removeAttribute("src");
  audio.load();
  aTocar = false;
  document.body.classList.remove("tocando");
  $("ouvir").textContent = "▶ Ouvir em direto";
  mostrarEstado("Em pausa. Carrega em ouvir para voltar ao direto.");
}

$("ouvir").addEventListener("click", () => (aTocar ? parar() : tocar()));

function selecionarCanal(codigo) {
  canalAtual = codigo;
  document.querySelectorAll("[data-canal]").forEach((b) =>
    b.classList.toggle("ativo", b.dataset.canal === codigo));
  $("canal").textContent = CANAIS[codigo].nome;
  // Mudar de década começa logo a tocar, como numa rádio.
  tocar();
}

document.querySelectorAll("[data-canal]").forEach((botao) => {
  botao.addEventListener("click", () => {
    pararRotacao();
    selecionarCanal(botao.dataset.canal);
  });
});

// Rotação automática: 70 → 80 → 90 → 70…, 30 minutos em cada década.
// Os canais são emissões contínuas (não "acabam"), por isso a passagem
// é por tempo.
const ORDEM_ROTACAO = ["70", "80", "90"];
const MINUTOS_POR_DECADA = 30;
let temporizadorRotacao = null;

function pararRotacao() {
  if (temporizadorRotacao) clearInterval(temporizadorRotacao);
  temporizadorRotacao = null;
  $("rotacao").classList.remove("ativo");
  $("rotacao").textContent =
    "🔁 Rotação automática: 70 → 80 → 90 (30 min cada)";
}

$("rotacao").addEventListener("click", () => {
  if (temporizadorRotacao) { pararRotacao(); return; }
  selecionarCanal("70");
  $("rotacao").classList.add("ativo");
  $("rotacao").textContent =
    "🔁 Rotação ligada: a seguir Anos 80 (toca para desligar)";
  temporizadorRotacao = setInterval(() => {
    const proxima = ORDEM_ROTACAO[
      (ORDEM_ROTACAO.indexOf(canalAtual) + 1) % ORDEM_ROTACAO.length];
    selecionarCanal(proxima);
    const depois = ORDEM_ROTACAO[
      (ORDEM_ROTACAO.indexOf(proxima) + 1) % ORDEM_ROTACAO.length];
    $("rotacao").textContent =
      "🔁 Rotação ligada: a seguir " + CANAIS[depois].nome +
      " (toca para desligar)";
  }, MINUTOS_POR_DECADA * 60 * 1000);
});

$("volume").addEventListener("input", (e) => { audio.volume = e.target.value / 100; });
audio.volume = 0.85;
audio.addEventListener("playing", () => {
  if (aTocar) mostrarEstado("A tocar em direto · " + CANAIS[canalAtual].nome);
});
audio.addEventListener("waiting", () => {
  if (aTocar) mostrarEstado("A carregar a emissão…");
});
audio.addEventListener("error", () => {
  if (aTocar) mostrarEstado("A emissão falhou. Carrega em ouvir para tentar de novo.");
});

// Relógio de Lisboa no topo.
function atualizarRelogio() {
  $("relogio").textContent = new Date().toLocaleTimeString("pt-PT", {
    hour: "2-digit", minute: "2-digit", timeZone: "Europe/Lisbon",
  });
}
atualizarRelogio();
setInterval(atualizarRelogio, 20000);

// Êxitos do YouTube por década: playlists oficiais incorporadas.
// O leitor fica visível (regras do YouTube: mínimo 200x200, sem esconder
// nem tapar), mas toca aqui na página, música atrás de música, sem
// abrir o YouTube.
const PLAYLISTS_YOUTUBE = {
  "70": "PLzpDKuIv-olmsyNsFU8Ru9wwuxKg3Iboq",
  "80": "PL_UYcRGlLHgNWbDUVld4HzpB2qeE3PY6G",
  "90": "PLYVjGTi85afou-GAHkhC6OgU7Merg0G0B",
};
let leitorYT = null;
let apiYTPronta = false;
let anoPendente = null;

window.onYouTubeIframeAPIReady = () => {
  apiYTPronta = true;
  if (anoPendente) tocarYoutube(anoPendente);
};

function carregarApiYoutube() {
  if (document.getElementById("api-youtube")) return;
  const script = document.createElement("script");
  script.id = "api-youtube";
  script.src = "https://www.youtube.com/iframe_api";
  document.head.appendChild(script);
}

function tocarYoutube(ano) {
  // Pára a M80 para não tocarem as duas ao mesmo tempo.
  if (aTocar) parar();
  const caixa = $("leitor-youtube");
  caixa.hidden = false;
  document.querySelectorAll("[data-ano]").forEach((b) =>
    b.classList.toggle("ativo", b.dataset.ano === ano));
  if (!apiYTPronta) { anoPendente = ano; carregarApiYoutube(); return; }
  anoPendente = null;
  if (!leitorYT) {
    const alvo = document.createElement("div");
    caixa.appendChild(alvo);
    leitorYT = new YT.Player(alvo, {
      width: "100%", height: "300",
      playerVars: { listType: "playlist", list: PLAYLISTS_YOUTUBE[ano],
                    autoplay: 1, rel: 0 },
    });
  } else {
    leitorYT.loadPlaylist({ listType: "playlist", list: PLAYLISTS_YOUTUBE[ano] });
  }
  mostrarEstado("A tocar êxitos dos Anos " + ano + " (YouTube)");
  $("canal").textContent = "Êxitos Anos " + ano;
}

document.querySelectorAll("[data-ano]").forEach((botao) => {
  botao.addEventListener("click", () => tocarYoutube(botao.dataset.ano));
});
