import { encaminharDownload } from "@/utils/download/encaminharDownload";

/** Repassa a lauda (PDF ou Word) gerada pelo backend. */
export async function POST(request: Request): Promise<Response> {
  return encaminharDownload(request, {
    endpoint: "/designacao/portarias/lauda/",
    mensagemPadrao: "Erro ao gerar a lauda",
    // Erro de validação do campo `ordenacao`, que vem como lista de mensagens.
    extrairMensagem: ({ ordenacao }) => {
      const erro = Array.isArray(ordenacao) ? ordenacao[0] : ordenacao;
      return typeof erro === "string" ? erro : undefined;
    },
  });
}
