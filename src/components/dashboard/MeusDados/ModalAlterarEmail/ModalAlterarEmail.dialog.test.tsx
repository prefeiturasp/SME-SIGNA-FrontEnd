import type { ReactNode } from "react";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";

import ModalAlterarEmail from "./ModalAlterarEmail";

vi.mock("@/hooks/useAtualizarEmail", () => ({
  default: () => ({ mutateAsync: vi.fn(), isPending: false }),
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

describe("ModalAlterarEmail ao mudar o estado do Dialog", () => {
  it("repassa a abertura sem limpar o formulário", async () => {
    const onOpenChange = vi.fn();
    render(
      <ModalAlterarEmail open onOpenChange={onOpenChange} currentMail="usuario@sme.prefeitura.sp.gov.br" />
    );

    const input = screen.getByTestId("input-email");
    await userEvent.clear(input);
    await userEvent.type(input, "novo@sme.prefeitura.sp.gov.br");
    await userEvent.click(screen.getByTestId("dialog-abrir"));

    expect(onOpenChange).toHaveBeenCalledWith(true);
    expect(input).toHaveValue("novo@sme.prefeitura.sp.gov.br");
  });
});
