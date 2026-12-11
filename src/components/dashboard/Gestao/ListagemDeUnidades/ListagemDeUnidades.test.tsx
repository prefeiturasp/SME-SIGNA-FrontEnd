import { fireEvent, render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import ListagemDeUnidades from "./ListagemDeUnidades";
import type { UnidadeGestao } from "@/types/gestao";

// A tabela do antd usa ResizeObserver, que o jsdom não implementa.
globalThis.ResizeObserver ??= class {
  observe() {}
  unobserve() {}
  disconnect() {}
} as unknown as typeof ResizeObserver;

const { pushMock } = vi.hoisted(() => ({ pushMock: vi.fn() }));

vi.mock("next/navigation", () => ({
  useRouter: () => ({ push: pushMock }),
}));

const unidades: UnidadeGestao[] = [
  {
    id: 10,
    nome: "EMEF Professor Teste",
    codigo_hierarquico: "123456789012345",
    dre: "DRE BUTANTA",
    tipo_ue: "EMEF",
    codigo_ue: "090450",
    distrito: "BUTANTA",
    artigo: "a",
    observacoes: "",
    codigo_hierarquico_ate_2018: "",
    criado_em: "2026-11-01T10:00:00Z",
    atualizado_em: "2026-11-02T10:00:00Z",
  },
  {
    id: 11,
    nome: "CEI Sem Código",
    codigo_hierarquico: "999999999999999",
    dre: "DRE PENHA",
    tipo_ue: "CEI",
    codigo_ue: "",
    distrito: "",
    artigo: "o",
    observacoes: "",
    codigo_hierarquico_ate_2018: "",
    criado_em: "2026-11-01T10:00:00Z",
    atualizado_em: "2026-11-02T10:00:00Z",
  },
];

describe("ListagemDeUnidades", () => {
  beforeEach(() => vi.clearAllMocks());

  it("renderiza as unidades com traço nos campos vazios", () => {
    render(<ListagemDeUnidades data={unidades} total={2} page={1} />);

    expect(screen.getByText("Lista de unidades")).toBeInTheDocument();
    expect(screen.getByText("EMEF Professor Teste")).toBeInTheDocument();
    expect(screen.getByText("090450")).toBeInTheDocument();
    expect(screen.getByText("CEI Sem Código")).toBeInTheDocument();
    expect(screen.getAllByText("-")).toHaveLength(2);
  });

  it("não abre a edição ao clicar na linha", () => {
    render(<ListagemDeUnidades data={unidades} total={2} page={1} />);

    fireEvent.click(screen.getByText("CEI Sem Código"));

    expect(pushMock).not.toHaveBeenCalled();
  });

  it("abre a edição ao clicar no ícone de editar", () => {
    render(<ListagemDeUnidades data={unidades} total={2} page={1} />);

    fireEvent.click(screen.getAllByTestId("edit-icon-button")[1]);

    expect(pushMock).toHaveBeenCalledWith("/pages/gestao/criar-editar-unidade?id=11");
  });

  it("repassa a troca de página", () => {
    const onPageChange = vi.fn();
    render(<ListagemDeUnidades data={unidades} total={25} page={1} onPageChange={onPageChange} />);

    fireEvent.click(screen.getByTitle("2"));

    expect(onPageChange).toHaveBeenCalledWith(2, 10);
  });
});
