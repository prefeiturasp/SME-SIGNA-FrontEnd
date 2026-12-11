import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { vi, describe, it, expect, beforeEach } from "vitest";
import FormularioBuscaDesignacao from "./FormularioBuscaDesignacao";

describe("FormularioBuscaDesignacao", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("deve renderizar com os labels e placeholders padrão", () => {
    render(<FormularioBuscaDesignacao onBuscaDesignacao={vi.fn()} />);

    expect(screen.getByText("RF do servidor indicado")).toBeInTheDocument();
    expect(screen.getByPlaceholderText("Entre com RF")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /Pesquisar/i })).toBeInTheDocument();
  });

  it("deve renderizar com labels e placeholders customizados via props", () => {
    render(
      <FormularioBuscaDesignacao 
        onBuscaDesignacao={vi.fn()} 
        label="Novo Label" 
        placeholder="Novo Placeholder"
      />
    );

    expect(screen.getByText("Novo Label")).toBeInTheDocument();
    expect(screen.getByPlaceholderText("Novo Placeholder")).toBeInTheDocument();
  });

  it("deve exibir mensagem de erro quando o RF for inválido (validação do schema)", async () => {
    const user = userEvent.setup();
    render(<FormularioBuscaDesignacao onBuscaDesignacao={vi.fn()} />);

    const button = screen.getByRole("button", { name: /Pesquisar/i });
    
    await user.click(button);

    await waitFor(() => {
      expect(document.body).toContainAnyByText(/obrigatório|inválido/i);
    });
  });

  it("deve chamar onBuscaDesignacao apenas quando o campo for válido", async () => {
    const onBuscaDesignacao = vi.fn();
    const user = userEvent.setup();

    render(<FormularioBuscaDesignacao onBuscaDesignacao={onBuscaDesignacao} />);

    const input = screen.getByPlaceholderText("Entre com RF");
    const button = screen.getByRole("button", { name: /Pesquisar/i });

    // Digita um valor válido
    await user.type(input, "1234567");
    await user.click(button);

    await waitFor(() => {
      expect(onBuscaDesignacao).toHaveBeenCalledWith({
        rf: "1234567",
      });
    });
    
    expect(onBuscaDesignacao).toHaveBeenCalledTimes(1);
  });

  it("exibe estado de carregamento durante a busca", async () => {
    const user = userEvent.setup();
    let resolver!: () => void;
    const onBuscaDesignacao = vi.fn(
      () =>
        new Promise<void>((resolve) => {
          resolver = resolve;
        })
    );

    render(<FormularioBuscaDesignacao onBuscaDesignacao={onBuscaDesignacao} />);

    await user.type(screen.getByTestId("input-rf"), "9999999");
    await user.click(screen.getByTestId("botao-pesquisar-servidor"));

    expect(screen.getByText("Pesquisando...")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /Pesquisando/i })).toBeDisabled();

    resolver();
    await waitFor(() =>
      expect(screen.getByRole("button", { name: /Pesquisar/i })).toBeEnabled()
    );
  });

  it("preenche o RF quando os valores padrão chegam depois da renderização", () => {
    const onBusca = vi.fn();
    const { rerender } = render(<FormularioBuscaDesignacao onBuscaDesignacao={onBusca} />);

    expect(screen.getByPlaceholderText("Entre com RF")).toHaveValue("");

    rerender(
      <FormularioBuscaDesignacao onBuscaDesignacao={onBusca} defaultValues={{ rf: "1234567" }} />
    );

    expect(screen.getByPlaceholderText("Entre com RF")).toHaveValue("1234567");
  });
});
