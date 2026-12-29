import { useEffect } from "react";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { FormProvider, useForm } from "react-hook-form";
import { beforeEach, describe, expect, it, vi } from "vitest";
import FiltroDeRelatorios from "./FiltroDeRelatorios";
import { SchemaFiltroDeRelatoriosData } from "./schemaFiltroDeRelatorios";
import { FILTROS_RELATORIO_PADRAO } from "@/utils/relatorios/relatorio";
import { useOpcoesFiltroRelatorio } from "@/hooks/useOpcoesFiltroRelatorio";
import { StatusAtosAdministrativos } from "@/types/designacao";

globalThis.ResizeObserver ??= class {
  observe() {}
  unobserve() {}
  disconnect() {}
} as unknown as typeof ResizeObserver;
if (!Element.prototype.scrollIntoView) {
  Object.defineProperty(Element.prototype, "scrollIntoView", { value: () => {}, writable: true });
}

vi.mock("@/hooks/useOpcoesFiltroRelatorio", () => ({ useOpcoesFiltroRelatorio: vi.fn() }));

const opcoes = (opcoesUe = [{ value: "UE1", label: "EMEF BRASIL-JAPÃO" }], carregandoUe = false) => ({
  opcoesDre: [{ value: "DRE1", label: "DRE - BT - Diretoria Regional de Educação Butantã" }],
  opcoesTipoUnidade: [{ value: "CEI DIRET", label: "CEI DIRET" }],
  opcoesUe,
  opcoesCargo: [{ value: "3360", label: "Diretor de Escola" }],
  opcoesImpedimento: [{ value: "1", label: "Férias" }],
  opcoesTitulo: [{ value: "PED", label: "Pedagogia" }],
  carregando: { dre: false, tipoUnidade: false, cargo: false, ue: carregandoUe, impedimento: false, titulo: false },
});

let formRef: ReturnType<typeof useForm<SchemaFiltroDeRelatoriosData>>;

const Wrapper = ({
  defaultValues = FILTROS_RELATORIO_PADRAO,
  onClear = vi.fn(),
  onTrocarTipo = vi.fn(),
  onSubmit = vi.fn(),
}: {
  defaultValues?: SchemaFiltroDeRelatoriosData;
  onClear?: () => void;
  onTrocarTipo?: (tipo: "DESIGNACAO" | "CESSACAO") => void;
  onSubmit?: (values: SchemaFiltroDeRelatoriosData) => void;
}) => {
  const form = useForm<SchemaFiltroDeRelatoriosData>({ defaultValues });
  useEffect(() => {
    formRef = form;
  }, [form]);
  return (
    <FormProvider {...form}>
      <form onSubmit={form.handleSubmit(onSubmit)}>
        <FiltroDeRelatorios onClear={onClear} onTrocarTipo={onTrocarTipo} />
      </form>
    </FormProvider>
  );
};

describe("FiltroDeRelatorios", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.mocked(useOpcoesFiltroRelatorio).mockReturnValue(opcoes());
  });

  it("renderiza os campos e desabilita as ações sem filtros", () => {
    render(<Wrapper />);

    expect(screen.getByText("Tipo de consulta")).toBeInTheDocument();
    expect(screen.getByText("Diretoria Regional de Educação (DRE)")).toBeInTheDocument();
    expect(screen.getByText("Título para provimento do cargo")).toBeInTheDocument();
    expect(screen.getByTestId("tipo-consulta-DESIGNACAO")).toHaveAttribute("aria-selected", "true");
    expect(screen.getByTestId("btn-gerar-relatorio")).toBeDisabled();
    expect(screen.getByTestId("btn-limpar-filtros")).toBeDisabled();
  });

  it.each(["DESIGNACAO", "CESSACAO"] as const)(
    "mantém 'Título para provimento do cargo' desabilitado na consulta de %s",
    (tipo) => {
      render(<Wrapper defaultValues={{ ...FILTROS_RELATORIO_PADRAO, tipo }} />);
      expect(screen.getByTestId("select-titulos")).toHaveAttribute("aria-disabled", "true");
    }
  );

  it("desabilita Unidade Educacional enquanto nenhuma DRE é selecionada", () => {
    render(<Wrapper />);
    expect(screen.getByTestId("select-codigos_ue")).toHaveAttribute("aria-disabled", "true");
  });

  it("habilita as ações ao selecionar um filtro e envia o formulário", async () => {
    const onSubmit = vi.fn();
    render(<Wrapper onSubmit={onSubmit} />);

    fireEvent.click(screen.getByTestId("select-codigos_dre"));
    fireEvent.click(screen.getByText("DRE - BT - Diretoria Regional de Educação Butantã"));

    await waitFor(() => expect(screen.getByTestId("btn-gerar-relatorio")).toBeEnabled());
    expect(screen.getByTestId("select-codigos_ue")).toHaveAttribute("aria-disabled", "false");

    fireEvent.click(screen.getByTestId("btn-gerar-relatorio"));
    await waitFor(() => expect(onSubmit).toHaveBeenCalled());
    expect(onSubmit.mock.calls[0][0].codigos_dre).toEqual(["DRE1"]);
  });

  it("troca o tipo de consulta só ao clicar na aba inativa", () => {
    const onTrocarTipo = vi.fn();
    render(<Wrapper onTrocarTipo={onTrocarTipo} defaultValues={{ ...FILTROS_RELATORIO_PADRAO, tipo: "CESSACAO" }} />);

    fireEvent.click(screen.getByTestId("tipo-consulta-DESIGNACAO"));
    expect(onTrocarTipo).toHaveBeenCalledWith("DESIGNACAO");

    fireEvent.click(screen.getByTestId("tipo-consulta-CESSACAO"));
    expect(onTrocarTipo).toHaveBeenCalledTimes(1);
  });

  it("exibe 'Cessação por remoção' apenas na consulta de cessação", () => {
    const { unmount } = render(<Wrapper />);
    expect(screen.queryByText("Cessação por remoção")).not.toBeInTheDocument();
    unmount();

    render(<Wrapper defaultValues={{ ...FILTROS_RELATORIO_PADRAO, tipo: "CESSACAO" }} />);
    expect(screen.getByText("Cessação por remoção")).toBeInTheDocument();
    expect(screen.getByText("Período da designação")).toBeInTheDocument();
  });

  it("seleciona uma opção de cessação por remoção e habilita as ações", async () => {
    render(<Wrapper defaultValues={{ ...FILTROS_RELATORIO_PADRAO, tipo: "CESSACAO" }} />);

    fireEvent.click(screen.getByTestId("select-cessacao_por_remocao"));
    expect(screen.getByText("Somente cessações por remoção.")).toBeInTheDocument();
    expect(screen.queryByText("Selecionar todas")).not.toBeInTheDocument();
    fireEvent.click(screen.getByText("Não marcados"));

    await waitFor(() => expect(screen.getByTestId("btn-gerar-relatorio")).toBeEnabled());
    expect(formRef.getValues("cessacao_por_remocao")).toEqual(["NAO_MARCADOS"]);
  });

  it.each([
    ["'Aguardando publicação'", [StatusAtosAdministrativos.NAO_PUBLICADO]],
    ["as duas situações", [StatusAtosAdministrativos.PUBLICADO, StatusAtosAdministrativos.NAO_PUBLICADO]],
  ])("desabilita e limpa o período com %s", async (_, status_publicacao) => {
    render(
      <Wrapper
        defaultValues={{
          ...FILTROS_RELATORIO_PADRAO,
          periodo: { from: new Date(2026, 0, 1) },
          status_publicacao,
        }}
      />
    );

    await waitFor(() => expect(formRef.getValues("periodo")).toBeNull());
    const inputs = document.querySelectorAll<HTMLInputElement>(".ant-picker input");
    inputs.forEach((input) => expect(input).toBeDisabled());
  });

  it("mantém o período desabilitado sem situação do DOC", () => {
    render(<Wrapper />);

    const inputs = document.querySelectorAll<HTMLInputElement>(".ant-picker input");
    inputs.forEach((input) => expect(input).toBeDisabled());
  });

  it("habilita o período com apenas 'Publicado'", () => {
    render(
      <Wrapper
        defaultValues={{ ...FILTROS_RELATORIO_PADRAO, status_publicacao: [StatusAtosAdministrativos.PUBLICADO] }}
      />
    );

    const inputs = document.querySelectorAll<HTMLInputElement>(".ant-picker input");
    inputs.forEach((input) => expect(input).toBeEnabled());
  });

  it("remove unidades que não pertencem às DREs selecionadas", async () => {
    vi.mocked(useOpcoesFiltroRelatorio).mockReturnValue(opcoes([{ value: "UE1", label: "EMEF A" }]));
    render(
      <Wrapper
        defaultValues={{ ...FILTROS_RELATORIO_PADRAO, codigos_dre: ["DRE1"], codigos_ue: ["UE1", "UE2"] }}
      />
    );

    await waitFor(() => expect(formRef.getValues("codigos_ue")).toEqual(["UE1"]));
  });

  it("não remove unidades enquanto as opções carregam", () => {
    vi.mocked(useOpcoesFiltroRelatorio).mockReturnValue(opcoes([], true));
    render(
      <Wrapper defaultValues={{ ...FILTROS_RELATORIO_PADRAO, codigos_dre: ["DRE1"], codigos_ue: ["UE1"] }} />
    );

    expect(formRef.getValues("codigos_ue")).toEqual(["UE1"]);
  });

  it("chama onClear ao limpar filtros", async () => {
    const onClear = vi.fn();
    render(<Wrapper onClear={onClear} defaultValues={{ ...FILTROS_RELATORIO_PADRAO, nome_titular: "Ana" }} />);

    fireEvent.click(screen.getByTestId("btn-limpar-filtros"));
    expect(onClear).toHaveBeenCalled();
  });

  it("preenche o período ao escolher as datas e limpa ao apagar", async () => {
    render(
      <Wrapper
        defaultValues={{
          ...FILTROS_RELATORIO_PADRAO,
          status_publicacao: [StatusAtosAdministrativos.PUBLICADO],
          periodo: { from: new Date(2026, 0, 10) },
        }}
      />
    );

    const [inicio] = document.querySelectorAll<HTMLInputElement>(".ant-picker input");
    expect(inicio).toHaveValue("10/01/2026");

    fireEvent.mouseDown(inicio);
    fireEvent.click(inicio);
    fireEvent.click(await screen.findByTitle("2026-01-05"));
    fireEvent.click(await screen.findByTitle("2026-01-20"));

    await waitFor(() =>
      expect(formRef.getValues("periodo")).toEqual({
        from: new Date(2026, 0, 5),
        to: expect.any(Date),
      })
    );
    expect(formRef.getValues("periodo")?.to?.getDate()).toBe(20);

    const limpar = document.querySelector(".ant-picker-clear")!;
    fireEvent.mouseDown(limpar);
    fireEvent.mouseUp(limpar);
    fireEvent.click(limpar);

    await waitFor(() => expect(formRef.getValues("periodo")).toBeNull());
  });

  it("usa a consulta de designação e listas vazias quando o formulário não tem valores", async () => {
    render(<Wrapper defaultValues={{} as SchemaFiltroDeRelatoriosData} />);

    expect(screen.getByTestId("tipo-consulta-DESIGNACAO")).toHaveAttribute("aria-selected", "true");
    expect(screen.getByTestId("select-codigos_ue")).toHaveAttribute("aria-disabled", "true");
    expect(screen.getByTestId("btn-gerar-relatorio")).toBeDisabled();
    await waitFor(() => expect(formRef.getValues("codigos_ue")).toBeUndefined());
  });
});
