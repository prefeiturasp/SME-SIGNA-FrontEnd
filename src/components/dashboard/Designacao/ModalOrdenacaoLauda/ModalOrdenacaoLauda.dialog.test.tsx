import type { ReactNode } from "react";
import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import ModalOrdenacaoLauda from "./ModalOrdenacaoLauda";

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

describe("ModalOrdenacaoLauda com Dialog e botões simulados", () => {
  it("não confirma quando nenhuma ordenação foi escolhida", () => {
    const onCancelar = vi.fn();
    const onConfirmar = vi.fn();
    render(<ModalOrdenacaoLauda open onCancelar={onCancelar} onConfirmar={onConfirmar} />);

    fireEvent.click(screen.getByTestId("botao-confirmar-ordenacao-lauda"));

    expect(onConfirmar).not.toHaveBeenCalled();
  });

  it("não cancela quando o Dialog informa abertura", () => {
    const onCancelar = vi.fn();
    render(<ModalOrdenacaoLauda open onCancelar={onCancelar} onConfirmar={vi.fn()} />);

    fireEvent.click(screen.getByTestId("dialog-abrir"));

    expect(onCancelar).not.toHaveBeenCalled();
  });
});
