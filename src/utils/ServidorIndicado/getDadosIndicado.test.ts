import { describe, expect, it } from "vitest";
import { getDadosIndicado } from "./getDadosIndicado";
import { DesignacaoResponse } from "@/types/designacao";

function criarDesignacao(
  sobrescrever: Partial<DesignacaoResponse> = {}
): DesignacaoResponse {
  return {
    indicado_rf: "1234567",
    indicado_nome_servidor: "Maria Silva",
    indicado_nome_civil: "Maria da Silva",
    indicado_vinculo: 1,
    indicado_cargo_base: "Professor",
    indicado_codigo_cargo_base: 10,
    indicado_lotacao: "EMEF Teste",
    indicado_cargo_sobreposto: "Diretor",
    indicado_codigo_cargo_sobreposto: 20,
    indicado_local_exercicio: "EMEF Exercício",
    indicado_local_servico: "EMEF Serviço",
    indicado_categoria: "Efetivo",
    ...sobrescrever,
  } as DesignacaoResponse;
}

describe("getDadosIndicado", () => {
  it("retorna null quando não há designação", () => {
    expect(getDadosIndicado(undefined)).toBeNull();
  });

  it("mapeia os campos do indicado para o formato de servidor", () => {
    expect(getDadosIndicado(criarDesignacao())).toEqual({
      rf: "1234567",
      nome_servidor: "Maria Silva",
      nome_civil: "Maria da Silva",
      vinculo: 1,
      cargo_base: "Professor",
      lotacao: "EMEF Teste",
      cargo_sobreposto_funcao_atividade: "Diretor",
      local_de_exercicio: "EMEF Exercício",
      local_de_servico: "EMEF Serviço",
      categoria: "Efetivo",
      cd_cargo_base: 10,
      cd_cargo_sobreposto_funcao_atividade: 20,
      cursos_titulos: "-",
      laudo_medico: "-",
    });
  });

  it("usa valores padrão quando categoria e códigos não vêm", () => {
    const designacao = criarDesignacao({
      indicado_categoria: undefined,
      indicado_codigo_cargo_base: undefined,
      indicado_codigo_cargo_sobreposto: undefined,
    } as unknown as Partial<DesignacaoResponse>);

    const resultado = getDadosIndicado(designacao);

    expect(resultado?.categoria).toBe("");
    expect(resultado?.cd_cargo_base).toBe(0);
    expect(resultado?.cd_cargo_sobreposto_funcao_atividade).toBe(0);
  });
});
