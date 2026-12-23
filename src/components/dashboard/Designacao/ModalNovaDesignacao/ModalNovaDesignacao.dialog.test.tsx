import type { ReactNode } from "react";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";

import ModalNovaDesignacao from "./ModalNovaDesignacao";

vi.mock("./AutocompleteUnidadeCadastrada", () => ({
  default: () => <div data-testid="autocomplete-unidade" />,
}));

vi.mock("@/components/ui/dialog", () => ({
  Dialog: ({ children, onOpenChange }: { children: ReactNode; onOpenChange: (aberto: boolean) => void }) => (
    <div>
      <button type="button" data-testid="dialog-abrir" onClick={() => onOpenChange(true)}>abrir</button>
      <button type="button" data-testid="dialog-fechar" onClick={() => onOpenChange(false)}>fechar</button>
      {children}
    </div>
  ),
  DialogContent: ({ children }: { children: ReactNode }) => <div>{children}</div>,
  DialogHeader: ({ children }: { children: ReactNode }) => <div>{children}</div>,
  DialogTitle: ({ children }: { children: ReactNode }) => <h2>{children}</h2>,
  DialogDescription: ({ children }: { children: ReactNode }) => <p>{children}</p>,
  DialogFooter: ({ children }: { children: ReactNode }) => <div>{children}</div>,
}));

vi.mock("@/components/ui/button", () => ({
  Button: ({
    children,
    onClick,
    "data-testid": dataTestId,
  }: {
    children: ReactNode;
    onClick?: () => void;
    "data-testid"?: string;
  }) => (
    <button type="button" onClick={onClick} data-testid={dataTestId}>
      {children}
    </button>
  ),
}));

const onOpenChange = vi.fn();
const onContinuar = vi.fn();

describe("ModalNovaDesignacao com Dialog e botões simulados", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    render(<ModalNovaDesignacao open onOpenChange={onOpenChange} onContinuar={onContinuar} />);
  });

  it("repassa a abertura mantendo a opção selecionada", async () => {
    await userEvent.click(screen.getByTestId("opcao-novo_cadastro"));
    await userEvent.click(screen.getByTestId("dialog-abrir"));

    expect(onOpenChange).toHaveBeenCalledWith(true);
    expect(screen.getByTestId("opcao-novo_cadastro")).toBeChecked();
  });

  it("não continua quando nenhuma opção foi selecionada", async () => {
    await userEvent.click(screen.getByTestId("botao-continuar-nova-designacao"));

    expect(onContinuar).not.toHaveBeenCalled();
  });

  it("não continua com 'unidade já cadastrada' sem unidade escolhida", async () => {
    await userEvent.click(screen.getByTestId("opcao-unidade_cadastrada"));
    await userEvent.click(screen.getByTestId("botao-continuar-nova-designacao"));

    expect(onContinuar).not.toHaveBeenCalled();
  });
});
