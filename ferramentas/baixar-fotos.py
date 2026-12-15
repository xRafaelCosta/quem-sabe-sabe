"""Onde Fica Isso?: baixa as fotos do Commons, reduz e guarda junto com o site.

Para cada pergunta de site/dados/perguntas/foto-*.json sem a foto em site/img/fotos/,
baixa a miniatura de "imagem.origem" (1920 px de largura, ou o original se for menor),
e grava duas versões em WebP:
  <id>.webp      TV: Full HD, até 1920x1080, qualidade 82 (sem perda visível; ~250-500 KB)
  <id>-cel.webp  celular de quem joga longe: até 480 px, qualidade 68
O crédito (autor, licença, página) continua no JSON e na tela. Retoma: só baixa o que falta.
A Wikimedia limita a taxa: uma foto a cada 2 s e espera o "Retry-After" quando pede.

Uso (na raiz do projeto):  python -I ferramentas/baixar-fotos.py
"""
import io
import json
import sys
import time
import urllib.error
import urllib.request
from pathlib import Path

from PIL import Image, ImageOps

RAIZ = Path(__file__).resolve().parent.parent
PERGUNTAS = RAIZ / 'site' / 'dados' / 'perguntas'
DESTINO = RAIZ / 'site' / 'img' / 'fotos'
UA = 'QuemSabeSabe/1.0 (jogo de quiz; github.com/xRafaelCosta/quem-sabe-sabe)'
TV = (1920, 1080)
CEL = 480


def baixar(url):
    for tentativa in range(6):
        req = urllib.request.Request(url, headers={'User-Agent': UA})
        try:
            with urllib.request.urlopen(req, timeout=60) as r:
                return r.read()
        except urllib.error.HTTPError as e:
            if e.code in (429, 503):
                espera = int(e.headers.get('Retry-After') or 10) + 5
                print(f'  {e.code}: esperando {espera} s', flush=True)
                time.sleep(espera * (tentativa + 1))
                continue
            raise
        except (urllib.error.URLError, TimeoutError):
            time.sleep(10)
    raise RuntimeError(f'não baixou: {url}')


def gravar(dados, id_):
    im = Image.open(io.BytesIO(dados))
    im = ImageOps.exif_transpose(im).convert('RGB')
    tv = im.copy()
    tv.thumbnail(TV, Image.LANCZOS)
    tv.save(DESTINO / f'{id_}.webp', 'WEBP', quality=82, method=6)
    cel = im.copy()
    cel.thumbnail((CEL, CEL), Image.LANCZOS)
    cel.save(DESTINO / f'{id_}-cel.webp', 'WEBP', quality=68, method=6)
    return tv.size


def principal():
    DESTINO.mkdir(parents=True, exist_ok=True)
    fotos = []
    for arq in sorted(PERGUNTAS.glob('foto-*.json')):
        fotos += json.loads(arq.read_text(encoding='utf-8'))
    faltam = [q for q in fotos if not (DESTINO / f"{q['id']}.webp").exists() or not (DESTINO / f"{q['id']}-cel.webp").exists()]
    print(f'{len(fotos)} fotos, {len(faltam)} para baixar', flush=True)
    falhas = []
    for i, q in enumerate(faltam, 1):
        try:
            tam = gravar(baixar(q['imagem']['origem']), q['id'])
            print(f"{i}/{len(faltam)} {q['id']} {tam[0]}x{tam[1]}", flush=True)
        except Exception as e:  # segue com as outras; o validador acusa a que faltar
            falhas.append(q['id'])
            print(f"{i}/{len(faltam)} {q['id']} FALHOU: {e}", flush=True)
        time.sleep(2)
    total = sum(p.stat().st_size for p in DESTINO.glob('*.webp'))
    print(f'Pronto. Falharam: {len(falhas)} {falhas}. Pasta: {total / 1e6:.1f} MB', flush=True)
    return 1 if falhas else 0


if __name__ == '__main__':
    sys.exit(principal())
