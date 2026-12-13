"""Recorta as folhas geradas no Nano Banana (arte/original) em imagens do jogo (site/img).

Cada folha é uma grade 4x2 sobre fundo branco. O fundo ligado às bordas vira transparente,
as divisões da grade são achadas pelas faixas vazias entre as figuras, e cada figura sai
recortada e centralizada.

    python ferramentas/recortar-arte.py
"""
from pathlib import Path

import numpy as np
from PIL import Image, ImageDraw, ImageFilter

RAIZ = Path(__file__).resolve().parent.parent
ORIGEM = RAIZ / 'arte' / 'original'
DESTINO = RAIZ / 'site' / 'img'

FOLHAS = {
    'qss-folha-p1.png': ['vovo-roqueira', 'capivara', 'pao-de-queijo', 'nerdao',
                         'marombeiro', 'diva-karaoke', 'gato-preguica', 'papagaio'],
    'qss-folha-p2.png': ['controle-remoto', 'coxinha', 'tia-do-zap', 'tiozao-churrasco',
                         'astronauta', 'caramelo', 'robozinho', 'bruxinha'],
    'qss-folha-p3.png': ['pirata', 'abacaxi-surfista', 'galinha-caipira', 'peao-rodeio',
                         'vovo-domino', 'bola-futebol', 'acai', 'coruja-dj'],
}
# Reações: mesmas 4 figuras por folha; em cima comemorando, embaixo lamentando.
REACOES = {
    'qss-reacao-1.png': ['vovo-roqueira', 'capivara', 'pao-de-queijo', 'nerdao'],
    'qss-reacao-2.png': ['marombeiro', 'diva-karaoke', 'gato-preguica', 'papagaio'],
    'qss-reacao-3.png': ['controle-remoto', 'coxinha', 'tia-do-zap', 'tiozao-churrasco'],
    'qss-reacao-4.png': ['astronauta', 'caramelo', 'robozinho', 'bruxinha'],
    'qss-reacao-5.png': ['pirata', 'abacaxi-surfista', 'galinha-caipira', 'peao-rodeio'],
    'qss-reacao-6.png': ['vovo-domino', 'bola-futebol', 'acai', 'coruja-dj'],
}
# Cenário de cada quadro: arte própria (arte/original/qss-cenario-<quadro>.png) quando existir;
# senão, o palco geral com o matiz girado (graus) e o brilho ajustado.
CENARIOS = {
    'lobby': (0, 1.0), 'multipla': (-55, 1.0), 'pistas': (-100, 0.95), 'raciocinio': (-150, 0.95),
    'vf': (130, 1.0), 'desempate': (85, 0.7), 'podio': (140, 1.05),
}
ZE = ('qss-folha-ze.png', ['feliz', 'falando', 'suspense', 'surpresa',
                           'zoando', 'decepcionado', 'comemorando', 'piscando'])

MAGENTA = (255, 0, 255)

# Fundo branco preso dentro da figura (entre braço e cabeça, dentro do arco do fone...): não
# encosta na borda, então o preenchimento pelas bordas não chega lá. Um ponto em cada buraco,
# conferido à mão (olho, dente, bola e robô são brancos de verdade e ficam).
FUROS = {
    'qss-folha-p1.png': [(438, 644)],
    'qss-folha-p2.png': [(890, 232), (782, 245)],
    'qss-folha-p3.png': [(1104, 144), (246, 169), (1251, 293), (1179, 458)],
    'qss-reacao-1.png': [(396, 193), (402, 206), (238, 587), (1116, 591)],
    'qss-reacao-2.png': [(938, 225), (441, 276), (229, 549)],
    'qss-reacao-3.png': [(890, 232), (891, 610)],
    'qss-reacao-4.png': [(736, 226), (946, 228), (734, 249), (246, 567)],
    'qss-reacao-5.png': [(1103, 145), (1251, 294), (242, 571), (1115, 592)],
    'qss-reacao-6.png': [(1169, 102), (1182, 459), (231, 557)],
}

# Retoques na folha antes do recorte: (caixa x0, y0, x1, y1), cor, claridade mínima.
# Pixels mais claros que o limite, dentro da caixa, viram a cor dada.
RETOQUES = {
    # a camiseta da vovó roqueira veio com a logo de uma banda real
    'qss-folha-p1.png': [((145, 316, 212, 347), (70, 67, 63), 90)],
}


def abrir(arquivo):
    img = Image.open(ORIGEM / arquivo).convert('RGB')
    for (x0, y0, x1, y1), cor, limite in RETOQUES.get(arquivo, []):
        a = np.array(img)
        trecho = a[y0:y1, x0:x1]
        claro = trecho.mean(axis=2) > limite
        trecho[claro] = cor
        img = Image.fromarray(a)
    return img


def tirar_fundo(img, furos=()):
    """RGBA com o branco ligado às bordas (e o dos furos) transparente, borda suavizada em 1 px."""
    rgb = img.convert('RGB')
    marcado = rgb.copy()
    w, h = rgb.size
    passo = 8
    sementes = [(x, 0) for x in range(0, w, passo)] + [(x, h - 1) for x in range(0, w, passo)]
    sementes += [(0, y) for y in range(0, h, passo)] + [(w - 1, y) for y in range(0, h, passo)]
    for s in sementes:
        if marcado.getpixel(s) != MAGENTA and min(rgb.getpixel(s)) > 225:
            ImageDraw.floodfill(marcado, s, MAGENTA, thresh=40)
    a = np.array(marcado)
    fundo = (a[:, :, 0] == 255) & (a[:, :, 1] == 0) & (a[:, :, 2] == 255)
    for s in furos:
        fundo |= furo(np.array(rgb), s)
    alfa = Image.fromarray(np.where(fundo, 0, 255).astype(np.uint8))
    alfa = alfa.filter(ImageFilter.MinFilter(3)).filter(ImageFilter.GaussianBlur(0.8))
    saida = rgb.convert('RGBA')
    saida.putalpha(alfa)
    return saida, ~fundo


def furo(a, semente, raio=160, claro=215):
    """Branco ligado à semente (numa janela em volta dela): o fundo preso dentro da figura."""
    x, y = semente
    h, w = a.shape[:2]
    x0, y0, x1, y1 = max(0, x - raio), max(0, y - raio), min(w, x + raio), min(h, y + raio)
    branco = a[y0:y1, x0:x1].min(axis=2) > claro
    if not branco[y - y0, x - x0]:
        raise ValueError(f'furo {semente} não está no branco')
    atual = np.zeros_like(branco)
    atual[y - y0, x - x0] = True
    while True:
        cresce = atual.copy()
        cresce[1:] |= atual[:-1]
        cresce[:-1] |= atual[1:]
        cresce[:, 1:] |= atual[:, :-1]
        cresce[:, :-1] |= atual[:, 1:]
        cresce &= branco
        if (cresce == atual).all():
            break
        atual = cresce
    saida = np.zeros((h, w), bool)
    saida[y0:y1, x0:x1] = atual
    return saida


def corte(perfil, alvo, janela):
    """Posição com menos figura perto de `alvo` (faixa vazia entre duas células)."""
    ini, fim = max(0, alvo - janela), min(len(perfil), alvo + janela)
    trecho = perfil[ini:fim]
    minimo = trecho.min()
    zeros = np.flatnonzero(trecho == minimo)
    return ini + int(zeros[len(zeros) // 2])


def celulas(figura):
    h, w = figura.shape
    meio = corte(figura.sum(axis=1), h // 2, h // 6)
    saida = []
    for y0, y1 in ((0, meio), (meio, h)):
        faixa = figura[y0:y1]
        perfil = faixa.sum(axis=0)
        xs = [0] + [corte(perfil, w * k // 4, w // 12) for k in (1, 2, 3)] + [w]
        for x0, x1 in zip(xs, xs[1:]):
            saida.append((x0, y0, x1, y1))
    return saida


def recortar(rgba, figura, caixa, margem=6):
    x0, y0, x1, y1 = caixa
    sub = figura[y0:y1, x0:x1]
    ys, xs = np.nonzero(sub)
    if not len(xs):
        raise ValueError(f'célula vazia {caixa}')
    bx0, bx1 = max(0, xs.min() - margem), min(x1 - x0, xs.max() + margem + 1)
    by0, by1 = max(0, ys.min() - margem), min(y1 - y0, ys.max() + margem + 1)
    return rgba.crop((x0 + bx0, y0 + by0, x0 + bx1, y0 + by1))


def quadrado(rgba, figura, caixa, lado, margem=6):
    """Figura num quadrado com escala fixa pela altura da célula: retrato e reações da
    mesma personagem saem do mesmo tamanho e no mesmo lugar. A base encosta embaixo."""
    x0, y0, x1, y1 = caixa
    img = recortar(rgba, figura, caixa, margem)
    sub = figura[y0:y1, x0:x1]
    ys, xs = np.nonzero(sub)
    escala = lado / (y1 - y0)
    nova = img.resize((max(1, round(img.width * escala)), max(1, round(img.height * escala))),
                      Image.LANCZOS)
    # centro horizontal da célula vai para o centro do quadro
    esquerda = max(0, xs.min() - margem)
    deslocamento = (esquerda - (x1 - x0) / 2) * escala
    tela = Image.new('RGBA', (lado, lado), (0, 0, 0, 0))
    tela.paste(nova, (round(lado / 2 + deslocamento), lado - nova.height), nova)
    return tela


def girar_matiz(img, graus, brilho):
    hsv = np.array(img.convert('HSV')).astype(np.int16)
    hsv[:, :, 0] = (hsv[:, :, 0] + round(graus / 360 * 255)) % 256
    if brilho != 1.0:
        hsv[:, :, 2] = np.clip(hsv[:, :, 2] * brilho, 0, 255)
    return Image.fromarray(hsv.astype(np.uint8), 'HSV').convert('RGB')


def main():
    (DESTINO / 'personagens').mkdir(parents=True, exist_ok=True)
    (DESTINO / 'ze').mkdir(parents=True, exist_ok=True)
    feitos = []
    def salvar(img, caminho, qualidade=88):
        img.save(caminho, 'WEBP', quality=qualidade, method=6)
        feitos.append(caminho)

    for arquivo, ids in FOLHAS.items():
        rgba, figura = tirar_fundo(abrir(arquivo), FUROS.get(arquivo, ()))
        for caixa, pid in zip(celulas(figura), ids):
            salvar(quadrado(rgba, figura, caixa, 320), DESTINO / 'personagens' / f'{pid}.webp')
    for arquivo, ids in REACOES.items():
        if not (ORIGEM / arquivo).exists():
            continue
        rgba, figura = tirar_fundo(abrir(arquivo), FUROS.get(arquivo, ()))
        caixas = celulas(figura)
        for k, pid in enumerate(ids):
            salvar(quadrado(rgba, figura, caixas[k], 320), DESTINO / 'personagens' / f'{pid}-acertou.webp')
            salvar(quadrado(rgba, figura, caixas[k + 4], 320), DESTINO / 'personagens' / f'{pid}-errou.webp')
    # Zé: todas as poses no mesmo quadro, com o corpo no centro da célula, para a troca
    # de expressão não deslocar o personagem.
    arquivo, nomes = ZE
    rgba, figura = tirar_fundo(abrir(arquivo))
    caixas = celulas(figura)
    largura = min(x1 - x0 for x0, _, x1, _ in caixas)

    def limites(c):
        x0, y0, x1, y1 = c
        linhas = np.nonzero(figura[y0:y1, x0:x1].any(axis=1))[0]
        return y0 + int(linhas.min()), y0 + int(linhas.max()) + 1

    # topo e base comuns a cada linha da grade: mesma altura para as quatro poses dela
    faixas = {}
    for c in caixas:
        cima, baixo = limites(c)
        a, b = faixas.get(c[1], (cima, baixo))
        faixas[c[1]] = (min(a, cima), max(b, baixo))
    alt_ze = 520
    recortes = []
    for c, nome in zip(caixas, nomes):
        cima, baixo = faixas[c[1]]
        cx = (c[0] + c[2]) // 2
        img = rgba.crop((cx - largura // 2, cima - 4, cx + largura // 2, baixo))
        img = img.resize((round(img.width * alt_ze / img.height), alt_ze), Image.LANCZOS)
        recortes.append((nome, img))
    larg_ze = max(img.width for _, img in recortes)
    for nome, img in recortes:
        tela = Image.new('RGBA', (larg_ze, alt_ze), (0, 0, 0, 0))
        tela.paste(img, ((larg_ze - img.width) // 2, 0), img)
        salvar(tela, DESTINO / 'ze' / f'{nome}.webp')
    (DESTINO / 'cenarios').mkdir(parents=True, exist_ok=True)
    palco = Image.open(ORIGEM / 'qss-palco.png').convert('RGB').resize((1920, 1080), Image.LANCZOS)
    for quadro, (graus, brilho) in CENARIOS.items():
        proprio = ORIGEM / f'qss-cenario-{quadro}.png'
        if proprio.exists():
            img = Image.open(proprio).convert('RGB').resize((1920, 1080), Image.LANCZOS)
        else:
            img = girar_matiz(palco, graus, brilho) if graus or brilho != 1.0 else palco
        salvar(img, DESTINO / 'cenarios' / f'{quadro}.webp', 80)
    total = sum(p.stat().st_size for p in feitos)
    print(f'{len(feitos)} imagens, {total / 1024:.0f} KB')


if __name__ == '__main__':
    main()
