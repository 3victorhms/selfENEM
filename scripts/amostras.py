"""TEMPORÁRIO: baixa páginas e alguns PDFs de exemplo do INEP e da FUVEST para desenvolver os importadores."""
import os, re, sys, urllib.request
from pathlib import Path
sys.path.insert(0, str(Path(__file__).parent))
from importar_inep import contexto_tls, UA

OUT = Path('amostras'); OUT.mkdir(exist_ok=True)

def get(url, ctx=None):
    return urllib.request.urlopen(urllib.request.Request(url, headers=UA), timeout=120, context=ctx).read()

for a in range(2009, 2027):
    try:
        (OUT / f'inep_{a}.html').write_bytes(get(f'https://www.gov.br/inep/pt-br/areas-de-atuacao/avaliacao-e-exames-educacionais/enem/provas-e-gabaritos/{a}'))
    except Exception as e: print('inep', a, e)
for a in range(1977, 2027):
    try:
        (OUT / f'fuvest_{a}.html').write_bytes(get(f'https://www.fuvest.br/acervo-vestibular-{a}/'))
    except Exception as e: print('fuvest', a, e)

for a in [2026, 2025, 2022, 2019, 2015, 2012, 2008, 2003, 1998, 1990, 1982]:
    p = OUT / f'fuvest_{a}.html'
    if not p.exists(): continue
    html = p.read_text('utf-8', 'ignore')
    links = re.findall(r'href="([^"]+\.pdf)"', html)
    pegos = [l for l in links if re.search(r'1.?fase|primeira', l, re.I) and re.search(r'prova|gab', l, re.I)][:3]
    for l in pegos:
        try: (OUT / f'fuvest{a}_' + l.rsplit('/', 1)[-1]).write_bytes(get(l))
        except Exception as e: print(l, e)

for u in os.environ.get('URLS', '').split():
    try: (OUT / ('inep_' + u.rsplit('/', 1)[-1])).write_bytes(get(u, contexto_tls()))
    except Exception as e: print(u, e)
print(sum(1 for _ in OUT.iterdir()), 'arquivos')
