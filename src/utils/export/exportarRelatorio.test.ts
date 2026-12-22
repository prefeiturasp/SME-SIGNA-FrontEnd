import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { exportarRelatorio } from "./exportarRelatorio";
import { baixarArquivo } from "./baixarArquivo";

vi.mock("./baixarArquivo", () => ({ baixarArquivo: vi.fn() }));

const payload = { tipo: "DESIGNACAO" as const, colunas: ["dre" as const] };

describe("exportarRelatorio", () => {
  const fetchMock = vi.fn();

  beforeEach(() => {
    vi.clearAllMocks();
    vi.stubGlobal("fetch", fetchMock);
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("envia o payload ao route handler e baixa com o nome do header", async () => {
    const blob = new Blob(["xlsx"]);
    fetchMock.mockResolvedValueOnce({
      ok: true,
      headers: new Headers({ "Content-Disposition": 'attachment; filename="relatorio.xlsx"' }),
      blob: () => Promise.resolve(blob),
    });

    const result = await exportarRelatorio(payload);

    expect(result).toEqual({ success: true });
    expect(fetchMock).toHaveBeenCalledWith("/download/relatorio", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
    expect(baixarArquivo).toHaveBeenCalledWith(blob, "relatorio.xlsx");
  });

  it("usa nome padrão quando o header não informa o arquivo", async () => {
    const blob = new Blob(["x"]);
    fetchMock.mockResolvedValueOnce({ ok: true, headers: new Headers(), blob: () => Promise.resolve(blob) });

    await exportarRelatorio(payload);

    expect(baixarArquivo).toHaveBeenCalledWith(
      blob,
      expect.stringMatching(/^relatorio-.*\.xlsx$/)
    );
  });

  it("retorna o detail do erro devolvido pelo route handler", async () => {
    fetchMock.mockResolvedValueOnce(Response.json({ detail: "Sem registros" }, { status: 400 }));

    expect(await exportarRelatorio(payload)).toEqual({ success: false, error: "Sem registros" });
    expect(baixarArquivo).not.toHaveBeenCalled();
  });

  it("retorna mensagem padrão em falha de rede", async () => {
    fetchMock.mockRejectedValueOnce(new Error("offline"));

    expect(await exportarRelatorio(payload)).toEqual({
      success: false,
      error: "Erro ao exportar o relatório",
    });
  });

  it("retorna mensagem padrão quando o erro não tem corpo JSON", async () => {
    fetchMock.mockResolvedValueOnce(new Response("<html>", { status: 502 }));

    expect(await exportarRelatorio(payload)).toEqual({
      success: false,
      error: "Erro ao exportar o relatório",
    });
  });

  it("retorna mensagem padrão quando o erro JSON não tem detail", async () => {
    fetchMock.mockResolvedValueOnce(Response.json({}, { status: 400 }));

    expect(await exportarRelatorio(payload)).toEqual({
      success: false,
      error: "Erro ao exportar o relatório",
    });
  });
});
