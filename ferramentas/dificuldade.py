"""Reclassificação de dificuldade do banco.

  python ferramentas/dificuldade.py listar ARQUIVO.json     -> id | dif atual | pergunta => resposta
  python ferramentas/dificuldade.py aplicar MAPA.json       -> MAPA = {"id": "facil|media|dificil"}
  python ferramentas/dificuldade.py resumo                  -> proporção por tema (tipos com pergunta)
"""
import json, sys, glob, os, re

DIR = os.path.join(os.path.dirname(__file__), '..', 'site', 'dados', 'perguntas')
TIPOS = ('multipla', 'vf', 'pistas', 'ordenar', 'estimativa')
DIFS = ('facil', 'media', 'dificil')


def texto(q):
    t = q['tipo']
    if t == 'multipla':
        return f"{q['pergunta']} => {q['alternativas'][q['correta']]} (outras: {', '.join(a for i, a in enumerate(q['alternativas']) if i != q['correta'])})"
    if t == 'vf':
        return f"{q['afirmacao']} => {'V' if q['verdadeiro'] else 'F'}"
    if t == 'pistas':
        return f"[{q.get('tema')}] {' / '.join(q['pistas'])} => {q['resposta']}"
    if t == 'ordenar':
        return f"{q.get('enunciado', '')} => {' > '.join(map(str, q.get('itens', [])))}"
    if t == 'estimativa':
        return f"{q.get('enunciado', '')} => {q.get('resposta')} {q.get('unidade', '')}"
    return json.dumps(q, ensure_ascii=False)[:200]


def temas():
    src = open(os.path.join(os.path.dirname(__file__), '..', 'site', 'js', 'core', 'conteudo.js'), encoding='utf-8').read()
    bloco = src[src.index('export const TEMA_DA_CATEGORIA'):]
    bloco = bloco[:bloco.index('};')]
    return dict(re.findall(r"'([\w-]+)':\s*'([\w-]+)'", bloco))


def main():
    sys.stdout.reconfigure(encoding='utf-8')
    cmd = sys.argv[1]
    if cmd == 'listar':
        for q in json.load(open(os.path.join(DIR, os.path.basename(sys.argv[2])), encoding='utf-8')):
            print(f"{q['id']} | {q['dificuldade']} | {texto(q)}")
    elif cmd == 'aplicar':
        mapa = json.load(open(sys.argv[2], encoding='utf-8'))
        assert all(v in DIFS for v in mapa.values()), 'dificuldade inválida'
        mudou, achou = 0, set()
        for f in glob.glob(os.path.join(DIR, '*.json')):
            bruto = open(f, encoding='utf-8', newline='').read()
            novo = bruto
            for q in json.loads(bruto):
                alvo = mapa.get(q.get('id'))
                if alvo is None:
                    continue
                achou.add(q['id'])
                if q['dificuldade'] == alvo:
                    continue
                # troca só o valor, sem reformatar o arquivo
                padrao = re.compile(r'("id":\s*"' + re.escape(q['id']) + r'"[^{}]*?"dificuldade":\s*")(facil|media|dificil)(")')
                novo, n = padrao.subn(lambda m: m.group(1) + alvo + m.group(3), novo, count=1)
                if n != 1:
                    raise SystemExit(f'não achei a dificuldade de {q["id"]} em {f}')
                mudou += 1
            if novo != bruto:
                open(f, 'w', encoding='utf-8', newline='').write(novo)
                json.loads(novo)
        faltou = set(mapa) - achou
        print(f'{mudou} mudaram; {len(achou)} encontrados; {len(faltou)} ids não existem {sorted(faltou)[:5]}')
    elif cmd == 'resumo':
        tm = temas(); cont = {}
        for f in glob.glob(os.path.join(DIR, '*.json')):
            for q in json.load(open(f, encoding='utf-8')):
                if q.get('tipo') in TIPOS:
                    t = tm.get(q['categoria'], q['categoria'])
                    cont.setdefault(t, {d: 0 for d in DIFS})[q['dificuldade']] += 1
        for t, c in sorted(cont.items()):
            n = sum(c.values())
            print(f"{t:10} {n:5}  " + '  '.join(f"{d} {round(100 * c[d] / n):3}% ({c[d]})" for d in DIFS))


main()
