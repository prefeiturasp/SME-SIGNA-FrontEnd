import type { ArtigoUnidade, OpcoesFiltroUnidades } from "@/types/gestao";

/** DRE como vem de `GET /unidades?tipo=DRE` (EOL). */
export interface DreEol {
  codigoDRE: string;
  nomeDRE: string;
  siglaDRE: string;
}

/** UE como vem de `GET /unidades?tipo=UE&dre=...` (EOL). */
export interface UeEol {
  codigoEscola: string;
  nomeEscola: string;
  siglaTipoEscola: string;
}

/** Valores do formulário de unidade que dá para tirar do EOL. */
export interface DadosUnidadeEol {
  nome: string;
  dre: string;
  tipo_ue: string;
  codigo_ue: string;
  artigo: ArtigoUnidade;
}

// Mesma regra do backend (`apps/gestao/services/unidade_service.py`): estes
// tipos levam "na" ("na EMEF"); os demais, "no" ("no CEI").
const TIPOS_FEMININOS = new Set(["EMEF", "EMEFM", "EMEI", "EMEBS", "ESCOLA", "DRE", "DIRETORIA"]);

const semEspacosRepetidos = (texto: string) => texto.trim().replaceAll(/\s+/g, " ");

export const normalizarTexto = (texto: string) =>
  semEspacosRepetidos(texto)
    .normalize("NFD")
    .replaceAll(/[̀-ͯ]/g, "")
    .toLowerCase();

/**
 * O EOL escreve em caixa alta e sem acento ("DIRETORIA REGIONAL DE EDUCACAO
 * BUTANTA"). Se já houver um valor cadastrado equivalente ("Diretoria Regional
 * de Educação Butantã"), usa o cadastrado, para não duplicar opções no filtro.
 */
export const valorCadastradoEquivalente = (valorEol: string, cadastrados: string[] = []) => {
  const alvo = normalizarTexto(valorEol);
  return cadastrados.find((valor) => normalizarTexto(valor) === alvo) ?? semEspacosRepetidos(valorEol);
};

export const deduzirArtigo = (tipoUe: string): ArtigoUnidade => {
  const [tipo] = semEspacosRepetidos(tipoUe).toUpperCase().split(" ");
  return TIPOS_FEMININOS.has(tipo) ? "a" : "o";
};

export const rotuloUeEol = (ue: UeEol) =>
  `${semEspacosRepetidos(ue.siglaTipoEscola)} - ${semEspacosRepetidos(ue.nomeEscola)}`;

export const rotuloDreEol = (dre: DreEol) =>
  `${semEspacosRepetidos(dre.siglaDRE)} - ${semEspacosRepetidos(dre.nomeDRE)}`;

/** Monta os campos do cadastro a partir da DRE e da UE escolhidas no EOL. */
export const dadosUnidadeDoEol = (
  dre: DreEol,
  ue: UeEol,
  opcoes?: OpcoesFiltroUnidades
): DadosUnidadeEol => {
  const tipoUe = valorCadastradoEquivalente(ue.siglaTipoEscola, opcoes?.tipos_ue).toUpperCase();
  const nomeEscola = semEspacosRepetidos(ue.nomeEscola);
  // Algumas UEs já trazem o tipo no nome ("CEU EMEF ...").
  const nome = normalizarTexto(nomeEscola).startsWith(normalizarTexto(tipoUe))
    ? nomeEscola
    : `${tipoUe} ${nomeEscola}`;

  return {
    nome,
    dre: valorCadastradoEquivalente(dre.nomeDRE, opcoes?.dres),
    tipo_ue: tipoUe,
    codigo_ue: semEspacosRepetidos(ue.codigoEscola),
    artigo: deduzirArtigo(tipoUe),
  };
};
