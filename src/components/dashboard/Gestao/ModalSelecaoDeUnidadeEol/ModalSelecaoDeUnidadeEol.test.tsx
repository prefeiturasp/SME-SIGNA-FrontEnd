import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { useForm } from "react-hook-form";
import type { ReactNode } from "react";
import ModalSelecaoDeUnidadeEol from "./ModalSelecaoDeUnidadeEol";
import type { formSchemaSelecaoDeUnidadeEolData } from "./formSchemaSelecaoDeUnidadeEol";

const { useModalMock, onSubmitFormMock, onChangeDreMock, handleCloseMock } = vi.hoisted(() => ({
  useModalMock: vi.fn(),
  onSubmitFormMock: vi.fn(),
  onChangeDreMock: vi.fn(),
  handleCloseMock: vi.fn(),
}));

vi.mock("@/hooks/useModalSelecaoDeUnidadeEol", () => ({
  useModalSelecaoDeUnidadeEol: (params: unknown) => useModalMock(params),
}));

vi.mock("@/components/ui/dialog", () => ({
  Dialog: ({ open, children }: { open?: boolean; children: ReactNode }) =>
    open ? <div data-testid="dialog">{children}</div> : null,
  DialogContent: ({ children }: { children: ReactNode }) => <div>{children}</div>,
  DialogHeader: ({ children }: { children: ReactNode }) => <div>{children}</div>,
  DialogTitle: ({ children }: { children: ReactNode }) => <h3>{children}</h3>,
  DialogDescription: ({ children }: { children: ReactNode }) => <p>{children}</p>,
}));

interface ComboboxMockProps {
  value: string;
  options: { value: string; label: string }[];
  onChange: (value: string) => void;
  disabled?: boolean;
  placeholder?: string;
  "data-testid"?: string;
}

vi.mock("@/components/ui/Combobox", () => ({
  Combobox: ({ value, options, onChange, disabled, placeholder, "data-testid": testId }: ComboboxMockProps) => (
    <select
      aria-label={placeholder}
      data-testid={testId}
      value={value}
      disabled={disabled}
      onChange={(event) => onChange(event.target.value)}
    >
      <option value="">{placeholder}</option>
      {options.map((option) => (
        <option key={option.value} value={option.value}>
          {option.label}
        </option>
      ))}
    </select>
  ),
}));

interface EstadoHook {
  codigoDre?: string;
  isLoadingDres?: boolean;
  isLoadingUes?: boolean;
  isVerificando?: boolean;
  valores?: formSchemaSelecaoDeUnidadeEolData;
}

const Modal = ({
  estado = {},
  onCadastrarSemEol,
}: {
  estado?: EstadoHook;
  onCadastrarSemEol?: () => void;
}) => {
  const form = useForm<formSchemaSelecaoDeUnidadeEolData>({
    defaultValues: estado.valores ?? { codigo_dre: "", codigo_ue: "" },
  });
  useModalMock.mockReturnValue({
    form,
    onSubmitForm: onSubmitFormMock,
    onChangeDre: onChangeDreMock,
    handleClose: handleCloseMock,
    codigoDre: estado.codigoDre ?? "",
    dresOpcoes: [{ value: "108100", label: "BT - BUTANTA" }],
    uesOpcoes: [{ value: "090450", label: "EMEF - PROF JOAO" }],
    isLoadingDres: estado.isLoadingDres ?? false,
    isLoadingUes: estado.isLoadingUes ?? false,
    isVerificando: estado.isVerificando ?? false,
  });
  return (
    <ModalSelecaoDeUnidadeEol
      isOpen
      onClose={vi.fn()}
      onConfirm={vi.fn()}
      onCadastrarSemEol={onCadastrarSemEol}
    />
  );
};

describe("ModalSelecaoDeUnidadeEol", () => {
  beforeEach(() => vi.clearAllMocks());

  it("não renderiza fechado", () => {
    useModalMock.mockReturnValue({
      form: { control: {}, handleSubmit: vi.fn() },
      dresOpcoes: [],
      uesOpcoes: [],
    });
    const { container } = render(<ModalSelecaoDeUnidadeEol isOpen={false} onClose={vi.fn()} />);

    expect(container).toBeEmptyDOMElement();
  });

  it("mostra a UE desabilitada até escolher a DRE", () => {
    render(<Modal />);

    expect(screen.getByText("Selecione uma unidade")).toBeInTheDocument();
    expect(screen.getByTestId("select-ue-eol")).toBeDisabled();
    expect(screen.getByLabelText("Selecione")).toBeInTheDocument();
    expect(screen.queryByTestId("botao-cadastrar-sem-eol")).not.toBeInTheDocument();
  });

  it("avisa o hook ao trocar a DRE", () => {
    render(<Modal />);

    fireEvent.change(screen.getByTestId("select-dre-eol"), { target: { value: "108100" } });

    expect(onChangeDreMock).toHaveBeenCalled();
  });

  it("habilita a UE depois da DRE e submete a seleção", async () => {
    render(<Modal estado={{ codigoDre: "108100", valores: { codigo_dre: "108100", codigo_ue: "" } }} />);

    const ue = screen.getByTestId("select-ue-eol");
    expect(ue).toBeEnabled();
    expect(screen.getByText("Unidade educacional")).toBeInTheDocument();
    expect(screen.getByLabelText("Digite o nome da unidade educacional")).toBeInTheDocument();
    fireEvent.change(ue, { target: { value: "090450" } });
    fireEvent.click(screen.getByTestId("botao-continuar-selecao-de-unidade"));

    await waitFor(() =>
      expect(onSubmitFormMock).toHaveBeenCalledWith(
        { codigo_dre: "108100", codigo_ue: "090450" },
        expect.anything()
      )
    );
  });

  it("mostra carregamento e desabilita Continuar enquanto busca", () => {
    render(<Modal estado={{ isLoadingDres: true, isLoadingUes: true }} />);

    expect(screen.queryByTestId("select-dre-eol")).not.toBeInTheDocument();
    expect(screen.queryByTestId("select-ue-eol")).not.toBeInTheDocument();
    expect(screen.getByTestId("botao-continuar-selecao-de-unidade")).toBeDisabled();
  });

  it("desabilita Continuar enquanto verifica duplicidade", () => {
    render(<Modal estado={{ isVerificando: true }} />);

    expect(screen.getByTestId("botao-continuar-selecao-de-unidade")).toBeDisabled();
  });

  it("cancela", () => {
    render(<Modal />);

    fireEvent.click(screen.getByTestId("botao-cancelar-selecao-de-unidade"));

    expect(handleCloseMock).toHaveBeenCalled();
  });

  it("fecha e abre o cadastro manual", () => {
    const onCadastrarSemEol = vi.fn();
    render(<Modal onCadastrarSemEol={onCadastrarSemEol} />);

    expect(screen.getByText(/A unidade não está no EOL\?/)).toBeInTheDocument();
    expect(screen.getByTestId("botao-cadastrar-sem-eol")).toHaveTextContent("Cadastre manualmente");
    fireEvent.click(screen.getByTestId("botao-cadastrar-sem-eol"));

    expect(handleCloseMock).toHaveBeenCalled();
    expect(onCadastrarSemEol).toHaveBeenCalled();
  });
});
