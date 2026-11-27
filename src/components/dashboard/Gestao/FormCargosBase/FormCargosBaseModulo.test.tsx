import React, { useEffect } from "react";
import { act, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { FormProvider, useForm, type UseFormReturn } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import FormCargosBaseModulo, { CRITERIOS_FAIXA_MODULO } from "./FormCargosBaseModulo";
import createFormSchemaCargosBase, {
  MSG_MODULO_OBRIGATORIO,
  type createFormSchemaCargosBaseData,
  type ModuloForm,
} from "./createFormSchemaCargosBase";
import { moduloFormVazio } from "@/utils/gestao/moduloCargo";

const { useBuscarTiposUnidadeEducacionalMock } = vi.hoisted(() => ({
  useBuscarTiposUnidadeEducacionalMock: vi.fn(),
}));

vi.mock("@/hooks/useBuscarTiposUnidadeEducacional", () => ({
  useBuscarTiposUnidadeEducacional: useBuscarTiposUnidadeEducacionalMock,
}));

vi.mock("./CabecalhoPassoCargoBase", () => ({
  default: (props: { title: string; subtitle: string }) => (
    <div data-testid="cabecalho">
      <span>{props.title}</span>
      <span>{props.subtitle}</span>
    </div>
  ),
}));

let formulario: UseFormReturn<createFormSchemaCargosBaseData> | null = null;

const valoresBase: createFormSchemaCargosBaseData = {
  codigo_cargo: "1",
  grupamento: "DOCENTES",
  descricao_resumida: "Professor",
  descricao_completa: "Professor",
  descricao_eol: "Professor",
  provimento: "",
  situacao_funcional: "EFETIVO",
  status: "ATIVO",
  utilizado_para_funcoes: false,
  utilizado_para_designacoes: false,
  utilizado_para_ste: false,
  utilizado_para_permutas: false,
  cargo_base_ficticio: false,
  testar_laudo: false,
  pesquisar_licencas_no_sigpec: false,
  quantidade_maxima_de_dias_de_licenca: "0",
  permite_substituicao: false,
  possui_periodo_fechado: false,
  data_fim_periodo: null,
  modulo: moduloFormVazio(),
};

function Formulario({ modulo }: Readonly<{ modulo?: ModuloForm }>) {
  const form = useForm<createFormSchemaCargosBaseData>({
    resolver: zodResolver(createFormSchemaCargosBase),
    defaultValues: { ...valoresBase, modulo: modulo ?? moduloFormVazio() },
  });

  useEffect(() => {
    formulario = form;
  }, [form]);

  return (
    <FormProvider {...form}>
      <FormCargosBaseModulo />
    </FormProvider>
  );
}

const valoresDoModulo = () => formulario?.getValues("modulo");

describe("FormCargosBaseModulo", () => {
  beforeAll(() => {
    if (!globalThis.ResizeObserver) {
      globalThis.ResizeObserver = class {
        observe() {}
        unobserve() {}
        disconnect() {}
      };
    }
  });

  beforeEach(() => {
    formulario = null;
    useBuscarTiposUnidadeEducacionalMock.mockReturnValue({
      data: [
        { codigo: "EMEF", descricao: "EMEF" },
        { codigo: "EMEFEI", descricao: "EMEFEI" },
      ],
      isLoading: false,
      isError: false,
    });
  });

  it("renderiza cabeçalho, os blocos de faixas e o bloco de tipo de UE", () => {
    render(<Formulario />);

    expect(screen.getByTestId("cabecalho")).toHaveTextContent("Módulo do cargo");
    for (const criterio of CRITERIOS_FAIXA_MODULO) {
      const bloco = screen.getByTestId(`bloco-modulo-${criterio.chave}`);
      expect(bloco).toHaveTextContent(criterio.titulo);
      expect(bloco).toHaveTextContent(criterio.descricao);
      expect(screen.getByTestId(`faixa-${criterio.chave}-0`)).toBeInTheDocument();
    }
    expect(screen.getByTestId("bloco-modulo-tipo-ue")).toHaveTextContent("Tipo de Unidade Educacional");
    expect(screen.getByTestId("config-ue-0")).toBeInTheDocument();
  });

  it("adiciona e exclui faixas no formulário", () => {
    render(<Formulario />);

    fireEvent.click(screen.getByTestId("btn-adicionar-faixa-turmas"));
    expect(screen.getByTestId("faixa-turmas-1")).toBeInTheDocument();
    expect(valoresDoModulo()?.turmas).toHaveLength(2);

    fireEvent.click(screen.getByTestId("btn-excluir-faixa-turmas-0"));
    expect(screen.queryByTestId("faixa-turmas-1")).not.toBeInTheDocument();
    expect(screen.getByTestId("faixa-turmas-0")).toBeInTheDocument();
    expect(valoresDoModulo()?.turmas).toHaveLength(1);
  });

  it("grava no formulário apenas números nos campos da faixa", () => {
    render(<Formulario />);

    const de = screen.getByTestId("input-turmas-de-0");
    fireEvent.change(de, { target: { value: "1a2" } });
    expect(de).toHaveValue("12");

    fireEvent.change(screen.getByTestId("input-turmas-ate-0"), { target: { value: "20" } });
    fireEvent.change(screen.getByTestId("input-turmas-valor-0"), { target: { value: "3" } });

    expect(valoresDoModulo()?.turmas[0]).toEqual({
      valor_inicial: "12",
      valor_final: "20",
      valor_modulo: "3",
    });
  });

  it("adiciona e exclui configurações de tipo de UE", () => {
    render(<Formulario />);

    fireEvent.click(screen.getByTestId("btn-adicionar-config-ue"));
    expect(screen.getByTestId("config-ue-1")).toBeInTheDocument();

    fireEvent.click(screen.getByTestId("btn-excluir-config-ue-1"));
    expect(screen.queryByTestId("config-ue-1")).not.toBeInTheDocument();

    const valor = screen.getByTestId("input-tipo-ue-valor-0");
    fireEvent.change(valor, { target: { value: "x5" } });
    expect(valor).toHaveValue("5");
    expect(valoresDoModulo()?.tipos_unidade_educacional[0].valor_modulo).toBe("5");
  });

  it("carrega as linhas do módulo salvo", () => {
    render(
      <Formulario
        modulo={{
          ...moduloFormVazio(),
          dre: [
            { valor_inicial: "1", valor_final: "2", valor_modulo: "3" },
            { valor_inicial: "3", valor_final: "4", valor_modulo: "5" },
          ],
          tipos_unidade_educacional: [{ tipos_ue: ["EMEF"], valor_modulo: "7" }],
        }}
      />,
    );

    expect(screen.getByTestId("input-dre-de-1")).toHaveValue("3");
    expect(screen.getByTestId("input-dre-valor-1")).toHaveValue("5");
    expect(screen.getByTestId("input-tipo-ue-valor-0")).toHaveValue("7");
    expect(screen.getByTestId("config-ue-0")).toHaveTextContent("EMEF");
  });

  it("mostra o erro geral e os erros por campo do módulo", async () => {
    render(<Formulario />);

    await act(async () => {
      formulario?.setError("modulo.turmas.0.valor_inicial", { message: "Faixa sobreposta." });
      formulario?.setError("modulo.tipos_unidade_educacional.0.tipos_ue", { message: "EMEF repetido." });
      formulario?.setError("modulo.root" as never, { message: MSG_MODULO_OBRIGATORIO });
    });

    expect(screen.getByTestId("erro-input-turmas-de-0")).toHaveTextContent("Faixa sobreposta.");
    expect(screen.getByTestId("input-turmas-de-0")).toHaveAttribute("aria-invalid", "true");
    expect(screen.getByTestId("erro-select-tipos-ue-0")).toHaveTextContent("EMEF repetido.");
    expect(screen.getByTestId("erro-geral-modulo")).toHaveTextContent(MSG_MODULO_OBRIGATORIO);

    fireEvent.change(screen.getByTestId("input-turmas-valor-0"), { target: { value: "2" } });

    await waitFor(() => expect(screen.queryByTestId("erro-geral-modulo")).not.toBeInTheDocument());
  });

  it("mostra o erro de validação ao enviar o módulo vazio", async () => {
    render(<Formulario />);

    await act(async () => {
      await formulario?.trigger();
    });

    expect(await screen.findByTestId("erro-geral-modulo")).toHaveTextContent(MSG_MODULO_OBRIGATORIO);
  });

  it("popula o campo Tipos de UE com os tipos retornados pela API", async () => {
    useBuscarTiposUnidadeEducacionalMock.mockReturnValue({
      data: [
        { codigo: "CEI DIRET", descricao: "CEI DIRET" },
        { codigo: "EMEFEI", descricao: "EMEFEI" },
      ],
      isLoading: false,
      isError: false,
    });
    render(<Formulario />);

    fireEvent.mouseDown(within(screen.getByTestId("config-ue-0")).getByRole("combobox"));

    const opcoes = await screen.findAllByRole("option");
    expect(opcoes.map((opcao) => opcao.textContent)).toEqual(["CEI DIRET", "EMEFEI"]);

    fireEvent.click(await screen.findByTitle("CEI DIRET"));
    expect(valoresDoModulo()?.tipos_unidade_educacional[0].tipos_ue).toEqual(["CEI DIRET"]);
  });

  it("mostra campos vazios quando a linha do módulo vem sem valores", () => {
    render(
      <Formulario
        modulo={{
          ...moduloFormVazio(),
          turmas: [{} as ModuloForm["turmas"][number]],
          tipos_unidade_educacional: [{} as ModuloForm["tipos_unidade_educacional"][number]],
        }}
      />,
    );

    expect(screen.getByTestId("input-turmas-de-0")).toHaveValue("");
    expect(screen.getByTestId("input-tipo-ue-valor-0")).toHaveValue("");
    expect(within(screen.getByTestId("config-ue-0")).queryByTitle("EMEF")).not.toBeInTheDocument();
  });

  it("adiciona faixas em cada critério de forma independente", () => {
    render(<Formulario />);

    fireEvent.click(screen.getByTestId("btn-adicionar-faixa-dre"));

    expect(screen.getByTestId("faixa-dre-1")).toBeInTheDocument();
    expect(screen.queryByTestId("faixa-turmas-1")).not.toBeInTheDocument();
    expect(valoresDoModulo()?.dre).toHaveLength(2);
    expect(valoresDoModulo()?.turmas).toHaveLength(1);
  });

  it("limpa o erro geral ao excluir uma linha ou escolher tipos de UE", async () => {
    render(<Formulario />);

    await act(async () => {
      formulario?.setError("modulo.root" as never, { message: MSG_MODULO_OBRIGATORIO });
    });
    expect(screen.getByTestId("erro-geral-modulo")).toBeInTheDocument();

    fireEvent.click(screen.getByTestId("btn-excluir-faixa-turmas-0"));
    await waitFor(() => expect(screen.queryByTestId("erro-geral-modulo")).not.toBeInTheDocument());

    await act(async () => {
      formulario?.setError("modulo.root" as never, { message: MSG_MODULO_OBRIGATORIO });
    });
    fireEvent.click(screen.getByTestId("btn-excluir-config-ue-0"));
    await waitFor(() => expect(screen.queryByTestId("erro-geral-modulo")).not.toBeInTheDocument());
    expect(valoresDoModulo()?.tipos_unidade_educacional).toHaveLength(0);
  });

  it("mostra o select de tipos de UE em carregamento enquanto a API responde", () => {
    useBuscarTiposUnidadeEducacionalMock.mockReturnValue({ data: undefined, isLoading: true, isError: false });
    const { container } = render(<Formulario />);

    expect(container.querySelector("[data-testid='config-ue-0'] .ant-select-loading, [data-testid='config-ue-0'] .anticon-loading")).not.toBeNull();
    expect(screen.queryByTestId("erro-carregar-tipos-ue")).not.toBeInTheDocument();
  });

  it("avisa quando não consegue carregar os tipos de UE", () => {
    useBuscarTiposUnidadeEducacionalMock.mockReturnValue({ data: undefined, isLoading: false, isError: true });

    render(<Formulario />);

    expect(screen.getByTestId("erro-carregar-tipos-ue")).toHaveTextContent(
      "Não conseguimos carregar os tipos de UE. Por favor, tente novamente.",
    );
  });
});
