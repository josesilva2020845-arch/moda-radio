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
};

const $ = (id) => document.getElementById(id);
const audio = $("audio");
let canalAtual = "mix";
let aTocar = false;

function mostrarEstado(texto) {
  $("estado").textContent = texto;
}

async function tocar() {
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
        title: canal.nome, artist: "M80 Rádio", album: "Rádio Onda Retro",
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
