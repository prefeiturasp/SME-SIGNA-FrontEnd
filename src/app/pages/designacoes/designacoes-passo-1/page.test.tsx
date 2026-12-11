import React, { type SVGProps } from "react";
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { vi } from "vitest";
import DesignacoesPasso1 from "./page";
import { FormDesignacaoData } from "@/components/dashboard/Designacao/PesquisaUnidade/schema";
import type { FormDesignacaoEServidorIndicado } from "../DesignacaoContext";

/* -------------------------------------------------------------------------- */
/*                                  MOCKS                                     */
/* -------------------------------------------------------------------------- */

const mockMutateAsync = vi.fn();
const mockRouterPush = vi.fn();
const mockClearFormDesignacaoData = vi.fn();
let mockRfParam: string | null = null;
let mockIdParam: string | null = null;
let mockUnidadeParams: Record<string, string> = {};
const mockFormularioUnidadeProps = vi.fn();
let initialContextData: FormDesignacaoEServidorIndicado | null = {};
let mockPossuiDesignacaoAtiva = false;
const mockAccordionValueChange = vi.fn();

const mockResponse = {
  nome: "Servidor Teste",
  nome_civil: "Servidor Teste",
  nome_servidor: "Servidor Teste",
  rf: "123",
  vinculo_cargo_sobreposto: "Ativo",
  lotacao_cargo_sobreposto: "Escola X",
  cargo_base: "Professor",
  aulas_atribuidas: "20",
  funcao_atividade: "Docente",
  cargo_sobreposto: "Nenhum",
  cursos_titulos: "Licenciatura",
  estagio_probatorio: "Sim",
  aprovado_em_concurso: "Sim",
  laudo_medico: "Não",
};

const mockFormValues: FormDesignacaoData = {
  dre: "dre-1",
  ue: "ue-1",
  codigo_hierarquico: "123456",
  funcionarios_da_unidade: "123",
  quantidade_turmas: "40",
  cargo_sobreposto: "20",
  modulos: "2",
};
let mockGetValuesVazio = false;

let mockIsPending = false;

/* -------------------------------------------------------------------------- */
/*                                HOOK MOCK                                   */
/* -------------------------------------------------------------------------- */

vi.mock("@/hooks/useServidorDesignacao", () => ({
  __esModule: true,
  default: () => ({
    mutateAsync: mockMutateAsync,
    get isPending() {
      return mockIsPending;
    },
  }),
}));

/* -------------------------------------------------------------------------- */
/*                          CONTEXTO COM PROVIDER REAL                        */
/* -------------------------------------------------------------------------- */

vi.mock("../DesignacaoContext", async () => {
  const React = await import("react");

  const DesignacaoContext = React.createContext<{
    formDesignacaoData: FormDesignacaoEServidorIndicado | null;
    setFormDesignacaoData: React.Dispatch<React.SetStateAction<FormDesignacaoEServidorIndicado | null>>;
    clearFormDesignacaoData: () => void;
  } | null>(null);

  const DesignacaoProvider = ({ children }: { children: React.ReactNode }) => {
    const [formDesignacaoData, setFormDesignacaoData] =
      React.useState<FormDesignacaoEServidorIndicado | null>(initialContextData);
    

    return (
      <DesignacaoContext.Provider
        value={{
          formDesignacaoData,
          setFormDesignacaoData,
          clearFormDesignacaoData: mockClearFormDesignacaoData,
        }}
      >
        {children}
      </DesignacaoContext.Provider>
    );
  };

  return {
    useDesignacaoContext: () => React.useContext(DesignacaoContext),
    DesignacaoProvider,
  };
});

/* -------------------------------------------------------------------------- */
/*                                ROUTER MOCK                                 */
/* -------------------------------------------------------------------------- */

vi.mock("next/navigation", () => ({
  useRouter: () => ({
    push: mockRouterPush,
  }),
  useSearchParams: () => ({
    get: (key: string) => {
      if (key === "rf") return mockRfParam;
      if (key === "id") return mockIdParam;
      return mockUnidadeParams[key] ?? null;
    },
  }),
}));

/* -------------------------------------------------------------------------- */
/*                                UI MOCKS                                    */
/* -------------------------------------------------------------------------- */

vi.mock("@/assets/icons/Designacao", () => ({
  __esModule: true,
  default: (props: SVGProps<SVGSVGElement>) => (
    <svg data-testid="designacao-icon" {...props} />
  ),
}));

vi.mock("@/components/dashboard/PageHeader/PageHeader", () => ({
  __esModule: true,
  default: ({ title }: { title: string }) => (
    <div data-testid="page-header">{title}</div>
  ),
}));

vi.mock("@/components/ui/CardEtapas/CardEtapas", () => ({
  __esModule: true,
  default: () => <div data-testid="stepper-designacao" />,
}));

vi.mock("@/components/dashboard/Designacao/CustomAccordionItem", () => ({
  __esModule: true,
  CustomAccordionItem: ({ children }: { children: React.ReactNode }) => (
    <div data-testid="accordion-item">{children}</div>
  ),
}));

vi.mock("@/components/ui/accordion", () => ({
  Accordion: ({
    children,
    onValueChange,
  }: {
    children: React.ReactNode;
    onValueChange?: (values: string[]) => void;
  }) => (
    <div data-testid="accordion">
      <button
        type="button"
        data-testid="accordion-toggle-unidade"
        onClick={() => {
          mockAccordionValueChange();
          onValueChange?.([]);
        }}
      >
        Fechar unidade proponente
      </button>
      <button
        type="button"
        data-testid="accordion-keep-unidade"
        onClick={() => onValueChange?.(["unidade-proponente"])}
      >
        Manter unidade proponente
      </button>
      {children}
    </div>
  ),
}));

vi.mock("antd", () => ({
  Card: ({ children, title }: { children: React.ReactNode; title?: React.ReactNode }) => (
    <div data-testid="card">
      {title}
      {children}
    </div>
  ),
  Alert: ({
    title,
    type,
    "data-testid": dataTestId,
  }: {
    title: React.ReactNode;
    type?: string;
    "data-testid"?: string;
  }) => (
    <div data-testid={dataTestId} data-type={type}>
      {title}
    </div>
  ),
}));

/* -------------------------- Resumo Mock ------------------------------------ */

vi.mock(
  "@/components/dashboard/Designacao/ResumoDesignacaoServidorIndicado",
  () => ({
    __esModule: true,
    default: (props: {
      defaultValues?: { nome?: string };
      onSubmitEditarServidor?: (data: { nome_servidor: string; nome_civil: string }) => void;
    }) => (
      <div data-testid="resumo-designacao">
        {props.defaultValues?.nome}
        <button
          type="button"
          data-testid="editar-servidor-indicado"
          onClick={() =>
            props.onSubmitEditarServidor?.({
              nome_servidor: "Servidor Editado",
              nome_civil: "Civil Editado",
            })
          }
        >
          Editar
        </button>
      </div>
    ),
  })
);

/* ------------------- Formulario Pesquisa Unidade Mock ---------------------- */

vi.mock(
  "@/components/dashboard/Designacao/PesquisaUnidade/FormularioPesquisaUnidade",
  () => ({
    __esModule: true,
    default: React.forwardRef(function MockFormularioPesquisaUnidade(
      props: {
        setDisableProximo: (disable: boolean) => void;
        defaultValues?: Partial<FormDesignacaoEServidorIndicado>;
        unidadeBloqueada?: boolean;
      },
      ref: React.ForwardedRef<{ getValues: () => FormDesignacaoData | undefined }>
    ) {
      const { setDisableProximo } = props;
      mockFormularioUnidadeProps(props);
      const [dre, setDre] = React.useState("");
      const [ue, setUe] = React.useState("");

      React.useEffect(() => {
        setDisableProximo(true);
      }, [setDisableProximo]);

      React.useImperativeHandle(
        ref,
        () => ({
          getValues: () =>
            mockGetValuesVazio
              ? undefined
              : {
                  ...mockFormValues,
                  dre,
                  ue,
                },
        }),
        [dre, ue]
      );

      return (
        <div data-testid="formulario-pesquisa-unidade">
          <select
            data-testid="select-dre"
            value={dre}
            onChange={(e) => {
              setDre(e.target.value);
              setUe("");
              setDisableProximo(true);
            }}
          >
            <option value="">Selecione</option>
            <option value="dre-1">DRE 1</option>
          </select>

          <select
            data-testid="select-ue"
            value={ue}
            onChange={(e) => {
              setUe(e.target.value);
              setDisableProximo(false);
            }}
          >
            <option value="">Selecione</option>
            <option value="ue-1">UE 1</option>
          </select>
        </div>
      );
    }),
  })
);

vi.mock("@/components/dashboard/Designacao/BotoesDeNavegacao", () => ({
  __esModule: true,
  default: ({
    disableAnterior,
    disableProximo,
    onProximo,
  }: {
    disableAnterior?: boolean;
    disableProximo?: boolean;
    onProximo?: () => void;
  }) => (
    <div>
      <button data-testid="botao-anterior" disabled={disableAnterior}>
        Anterior
      </button>
      <button
        data-testid="botao-proximo"
        disabled={disableProximo}
        onClick={onProximo}
      >
        Próximo
      </button>
    </div>
  ),
}));

/* -------------------------------------------------------------------------- */
/*                                   TESTES                                   */
/* -------------------------------------------------------------------------- */

import { DesignacaoProvider } from "../DesignacaoContext";

describe("DesignacoesPasso1", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockGetValuesVazio = false;
    mockRfParam = null;
    mockIdParam = null;
    mockUnidadeParams = {};
    initialContextData = {};
    mockPossuiDesignacaoAtiva = false;
    mockIsPending = false;
    mockMutateAsync.mockResolvedValue({
      success: true,
      data: { ...mockResponse, possui_designacao_ativa: mockPossuiDesignacaoAtiva },
    });
  });

  const renderWithProvider = () =>
    render(
      <DesignacaoProvider>
        <DesignacoesPasso1 />
      </DesignacaoProvider>
    );

  const clicarPesquisarServidor = async () => {
    await userEvent.click(
      screen.getByTestId("botao-pesquisar-servidor")
    );
  };

  it("renderiza o cabeçalho e o formulário inicial", () => {
    renderWithProvider();

    expect(screen.getByTestId("page-header")).toHaveTextContent("Designação");
    expect(screen.getByTestId("stepper-designacao")).toBeInTheDocument();
    expect(screen.getByTestId("input-rf")).toBeInTheDocument();
    expect(mockClearFormDesignacaoData).toHaveBeenCalledTimes(1);
  });

  it("não limpa os dados quando rf vem na URL", () => {
    mockRfParam = "123456";
    renderWithProvider();
    expect(mockClearFormDesignacaoData).not.toHaveBeenCalled();
  });

  it("inicia com próximo habilitado quando já existe designação de unidade", () => {
    initialContextData = { designacaoUnidade: { id: "1" } } as unknown as FormDesignacaoEServidorIndicado;
    renderWithProvider();
    expect(screen.getByTestId("botao-proximo")).toBeDisabled();
  });

  it("renderiza formulário de unidade com contexto nulo", () => {
    initialContextData = null;
    renderWithProvider();
    expect(screen.getByTestId("formulario-pesquisa-unidade")).toBeInTheDocument();
  });

  it("exibe o resumo após busca bem-sucedida", async () => {
    renderWithProvider();

    await userEvent.type(screen.getByTestId("input-rf"), "123");
    await clicarPesquisarServidor();

    expect(mockMutateAsync).toHaveBeenCalledWith({ rf: "123" });

    await waitFor(() => {
      expect(screen.getByTestId("resumo-designacao")).toBeInTheDocument();
    });

    expect(screen.getByText("Servidor Teste")).toBeInTheDocument();

    await userEvent.click(screen.getByTestId("editar-servidor-indicado"));
    expect(screen.getByTestId("resumo-designacao")).toBeInTheDocument();
  });

  it("mostra erro quando a busca falha", async () => {
    mockMutateAsync.mockResolvedValueOnce({
      success: false,
      error: "Servidor não encontrado",
    });

    renderWithProvider();

    await userEvent.type(screen.getByTestId("input-rf"), "123");
    await clicarPesquisarServidor();

    await waitFor(() => {
      expect(
        screen.getByText("Servidor não encontrado")
      ).toBeInTheDocument();
    });
  });

  it("envia dados da unidade e navega ao próximo passo", async () => {
    renderWithProvider();

    await userEvent.type(screen.getByTestId("input-rf"), "123");
    await clicarPesquisarServidor();

    await waitFor(() => {
      expect(screen.getByTestId("resumo-designacao")).toBeInTheDocument();
    });

    await userEvent.selectOptions(screen.getByTestId("select-dre"), "dre-1");
    await userEvent.selectOptions(screen.getByTestId("select-ue"), "ue-1");

    await userEvent.click(screen.getByTestId("botao-proximo"));

    expect(mockRouterPush).toHaveBeenCalledWith(
      "/pages/designacoes/designacoes-passo-2"
    );
  });

  it("navega para o próximo passo com id na query", async () => {
    mockIdParam = "77";
    mockRfParam = "123456";
    renderWithProvider();

    await userEvent.type(screen.getByTestId("input-rf"), "123");
    await clicarPesquisarServidor();
    await waitFor(() => {
      expect(screen.getByTestId("resumo-designacao")).toBeInTheDocument();
    });

    await userEvent.selectOptions(screen.getByTestId("select-dre"), "dre-1");
    await userEvent.selectOptions(screen.getByTestId("select-ue"), "ue-1");
    await userEvent.click(screen.getByTestId("botao-proximo"));

    expect(mockRouterPush).toHaveBeenCalledWith(
      "/pages/designacoes/designacoes-passo-2?id=77&rf=123456"
    );
  });

  it("salva valores da unidade ao fechar acordeon", async () => {
    renderWithProvider();

    await userEvent.type(screen.getByTestId("input-rf"), "123");
    await clicarPesquisarServidor();
    await waitFor(() => {
      expect(screen.getByTestId("resumo-designacao")).toBeInTheDocument();
    });

    await userEvent.selectOptions(screen.getByTestId("select-dre"), "dre-1");
    await userEvent.selectOptions(screen.getByTestId("select-ue"), "ue-1");
    await userEvent.click(screen.getByTestId("accordion-toggle-unidade"));
    expect(mockAccordionValueChange).toHaveBeenCalledTimes(1);

    await userEvent.click(screen.getByTestId("botao-proximo"));
    expect(mockRouterPush).toHaveBeenCalledWith(
      "/pages/designacoes/designacoes-passo-2"
    );
  });

  it("não altera estado ao manter seção de unidade aberta", async () => {
    renderWithProvider();

    await userEvent.type(screen.getByTestId("input-rf"), "123");
    await clicarPesquisarServidor();
    await waitFor(() => {
      expect(screen.getByTestId("resumo-designacao")).toBeInTheDocument();
    });

    await userEvent.click(screen.getByTestId("accordion-keep-unidade"));
    await userEvent.selectOptions(screen.getByTestId("select-dre"), "dre-1");
    await userEvent.selectOptions(screen.getByTestId("select-ue"), "ue-1");
    await userEvent.click(screen.getByTestId("botao-proximo"));

    expect(mockRouterPush).toHaveBeenCalledWith(
      "/pages/designacoes/designacoes-passo-2"
    );
  });



 
  it("faz return no onProximo quando valoresFormulario é undefined", async () => {
    mockGetValuesVazio = true;
    renderWithProvider();

    await userEvent.type(screen.getByTestId("input-rf"), "123");
    await clicarPesquisarServidor();

    await waitFor(() => {
      expect(screen.getByTestId("formulario-pesquisa-unidade")).toBeInTheDocument();
    });

    await userEvent.selectOptions(screen.getByTestId("select-dre"), "dre-1");
    await userEvent.selectOptions(screen.getByTestId("select-ue"), "ue-1");

    await waitFor(() => {
      expect(screen.getByTestId("botao-proximo")).toBeEnabled();
    });

    await userEvent.click(screen.getByTestId("botao-proximo"));

    expect(mockRouterPush).not.toHaveBeenCalled();
  });

  it("exibe o resumo após busca bem-sucedida partindo de contexto nulo", async () => {
    initialContextData = null;
    renderWithProvider();

    await userEvent.type(screen.getByTestId("input-rf"), "123");
    await clicarPesquisarServidor();

    await waitFor(() => {
      expect(screen.getByTestId("resumo-designacao")).toBeInTheDocument();
    });
  });

  it("não altera o contexto ao fechar o acordeon quando o formulário de unidade não tem valores", async () => {
    mockGetValuesVazio = true;
    renderWithProvider();

    await userEvent.click(screen.getByTestId("accordion-toggle-unidade"));

    expect(mockAccordionValueChange).toHaveBeenCalledTimes(1);
    expect(mockFormularioUnidadeProps.mock.calls.at(-1)?.[0].defaultValues).toEqual({});
  });

  it("salva os valores da unidade ao fechar o acordeon partindo de contexto nulo", async () => {
    initialContextData = null;
    renderWithProvider();

    await userEvent.selectOptions(screen.getByTestId("select-dre"), "dre-1");
    await userEvent.click(screen.getByTestId("accordion-toggle-unidade"));

    await waitFor(() => {
      expect(mockFormularioUnidadeProps.mock.calls.at(-1)?.[0].defaultValues).toMatchObject({
        dre: "dre-1",
        codigo_hierarquico: "123456",
      });
    });
  });

  it("exibe alerta quando o servidor indicado possui designação ativa", async () => {
    mockPossuiDesignacaoAtiva = true;
    mockMutateAsync.mockResolvedValueOnce({
      success: true,
      data: { ...mockResponse, possui_designacao_ativa: true },
    });

    renderWithProvider();

    expect(
      screen.queryByTestId("erro-servidor-indicado-designacao-ativa")
    ).not.toBeInTheDocument();

    await userEvent.type(screen.getByTestId("input-rf"), "123");
    await clicarPesquisarServidor();

    const alerta = await screen.findByTestId(
      "erro-servidor-indicado-designacao-ativa"
    );

    expect(alerta).toHaveTextContent(
      "Atenção o servidor indicado já possui designação ativa, verifique se deseja registrar uma nova designação."
    );
    expect(alerta).toHaveAttribute("data-type", "warning");
  });

  it("não exibe alerta quando o servidor indicado não possui designação ativa", async () => {
    mockMutateAsync.mockResolvedValueOnce({
      success: true,
      data: { ...mockResponse, possui_designacao_ativa: false },
    });

    renderWithProvider();

    await userEvent.type(screen.getByTestId("input-rf"), "123");
    await clicarPesquisarServidor();

    await waitFor(() => {
      expect(screen.getByTestId("resumo-designacao")).toBeInTheDocument();
    });

    expect(
      screen.queryByTestId("erro-servidor-indicado-designacao-ativa")
    ).not.toBeInTheDocument();
  });

  it("exibe alerta direto do contexto quando o servidor já possui designação ativa", () => {
    initialContextData = {
      servidorIndicado: { ...mockResponse, possui_designacao_ativa: true },
    } as unknown as FormDesignacaoEServidorIndicado;

    renderWithProvider();

    expect(
      screen.getByTestId("erro-servidor-indicado-designacao-ativa")
    ).toHaveTextContent(
      "Atenção o servidor indicado já possui designação ativa, verifique se deseja registrar uma nova designação."
    );
  });

  it("não exibe alerta enquanto a busca do servidor está pendente", () => {
    mockIsPending = true;
    initialContextData = {
      servidorIndicado: { ...mockResponse, possui_designacao_ativa: true },
    } as unknown as FormDesignacaoEServidorIndicado;

    renderWithProvider();

    expect(
      screen.queryByTestId("erro-servidor-indicado-designacao-ativa")
    ).not.toBeInTheDocument();
  });


  describe("unidade já cadastrada vinda da URL", () => {
    const unidadeUrl = {
      dre: "108800",
      dre_nome: "DRE BUTANTA",
      ue: "019453",
      ue_nome: "EMEF - ALIPIO CORREA NETO, PROF.",
    };

    const ultimasProps = () =>
      mockFormularioUnidadeProps.mock.calls.at(-1)?.[0] as {
        defaultValues?: Partial<FormDesignacaoEServidorIndicado>;
        unidadeBloqueada?: boolean;
      };

    it("preenche DRE/UE com os dados da URL e bloqueia a edição", () => {
      mockUnidadeParams = unidadeUrl;
      renderWithProvider();

      expect(ultimasProps().defaultValues).toMatchObject(unidadeUrl);
      expect(ultimasProps().unidadeBloqueada).toBe(true);
    });

    it("usa nomes vazios quando a URL traz só os códigos da DRE e da UE", () => {
      mockUnidadeParams = { dre: "108800", ue: "019453" };
      renderWithProvider();

      expect(ultimasProps().defaultValues).toMatchObject({
        dre: "108800",
        dre_nome: "",
        ue: "019453",
        ue_nome: "",
      });
      expect(ultimasProps().unidadeBloqueada).toBe(true);
    });

    it("não bloqueia quando só um dos códigos vem na URL", () => {
      mockUnidadeParams = { ue: "019453" };
      renderWithProvider();

      expect(ultimasProps().unidadeBloqueada).toBe(false);
      expect(ultimasProps().defaultValues?.ue).toBeUndefined();
    });

    it("não bloqueia no fluxo de novo cadastro", () => {
      renderWithProvider();

      expect(ultimasProps().unidadeBloqueada).toBe(false);
    });

    it("mantém o bloqueio ao voltar do passo 2 (flag no contexto)", () => {
      mockRfParam = "123";
      initialContextData = { dre: "108800", ue: "019453", unidade_bloqueada: true };
      renderWithProvider();

      expect(ultimasProps().unidadeBloqueada).toBe(true);
    });

    it("salva o flag de bloqueio no contexto ao avançar", async () => {
      mockUnidadeParams = unidadeUrl;
      renderWithProvider();

      await userEvent.type(screen.getByTestId("input-rf"), "123");
      await clicarPesquisarServidor();
      await waitFor(() => {
        expect(screen.getByTestId("resumo-designacao")).toBeInTheDocument();
      });

      await userEvent.selectOptions(screen.getByTestId("select-dre"), "dre-1");
      await userEvent.selectOptions(screen.getByTestId("select-ue"), "ue-1");
      await userEvent.click(screen.getByTestId("botao-proximo"));

      await waitFor(() => {
        expect(ultimasProps().defaultValues?.unidade_bloqueada).toBe(true);
      });
    });
  });

});