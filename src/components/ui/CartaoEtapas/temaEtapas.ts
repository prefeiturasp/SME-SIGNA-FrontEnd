import type { ThemeConfig } from "antd";
import type { StatusEtapa } from "./etapas";

const COR_DESTAQUE = "#B22B2A";
const COR_FUNDO_DESTAQUE = "rgba(178, 43, 42, 0.05)";
const COR_INDISPONIVEL = "#9CA3B9";
const COR_TEXTO = "#313131";
const COR_BRANCA = "#FFFFFF";

export const TEMA_CARTAO_ETAPAS: ThemeConfig = {
  token: {
    borderRadiusLG: 8,
    boxShadowTertiary: "0 0 6px 0 rgba(0, 0, 0, 0.12)",
    colorTextHeading: COR_TEXTO,
  },
  components: {
    Typography: {
      fontWeightStrong: 700,
      titleMarginBottom: 0,
      titleMarginTop: 0,
    },
  },
};

interface CoresEtapa {
  readonly destaque: string;
  readonly fundo: string;
  readonly texto: string;
  readonly fundoNumero: string;
  readonly textoNumero: string;
}

const CORES_POR_STATUS: Record<StatusEtapa, CoresEtapa> = {
  ativa: {
    destaque: COR_DESTAQUE,
    fundo: COR_FUNDO_DESTAQUE,
    texto: COR_TEXTO,
    fundoNumero: COR_DESTAQUE,
    textoNumero: COR_BRANCA,
  },
  concluida: {
    destaque: COR_DESTAQUE,
    fundo: COR_BRANCA,
    texto: COR_TEXTO,
    fundoNumero: COR_DESTAQUE,
    textoNumero: COR_BRANCA,
  },
  bloqueada: {
    destaque: COR_INDISPONIVEL,
    fundo: COR_BRANCA,
    texto: COR_INDISPONIVEL,
    fundoNumero: "transparent",
    textoNumero: COR_INDISPONIVEL,
  },
};

function criarTemaItemEtapa(cores: CoresEtapa): ThemeConfig {
  return {
    token: {
      colorPrimary: cores.destaque,
      colorBorderSecondary: cores.destaque,
      colorBgContainer: cores.fundo,
      colorText: cores.texto,
      borderRadiusLG: 8,
    },
    components: {
      Avatar: {
        colorTextPlaceholder: cores.fundoNumero,
        colorTextLightSolid: cores.textoNumero,
        textFontSizeSM: 12,
      },
      Typography: {
        fontWeightStrong: 500,
      },
    },
  };
}

export const TEMAS_ITEM_ETAPA: Record<StatusEtapa, ThemeConfig> = {
  ativa: criarTemaItemEtapa(CORES_POR_STATUS.ativa),
  concluida: criarTemaItemEtapa(CORES_POR_STATUS.concluida),
  bloqueada: criarTemaItemEtapa(CORES_POR_STATUS.bloqueada),
};
