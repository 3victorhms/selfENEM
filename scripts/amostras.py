"""TEMPORÁRIO: baixa páginas e alguns PDFs de exemplo da FUVEST para desenvolver o importador."""
import os, re, sys
from pathlib import Path
sys.path.insert(0, str(Path(__file__).parent))
from rede import texto, baixar

OUT = Path('amostras'); OUT.mkdir(exist_ok=True)
for a in range(1977, 2027):
    try:
        (OUT / f'fuvest_{a}.html').write_text(texto(f'https://www.fuvest.br/acervo-vestibular-{a}/'), encoding='utf-8')
    except Exception as e: print('fuvest', a, e)

for a in [2026, 2025, 2022, 2019, 2015, 2012, 2008, 2003, 1998, 1990, 1982]:
    p = OUT / f'fuvest_{a}.html'
    if not p.exists(): continue
    links = re.findall(r'href="([^"]+\.pdf)"', p.read_text('utf-8'))
    pegos = [l for l in links if re.search(r'1.?fase|primeira|_v\d?\.pdf|gab', l, re.I)][:4]
    for l in pegos:
        try: baixar(l, OUT / (f'fuvest{a}_' + l.rsplit('/', 1)[-1]))
        except Exception as e: print(l, e)
for u in os.environ.get('URLS', '').split():
    try: baixar(u, OUT / ('inep_' + u.rsplit('/', 1)[-1]))
    except Exception as e: print(u, e)
print(sum(1 for _ in OUT.iterdir()), 'arquivos')
