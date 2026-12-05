const identificador = "[a-zA-Z0-9_-]{1,36}";
const documento = `documentos/${identificador}`;
const rutasGet = new RegExp(
  `^(usuarios(/${identificador})?|documentos|${documento}/preguntas)$`,
);
const rutasPost = new RegExp(
  `^(documentos/subir|${documento}/(preguntas/generar|retos|retos/${identificador}/preguntas/${identificador}/responder))$`,
);
const rutasDelete = new RegExp(`^${documento}$`);

async function enviar(request: Request, context: RouteContext<"/api/apunta/[...ruta]">) {
  const { ruta } = await context.params;
  const camino = ruta.join("/");
  const esPost = request.method === "POST";
  const esDelete = request.method === "DELETE";
  const rutasPermitidas = esPost ? rutasPost : esDelete ? rutasDelete : rutasGet;
  const url = new URL(request.url);
  if (!rutasPermitidas.test(camino)) {
    return Response.json({ error: "Ruta desconocida." }, { status: 404 });
  }
  if ((esPost || esDelete) && request.headers.get("sec-fetch-site") === "cross-site") {
    return Response.json({ error: "Solicitud de otro sitio." }, { status: 403 });
  }

  const base = (process.env.APUNTA_API_URL ?? "http://127.0.0.1:8085").replace(/\/$/, "");
  const destino = new URL(`${base}/api/${camino}`);
  const usuarioId = url.searchParams.get("usuarioId");
  if (usuarioId !== null) destino.searchParams.set("usuarioId", usuarioId);

  const headers = new Headers({ Accept: "application/json" });
  const tipo = request.headers.get("content-type");
  const longitud = request.headers.get("content-length");
  if (tipo) headers.set("content-type", tipo);
  if (longitud) headers.set("content-length", longitud);

  let respuesta: Response;
  try {
    const opciones: RequestInit & { duplex: "half" } = {
      method: request.method,
      headers,
      body: esPost ? request.body : null,
      duplex: "half",
      cache: "no-store",
      redirect: "error",
      signal: AbortSignal.any([request.signal, AbortSignal.timeout(90_000)]),
    };
    respuesta = await fetch(destino, opciones);
  } catch {
    return Response.json({ error: "La API de Apunta no respondió. Intenta de nuevo." }, { status: 502 });
  }

  return new Response(respuesta.body, {
    status: respuesta.status,
    headers: {
      "Content-Type": respuesta.headers.get("content-type") ?? "application/json",
      "Cache-Control": "no-store",
    },
  });
}

export { enviar as GET, enviar as POST, enviar as DELETE };
