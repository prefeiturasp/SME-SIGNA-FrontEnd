"""
Gera um dashboard HTML (autocontido) a partir dos relatorios brutos que o
cypress-mochawesome-reporter grava por spec em
cypress/reports/mochawesome/.jsons/*.json (le os .json crus diretamente em
vez de depender do merge automatico do reporter, que fica orfao se a suite
for interrompida ou rodada spec a spec via "cypress open").

Cobre UI e API. Compara com a execucao anterior (resumo json embutido no
dashboard.html antigo) e mostra o PR do GitHub associado a branch atual via
API REST publica (sem token) — ambos opcionais, sem quebrar a geracao se
falharem.

Botao "Ver ultima PR": alterna a tela inteira (resumo + cards) para o estado
em que o PR anterior terminou — a ultima versao commitada do dashboard.html
vinda de outro PR (git log + API publica do GitHub). Nao muda ao regerar.

Uso:
    python scripts/gerar_dashboard_html.py

Saida:
    cypress/reports/mochawesome/dashboard.html
"""

import hashlib
import html
import json
import re
import subprocess
import unicodedata
import urllib.error
import urllib.request
from dataclasses import dataclass, field
from datetime import datetime, timedelta
from functools import lru_cache
from pathlib import Path

VERSAO_SCRIPT = "1.5.0"

# Cada relatorio do .jsons e um spec. Specs da mesma rodada do `cypress run`
# ficam separados por poucos segundos (subida do navegador/bundle); acima
# deste intervalo considera-se outra rodada e o tempo ocioso entre elas nao
# entra no "Tempo total".
INTERVALO_MAX_MESMA_RODADA = timedelta(minutes=5)

BASE_DIR = Path(__file__).resolve().parent.parent
JSONS_DIR = BASE_DIR / "cypress" / "reports" / "mochawesome" / ".jsons"
SCREENSHOTS_DIR = BASE_DIR / "cypress" / "screenshots"
OUTPUT_PATH = BASE_DIR / "cypress" / "reports" / "mochawesome" / "dashboard.html"
CONFIG_PATH = BASE_DIR / "dashboard.config.json"

CONFIG_PADRAO = {
    "titulo": "Dashboard de Automação",
    # False: o dashboard reflete so o que a ultima execucao rodou — cenarios
    # @skip ficam de fora dos totais (nao viram "Pendentes").
    # True: soma os @skip dos .feature como pendentes, para expor a divida de
    # testes que ainda nao rodam.
    "contar_skip_como_pendente": False,
}


def carregar_config() -> dict:
    """Config por projeto (titulo/branding). Ausente ou invalido cai no padrao
    generico."""
    if not CONFIG_PATH.is_file():
        return dict(CONFIG_PADRAO)
    try:
        dados = json.loads(CONFIG_PATH.read_text(encoding="utf-8"))
    except json.JSONDecodeError:
        return dict(CONFIG_PADRAO)
    return {**CONFIG_PADRAO, **dados}

ROTULO_ESTADO_PR = {
    "OPEN": "Aberto",
    "MERGED": "Mesclado",
    "CLOSED": "Fechado",
}
ROTULO_REVISAO_PR = {
    "APPROVED": "Aprovado",
    "CHANGES_REQUESTED": "Alterações solicitadas",
    "REVIEW_REQUIRED": "Revisão pendente",
}

CORES_ESTADO = {
    "passed": "#2E7D32",
    "failed": "#C62828",
    "pending": "#B8860B",
}
ROTULO_ESTADO = {"passed": "Passou", "failed": "Falhou", "pending": "Pendente"}


@dataclass
class Cenario:
    titulo: str
    estado: str  # passed | failed | pending
    duracao_ms: int = 0
    erro: str | None = None  # so para estado == "failed"


@dataclass
class CenarioPendente:
    """Cenario tagueado @skip, lido direto do .feature — nao vem do
    relatorio do mochawesome (ver comentario em carregar_pendentes)."""
    spec_relativo: str
    feature_nome: str
    titulo: str


@dataclass
class Feature:
    spec_relativo: str  # ex.: "ui/atos_novos.feature"
    sistema: str  # "UI" ou "API"
    nome: str
    executado_em: datetime
    cenarios: list[Cenario] = field(default_factory=list)
    pendentes: list[CenarioPendente] = field(default_factory=list)
    # (inicio, fim) dos relatorios de onde vieram os cenarios exibidos — base
    # do "Tempo total" real (relogio), ver tempo_real_ms.
    janelas: list[tuple[datetime, datetime]] = field(default_factory=list)

    @property
    def total(self) -> int:
        return len(self.cenarios)

    @property
    def passou(self) -> int:
        return sum(1 for c in self.cenarios if c.estado == "passed")

    @property
    def falhou(self) -> int:
        return sum(1 for c in self.cenarios if c.estado == "failed")

    @property
    def pendente(self) -> int:
        return sum(1 for c in self.cenarios if c.estado == "pending")

    @property
    def total_com_pendentes(self) -> int:
        return self.total + len(self.pendentes)

    @property
    def pct_sucesso(self) -> float:
        # Dilui com os pendentes @skip: uma feature com metade dos cenarios
        # em @skip nao deve aparecer como 100% de sucesso.
        total = self.total_com_pendentes
        return (self.passou / total * 100) if total else 0.0

    @property
    def duracao_ms(self) -> int:
        return sum(c.duracao_ms for c in self.cenarios)


def _normalizar_busca(texto: str) -> str:
    """Minusculo e sem acentuacao — mesma normalizacao de normalizarBusca() em
    JS, pra busca casar "designacao" com "Designação"."""
    sem_acento = unicodedata.normalize("NFD", texto)
    sem_acento = "".join(c for c in sem_acento if unicodedata.category(c) != "Mn")
    return sem_acento.lower()


def _formatar_duracao(ms: int) -> str:
    segundos = ms / 1000
    if segundos < 59.95:  # acima disso o .1f arredondaria para "60.0s"
        return f"{segundos:.1f}s"
    minutos, resto = divmod(round(segundos), 60)
    if minutos < 60:
        return f"{minutos}m {resto}s"
    horas, minutos = divmod(minutos, 60)
    return f"{horas}h {minutos:02d}m {resto:02d}s"


def _rodadas(features: list[Feature]) -> list[tuple[datetime, datetime]]:
    """Janelas (inicio, fim) das rodadas que geraram os cenarios exibidos:
    junta os relatorios por spec que se sobrepoem ou estao a menos de
    INTERVALO_MAX_MESMA_RODADA um do outro."""
    janelas = sorted(j for f in features for j in f.janelas)
    rodadas: list[list[datetime]] = []
    for inicio, fim in janelas:
        if rodadas and inicio - rodadas[-1][1] <= INTERVALO_MAX_MESMA_RODADA:
            rodadas[-1][1] = max(rodadas[-1][1], fim)
        else:
            rodadas.append([inicio, fim])
    return [(i, f) for i, f in rodadas]


def tempo_real_ms(features: list[Feature]) -> int | None:
    """Tempo de relogio (inicio do primeiro spec ao fim do ultimo, por rodada)
    das execucoes que geraram os cenarios exibidos — inclui hooks e a subida
    do navegador entre specs, que a soma das durações dos cenarios ignora.
    None quando nao ha janelas (ex.: snapshot antigo da visao "Ultima PR")."""
    rodadas = _rodadas(features)
    if not rodadas:
        return None
    return int(sum((fim - inicio).total_seconds() * 1000 for inicio, fim in rodadas))


def _flatten_testes(suite: dict) -> list[Cenario]:
    cenarios = [
        Cenario(
            t["title"],
            t["state"] or "pending",
            duracao_ms=t.get("duration") or 0,
            erro=((t.get("err") or {}).get("message") or None) if t["state"] == "failed" else None,
        )
        for t in suite.get("tests", [])
    ]
    for sub in suite.get("suites", []):
        cenarios += _flatten_testes(sub)
    return cenarios


def _nome_feature(suite_raiz: dict, spec_stem: str) -> str:
    # O titulo da suite de nivel 0 e a linha "Funcionalidade:" do .feature;
    # cai no nome do arquivo so se a feature nao tiver suite (spec vazio).
    if suite_raiz and suite_raiz.get("title"):
        return suite_raiz["title"]
    return spec_stem


def _spec_relativo(file_bruto: str) -> str:
    partes = Path(file_bruto.replace("\\", "/")).parts
    if "e2e" in partes:
        return "/".join(partes[partes.index("e2e") + 1 :])
    return file_bruto


def _sistema(spec_relativo: str) -> str:
    return "API" if spec_relativo.startswith("api/") else "UI"


@lru_cache(maxsize=1)
def _relatorios_brutos() -> tuple:
    """(inicio, fim, spec_relativo, nome_feature, cenarios) de cada spec de
    cada relatorio do .jsons. Lido uma vez so: o comparativo "Antes x Depois"
    reconstroi o estado de datas passadas a partir desta mesma lista."""
    itens = []
    for path in sorted(JSONS_DIR.glob("*.json")):
        dados = json.loads(path.read_text(encoding="utf-8"))
        inicio = datetime.fromisoformat(dados["stats"]["start"].replace("Z", "+00:00"))
        fim_bruto = dados["stats"].get("end")
        if fim_bruto:
            fim = datetime.fromisoformat(fim_bruto.replace("Z", "+00:00"))
        else:
            fim = inicio + timedelta(milliseconds=dados["stats"].get("duration") or 0)

        for resultado in dados.get("results", []):
            spec_relativo = _spec_relativo(resultado.get("file", ""))
            if not spec_relativo:
                continue
            cenarios = _flatten_testes(resultado)
            if not cenarios:
                continue  # spec sem cenarios (ex.: stub) nao entra no dashboard
            suite_raiz = resultado.get("suites", [{}])[0] if resultado.get("suites") else {}
            itens.append((inicio, fim, spec_relativo, _nome_feature(suite_raiz, Path(spec_relativo).stem), cenarios))
    return tuple(itens)


RE_SUFIXO_EXEMPLO = re.compile(r"\s*\(example #(\d+)\)$")


def _ordem_cenario(titulo: str, ordem_feature: dict[str, int]) -> tuple[int, int] | None:
    """Posicao do cenario no .feature atual, ou None se ele nao existe mais
    la (renomeado/removido). Exemplos de Esquema do Cenario chegam do
    relatorio como "Titulo (example #N)"."""
    match = RE_SUFIXO_EXEMPLO.search(titulo)
    base = titulo[: match.start()] if match else titulo
    chave = _titulo_no_feature(base.strip(), ordem_feature)
    if chave is None:
        return None
    return ordem_feature[chave], int(match.group(1)) if match else 0


RE_PLACEHOLDER = re.compile(r"<[^<>]+>")


@lru_cache(maxsize=None)
def _regex_titulo(titulo_feature: str) -> re.Pattern:
    partes = RE_PLACEHOLDER.split(titulo_feature)
    return re.compile("^" + ".+?".join(re.escape(p) for p in partes) + "$")


def _titulo_no_feature(base: str, titulos_feature) -> str | None:
    """Titulo do .feature correspondente ao do relatorio. Esquema do Cenario
    com <placeholder> no titulo chega do relatorio ja preenchido (ex.:
    'Rota protegida "/usuario/me" ...' para 'Rota protegida "<rota>" ...');
    sem este casamento o cenario era tratado como removido e sumia."""
    if base in titulos_feature:
        return base
    for titulo in titulos_feature:
        if "<" in titulo and _regex_titulo(titulo).match(base):
            return titulo
    return None


def carregar_features(ate: datetime | None = None, historico: bool = False) -> list[Feature]:
    """Resultado mais recente de cada cenario de cada spec.

    A juncao e por CENARIO, nao por spec: uma execucao filtrada por tag (ex.:
    suite enxuta da esteira, com omitFiltered: true no package.json) grava um
    relatorio so com os cenarios que rodaram. Pegando o relatorio mais recente
    do spec inteiro, essa execucao parcial apagava os demais cenarios do
    dashboard (291 -> 180 apos a rodada filtrada de 17/11). Agora ela so
    atualiza os cenarios que de fato executou.

    ate: ignora relatorios iniciados depois desta data (estado do passado).
    historico: desliga os filtros de spec ativo/@skip/cenario removido e volta
    a juncao por spec — usado so para reconstruir snapshots antigos, que foram
    gerados com essa regra, e conferir com as contagens gravadas neles.
    """
    if not historico:
        return _carregar_features_por_cenario(ate)

    mais_recentes: dict[str, Feature] = {}

    for inicio, fim, spec_relativo, nome, cenarios in _relatorios_brutos():
        if ate and inicio > ate:
            continue

        existente = mais_recentes.get(spec_relativo)
        if existente and existente.executado_em >= inicio:
            continue  # ja temos uma execucao mais nova deste spec

        mais_recentes[spec_relativo] = Feature(
            spec_relativo=spec_relativo,
            sistema=_sistema(spec_relativo),
            nome=nome,
            executado_em=inicio,
            cenarios=list(cenarios),
            janelas=[(inicio, fim)],
        )

    features = [f for f in mais_recentes.values() if f.cenarios]
    return sorted(features, key=lambda f: (f.sistema, f.nome))


def _carregar_features_por_cenario(ate: datetime | None) -> list[Feature]:
    # O .jsons acumula relatorios de todas as execucoes. Sem estes filtros o
    # dashboard ressuscitava resultados antigos:
    # - spec movido para nao_executar/ ou removido (ex.: ui/signa_carga.feature,
    #   ultimo relatorio de agosto) continuava aparecendo como feature;
    # - cenario que passou a ser @skip vinha do ultimo relatorio em que rodou
    #   (ex.: falha de 10/11) E da lista de pendentes — contado duas vezes;
    # - cenario renomeado ou removido do .feature continuava contando pelo
    #   ultimo relatorio em que apareceu (a juncao por cenario abaixo nunca
    #   o substitui).
    ordem_por_spec = {_spec_relativo_do_path(p): _ordem_titulos_do_arquivo(p) for p in _specs_ativos()}
    titulos_skip: dict[str, set[str]] = {}
    for p in carregar_pendentes():
        titulos_skip.setdefault(p.spec_relativo, set()).add(p.titulo)

    # spec -> titulo -> (inicio, cenario); nome/data do relatorio mais novo.
    por_spec: dict[str, dict[str, tuple[datetime, Cenario]]] = {}
    nome_por_spec: dict[str, tuple[datetime, str]] = {}
    # (spec, inicio) -> fim do relatorio, para as janelas de execucao.
    fim_por_relatorio: dict[tuple[str, datetime], datetime] = {}

    for inicio, fim, spec_relativo, nome, cenarios in _relatorios_brutos():
        if spec_relativo not in ordem_por_spec:
            continue
        if ate and inicio > ate:
            continue

        if spec_relativo not in nome_por_spec or nome_por_spec[spec_relativo][0] < inicio:
            nome_por_spec[spec_relativo] = (inicio, nome)
        fim_por_relatorio[(spec_relativo, inicio)] = fim

        cenarios_spec = por_spec.setdefault(spec_relativo, {})
        for cenario in cenarios:
            existente = cenarios_spec.get(cenario.titulo)
            if existente and existente[0] >= inicio:
                continue  # ja temos uma execucao mais nova deste cenario
            cenarios_spec[cenario.titulo] = (inicio, cenario)

    features = []
    for spec_relativo, cenarios_spec in por_spec.items():
        ordem_feature = ordem_por_spec[spec_relativo]
        skip = titulos_skip.get(spec_relativo, set())
        validos = []
        for titulo, (inicio, cenario) in cenarios_spec.items():
            ordem = _ordem_cenario(titulo, ordem_feature)
            base = RE_SUFIXO_EXEMPLO.sub("", titulo).strip()
            if ordem is None or _titulo_no_feature(base, skip) is not None:
                continue
            validos.append((ordem, inicio, cenario))

        # Feature que ficou sem cenario executado (todos viraram @skip) nao
        # rodou na ultima execucao — nao entra como card.
        if not validos:
            continue
        validos.sort(key=lambda v: v[0])
        features.append(
            Feature(
                spec_relativo=spec_relativo,
                sistema=_sistema(spec_relativo),
                nome=nome_por_spec[spec_relativo][1],
                executado_em=max(v[1] for v in validos),
                cenarios=[v[2] for v in validos],
                janelas=sorted({(v[1], fim_por_relatorio[(spec_relativo, v[1])]) for v in validos}),
            )
        )

    return sorted(features, key=lambda f: (f.sistema, f.nome))


# ---------------------------------------------------------------------------
# Cenarios pendentes (@skip) — lidos direto dos .feature, nao do relatorio
# ---------------------------------------------------------------------------
# cypress-cucumber-preprocessor filtra @skip ANTES da execucao — o mochawesome
# nunca grava resultado pra eles. Unica fonte de verdade: ler a tag no .feature.

EXCLUDE_SPECS_EXATOS = {"ui/consulta_rf.feature"}

RE_TAG_LINE = re.compile(r"^@\S.*$")
RE_FUNCIONALIDADE = re.compile(r"^Funcionalidade:\s*(.+)$")
RE_CENARIO = re.compile(r"^(?:Cenário|Esquema do Cenário):\s*(.+)$")


def _spec_relativo_do_path(path: Path) -> str:
    partes = path.relative_to(BASE_DIR).parts
    if "e2e" in partes:
        return "/".join(partes[partes.index("e2e") + 1 :])
    return str(path)


def _specs_ativos() -> list[Path]:
    """Espelha specPattern/excludeSpecPattern do cypress.config.js — so os
    .feature que realmente entrariam numa execucao real da suite."""
    ativos = []
    for path in sorted(BASE_DIR.glob("cypress/e2e/**/*.feature")):
        rel = _spec_relativo_do_path(path)
        if rel in EXCLUDE_SPECS_EXATOS or "/nao_executar/" in rel:
            continue
        ativos.append(path)
    return ativos


def _cenarios_pendentes_do_arquivo(path: Path) -> list[CenarioPendente]:
    linhas = path.read_text(encoding="utf-8").splitlines()
    pendentes: list[CenarioPendente] = []
    tags_acumuladas: list[str] = []
    feature_skip = False
    feature_nome = path.stem
    spec_relativo = _spec_relativo_do_path(path)

    for linha in linhas:
        stripped = linha.strip()
        if RE_TAG_LINE.match(stripped):
            tags_acumuladas.append(stripped)
            continue

        m_feat = RE_FUNCIONALIDADE.match(stripped)
        if m_feat:
            feature_nome = m_feat.group(1).strip()
            feature_skip = any("@skip" in t for t in tags_acumuladas)
            tags_acumuladas = []
            continue

        m_cen = RE_CENARIO.match(stripped)
        if m_cen:
            if feature_skip or any("@skip" in t for t in tags_acumuladas):
                pendentes.append(CenarioPendente(spec_relativo, feature_nome, m_cen.group(1).strip()))
            tags_acumuladas = []
            continue

        if stripped:
            # qualquer outra linha de conteudo "quebra" o acumulo de tags —
            # elas so valem quando ficam imediatamente acima do Cenario/
            # Funcionalidade que marcam, estilo ja usado em todo o projeto.
            tags_acumuladas = []

    return pendentes


def _ordem_titulos_do_arquivo(path: Path) -> dict[str, int]:
    """Titulo de cada Cenario/Esquema do Cenario do .feature -> posicao no
    arquivo. Usado para descartar resultado de cenario que nao existe mais e
    para listar os cenarios do card na mesma ordem do .feature."""
    ordem: dict[str, int] = {}
    for linha in path.read_text(encoding="utf-8").splitlines():
        m_cen = RE_CENARIO.match(linha.strip())
        if m_cen:
            ordem.setdefault(m_cen.group(1).strip(), len(ordem))
    return ordem


def carregar_pendentes() -> list[CenarioPendente]:
    pendentes: list[CenarioPendente] = []
    for path in _specs_ativos():
        pendentes += _cenarios_pendentes_do_arquivo(path)
    return pendentes


def _git_saida(*args: str) -> str | None:
    try:
        # encoding="utf-8" explicito: no Windows o default do subprocess e o
        # codepage do locale, que quebra ao decodificar acentuacao do git.
        resultado = subprocess.run(
            ["git", *args], cwd=BASE_DIR, capture_output=True, text=True,
            encoding="utf-8", errors="replace", timeout=5,
        )
    except (FileNotFoundError, subprocess.TimeoutExpired):
        return None
    if resultado.returncode != 0:
        return None
    return resultado.stdout.strip() or None


def _owner_repo_github() -> str | None:
    """"owner/repo" a partir do remote "origin", aceitando URL HTTPS ou SSH."""
    url = _git_saida("remote", "get-url", "origin")
    if not url:
        return None
    match = re.search(r"github\.com[:/]([^/]+/[^/]+?)(\.git)?$", url)
    return match.group(1) if match else None


def _api_github(caminho: str) -> list | dict | None:
    """GET na API REST publica do GitHub (sem autenticacao). Falha silenciosa
    em qualquer erro de rede/HTTP — integracao opcional."""
    req = urllib.request.Request(
        f"https://api.github.com{caminho}",
        headers={
            "Accept": "application/vnd.github+json",
            "User-Agent": "signa-dashboard-script",
        },
    )
    try:
        with urllib.request.urlopen(req, timeout=10) as resp:
            return json.loads(resp.read().decode("utf-8"))
    except (urllib.error.URLError, TimeoutError, json.JSONDecodeError, OSError):
        return None


def _decisao_revisao(reviews: list[dict]) -> str | None:
    """Ultimo estado de revisao por pessoa (ignora COMMENTED) — mesma logica
    que o GitHub usa pra "reviewDecision"."""
    ultimo_por_autor: dict[str, str] = {}
    for review in reviews:
        estado = review.get("state")
        autor = (review.get("user") or {}).get("login")
        if not autor or estado not in ("APPROVED", "CHANGES_REQUESTED"):
            continue
        ultimo_por_autor[autor] = estado  # reviews vem em ordem cronologica

    estados = set(ultimo_por_autor.values())
    if "CHANGES_REQUESTED" in estados:
        return "CHANGES_REQUESTED"
    if "APPROVED" in estados:
        return "APPROVED"
    return "REVIEW_REQUIRED" if reviews else None


def obter_info_pr(owner_repo: str | None, branch: str | None) -> dict | None:
    """PR do GitHub associado a "branch", via API REST publica sem
    autenticacao — so funciona pra repositorio publico. Qualquer falha
    retorna None sem quebrar a geracao do dashboard.

    NAO adicionar suporte a token aqui (nem em _api_github): o dashboard.html
    gerado fica versionado no repositorio e um token embutido ficaria exposto
    em texto puro pra qualquer um com acesso ao arquivo.

    Mesma logica replicada em JS (atualizarPR() em JS) pro botao "Atualizar
    PR" — mantenha as duas em sincronia se mudar uma.
    """
    if not owner_repo or not branch:
        return None

    owner = owner_repo.split("/")[0]
    pulls = _api_github(f"/repos/{owner_repo}/pulls?head={owner}:{branch}&state=all")
    if not pulls:
        return None

    # A API retorna por padrao ordenado por criacao (mais recente primeiro);
    # prefere um PR ainda aberto a um antigo ja fechado da mesma branch.
    pr = next((p for p in pulls if p.get("state") == "open"), pulls[0])

    estado = "MERGED" if pr.get("merged_at") else str(pr.get("state", "")).upper()
    reviews = _api_github(f"/repos/{owner_repo}/pulls/{pr['number']}/reviews") or []

    return {
        "number": pr.get("number"),
        "title": pr.get("title"),
        "url": pr.get("html_url"),
        "state": estado,
        "reviewDecision": _decisao_revisao(reviews),
    }


def coletar_evidencias(feature: Feature, limite: int = 6) -> list[str]:
    """Nomes dos screenshots de falha do spec — sem embutir a imagem no HTML,
    ja que cypress/screenshots e local/gitignored."""
    pasta = SCREENSHOTS_DIR / feature.spec_relativo
    if not pasta.is_dir():
        return []
    return [png.name for png in sorted(pasta.glob("*.png"))[:limite]]


# ---------------------------------------------------------------------------
# HTML
# ---------------------------------------------------------------------------
def _donut_svg(passou: int, falhou: int, pendente: int, tamanho: int = 120) -> str:
    total = passou + falhou + pendente
    raio = tamanho / 2 - 10
    centro = tamanho / 2
    circunferencia = 2 * 3.14159265 * raio

    fatias = [
        ("passed", passou),
        ("failed", falhou),
        ("pending", pendente),
    ]

    partes = []
    offset = 0.0
    for estado, valor in fatias:
        if not valor or not total:
            continue
        fracao = valor / total
        comprimento = fracao * circunferencia
        partes.append(
            f'<circle cx="{centro}" cy="{centro}" r="{raio}" fill="none" '
            f'stroke="{CORES_ESTADO[estado]}" stroke-width="16" '
            f'stroke-dasharray="{comprimento:.2f} {circunferencia:.2f}" '
            f'stroke-dashoffset="{-offset:.2f}" transform="rotate(-90 {centro} {centro})" />'
        )
        offset += comprimento

    pct = (passou / total * 100) if total else 0
    return f'''<svg width="{tamanho}" height="{tamanho}" viewBox="0 0 {tamanho} {tamanho}" class="donut">
    <circle cx="{centro}" cy="{centro}" r="{raio}" fill="none" stroke="#2a2a2a" stroke-width="16" />
    {"".join(partes)}
    <text x="{centro}" y="{centro}" class="donut-label" text-anchor="middle" dominant-baseline="central">{pct:.0f}%</text>
    </svg>'''.replace("{centro}", str(centro))


def _barra_html(feature: Feature) -> str:
    pct = feature.pct_sucesso
    cor = "#2E7D32" if pct == 100 else ("#C62828" if feature.falhou else "#B8860B")
    return f'''<div class="barra-fundo"><div class="barra-preenchida" style="width:{pct:.0f}%;background:{cor}"></div></div>'''


def _cenarios_html(feature: Feature) -> str:
    linhas = []
    for c in feature.cenarios:
        cor = CORES_ESTADO.get(c.estado, "#888")
        rotulo = ROTULO_ESTADO.get(c.estado, c.estado)
        erro_html = ""
        if c.erro:
            mensagem = c.erro if len(c.erro) <= 300 else c.erro[:300] + "…"
            erro_html = f'<div class="erro-msg">{html.escape(mensagem)}</div>'
        linhas.append(
            f'<li data-estado="{c.estado}"><div class="cenario-linha">'
            f'<span class="badge" style="background:{cor}">{rotulo}</span>'
            f'{html.escape(c.titulo)}</div>{erro_html}</li>'
        )
    # Cenarios @skip da mesma feature (ver carregar_pendentes) — nao vem do
    # relatorio, mas aparecem aqui pra que o clique no card "Pendentes" do
    # resumo geral (filtrarStatus('pending')) consiga filtrar/destacar esta
    # feature igual as outras, sem exigir uma secao separada.
    for p in feature.pendentes:
        cor = CORES_ESTADO["pending"]
        rotulo = ROTULO_ESTADO["pending"]
        linhas.append(
            f'<li data-estado="pending"><div class="cenario-linha">'
            f'<span class="badge" style="background:{cor}">{rotulo}</span>'
            f'{html.escape(p.titulo)}</div></li>'
        )
    return "\n".join(linhas)


def _evidencias_html(feature: Feature) -> str:
    evidencias = coletar_evidencias(feature)
    if not evidencias:
        return '<p class="sem-evidencia">Sem evidencia de falha para a execucao mais recente.</p>'
    itens = "".join(f"<li>{html.escape(nome)}</li>" for nome in evidencias)
    return (
        '<p class="evidencias-nota">Screenshots disponiveis localmente em '
        f'<code>cypress/screenshots/{html.escape(feature.spec_relativo)}</code> '
        "(nao versionados no git):</p>"
        f'<ul class="evidencias-lista">{itens}</ul>'
    )


def _feature_card(feature: Feature, indice: int, anterior_features: dict, com_evidencias: bool = True) -> str:
    estados_presentes = {c.estado for c in feature.cenarios}
    if feature.pendentes:
        estados_presentes.add("pending")
    estados = ",".join(sorted(estados_presentes))
    busca_nome = html.escape(_normalizar_busca(feature.nome))
    resumo_cenarios = f"{feature.passou}/{feature.total_com_pendentes} cenarios"
    if feature.pendentes:
        resumo_cenarios += f" ({len(feature.pendentes)} pendentes)"
    return f'''
    <article class="card" id="feature-{indice}" data-estados="{estados}" data-feature="{html.escape(feature.spec_relativo)}" data-busca-nome="{busca_nome}">
      <header class="card-header" onclick="toggle({indice})">
        <div>
          <span class="tag tag-{feature.sistema.lower()}">{feature.sistema}</span>
          <strong>{html.escape(feature.nome)}</strong>
          <span class="spec-path">{html.escape(feature.spec_relativo)}</span>
        </div>
        <div class="card-resumo">
          <span>{resumo_cenarios}</span>
          <span class="duracao">{_formatar_duracao(feature.duracao_ms)}</span>
          {_barra_html(feature)}
          <span class="pct">{feature.pct_sucesso:.0f}%</span>{_delta_feature_html(feature, anterior_features)}
        </div>
      </header>
      <div class="card-body" id="body-{indice}">
        <ul class="lista-cenarios">{_cenarios_html(feature)}</ul>
        {"<h4>Evidencias</h4>" + _evidencias_html(feature) if com_evidencias else ""}
      </div>
    </article>'''


def _ler_snapshot_anterior() -> dict | None:
    """Resumo (json) da execucao anterior, embutido no dashboard.html que
    esta prestes a ser sobrescrito. None se nao houver (primeira geracao,
    versao antiga do script, ou arquivo corrompido)."""
    if not OUTPUT_PATH.is_file():
        return None
    return _extrair_snapshot(OUTPUT_PATH.read_text(encoding="utf-8"))


def _extrair_snapshot(conteudo: str) -> dict | None:
    match = re.search(
        r'<script type="application/json" id="dashboard-snapshot">(.*?)</script>',
        conteudo,
        re.DOTALL,
    )
    if not match:
        return None
    try:
        return json.loads(match.group(1))
    except json.JSONDecodeError:
        return None


def _hash_fonte_dados() -> str:
    """Hash barato (nome + mtime, sem ler conteudo) dos relatorios brutos —
    usado pra distinguir execucao de teste nova de apenas regerar o
    dashboard em cima dos mesmos relatorios (ver "baseline" em montar_html)."""
    if not JSONS_DIR.is_dir():
        return ""
    entradas = sorted(
        f"{p.name}:{p.stat().st_mtime_ns}" for p in JSONS_DIR.glob("*.json")
    )
    return hashlib.sha1("|".join(entradas).encode("utf-8")).hexdigest()


def _resumo_comparavel(snapshot: dict) -> dict:
    """So os campos que _delta_resumo_html/_delta_feature_html usam — evita
    aninhar o snapshot inteiro dentro dele mesmo a cada geracao."""
    return {
        "gerado_em": snapshot.get("gerado_em"),
        "total_cenarios": snapshot.get("total_cenarios"),
        "pct_geral": snapshot.get("pct_geral"),
        "features": {
            spec: {k: v for k, v in f.items() if k in ("passou", "falhou", "total", "pct")}
            for spec, f in snapshot.get("features", {}).items()
        },
    }


def _montar_snapshot(
    features: list[Feature],
    total_cenarios: int,
    total_passou: int,
    total_falhou: int,
    total_pendente: int,
    pct_geral: float,
    gerado_em: str,
    fonte_hash: str,
    baseline: dict | None,
    prs_por_commit: dict,
) -> dict:
    return {
        "gerado_em": gerado_em,
        "total_cenarios": total_cenarios,
        "total_passou": total_passou,
        "total_falhou": total_falhou,
        "total_pendente": total_pendente,
        "pct_geral": round(pct_geral, 1),
        # Tempo de relogio real (v1.5.0+): a visao "Ultima PR" remontada do
        # snapshot nao tem as janelas de execucao para recalcular.
        "tempo_real_ms": tempo_real_ms(features),
        "features": {
            f.spec_relativo: {
                "passou": f.passou,
                "falhou": f.falhou,
                "total": f.total,
                "pct": round(f.pct_sucesso, 1),
                # Nome e cenarios [titulo, estado, duracao_ms, erro]: o botao
                # "Ver ultima PR" de dashboards futuros remonta os cards a
                # partir daqui, sem depender do .jsons local.
                "nome": f.nome,
                "cenarios": [
                    [c.titulo, c.estado, c.duracao_ms, (c.erro or "")[:300] or None]
                    for c in f.cenarios
                ],
            }
            for f in features
        },
        "fonte_hash": fonte_hash,
        "baseline": baseline,
        # Cache commit -> PR do "Antes x Depois" (evita reconsultar a API do
        # GitHub a cada geracao).
        "prs_por_commit": prs_por_commit,
        "versao_script": VERSAO_SCRIPT,
    }


def _delta_resumo_html(atual: dict, anterior: dict | None) -> str:
    """Badge compacto de comparacao com a execucao anterior — seta + pp de
    variacao; detalhe completo so no title (tooltip)."""
    if not anterior:
        return ""

    pct_atual = atual["pct_geral"]
    pct_anterior = anterior.get("pct_geral", 0)
    delta_pct = pct_atual - pct_anterior
    delta_cenarios = atual["total_cenarios"] - anterior.get("total_cenarios", 0)

    if abs(delta_pct) < 0.05 and delta_cenarios == 0:
        seta, classe, texto = "=", "delta-eq", "0%"
    elif delta_pct > 0:
        seta, classe, texto = "▲", "delta-up", f"{delta_pct:.0f}%"
    else:
        seta, classe, texto = "▼", "delta-down", f"{abs(delta_pct):.0f}%"

    sinal_cen = "+" if delta_cenarios >= 0 else ""
    quando = html.escape(str(anterior.get("gerado_em", "execução anterior")))
    tooltip = (
        f"Desde {quando}: {pct_anterior:.0f}% → {pct_atual:.0f}% de sucesso "
        f"({sinal_cen}{delta_cenarios} cenários)"
    )

    return f'<span class="comparacao {classe}" title="{tooltip}">{seta} {texto}</span>'


def _delta_feature_html(feature: Feature, anterior_features: dict) -> str:
    """Indicador discreto (▲/▼) ao lado do % de cada card vs. execucao
    anterior. Vazio se nao havia dado anterior ou diferenca e insignificante."""
    anterior = anterior_features.get(feature.spec_relativo)
    if not anterior:
        return ""
    delta = feature.pct_sucesso - anterior.get("pct", 0)
    if abs(delta) < 0.5:
        return ""
    seta, classe = ("▲", "delta-up") if delta > 0 else ("▼", "delta-down")
    return f'<span class="delta {classe}" title="Era {anterior.get("pct", 0):.0f}% na execução anterior">{seta}{abs(delta):.0f}</span>'


def _opcoes_feature_html(features: list[Feature]) -> str:
    """Options do select de filtro por feature — value e o spec_relativo,
    pra casar com o data-feature gravado no card."""
    opcoes = [
        f'<option value="{html.escape(f.spec_relativo)}">{html.escape(f.sistema)} — {html.escape(f.nome)}</option>'
        for f in features
    ]
    return "\n".join(opcoes)


def _pr_conteudo_html(info: dict | None) -> str:
    """Conteudo interno do badge de PR. Sempre retorna algo renderizavel
    (nunca string vazia): o botao "Atualizar PR" (JS) substitui esse mesmo
    elemento em tempo real e precisa de um estado inicial pra trocar."""
    if not info:
        return '<span class="pr-vazio">Nenhum PR encontrado para esta branch</span>'
    numero = info.get("number")
    titulo = html.escape(info.get("title") or "")
    url = html.escape(info.get("url") or "")
    estado = ROTULO_ESTADO_PR.get(info.get("state"), info.get("state") or "")
    revisao = ROTULO_REVISAO_PR.get(info.get("reviewDecision"), "Sem revisão")
    return (
        f'<a href="{url}" target="_blank" rel="noopener">'
        f"PR #{numero} — {titulo} — {html.escape(estado)} — {html.escape(revisao)}</a>"
    )


# ---------------------------------------------------------------------------
# Botao "Ver ultima PR" — estado do dashboard no fim do PR anterior
# ---------------------------------------------------------------------------
CAMINHO_DASHBOARD_GIT = "cypress/reports/mochawesome/dashboard.html"


def _pr_do_commit(owner_repo: str | None, sha: str, cache: dict) -> dict | None:
    """PR que trouxe o commit (API publica do GitHub, sem token). O commit
    aparece em todo PR que o contem depois (ex.: o seguinte da mesma branch);
    o de menor numero e o que o introduziu."""
    if sha in cache:
        return cache[sha]
    if not owner_repo:
        return None
    pulls = _api_github(f"/repos/{owner_repo}/commits/{sha}/pulls")
    if not isinstance(pulls, list) or not pulls:
        return None  # sem cache: tenta de novo na proxima geracao
    pr = min(pulls, key=lambda p: p.get("number") or 0)
    info = {"number": pr.get("number"), "title": pr.get("title"), "url": pr.get("html_url")}
    cache[sha] = info
    return info


def _data_snapshot(snapshot: dict) -> datetime | None:
    try:
        return datetime.strptime(snapshot.get("gerado_em") or "", "%d/%m/%Y %H:%M").astimezone()
    except ValueError:
        return None


# Branches para onde os PRs da suite sao mesclados. Commit que ja esta numa
# delas pertence a um PR concluido; o que so existe na branch de trabalho e
# do PR em andamento.
BRANCHES_BASE = ("origin/test", "origin/master")


def _ja_mesclado(sha: str) -> bool:
    for base in BRANCHES_BASE:
        try:
            resultado = subprocess.run(
                ["git", "merge-base", "--is-ancestor", sha, base],
                cwd=BASE_DIR, capture_output=True, timeout=5,
            )
        except (FileNotFoundError, subprocess.TimeoutExpired):
            return False
        if resultado.returncode == 0:
            return True
    return False


def carregar_ultima_pr(owner_repo: str | None, cache_prs: dict) -> dict | None:
    """Ultima versao commitada do dashboard.html que ja foi mesclada na
    branch base — o estado em que o PR anterior terminou.

    Decidido so pelo git (sem depender da API do GitHub, cujo limite sem
    token e 60 req/h): nao muda ao rodar a suite e regerar o dashboard varias
    vezes, e avanca sozinho quando o PR atual for mesclado (depois de um
    git fetch). A API so da o numero do PR pro tooltip — opcional.
    Falha silenciosa (sem git): None, e o botao some."""
    log = _git_saida("log", "--format=%H %h", "--", CAMINHO_DASHBOARD_GIT)
    for linha in (log or "").splitlines():
        partes = linha.split()
        if len(partes) != 2:
            continue
        sha, curto = partes
        if not _ja_mesclado(sha):
            continue  # commit do PR em andamento
        snapshot = _extrair_snapshot(_git_saida("show", f"{sha}:./{CAMINHO_DASHBOARD_GIT}") or "")
        if not snapshot or not snapshot.get("features"):
            return None  # dashboard antigo, de antes do snapshot existir
        return {"sha": sha, "curto": curto, "pr": _pr_do_commit(owner_repo, sha, cache_prs), "snapshot": snapshot}
    return None


def _reconstruir_janelas(features: list[Feature], ate: datetime | None) -> None:
    """Snapshots de antes da v1.5.0 nao gravam o tempo real. Localiza no
    .jsons o relatorio de cada cenario pelo (spec, titulo, duracao_ms) — a
    duracao em ms identifica a execucao — e preenche as janelas da feature.
    Se algum cenario nao for encontrado (.jsons limpo, outra maquina), deixa
    todas vazias: o card mostra "—" em vez de um tempo subestimado."""
    origem: dict[tuple[str, str, int], tuple[datetime, datetime]] = {}
    for inicio, fim, spec, _nome, cenarios in _relatorios_brutos():
        if ate and inicio > ate:
            continue
        for c in cenarios:
            chave = (spec, c.titulo, c.duracao_ms)
            if chave not in origem or origem[chave][0] < inicio:
                origem[chave] = (inicio, fim)

    janelas_por_feature = []
    for f in features:
        janelas = set()
        for c in f.cenarios:
            janela = origem.get((f.spec_relativo, c.titulo, c.duracao_ms))
            if janela is None:
                return
            janelas.add(janela)
        janelas_por_feature.append(sorted(janelas))
    for f, janelas in zip(features, janelas_por_feature):
        f.janelas = janelas


def features_da_ultima_pr(marco: dict) -> list[Feature] | None:
    """Features (com cenarios) do dashboard da ultima PR.

    Snapshots a partir da v1.4.0 gravam os cenarios de cada spec. Os mais
    antigos so tem contagens — reconstroi pelo .jsons local (relatorio mais
    recente de cada spec ate a data do snapshot) e so aceita se bater com as
    contagens gravadas; senao None (sem botao, em vez de mostrar dado errado)."""
    snapshot = marco["snapshot"]
    gravadas = snapshot.get("features") or {}

    if all("cenarios" in f for f in gravadas.values()):
        features = [
            Feature(
                spec_relativo=spec,
                sistema=_sistema(spec),
                nome=f.get("nome") or Path(spec).stem,
                executado_em=_data_snapshot(snapshot) or datetime.now().astimezone(),
                cenarios=[Cenario(t, e, duracao_ms=d or 0, erro=erro) for t, e, d, erro in f["cenarios"]],
            )
            for spec, f in gravadas.items()
        ]
        if snapshot.get("tempo_real_ms") is None:
            _reconstruir_janelas(features, _data_snapshot(snapshot))
        return sorted(features, key=lambda f: (f.sistema, f.nome))

    ate = _data_snapshot(snapshot)
    if not ate:
        return None
    features = [f for f in carregar_features(ate=ate, historico=True) if f.spec_relativo in gravadas]
    confere = len(features) == len(gravadas) and all(
        gravadas[f.spec_relativo].get("total") == f.total
        and gravadas[f.spec_relativo].get("falhou") == f.falhou
        for f in features
    )
    return features if confere else None


CSS = """
:root{color-scheme:dark light}
*{box-sizing:border-box}
body{font-family:system-ui,Segoe UI,Arial,sans-serif;margin:0;background:#121212;color:#e8e8e8}
header.topo{padding:24px 32px;border-bottom:1px solid #2a2a2a;display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:16px}
h1{margin:0;font-size:22px}
.gerado-em{color:#999;font-size:13px}
.comparacao{display:inline-flex;align-items:center;gap:5px;padding:8px 16px;border-radius:20px;font-size:13px;font-weight:700;border:1px solid #2a2a2a;background:#1c1c1c;cursor:default;margin-left:auto}
.delta{font-size:10px;font-weight:700;margin-left:5px;vertical-align:middle;cursor:default}
.delta-up{color:#2E7D32}
.delta-down{color:#C62828}
.delta-eq{color:#999}
.resumo{display:flex;gap:32px;padding:24px 32px;flex-wrap:wrap;align-items:center}
.resumo-cards{display:flex;gap:16px;flex-wrap:wrap}
.stat{background:#1c1c1c;border:1px solid #2a2a2a;border-radius:10px;padding:16px 20px;min-width:140px}
.stat .valor{font-size:26px;font-weight:700}
.stat .rotulo{color:#999;font-size:13px}
.stat-clicavel{cursor:pointer;transition:border-color .15s,transform .15s}
.stat-clicavel:hover{border-color:#555;transform:translateY(-1px)}
.stat-clicavel.ativo{border-color:#274D9B;box-shadow:0 0 0 1px #274D9B inset}
.pr-container{display:inline-flex;align-items:center;gap:8px}
.pr-info{display:inline-flex;align-items:center;gap:6px;color:#ccc;font-size:13px;text-decoration:none;background:#1c1c1c;border:1px solid #2a2a2a;border-radius:20px;padding:6px 14px}
.pr-info a{color:inherit;text-decoration:none}
.pr-info a:hover{text-decoration:underline}
.pr-vazio{color:#777;font-style:italic}
.pr-refresh{cursor:pointer;background:#1c1c1c;border:1px solid #2a2a2a;color:#ccc;border-radius:50%;width:30px;height:30px;font-size:15px;line-height:1}
.pr-refresh:hover{border-color:#555}
.pr-refresh:disabled{opacity:.5;cursor:default}
.donuts{display:flex;gap:24px;align-items:center}
.donut-wrap{text-align:center}
.donut-wrap span{display:block;font-size:13px;color:#999;margin-top:4px}
.donut-label{fill:#e8e8e8;font-size:20px;font-weight:700}
main{padding:0 32px 48px}
.card{background:#1a1a1a;border:1px solid #2a2a2a;border-radius:10px;margin-bottom:12px;overflow:hidden}
.card-header{display:flex;justify-content:space-between;align-items:center;padding:14px 18px;cursor:pointer;flex-wrap:wrap;gap:12px}
.card-header:hover{background:#222}
.tag{font-size:11px;font-weight:700;padding:2px 8px;border-radius:20px;margin-right:8px}
.tag-ui{background:#274D9B;color:#fff}
.tag-api{background:#8B5E3C;color:#fff}
.spec-path{color:#777;font-size:12px;margin-left:10px}
.card-resumo{display:flex;align-items:center;gap:10px;font-size:13px;color:#ccc}
.barra-fundo{width:120px;height:8px;background:#2a2a2a;border-radius:4px;overflow:hidden}
.barra-preenchida{height:100%}
.pct{font-weight:700;min-width:38px;text-align:right}
.card-body{display:none;padding:0 18px 18px;border-top:1px solid #2a2a2a}
.card-body.aberto{display:block}
.lista-cenarios{list-style:none;padding:0;margin:14px 0}
.lista-cenarios li{padding:6px 8px;font-size:14px;border-radius:6px}
.lista-cenarios li.destaque{background:rgba(39,77,155,.18);outline:1px solid #274D9B}
.cenario-linha{display:flex;align-items:center;gap:10px}
.erro-msg{margin:6px 0 2px 66px;padding:6px 10px;font-size:12px;font-family:Consolas,Menlo,monospace;color:#e29a9a;background:rgba(198,40,40,.12);border-left:2px solid #C62828;border-radius:4px;white-space:pre-wrap;word-break:break-word}
.badge{font-size:11px;font-weight:700;color:#fff;padding:2px 8px;border-radius:20px;min-width:56px;text-align:center}
.duracao{color:#999;font-size:12px;min-width:44px}
.evidencias-nota{font-size:12px;color:#999;margin:8px 0 4px}
.evidencias-nota code{background:#2a2a2a;padding:1px 6px;border-radius:4px}
.evidencias-lista{list-style:none;padding:0;margin:0 0 8px;font-size:12px;color:#ccc}
.evidencias-lista li{padding:2px 0}
.sem-evidencia{color:#666;font-size:13px;font-style:italic}
.filtros{padding:0 32px 16px;display:flex;gap:10px;align-items:center;flex-wrap:wrap}
.filtros button{background:#1c1c1c;border:1px solid #2a2a2a;color:#ccc;padding:8px 16px;border-radius:20px;cursor:pointer;font-size:13px}
.filtros button.ativo{background:#274D9B;border-color:#274D9B;color:#fff}
.filtros select{background:#1c1c1c;border:1px solid #2a2a2a;color:#ccc;padding:8px 14px;border-radius:20px;cursor:pointer;font-size:13px;max-width:280px}
.filtros select.ativo{border-color:#274D9B;color:#fff}
.busca-wrap{position:relative}
.busca-wrap input{background:#1c1c1c;border:1px solid #2a2a2a;color:#e8e8e8;padding:8px 14px 8px 32px;border-radius:20px;font-size:13px;width:220px}
.busca-wrap input:focus{outline:none;border-color:#274D9B}
.busca-wrap input.ativo{border-color:#274D9B}
.busca-wrap::before{content:"🔍";position:absolute;left:12px;top:50%;transform:translateY(-50%);font-size:12px;opacity:.6;pointer-events:none}
.sem-resultado{color:#777;font-size:14px;padding:24px 0;text-align:center;font-style:italic}
.rodape{padding:20px 32px 32px;color:#666;font-size:11px}
.modo-antes .comparacao,.modo-antes .delta{visibility:hidden}
@media (prefers-color-scheme: light){
  body{background:#f5f5f5;color:#222}
  header.topo,.stat,.card,.filtros button,.filtros select,.busca-wrap input,.pr-info,.pr-refresh,.comparacao{background:#fff;border-color:#ddd}
  .busca-wrap input{color:#222}
  .card-header:hover{background:#f0f0f0}
  .donut-label{fill:#222}
  .pr-info{color:#333}
}
"""

JS = """
var filtroSistema = 'todos';
var filtroStatus = 'todos';
var filtroFeature = 'todos';
var filtroBusca = '';

function toggle(i){
  document.getElementById('body-' + i).classList.toggle('aberto');
}

function filtrar(sistema){
  filtroSistema = sistema;
  document.querySelectorAll('.filtros button[data-filtro]').forEach(function(b){
    b.classList.toggle('ativo', b.dataset.filtro === sistema);
  });
  aplicarFiltros();
}

function filtrarStatus(status){
  filtroStatus = (filtroStatus === status) ? 'todos' : status;
  document.querySelectorAll('.stat-clicavel').forEach(function(s){
    s.classList.toggle('ativo', s.dataset.status === filtroStatus);
  });
  aplicarFiltros();
}

function filtrarFeature(spec){
  filtroFeature = spec || 'todos';
  var select = document.getElementById('filtro-feature');
  select.classList.toggle('ativo', filtroFeature !== 'todos');
  aplicarFiltros();
}

// Remove acentuacao pra "designacao" achar "Designação" e vice-versa —
// pesquisa nao deveria depender do usuario digitar o acento certo.
function normalizarBusca(texto){
  return (texto || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().trim();
}

function buscarFeature(texto){
  filtroBusca = normalizarBusca(texto);
  document.getElementById('busca-feature').classList.toggle('ativo', filtroBusca !== '');
  aplicarFiltros();
}

// Botao Atual/Ultima PR: alterna entre a visao atual e a do fim da PR
// anterior (as duas ja vem prontas no HTML). O rotulo mostra a visao que
// esta NA TELA. Filtros ativos continuam valendo.
function alternarVisao(){
  var antes = document.body.classList.toggle('modo-antes');
  document.querySelectorAll('.visao').forEach(function(v){
    v.hidden = (v.dataset.visao === 'antes') !== antes;
  });
  var btn = document.getElementById('btn-visao');
  btn.textContent = antes ? btn.dataset.rotuloAntes : btn.dataset.rotuloAtual;
  btn.classList.toggle('ativo', antes);
  aplicarFiltros();
}

function aplicarFiltros(){
  var algumVisivel = false;
  // So os cards da visao visivel (atual ou ultima PR) contam pro filtro.
  document.querySelectorAll('main .visao:not([hidden]) .card').forEach(function(card){
    var tagOk = filtroSistema === 'todos' || card.querySelector('.tag').textContent === filtroSistema;
    var estados = (card.dataset.estados || '').split(',');
    var statusOk = filtroStatus === 'todos' || estados.indexOf(filtroStatus) !== -1;
    var featureOk = filtroFeature === 'todos' || card.dataset.feature === filtroFeature;
    var buscaOk = filtroBusca === '' ||
      (card.dataset.buscaNome || '').indexOf(filtroBusca) !== -1 ||
      (card.dataset.feature || '').toLowerCase().indexOf(filtroBusca) !== -1;
    var mostra = tagOk && statusOk && featureOk && buscaOk;
    card.style.display = mostra ? '' : 'none';
    if (mostra) algumVisivel = true;

    var indice = card.id.replace('feature-', '');
    var corpo = document.getElementById('body-' + indice);
    if (mostra && (filtroStatus !== 'todos' || filtroFeature !== 'todos' || filtroBusca !== '')) {
      corpo.classList.add('aberto');
    }
    corpo.querySelectorAll('li[data-estado]').forEach(function(li){
      li.classList.toggle('destaque', filtroStatus !== 'todos' && li.dataset.estado === filtroStatus);
    });
  });

  var aviso = document.getElementById('sem-resultado');
  if (aviso) aviso.style.display = algumVisivel ? 'none' : '';
}

function escapeHtml(texto){
  var div = document.createElement('div');
  div.textContent = texto == null ? '' : texto;
  return div.innerHTML;
}

// Mesma logica de obter_info_pr()/_decisao_revisao() do script Python,
// reescrita em JS pra rodar ao vivo no navegador quando o botao "Atualizar
// PR" e clicado (a API do GitHub libera CORS pra leitura publica).
function atualizarPR(){
  if (!PR_OWNER_REPO || !PR_BRANCH) return;
  var btn = document.getElementById('pr-refresh-btn');
  var badge = document.getElementById('pr-badge');
  var owner = PR_OWNER_REPO.split('/')[0];
  btn.disabled = true;
  btn.textContent = '⏳';

  fetch('https://api.github.com/repos/' + PR_OWNER_REPO + '/pulls?head=' + owner + ':' + PR_BRANCH + '&state=all', {
    headers: {'Accept': 'application/vnd.github+json'}
  })
  .then(function(r){ return r.json(); })
  .then(function(pulls){
    if (!pulls || !pulls.length) {
      badge.innerHTML = '<span class="pr-vazio">Nenhum PR encontrado para esta branch</span>';
      return null;
    }
    var pr = pulls.filter(function(p){ return p.state === 'open'; })[0] || pulls[0];
    return fetch('https://api.github.com/repos/' + PR_OWNER_REPO + '/pulls/' + pr.number + '/reviews', {
      headers: {'Accept': 'application/vnd.github+json'}
    })
    .then(function(r){ return r.json(); })
    .then(function(reviews){
      reviews = reviews || [];
      var estado = pr.merged_at ? 'Mesclado' : (pr.state === 'open' ? 'Aberto' : 'Fechado');

      var ultimoPorAutor = {};
      reviews.forEach(function(rv){
        if (rv.state === 'APPROVED' || rv.state === 'CHANGES_REQUESTED') {
          ultimoPorAutor[rv.user.login] = rv.state;
        }
      });
      var estadosRevisao = Object.keys(ultimoPorAutor).map(function(k){ return ultimoPorAutor[k]; });
      var revisao = 'Sem revisão';
      if (estadosRevisao.indexOf('CHANGES_REQUESTED') !== -1) revisao = 'Alterações solicitadas';
      else if (estadosRevisao.indexOf('APPROVED') !== -1) revisao = 'Aprovado';
      else if (reviews.length) revisao = 'Revisão pendente';

      badge.innerHTML = '<a href="' + escapeHtml(pr.html_url) + '" target="_blank" rel="noopener">PR #'
        + pr.number + ' — ' + escapeHtml(pr.title) + ' — ' + estado + ' — ' + revisao + '</a>';
    });
  })
  .catch(function(){
    badge.innerHTML = '<span class="pr-vazio">Erro ao consultar a API do GitHub</span>';
  })
  .finally(function(){
    btn.disabled = false;
    btn.textContent = '↻';
  });
}
"""

# Marca de proveniencia impressa no console do navegador (F12) ao abrir a
# pagina -- nao aparece na tela pra quem so olha o dashboard, mas fica
# visivel pra quem abre o DevTools ou inspeciona a pagina. ID fixo (sem
# nome/e-mail pessoal), o mesmo em todos os dashboards gerados a partir da
# implementacao original (dash_prinia e os demais projetos que a usam como
# referencia) -- serve pra provar que vieram da mesma origem, nunca mudar
# entre projetos/geracoes.
ID_PROVENIENCIA = "86d24a45-0b0a-4f6f-9e16-d8ab545d7dbe"


def _js_assinatura(titulo: str) -> str:
    titulo_js = json.dumps(titulo)
    return f"""
(function(){{
  var linha1 = '[ QA ] ' + {titulo_js};
  var traco = '\\u2500'.repeat(Math.max(linha1.length, 24));
  console.log(
    '%c' + linha1 + '\\n' + traco + '\\n%cAssinatura de origem: {ID_PROVENIENCIA}',
    'font-weight:600;color:inherit',
    'font-size:11px;color:#888'
  );
}})();
"""


def _tempo_total_html(features: list[Feature], tempo_gravado_ms: int | None = None) -> str:
    """Card "Tempo total" com o tempo de relogio das rodadas. A visao "Ultima
    PR" remontada de snapshot nao tem janelas: usa o valor gravado nele, ou
    "—" em snapshots de antes da v1.5.0 (nao mostra a soma como se fosse
    tempo real)."""
    soma_ms = sum(f.duracao_ms for f in features)
    rodadas = _rodadas(features)
    real_ms = tempo_real_ms(features) if rodadas else tempo_gravado_ms
    if real_ms is None:
        valor = "—"
        dica = "Tempo de relógio não registrado neste snapshot."
    else:
        valor = _formatar_duracao(real_ms)
        if rodadas:
            periodo = ", ".join(
                f"{i.astimezone():%d/%m %H:%M}–{f.astimezone():%H:%M}" for i, f in rodadas
            )
            dica = (
                f"Tempo de relógio das {len(rodadas)} rodada(s) que geraram os resultados exibidos "
                f"({periodo}), sem o intervalo ocioso entre elas."
            )
        else:
            dica = "Tempo de relógio das rodadas que geraram os resultados exibidos."
    dica += f" Soma das durações dos cenários: {_formatar_duracao(soma_ms)}."
    return (
        f'<div class="stat" title="{html.escape(dica)}"><div class="valor">{valor}</div>'
        f'<div class="rotulo">Tempo total</div></div>'
    )


def _resumo_html(
    features: list[Feature], pendentes_skip: list[CenarioPendente], tempo_gravado_ms: int | None = None
) -> str:
    """Donuts + cards de totais — usado pela visao atual e pela da ultima PR."""
    ui = [f for f in features if f.sistema == "UI"]
    api = [f for f in features if f.sistema == "API"]
    total_cenarios = sum(f.total for f in features)
    total_passou = sum(f.passou for f in features)
    total_falhou = sum(f.falhou for f in features)
    total_pendente = sum(f.pendente for f in features)
    total_pendentes_skip = len(pendentes_skip)
    ui_pendentes_skip = sum(1 for p in pendentes_skip if _sistema(p.spec_relativo) == "UI")
    api_pendentes_skip = total_pendentes_skip - ui_pendentes_skip
    total_com_pendentes = total_cenarios + total_pendentes_skip
    pct_geral = (total_passou / total_com_pendentes * 100) if total_com_pendentes else 0

    return f'''<section class="resumo">
  <div class="donuts">
    <div class="donut-wrap">{_donut_svg(total_passou, total_falhou, total_pendente + total_pendentes_skip)}<span>Geral</span></div>
    <div class="donut-wrap">{_donut_svg(sum(f.passou for f in ui), sum(f.falhou for f in ui), sum(f.pendente for f in ui) + ui_pendentes_skip)}<span>UI</span></div>
    <div class="donut-wrap">{_donut_svg(sum(f.passou for f in api), sum(f.falhou for f in api), sum(f.pendente for f in api) + api_pendentes_skip)}<span>API</span></div>
  </div>
  <div class="resumo-cards">
    <div class="stat"><div class="valor">{pct_geral:.0f}%</div><div class="rotulo">Sucesso geral</div></div>
    <div class="stat"><div class="valor">{total_cenarios}</div><div class="rotulo">Cenarios executados</div></div>
    <div class="stat stat-clicavel" data-status="passed" onclick="filtrarStatus('passed')"><div class="valor">{total_passou}</div><div class="rotulo">Passaram</div></div>
    <div class="stat stat-clicavel" data-status="failed" onclick="filtrarStatus('failed')"><div class="valor">{total_falhou}</div><div class="rotulo">Falharam</div></div>
    <div class="stat stat-clicavel stat-pendente" data-status="pending" onclick="filtrarStatus('pending')" title="Cenários tagueados @skip — não entram na execução, mas aparecem nos cards das features abaixo"><div class="valor">{total_pendentes_skip}</div><div class="rotulo">Pendentes</div></div>
    {_tempo_total_html(features, tempo_gravado_ms)}
  </div>
</section>'''


def montar_html(features: list[Feature]) -> str:
    config = carregar_config()
    titulo = config["titulo"]

    total_cenarios = sum(f.total for f in features)
    total_passou = sum(f.passou for f in features)
    total_falhou = sum(f.falhou for f in features)
    total_pendente = sum(f.pendente for f in features)

    ui =[f for f in features if f.sistema == "UI"]
    api = [f for f in features if f.sistema == "API"]

    # Cenarios @skip contam no denominador do "% de sucesso" (geral, por
    # sistema e por feature) e aparecem como fatia propria no donut — senao
    # uma feature com metade dos cenarios em @skip apareceria como 100% de
    # sucesso, escondendo a divida de testes que ainda nao rodam.
    pendentes_skip = carregar_pendentes() if config.get("contar_skip_como_pendente") else []
    total_pendentes_skip = len(pendentes_skip)
    pendentes_por_spec: dict[str, list[CenarioPendente]] = {}
    for p in pendentes_skip:
        pendentes_por_spec.setdefault(p.spec_relativo, []).append(p)
    for f in features:
        f.pendentes = pendentes_por_spec.get(f.spec_relativo, [])

    total_com_pendentes = total_cenarios + total_pendentes_skip
    pct_geral = (total_passou / total_com_pendentes * 100) if total_com_pendentes else 0

    anterior = _ler_snapshot_anterior()
    hash_atual = _hash_fonte_dados()

    # So avanca a base de comparacao quando os relatorios mudaram de verdade —
    # regenerar sem rodar teste novo reutiliza a MESMA baseline de antes.
    if anterior and anterior.get("fonte_hash") == hash_atual:
        baseline = anterior.get("baseline")
    elif anterior:
        baseline = _resumo_comparavel(anterior)
    else:
        baseline = None

    baseline_features = (baseline or {}).get("features", {})
    cards_html = "\n".join(_feature_card(f, i, baseline_features) for i, f in enumerate(features))
    gerado_em = datetime.now().strftime("%d/%m/%Y %H:%M")

    owner_repo = _owner_repo_github()
    branch = _git_saida("branch", "--show-current")
    info_pr = obter_info_pr(owner_repo, branch)

    prs_por_commit = dict((anterior or {}).get("prs_por_commit") or {})
    ultima_pr = carregar_ultima_pr(owner_repo, prs_por_commit)
    features_antes = features_da_ultima_pr(ultima_pr) if ultima_pr else None

    snapshot_atual = _montar_snapshot(
        features, total_cenarios, total_passou, total_falhou, total_pendente, pct_geral, gerado_em,
        fonte_hash=hash_atual, baseline=baseline, prs_por_commit=prs_por_commit,
    )

    # Visao "ultima PR": mesmo layout (resumo + cards), escondida ate o
    # clique no botao. Indices dos cards a partir de 1000 pra nao colidir
    # com os ids feature-N/body-N da visao atual.
    resumo_antes_html = cards_antes_html = botao_visao_html = ""
    if features_antes:
        numero_antes = (ultima_pr["pr"] or {}).get("number")
        origem_antes = f"da PR #{numero_antes}" if numero_antes else f"do commit {ultima_pr['curto']}"
        resumo_antes_html = _resumo_html(features_antes, [], ultima_pr["snapshot"].get("tempo_real_ms"))
        cards_antes_html = "\n".join(
            _feature_card(f, 1000 + i, {}, com_evidencias=False) for i, f in enumerate(features_antes)
        )
        gerado_antes = html.escape(ultima_pr["snapshot"].get("gerado_em") or "?")
        botao_visao_html = (
            f'<button id="btn-visao" onclick="alternarVisao()" '
            f'data-rotulo-antes="↻ Última PR" data-rotulo-atual="↻ Atual" '
            f'title="Alterna entre o resultado atual e o {html.escape(origem_antes)} (gerado em {gerado_antes})">'
            f"↻ Atual</button>"
        )
    # </script> dentro do json quebraria a tag em volta — escapa por seguranca
    # (titulos de feature/PR nao deveriam ter isso, mas nao custa garantir).
    snapshot_json = json.dumps(snapshot_atual, ensure_ascii=False).replace("</", "<\\/")

    delta_resumo_html = _delta_resumo_html(snapshot_atual, baseline)

    pr_conteudo = _pr_conteudo_html(info_pr)
    # </script> dentro de um valor JSON quebraria o <script> em volta — escapa
    # a barra por seguranca (nomes de repo/branch nunca deveriam ter isso).
    pr_owner_repo_js = json.dumps(owner_repo).replace("</", "<\\/")
    pr_branch_js = json.dumps(branch).replace("</", "<\\/")

    pr_html = f'''<div class="pr-container">
    <span id="pr-badge" class="pr-info">{pr_conteudo}</span>
    <button id="pr-refresh-btn" class="pr-refresh" onclick="atualizarPR()" title="Consultar API do GitHub agora">↻</button>
  </div>''' if owner_repo and branch else ""

    return f"""<!doctype html>
<html lang="pt-br">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>{html.escape(titulo)}</title>
<style>{CSS}</style>
</head>
<body>
<header class="topo">
  <div>
    <h1>{html.escape(titulo)}</h1>
    <span class="gerado-em">Gerado em {gerado_em} - {len(features)} features ({len(ui)} UI / {len(api)} API)</span>
  </div>
  {pr_html}
</header>

<div class="visao" data-visao="atual">
{_resumo_html(features, pendentes_skip)}
</div>
<div class="visao" data-visao="antes" hidden>
{resumo_antes_html}
</div>

<div class="filtros">
  <button data-filtro="todos" class="ativo" onclick="filtrar('todos')">Todas ({len(features)})</button>
  <button data-filtro="UI" onclick="filtrar('UI')">UI ({len(ui)})</button>
  <button data-filtro="API" onclick="filtrar('API')">API ({len(api)})</button>
  <select id="filtro-feature" onchange="filtrarFeature(this.value)">
    <option value="todos">Todas as features</option>
    {_opcoes_feature_html(features)}
  </select>
  <span class="busca-wrap">
    <input type="search" id="busca-feature" placeholder="Buscar feature..." oninput="buscarFeature(this.value)">
  </span>
  {botao_visao_html}
  {delta_resumo_html}
</div>

<main>
<div class="visao" data-visao="atual">
{cards_html}
</div>
<div class="visao" data-visao="antes" hidden>
{cards_antes_html}
</div>
<p id="sem-resultado" class="sem-resultado" style="display:none">Nenhuma feature encontrada para os filtros atuais.</p>
</main>

<div class="rodape">Gerado por scripts/gerar_dashboard_html.py v{VERSAO_SCRIPT} - execucao 100% local, nao roda no CI/CD</div>

<script type="application/json" id="dashboard-snapshot">{snapshot_json}</script>

<script>
var PR_OWNER_REPO = {pr_owner_repo_js};
var PR_BRANCH = {pr_branch_js};
{JS}
{_js_assinatura(titulo)}
</script>
</body>
</html>"""


def main() -> None:
    if not JSONS_DIR.is_dir() or not any(JSONS_DIR.glob("*.json")):
        raise SystemExit(
            f"Nenhum relatorio encontrado em {JSONS_DIR}. Rode a suite "
            f'(ex.: "npm run cy:run") antes de gerar o dashboard.'
        )

    features = carregar_features()
    if not features:
        raise SystemExit("Os relatorios encontrados nao tem cenarios executados.")

    OUTPUT_PATH.parent.mkdir(parents=True, exist_ok=True)
    OUTPUT_PATH.write_text(montar_html(features), encoding="utf-8")

    print(f"Dashboard gerado em: {OUTPUT_PATH}")
    print(f"{len(features)} features processadas.")


if __name__ == "__main__":
    main()
