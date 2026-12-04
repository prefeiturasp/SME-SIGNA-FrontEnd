import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { useEffect } from "react";
import { FormProvider, useForm, type UseFormReturn } from "react-hook-form";
import FormUnidade, { ArtigoOpcoes } from "./FormUnidade";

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
      "Digite os 15 dígitos do EH..."
    );
  });

  it("mostra observações vazias quando o valor não existe", () => {
    render(<Wrapper semObservacoes />);

    expect(screen.getByTestId("input-observacoes")).toHaveValue("");
  });

  it("atualiza o formulário ao digitar", () => {
    render(<Wrapper />);

    fireEvent.change(screen.getByTestId("input-dre"), { target: { value: "DRE BUTANTA" } });
    fireEvent.change(screen.getByTestId("input-observacoes"), { target: { value: "Obs" } });

    expect(formRef?.getValues("dre")).toBe("DRE BUTANTA");
    expect(formRef?.getValues("observacoes")).toBe("Obs");
  });
});
