# Jogo da Memória com fotos reais: recorta as fotos do Onde Fica Isso? em 16:9 e gera as perguntas.
# As fotos escolhidas, o recorte e as perguntas (escritas e conferidas olhando a foto) ficam em
# ferramentas/cenas/fotos.json. Cada pergunta: [dificuldade, pergunta, certa, [3 erradas], marcas].
# Gera site/img/memoria/<nome>-1.webp e -cel.webp, cena-brasil.json, cena-mundo.json e a lista de
# créditos em docs/CREDITOS-IMAGENS.md.
#
#   python ferramentas/gerar-fotos-memoria.py [--conferir pasta]
#
# --conferir grava também uma cópia de cada foto com as respostas marcadas, para conferir a olho.
import json
import random
import sys
from pathlib import Path

from PIL import Image, ImageDraw, ImageFont

RAIZ = Path(__file__).resolve().parent.parent
SITE = RAIZ / 'site'
BANCO = SITE / 'dados' / 'perguntas'
NUMEROS = ['nenhum', 'um', 'dois', 'três', 'quatro', 'cinco', 'seis', 'sete', 'oito', 'nove', 'dez']
FEMININO = {'nenhuma': 'nenhum', 'uma': 'um', 'duas': 'dois'}
INICIO, FIM = '<!-- fotos: início (gerado) -->', '<!-- fotos: fim -->'


def valor(alternativa):
    """'Duas' → 2, '2663' → 2663; None se não for número."""
    a = alternativa.lower()
    a = FEMININO.get(a, a)
    return int(a) if a.isdigit() else NUMEROS.index(a) if a in NUMEROS else None


def fechar(certa, erradas, uso, rng):
    """As 4 alternativas: números em ordem; o resto com a certa na letra menos usada até agora."""
    todas = [certa, *erradas]
    if all(valor(a) is not None for a in todas):
        alternativas = sorted(todas, key=valor)
    else:
        letra = rng.choice([i for i in range(4) if uso[i] == min(uso)])
        alternativas = rng.sample(erradas, 3)
        alternativas.insert(letra, certa)
    correta = alternativas.index(certa)
    uso[correta] += 1
    return alternativas, correta


def recortar(im, corte):
    """Corta em 16:9 sem distorcer; `corte` (0 a 1) diz de que altura (ou lado) tirar."""
    w, h = im.size
    if w * 9 > h * 16:
        nw = round(h * 16 / 9)
        x = round((w - nw) * corte)
        return im.crop((x, 0, x + nw, h))
    nh = round(w * 9 / 16)
    y = round((h - nh) * corte)
    return im.crop((0, y, w, y + nh))


def folha(im, perguntas, destino):
    """A foto com cada resposta marcada e numerada, e as perguntas embaixo."""
    try:
        fonte = ImageFont.truetype('DejaVuSans.ttf', 18)
    except OSError:
        fonte = ImageFont.load_default(size=19)  # sem alguns acentos
    tela = Image.new('RGB', (1280, 720 + 26 * len(perguntas) + 10), 'white')
    tela.paste(im.resize((1280, 720)), (0, 0))
    d = ImageDraw.Draw(tela)
    cores = ['red', 'blue', 'magenta', 'orange', 'cyan', 'yellow', 'lime', 'white', 'black']
    for i, q in enumerate(perguntas):
        for x, y, w, h in q['marcas']:
            d.rectangle((x * 12.8, y * 7.2, (x + w) * 12.8, (y + h) * 7.2), outline=cores[i], width=3)
            d.text((x * 12.8 + 5, y * 7.2 + 2 + 18 * (i % 3)), str(i + 1), font=fonte, fill=cores[i], stroke_width=2, stroke_fill='gray')
        d.text((8, 726 + 26 * i), f"{i + 1}. {q['pergunta']}  →  {q['alternativas'][q['correta']]}   ({', '.join(a for k, a in enumerate(q['alternativas']) if k != q['correta'])})", font=fonte, fill='black')
    tela.save(destino, quality=85)


def main():
    conferir = Path(sys.argv[sys.argv.index('--conferir') + 1]) if '--conferir' in sys.argv else None
    if conferir:
        conferir.mkdir(parents=True, exist_ok=True)
    fotos = {q['id']: q for c in ('brasil', 'mundo') for q in json.loads((BANCO / f'foto-{c}.json').read_text('utf-8'))}
    bancos = {'brasil': [], 'mundo': []}
    uso = [0, 0, 0, 0]
    creditos = []
    for f in json.loads((RAIZ / 'ferramentas' / 'cenas' / 'fotos.json').read_text('utf-8')):
        foto = fotos[f"fo-{f['foto']}"]
        info = foto['imagem']
        categoria = f['foto'].split('-')[0]
        cena = f"{f['nome']}-1"
        im = recortar(Image.open(SITE / info['tv']).convert('RGB'), f['corte'])
        for sufixo, tamanho in (('', (1600, 900)), ('-cel', (960, 540))):
            im.resize(tamanho, Image.LANCZOS).save(SITE / 'img' / 'memoria' / f'{cena}{sufixo}.webp', quality=80, method=6)
        rng = random.Random(cena)
        feitas = []
        for dificuldade, pergunta, certa, erradas, marcas in f['perguntas']:
            alternativas, correta = fechar(certa, erradas, uso, rng)
            feitas.append({
                'id': f'me-{categoria}-{len(bancos[categoria]) + len(feitas) + 1:03d}', 'tipo': 'cena', 'categoria': categoria,
                'dificuldade': dificuldade, 'cena': cena, 'pergunta': pergunta, 'alternativas': alternativas, 'correta': correta,
                'marcas': marcas, 'foto': {'autor': info['autor'], 'licenca': info['licenca']},
            })
        bancos[categoria] += feitas
        licenca = f"[{info['licenca']}]({info['licencaUrl']})" if info.get('licencaUrl') else info['licenca']
        creditos.append(f"| {cena} | {foto['lugar']} | {info['autor'].replace('|', '/')} | {licenca} | [original]({info['pagina']}) |")
        if conferir:
            folha(im, feitas, conferir / f'{cena}.jpg')
    for categoria, perguntas in bancos.items():
        linhas = ',\n'.join(json.dumps(q, ensure_ascii=False, separators=(',', ':')) for q in perguntas)
        (BANCO / f'cena-{categoria}.json').write_text(f'[\n{linhas}\n]\n', 'utf-8')
    doc = RAIZ / 'docs' / 'CREDITOS-IMAGENS.md'
    antes, resto = doc.read_text('utf-8').split(INICIO)
    tabela = '\n'.join(['| Imagem | Lugar | Autor | Licença | Foto |', '|---|---|---|---|---|', *creditos])
    doc.write_text(f'{antes}{INICIO}\n{tabela}\n{FIM}{resto.split(FIM)[1]}', 'utf-8')
    print({c: len(q) for c, q in bancos.items()}, 'letra certa', dict(zip('ABCD', uso)))


main()
