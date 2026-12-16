"""Importa provas do ENEM a partir dos PDFs oficiais do INEP: todas as aplicações listadas na página
de cada ano (reaplicação/PPL, segunda e terceira aplicação, ENEM digital, aplicações regionais) e as
provas regulares que a API enem.dev não tem (2024 em diante).

Lê a página do ano em gov.br/inep/.../provas-e-gabaritos/<ano>, junta cada caderno ao seu gabarito
(conferindo dia, número e cor do caderno, porque a página tem alguns links trocados) e usa o extrator
open source `enem` (github.com/diaslui/enem-extractor). Grava, no formato do app:
  public/inep/provas.json            lista das provas importadas
  public/inep/questoes/<id>.json     questões de cada prova
  public/inep/img/<id>/...           imagens das questões
Roda no GitHub Actions (workflow "Importar provas"). Uso local: python scripts/importar_inep.py 2015 2016
"""
import json, os, re, shutil, subprocess, sys, tempfile, unicodedata
from collections import OrderedDict
from html.parser import HTMLParser
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
from rede import baixar, texto as baixar_texto  # noqa: E402

RAIZ = Path(__file__).resolve().parent.parent
SAIDA = RAIZ / 'public' / 'inep'
SITE = os.environ.get('SITE_URL', 'https://3victorhms.github.io/selfENEM/')
PAGINA = 'https://www.gov.br/inep/pt-br/areas-de-atuacao/avaliacao-e-exames-educacionais/enem/provas-e-gabaritos/{a}'
ULTIMO_ANO_ENEM_DEV = 2023  # provas regulares até este ano já vêm completas da API enem.dev

TITULOS = {
    'regular': '',
    'reaplicacao': ' (reaplicação/PPL)',
    'segunda-aplicacao': ' (2ª aplicação)',
    'terceira-aplicacao': ' (3ª aplicação)',
    'digital': ' (digital)',
    'regional': ' (aplicação regional)',
}
# cadernos adaptados repetem as questões de outro caderno
PULAR = ('ledor', 'braile', 'braille', 'libras', 'ampliada', 'adaptada', 'video', 'nvda', 'surdo', 'tema da redacao')
CORES = ('azul', 'amarelo', 'branco', 'rosa', 'cinza', 'laranja', 'verde', 'roxo')


def norm(s):
    s = (s or '').replace('ª', 'a').replace('º', 'o')
    return unicodedata.normalize('NFD', s).encode('ascii', 'ignore').decode().lower()


def nome_arquivo(url):
    return url.rsplit('/', 1)[-1]


# ---------- leitura da página do ano ----------

class _Pagina(HTMLParser):
    """Coleta (seção, rótulo do caderno, texto do link, href) dos PDFs do corpo da página."""

    def __init__(self):
        super().__init__()
        self.dentro = False
        self.secao = self.rotulo = ''
        self.modo = self.href = None
        self.buf = self.texto_link = ''
        self.itens = []

    def handle_starttag(self, tag, attrs):
        a = dict(attrs)
        if a.get('id') == 'parent-fieldname-text':
            self.dentro = True
        if not self.dentro:
            return
        if tag in ('h2', 'h3', 'h4'):
            self.modo, self.buf = 'secao', ''
        elif tag == 'p' and 'callout' in (a.get('class') or ''):
            self.modo, self.buf = 'rotulo', ''
        elif tag == 'a' and (a.get('href') or '').lower().split('?')[0].endswith('.pdf'):
            self.href, self.texto_link = a['href'].strip(), ''

    def handle_endtag(self, tag):
        if not self.dentro:
            return
        if tag in ('h2', 'h3', 'h4') and self.modo == 'secao':
            self.secao, self.modo = ' '.join(self.buf.split()), None
        elif tag == 'p' and self.modo == 'rotulo':
            self.rotulo, self.modo = ' '.join(self.buf.split()), None
        elif tag == 'a' and self.href:
            self.itens.append((self.secao, self.rotulo, ' '.join(self.texto_link.split()), self.href))
            self.href = None

    def handle_data(self, d):
        if self.modo:
            self.buf += d
        if self.href is not None:
            self.texto_link += d


def classificar(secao, rotulo, href):
    """(tipo, dia, caderno, língua) de um caderno, ou None se for versão adaptada."""
    nome = norm(nome_arquivo(href))
    r, s = norm(rotulo), norm(secao)
    if any(p in r + ' ' + nome for p in PULAR):
        return None
    if 'digital' in r + nome or ('digital' in s and 'impresso' not in nome):
        tipo = 'digital'
    elif 'belem' in s or 'regional' in s:
        tipo = 'regional'
    elif 'terceira' in r + s:
        tipo = 'terceira-aplicacao'
    elif re.search(r'reaplica|ppl', r + ' ' + nome):
        tipo = 'reaplicacao'
    elif re.search(r'(2a|segunda) aplica', r + ' ' + s):
        tipo = 'segunda-aplicacao'
    elif re.search(r'reaplica|ppl', s):
        tipo = 'reaplicacao'
    else:
        tipo = 'regular'
    m = re.search(r'(\d)\s*o?\s*dia|dia\s*(\d)', r) or re.search(r'_d(\d)_|dia_?(\d)', nome)
    dia = int(next(g for g in m.groups() if g)) if m else None
    m = re.search(r'caderno\s*(\d+)', r) or re.search(r'cd(\d+)', nome)
    cad = int(m.group(1)) if m else None
    lingua = 'espanhol' if 'espanhol' in nome else 'ingles' if 'ingles' in nome else None
    return tipo, dia, cad, lingua


def confianca(rotulo, prova, gab, dia, cad):
    """2 = o nome do gabarito confirma o caderno, 1 = não dá para saber, 0 = é de outro caderno."""
    if not gab:
        return 0
    g, p = norm(nome_arquivo(gab)).replace('-', '_'), norm(nome_arquivo(prova))
    # dia: compara o código do arquivo (D1..D6) quando os dois têm; senão o dia do rótulo
    dp = re.search(r'_d(\d)_', p)
    dg = re.search(r'_d(\d)_', g)
    if dp and dg:
        if dp.group(1) != dg.group(1):
            return 0
    else:
        dias = {int(x) for x in re.findall(r'dia_?(\d)(?=[_.])', g)}
        dias |= {1} if 'sabado' in g else set()
        dias |= {2} if 'domingo' in g else set()
        if dias and dia and dia not in dias:
            return 0
    cor_r = next((c for c in CORES if c in norm(rotulo)), None)
    cor_g = next((c for c in CORES if c in g), None)
    if cor_r and cor_g and cor_r != cor_g:
        return 0
    cads = {int(x) for x in re.findall(r'(?:caderno_?|cad_?|cd)0?(\d{1,2})(?=[_.])', g)}
    cads |= {int(x) for x in re.findall(r'(?<!dia)_0?(\d{1,2})_(?:' + '|'.join(CORES) + ')', g)}
    cads |= {int(x) for x in re.findall(r'(?:' + '|'.join(CORES) + r')_0?(\d{1,2})(?=[_.])', g)}
    if cad and cads:
        return 2 if cad in cads else 0
    return 2 if cor_r and cor_g else 1


def catalogo(ano, html=None):
    """Cadernos importáveis do ano: lista de dicts com tipo, dia, caderno, língua, prova, gabarito, confiança."""
    if html is None:
        try:
            html = baixar_texto(PAGINA.format(a=ano))
        except Exception as e:
            print(f'{ano}: não consegui abrir a página do INEP ({e})')
            return []
    p = _Pagina()
    p.feed(html)
    blocos = OrderedDict()
    for secao, rotulo, txt, href in p.itens:
        blocos.setdefault((secao, rotulo), []).append((norm(txt), href))
    saida = []
    for (secao, rotulo), links in blocos.items():
        gab = next((h for t, h in links if t.startswith('gabarito')), None)
        for t, h in links:
            if not t.startswith('prova') or any(x in t for x in PULAR):
                continue
            c = classificar(secao, rotulo, h)
            if not c or not c[1] or c[1] > 2:
                continue
            tipo, dia, cad, lingua = c
            saida.append({'tipo': tipo, 'dia': dia, 'caderno': cad, 'lingua': lingua, 'prova': h, 'gabarito': gab,
                          'confianca': confianca(rotulo, h, gab, dia, cad), 'rotulo': rotulo})
    return saida


# ---------- extração ----------

def area(numero, ano):
    if ano <= 2016:  # até 2016: 1º dia Humanas + Natureza, 2º dia Linguagens + Matemática
        return ['ciencias-humanas', 'ciencias-natureza', 'linguagens', 'matematica'][min((numero - 1) // 45, 3)]
    return ['linguagens', 'ciencias-humanas', 'ciencias-natureza', 'matematica'][min((numero - 1) // 45, 3)]


def partes_texto(partes, pasta_img, id_prova):
    out = []
    for p in partes:
        if p.get('type') == 'image':
            out.append(('img', imagem(p['content'], pasta_img, id_prova)))
        else:
            out.append(('txt', p.get('content', '')))
    return out


def imagem(caminho, pasta_img, id_prova):
    origem = Path(caminho)
    if not origem.is_absolute():
        origem = pasta_img / origem.name
    if not origem.exists():
        origem = pasta_img / Path(caminho).name
    nome = origem.stem + '.webp'
    destino = SAIDA / 'img' / id_prova / nome
    destino.parent.mkdir(parents=True, exist_ok=True)
    if origem.exists():
        para_webp(origem, destino)
    return f'{SITE}inep/img/{id_prova}/{nome}'


def para_webp(origem, destino, largura_max=1100):
    """Grava a imagem em WebP com no máximo largura_max px: os PNGs do extrator chegam a 2 MB cada."""
    from PIL import Image
    with Image.open(origem) as im:
        im = im.convert('RGBA' if 'A' in im.getbands() else 'RGB')
        if im.width > largura_max:
            im = im.resize((largura_max, round(im.height * largura_max / im.width)), Image.LANCZOS)
        im.save(destino, 'WEBP', quality=72, method=6)


def juntar(trechos):
    s = ''.join(t for _, t in trechos)
    return re.sub(r'[ \t]+', ' ', s).strip()


def converter(dados, ano, id_prova, pasta_img, lingua_fixa=None):
    questoes, vistos = [], set()
    primeira_lingua = 1 if ano >= 2017 else 91
    for q in dados:
        n = int(q['number'])
        lingua = None
        if primeira_lingua <= n < primeira_lingua + 5 and ano >= 2010:
            lingua = lingua_fixa or ('espanhol' if n in vistos else 'ingles')
        vistos.add(n)
        partes = partes_texto(q.get('content', []), pasta_img, id_prova)
        imgs = [v for k, v in partes if k == 'img']
        corpo = juntar([(k, v) for k, v in partes if k == 'txt'])
        # o comando costuma ser a última frase do enunciado
        m = re.search(r'([^.?!:]*[?:]|[^.?!]*\.)\s*$', corpo)
        comando = m.group(1).strip() if m and len(m.group(1).strip()) > 15 else None
        contexto = corpo[: len(corpo) - len(m.group(1))].strip() if comando else corpo
        contexto = '\n\n'.join([f'![]({u})' for u in imgs] + ([contexto] if contexto else []))
        alts, correta = [], None
        for a in sorted(q.get('alternatives', {}).values(), key=lambda a: a.get('alternative_value', 0)):
            ps = partes_texto(a.get('content', []), pasta_img, id_prova)
            t = juntar([(k, v) for k, v in ps if k == 'txt']) or None
            f = next((v for k, v in ps if k == 'img'), None)
            alts.append({'letter': a['alternative'], 'text': t, 'file': f, 'isCorrect': bool(a.get('correct'))})
            if a.get('correct'):
                correta = a['alternative']
        if len(alts) != 5 or not correta:
            continue
        questoes.append({
            'title': f'Questão {n}', 'index': n, 'discipline': area(n, ano), 'language': lingua, 'year': ano,
            'prova': id_prova, 'context': contexto or None, 'files': [], 'correctAlternative': correta,
            'alternativesIntroduction': comando, 'alternatives': alts,
        })
    return questoes


def extrair(cad, ano, id_prova, lingua_fixa=None):
    with tempfile.TemporaryDirectory() as tmp:
        tmp = Path(tmp)
        pv, gb = tmp / 'prova.pdf', tmp / 'gabarito.pdf'
        try:
            baixar(cad['prova'], pv)
            baixar(cad['gabarito'], gb)
        except Exception as e:
            print(f'  falha ao baixar {nome_arquivo(cad["prova"])} ({e})')
            return []
        r = subprocess.run([sys.executable, '-m', 'enem', '-f', str(pv), '-g', str(gb), '-o', str(tmp / 'out')],
                           capture_output=True, text=True)
        saidas = list((tmp / 'out').rglob('output.json'))
        if not saidas:
            print(f'  extração falhou em {nome_arquivo(cad["prova"])}\n{r.stdout[-500:]}\n{r.stderr[-500:]}')
            return []
        dados = json.loads(saidas[0].read_text(encoding='utf-8'))['data']
        return converter(dados, ano, id_prova, saidas[0].parent / 'img', lingua_fixa)


def valido(qs):
    letras = [q['correctAlternative'] for q in qs]
    return len(qs) >= 40 and len(set(letras)) >= 4 and max(letras.count(x) for x in set(letras)) < 0.45 * len(letras)


def importar_dia(cadernos, ano, id_prova, dia):
    candidatos = [c for c in cadernos if c['dia'] == dia and c['confianca'] > 0 and c['lingua'] != 'espanhol']
    candidatos.sort(key=lambda c: (-c['confianca'], c['caderno'] or 99))
    for cad in candidatos[:4]:
        qs = extrair(cad, ano, id_prova, 'ingles' if cad['lingua'] else None)
        if not valido(qs):
            print(f'  {id_prova} dia {dia}: {nome_arquivo(cad["prova"])} deu {len(qs)} questões válidas, tentando outro caderno')
            continue
        if cad['lingua']:  # ENEM digital: inglês e espanhol vêm em PDFs separados
            esp = next((c for c in cadernos if c['dia'] == dia and c['caderno'] == cad['caderno'] and c['lingua'] == 'espanhol' and c['confianca'] > 0), None)
            if esp:
                qs += [q for q in extrair(esp, ano, id_prova, 'espanhol') if q['language']]
        print(f'  {id_prova} dia {dia}: caderno {cad["caderno"]} ({nome_arquivo(cad["prova"])}), {len(qs)} questões')
        return qs
    print(f'  {id_prova} dia {dia}: nenhum caderno com gabarito confiável deu certo')
    return []


def importar(ano, tipo, cadernos):
    id_prova = str(ano) if tipo == 'regular' else f'{ano}-{tipo}'
    todas, faltou = [], []
    for dia in (1, 2):
        qs = importar_dia(cadernos, ano, id_prova, dia)
        todas += qs
        if not qs:
            faltou.append(dia)
    if len(todas) < 60:
        print(f'{id_prova}: só {len(todas)} questões, não entra')
        return None
    (SAIDA / 'questoes').mkdir(parents=True, exist_ok=True)
    (SAIDA / 'questoes' / f'{id_prova}.json').write_text(json.dumps(todas, ensure_ascii=False), encoding='utf-8')
    so = f' (só {3 - faltou[0]}º dia)' if faltou else ''
    return {'title': f'ENEM {ano}{TITULOS.get(tipo, "")}{so}', 'year': ano, 'id': id_prova, 'banca': 'enem', 'tipo': tipo,
            'arquivo': f'inep/questoes/{id_prova}.json', 'fonte': PAGINA.format(a=ano)}


def main():
    anos = [int(a) for a in sys.argv[1:]] or list(range(2009, 2027))
    lista_path = SAIDA / 'provas.json'
    lista = json.loads(lista_path.read_text()) if lista_path.exists() else []
    for ano in anos:
        cadernos = catalogo(ano)
        tipos = sorted({c['tipo'] for c in cadernos}, key=list(TITULOS).index)
        print(f'{ano}: {len(cadernos)} cadernos, aplicações: {", ".join(tipos) or "nenhuma"}')
        for tipo in tipos:
            if tipo == 'regular' and ano <= ULTIMO_ANO_ENEM_DEV:
                continue
            p = importar(ano, tipo, [c for c in cadernos if c['tipo'] == tipo])
            if p:
                lista = [x for x in lista if x['id'] != p['id']] + [p]
    for p in lista:  # registros antigos, de antes de existir o campo banca
        p.setdefault('banca', 'enem')
        p.setdefault('fonte', PAGINA.format(a=p['year']))
    lista.sort(key=lambda p: (-p['year'], p['id']))
    SAIDA.mkdir(parents=True, exist_ok=True)
    lista_path.write_text(json.dumps(lista, ensure_ascii=False, indent=1), encoding='utf-8')
    print(f'{len(lista)} provas do INEP no total')


if __name__ == '__main__':
    main()
