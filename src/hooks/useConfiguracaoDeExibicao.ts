import { useState } from "react";

import { ColunaRelatorio, ConfiguracaoDeExibicao } from "@/types/relatorio";
import { alternarColuna, configuracoesIguais } from "@/utils/relatorios/relatorio";

export function useConfiguracaoDeExibicao(configuracaoAplicada: ConfiguracaoDeExibicao) {
  const [rascunho, setRascunho] = useState<ConfiguracaoDeExibicao>(configuracaoAplicada);

  const reiniciar = () => setRascunho(configuracaoAplicada);

  const marcarColuna = (coluna: ColunaRelatorio, marcada: boolean) =>
    setRascunho((atual) => ({ ...atual, colunas: alternarColuna(atual.colunas, coluna, marcada) }));

  const selecionarAgrupamento = (coluna: ColunaRelatorio) =>
    setRascunho((atual) => ({ ...atual, agruparPor: coluna }));

  return {
    rascunho,
    alterada: !configuracoesIguais(rascunho, configuracaoAplicada),
    reiniciar,
    marcarColuna,
    selecionarAgrupamento,
  };
}
