import React from "react";
import { act, fireEvent, render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import CadastrarCargoBase from "./page";

const pushMock = vi.fn();
const pageHeaderSpy = vi.fn();
const principalSpy = vi.fn();
const secundarioSpy = vi.fn();
const moduloSpy = vi.fn();
const stepperSpy = vi.fn();
let searchParamId: string | null = null;
let searchParamCodigoCargo: string | null = null;

type OnValid = (payload: unknown) => void;
type OnInvalid = (errors: Record<string, unknown>) => void;

const handleSubmitMock = vi.fn((onValid: OnValid, _onInvalid?: OnInvalid) => (event?: Event) => {
  event?.preventDefault();
  onValid({ enviado: true });
});
const triggerMock = vi.fn(async () => true);
const onSubmitFormMock = vi.fn();
const useCriarEditarCargosBaseMock = vi.fn();
const useBuscarTiposUnidadeEducacionalMock = vi.fn();

vi.mock("next/navigation", () => ({
  useRouter: () => ({ push: pushMock }),
  useSearchParams: () => ({
    get: (key: string) => {
      if (key === "id") return searchParamId;
      if (key === "codigo_cargo") return searchParamCodigoCargo;
      return null;
    },
  }),
}));

vi.mock("@/hooks/useCriarEditarCargosBase", () => ({
  useCriarEditarCargosBase: (...args: unknown[]) => useCriarEditarCargosBaseMock(...args),
}));

vi.mock("@/hooks/useBuscarTiposUnidadeEducacional", () => ({
  useBuscarTiposUnidadeEducacional: () => useBuscarTiposUnidadeEducacionalMock(),
}));

vi.mock("@/components/ui/FullPageLoader", () => ({
  default: () => <div data-testid="full-page-loader" />,
}));

vi.mock("react-hook-form", () => ({
  FormProvider: ({ children }: { children: React.ReactNode }) => <>{children}</>,
}));

vi.mock("@/components/dashboard/PageHeader/PageHeader", () => ({
  default: (props: Record<string, unknown>) => {
    pageHeaderSpy(props);
    return (
      <header>
        <span data-testid="page-title">{props.title as React.ReactNode}</span>
        {props.createButton as React.ReactNode}
      </header>
    );
  },
}));

vi.mock("@/components/ui/button", () => ({
  Button: ({ children, ...rest }: { children: React.ReactNode; [key: string]: unknown }) => (
    <button {...rest}>{children}</button>
  ),
}));

vi.mock("@/components/dashboard/FundoBranco/QuadroBranco", () => ({
  default: ({ children, className }: { children: React.ReactNode; className?: string }) => (
    <section data-testid="quadro-branco" className={className}>
      {children}
    </section>
  ),
}));

vi.mock("@/components/ui/CardEtapas/CardEtapas", () => ({
  default: (props: { etapaAtual: number }) => {
    stepperSpy(props);
    return <div data-testid="stepper" data-current={props.etapaAtual} />;
  },
}));

vi.mock("@/components/dashboard/Gestao/FormCargosBase/FormCargosBasePrincipal", () => ({
  default: (props: { CargosBaseOpcoes: Array<{ codigoCargo: number; nomeCargo: string }> }) => {
    principalSpy(props);
    return <div data-testid="form-principal">form principal</div>;
  },
}));

vi.mock("@/components/dashboard/Gestao/FormCargosBase/FormCargosBaseSecundario", () => ({
  default: () => {
    secundarioSpy();
    return <div data-testid="form-secundario">form secundario</div>;
  },
}));

vi.mock("@/components/dashboard/Gestao/FormCargosBase/FormCargosBaseModulo", () => ({
  default: () => {
    moduloSpy();
    return <div data-testid="form-modulo">form modulo</div>;
  },
}));

const mockHook = (overrides: Record<string, unknown> = {}) => {
  useCriarEditarCargosBaseMock.mockReturnValue({
    form: {
      handleSubmit: handleSubmitMock,
      trigger: triggerMock,
    },
    onSubmitForm: onSubmitFormMock,
    CargosBaseOpcoes: [{ codigoCargo: 1, nomeCargo: "Cargo A" }],
    isLoadingEditarCargosBase: false,
    isLoadingCargosBase: false,
    ...overrides,
  });
};

const passoAtual = () => screen.getByTestId("stepper").getAttribute("data-current");
const cardDoPasso = (testId: string) => screen.getByTestId(testId).closest("section");

const clicarProximo = async () => {
  await act(async () => {
    fireEvent.click(screen.getByTestId("btn-proximo"));
  });
};

describe("Página de cadastro de cargo base", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    searchParamId = null;
    searchParamCodigoCargo = null;
    triggerMock.mockResolvedValue(true);
    useBuscarTiposUnidadeEducacionalMock.mockReturnValue({ isLoading: false });
    mockHook();
  });

  it("não mostra o loading quando as informações da tela já carregaram", () => {
    const { container } = render(<CadastrarCargoBase />);

    expect(screen.queryByTestId("full-page-loader")).not.toBeInTheDocument();
    expect(container.querySelector("form")).toHaveAttribute("aria-busy", "false");
  });

  it.each([
    ["os cargos do EOL", { isLoadingCargosBase: true }, false],
    ["o cargo base em edição", { isLoadingEditarCargosBase: true }, false],
    ["os tipos de UE", {}, true],
  ])("mostra o loading enquanto carrega %s", (_descricao, estadoHook, carregandoTiposUe) => {
    mockHook(estadoHook);
    useBuscarTiposUnidadeEducacionalMock.mockReturnValue({ isLoading: carregandoTiposUe });

    const { container } = render(<CadastrarCargoBase />);

    expect(screen.getByTestId("full-page-loader")).toBeInTheDocument();
    expect(container.querySelector("form")).toHaveAttribute("aria-busy", "true");
    expect(screen.getByTestId("form-principal")).toBeInTheDocument();
  });

  it("tira o loading quando o carregamento termina", () => {
    mockHook({ isLoadingCargosBase: true });
    const { rerender } = render(<CadastrarCargoBase />);
    expect(screen.getByTestId("full-page-loader")).toBeInTheDocument();

    mockHook();
    rerender(<CadastrarCargoBase />);

    expect(screen.queryByTestId("full-page-loader")).not.toBeInTheDocument();
  });

  it("renderiza header, card de etapas no passo 1 e os três passos (só o primeiro visível)", () => {
    render(<CadastrarCargoBase />);

    expect(screen.getByTestId("page-title")).toHaveTextContent("Cadastrar cargo base");
    expect(screen.getByTestId("btn-voltar")).toHaveTextContent("Cancelar");
    expect(screen.getByTestId("btn-anterior")).toHaveTextContent("Anterior");
    expect(screen.getByTestId("btn-anterior")).toBeDisabled();
    expect(screen.getByTestId("btn-proximo")).toHaveTextContent("Próximo");
    expect(screen.queryByTestId("botao-cadastrar-cargo")).not.toBeInTheDocument();

    expect(passoAtual()).toBe("0");
    expect(screen.getAllByTestId("quadro-branco")).toHaveLength(3);
    expect(cardDoPasso("form-principal")).not.toHaveClass("hidden");
    expect(cardDoPasso("form-secundario")).toHaveClass("hidden");
    expect(cardDoPasso("form-modulo")).toHaveClass("hidden");

    expect(pageHeaderSpy).toHaveBeenCalledWith(
      expect.objectContaining({
        showBackButton: false,
        breadcrumbs: [
          { title: "Início", href: "/" },
          { title: "Gestão", href: "/pages/gestao/cargos-base" },
          { title: "Cargos base", href: "/pages/gestao/cargos-base" },
          { title: "Cadastrar cargo base", href: "/" },
        ],
      }),
    );
    expect(principalSpy).toHaveBeenCalledWith({
      CargosBaseOpcoes: [{ codigoCargo: 1, nomeCargo: "Cargo A" }],
      isEditing: false,
      isLoading: false,
    });
    expect(secundarioSpy).toHaveBeenCalled();
    expect(moduloSpy).toHaveBeenCalled();
  });

  it("navega para a listagem ao clicar em cancelar", () => {
    render(<CadastrarCargoBase />);

    fireEvent.click(screen.getByTestId("btn-voltar"));
    expect(pushMock).toHaveBeenCalledWith("/pages/gestao/cargos-base");
  });

  it("valida os campos do passo 1 ao clicar em próximo e avança quando válido", async () => {
    render(<CadastrarCargoBase />);

    await clicarProximo();

    expect(triggerMock).toHaveBeenCalledWith([
      "codigo_cargo",
      "descricao_completa",
      "descricao_eol",
      "grupamento",
      "descricao_resumida",
      "situacao_funcional",
      "status",
      "provimento",
    ]);
    expect(passoAtual()).toBe("1");
    expect(cardDoPasso("form-principal")).toHaveClass("hidden");
    expect(cardDoPasso("form-secundario")).not.toHaveClass("hidden");
    expect(screen.getByTestId("btn-anterior")).not.toBeDisabled();
  });

  it("não avança quando a validação do passo falha", async () => {
    triggerMock.mockResolvedValue(false);
    render(<CadastrarCargoBase />);

    await clicarProximo();

    expect(passoAtual()).toBe("0");
    expect(cardDoPasso("form-principal")).not.toHaveClass("hidden");
  });

  it("valida os campos do passo 2 e chega ao passo 3 com o botão de cadastrar", async () => {
    render(<CadastrarCargoBase />);

    await clicarProximo();
    await clicarProximo();

    expect(triggerMock).toHaveBeenLastCalledWith([
      "quantidade_maxima_de_dias_de_licenca",
      "data_fim_periodo",
    ]);
    expect(passoAtual()).toBe("2");
    expect(cardDoPasso("form-modulo")).not.toHaveClass("hidden");
    expect(screen.queryByTestId("btn-proximo")).not.toBeInTheDocument();
    expect(screen.getByTestId("botao-cadastrar-cargo")).toHaveTextContent("Cadastrar cargo");
    expect(screen.getByTestId("botao-cadastrar-cargo")).toHaveAttribute("type", "submit");
  });

  it("volta um passo ao clicar em anterior", async () => {
    render(<CadastrarCargoBase />);

    await clicarProximo();
    expect(passoAtual()).toBe("1");

    fireEvent.click(screen.getByTestId("btn-anterior"));
    expect(passoAtual()).toBe("0");
    expect(screen.getByTestId("btn-anterior")).toBeDisabled();
  });

  it("submete o formulário no último passo", async () => {
    render(<CadastrarCargoBase />);

    await clicarProximo();
    await clicarProximo();

    fireEvent.click(screen.getByTestId("botao-cadastrar-cargo"));

    expect(handleSubmitMock).toHaveBeenCalledWith(onSubmitFormMock, expect.any(Function));
    expect(onSubmitFormMock).toHaveBeenCalledWith({ enviado: true });
  });

  it("volta para o passo do módulo quando o envio é inválido por erro no módulo", async () => {
    handleSubmitMock.mockImplementationOnce(
      (_onValid: OnValid, onInvalid?: OnInvalid) => (event?: Event) => {
        event?.preventDefault();
        onInvalid?.({ modulo: { turmas: [{ valor_final: { message: "Campo obrigatório." } }] } });
      },
    );
    render(<CadastrarCargoBase />);

    await clicarProximo();
    await clicarProximo();

    await act(async () => {
      fireEvent.click(screen.getByTestId("botao-cadastrar-cargo"));
    });

    expect(passoAtual()).toBe("2");
  });

  it("enter antes do último passo não envia e apenas avança", async () => {
    const { container } = render(<CadastrarCargoBase />);

    await act(async () => {
      fireEvent.submit(container.querySelector("form") as HTMLFormElement);
    });

    expect(handleSubmitMock).not.toHaveBeenCalled();
    expect(onSubmitFormMock).not.toHaveBeenCalled();
    expect(passoAtual()).toBe("1");
  });

  it("volta para o passo com erro quando o envio é inválido", async () => {
    handleSubmitMock.mockImplementationOnce(
      (_onValid: OnValid, onInvalid?: OnInvalid) => (event?: Event) => {
        event?.preventDefault();
        onInvalid?.({ grupamento: { message: "Campo obrigatório." } });
      },
    );
    render(<CadastrarCargoBase />);

    await clicarProximo();
    await clicarProximo();
    expect(passoAtual()).toBe("2");

    await act(async () => {
      fireEvent.click(screen.getByTestId("botao-cadastrar-cargo"));
    });

    expect(onSubmitFormMock).not.toHaveBeenCalled();
    expect(passoAtual()).toBe("0");
  });

  it("volta para o passo 2 quando o erro do envio é de um campo desse passo", async () => {
    handleSubmitMock.mockImplementationOnce(
      (_onValid: OnValid, onInvalid?: OnInvalid) => (event?: Event) => {
        event?.preventDefault();
        onInvalid?.({ data_fim_periodo: { message: "Campo obrigatório." } });
      },
    );
    render(<CadastrarCargoBase />);

    await clicarProximo();
    await clicarProximo();

    await act(async () => {
      fireEvent.click(screen.getByTestId("botao-cadastrar-cargo"));
    });

    expect(passoAtual()).toBe("1");
    expect(cardDoPasso("form-secundario")).not.toHaveClass("hidden");
  });

  it("continua no último passo quando o erro do envio não é de nenhum passo", async () => {
    handleSubmitMock.mockImplementationOnce(
      (_onValid: OnValid, onInvalid?: OnInvalid) => (event?: Event) => {
        event?.preventDefault();
        onInvalid?.({ campo_desconhecido: { message: "Erro." } });
      },
    );
    render(<CadastrarCargoBase />);

    await clicarProximo();
    await clicarProximo();

    await act(async () => {
      fireEvent.click(screen.getByTestId("botao-cadastrar-cargo"));
    });

    expect(passoAtual()).toBe("2");
  });

  it("informa a etapa atual ao card de etapas a cada navegação", async () => {
    render(<CadastrarCargoBase />);

    expect(stepperSpy).toHaveBeenLastCalledWith(expect.objectContaining({ etapaAtual: 0 }));

    await clicarProximo();
    expect(stepperSpy).toHaveBeenLastCalledWith(expect.objectContaining({ etapaAtual: 1 }));

    await clicarProximo();
    expect(stepperSpy).toHaveBeenLastCalledWith(expect.objectContaining({ etapaAtual: 2 }));

    fireEvent.click(screen.getByTestId("btn-anterior"));
    expect(stepperSpy).toHaveBeenLastCalledWith(expect.objectContaining({ etapaAtual: 1 }));
  });

  it("renderiza modo edição quando existe id na querystring", async () => {
    searchParamId = "77";
    mockHook({ CargosBaseOpcoes: [{ codigoCargo: 9, nomeCargo: "Cargo Editável" }] });

    render(<CadastrarCargoBase />);

    expect(useCriarEditarCargosBaseMock).toHaveBeenCalledWith(77, undefined);
    expect(screen.getByTestId("page-title")).toHaveTextContent("Editar cargo base");
    expect(pageHeaderSpy).toHaveBeenCalledWith(
      expect.objectContaining({
        breadcrumbs: [
          { title: "Início", href: "/" },
          { title: "Gestão", href: "/pages/gestao/cargos-base" },
          { title: "Cargos base", href: "/pages/gestao/cargos-base" },
          { title: "Editar cargo base", href: "/" },
        ],
      }),
    );
    expect(principalSpy).toHaveBeenCalledWith({
      CargosBaseOpcoes: [{ codigoCargo: 9, nomeCargo: "Cargo Editável" }],
      isEditing: true,
      isLoading: false,
    });

    await clicarProximo();
    await clicarProximo();

    expect(screen.getByTestId("botao-cadastrar-cargo")).toHaveTextContent("Salvar");
  });

  it("envia o cargo escolhido na querystring para pré-seleção no formulário", () => {
    searchParamCodigoCargo = "3360";

    render(<CadastrarCargoBase />);

    expect(useCriarEditarCargosBaseMock).toHaveBeenCalledWith(null, "3360");
    expect(screen.getByTestId("page-title")).toHaveTextContent("Cadastrar cargo base");
  });

  it("envia undefined quando a querystring não tem codigo_cargo", () => {
    render(<CadastrarCargoBase />);

    expect(useCriarEditarCargosBaseMock).toHaveBeenCalledWith(null, undefined);
  });

  it("desabilita próximo enquanto carrega os dados", () => {
    searchParamId = "77";
    mockHook({ isLoadingEditarCargosBase: true });

    render(<CadastrarCargoBase />);

    expect(screen.getByTestId("btn-proximo")).toBeDisabled();
    expect(principalSpy).toHaveBeenCalledWith(expect.objectContaining({ isLoading: true }));
  });

  it("desabilita o botão de cadastrar enquanto o envio está em andamento", async () => {
    mockHook({ isPending: true });

    render(<CadastrarCargoBase />);

    await clicarProximo();
    await clicarProximo();

    expect(screen.getByTestId("botao-cadastrar-cargo")).toBeDisabled();
  });

  it("desabilita o botão de cadastrar enquanto a lista de cargos do EOL carrega", async () => {
    const { rerender } = render(<CadastrarCargoBase />);

    await clicarProximo();
    await clicarProximo();
    expect(screen.getByTestId("botao-cadastrar-cargo")).not.toBeDisabled();

    mockHook({ isLoadingCargosBase: true });
    rerender(<CadastrarCargoBase />);

    expect(screen.getByTestId("botao-cadastrar-cargo")).toBeDisabled();
  });
});
