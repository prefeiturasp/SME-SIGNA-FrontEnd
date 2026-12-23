import React from "react";
import { render, screen, fireEvent, within } from "@testing-library/react";
import {
  FormProvider,
  useForm,
  type DefaultValues,
  type FieldValues,
  type UseFormReturn,
} from "react-hook-form";
import { beforeEach, vi } from "vitest";
import PortariaDesigacaoFields from "./PortariaDesigacaoFields";

const hooksState = vi.hoisted(() => ({
  data: [
    { value: 1, label: "Licença médica" },
    { value: 2, label: "Férias" },
  ] as Array<{ value: number; label: string }> | undefined,
  isPending: false,
  mutate: vi.fn(),
}));

// Simplifica dependências de UI (Radix/Shadcn) para facilitar interação e cobrir callbacks.
vi.mock("@/components/ui/button", () => ({
  Button: (props: React.ButtonHTMLAttributes<HTMLButtonElement>) => (
    <button {...props} />
  ),
}));

vi.mock("@/components/ui/popover", () => ({
  Popover: ({ children }: { children: React.ReactNode }) => <div>{children}</div>,
  PopoverTrigger: ({ children }: { children: React.ReactNode }) => <div>{children}</div>,
  PopoverContent: ({ children }: { children: React.ReactNode }) => <div>{children}</div>,
}));

vi.mock("@/hooks/useTiposImpedimentos", () => ({
  useFetchImpedimentos: () => ({
    mutate: hooksState.mutate,
    data: hooksState.data,
    isPending: hooksState.isPending,
  }),
}));

vi.mock("@/components/ui/calendar", () => ({
  Calendar: ({
    onSelect,
  }: {
    selected?: Date;
    onSelect?: (d: Date) => void;
    mode?: string;
  }) => (
    <button
      type="button"
      data-testid="mock-calendar-select"
      onClick={() => onSelect?.(new Date(2024, 0, 2))}
    >
      Selecionar data
    </button>
  ),
}));

vi.mock("@/components/ui/select", async () => {
  const React = await import("react");

  type SelectCtx = { value?: string; onValueChange: (v: string) => void };
  const SelectContext = React.createContext<SelectCtx | null>(null);

  function useSelectCtx() {
    const ctx = React.useContext(SelectContext);
    if (!ctx) {
      throw new Error("SelectItem must be used within Select");
    }
    return ctx;
  }

  return {
    Select: ({
      value,
      onValueChange,
      children,
    }: {
      value?: string;
      onValueChange: (v: string) => void;
      children: React.ReactNode;
    }) => (
      <SelectContext.Provider value={{ value, onValueChange }}>
        <div data-testid="mock-select" data-value={value ?? ""}>
          <button type="button" data-testid="select-empty" onClick={() => onValueChange("")}>
            limpar seleção
          </button>
          <button type="button" data-testid="select-unknown" onClick={() => onValueChange("999")}>
            selecionar desconhecido
          </button>
          {children}
        </div>
      </SelectContext.Provider>
    ),
    SelectTrigger: ({
      children,
      ...props
    }: React.ButtonHTMLAttributes<HTMLButtonElement> & {
      children: React.ReactNode;
    }) => (
      <button type="button" {...props}>
        {children}
      </button>
    ),
    SelectValue: ({ placeholder }: { placeholder?: string }) => (
      <span>{placeholder || "placeholder"}</span>
    ),
    SelectContent: ({ children }: { children: React.ReactNode }) => <div>{children}</div>,
    SelectItem: ({ value, children }: { value: string; children: React.ReactNode }) => {
      const ctx = useSelectCtx();
      return (
        <button
          type="button"
          data-testid={`select-item-${value}`}
          onClick={() => ctx.onValueChange(value)}
        >
          {children}
        </button>
      );
    },
  };
});

vi.mock("antd", () => ({
  DatePicker: ({
    onChange,
    onClear,
    placeholder,
    allowClear,
  }: {
    onChange?: (d: { toDate: () => Date } | null) => void;
    onClear?: () => void;
    placeholder?: string;
    allowClear?: boolean;
  }) => (
    <div>
      <button
        type="button"
        data-testid={`mock-datepicker-${placeholder ?? "sem-placeholder"}`}
        onClick={() => onChange?.({ toDate: () => new Date(2024, 0, 2) })}
      >
        Selecionar data
      </button>
      {allowClear && (
        <button type="button" data-testid="mock-datepicker-clear" onClick={() => onClear?.()}>
          Limpar data
        </button>
      )}
    </div>
  ),
  Popconfirm: ({
    open,
    onConfirm,
    onCancel,
    okText,
    cancelText,
    title,
    description,
  }: {
    open?: boolean;
    onConfirm?: () => void;
    onCancel?: () => void;
    okText?: string;
    cancelText?: string;
    title?: string;
    description?: string;
  }) =>
    open ? (
      <div data-testid="popconfirm">
        <div>{title}</div>
        <div>{description}</div>
        <button type="button" data-testid="popconfirm-confirm" onClick={() => onConfirm?.()}>
          {okText || "OK"}
        </button>
        <button type="button" data-testid="popconfirm-cancel" onClick={() => onCancel?.()}>
          {cancelText || "Cancel"}
        </button>
      </div>
    ) : null,
}));

vi.mock("@/components/ui/radio-group", () => ({
  RadioGroup: ({
    value,
    onValueChange,
    children,
  }: {
    value?: string;
    onValueChange: (v: string) => void;
    children: React.ReactNode;
    defaultValue?: string;
  }) => (
    <div data-testid="mock-radio-group" data-value={value}>
      <button type="button" onClick={() => onValueChange("sim")}>
        marcar sim
      </button>
      <button type="button" onClick={() => onValueChange("nao")}>
        marcar nao
      </button>
      {children}
    </div>
  ),
  RadioGroupItem: (props: { value: string; id: string }) => (
    <input type="radio" value={props.value} id={props.id} readOnly />
  ),
}));

vi.mock("lucide-react", async () => {
  const React = await import("react");
  return {
    CalendarIcon: (props: React.SVGProps<SVGSVGElement>) => (
      <svg data-testid="calendar-icon" {...props} />
    ),
    Loader2: (props: React.SVGProps<SVGSVGElement>) => (
      <svg data-testid="loading-spinner" {...props} />
    ),
  };
});

function FormWrapper({
  children,
  defaultValues,
  onMethods,
}: {
  children: React.ReactNode;
  defaultValues?: DefaultValues<FieldValues>;
  onMethods: (m: UseFormReturn<FieldValues>) => void;
}) {
  const methods = useForm({
    defaultValues: defaultValues ?? {
      portaria_designacao: "",
      numero_sei: "",
      a_partir_de: undefined,
      designacao_data_final: undefined,
      ano: "",
      doc: "",
      carater_excepcional: "",
      motivo_cancelamento: "",
      impedimento_substituicao: "",
      com_afastamento: "",
      motivo_afastamento: "",
      possui_pendencia: "",
      motivo_pendencia: "",
    },
  });

  React.useEffect(() => {
    onMethods(methods);
  }, [methods, onMethods]);

  return <FormProvider {...methods}>{children}</FormProvider>;
}

describe("PortariaDesigacaoFields", () => {
  beforeEach(() => {
    hooksState.data = [
      { value: 1, label: "Licença médica" },
      { value: 2, label: "Férias" },
    ];
    hooksState.isPending = false;
    hooksState.mutate.mockClear();
  });

  it("mostra loading quando isLoading é true", () => {
    render(
      <FormWrapper onMethods={() => { }}>
        <PortariaDesigacaoFields isLoading={true} />
      </FormWrapper>
    );

    expect(screen.getByTestId("loading-spinner")).toBeInTheDocument();
  });

  it("renderiza campos e atualiza valores do formulário via callbacks", () => {
    let methods!: UseFormReturn<FieldValues>;
    render(
      <FormWrapper onMethods={(m) => (methods = m)}>
        <PortariaDesigacaoFields isLoading={false} />
      </FormWrapper>
    );

    // Inputs (onChange com field.onChange(value.target.value))
    fireEvent.change(screen.getByPlaceholderText("Nº da portaria"), {
      target: { value: "123" },
    });
    fireEvent.change(screen.getByPlaceholderText("Número SEI"), {
      target: { value: "123" },
    });
    fireEvent.change(screen.getByPlaceholderText("Número DO"), {
      target: { value: "123" },
    });

    expect(methods.getValues("portaria_designacao")).toBe("123");
    expect(methods.getValues("numero_sei")).toBe("123");
    expect(methods.getValues("doc")).toBe("123");

    // Calendar
    const calendars = screen.getAllByTestId(/^mock-datepicker-/);
    fireEvent.click(calendars[0]);
    fireEvent.click(calendars[1]);

    // Select ano
    fireEvent.click(screen.getByTestId("select-item-1"));

    expect(methods.getValues("impedimento_substituicao")).toBe("1");

    // RadioGroup (onValueChange -> field.onChange)
    const [caraterEspecialGroup] = screen.getAllByTestId("mock-radio-group");
    fireEvent.click(within(caraterEspecialGroup).getByRole("button", { name: /marcar sim/i }));
    expect(methods.getValues("carater_excepcional")).toBe("sim");


    expect(methods.getValues("a_partir_de")).toBeInstanceOf(Date);
    expect(methods.getValues("designacao_data_final")).toBeInstanceOf(Date);
  });

  it("controla o campo condicional de afastamento (mostra/esconde textarea e atualiza valor)", () => {
    let methods!: UseFormReturn<FieldValues>;
    render(
      <FormWrapper
        onMethods={(m) => (methods = m)}
        defaultValues={{
          portaria_designacao: "",
          numero_sei: "",
          a_partir_de: undefined,
          designacao_data_final: undefined,
          ano: "",
          doc: "",
          carater_excepcional: "",
          motivo_cancelamento: "",
          impedimento_substituicao: "",
          com_afastamento: "nao",
          motivo_afastamento: "",
          possui_pendencia: "nao",
          motivo_pendencia: "",
        }}
      >
        <PortariaDesigacaoFields isLoading={false} />
      </FormWrapper>
    );

    // inicialmente não mostra textarea
    expect(screen.queryByTestId("input-motivo-afastamento")).not.toBeInTheDocument();

    const radioGroups = screen.getAllByTestId("mock-radio-group");
    const afastamentoGroup = radioGroups[1];

    // marcar "sim" exibe textarea e permite digitar
    fireEvent.click(within(afastamentoGroup).getByRole("button", { name: /marcar sim/i }));
    expect(methods.getValues("com_afastamento")).toBe("sim");
    const textarea = screen.getByTestId("input-motivo-afastamento");
    fireEvent.change(textarea, { target: { value: "Precisa se afastar" } });
    expect(methods.getValues("motivo_afastamento")).toBe("Precisa se afastar");

    // marcar "nao" esconde novamente
    fireEvent.click(within(afastamentoGroup).getByRole("button", { name: /marcar nao/i }));
    expect(methods.getValues("com_afastamento")).toBe("nao");
    expect(screen.queryByTestId("input-motivo-afastamento")).not.toBeInTheDocument();
  });

  it("limpa impedimento ao limpar a data final", () => {
    let methods!: UseFormReturn<FieldValues>;
    render(
      <FormWrapper
        onMethods={(m) => (methods = m)}
        defaultValues={{
          designacao_data_final: new Date("2026-01-10"),
          impedimento_substituicao: "1",
        }}
      >
        <PortariaDesigacaoFields isLoading={false} />
      </FormWrapper>,
    );

    fireEvent.click(screen.getByTestId("mock-datepicker-clear"));

    expect(methods.getValues("impedimento_substituicao")).toBeNull();
  });

  it("ignora valor vazio ao alterar impedimento", () => {
    let methods!: UseFormReturn<FieldValues>;
    render(
      <FormWrapper
        onMethods={(m) => (methods = m)}
        defaultValues={{
          designacao_data_final: new Date("2026-01-10"),
          impedimento_substituicao: "1",
          impedimento_label: "Licença médica",
        }}
      >
        <PortariaDesigacaoFields isLoading={false} />
      </FormWrapper>,
    );

    fireEvent.click(screen.getAllByTestId("select-empty").at(-1)!);

    expect(methods.getValues("impedimento_substituicao")).toBe("1");
    expect(methods.getValues("impedimento_label")).toBe("Licença médica");
  });

  it("usa label vazio quando impedimento selecionado não está na lista", () => {
    let methods!: UseFormReturn<FieldValues>;
    render(
      <FormWrapper
        onMethods={(m) => (methods = m)}
        defaultValues={{
          designacao_data_final: new Date("2026-01-10"),
          impedimento_substituicao: "",
          impedimento_label: "valor anterior",
        }}
      >
        <PortariaDesigacaoFields isLoading={false} />
      </FormWrapper>,
    );

    fireEvent.click(screen.getAllByTestId("select-unknown").at(-1)!);

    expect(methods.getValues("impedimento_substituicao")).toBe("999");
    expect(methods.getValues("impedimento_label")).toBe("");
  });

  it("controla o campo condicional de pendência (mostra/esconde textarea e atualiza valor)", () => {
    let methods!: UseFormReturn<FieldValues>;
    render(
      <FormWrapper
        onMethods={(m) => (methods = m)}
        defaultValues={{
          portaria_designacao: "",
          numero_sei: "",
          a_partir_de: undefined,
          designacao_data_final: undefined,
          ano: "",
          doc: "",
          carater_excepcional: "",
          motivo_cancelamento: "",
          impedimento_substituicao: "",
          com_afastamento: "nao",
          motivo_afastamento: "",
          possui_pendencia: "nao",
          motivo_pendencia: "",
        }}
      >
        <PortariaDesigacaoFields isLoading={false} />
      </FormWrapper>
    );

    expect(screen.queryByTestId("input-descricao-pendencia")).not.toBeInTheDocument();

    const radioGroups = screen.getAllByTestId("mock-radio-group");
    const pendenciaGroup = radioGroups[2];

    fireEvent.click(within(pendenciaGroup).getByRole("button", { name: /marcar sim/i }));
    expect(methods.getValues("possui_pendencia")).toBe("sim");
    const textarea = screen.getByTestId("input-descricao-pendencia");
    fireEvent.change(textarea, { target: { value: "Pendência de documentação" } });
    expect(methods.getValues("motivo_pendencia")).toBe("Pendência de documentação");

    fireEvent.click(within(pendenciaGroup).getByRole("button", { name: /marcar nao/i }));
    expect(methods.getValues("possui_pendencia")).toBe("nao");
    expect(screen.queryByTestId("input-descricao-pendencia")).not.toBeInTheDocument();
  });

  it("apaga e marca como alterados o motivo do afastamento e a descrição da pendência ao marcar 'Não'", () => {
    let methods!: UseFormReturn<FieldValues>;
    render(
      <FormWrapper
        onMethods={(m) => (methods = m)}
        defaultValues={{
          portaria_designacao: "",
          numero_sei: "",
          a_partir_de: undefined,
          designacao_data_final: undefined,
          ano: "",
          doc: "",
          carater_excepcional: "",
          motivo_cancelamento: "",
          impedimento_substituicao: "",
          com_afastamento: "sim",
          motivo_afastamento: "Licença médica",
          possui_pendencia: "sim",
          motivo_pendencia: "Pendência de documentação",
        }}
      >
        <PortariaDesigacaoFields isLoading={false} />
      </FormWrapper>
    );

    const radioGroups = screen.getAllByTestId("mock-radio-group");
    fireEvent.click(within(radioGroups[1]).getByRole("button", { name: /marcar nao/i }));
    fireEvent.click(within(radioGroups[2]).getByRole("button", { name: /marcar nao/i }));

    // precisam ficar "dirty" para serem enviados na apostila
    expect(methods.getValues("motivo_afastamento")).toBe("");
    expect(methods.getFieldState("motivo_afastamento").isDirty).toBe(true);
    expect(methods.getValues("motivo_pendencia")).toBe("");
    expect(methods.getFieldState("motivo_pendencia").isDirty).toBe(true);
  });

  it("renderiza sem dados de impedimentos e mantém select desabilitado quando pendente", () => {
    hooksState.data = undefined;
    hooksState.isPending = true;

    render(
      <FormWrapper onMethods={() => { }}>
        <PortariaDesigacaoFields isLoading={false} />
      </FormWrapper>
    );

    expect(hooksState.mutate).toHaveBeenCalledTimes(1);
    expect(screen.queryByTestId("select-item-1")).not.toBeInTheDocument();
    expect(screen.getByTestId("loading-spinner")).toBeInTheDocument();
  });

  it.each([
    [1, "(1 dia)"],
    [16, "(16 dias)"],
  ])("mostra a contagem de %i no rótulo da data final", (dias, texto) => {
    render(
      <FormWrapper onMethods={() => undefined}>
        <PortariaDesigacaoFields isLoading={false} diasPeriodo={dias} />
      </FormWrapper>,
    );

    expect(screen.getByTestId("contagem-dias-periodo")).toHaveTextContent(texto);
  });
});
