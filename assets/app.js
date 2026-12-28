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
    url: "https://stream-icy.bauermedia.pt/comercial.mp3",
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
  "antena1": {
    nome: "Antena 1",
    url: "https://streaming-live.rtp.pt/liveradio/antena180a/playlist.m3u8",
  },
  "antena3": {
    nome: "Antena 3",
    url: "https://streaming-live.rtp.pt/liveradio/antena380a/playlist.m3u8",
  },
  "oceano": {
    nome: "RFM Oceano Pacífico",
    url: "https://23543.live.streamtheworld.com/OCEANPACIFICAAC.aac",
  },
  "rock": {
    nome: "M80 Rock",
    url: "https://stream-icy.bauermedia.pt/m80rock.aac",
  },
  "pop": {
    nome: "M80 Pop",
    url: "https://stream-icy.bauermedia.pt/m80pop.aac",
  },
  "soul": {
    nome: "M80 Soul",
    url: "https://stream-icy.bauermedia.pt/m80soul.aac",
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
        title: canal.nome, artist: canal.nome, album: "Moda Rádio",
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
  try { localStorage.setItem("onda-retro-canal", codigo); } catch (e) {}
  atualizarBotaoFavorito();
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
let fimDecadaRotacao = 0;
let contagemRotacao = null;

function pararRotacao() {
  if (temporizadorRotacao) clearInterval(temporizadorRotacao);
  if (contagemRotacao) clearInterval(contagemRotacao);
  temporizadorRotacao = null;
  contagemRotacao = null;
  $("rotacao").classList.remove("ativo");
  $("rotacao").textContent =
    "🔁 Rotação automática: 70 → 80 → 90 (30 min cada)";
}

$("rotacao").addEventListener("click", () => {
  if (temporizadorRotacao) { pararRotacao(); return; }
  selecionarCanal("70");
  $("rotacao").classList.add("ativo");
  fimDecadaRotacao = Date.now() + MINUTOS_POR_DECADA * 60 * 1000;
  const mostrarContagem = () => {
    const restantes = Math.max(0, Math.ceil((fimDecadaRotacao - Date.now()) / 60000));
    const proxima = ORDEM_ROTACAO[
      (ORDEM_ROTACAO.indexOf(canalAtual) + 1) % ORDEM_ROTACAO.length];
    $("rotacao").textContent =
      "🔁 Rotação ligada: " + CANAIS[canalAtual].nome + " · a seguir " +
      CANAIS[proxima].nome + " em " + restantes + " min (toca para desligar)";
  };
  mostrarContagem();
  contagemRotacao = setInterval(mostrarContagem, 20000);
  temporizadorRotacao = setInterval(() => {
    const proxima = ORDEM_ROTACAO[
      (ORDEM_ROTACAO.indexOf(canalAtual) + 1) % ORDEM_ROTACAO.length];
    selecionarCanal(proxima);
    fimDecadaRotacao = Date.now() + MINUTOS_POR_DECADA * 60 * 1000;
  }, MINUTOS_POR_DECADA * 60 * 1000);
});

$("volume").addEventListener("input", (e) => {
  audio.volume = e.target.value / 100;
  try { localStorage.setItem("onda-retro-volume", e.target.value); } catch (err) {}
});
try {
  const volGuardado = localStorage.getItem("onda-retro-volume");
  if (volGuardado) $("volume").value = volGuardado;
  const canalGuardado = localStorage.getItem("onda-retro-canal");
  if (canalGuardado && CANAIS[canalGuardado]) {
    canalAtual = canalGuardado;
    $("canal").textContent = CANAIS[canalGuardado].nome;
    document.querySelectorAll("[data-canal]").forEach((b) =>
      b.classList.toggle("ativo", b.dataset.canal === canalGuardado));
    mostrarEstado("Última estação: " + CANAIS[canalGuardado].nome +
                  ". Carrega em ouvir.");
  }
} catch (e) {}
audio.volume = $("volume").value / 100;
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
let embaralharPendente = false;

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
  embaralharPendente = true;
  if (!leitorYT) {
    const alvo = document.createElement("div");
    caixa.appendChild(alvo);
    leitorYT = new YT.Player(alvo, {
      width: "100%", height: "300",
      playerVars: { listType: "playlist", list: PLAYLISTS_YOUTUBE[ano],
                    autoplay: 1, rel: 0 },
      events: {
        // Baralha a playlist para não começar sempre na mesma música:
        // mal a primeira começa, salta para uma ao acaso e segue baralhada.
        onStateChange: (e) => {
          if (e.data === YT.PlayerState.PLAYING && embaralharPendente) {
            embaralharPendente = false;
            try {
              leitorYT.setShuffle(true);
              leitorYT.setLoop(true);
              leitorYT.nextVideo();
            } catch (err) { /* playlist ainda a carregar */ }
          }
        },
      },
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

// Favoritos guardados no telemóvel.
function lerFavoritos() {
  try { return JSON.parse(localStorage.getItem("onda-retro-favoritos")) || []; }
  catch (e) { return []; }
}
function atualizarBotaoFavorito() {
  const favs = lerFavoritos();
  $("favorito").textContent = favs.includes(canalAtual)
    ? "⭐ Nos favoritos (toca para tirar)"
    : "⭐ Guardar nos favoritos";
  const caixa = $("favoritos");
  caixa.innerHTML = "";
  caixa.hidden = favs.length === 0;
  favs.forEach((codigo) => {
    if (!CANAIS[codigo]) return;
    const b = document.createElement("button");
    b.type = "button";
    b.textContent = "⭐ " + CANAIS[codigo].nome;
    b.addEventListener("click", () => { pararRotacao(); selecionarCanal(codigo); });
    caixa.appendChild(b);
  });
}
$("favorito").addEventListener("click", () => {
  let favs = lerFavoritos();
  favs = favs.includes(canalAtual)
    ? favs.filter((c) => c !== canalAtual)
    : [...favs, canalAtual];
  try { localStorage.setItem("onda-retro-favoritos", JSON.stringify(favs)); } catch (e) {}
  atualizarBotaoFavorito();
});
atualizarBotaoFavorito();

// Procurar estação pelo nome.
$("procurar").addEventListener("input", (e) => {
  const termo = e.target.value.trim().toLowerCase();
  document.querySelectorAll(".grelha-estacoes button").forEach((b) => {
    b.style.display = b.textContent.toLowerCase().includes(termo) ? "" : "none";
  });
});

// Temporizador para desligar sozinho.
let temporizadorSono = null;
document.querySelectorAll("[data-minutos]").forEach((botao) => {
  botao.addEventListener("click", () => {
    document.querySelectorAll("[data-minutos]").forEach((b) =>
      b.classList.toggle("ativo", b === botao && botao.dataset.minutos !== "0"));
    if (temporizadorSono) clearTimeout(temporizadorSono);
    const minutos = Number(botao.dataset.minutos);
    if (!minutos) { mostrarEstado("Temporizador desligado."); return; }
    mostrarEstado("A rádio desliga sozinha daqui a " + minutos + " minutos. 🌙");
    temporizadorSono = setTimeout(() => {
      if (aTocar) parar();
      if (leitorYT && leitorYT.pauseVideo) leitorYT.pauseVideo();
      document.querySelectorAll("[data-minutos]").forEach((b) =>
        b.classList.remove("ativo"));
      mostrarEstado("Temporizador: rádio desligada. Boa noite! 🌙");
    }, minutos * 60 * 1000);
  });
});

// Partilhar a rádio.
$("partilhar").addEventListener("click", async () => {
  const dados = {
    title: "Moda Rádio",
    text: "Ouve os êxitos dos anos 70, 80 e 90 em direto:",
    url: location.href,
  };
  try {
    if (navigator.share) await navigator.share(dados);
    else {
      await navigator.clipboard.writeText(location.href);
      mostrarEstado("Link copiado — cola onde quiseres partilhar.");
    }
  } catch (e) { /* partilha cancelada */ }
});

// Surpreende-me: estação ao acaso.
$("aleatorio").addEventListener("click", () => {
  const codigos = Object.keys(CANAIS).filter((c) => c !== canalAtual);
  pararRotacao();
  selecionarCanal(codigos[Math.floor(Math.random() * codigos.length)]);
});

// Modo carro: botões grandes para tocar sem olhar muito.
function aplicarModoCarro(ligado) {
  document.body.classList.toggle("modo-carro", ligado);
  $("modo-carro").textContent = ligado ? "🚗 Modo carro ligado" : "🚗 Modo carro";
  try { localStorage.setItem("moda-radio-modo-carro", ligado ? "1" : "0"); } catch (e) {}
}
$("modo-carro").addEventListener("click", () =>
  aplicarModoCarro(!document.body.classList.contains("modo-carro")));
try {
  if (localStorage.getItem("moda-radio-modo-carro") === "1") aplicarModoCarro(true);
} catch (e) {}
