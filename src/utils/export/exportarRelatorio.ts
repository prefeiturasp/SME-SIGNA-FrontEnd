import { format } from "date-fns";
import { baixarArquivo } from "./baixarArquivo";
import { ExportarRelatorioPayload } from "@/types/relatorio";

export type ExportarRelatorioResult =
  | { success: true }
  | { success: false; error: string };

const MENSAGEM_PADRAO = "Erro ao exportar o relatório";

const nomeArquivoPadrao = () =>
  `relatorio-${format(new Date(), "yyyy-MM-dd_HH-mm-ss")}.xlsx`;

const nomeArquivoDoHeader = (contentDisposition: string | null): string | undefined =>
  contentDisposition?.match(/filename="?([^";]+)"?/)?.[1];

/** Baixa o relatório em Excel via route handler `/download/relatorio`. */
export const exportarRelatorio = async (
  payload: ExportarRelatorioPayload
): Promise<ExportarRelatorioResult> => {
  try {
    const response = await fetch("/download/relatorio", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });

    if (!response.ok) {
      const body = await response.json().catch(() => null);
      return { success: false, error: body?.detail ?? MENSAGEM_PADRAO };
    }

    const blob = await response.blob();
    const fileName =
      nomeArquivoDoHeader(response.headers.get("Content-Disposition")) ?? nomeArquivoPadrao();
    baixarArquivo(blob, fileName);

    return { success: true };
  } catch {
    return { success: false, error: MENSAGEM_PADRAO };
  }
};
