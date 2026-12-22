import axios from "axios";
import { cookies } from "next/headers";
import { toAxiosError } from "@/lib/axios-error";

export const MENSAGEM_CORPO_INVALIDO = "Corpo da requisição inválido";

interface OpcoesEncaminharDownload {
  /** Caminho no backend, relativo a NEXT_PUBLIC_API_URL. */
  endpoint: string;
  /** Mensagem usada quando o erro do backend não traz uma legível. */
  mensagemPadrao: string;
  /**
   * Extrai a mensagem de um corpo de erro já decodificado, para formatos além
   * do `detail` padrão (ex.: erros de validação de um campo).
   */
  extrairMensagem?: (corpo: Record<string, unknown>) => string | undefined;
}

// O token fica em cookie httpOnly, então o browser não consegue chamar o
// backend direto. Os route handlers de download usam esta função para repassar
// o arquivo gerado pelo backend mantendo Content-Type e Content-Disposition
// (nome do arquivo).
export async function encaminharDownload(
  request: Request,
  { endpoint, mensagemPadrao, extrairMensagem }: OpcoesEncaminharDownload
): Promise<Response> {
  const cookieStore = await cookies();
  const token = cookieStore.get("auth_token")?.value;

  if (!token) {
    return Response.json({ detail: "Usuário não autenticado" }, { status: 401 });
  }

  let payload: unknown;
  try {
    payload = await request.json();
  } catch {
    return Response.json({ detail: MENSAGEM_CORPO_INVALIDO }, { status: 400 });
  }

  try {
    const response = await axios.post<ArrayBuffer>(
      `${process.env.NEXT_PUBLIC_API_URL}${endpoint}`,
      payload,
      {
        headers: { Authorization: `Bearer ${token}` },
        responseType: "arraybuffer",
      }
    );

    const headers = new Headers();
    for (const name of ["content-type", "content-disposition"]) {
      const value = response.headers[name];
      if (typeof value === "string") headers.set(name, value);
    }

    return new Response(response.data, { status: 200, headers });
  } catch (err) {
    const error = toAxiosError<ArrayBuffer>(err);
    const status = error.response?.status ?? 500;
    const detail = extrairDetalhe(error.response?.data, extrairMensagem) ?? mensagemPadrao;

    return Response.json({ detail }, { status });
  }
}

// Com responseType "arraybuffer" o corpo do erro também chega binário;
// decodifica para recuperar o `detail` que o exception handler do backend envia.
const extrairDetalhe = (
  data: ArrayBuffer | undefined,
  extrairMensagem: OpcoesEncaminharDownload["extrairMensagem"]
): string | undefined => {
  if (!data) return undefined;

  try {
    const corpo = JSON.parse(Buffer.from(data).toString("utf-8"));
    if (typeof corpo?.detail === "string") return corpo.detail;
    return corpo && typeof corpo === "object" ? extrairMensagem?.(corpo) : undefined;
  } catch {
    return undefined;
  }
};
