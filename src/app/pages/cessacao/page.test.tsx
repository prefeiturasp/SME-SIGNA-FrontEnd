import React from "react";
import type { ReactNode } from "react";
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { codigosCargosDaDesignacao } from "@/utils/portarias/cargoIndicado";
import { vi } from "vitest";
import CessacaoPage, { gerarFormValuesCessacao } from "./page";
import { gerarPreviewTextoSeiAction } from "@/actions/textos-sei";
import type { Cessacao } from "@/types/designacao";

const mockMutateAsync = vi.fn();
const mockRouterPush = vi.fn();

const mockDesignacao = {
  dre_nome: "DRE TESTE",
  numero_portaria: "123",
  ano_vigente: "2026",
  sei_numero: "SEI-001",
  doc: "DOC-001",
  data_inicio: "2026-01-01",
  data_fim: "2026-12-31",
  carater_excepcional: false,
  impedimento_substituicao: false,
  motivo_afastamento: "Licença",
  pendencias: null,

  titular_nome_servidor: "Titular Teste",
  titular_rf: "111",
  titular_nome_civil: "Titular Civil",
  titular_vinculo: "Ativo",
  titular_lotacao: "Unidade X",
  titular_cargo_base: "Professor",
  titular_codigo_cargo_base: "001",
  titular_codigo_cargo_sobreposto: 2,
  titular_cargo_sobreposto: "Diretor",
  titular_local_servico: "Escola A",
  titular_local_exercicio: "Escola A",

  indicado_rf: "222",
  indicado_nome_servidor: "Indicado Teste",
  indicado_nome_civil: "Indicado Civil",
  indicado_vinculo: "Ativo",
  indicado_cargo_base: "Professor",
  indicado_lotacao: "Unidade Y",
  indicado_cargo_sobreposto: "Coordenador",
  indicado_local_exercicio: "Escola B",
  indicado_local_servico: "Escola B",

  codigo_hierarquico: "093100",
  ue: "019261",
  indicado_codigo_ue_cargo_base: "094765",
  indicado_codigo_ue_lotacao: "019261",
  indicado_possui_cargo_sobreposto: true,
};

const textoPreviewPadrao = "PORTARIA Nº 001/2026\nSEI Nº SEI-CESSACAO\nFAZER CESSAR ...";

vi.mock("@/hooks/useSalvarCessacao", () => ({
  useSalvarCessacao: () => ({
    mutateAsync: mockMutateAsync,
  }),
}));

const mockUseFetch = vi.fn();

vi.mock("@/hooks/useVisualizarDesignacoes", () => ({
  useFetchDesignacoesById: () => mockUseFetch(),
}));

vi.mock("@/actions/textos-sei", () => ({
  gerarPreviewTextoSeiAction: vi.fn(),
}));

// ── Descrições de Gestão de cargos base ─────────
const { buscarDescricoesMock } = vi.hoisted(() => ({ buscarDescricoesMock: vi.fn() }));
const MENSAGEM_ERRO_DESCRICOES_CARGOS = "Não foi possível consultar os cargos em Gestão de cargos base. A portaria não foi gerada.";

vi.mock("@/hooks/useBuscarDescricoesCargosBase", () => ({
  MENSAGEM_ERRO_DESCRICOES_CARGOS: "Não foi possível consultar os cargos em Gestão de cargos base. A portaria não foi gerada.",
  useBuscarDescricoesCargosBase: () => buscarDescricoesMock,
}));

// Devolve "CARGO <código>" para todo código válido pedido.
async function descricoesFalsas(codigos: unknown[]) {
  return Object.fromEntries(
    codigos
      .filter((codigo) => codigo != null && String(codigo).trim() !== "" && Number(codigo) !== 0)
      .map((codigo) => [String(Number(codigo)), `CARGO ${Number(codigo)}`])
  );
}

vi.mock("next/navigation", () => ({
  useSearchParams: () => ({
    get: () => "1",
  }),
  useRouter: () => ({
    push: mockRouterPush,
  }),
}));

vi.mock("antd", () => ({
  Card: ({ children }: { children: ReactNode }) => <div>{children}</div>,
}));

const mockNotificationSuccess = vi.fn();
const mockNotificationError = vi.fn();

vi.mock("@/components/providers/NotificationProvider", () => ({
  useAppNotification: () => ({
    success: mockNotificationSuccess,
    error: mockNotificationError,
  }),
}));

vi.mock("@/components/dashboard/PageHeader/PageHeader", () => ({
  __esModule: true,
  default: ({ title }: { title: ReactNode }) => <div data-testid="page-header">{title}</div>,
}));

vi.mock("@/components/dashboard/Designacao/CustomAccordionItem", () => ({
  CustomAccordionItem: ({ children }: { children: ReactNode }) => (
    <div data-testid="accordion-item">{children}</div>
  ),
}));

vi.mock("@/components/ui/accordion", () => ({
  Accordion: ({ children }: { children: ReactNode }) => <div>{children}</div>,
}));

vi.mock("@/components/ui/button", () => ({
  Button: ({ children, ...props }: { children: ReactNode; [key: string]: unknown }) => (
    <button {...props}>{children}</button>
  ),
}));

vi.mock("@/assets/icons/Designacao", () => ({
  __esModule: true,
  default: () => <svg data-testid="icon" />,
}));

const resumoPortariaSpy = vi.fn();

vi.mock("@/components/dashboard/Designacao/ResumoPortariaDesigacao", () => ({
  default: (props: { defaultValues: Record<string, unknown> }) => {
    resumoPortariaSpy(props);
    return <div data-testid="resumo-portaria" />;
  },
}));

vi.mock(
  "@/components/dashboard/Designacao/ResumoDesignacaoServidorIndicado",
  () => ({
    default: ({ onSubmitEditarServidor }: { onSubmitEditarServidor?: () => void }) => {
      onSubmitEditarServidor?.();
      return <div data-testid="resumo-indicado" />;
    },
  })
);

vi.mock("@/components/dashboard/Designacao/ResumoTitular", () => ({
  default: ({ onSubmitEditarServidor }: { onSubmitEditarServidor?: () => void }) => {
    onSubmitEditarServidor?.();
    return <div data-testid="resumo-titular" />;
  },
}));

vi.mock(
  "@/components/dashboard/Cessacao/PortariaCessacaoFields/PortariaCessacaoFields",
  () => ({
    default: () => <div data-testid="cessacao-fields" />,
  })
);

const mockTrigger = vi.fn();
const mockGetValues = vi.fn();

vi.mock("react-hook-form", async () => {
  const actual = await vi.importActual<typeof import("react-hook-form")>("react-hook-form");

  return {
    ...actual,
    useForm: () => ({
      register: vi.fn(),
      handleSubmit: (fn: (values: unknown) => unknown) => (e: unknown) => fn(e),
      reset: vi.fn(),
      getValues: mockGetValues,
      trigger: mockTrigger,
      control: {},
    }),
    FormProvider: ({ children }: { children: ReactNode }) => children,
  };
});

const defaultGetValues = () => ({
  cessacao: {
    numero_portaria: "123",
    ano: "2026",
    numero_sei: "SEI",
    data_inicio: new Date(),
    a_pedido: "nao",
  },
});

describe("CessacaoPage", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    buscarDescricoesMock.mockImplementation(descricoesFalsas);
    mockUseFetch.mockReturnValue({
      data: mockDesignacao,
      isLoading: false,
    });
    mockGetValues.mockImplementation(defaultGetValues);
    vi.mocked(gerarPreviewTextoSeiAction).mockResolvedValue({
      success: true,
      data: { modelo_portaria_id: 9, texto: textoPreviewPadrao },
    });
  });

  it("renderiza página corretamente", () => {
    render(<CessacaoPage />);

    expect(screen.getByTestId("page-header")).toBeInTheDocument();
    expect(screen.getByTestId("resumo-portaria")).toBeInTheDocument();
    expect(screen.getByTestId("resumo-indicado")).toBeInTheDocument();
    expect(screen.getByTestId("resumo-titular")).toBeInTheDocument();
    expect(screen.getByTestId("cessacao-fields")).toBeInTheDocument();
  });

  it("busca a prévia do texto SEI no back ao gerar o trecho", async () => {
    mockTrigger.mockResolvedValue(true);

    render(<CessacaoPage />);

    await userEvent.click(screen.getByText("Trechos para o SEI"));

    await screen.findByTestId("editor-sei");

    expect(gerarPreviewTextoSeiAction).toHaveBeenCalledWith(
      expect.objectContaining({
        tipo_portaria: "CESSACAO",
        tipo_ato_pai: "DESIGNACAO",
        codigo_hierarquico: "093100",
        ue: "019261",
        indicado_codigo_ue_cargo_base: "094765",
        indicado_codigo_ue_lotacao: "019261",
        indicado_possui_cargo_sobreposto: true,
        // Sem cargo_vaga, o cargo a ser ocupado é o do titular.
        codigo_cargo: "1",
      })
    );
    const chamada = vi.mocked(gerarPreviewTextoSeiAction).mock.calls.at(-1)?.[0];
    expect(chamada?.dados).not.toHaveProperty("NA_UNIDADE");
    expect(chamada?.dados).not.toHaveProperty("NA_UNIDADE_PROPONENTE");
  });

  it("envia tipo_cargo=CARGO_VAGO quando a designação de origem tem tipo_vaga VAGO", async () => {
    mockTrigger.mockResolvedValue(true);
    mockUseFetch.mockReturnValue({
      data: { ...mockDesignacao, tipo_vaga: "VAGO" },
      isLoading: false,
    });

    render(<CessacaoPage />);

    await userEvent.click(screen.getByText("Trechos para o SEI"));
    await screen.findByTestId("editor-sei");

    expect(gerarPreviewTextoSeiAction).toHaveBeenCalledWith(
      expect.objectContaining({ tipo_cargo: "CARGO_VAGO" })
    );
  });

  it("envia tipo_cargo=CARGO_DISPONIVEL quando a designação de origem tem tipo_vaga DISPONIVEL", async () => {
    mockTrigger.mockResolvedValue(true);
    mockUseFetch.mockReturnValue({
      data: { ...mockDesignacao, tipo_vaga: "DISPONIVEL" },
      isLoading: false,
    });

    render(<CessacaoPage />);

    await userEvent.click(screen.getByText("Trechos para o SEI"));
    await screen.findByTestId("editor-sei");

    expect(gerarPreviewTextoSeiAction).toHaveBeenCalledWith(
      expect.objectContaining({ tipo_cargo: "CARGO_DISPONIVEL" })
    );
  });

  it("abre editor e permite salvar incluindo o texto e o modelo gerados", async () => {
    mockTrigger.mockResolvedValue(true);
    mockMutateAsync.mockResolvedValueOnce({});

    render(<CessacaoPage />);

    await userEvent.click(screen.getByText("Trechos para o SEI"));

    await screen.findByTestId("editor-sei");

    await userEvent.click(screen.getByText("Salvar"));

    await waitFor(() => {
      expect(mockMutateAsync).toHaveBeenCalledWith(
        expect.objectContaining({
          textoSei: textoPreviewPadrao,
          modeloPortaria: 9,
        })
      );
      expect(mockRouterPush).toHaveBeenCalled();
    });
  });

  it("não gera portaria se trigger for inválido", async () => {
    mockTrigger.mockResolvedValue(false);

    render(<CessacaoPage />);

    await userEvent.click(screen.getByText("Trechos para o SEI"));

    await waitFor(() => {
      expect(screen.queryByText("PORTARIA")).not.toBeInTheDocument();
    });
    expect(gerarPreviewTextoSeiAction).not.toHaveBeenCalled();
  });

  it("busca as descrições dos cargos da designação antes de gerar a prévia", async () => {
    mockTrigger.mockResolvedValue(true);

    render(<CessacaoPage />);
    await userEvent.click(screen.getByText("Trechos para o SEI"));
    await screen.findByTestId("editor-sei");

    expect(buscarDescricoesMock).toHaveBeenCalledWith(codigosCargosDaDesignacao(mockDesignacao as never));
  });

  it("mostra erro e não gera a portaria quando a consulta dos cargos falha", async () => {
    vi.spyOn(console, "error").mockImplementation(() => undefined);
    mockTrigger.mockResolvedValue(true);
    buscarDescricoesMock.mockRejectedValueOnce(new Error("falha de rede"));

    render(<CessacaoPage />);
    await userEvent.click(screen.getByText("Trechos para o SEI"));

    await waitFor(() =>
      expect(mockNotificationError).toHaveBeenCalledWith({ title: MENSAGEM_ERRO_DESCRICOES_CARGOS })
    );
    expect(gerarPreviewTextoSeiAction).not.toHaveBeenCalled();
    expect(screen.queryByTestId("editor-sei")).not.toBeInTheDocument();
  });

  it("exibe notificação de erro quando a prévia falha e não mostra o editor", async () => {
    mockTrigger.mockResolvedValue(true);
    vi.mocked(gerarPreviewTextoSeiAction).mockResolvedValueOnce({
      success: false,
      error: "Não há modelo de portaria ativo cadastrado para este tipo de ato.",
    });

    render(<CessacaoPage />);

    await userEvent.click(screen.getByText("Trechos para o SEI"));

    await waitFor(() => {
      expect(mockNotificationError).toHaveBeenCalledWith({
        title: "Erro ao gerar o texto da portaria: Não há modelo de portaria ativo cadastrado para este tipo de ato.",
      });
    });
    expect(screen.queryByText("PORTARIA")).not.toBeInTheDocument();
  });

  it("gera conteúdo da portaria a partir do texto retornado pelo back", async () => {
    mockTrigger.mockResolvedValue(true);

    render(<CessacaoPage />);

    await userEvent.click(screen.getByText("Trechos para o SEI"));

    const editor = await screen.findByTestId("editor-sei");

    expect(editor).toHaveTextContent("PORTARIA");
  });

  it("exibe loader quando isLoading é true", () => {
    mockUseFetch.mockReturnValue({ data: undefined, isLoading: true });

    render(<CessacaoPage />);

    expect(screen.queryByTestId("page-header")).not.toBeInTheDocument();
  });

  it("exibe mensagem de erro quando salvar falha", async () => {
    mockTrigger.mockResolvedValue(true);
    mockMutateAsync.mockRejectedValueOnce(new Error("Erro de rede"));

    render(<CessacaoPage />);

    await userEvent.click(screen.getByText("Trechos para o SEI"));
    await screen.findByTestId("editor-sei");
    await userEvent.click(screen.getByText("Salvar"));

    await waitFor(() => {
      expect(mockNotificationError).toHaveBeenCalledWith({ title: "Erro de rede" });
    });
  });

  it("exibe mensagem padrão quando salvar falha com erro não tipado", async () => {
    mockTrigger.mockResolvedValue(true);
    mockMutateAsync.mockRejectedValueOnce("falha desconhecida");

    render(<CessacaoPage />);

    await userEvent.click(screen.getByText("Trechos para o SEI"));
    await screen.findByTestId("editor-sei");
    await userEvent.click(screen.getByText("Salvar"));

    await waitFor(() => {
      expect(mockNotificationError).toHaveBeenCalledWith({ title: "Erro ao salvar" });
    });
  });

  it("exibe 'Não há servidor titular' quando titular tem strings vazias", () => {
    mockUseFetch.mockReturnValue({
      data: {
        ...mockDesignacao,
        titular_nome_servidor: "",
        titular_rf: "",
      },
      isLoading: false,
    });

    render(<CessacaoPage />);

    expect(screen.getByText("Não há servidor titular")).toBeInTheDocument();
  });

  it("exibe 'Não há servidor titular' quando titular_nome_servidor é apenas espaços", () => {
    mockUseFetch.mockReturnValue({
      data: {
        ...mockDesignacao,
        titular_nome_servidor: "   ",
        titular_rf: "111",
      },
      isLoading: false,
    });

    render(<CessacaoPage />);

    expect(screen.getByText("Não há servidor titular")).toBeInTheDocument();
  });

  it("exibe 'Não há servidor titular' quando titular_nome_servidor é null", () => {
    mockUseFetch.mockReturnValue({
      data: {
        ...mockDesignacao,
        titular_nome_servidor: null,
        titular_rf: "111",
      },
      isLoading: false,
    });

    render(<CessacaoPage />);

    expect(screen.getByText("Não há servidor titular")).toBeInTheDocument();
  });

  it("exibe 'Não há servidor titular' quando titular_rf é null", () => {
    mockUseFetch.mockReturnValue({
      data: {
        ...mockDesignacao,
        titular_nome_servidor: "Titular Teste",
        titular_rf: null,
      },
      isLoading: false,
    });

    render(<CessacaoPage />);

    expect(screen.getByText("Não há servidor titular")).toBeInTheDocument();
  });

  it("não renderiza resumos quando designacao é undefined", () => {
    mockUseFetch.mockReturnValue({ data: undefined, isLoading: false });

    render(<CessacaoPage />);

    expect(screen.queryByTestId("resumo-portaria")).not.toBeInTheDocument();
    expect(screen.queryByTestId("resumo-indicado")).not.toBeInTheDocument();
    expect(screen.queryByTestId("resumo-titular")).not.toBeInTheDocument();
  });

  it("constrói dadosTitular com titular_codigo_cargo_sobreposto nulo usando fallback 0", () => {
    mockUseFetch.mockReturnValue({
      data: {
        ...mockDesignacao,
        titular_codigo_cargo_sobreposto: null,
      },
      isLoading: false,
    });

    render(<CessacaoPage />);

    expect(screen.getByTestId("resumo-titular")).toBeInTheDocument();
  });

  it("preenche valores vazios quando a cessação vinculada não possui dados", () => {
    mockUseFetch.mockReturnValue({
      data: {
        ...mockDesignacao,
        cessacao: {
          numero_portaria: null,
          ano_vigente: null,
          sei_numero: null,
          a_pedido: false,
          data_cessacao: "",
          remocao: false,
          aposentadoria: false,
          doc: null,
        },
      },
      isLoading: false,
    });

    render(<CessacaoPage />);

    expect(screen.getByTestId("page-header")).toBeInTheDocument();
  });

  it("mapeia corretamente todos os valores da cessação vinculada", () => {
    const result = gerarFormValuesCessacao({
      numero_portaria: 456,
      ano_vigente: "2025",
      sei_numero: "SEI-CESS",
      a_pedido: true,
      data_cessacao: "2026-03-10",
      remocao: true,
      aposentadoria: true,
      doc: "DOC-CESS",
    } as Cessacao);

    expect(result).toEqual({
      numero_portaria: "456",
      ano: "2025",
      numero_sei: "SEI-CESS",
      a_pedido: "sim",
      data_inicio: new Date("2026/03/10"),
      remocao: "sim",
      aposentadoria: "sim",
      doc: "DOC-CESS",
    });
  });

  it("usa fallbacks quando a cessação é indefinida", () => {
    const result = gerarFormValuesCessacao(undefined);

    expect(result).toEqual({
      numero_portaria: "",
      ano: new Date().getFullYear().toString(),
      numero_sei: "",
      a_pedido: "nao",
      data_inicio: undefined,
      remocao: "nao",
      aposentadoria: "nao",
      doc: "",
    });
  });

  it("repassa o impedimento_display para o resumo da portaria", () => {
    mockUseFetch.mockReturnValue({
      data: {
        ...mockDesignacao,
        impedimento_display: "Licença médica",
      },
      isLoading: false,
    });

    render(<CessacaoPage />);

    expect(resumoPortariaSpy).toHaveBeenCalledWith({
      defaultValues: expect.objectContaining({
        impedimento_substituicao: "Licença médica",
      }),
    });
  });

  it("usa o id da cessação existente ao salvar uma edição", async () => {
    mockTrigger.mockResolvedValue(true);
    mockMutateAsync.mockResolvedValueOnce({});
    mockUseFetch.mockReturnValue({
      data: {
        ...mockDesignacao,
        cessacao: { id: 55 },
      },
      isLoading: false,
    });

    render(<CessacaoPage />);

    await userEvent.click(screen.getByText("Trechos para o SEI"));
    await screen.findByTestId("editor-sei");
    await userEvent.click(screen.getByText("Salvar"));

    await waitFor(() => {
      expect(mockMutateAsync).toHaveBeenCalledWith(
        expect.objectContaining({
          designacaoId: 1,
          id: "55",
        }),
      );
    });
  });
});
