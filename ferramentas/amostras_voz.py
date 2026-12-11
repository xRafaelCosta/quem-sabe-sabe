"""Gera amostras de voz do Ze Holofote para o Rafael escolher.

Uso: python ferramentas/amostras_voz.py <pasta_saida>
"""
import asyncio
import sys
from pathlib import Path

import edge_tts

TEXTO = (
    "Boa noite, meu povo! Aqui é o Zé Holofote, e o show vai começar! "
    "Primeira pergunta, valendo a sua dignidade: "
    "Qual é a capital da Austrália? "
    "A: Sydney. B: Melbourne. C: Canberra. D: Perth. "
    "... Canberra! Quem marcou Sydney, calma: o holofote ainda te ama. Um pouquinho."
)

VOZES = [
    ("1-antonio", "pt-BR-AntonioNeural", "+0%", "+0Hz"),
    ("2-antonio-animado", "pt-BR-AntonioNeural", "+12%", "+4Hz"),
    ("3-andrew", "en-US-AndrewMultilingualNeural", "+5%", "+0Hz"),
    ("4-brian", "en-US-BrianMultilingualNeural", "+5%", "+0Hz"),
]


async def main(saida: Path) -> None:
    saida.mkdir(parents=True, exist_ok=True)
    for nome, voz, rate, pitch in VOZES:
        arq = saida / f"voz-{nome}.mp3"
        await edge_tts.Communicate(TEXTO, voz, rate=rate, pitch=pitch).save(str(arq))
        print(arq.name, arq.stat().st_size)


if __name__ == "__main__":
    asyncio.run(main(Path(sys.argv[1])))
