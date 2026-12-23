import { render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import Relatorios from "./page";
import { useRelatorios } from "@/hooks/useRelatorios";

vi.mock("next/navigation", () => ({ useRouter: () => ({ push: vi.fn(), back: vi.fn() }) }));
vi.mock("@/hooks/useRelatorios", () => ({ useRelatorios: vi.fn() }));
vi.mock("@/components/dashboard/Relatorios/FiltroDeRelatorios/FiltroDeRelatorios", () => ({
  default: () => <div data-testid="filtro-relatorios" />,
}));
vi.mock("@/components/dashboard/Relatorios/ResultadoDoRelatorio/ResultadoDoRelatorio", () => ({
  default: () => <div data-testid="resultado-relatorio" />,
}));

const mockHook = () => {
  vi.mocked(useRelatorios).mockReturnValue({
    filterForm: { handleSubmit: () => vi.fn() },
    onSubmitFilterForm: vi.fn(),
    handleClear: vi.fn(),
    handleTrocarTipo: vi.fn(),
    handleExportar: vi.fn(),
    resultado: null,
    relatorioGerado: false,
    isPending: false,
    exportando: false,
    configuracao: { colunas: [], agruparPor: null },
    aplicarConfiguracao: vi.fn(),
  } as unknown as ReturnType<typeof useRelatorios>);
};

describe("Página de relatórios", () => {
  beforeEach(() => vi.clearAllMocks());

  it("renderiza título, breadcrumb, filtros e resultado", () => {
    mockHook();
    render(<Relatorios />);

    expect(screen.getByText("Relatório de designação de cargo")).toBeInTheDocument();
    expect(screen.getAllByText("Relatórios").length).toBeGreaterThan(0);
    expect(screen.getByTestId("filtro-relatorios")).toBeInTheDocument();
    expect(screen.getByTestId("resultado-relatorio")).toBeInTheDocument();
  });
});
