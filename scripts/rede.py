"""Downloads usados pelos importadores de provas (INEP, FUVEST...).

Alguns servidores públicos (download.inep.gov.br, www.fuvest.br) não enviam o certificado
intermediário, então a verificação TLS falha. Em vez de desligar a verificação, buscamos o
intermediário pelo endereço que o próprio certificado indica (AIA) e o somamos às autoridades
confiáveis do certifi.
"""
import shutil, ssl, time, urllib.request
from urllib.parse import urlsplit

UA = {'User-Agent': 'Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124 Safari/537.36'}
_contextos = {}


def _intermediarios(host):
    """Certificados intermediários de host, buscados pelo AIA a partir do certificado do servidor."""
    from cryptography import x509
    from cryptography.x509.oid import AuthorityInformationAccessOID, ExtensionOID
    from cryptography.hazmat.primitives.serialization import Encoding
    extras = []
    cert = x509.load_pem_x509_certificate(ssl.get_server_certificate((host, 443), timeout=60).encode())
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
    return extras


def contexto_tls(host, tentativas=5):
    """Contexto TLS com os intermediários de host. Se a busca falhar (o servidor às vezes derruba a
    conexão), tenta de novo e não guarda o contexto incompleto: a próxima chamada tenta outra vez."""
    if host in _contextos:
        return _contextos[host]
    import certifi
    ctx = ssl.create_default_context(cafile=certifi.where())
    for i in range(tentativas):
        try:
            extras = _intermediarios(host)
            break
        except Exception as e:
            print(f'TLS de {host}: não consegui completar a cadeia, tentativa {i + 1} ({e})')
            time.sleep(10 * (i + 1))
    else:
        return ctx
    if extras:
        ctx.load_verify_locations(cadata=''.join(extras))
        print(f'TLS de {host}: {len(extras)} certificado(s) intermediário(s) adicionados')
    _contextos[host] = ctx
    return ctx


def abrir(url, timeout=180):
    req = urllib.request.Request(url.replace('http://', 'https://', 1), headers=UA)
    return urllib.request.urlopen(req, timeout=timeout, context=contexto_tls(urlsplit(req.full_url).hostname))


def texto(url, tentativas=3):
    for i in range(tentativas):
        try:
            with abrir(url, 60) as r:
                return r.read().decode('utf-8', 'ignore')
        except Exception:
            if i == tentativas - 1:
                raise
            time.sleep(5 * (i + 1))


def baixar(url, destino, tentativas=4):
    for i in range(tentativas):
        try:
            with abrir(url) as r, open(destino, 'wb') as f:
                shutil.copyfileobj(r, f)
            return
        except Exception:
            if i == tentativas - 1:
                raise
            time.sleep(5 * (i + 1))
