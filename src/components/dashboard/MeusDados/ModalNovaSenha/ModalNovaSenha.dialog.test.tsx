import type { ReactNode } from "react";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";

import ModalNovaSenha from "./ModalNovaSenha";

vi.mock("@/hooks/useAtualizarSenha", () => ({
  default: () => ({ mutateAsync: vi.fn(), isPending: false }),
}));

vi.mock("@/components/providers/NotificationProvider", () => ({
  useAppNotification: () => ({ success: vi.fn() }),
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

describe("ModalNovaSenha ao mudar o estado do Dialog", () => {
  it("repassa a abertura sem limpar o formulário", async () => {
    const onOpenChange = vi.fn();
    render(<ModalNovaSenha open onOpenChange={onOpenChange} />);

    const campoSenhaAtual = screen.getByPlaceholderText("Digite a senha atual");
    await userEvent.type(campoSenhaAtual, "SenhaAtual@1");
    await userEvent.click(screen.getByTestId("dialog-abrir"));

    expect(onOpenChange).toHaveBeenCalledWith(true);
    expect(campoSenhaAtual).toHaveValue("SenhaAtual@1");
  });
});
