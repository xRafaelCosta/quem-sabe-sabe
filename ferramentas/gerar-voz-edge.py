# Grava a voz do Zé Holofote com a voz neural da Microsoft (a do "ler em voz alta" do Edge),
# sem custo e sem chave: um mp3 por trecho em site/audio, e o manifesto que a TV lê.
#
# É o que faz o jogo narrar no Fire TV, cujo navegador não tem voz do sistema. Onde existe
# mp3, a TV toca o mp3 em qualquer aparelho; o resto (perguntas geradas na hora, temas,
# nomes do Pensou Igual) continua na voz do sistema, quando o aparelho tem uma.
#
# Retoma de onde parou: pula o que já existe. Rodar de novo depois de mudar falas ou o banco
# grava só o que é novo (para regravar um trecho, apague o mp3 dele).
#
# Uso (na raiz do projeto):
#   python ferramentas/gerar-voz-edge.py --contar        quanto falta, sem gravar
#   python ferramentas/gerar-voz-edge.py                 grava o que falta
# Opções: --voz pt-BR-AntonioNeural  --velocidade +6%  --juntos 6  --limite N
#         --so infantil   grava só os trechos cuja chave contém o texto (ex.: um tema novo)
#
# Precisa de: pip install edge-tts, e ffmpeg no PATH.
import argparse
import asyncio
import json
import os
import pathlib
import subprocess
import sys
import time

import edge_tts

RAIZ = pathlib.Path(__file__).resolve().parent.parent
SAIDA = RAIZ / 'site' / 'audio'


def listar():
    r = subprocess.run(['node', str(RAIZ / 'ferramentas' / 'listar-trechos.mjs')],
                       capture_output=True, text=True, encoding='utf-8', check=True)
    return json.loads(r.stdout)


def arquivo(chave):
    return SAIDA / f'{chave}.mp3'


def gravar_manifesto():
    """O manifesto é a lista das chaves com mp3; a TV só toca o que estiver nele."""
    chaves = sorted(p.relative_to(SAIDA).with_suffix('').as_posix()
                    for p in SAIDA.rglob('*.mp3') if not p.name.endswith('.tmp.mp3'))
    (SAIDA / 'manifesto.json').write_text(json.dumps(chaves, ensure_ascii=False, separators=(',', ':')) + '\n',
                                          encoding='utf-8', newline='\n')
    return len(chaves)


async def gravar(t, args, sem, placar):
    destino = arquivo(t['chave'])
    destino.parent.mkdir(parents=True, exist_ok=True)
    bruto = destino.with_name(destino.stem + '.tmp.mp3')
    async with sem:
        for tentativa in range(6):
            try:
                await edge_tts.Communicate(t['texto'], args.voz, rate=args.velocidade, proxy=os.environ.get('HTTPS_PROXY'), connect_timeout=10, receive_timeout=25).save(str(bruto))
                if bruto.stat().st_size < 800:
                    raise RuntimeError('áudio vazio')
                break
            except Exception as e:  # rede, limite do serviço: espera e tenta de novo
                ultimo = e
                await asyncio.sleep(2 * 2 ** tentativa)
        else:
            placar['falhou'].append(f"{t['chave']}: {ultimo}")
            bruto.unlink(missing_ok=True)
            return
        # mono 32 kb/s: voz clara e o site fica leve
        p = await asyncio.create_subprocess_exec(
            'ffmpeg', '-hide_banner', '-loglevel', 'error', '-y', '-i', str(bruto),
            '-ac', '1', '-ar', '24000', '-c:a', 'libmp3lame', '-b:a', '32k', str(destino))
        await p.wait()
        bruto.unlink(missing_ok=True)
        if p.returncode != 0:
            destino.unlink(missing_ok=True)
            placar['falhou'].append(f"{t['chave']}: ffmpeg {p.returncode}")
            return
    placar['feitos'] += 1
    if placar['feitos'] % 50 == 0:
        gravar_manifesto()
        passou = time.time() - placar['inicio']
        falta = (placar['total'] - placar['feitos']) * passou / placar['feitos']
        print(f"{placar['feitos']}/{placar['total']} gravados, faltam ~{falta / 60:.0f} min", flush=True)


async def principal():
    ap = argparse.ArgumentParser()
    ap.add_argument('--voz', default='pt-BR-AntonioNeural')
    ap.add_argument('--velocidade', default='+6%')
    ap.add_argument('--juntos', type=int, default=3)  # mais que isso o serviço começa a segurar
    ap.add_argument('--limite', type=int, default=0)
    ap.add_argument('--contar', action='store_true')
    ap.add_argument('--so', default='', help='só as chaves que contêm este texto')
    args = ap.parse_args()

    trechos = listar()
    vistos, unicos = set(), []
    for t in trechos:
        if t['chave'] not in vistos and t['texto'].strip():
            vistos.add(t['chave'])
            unicos.append(t)
    pendentes = [t for t in unicos if not arquivo(t['chave']).exists() and (not args.so or args.so in t['chave'])]
    if args.limite:
        pendentes = pendentes[:args.limite]
    letras = sum(len(t['texto']) for t in pendentes)
    print(f'Trechos: {len(unicos)} no total, {len(pendentes)} para gravar ({letras:,} letras).'.replace(',', '.'), flush=True)
    if args.contar or not pendentes:
        print(f'Manifesto: {gravar_manifesto()} áudios.')
        return

    placar = {'feitos': 0, 'total': len(pendentes), 'falhou': [], 'inicio': time.time()}
    sem = asyncio.Semaphore(args.juntos)
    await asyncio.gather(*(gravar(t, args, sem, placar) for t in pendentes))
    n = gravar_manifesto()
    print(f"Pronto: {placar['feitos']} gravados agora, {len(placar['falhou'])} falharam. Manifesto: {n} áudios.")
    for f in placar['falhou'][:20]:
        print('  falhou', f)
    if placar['falhou']:
        sys.exit(1)


if __name__ == '__main__':
    asyncio.run(principal())
