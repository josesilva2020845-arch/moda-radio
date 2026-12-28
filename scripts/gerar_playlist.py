#!/usr/bin/env python3
"""Gera a grelha da rádio automaticamente.

- Se existirem ficheiros de áudio em musicas/, usa-os (lê a duração real).
- Se não existirem, usa as faixas de demonstração CC BY abaixo.
- A ordem é baralhada com a data do dia (Europe/Lisbon) como semente:
  muda todos os dias, mas é igual para todos os ouvintes nesse dia.
Corre no GitHub Actions todos os dias e sempre que musicas/ muda.
"""
import json
import random
import re
from datetime import datetime
from pathlib import Path
from zoneinfo import ZoneInfo

RAIZ = Path(__file__).resolve().parent.parent
LISBOA = ZoneInfo("Europe/Lisbon")
EXTENSOES = {".mp3", ".ogg", ".m4a", ".wav", ".opus"}

# Demonstração legal: Kevin MacLeod (incompetech.com), CC BY 4.0.
# Substitui por músicas tuas ou licenciadas em musicas/.
DEMO = [
    ("Carefree", 205),
    ("Digital Lemonade", 180),
    ("Monkeys Spinning Monkeys", 125),
    ("Sneaky Snitch", 136),
    ("Happy Alley", 80),
    ("Breaktime", 126),
    ("Aces High", 193),
    ("Fluffing a Duck", 67),
]


def duracao_local(caminho: Path) -> int:
    try:
        from mutagen import File as MutagenFile
        audio = MutagenFile(caminho)
        if audio is not None and audio.info is not None:
            return max(1, round(audio.info.length))
    except Exception:
        pass
    return 180  # último recurso; instala mutagen para durações exatas


def titulo_do_ficheiro(caminho: Path) -> str:
    titulo = re.sub(r"[-_]+", " ", caminho.stem).strip()
    return titulo[:1].upper() + titulo[1:]


def faixas_locais():
    pasta = RAIZ / "musicas"
    ficheiros = sorted(
        p for p in pasta.iterdir()
        if p.is_file() and p.suffix.lower() in EXTENSOES
    ) if pasta.exists() else []
    return [
        {
            "titulo": titulo_do_ficheiro(p),
            "artista": "Rádio Online Automatizada",
            "url": "musicas/" + p.name,
            "duracao": duracao_local(p),
        }
        for p in ficheiros
    ]


def faixas_demo():
    base = "https://incompetech.com/music/royalty-free/mp3-royaltyfree/"
    return [
        {
            "titulo": titulo,
            "artista": "Kevin MacLeod (incompetech.com) · CC BY 4.0",
            "url": base + titulo.replace(" ", "%20") + ".mp3",
            "duracao": duracao,
        }
        for titulo, duracao in DEMO
    ]


def main():
    agora = datetime.now(LISBOA)
    faixas = faixas_locais() or faixas_demo()
    random.Random(agora.strftime("%Y-%m-%d")).shuffle(faixas)

    playlist = {
        # Referência da emissão sincronizada: meia-noite de hoje em Lisboa.
        "inicio": agora.replace(hour=0, minute=0, second=0, microsecond=0).isoformat(),
        "gerado_em": agora.strftime("%d/%m/%Y às %H:%M") + " (Lisboa)",
        "faixas": faixas,
    }
    grelha = {
        "blocos": [
            {"nome": "Madrugada Calma", "inicio": 0, "fim": 6,
             "descricao": "música ambiente para a noite"},
            {"nome": "Manhã em Direto", "inicio": 6, "fim": 10,
             "descricao": "para começar o dia"},
            {"nome": "Meio-Dia", "inicio": 10, "fim": 14,
             "descricao": "ritmo leve ao almoço"},
            {"nome": "Tarde Sonora", "inicio": 14, "fim": 19,
             "descricao": "companhia para a tarde"},
            {"nome": "Noite em Direto", "inicio": 19, "fim": 0,
             "descricao": "o melhor da noite"},
        ]
    }

    (RAIZ / "data").mkdir(exist_ok=True)
    (RAIZ / "data" / "playlist.json").write_text(
        json.dumps(playlist, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    (RAIZ / "data" / "grelha.json").write_text(
        json.dumps(grelha, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    print(f"Grelha gerada: {len(faixas)} faixas, "
          f"{sum(f['duracao'] for f in faixas) // 60} minutos por ciclo.")


if __name__ == "__main__":
    main()
