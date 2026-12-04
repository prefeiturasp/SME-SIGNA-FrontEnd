// Envia ao Sorry Cypress o resultado já gravado em allure-results.
// Uso: node scripts/enviar_sorry_cypress.js <ciBuildId> iniciar
//      node scripts/enviar_sorry_cypress.js <ciBuildId> [código de saída do Cypress]
//
// "iniciar" roda antes do "cypress run" e cria a build vazia: o dashboard mede a
// duração da criação da build ao último envio. A segunda chamada, depois dos
// testes, envia os resultados. Sem "iniciar" o envio funciona, com duração ~0.
//
// Nunca altera o resultado da esteira: qualquer problema vira aviso no console e
// o script sai com 0.
// Não lê nem envia a configuração do Cypress. Das falhas, vai só a primeira
// linha da mensagem, com os valores do .env e números longos mascarados, porque
// o dashboard abre sem login.
const fs = require("fs");
const os = require("os");
const path = require("path");

const RAIZ = process.cwd();
const PROJETO = "SME-SIGNA";
const LIMITE_REQUISICAO_MS = 10000;
const LIMITE_TOTAL_MS = 90000;
const TENTATIVAS_PRIMEIRO_SPEC = 10;

function encerrar(mensagem) {
  console.log(`[Sorry Cypress] ${mensagem}`);
  process.exit(0);
}

function lerEnv() {
  const arquivo = path.join(RAIZ, ".env");
  return fs.existsSync(arquivo) ? require("dotenv").parse(fs.readFileSync(arquivo)) : {};
}

function criarMascara(env) {
  const segredos = Object.values(env)
    .filter((valor) => valor.length >= 4)
    .sort((a, b) => b.length - a.length);
  return (texto) =>
    segredos
      .reduce((t, segredo) => t.split(segredo).join("***"), texto)
      .replace(/\b(bearer|basic)\s+\S+/gi, "$1 ***")
      .replace(/\beyJ[\w-]+(\.[\w-]+)*/g, "***")
      .replace(/[^\s@"'<>]+@[^\s@"'<>]+/g, "***")
      .replace(/\d[\d.\-/]{4,}\d/g, "***");
}

function decodificar(texto) {
  return texto
    .replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, "$1")
    .replace(/&#x([\da-f]+);/gi, (_, n) => String.fromCodePoint(parseInt(n, 16)))
    .replace(/&#(\d+);/g, (_, n) => String.fromCodePoint(Number(n)))
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&apos;/g, "'")
    .replace(/&amp;/g, "&");
}

const atributo = (tag, nome) => (tag.match(new RegExp(`\\s${nome}=['"]([^'"]*)['"]`)) || [])[1];
const conteudo = (xml, tag) =>
  decodificar((xml.match(new RegExp(`<${tag}>([\\s\\S]*?)</${tag}>`)) || [])[1] || "").trim();

function lerSuite(xml) {
  if (!/<ns2:test-suite\s/.test(xml)) throw new Error("XML do Allure em formato inesperado");

  const casos = [...xml.matchAll(/(<test-case\s[^>]*>)([\s\S]*?)<\/test-case>/g)].map((m) => {
    const inicio = Number(atributo(m[1], "start"));
    return {
      nome: conteudo(m[2], "name"),
      status: atributo(m[1], "status"),
      inicio,
      fim: Number(atributo(m[1], "stop")) || inicio,
      erro: conteudo(m[2], "message"),
    };
  });

  const concluido = (c) => ["passed", "failed", "broken", "skipped", "pending"].includes(c.status);
  return {
    nome: conteudo(xml.slice(0, xml.indexOf("<test-cases")), "name"),
    // Tentativa interrompida que teve outra depois (retry) não conta como cenário.
    casos: casos.filter(
      (c, i) => concluido(c) || !casos.slice(i + 1).some((outro) => outro.nome === c.nome)
    ),
  };
}

// O Allure não grava o caminho do .feature: ele é achado pelo título da Funcionalidade.
function listarFeatures(pasta) {
  return fs.readdirSync(pasta, { withFileTypes: true }).flatMap((item) => {
    const caminho = path.join(pasta, item.name);
    if (item.isDirectory()) return listarFeatures(caminho);
    if (!item.name.endsWith(".feature")) return [];
    const titulo = fs
      .readFileSync(caminho, "utf8")
      .match(/^\s*(?:Funcionalidade|Feature):\s*(.+?)\s*$/m);
    return titulo
      ? [{ titulo: titulo[1], spec: path.relative(RAIZ, caminho).split(path.sep).join("/") }]
      : [];
  });
}

function estado(status) {
  if (status === "passed") return "passed";
  return status === "skipped" || status === "pending" ? "pending" : "failed";
}

function montarSpecs(codigoSaida) {
  const pasta = path.join(RAIZ, "allure-results");
  const arquivos = fs.existsSync(pasta)
    ? fs.readdirSync(pasta).filter((nome) => nome.endsWith("-testsuite.xml"))
    : [];
  // Do título mais longo para o mais curto: um pode ser o começo do outro.
  const features = listarFeatures(path.join(RAIZ, "cypress", "e2e")).sort(
    (a, b) => b.titulo.length - a.titulo.length
  );

  const specs = new Map();
  for (const arquivo of arquivos) {
    const suite = lerSuite(fs.readFileSync(path.join(pasta, arquivo), "utf8"));
    // Com "Regra", o nome da suíte é "<Funcionalidade> <Regra>".
    const feature = features.find(
      ({ titulo }) => suite.nome === titulo || suite.nome.startsWith(`${titulo} `)
    );
    const spec = feature ? feature.spec : `sem-feature/${suite.nome || "erro-fora-de-cenario"}`;
    const casos = suite.casos.map((c) => ({ ...c, titulo: [suite.nome, c.nome].filter(Boolean) }));
    specs.set(spec, [...(specs.get(spec) || []), ...casos]);
  }

  // Se o Cypress falhou sem registrar falha no Allure (ex.: nem chegou a abrir),
  // o build não pode aparecer verde no dashboard.
  const houveFalha = [...specs.values()].flat().some((c) => estado(c.status) === "failed");
  if (codigoSaida !== 0 && !houveFalha) {
    const agora = Date.now();
    specs.set("execucao-cypress", [
      {
        titulo: ["Execução do Cypress"],
        status: "broken",
        inicio: agora,
        fim: agora,
        erro: `O Cypress saiu com código ${codigoSaida} sem falha no Allure. Ver o console do Jenkins.`,
      },
    ]);
  }
  return specs;
}

function montarResultado(casos, mascarar) {
  const iso = (ms) => new Date(ms).toISOString();
  const inicio = Math.min(...casos.map((c) => c.inicio));
  const fim = Math.max(...casos.map((c) => c.fim));
  const total = (tipo) => casos.filter((c) => estado(c.status) === tipo).length;
  const stats = {
    suites: 1,
    tests: casos.length,
    passes: total("passed"),
    pending: total("pending"),
    skipped: 0,
    failures: total("failed"),
    wallClockStartedAt: iso(inicio),
    wallClockEndedAt: iso(fim),
    wallClockDuration: fim - inicio,
  };

  return {
    stats,
    reporterStats: {
      suites: stats.suites,
      tests: stats.tests,
      passes: stats.passes,
      pending: stats.pending,
      failures: stats.failures,
      start: stats.wallClockStartedAt,
      end: stats.wallClockEndedAt,
      duration: stats.wallClockDuration,
    },
    exception: null,
    video: false,
    screenshots: [],
    hasCoverage: false,
    tests: casos.map((c, i) => {
      const falhou = estado(c.status) === "failed";
      const mensagem = falhou
        ? mascarar((c.erro || "Cenário interrompido sem mensagem de erro").split("\n")[0]).slice(0, 300)
        : null;
      return {
        clientId: `r${i}`,
        state: estado(c.status),
        displayError: mensagem,
        attempts: [
          {
            state: estado(c.status),
            error: falhou ? { name: "Error", message: mensagem, stack: "", codeFrame: null } : null,
            wallClockStartedAt: iso(c.inicio),
            wallClockDuration: c.fim - c.inicio,
            videoTimestamp: 0,
          },
        ],
      };
    }),
  };
}

async function principal() {
  const ciBuildId = process.argv[2];
  if (!ciBuildId) return encerrar("não enviado: faltou informar o id do build.");

  const env = lerEnv();
  const servidor = (
    process.env.CURRENTS_API_URL ||
    env.CURRENTS_API_URL ||
    "http://10.50.1.202:1234"
  ).replace(/\/+$/, "");
  const iniciando = process.argv[3] === "iniciar";
  const specs = iniciando ? new Map() : montarSpecs(Number(process.argv[3] || 0));
  if (!iniciando && specs.size === 0) return encerrar("não enviado: nenhum resultado em allure-results.");

  const chamar = async (rota, corpo) => {
    const resposta = await fetch(`${servidor}${rota}`, {
      method: "POST",
      headers: { "Content-Type": "application/json", "x-cypress-version": "14.5.2" },
      body: JSON.stringify(corpo),
      signal: AbortSignal.timeout(LIMITE_REQUISICAO_MS),
    });
    if (!resposta.ok) throw new Error(`HTTP ${resposta.status} em ${rota.split("/").pop()}`);
    return resposta.json().catch(() => ({}));
  };

  const platform = {
    osName: os.platform(),
    osVersion: os.release(),
    browserName: process.env.CI ? "Chrome" : "Local",
    browserVersion: "",
  };
  const run = await chamar("/runs", {
    ci: { params: {}, provider: null },
    ciBuildId,
    projectId: PROJETO,
    recordKey: process.env.CURRENTS_RECORD_KEY || env.CURRENTS_RECORD_KEY || "somekey",
    specs: [...specs.keys()],
    // Grupo próprio e vazio: o servidor não aceita specs novos em grupo já usado
    // e contaria em dobro se o nome se repetisse.
    ...(iniciando ? { group: `${ciBuildId}-inicio` } : {}),
    commit: { sha: "", branch: "", message: "", authorName: "", authorEmail: "", remoteOrigin: "" },
    platform,
    parallel: false,
    specPattern: [],
    tags: [],
    testingType: "e2e",
  });

  if (iniciando) return encerrar(`build ${ciBuildId} iniciada. ${run.runUrl || ""}`);

  const pedirSpec = () =>
    chamar(`/runs/${run.runId}/instances`, {
      runId: run.runId,
      groupId: run.groupId,
      machineId: run.machineId,
      platform,
    });

  const mascarar = criarMascara(env);
  let enviados = 0;
  for (let i = 0; i < specs.size; i++) {
    let instancia = await pedirSpec();
    // O servidor responde antes de terminar de gravar os specs na build iniciada.
    for (let n = 1; i === 0 && !instancia.spec && n < TENTATIVAS_PRIMEIRO_SPEC; n++) {
      await new Promise((continuar) => setTimeout(continuar, 300));
      instancia = await pedirSpec();
    }
    if (!instancia.spec || !instancia.instanceId) break;
    const casos = specs.get(instancia.spec);
    if (!casos) throw new Error(`spec desconhecido devolvido pelo servidor: ${instancia.spec}`);

    await chamar(`/instances/${instancia.instanceId}/tests`, {
      config: { video: false },
      tests: casos.map((c, n) => ({ clientId: `r${n}`, title: c.titulo, body: "" })),
      hooks: [],
    });
    await chamar(`/instances/${instancia.instanceId}/results`, montarResultado(casos, mascarar));
    enviados++;
  }

  const cenarios = [...specs.values()].flat().length;
  encerrar(
    enviados === specs.size
      ? `build ${ciBuildId} enviado: ${enviados} specs, ${cenarios} cenários. ${run.runUrl || ""}`
      : `envio incompleto: ${enviados} de ${specs.size} specs (o id ${ciBuildId} já foi usado?).`
  );
}

setTimeout(() => encerrar("envio interrompido: tempo limite atingido."), LIMITE_TOTAL_MS).unref();
principal().catch((erro) =>
  encerrar(
    `não enviado por completo: ${(erro.cause && erro.cause.code) || erro.message}. ` +
      "Testes e Allure não são afetados."
  )
);
