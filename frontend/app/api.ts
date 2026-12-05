export type Usuario = {
  id: string;
  nombre: string;
  xpTotal: number;
  metaXp: number;
  diaRacha: number;
};

export type Documento = {
  id: string;
  usuarioId: string;
  nombreArchivo: string;
  tipo: "PDF" | "TXT";
  tamano: number;
  fechaSubido: string;
};

export type Opcion = { id: string; literal: string; texto: string };
export type Pregunta = { id: string; enunciado: string; tema: string; opciones: Opcion[] };

export type Respuesta = {
  preguntaId: string;
  opcionId: string;
  correcta: boolean;
  retroalimentacion: string;
};

export type Progreso = {
  retoId: string;
  estado: "EN_PROCESO" | "COMPLETADO" | "ABONADO";
  totalPreguntas: number;
  respondidas: number;
  respuestasAcertadas: number;
  xpGanado: number;
};

export type Reto = {
  documento: Documento;
  preguntas: Pregunta[];
  progreso: Progreso;
  inicio: number;
  respuestas: Respuesta[];
};

async function solicitarRespuesta(ruta: string, error: string, opciones?: RequestInit): Promise<Response> {
  const respuesta = await fetch(`/api/apunta/${ruta}`, opciones).catch((causa: unknown) => {
    if (opciones?.signal?.aborted) throw causa;
    throw new Error("La API de Apunta no respondió. Intenta de nuevo.");
  });
  if (!respuesta.ok) {
    if (respuesta.status === 502 || respuesta.status === 504) {
      throw new Error("La API de Apunta no respondió. Intenta de nuevo.");
    }
    if (respuesta.status === 413) throw new Error("El PDF supera el límite de 15 MB.");
    if (respuesta.status === 422) {
      throw new Error("El documento no tiene suficiente texto para generar preguntas.");
    }
    throw new Error(error);
  }
  return respuesta;
}

async function solicitar<T>(ruta: string, error: string, opciones?: RequestInit): Promise<T> {
  const respuesta = await solicitarRespuesta(ruta, error, opciones);
  return respuesta.json() as Promise<T>;
}

function delUsuario(ruta: string, id: string) {
  return `${ruta}?${new URLSearchParams({ usuarioId: id })}`;
}

export const api = {
  usuarios: (signal?: AbortSignal) =>
    solicitar<Usuario[]>("usuarios", "No se pudieron cargar los perfiles.", { signal }),

  usuario: (id: string) =>
    solicitar<Usuario>(`usuarios/${encodeURIComponent(id)}`, "No se pudo actualizar tu experiencia."),

  documentos: (usuarioId: string, signal?: AbortSignal) =>
    solicitar<Documento[]>(delUsuario("documentos", usuarioId), "No se pudieron cargar tus archivos.", { signal }),

  eliminarDocumento: async (documentoId: string, usuarioId: string) => {
    await solicitarRespuesta(
      delUsuario(`documentos/${encodeURIComponent(documentoId)}`, usuarioId),
      "No se pudo eliminar el archivo. Intenta de nuevo.",
      { method: "DELETE" },
    );
  },

  subir: (file: File, usuarioId: string) => {
    const data = new FormData();
    data.set("file", file, file.name);
    data.set("usuarioId", usuarioId);
    return solicitar<Documento>("documentos/subir", "No se pudo subir el archivo. Verifica que el PDF sea legible.", {
      method: "POST",
      body: data,
    });
  },

  iniciarReto: async (documento: Documento, usuarioId: string): Promise<Reto> => {
    const ruta = `documentos/${encodeURIComponent(documento.id)}`;
    const preguntas = await solicitar<Pregunta[]>(
      delUsuario(`${ruta}/preguntas`, usuarioId),
      "No se pudieron consultar las preguntas del documento.",
    );
    if (!preguntas.length) {
      await solicitar(
        delUsuario(`${ruta}/preguntas/generar`, usuarioId),
        "No se pudieron generar las preguntas. Intenta de nuevo.",
        { method: "POST" },
      );
    }

    const iniciado = await solicitar<{ progreso: Progreso; preguntas: Pregunta[] }>(
      delUsuario(`${ruta}/retos`, usuarioId),
      "No se pudo iniciar el reto. Intenta de nuevo.",
      { method: "POST" },
    );
    return { ...iniciado, documento, inicio: Date.now(), respuestas: [] };
  },

  responder: (reto: Reto, preguntaId: string, opcionId: string, usuarioId: string) => {
    const ruta = `documentos/${encodeURIComponent(reto.documento.id)}/retos/${encodeURIComponent(reto.progreso.retoId)}/preguntas/${encodeURIComponent(preguntaId)}/responder`;
    return solicitar<{ progreso: Progreso; respuesta: Respuesta }>(
      delUsuario(ruta, usuarioId),
      "No se pudo guardar tu respuesta. Intenta de nuevo.",
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ opcionId }),
      },
    );
  },
};
