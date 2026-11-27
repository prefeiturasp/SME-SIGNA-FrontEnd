import { act, renderHook } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import {
  cargoBaseParaFormulario,
  ErroSalvarCargoBase,
  useCriarCargosBase,
  useCriarEditarCargosBase,
  useEditarCargosBase,
} from "./useCriarEditarCargosBase";
import createFormSchemaCargosBase, { createFormSchemaCargosBaseData, editFormSchemaCargosBase } from "@/components/dashboard/Gestao/FormCargosBase/createFormSchemaCargosBase";
import { criarCargosBaseAction, editarCargosBaseAction } from "@/actions/cargos-base";
import type { CargosBaseCriarEditar, CargosBaseResponse } from "@/types/gestao";
import type { ModuloCargo } from "@/types/modulo-cargo";
import type { ModuloForm } from "@/components/dashboard/Gestao/FormCargosBase/createFormSchemaCargosBase";
import { moduloFormVazio } from "@/utils/gestao/moduloCargo";

const {
  useFormMock,
  zodResolverMock,
  pushMock,
  successNotificationMock,
  errorNotificationMock,
  useBuscarCargosBaseMock,
  useBuscarCargosBaseByIdMock,
  useMutationMock,
  formResetMock,
  formWatchMock,
  formTriggerMock,
  formGetValuesMock,
  formSetValueMock,
  formSetErrorMock,
  invalidateQueriesMock,
} = vi.hoisted(() => ({
  useFormMock: vi.fn(),
  zodResolverMock: vi.fn(() => "resolver-mock"),
  pushMock: vi.fn(),
  successNotificationMock: vi.fn(),
  errorNotificationMock: vi.fn(),
  useBuscarCargosBaseMock: vi.fn(),
  useBuscarCargosBaseByIdMock: vi.fn(),
  useMutationMock: vi.fn((options: { mutationFn: (args: unknown) => Promise<unknown>; onSuccess?: () => void }) => ({
    isPending: false,
    mutateAsync: vi.fn(async (args: unknown) => {
      const result = await options.mutationFn(args);
      options.onSuccess?.();
      return result;
    }),
  })),
  formResetMock: vi.fn(),
  formWatchMock: vi.fn(),
  formTriggerMock: vi.fn(),
  formGetValuesMock: vi.fn(),
  formSetValueMock: vi.fn(),
  formSetErrorMock: vi.fn(),
  invalidateQueriesMock: vi.fn(),
}));
vi.spyOn(console, "error").mockImplementation(() => undefined);

vi.mock("next/navigation", () => ({
  useRouter: () => ({
    push: pushMock,
  }),
}));

vi.mock("react-hook-form", () => ({
  useForm: useFormMock,
  useWatch: ({ name }: { name: string }) => formWatchMock(name),
}));

vi.mock("@hookform/resolvers/zod", () => ({
  zodResolver: zodResolverMock,
}));

vi.mock("./useBuscarCargosBase", () => ({
  useBuscarCargosBase: useBuscarCargosBaseMock,
  useBuscarCargosBaseById: useBuscarCargosBaseByIdMock,
}));

const notificationMock = {
  success: successNotificationMock,
  error: errorNotificationMock,
};

vi.mock("@/components/providers/NotificationProvider", () => ({
  useAppNotification: () => notificationMock,
}));

vi.mock("@tanstack/react-query", () => ({
  useMutation: useMutationMock,
  useQueryClient: () => ({ invalidateQueries: invalidateQueriesMock }),
}));

vi.mock("@/actions/cargos-base", () => ({
  criarCargosBaseAction: vi.fn(),
  editarCargosBaseAction: vi.fn(),
}));

const moduloFormulario: ModuloForm = {
  turmas: [
    { valor_inicial: "1", valor_final: "10", valor_modulo: "2" },
    { valor_inicial: "", valor_final: "", valor_modulo: "" },
  ],
  turnos_diurnos: [{ valor_inicial: "", valor_final: "", valor_modulo: "" }],
  turnos_vespertinos: [],
  turnos_noturnos: [],
  dre: [{ valor_inicial: "0", valor_final: "3", valor_modulo: "1" }],
  tipos_unidade_educacional: [
    { tipos_ue: ["EMEF", "EMEFEI"], valor_modulo: "2" },
    { tipos_ue: [], valor_modulo: "" },
  ],
};

const moduloPayload: ModuloCargo = {
  turmas: [{ valor_inicial: 1, valor_final: 10, valor_modulo: 2 }],
  turnos_diurnos: [],
  turnos_vespertinos: [],
  turnos_noturnos: [],
  dre: [{ valor_inicial: 0, valor_final: 3, valor_modulo: 1 }],
  tipos_unidade_educacional: [{ tipos_ue: ["EMEF", "EMEFEI"], valor_modulo: 2 }],
};

const camposBase: Omit<CargosBaseCriarEditar, "modulo"> = {
  codigo_cargo: "1",
  grupamento: "2",
  descricao_resumida: "Resumo",
  descricao_completa: "Completa",
  descricao_eol: "Completa",
  situacao_funcional: "EFETIVO",
  status: "ATIVO",
  utilizado_para_funcoes: true,
  utilizado_para_designacoes: false,
  utilizado_para_ste: true,
  utilizado_para_permutas: false,
  cargo_base_ficticio: false,
  testar_laudo: false,
  pesquisar_licencas_no_sigpec: true,
  quantidade_maxima_de_dias_de_licenca: "10",
  permite_substituicao: false,
  possui_periodo_fechado: false,
  data_fim_periodo: null,
};

const payloadBase: createFormSchemaCargosBaseData = { ...camposBase, data_fim_periodo: null, modulo: moduloFormulario };

const valoresApi: CargosBaseCriarEditar = { ...camposBase, modulo: moduloPayload };

describe("hooks/useCriarEditarCargosBase", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    formGetValuesMock.mockReset();
    formSetValueMock.mockReset();
    formWatchMock.mockImplementation((name: string) => {
      if (name === "quantidade_maxima_de_dias_de_licenca") {
        return "15";
      }

      if (name === "pesquisar_licencas_no_sigpec") {
        return false;
      }

      return undefined;
    });
    useFormMock.mockReturnValue({
      mockedForm: true,
      reset: formResetMock,
      watch: formWatchMock,
      trigger: formTriggerMock,
      getValues: formGetValuesMock,
      setValue: formSetValueMock,
      setError: formSetErrorMock,
      handleSubmit: vi.fn(),
    });
    useBuscarCargosBaseMock.mockReturnValue({
      data: [{ codigoCargo: 10, nomeCargo: "Cargo 10" }],
      isLoading: true,
    });
    useBuscarCargosBaseByIdMock.mockReturnValue({
      data: undefined,
      isLoading: false,
    });
  });

  it("configura useCriarCargosBase e retorna dados no sucesso", async () => {
    vi.mocked(criarCargosBaseAction).mockResolvedValueOnce({
      success: true,
      data: { id: 123 } as CargosBaseResponse,
    });

    const { result } = renderHook(() => useCriarCargosBase());
    const response = await result.current.mutateAsync({ values: valoresApi });

    expect(useMutationMock).toHaveBeenCalledWith(
      expect.objectContaining({
        mutationFn: expect.any(Function),
      }),
    );
    expect(criarCargosBaseAction).toHaveBeenCalledWith(valoresApi);
    expect(response).toEqual({ id: 123 });
    expect(invalidateQueriesMock).toHaveBeenCalledWith({ queryKey: ["get-cargos"] });
  });

  it("configura useCriarCargosBase e lança erro na falha", async () => {
    vi.mocked(criarCargosBaseAction).mockResolvedValueOnce({
      success: false,
      error: "erro ao criar",
    });

    const { result } = renderHook(() => useCriarCargosBase());
    await expect(result.current.mutateAsync({ values: valoresApi })).rejects.toThrow("erro ao criar");
  });

  it("configura useEditarCargosBase e retorna dados no sucesso", async () => {
    vi.mocked(editarCargosBaseAction).mockResolvedValueOnce({
      success: true,
      data: { id: 7 } as CargosBaseResponse,
    });

    const values: Partial<CargosBaseCriarEditar> = { grupamento: "DOCENTES" };
    const { result } = renderHook(() => useEditarCargosBase());
    const response = await result.current.mutateAsync({ id: 7, values });

    expect(editarCargosBaseAction).toHaveBeenCalledWith(7, values);
    expect(response).toEqual({ id: 7 });
    expect(invalidateQueriesMock).toHaveBeenCalledWith({ queryKey: ["get-cargos"] });
  });

  it("configura useEditarCargosBase e lança erro na falha", async () => {
    vi.mocked(editarCargosBaseAction).mockResolvedValueOnce({
      success: false,
      error: "erro ao editar",
    });

    const { result } = renderHook(() => useEditarCargosBase());
    await expect(
      result.current.mutateAsync({ id: 7, values: { descricao_resumida: "Resumo" } }),
    ).rejects.toThrow("erro ao editar");
  });

  it("inicializa formulário com defaults e expõe estado dos hooks de consulta", () => {
    const { result } = renderHook(() => useCriarEditarCargosBase());

    expect(zodResolverMock).toHaveBeenCalledWith(createFormSchemaCargosBase);
    expect(useFormMock).toHaveBeenCalledWith(
      expect.objectContaining({
        resolver: "resolver-mock",
        defaultValues: {
          grupamento: "",
          codigo_cargo: "",
          descricao_resumida: "",
          descricao_completa: "",
          descricao_eol: "",
          provimento: "",
          situacao_funcional: "",
          status: "",
          utilizado_para_funcoes: false,
          utilizado_para_designacoes: false,
          utilizado_para_ste: false,
          utilizado_para_permutas: false,
          cargo_base_ficticio: false,
          testar_laudo: false,
          pesquisar_licencas_no_sigpec: false,
          quantidade_maxima_de_dias_de_licenca: "0",
          permite_substituicao: false,
          possui_periodo_fechado: false,
          data_fim_periodo: null,
          modulo: moduloFormVazio(),
        },
        mode: "onChange",
      }),
    );

    expect(result.current.form).toMatchObject({ mockedForm: true });
    expect(result.current.CargosBaseOpcoes).toEqual([{ codigoCargo: 10, nomeCargo: "Cargo 10" }]);
    expect(result.current.isLoadingCargosBase).toBe(true);
    expect(result.current.isPending).toBe(false);
    expect(result.current.isLoadingEditarCargosBase).toBe(false);
    expect(useBuscarCargosBaseByIdMock).toHaveBeenCalledWith(0);
    expect(formTriggerMock).toHaveBeenCalledWith([
      "quantidade_maxima_de_dias_de_licenca",
      "pesquisar_licencas_no_sigpec",
    ]);
  });

  it("usa o schema de edição quando recebe id", () => {
    renderHook(() => useCriarEditarCargosBase(44));

    expect(zodResolverMock).toHaveBeenCalledWith(editFormSchemaCargosBase);
  });

  it("usa lista vazia quando a busca de cargos base ainda não retornou dados", () => {
    useBuscarCargosBaseMock.mockReturnValue({
      data: undefined,
      isLoading: false,
    });

    const { result } = renderHook(() => useCriarEditarCargosBase());

    expect(result.current.CargosBaseOpcoes).toEqual([]);
    expect(result.current.isLoadingCargosBase).toBe(false);
  });

  it("permite sobrescrever valores padrão no useForm", () => {
    const customDefaults: createFormSchemaCargosBaseData = {
      grupamento: "2",
      codigo_cargo: "9",
      descricao_resumida: "Resumo",
      descricao_completa: "Completa",
      descricao_eol: "Completa",
      situacao_funcional: "1",
      status: "3",
      utilizado_para_funcoes: true,
      utilizado_para_designacoes: true,
      utilizado_para_ste: true,
      utilizado_para_permutas: false,
      cargo_base_ficticio: true,
      testar_laudo: false,
      pesquisar_licencas_no_sigpec: true,
      quantidade_maxima_de_dias_de_licenca: "10",
      permite_substituicao: true,
      possui_periodo_fechado: true,
      data_fim_periodo: new Date(2026, 0, 31, 23, 59, 59, 999),
      modulo: moduloFormVazio(),
    };

    renderHook(() => useCriarEditarCargosBase(null, undefined, customDefaults));

    expect(useFormMock).toHaveBeenCalledWith(
      expect.objectContaining({
        defaultValues: customDefaults,
      }),
    );
  });

  it("pré-seleciona o cargo recebido por parâmetro", () => {
    renderHook(() => useCriarEditarCargosBase(null, "3360"));

    expect(useFormMock).toHaveBeenCalledWith(
      expect.objectContaining({
        defaultValues: expect.objectContaining({ codigo_cargo: "3360" }),
      }),
    );
  });

  it("mantém os demais valores padrão ao pré-selecionar o cargo", () => {
    renderHook(() => useCriarEditarCargosBase(null, "3360"));

    expect(useFormMock).toHaveBeenCalledWith(
      expect.objectContaining({
        defaultValues: {
          grupamento: "",
          codigo_cargo: "3360",
          descricao_resumida: "",
          descricao_completa: "",
          descricao_eol: "",
          provimento: "",
          situacao_funcional: "",
          status: "",
          utilizado_para_funcoes: false,
          utilizado_para_designacoes: false,
          utilizado_para_ste: false,
          utilizado_para_permutas: false,
          cargo_base_ficticio: false,
          testar_laudo: false,
          pesquisar_licencas_no_sigpec: false,
          quantidade_maxima_de_dias_de_licenca: "0",
          permite_substituicao: false,
          possui_periodo_fechado: false,
          data_fim_periodo: null,
          modulo: moduloFormVazio(),
        },
      }),
    );
  });

  it("sobrepõe o código padrão quando recebe codigoCargo junto dos defaults", () => {
    const customDefaults: createFormSchemaCargosBaseData = {
      grupamento: "2",
      codigo_cargo: "9",
      descricao_resumida: "Resumo",
      descricao_completa: "Completa",
      descricao_eol: "Completa",
      situacao_funcional: "1",
      status: "3",
      utilizado_para_funcoes: true,
      utilizado_para_designacoes: true,
      utilizado_para_ste: true,
      utilizado_para_permutas: false,
      cargo_base_ficticio: true,
      testar_laudo: false,
      pesquisar_licencas_no_sigpec: true,
      quantidade_maxima_de_dias_de_licenca: "10",
      permite_substituicao: true,
      possui_periodo_fechado: true,
      data_fim_periodo: null,
      modulo: moduloFormVazio(),
    };

    renderHook(() => useCriarEditarCargosBase(null, "3360", customDefaults));

    expect(useFormMock).toHaveBeenCalledWith(
      expect.objectContaining({
        defaultValues: { ...customDefaults, codigo_cargo: "3360" },
      }),
    );
  });

  it("ignora codigoCargo vazio e mantém o código padrão", () => {
    renderHook(() => useCriarEditarCargosBase(null, ""));

    expect(useFormMock).toHaveBeenCalledWith(
      expect.objectContaining({
        defaultValues: expect.objectContaining({ codigo_cargo: "" }),
      }),
    );
  });

  it("preenche as descrições com o nome do cargo recebido pela querystring", () => {
    useBuscarCargosBaseMock.mockReturnValue({
      data: [
        { codigoCargo: 3360, nomeCargo: "DIRETOR DE ESCOLA" },
        { codigoCargo: 10, nomeCargo: "Cargo 10" },
      ],
      isLoading: false,
    });

    renderHook(() => useCriarEditarCargosBase(null, "3360"));

    expect(formSetValueMock).toHaveBeenCalledWith("descricao_completa", "DIRETOR DE ESCOLA", {
      shouldValidate: true,
    });
    expect(formSetValueMock).toHaveBeenCalledWith("descricao_eol", "DIRETOR DE ESCOLA", {
      shouldValidate: true,
    });
  });

  it("não sobrescreve descrições já preenchidas com o cargo da querystring", () => {
    useBuscarCargosBaseMock.mockReturnValue({
      data: [{ codigoCargo: 3360, nomeCargo: "DIRETOR DE ESCOLA" }],
      isLoading: false,
    });
    formGetValuesMock.mockImplementation((name: string) =>
      name === "descricao_completa" ? "Descrição digitada" : "EOL digitada"
    );

    renderHook(() => useCriarEditarCargosBase(null, "3360"));

    expect(formSetValueMock).not.toHaveBeenCalled();
  });

  it("não preenche as descrições quando o cargo da querystring não está na lista do EOL", () => {
    useBuscarCargosBaseMock.mockReturnValue({
      data: [{ codigoCargo: 10, nomeCargo: "Cargo 10" }],
      isLoading: false,
    });

    renderHook(() => useCriarEditarCargosBase(null, "9999"));

    expect(formSetValueMock).not.toHaveBeenCalled();
  });

  it("não preenche as descrições na edição, pois o cargo salvo já as traz", () => {
    useBuscarCargosBaseMock.mockReturnValue({
      data: [{ codigoCargo: 3360, nomeCargo: "DIRETOR DE ESCOLA" }],
      isLoading: false,
    });

    renderHook(() => useCriarEditarCargosBase(44, "3360"));

    expect(formSetValueMock).not.toHaveBeenCalled();
  });

  it("não preenche as descrições quando não recebe codigoCargo", () => {
    renderHook(() => useCriarEditarCargosBase());

    expect(formSetValueMock).not.toHaveBeenCalled();
  });

  it("faz reset do form quando cargoBase é carregado para edição", () => {
    const cargoBase = {
      id: 44,
      codigo_cargo: "3360",
      grupamento: "DOCENTES",
      descricao_resumida: "Resumo edição",
      descricao_completa: "Completa edição",
      descricao_eol: "Completa edição",
      situacao_funcional: "EFETIVO",
      utilizado_para_funcoes: true,
      utilizado_para_designacoes: false,
      utilizado_para_ste: false,
      utilizado_para_permutas: false,
      cargo_base_ficticio: false,
      testar_laudo: true,
      pesquisar_licencas_no_sigpec: true,
      quantidade_maxima_de_dias_de_licenca: 30,
      status: "ATIVO",
      permite_substituicao: true,
      possui_periodo_fechado: true,
      data_fim_periodo: "2026-01-31",
      provimento: "portando diploma de Pedagogia",
    };
    useBuscarCargosBaseByIdMock.mockReturnValue({
      data: cargoBase,
      isLoading: true,
    });

    renderHook(() => useCriarEditarCargosBase(44));
    expect(useBuscarCargosBaseByIdMock).toHaveBeenCalledWith(44);
    expect(formResetMock).toHaveBeenCalledWith({
      ...cargoBase,
      data_fim_periodo: new Date("2026/01/31"),
      quantidade_maxima_de_dias_de_licenca: "30",
      modulo: moduloFormVazio(),
    });
  });

  it("reseta quantidade máxima de dias como zero quando cargo carregado não possui valor", () => {
    const cargoBase = {
      id: 45,
      grupamento: "DOCENTES",
      descricao_resumida: "Resumo edição",
      descricao_completa: "Completa edição",
      descricao_eol: "Completa edição",
      situacao_funcional: "EFETIVO",
      utilizado_para_funcoes: true,
      utilizado_para_designacoes: false,
      utilizado_para_ste: false,
      utilizado_para_permutas: false,
      cargo_base_ficticio: false,
      testar_laudo: false,
      pesquisar_licencas_no_sigpec: true,
      status: "ATIVO",
      permite_substituicao: false,
      possui_periodo_fechado: false,
      data_fim_periodo: null,
    };
    useBuscarCargosBaseByIdMock.mockReturnValue({
      data: cargoBase,
      isLoading: false,
    });

    renderHook(() => useCriarEditarCargosBase(45));
    expect(formResetMock).toHaveBeenCalledWith({
      ...cargoBase,
      codigo_cargo: "",
      provimento: "",
      quantidade_maxima_de_dias_de_licenca: "0",
      modulo: moduloFormVazio(),
    });
  });

  it("troca null por string vazia nos campos de texto ao carregar o cargo para edição", () => {
    useBuscarCargosBaseByIdMock.mockReturnValue({
      data: {
        ...payloadBase,
        id: 46,
        codigo_cargo: 3360,
        provimento: null,
        descricao_eol: null,
        descricao_resumida: null,
        quantidade_maxima_de_dias_de_licenca: null,
      },
      isLoading: false,
    });

    renderHook(() => useCriarEditarCargosBase(46));

    expect(formResetMock).toHaveBeenCalledWith(
      expect.objectContaining({
        codigo_cargo: "3360",
        provimento: "",
        descricao_eol: "",
        descricao_resumida: "",
        quantidade_maxima_de_dias_de_licenca: "0",
      })
    );
  });

  it("inclui o cargo editado nas opções do combobox, pois ele é filtrado da lista do EOL", () => {
    useBuscarCargosBaseByIdMock.mockReturnValue({
      data: { ...payloadBase, id: 47, codigo_cargo: "3360", descricao_eol: "DIRETOR DE ESCOLA" },
      isLoading: false,
    });

    const { result } = renderHook(() => useCriarEditarCargosBase(47));

    expect(result.current.CargosBaseOpcoes).toEqual([
      { codigoCargo: 3360, nomeCargo: "DIRETOR DE ESCOLA" },
      { codigoCargo: 10, nomeCargo: "Cargo 10" },
    ]);
  });

  it("não duplica o cargo editado quando ele já está nas opções", () => {
    useBuscarCargosBaseByIdMock.mockReturnValue({
      data: { ...payloadBase, id: 48, codigo_cargo: "10", descricao_eol: "Cargo 10" },
      isLoading: false,
    });

    const { result } = renderHook(() => useCriarEditarCargosBase(48));

    expect(result.current.CargosBaseOpcoes).toEqual([{ codigoCargo: 10, nomeCargo: "Cargo 10" }]);
  });

  it("usa a descrição completa como nome do cargo editado quando não há descrição do EOL", () => {
    useBuscarCargosBaseByIdMock.mockReturnValue({
      data: { ...payloadBase, id: 50, codigo_cargo: "3360", descricao_eol: null, descricao_completa: "Diretor de escola" },
      isLoading: false,
    });

    const { result } = renderHook(() => useCriarEditarCargosBase(50));

    expect(result.current.CargosBaseOpcoes[0]).toEqual({ codigoCargo: 3360, nomeCargo: "Diretor de escola" });
  });

  it("usa o código como nome do cargo editado quando não há nenhuma descrição", () => {
    useBuscarCargosBaseByIdMock.mockReturnValue({
      data: { ...payloadBase, id: 51, codigo_cargo: "3360", descricao_eol: null, descricao_completa: null },
      isLoading: false,
    });

    const { result } = renderHook(() => useCriarEditarCargosBase(51));

    expect(result.current.CargosBaseOpcoes[0]).toEqual({ codigoCargo: 3360, nomeCargo: "3360" });
  });

  it("não notifica erro de carregamento no cadastro", () => {
    useBuscarCargosBaseByIdMock.mockReturnValue({
      data: undefined,
      isLoading: false,
      isError: true,
    });

    renderHook(() => useCriarEditarCargosBase());

    expect(errorNotificationMock).not.toHaveBeenCalled();
  });

  it("não altera as opções no cadastro", () => {
    const { result } = renderHook(() => useCriarEditarCargosBase());

    expect(result.current.CargosBaseOpcoes).toEqual([{ codigoCargo: 10, nomeCargo: "Cargo 10" }]);
  });

  it("notifica erro quando não consegue carregar o cargo para edição", () => {
    useBuscarCargosBaseByIdMock.mockReturnValue({
      data: undefined,
      isLoading: false,
      isError: true,
    });

    renderHook(() => useCriarEditarCargosBase(49));

    expect(errorNotificationMock).toHaveBeenCalledWith({
      title: "Erro!",
      description: "Não conseguimos carregar o cargo base. Por favor, tente novamente.",
      clearPrevious: true,
    });
  });

  it("notifica sucesso e navega após criar cargo base", async () => {
    vi.mocked(criarCargosBaseAction).mockResolvedValueOnce({
      success: true,
      data: { id: 123 } as CargosBaseResponse,
    });

    const { result } = renderHook(() => useCriarEditarCargosBase());

    await act(async () => {
      await result.current.onSubmitForm(payloadBase);
    });

    expect(criarCargosBaseAction).toHaveBeenCalledWith(valoresApi);
    expect(successNotificationMock).toHaveBeenCalledWith({
      title: "Tudo certo por aqui!",
      description: "O cargo base foi criado.",
    });
    expect(pushMock).toHaveBeenCalledWith("/pages/gestao/cargos-base");
  });

  it("notifica sucesso e navega após editar cargo base removendo campos imutáveis", async () => {
    vi.mocked(editarCargosBaseAction).mockResolvedValueOnce({
      success: true,
      data: { id: 44 } as CargosBaseResponse,
    });

    const { result } = renderHook(() => useCriarEditarCargosBase(44));
    const expectedPartial = {
      grupamento: "2",
      descricao_resumida: "Resumo",
      descricao_completa: "Completa",
      situacao_funcional: "EFETIVO",
      status: "ATIVO",
      utilizado_para_funcoes: true,
      utilizado_para_designacoes: false,
      utilizado_para_ste: true,
      utilizado_para_permutas: false,
      cargo_base_ficticio: false,
      testar_laudo: false,
      pesquisar_licencas_no_sigpec: true,
      quantidade_maxima_de_dias_de_licenca: "10",
      permite_substituicao: false,
      possui_periodo_fechado: false,
      data_fim_periodo: null,
      modulo: moduloPayload,
    };

    await act(async () => {
      await result.current.onSubmitForm(payloadBase);
    });

    expect(editarCargosBaseAction).toHaveBeenCalledWith(44, expectedPartial);
    expect(criarCargosBaseAction).not.toHaveBeenCalled();
    expect(successNotificationMock).toHaveBeenCalledWith({
      title: "Tudo certo por aqui!",
      description: "As alterações foram salvas.",
    });
    expect(pushMock).toHaveBeenCalledWith("/pages/gestao/cargos-base");
  });

  it("envia provimento e descricao_eol no cadastro", async () => {
    vi.mocked(criarCargosBaseAction).mockResolvedValueOnce({ success: true, data: { id: 1 } as CargosBaseResponse });

    const { result } = renderHook(() => useCriarEditarCargosBase());

    await act(async () => {
      await result.current.onSubmitForm({ ...payloadBase, provimento: "portando diploma" });
    });

    expect(criarCargosBaseAction).toHaveBeenCalledWith(
      expect.objectContaining({ descricao_eol: "Completa", provimento: "portando diploma" }),
    );
  });

  it.each(["novo provimento", ""])("envia provimento %j na edição sem descricao_eol", async (provimento) => {
    vi.mocked(editarCargosBaseAction).mockResolvedValueOnce({ success: true, data: { id: 44 } as CargosBaseResponse });

    const { result } = renderHook(() => useCriarEditarCargosBase(44));

    await act(async () => {
      await result.current.onSubmitForm({ ...payloadBase, provimento });
    });

    const [, valores] = vi.mocked(editarCargosBaseAction).mock.calls[0];
    expect(valores.provimento).toBe(provimento);
    expect(valores).not.toHaveProperty("descricao_eol");
  });

  it("notifica erro quando criação falha", async () => {
    vi.mocked(criarCargosBaseAction).mockResolvedValueOnce({
      success: false,
      error: "erro de API",
    });
    const { result } = renderHook(() => useCriarEditarCargosBase());

    await act(async () => {
      await result.current.onSubmitForm(payloadBase);
    });

    expect(errorNotificationMock).toHaveBeenCalledWith({
      title: "Erro!",
      description: "erro de API",
      clearPrevious: true,
    });
  });

  it("notifica erro específico quando edição falha", async () => {
    vi.mocked(editarCargosBaseAction).mockResolvedValueOnce({
      success: false,
      error: "erro ao editar",
    });

    const { result } = renderHook(() => useCriarEditarCargosBase(88));

    await act(async () => {
      await result.current.onSubmitForm(payloadBase);
    });

    expect(errorNotificationMock).toHaveBeenCalledWith({
      title: "Erro!",
      description: "erro ao editar",
      clearPrevious: true,
    });
  });

  it("formata a data final do período ao editar o cargo", async () => {
    vi.mocked(editarCargosBaseAction).mockResolvedValueOnce({
      success: true,
      data: { id: 44 } as CargosBaseResponse,
    });

    const dataFim = new Date(2026, 5, 15);
    const { result } = renderHook(() => useCriarEditarCargosBase(44));

    await act(async () => {
      await result.current.onSubmitForm({
        ...payloadBase,
        possui_periodo_fechado: true,
        data_fim_periodo: dataFim,
      });
    });

    expect(editarCargosBaseAction).toHaveBeenCalledWith(
      44,
      expect.objectContaining({
        data_fim_periodo: dataFim.toISOString().split("T")[0],
      }),
    );
  });

  it("mantém o mesmo dia ao formatar a data no início e no fim do dia", async () => {
    vi.mocked(editarCargosBaseAction).mockResolvedValue({
      success: true,
      data: { id: 44 } as CargosBaseResponse,
    });

    const { result } = renderHook(() => useCriarEditarCargosBase(44));

    const inicioDoDia = new Date(2026, 4, 15, 0, 0, 0, 0);
    const fimDoDia = new Date(2026, 4, 15, 23, 59, 59, 999);

    await act(async () => {
      await result.current.onSubmitForm({
        ...payloadBase,
        possui_periodo_fechado: true,
        data_fim_periodo: inicioDoDia,
      });
    });

    await act(async () => {
      await result.current.onSubmitForm({
        ...payloadBase,
        possui_periodo_fechado: true,
        data_fim_periodo: fimDoDia,
      });
    });

    expect(editarCargosBaseAction).toHaveBeenNthCalledWith(
      1,
      44,
      expect.objectContaining({ data_fim_periodo: "2026-05-15" }),
    );
    expect(editarCargosBaseAction).toHaveBeenNthCalledWith(
      2,
      44,
      expect.objectContaining({ data_fim_periodo: "2026-05-15" }),
    );
  });

  it("usa a mensagem padrão de criação quando a falha não é um Error", async () => {
    vi.mocked(criarCargosBaseAction).mockRejectedValueOnce("falha crua");

    const { result } = renderHook(() => useCriarEditarCargosBase());

    await act(async () => {
      await result.current.onSubmitForm(payloadBase);
    });

    expect(errorNotificationMock).toHaveBeenCalledWith({
      title: "Erro!",
      description: "Não conseguimos criar o cargo base. Por favor, tente novamente.",
      clearPrevious: true,
    });
    expect(pushMock).not.toHaveBeenCalled();
  });

  it("usa a mensagem padrão de edição quando a falha não é um Error", async () => {
    vi.mocked(editarCargosBaseAction).mockRejectedValueOnce("falha crua");

    const { result } = renderHook(() => useCriarEditarCargosBase(88));

    await act(async () => {
      await result.current.onSubmitForm(payloadBase);
    });

    expect(errorNotificationMock).toHaveBeenCalledWith({
      title: "Erro!",
      description: "Não conseguimos salvar as alterações. Por favor, tente novamente.",
      clearPrevious: true,
    });
    expect(pushMock).not.toHaveBeenCalled();
  });
});

describe("cargoBaseParaFormulario", () => {
  const respostaApi = (campos: Record<string, unknown>) =>
    ({
      ...valoresApi,
      id: 60,
      codigo_cargo: 3360,
      quantidade_maxima_de_dias_de_licenca: 30,
      ...campos,
    }) as unknown as CargosBaseResponse;

  it("troca null por string vazia em todos os campos de texto", () => {
    const valores = cargoBaseParaFormulario(
      respostaApi({
        grupamento: null,
        descricao_resumida: null,
        descricao_completa: null,
        descricao_eol: null,
        provimento: null,
        situacao_funcional: null,
        status: null,
      }),
    );

    expect(valores).toEqual(
      expect.objectContaining({
        grupamento: "",
        descricao_resumida: "",
        descricao_completa: "",
        descricao_eol: "",
        provimento: "",
        situacao_funcional: "",
        status: "",
      }),
    );
  });

  it("converte código do cargo e quantidade de dias para texto", () => {
    const valores = cargoBaseParaFormulario(respostaApi({}));

    expect(valores.codigo_cargo).toBe("3360");
    expect(valores.quantidade_maxima_de_dias_de_licenca).toBe("30");
  });

  it("usa string vazia no código e zero na quantidade de dias quando vierem nulos", () => {
    const valores = cargoBaseParaFormulario(
      respostaApi({ codigo_cargo: null, quantidade_maxima_de_dias_de_licenca: null }),
    );

    expect(valores.codigo_cargo).toBe("");
    expect(valores.quantidade_maxima_de_dias_de_licenca).toBe("0");
  });

  it("converte a data final do período sem mudar o dia e usa null quando não há data", () => {
    expect(cargoBaseParaFormulario(respostaApi({ data_fim_periodo: "2026-01-31" })).data_fim_periodo).toEqual(
      new Date("2026/01/31"),
    );
    expect(cargoBaseParaFormulario(respostaApi({ data_fim_periodo: null })).data_fim_periodo).toBeNull();
  });

  it("completa com os valores padrão os campos que a API não enviou", () => {
    const { possui_periodo_fechado: _ignorado, ...semPeriodo } = respostaApi({});

    const valores = cargoBaseParaFormulario(semPeriodo as CargosBaseResponse);

    expect(valores.possui_periodo_fechado).toBe(false);
  });
});

describe("useCriarEditarCargosBase - módulo do cargo", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    formWatchMock.mockReturnValue(undefined);
    useFormMock.mockReturnValue({
      reset: formResetMock,
      trigger: formTriggerMock,
      getValues: formGetValuesMock,
      setValue: formSetValueMock,
      setError: formSetErrorMock,
    });
    useBuscarCargosBaseMock.mockReturnValue({ data: [], isLoading: false });
    useBuscarCargosBaseByIdMock.mockReturnValue({ data: undefined, isLoading: false });
  });

  it("envia o módulo convertido no cadastro, sem as linhas vazias", async () => {
    vi.mocked(criarCargosBaseAction).mockResolvedValueOnce({ success: true, data: { id: 1 } as CargosBaseResponse });
    const { result } = renderHook(() => useCriarEditarCargosBase());

    await act(async () => {
      await result.current.onSubmitForm(payloadBase);
    });

    expect(criarCargosBaseAction).toHaveBeenCalledWith(valoresApi);
  });

  it("envia o módulo completo na edição", async () => {
    vi.mocked(editarCargosBaseAction).mockResolvedValueOnce({ success: true, data: { id: 44 } as CargosBaseResponse });
    const { result } = renderHook(() => useCriarEditarCargosBase(44));

    await act(async () => {
      await result.current.onSubmitForm(payloadBase);
    });

    const [, valores] = vi.mocked(editarCargosBaseAction).mock.calls[0];
    expect(valores.modulo).toEqual(moduloPayload);
  });

  it("aplica os erros do módulo nos campos", async () => {
    vi.mocked(criarCargosBaseAction).mockResolvedValueOnce({
      success: false,
      error: "Existem campos inválidos no módulo do cargo. Verifique os campos destacados.",
      errosModulo: [
        { campo: "modulo.turmas.0.valor_inicial", mensagem: "Faixa sobreposta.", codigo: "faixa_sobreposta" },
        { campo: "modulo.tipos_unidade_educacional.0.tipos_ue", mensagem: "EMEF repetido." },
        { campo: "modulo.tipos_unidade_educacional.0.tipos_ue", mensagem: "CEI repetido." },
        { campo: "modulo", mensagem: "Informe ao menos uma faixa." },
      ],
    });
    const { result } = renderHook(() => useCriarEditarCargosBase());

    await act(async () => {
      await result.current.onSubmitForm(payloadBase);
    });

    expect(formSetErrorMock).toHaveBeenCalledWith("modulo.turmas.0.valor_inicial", {
      type: "server",
      message: "Faixa sobreposta.",
    });
    expect(formSetErrorMock).toHaveBeenCalledWith("modulo.tipos_unidade_educacional.0.tipos_ue", {
      type: "server",
      message: "EMEF repetido. CEI repetido.",
    });
    expect(formSetErrorMock).toHaveBeenCalledWith("modulo.root", {
      type: "server",
      message: "Informe ao menos uma faixa.",
    });
    expect(errorNotificationMock).toHaveBeenCalledWith({
      title: "Erro!",
      description: "Existem campos inválidos no módulo do cargo. Verifique os campos destacados.",
      clearPrevious: true,
    });
    expect(pushMock).not.toHaveBeenCalled();
  });

  it("não marca erro do módulo quando a falha é de outro campo", async () => {
    vi.mocked(criarCargosBaseAction).mockResolvedValueOnce({ success: false, error: "Código já cadastrado." });
    const { result } = renderHook(() => useCriarEditarCargosBase());

    await act(async () => {
      await result.current.onSubmitForm(payloadBase);
    });

    expect(formSetErrorMock).not.toHaveBeenCalled();
  });

  it("lança ErroSalvarCargoBase com os erros do módulo", async () => {
    const errosModulo = [{ campo: "modulo", mensagem: "Módulo obrigatório." }];
    vi.mocked(criarCargosBaseAction).mockResolvedValueOnce({ success: false, error: "Módulo obrigatório.", errosModulo });
    const { result } = renderHook(() => useCriarCargosBase());

    const erro = await result.current.mutateAsync({ values: valoresApi }).catch((e: unknown) => e);

    expect(erro).toBeInstanceOf(ErroSalvarCargoBase);
    expect((erro as ErroSalvarCargoBase).errosModulo).toEqual(errosModulo);
  });

  it("não envia o módulo no cadastro quando o formulário não tem módulo", async () => {
    vi.mocked(criarCargosBaseAction).mockResolvedValueOnce({ success: true, data: { id: 1 } as CargosBaseResponse });
    const { result } = renderHook(() => useCriarEditarCargosBase());
    const { modulo: _modulo, ...semModulo } = payloadBase;

    await act(async () => {
      await result.current.onSubmitForm(semModulo as createFormSchemaCargosBaseData);
    });

    expect(criarCargosBaseAction).toHaveBeenCalledWith(camposBase);
    expect(vi.mocked(criarCargosBaseAction).mock.calls[0][0]).not.toHaveProperty("modulo");
  });

  it("não envia o módulo na edição quando o formulário não tem módulo", async () => {
    vi.mocked(editarCargosBaseAction).mockResolvedValueOnce({ success: true, data: { id: 44 } as CargosBaseResponse });
    const { result } = renderHook(() => useCriarEditarCargosBase(44));
    const { modulo: _modulo, ...semModulo } = payloadBase;

    await act(async () => {
      await result.current.onSubmitForm(semModulo as createFormSchemaCargosBaseData);
    });

    const [, valores] = vi.mocked(editarCargosBaseAction).mock.calls[0];
    expect(valores).not.toHaveProperty("modulo");
    expect(valores).not.toHaveProperty("codigo_cargo");
    expect(valores).not.toHaveProperty("descricao_eol");
  });

  it("aplica os erros do módulo na edição", async () => {
    vi.mocked(editarCargosBaseAction).mockResolvedValueOnce({
      success: false,
      error: "Existem campos inválidos no módulo do cargo. Verifique os campos destacados.",
      errosModulo: [{ campo: "modulo.dre.0.valor_final", mensagem: "Informe um número inteiro." }],
    });
    const { result } = renderHook(() => useCriarEditarCargosBase(44));

    await act(async () => {
      await result.current.onSubmitForm(payloadBase);
    });

    expect(formSetErrorMock).toHaveBeenCalledWith("modulo.dre.0.valor_final", {
      type: "server",
      message: "Informe um número inteiro.",
    });
    expect(pushMock).not.toHaveBeenCalled();
  });

  it("não aplica erros quando a lista de erros do módulo vem vazia", async () => {
    vi.mocked(criarCargosBaseAction).mockResolvedValueOnce({ success: false, error: "Erro.", errosModulo: [] });
    const { result } = renderHook(() => useCriarEditarCargosBase());

    await act(async () => {
      await result.current.onSubmitForm(payloadBase);
    });

    expect(formSetErrorMock).not.toHaveBeenCalled();
    expect(errorNotificationMock).toHaveBeenCalledWith(expect.objectContaining({ description: "Erro." }));
  });

  it("lança ErroSalvarCargoBase na edição com os erros do módulo", async () => {
    const errosModulo = [{ campo: "modulo.turmas.0.valor_final", mensagem: "Inválido." }];
    vi.mocked(editarCargosBaseAction).mockResolvedValueOnce({ success: false, error: "Inválido.", errosModulo });
    const { result } = renderHook(() => useEditarCargosBase());

    const erro = await result.current.mutateAsync({ id: 7, values: valoresApi }).catch((e: unknown) => e);

    expect(erro).toBeInstanceOf(ErroSalvarCargoBase);
    expect((erro as ErroSalvarCargoBase).name).toBe("ErroSalvarCargoBase");
    expect((erro as ErroSalvarCargoBase).message).toBe("Inválido.");
    expect((erro as ErroSalvarCargoBase).errosModulo).toEqual(errosModulo);
  });

  it("deixa errosModulo indefinido quando a falha não é do módulo", () => {
    const erro = new ErroSalvarCargoBase({ success: false, error: "Código já cadastrado." });

    expect(erro).toBeInstanceOf(Error);
    expect(erro.errosModulo).toBeUndefined();
  });

  it("carrega o módulo vazio quando o cargo salvo não tem módulo", () => {
    const valores = cargoBaseParaFormulario({ ...valoresApi, id: 71, modulo: undefined } as CargosBaseResponse);

    expect(valores.modulo).toEqual(moduloFormVazio());
  });

  it("carrega o módulo salvo no formulário de edição", () => {
    const valores = cargoBaseParaFormulario({
      ...valoresApi,
      id: 70,
      modulo: moduloPayload,
    } as CargosBaseResponse);

    expect(valores.modulo).toEqual({
      turmas: [{ valor_inicial: "1", valor_final: "10", valor_modulo: "2" }],
      turnos_diurnos: [{ valor_inicial: "", valor_final: "", valor_modulo: "" }],
      turnos_vespertinos: [{ valor_inicial: "", valor_final: "", valor_modulo: "" }],
      turnos_noturnos: [{ valor_inicial: "", valor_final: "", valor_modulo: "" }],
      dre: [{ valor_inicial: "0", valor_final: "3", valor_modulo: "1" }],
      tipos_unidade_educacional: [{ tipos_ue: ["EMEF", "EMEFEI"], valor_modulo: "2" }],
    });
  });
});
