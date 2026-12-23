import { act, renderHook } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { useConfiguracaoDeExibicao } from "./useConfiguracaoDeExibicao";
import { CONFIGURACAO_DE_EXIBICAO_PADRAO } from "@/utils/relatorios/relatorio";

describe("useConfiguracaoDeExibicao", () => {
  it("começa sem alterações", () => {
    const { result } = renderHook(() => useConfiguracaoDeExibicao(CONFIGURACAO_DE_EXIBICAO_PADRAO));

    expect(result.current.rascunho).toEqual(CONFIGURACAO_DE_EXIBICAO_PADRAO);
    expect(result.current.alterada).toBe(false);
  });

  it("fica alterada ao selecionar o agrupamento", () => {
    const { result } = renderHook(() => useConfiguracaoDeExibicao(CONFIGURACAO_DE_EXIBICAO_PADRAO));

    act(() => result.current.selecionarAgrupamento("dre"));

    expect(result.current.rascunho.agruparPor).toBe("dre");
    expect(result.current.alterada).toBe(true);
  });

  it("volta a não ter alterações ao desmarcar a coluna marcada", () => {
    const { result } = renderHook(() => useConfiguracaoDeExibicao(CONFIGURACAO_DE_EXIBICAO_PADRAO));

    act(() => result.current.marcarColuna("remocao", true));
    expect(result.current.alterada).toBe(true);

    act(() => result.current.marcarColuna("remocao", false));
    expect(result.current.alterada).toBe(false);
  });

  it("reinicia o rascunho com a configuração aplicada", () => {
    const { result } = renderHook(() => useConfiguracaoDeExibicao(CONFIGURACAO_DE_EXIBICAO_PADRAO));

    act(() => result.current.selecionarAgrupamento("cargo"));
    act(() => result.current.reiniciar());

    expect(result.current.rascunho).toEqual(CONFIGURACAO_DE_EXIBICAO_PADRAO);
  });
});
