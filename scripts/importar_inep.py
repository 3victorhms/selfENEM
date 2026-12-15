"""Importa provas do ENEM a partir dos PDFs oficiais do INEP (provas regulares a partir de 2024
e reaplicações/PPL de todos os anos), que não estão na API enem.dev.

Usa o extrator open source `enem` (github.com/diaslui/enem-extractor) e grava, no formato do app:
  public/inep/provas.json            lista das provas importadas
  public/inep/questoes/<id>.json     questões de cada prova
  public/inep/img/<id>/...           imagens das questões
Roda no GitHub Actions (workflow "Importar provas do INEP"). Uso local: python scripts/importar_inep.py 2024
"""
import json, os, re, shutil, subprocess, sys, tempfile, urllib.request
from pathlib import Path

RAIZ = Path(__file__).resolve().parent.parent
SAIDA = RAIZ / 'public' / 'inep'
SITE = os.environ.get('SITE_URL', 'https://3victorhms.github.io/selfENEM/')
BASE = 'https://download.inep.gov.br/enem/provas_e_gabaritos/'

# nomes dos arquivos no site do INEP (mudam um pouco de ano para ano, então tentamos variações)
TIPOS = {
    'regular': ['{a}_PV_impresso_D{d}_CD{c}.pdf'],
    'reaplicacao': ['{a}_PV_reaplicacao_PPL_D{d}_CD{c}.pdf', '{a}_PV_PPL_D{d}_CD{c}.pdf'],
}
GABARITO = lambda pv: pv.replace('_PV_', '_GB_')


UA = {'User-Agent': 'Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124 Safari/537.36'}
PAGINA = 'https://www.gov.br/inep/pt-br/areas-de-atuacao/avaliacao-e-exames-educacionais/enem/provas-e-gabaritos/{a}'
_links = {}


def links_do_ano(ano):
    # a página de cada ano no site do INEP lista os PDFs de provas e gabaritos
    if ano not in _links:
        try:
            req = urllib.request.Request(PAGINA.format(a=ano), headers=UA)
            html = urllib.request.urlopen(req, timeout=60).read().decode('utf-8', 'ignore')
            _links[ano] = set(re.findall(r'provas_e_gabaritos/([^"\'?#]+\.pdf)', html))
        except Exception as e:
            print(f'{ano}: não consegui abrir a página do INEP ({e})')
            _links[ano] = set()
        print(f'{ano}: {len(_links[ano])} PDFs na página do INEP')
    return _links[ano]


def existe(url):
    nome = url.rsplit('/', 1)[-1]
    ano = int(nome[:4])
    return nome in links_do_ano(ano)


_contexto = None


def contexto_tls():
    # O servidor de downloads do INEP não envia o certificado intermediário, então a verificação
    # falha. Em vez de desligar a verificação, buscamos o intermediário pelo endereço que o próprio
    # certificado indica (AIA) e o somamos às autoridades confiáveis do certifi.
    global _contexto
    if _contexto:
        return _contexto
    import ssl, certifi
    from cryptography import x509
    from cryptography.x509.oid import AuthorityInformationAccessOID, ExtensionOID
    from cryptography.hazmat.primitives.serialization import Encoding
    extras = []
    pem = ssl.get_server_certificate(('download.inep.gov.br', 443))
    cert = x509.load_pem_x509_certificate(pem.encode())
    for _ in range(3):
        try:
            aia = cert.extensions.get_extension_for_oid(ExtensionOID.AUTHORITY_INFORMATION_ACCESS).value
        except x509.ExtensionNotFound:
            break
        urls = [d.access_location.value for d in aia if d.access_method == AuthorityInformationAccessOID.CA_ISSUERS]
        if not urls:
            break
        dados = urllib.request.urlopen(urllib.request.Request(urls[0], headers=UA), timeout=60).read()
        try:
            cert = x509.load_der_x509_certificate(dados)
        except ValueError:
            cert = x509.load_pem_x509_certificate(dados)
        extras.append(cert.public_bytes(Encoding.PEM).decode())
        if cert.issuer == cert.subject:
            break
    ctx = ssl.create_default_context(cafile=certifi.where())
    if extras:
        ctx.load_verify_locations(cadata=''.join(extras))
    print(f'TLS do INEP: {len(extras)} certificado(s) intermediário(s) adicionados')
    _contexto = ctx
    return ctx


def baixar(url, destino, tentativas=4):
    import time
    for i in range(tentativas):
        try:
            req = urllib.request.Request(url, headers=UA)
            with urllib.request.urlopen(req, timeout=180, context=contexto_tls()) as r, open(destino, 'wb') as f:
                shutil.copyfileobj(r, f)
            return
        except Exception:
            if i == tentativas - 1:
                raise
            time.sleep(5 * (i + 1))


def achar_caderno(ano, tipo, dia):
    for modelo in TIPOS[tipo]:
        for c in range(1, 15):
            nome = modelo.format(a=ano, d=dia, c=c)
            if existe(BASE + nome) and existe(BASE + GABARITO(nome)):
                return nome
    return None


def area(numero):
    if numero <= 45: return 'linguagens'
    if numero <= 90: return 'ciencias-humanas'
    if numero <= 135: return 'ciencias-natureza'
    return 'matematica'


def texto(partes, pasta_img, id_prova):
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
    destino = SAIDA / 'img' / id_prova / origem.name
    destino.parent.mkdir(parents=True, exist_ok=True)
    if origem.exists():
        shutil.copy(origem, destino)
    return f'{SITE}inep/img/{id_prova}/{origem.name}'


def juntar(trechos):
    s = ''.join(t for _, t in trechos)
    s = re.sub(r'[ \t]+', ' ', s)
    return s.strip()


def converter(dados, ano, id_prova, pasta_img):
    questoes, vistos = [], set()
    for q in dados:
        n = int(q['number'])
        lingua = None
        if n <= 5 and ano >= 2010:
            lingua = 'espanhol' if n in vistos else 'ingles'
        vistos.add(n)
        partes = texto(q.get('content', []), pasta_img, id_prova)
        imgs = [v for k, v in partes if k == 'img']
        corpo = juntar([(k, v) for k, v in partes if k == 'txt'])
        # o comando costuma ser a última frase do enunciado
        m = re.search(r'([^.?!:]*[?:]|[^.?!]*\.)\s*$', corpo)
        comando = m.group(1).strip() if m and len(m.group(1).strip()) > 15 else None
        contexto = corpo[: len(corpo) - len(m.group(1))].strip() if comando else corpo
        contexto = '\n\n'.join([f'![]({u})' for u in imgs] + ([contexto] if contexto else []))
        alts, correta = [], None
        for a in sorted(q.get('alternatives', {}).values(), key=lambda a: a.get('alternative_value', 0)):
            ps = texto(a.get('content', []), pasta_img, id_prova)
            t = juntar([(k, v) for k, v in ps if k == 'txt']) or None
            f = next((v for k, v in ps if k == 'img'), None)
            alts.append({'letter': a['alternative'], 'text': t, 'file': f, 'isCorrect': bool(a.get('correct'))})
            if a.get('correct'):
                correta = a['alternative']
        if len(alts) != 5 or not correta:
            continue
        questoes.append({
            'title': f'Questão {n}', 'index': n, 'discipline': area(n), 'language': lingua, 'year': ano,
            'prova': id_prova, 'context': contexto or None, 'files': [], 'correctAlternative': correta,
            'alternativesIntroduction': comando, 'alternatives': alts,
        })
    return questoes


def importar(ano, tipo):
    id_prova = str(ano) if tipo == 'regular' else f'{ano}-reaplicacao'
    todas = []
    for dia in (1, 2):
        nome = achar_caderno(ano, tipo, dia)
        if not nome:
            print(f'{id_prova} dia {dia}: não encontrado no INEP')
            continue
        with tempfile.TemporaryDirectory() as tmp:
            tmp = Path(tmp)
            pv, gb = tmp / 'prova.pdf', tmp / 'gabarito.pdf'
            try:
                baixar(BASE + nome, pv)
                baixar(BASE + GABARITO(nome), gb)
            except Exception as e:
                print(f'{id_prova} dia {dia}: falha ao baixar {nome} ({e})')
                continue
            r = subprocess.run([sys.executable, '-m', 'enem', '-f', str(pv), '-g', str(gb), '-o', str(tmp / 'out')],
                               capture_output=True, text=True)
            saidas = list((tmp / 'out').rglob('output.json'))
            if not saidas:
                print(f'{id_prova} dia {dia}: extração falhou\n{r.stdout[-800:]}\n{r.stderr[-800:]}')
                continue
            dados = json.loads(saidas[0].read_text(encoding='utf-8'))['data']
            qs = converter(dados, ano, id_prova, saidas[0].parent / 'img')
            letras = {q['correctAlternative'] for q in qs}
            if len(letras) < 3:
                print(f'{id_prova} dia {dia}: gabarito não foi lido direito ({letras}), descartado')
                continue
            print(f'{id_prova} dia {dia}: {nome}, {len(qs)} de {len(dados)} questões aproveitadas')
            todas += qs
    if len(todas) < 60:
        return None
    (SAIDA / 'questoes').mkdir(parents=True, exist_ok=True)
    (SAIDA / 'questoes' / f'{id_prova}.json').write_text(json.dumps(todas, ensure_ascii=False), encoding='utf-8')
    titulo = f'ENEM {ano}' + (' (reaplicação)' if tipo == 'reaplicacao' else '')
    return {'title': titulo, 'year': ano, 'id': id_prova, 'tipo': tipo, 'arquivo': f'inep/questoes/{id_prova}.json'}


def main():
    anos = [int(a) for a in sys.argv[1:]] or list(range(2010, 2027))
    lista_path = SAIDA / 'provas.json'
    lista = json.loads(lista_path.read_text()) if lista_path.exists() else []
    for ano in anos:
        for tipo in ('regular', 'reaplicacao'):
            if tipo == 'regular' and ano < 2024:
                continue  # essas já vêm completas da API enem.dev
            p = importar(ano, tipo)
            if p:
                lista = [x for x in lista if x['id'] != p['id']] + [p]
    lista.sort(key=lambda p: (-p['year'], p['id']))
    SAIDA.mkdir(parents=True, exist_ok=True)
    lista_path.write_text(json.dumps(lista, ensure_ascii=False, indent=1), encoding='utf-8')
    print(f'{len(lista)} provas importadas no total')


if __name__ == '__main__':
    main()
