import { encaminharDownload } from "@/utils/download/encaminharDownload";
import { ENDPOINTS_RELATORIO } from "@/utils/relatorios/relatorio";

/** Repassa a planilha do relatório gerada pelo backend. */
export async function POST(request: Request): Promise<Response> {
  return encaminharDownload(request, {
    endpoint: ENDPOINTS_RELATORIO.exportar,
    mensagemPadrao: "Erro ao exportar o relatório",
  });
}
