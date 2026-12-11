import { act, fireEvent, render, screen } from "@testing-library/react";
import { beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { useEffect } from "react";
import { FormProvider, useForm, type UseFormReturn } from "react-hook-form";
import { useBuscarOpcoesFiltroUnidades } from "@/hooks/useBuscarOpcoesFiltroUnidades";
import FormUnidade, { ArtigoOpcoes } from "./FormUnidade";

vi.mock("@/hooks/useBuscarOpcoesFiltroUnidades", () => ({
  useBuscarOpcoesFiltroUnidades: vi.fn(),
}));

const mockOpcoes = (dres: string[] | undefined, isLoading = false) =>
  vi.mocked(useBuscarOpcoesFiltroUnidades).mockReturnValue({
    data: dres ? { dres, tipos_ue: [] } : undefined,
    isLoading,
  } as never);

beforeAll(() => {
  // Radix Select usa APIs de ponteiro e scroll que o jsdom não tem.
  Object.defineProperty(Element.prototype, "hasPointerCapture", { value: () => false, configurable: true });
  Object.defineProperty(Element.prototype, "releasePointerCapture", { value: () => {}, configurable: true });
  Object.defineProperty(Element.prototype, "scrollIntoView", { value: () => {}, configurable: true });
});

beforeEach(() => {
  mockOpcoes(["DRE Butantã", "DRE Penha"]);
});

let formRef: UseFormReturn<Record<string, string>> | null = null;

const Wrapper = ({
  semObservacoes = false,
  codigoUeBloqueado,
  codigoHierarquicoBloqueado,
  isLoadingCodigoHierarquico,
}: {
  semObservacoes?: boolean;
  codigoUeBloqueado?: boolean;
  codigoHierarquicoBloqueado?: boolean;
  isLoadingCodigoHierarquico?: boolean;
}) => {
  const form = useForm<Record<string, string>>({
    defaultValues: {
      nome: "EMEF Teste",
      codigo_hierarquico: "",
      dre: "",
      tipo_ue: "",
      codigo_ue: "",
      distrito: "",
      artigo: "a",
      observacoes: semObservacoes ? (undefined as unknown as string) : "",
      codigo_hierarquico_ate_2018: "",
    },
  });
  useEffect(() => {
    formRef = form;
  }, [form]);
  return (
    <FormProvider {...form}>
      <FormUnidade
        codigoUeBloqueado={codigoUeBloqueado}
        codigoHierarquicoBloqueado={codigoHierarquicoBloqueado}
        isLoadingCodigoHierarquico={isLoadingCodigoHierarquico}
      />
    </FormProvider>
  );
};

describe("FormUnidade", () => {
  it("exporta as opções de artigo", () => {
    expect(ArtigoOpcoes.map(({ value }) => value)).toEqual(["a", "o"]);
  });

  it("renderiza todos os campos da tabela de unidades", () => {
    render(<Wrapper />);

    [
      "input-nome",
      "input-codigo_hierarquico",
      "input-codigo_ue",
      "input-dre",
      "input-tipo_ue",
      "input-distrito",
      "input-artigo",
      "input-codigo_hierarquico_ate_2018",
      "input-observacoes",
    ].forEach((testId) => expect(screen.getByTestId(testId)).toBeInTheDocument());

    expect(screen.getByTestId("input-nome")).toHaveValue("EMEF Teste");
  });

  it("deixa código da UE e EH editáveis por padrão", () => {
    render(<Wrapper />);

    expect(screen.getByTestId("input-codigo_ue")).toBeEnabled();
    expect(screen.getByTestId("input-codigo_hierarquico")).toBeEnabled();
  });

  it("bloqueia o código da UE vindo do EOL e o EH enquanto busca", () => {
    render(<Wrapper codigoUeBloqueado isLoadingCodigoHierarquico />);

    expect(screen.getByTestId("input-codigo_ue")).toBeDisabled();
    expect(screen.getByTestId("input-codigo_hierarquico")).toBeDisabled();
    expect(screen.getByTestId("input-codigo_hierarquico")).toHaveAttribute("placeholder", "Buscando no EOL...");
  });

  it("bloqueia o EH que veio do EOL", () => {
    render(<Wrapper codigoHierarquicoBloqueado />);

    expect(screen.getByTestId("input-codigo_hierarquico")).toBeDisabled();
    expect(screen.getByTestId("input-codigo_hierarquico")).toHaveAttribute(
      "placeholder",
      "Exemplo: 000000000000000"
    );
  });

  it("mostra observações vazias quando o valor não existe", () => {
    render(<Wrapper semObservacoes />);

    expect(screen.getByTestId("input-observacoes")).toHaveValue("");
  });

  it("atualiza o formulário ao digitar", () => {
    render(<Wrapper />);

    fireEvent.change(screen.getByTestId("input-observacoes"), { target: { value: "Obs" } });

    expect(formRef?.getValues("observacoes")).toBe("Obs");
  });

  it("lista as DREs cadastradas e grava a escolhida", () => {
    render(<Wrapper />);

    const trigger = screen.getByTestId("input-dre");
    expect(trigger).toHaveTextContent("Selecione");
    fireEvent.pointerDown(trigger, { button: 0, ctrlKey: false, pointerType: "mouse" });
    expect(screen.getByRole("option", { name: "DRE Butantã" })).toBeInTheDocument();
    fireEvent.click(screen.getByRole("option", { name: "DRE Penha" }));

    expect(formRef?.getValues("dre")).toBe("DRE Penha");
  });

  it("inclui na lista a DRE da unidade que não está entre as cadastradas", () => {
    mockOpcoes(undefined);
    render(<Wrapper />);

    act(() => formRef?.setValue("dre", "DRE NOVA"));

    expect(screen.getByTestId("input-dre")).toHaveTextContent("DRE NOVA");
  });

  it("não duplica a DRE da unidade que já está na lista", () => {
    render(<Wrapper />);

    act(() => formRef?.setValue("dre", "DRE Penha"));
    fireEvent.pointerDown(screen.getByTestId("input-dre"), { button: 0, ctrlKey: false, pointerType: "mouse" });

    expect(screen.getAllByRole("option", { name: "DRE Penha" })).toHaveLength(1);
  });

  it("mostra carregamento enquanto busca as DREs", () => {
    mockOpcoes(undefined, true);
    render(<Wrapper />);

    expect(screen.queryByTestId("input-dre")).not.toBeInTheDocument();
  });
});
