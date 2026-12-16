"""Importa a 1ª fase da FUVEST (90 questões de múltipla escolha) a partir dos PDFs oficiais do acervo
em https://www.fuvest.br/acervo-vestibular/.

As provas da FUVEST mudam muito de diagramação de um ano para outro e têm figuras, fórmulas e textos
compartilhados entre questões. Por isso cada questão é recortada do PDF como imagem (enunciado e
alternativas, exatamente como na prova), e o texto extraído serve só para classificar a questão por
área e tópico e para leitores de tela. O gabarito vem do PDF de gabaritos (versão V / V1).

Grava, no formato do app:
  public/fuvest/provas.json                 lista das provas importadas (banca 'fuvest')
  public/fuvest/questoes/fuvest-<ano>.json  questões de cada prova
  public/fuvest/img/fuvest-<ano>/qNN.webp   recorte de cada questão
Roda no GitHub Actions (workflow "Importar provas"). Uso local: python scripts/importar_fuvest.py 2024 2025
"""
import io, json, os, re, sys, tempfile, unicodedata
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
from rede import baixar, texto as baixar_texto  # noqa: E402

RAIZ = Path(__file__).resolve().parent.parent
SAIDA = RAIZ / 'public' / 'fuvest'
SITE = os.environ.get('SITE_URL', 'https://3victorhms.github.io/selfENEM/')
PAGINA = 'https://www.fuvest.br/acervo-vestibular-{a}/'
PRIMEIRO_ANO = 2005  # antes disso a página não tem gabarito ou o PDF é digitalizado (sem texto)
DPI = 110


def norm(s):
    s = (s or '').replace('ª', 'a').replace('º', 'o')
    return unicodedata.normalize('NFD', s).encode('ascii', 'ignore').decode().lower()


# ---------- página do ano no acervo ----------

def links_primeira_fase(html):
    """(prova da versão V/V1, gabarito) da 1ª fase, ou None. Os links ficam entre os títulos
    "Provas e Gabaritos – Primeira Fase" e "... Segunda Fase" da página do ano."""
    baixo = html.lower()
    i = baixo.find('primeira fase')
    if i < 0:
        return None
    j = baixo.find('segunda fase', i)
    trecho = html[i:j if j > 0 else i + 8000]
    links = [(norm(re.sub(r'<[^>]+>', '', t)).strip(), h)
             for h, t in re.findall(r'<a[^>]+href="([^"]+\.pdf)"[^>]*>(.*?)</a>', trecho, re.S)]
    provas = [(t, h) for t, h in links if t.startswith('prova') and 'dia' not in t]
    gabs = [h for t, h in links if t.startswith('gabarito') and 'corresp' not in t]
    if not provas or not gabs:
        return None
    # prefere a versão V / V1 (a primeira coluna do gabarito)
    provas.sort(key=lambda th: 0 if re.search(r'(\bv1?$)|(_v1?\.pdf$)|(tipo_v\.pdf$)', th[0] + ' ' + norm(th[1])) else 1)
    return provas[0][1], gabs[0]


# ---------- gabarito ----------

def ler_gabarito(pdf):
    """Respostas da primeira versão do gabarito (V ou V1): {número: letra}; '*' = questão anulada.

    O PDF traz uma tabela por versão da prova, lado a lado. Cada par número-letra é localizado pela
    posição x; a primeira versão é a que começa mais à esquerda (onde está a questão 1 mais à esquerda)."""
    import pymupdf
    pares = []  # (página, x, número, letra)
    with pymupdf.open(pdf) as doc:
        for pg in doc:
            palavras = sorted(pg.get_text('words'), key=lambda w: ((w[1] + w[3]) / 2, w[0]))
            linhas, atual, y_atual = [], [], None
            for w in palavras:
                yc = (w[1] + w[3]) / 2
                if y_atual is not None and abs(yc - y_atual) > 3:
                    linhas.append(atual)
                    atual = []
                atual.append(w)
                y_atual = yc
            if atual:
                linhas.append(atual)
            for linha in linhas:
                s, xs = '', []
                for w in sorted(linha, key=lambda w: w[0]):
                    t = w[4].replace('\u2010', '-').replace('\u2013', '-') + ' '
                    s += t
                    xs += [w[0]] * len(t)
                for m in re.finditer(r'(?<![\d])(\d{1,2})\s*-?\s*([A-E*])(?![A-Za-z])', s):
                    pares.append((pg.number, xs[m.start()], int(m.group(1)), m.group(2)))
    if sum(1 for p in pares if p[2] == 1) == 0 or len({p[2] for p in pares}) < 80:
        # formato antigo (2010): "RESPOSTA | GRUPO V | K | Q..." com a letra antes do número da versão V
        pares = [(p, x, n, l) for p, x, l, n in _pares_letra_numero(pdf)]
    inicios = sorted(x for _, x, n, _ in pares if n == 1)
    if not inicios:
        return {}
    # a versão termina onde começa a próxima (questões 1 das outras versões)
    limite = next((x for x in inicios[1:] if x > inicios[0] + 30), float('inf'))
    respostas = {}
    for _, x, n, letra in sorted(pares):
        if x < limite - 5 and 1 <= n <= 90 and n not in respostas:
            respostas[n] = letra
    return respostas


def _pares_letra_numero(pdf):
    import pymupdf
    out = []
    with pymupdf.open(pdf) as doc:
        for pg in doc:
            palavras = sorted(pg.get_text('words'), key=lambda w: ((w[1] + w[3]) / 2, w[0]))
            linhas, atual, y_atual = [], [], None
            for w in palavras:
                yc = (w[1] + w[3]) / 2
                if y_atual is not None and abs(yc - y_atual) > 3:
                    linhas.append(atual)
                    atual = []
                atual.append(w)
                y_atual = yc
            if atual:
                linhas.append(atual)
            for linha in linhas:
                ws = sorted(linha, key=lambda w: w[0])
                for a, b in zip(ws, ws[1:]):
                    if re.fullmatch(r'[A-E*]', a[4]) and re.fullmatch(r'\d{1,2}', b[4]):
                        out.append((pg.number, a[0], a[4], int(b[4])))
    return out


# ---------- prova: achar questões e recortar ----------

MARCA = re.compile(r'^\s*\{?\s*(\d{1,2})\s*\}?\s*$')  # número sozinho na linha: "07", "{07}"
MARCA_COM_TEXTO = re.compile(r'^\s*(\d{2})\s+\S')  # provas antigas: "07 Entrevistado por..."
MARCA_MISTA = re.compile(r'^\s*\{?\s*(\d{1,2})\s*\}?\s*$|^\s*(\d{2})\s+\S')
TEXTO_COMUM = re.compile(r'(texto|leia|considere|observe|figura|tabela|gr[aá]fico|tirinha|charge)[^\n]{0,60}quest(?:[õo]es|oes)\s*(?:de\s+|das\s+)?(\d{1,2})\s*(?:a|e|até|-)\s*(\d{1,2})', re.I)


LIMPA = re.compile(r'[\x00-\x08\x0b-\x1f]')  # alguns PDFs usam caracteres de controle no lugar do espaço


def _linhas(pagina):
    out = []
    for b in pagina.get_text('dict')['blocks']:
        if b['type'] != 0:
            continue
        for l in b['lines']:
            t = LIMPA.sub(' ', ''.join(s['text'] for s in l['spans'])).replace('\u0372', '-')
            if t.strip():
                out.append((l['bbox'], t))
    return out


def _moveis(doc):
    """Cabeçalhos e rodapés: linhas que se repetem na mesma altura em boa parte das páginas."""
    from collections import Counter
    cont = Counter()
    for pg in doc:
        for bb, t in _linhas(pg):
            if not MARCA.match(t):  # o número da questão também se repete no topo das colunas
                cont[(re.sub(r'\d', '#', t.strip()), round(bb[1]))] += 1
    return {k for k, n in cont.items() if n >= max(3, doc.page_count * 0.3)}


def _faixas(pg, linhas):
    """Divide a página em faixas horizontais de 1 coluna (texto de largura total) ou 2 colunas.
    Devolve a lista de 'vagas' (x0, y0, x1, y1) na ordem de leitura."""
    w, h = pg.rect.width, pg.rect.height
    meio = w / 2
    tipos = []
    for bb, t in sorted(linhas, key=lambda l: l[0][1]):
        if bb[0] < meio - 40 and bb[2] > meio + 40:
            tipos.append(('W', bb))
        elif bb[0] >= meio - 10:
            tipos.append(('R', bb))
        else:
            tipos.append(('L', bb))
    faixas = []  # [tipo, y0, y1]
    ultimo_r = -1.0
    for i, (tp, bb) in enumerate(tipos):
        if tp == 'R':
            ultimo_r = bb[3]
        if tp == 'L':
            # linha da esquerda abaixo da coluna da direita e seguida de texto de largura total:
            # já é o começo da faixa de 1 coluna (ex.: o número da questão acima do enunciado largo)
            seguinte = next((t for t, _ in tipos[i + 1:] if t != 'L'), None)
            if faixas and faixas[-1][0] == '2' and bb[1] > ultimo_r + 2 and seguinte == 'W':
                faixas.append(['?', bb[1], bb[3]])
                continue
            if faixas:
                faixas[-1][2] = max(faixas[-1][2], bb[3])
            else:
                faixas.append(['?', bb[1], bb[3]])
            continue
        tipo = '1' if tp == 'W' else '2'
        if faixas and faixas[-1][0] in (tipo, '?'):
            faixas[-1][0] = tipo
            faixas[-1][2] = max(faixas[-1][2], bb[3])
        else:
            faixas.append([tipo, bb[1], bb[3]])
    if not faixas:
        return []
    vagas = []
    for i, (tipo, y0, y1) in enumerate(faixas):
        topo = h * 0.03 if i == 0 else (faixas[i - 1][2] + y0) / 2
        base = h * 0.97 if i == len(faixas) - 1 else (y1 + faixas[i + 1][1]) / 2
        if tipo == '2':
            vagas += [(0, topo, meio, base), (meio, topo, w, base)]
        else:
            vagas.append((0, topo, w, base))
    return vagas


def analisar(doc, marca=None, margem='pct'):
    """Marcadores ('questao' ou 'texto', número(s), índice da vaga, y) e as vagas de todas as páginas
    na ordem de leitura: [(página, (x0, y0, x1, y1))]."""
    if marca is None:  # tenta os dois estilos de numeração e fica com o que acha mais questões
        tentativas = [analisar(doc, m, g) for m in (MARCA, MARCA_COM_TEXTO, MARCA_MISTA) for g in ('pct', 'min')]
        return max(tentativas, key=lambda r: sum(1 for m in r[0] if m[0] == 'questao'))
    moveis = _moveis(doc)
    marcas, vagas, esperado = [], [], 1
    for pg in doc:
        linhas = [(bb, t) for bb, t in _linhas(pg) if (re.sub(r'\d', '#', t.strip()), round(bb[1])) not in moveis]
        for vaga in _faixas(pg, linhas):
            vi = len(vagas)
            vagas.append((pg.number, vaga))
            x0, y0, x1, y1 = vaga
            da_vaga = sorted([l for l in linhas if x0 - 5 <= l[0][0] < x1 - 20 and y0 <= (l[0][1] + l[0][3]) / 2 < y1],
                             key=lambda l: l[0][1])
            if not da_vaga:
                continue
            # margem esquerda do texto: um percentil baixo, para ignorar a numeração de linhas de poemas
            # (ou o menor x das linhas com texto, conforme a diagramação; as duas formas são tentadas)
            xs = sorted(l[0][0] for l in da_vaga)
            esquerda = xs[len(xs) // 10] if margem == 'pct' else min(
                (l[0][0] for l in da_vaga if len(l[1].strip()) > 3), default=xs[0])
            for bb, t in da_vaga:
                m = TEXTO_COMUM.search(t)
                if m and int(m.group(2)) == esperado:
                    marcas.append(('texto', (int(m.group(2)), int(m.group(3))), vi, bb[1]))
                    continue
                m = marca.match(t)
                if m and int(m.group(1) or m.group(2)) == esperado and esquerda - 20 <= bb[0] <= esquerda + 25:
                    marcas.append(('questao', esperado, vi, bb[1]))
                    esperado += 1
    return marcas, vagas


_caixas = {}


def _conteudo(pg, rect, moveis=frozenset()):
    """Encolhe o retângulo até o que tem conteúdo (texto, imagem, desenho) dentro dele, sem
    cabeçalho/rodapé e sem os fios longos que separam colunas e faixas."""
    import pymupdf
    chave = (pg.parent.name, pg.number)
    if chave not in _caixas:
        w, h = pg.rect.width, pg.rect.height
        caixas = [pymupdf.Rect(bb) for bb, t in _linhas(pg) if (re.sub(r'\d', '#', t.strip()), round(bb[1])) not in moveis]
        caixas += [pymupdf.Rect(b['bbox']) for b in pg.get_text('dict')['blocks'] if b['type'] == 1]
        for d in pg.get_drawings():
            r = d['rect']
            fio = (r.width < 3 and r.height > h * 0.25) or (r.height < 3 and r.width > w * 0.4)
            if not fio and r.width < w * 0.9:
                caixas.append(r)
        _caixas[chave] = caixas
    caixas = _caixas[chave]
    dentro = [c & rect for c in caixas if c.intersects(rect)]
    dentro = [c for c in dentro if c.height > 1 or c.width > 1]
    if not dentro:
        return None
    r = pymupdf.Rect(dentro[0])
    for c in dentro[1:]:
        r |= c
    return pymupdf.Rect(r.x0 - 4, r.y0 - 3, r.x1 + 4, r.y1 + 3) & rect


def recortes(doc, vagas, inicio, fim, moveis=frozenset()):
    """Retângulos (página, rect) entre duas posições (vaga, y) na ordem de leitura."""
    import pymupdf
    vi, yi = inicio
    vf, yf = fim
    out = []
    for v in range(vi, vf + 1):
        p, (x0, y0, x1, y1) = vagas[v]
        topo = yi - 2 if v == vi else y0
        base = yf - 2 if v == vf else y1
        if base - topo < 6:
            continue
        r = _conteudo(doc[p], pymupdf.Rect(x0, topo, x1, base), moveis)
        if r and r.height > 6:
            out.append((p, r))
    return out


def imagem_de(doc, partes, destino):
    from PIL import Image
    imgs = []
    for p, r in partes:
        pix = doc[p].get_pixmap(clip=r, dpi=DPI)
        imgs.append(Image.open(io.BytesIO(pix.tobytes('png'))).convert('RGB'))
    if not imgs:
        return False
    largura = max(i.width for i in imgs)
    tela = Image.new('RGB', (largura, sum(i.height for i in imgs) + 8 * (len(imgs) - 1)), 'white')
    y = 0
    for i in imgs:
        tela.paste(i, (0, y))
        y += i.height + 8
    destino.parent.mkdir(parents=True, exist_ok=True)
    tela.save(destino, 'WEBP', quality=62, method=6)
    return True


def texto_de(doc, partes):
    t = []
    for p, r in partes:
        t.append(LIMPA.sub(' ', doc[p].get_text('text', clip=r)))
    return re.sub(r'[ \t]+', ' ', '\n'.join(t)).strip()


def extrair(pdf_prova, gabarito, ano):
    import pymupdf
    id_prova = f'fuvest-{ano}'
    doc = pymupdf.open(pdf_prova)
    marcas, vagas = analisar(doc)
    moveis = _moveis(doc)
    questoes_m = [m for m in marcas if m[0] == 'questao']
    if len(questoes_m) < 80:
        print(f'  {id_prova}: só achei {len(questoes_m)} questões no PDF')
        return []
    # a última questão vai até o fim da página onde ela começa
    pag_ultima = vagas[questoes_m[-1][2]][0]
    v_fim = max(i for i, (p, _) in enumerate(vagas) if p == pag_ultima)
    fim_doc = (v_fim, vagas[v_fim][1][3])
    pasta = SAIDA / 'img' / id_prova
    comuns = {}  # número da questão -> partes do texto compartilhado
    questoes = []
    for i, m in enumerate(marcas):
        prox = marcas[i + 1] if i + 1 < len(marcas) else None
        fim = (prox[2], prox[3]) if prox else fim_doc
        partes = recortes(doc, vagas, (m[2], m[3]), fim, moveis)
        if m[0] == 'texto':
            for n in range(m[1][0], m[1][1] + 1):
                comuns[n] = partes
            continue
        n = m[1]
        resposta = gabarito.get(n)
        if not resposta or resposta == '*':
            continue  # questão anulada ou sem gabarito
        todas = comuns.get(n, []) + partes
        if not imagem_de(doc, todas, pasta / f'q{n:02d}.webp'):
            continue
        texto = texto_de(doc, todas)
        questoes.append({
            'title': f'Questão {n}', 'index': n, 'discipline': None, 'language': None, 'year': ano, 'prova': id_prova,
            'context': f'![Questão {n} da FUVEST {ano}]({SITE}fuvest/img/{id_prova}/q{n:02d}.webp)',
            'files': [], 'correctAlternative': resposta, 'alternativesIntroduction': None,
            'alternatives': [{'letter': l, 'text': None, 'file': None, 'isCorrect': l == resposta} for l in 'ABCDE'],
            'texto': texto[:4000],
        })
    return questoes


def importar(ano):
    try:
        html = baixar_texto(PAGINA.format(a=ano))
    except Exception as e:
        print(f'{ano}: não consegui abrir a página da FUVEST ({e})')
        return None
    links = links_primeira_fase(html)
    if not links:
        print(f'{ano}: página sem prova e gabarito da 1ª fase')
        return None
    prova_url, gab_url = links
    with tempfile.TemporaryDirectory() as tmp:
        pv, gb = Path(tmp) / 'prova.pdf', Path(tmp) / 'gab.pdf'
        try:
            baixar(prova_url, pv)
            baixar(gab_url, gb)
        except Exception as e:
            print(f'{ano}: falha ao baixar ({e})')
            return None
        gabarito = ler_gabarito(gb)
        if len(gabarito) < 80:
            print(f'{ano}: gabarito ilegível ({len(gabarito)} respostas)')
            return None
        qs = extrair(pv, gabarito, ano)
    if len(qs) < 70:
        print(f'{ano}: só {len(qs)} questões aproveitadas, não entra')
        return None
    id_prova = f'fuvest-{ano}'
    (SAIDA / 'questoes').mkdir(parents=True, exist_ok=True)
    (SAIDA / 'questoes' / f'{id_prova}.json').write_text(json.dumps(qs, ensure_ascii=False), encoding='utf-8')
    print(f'{ano}: {len(qs)} questões ({prova_url.rsplit("/", 1)[-1]})')
    return {'title': f'FUVEST {ano} (1ª fase)', 'year': ano, 'id': id_prova, 'banca': 'fuvest', 'tipo': '1-fase',
            'arquivo': f'fuvest/questoes/{id_prova}.json', 'fonte': PAGINA.format(a=ano)}


def main():
    anos = [int(a) for a in sys.argv[1:]] or list(range(PRIMEIRO_ANO, 2027))
    lista_path = SAIDA / 'provas.json'
    lista = json.loads(lista_path.read_text()) if lista_path.exists() else []
    for ano in anos:
        p = importar(ano)
        if p:
            lista = [x for x in lista if x['id'] != p['id']] + [p]
    lista.sort(key=lambda p: -p['year'])
    SAIDA.mkdir(parents=True, exist_ok=True)
    lista_path.write_text(json.dumps(lista, ensure_ascii=False, indent=1), encoding='utf-8')
    print(f'{len(lista)} provas da FUVEST no total')


if __name__ == '__main__':
    main()
