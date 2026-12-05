"use client";

import { useEffect, useRef, useState } from "react";
import { api, type Documento, type Reto, type Usuario } from "./api";
import Inicio from "./inicio";
import { Cabecera, Pie } from "./interfaz";
import { Juego, Resumen, Revision } from "./reto";

const secciones = {
  inicio: ["Tu espacio para aprender", "Un poco de práctica, un gran avance."],
  reto: ["Reto de práctica", "Cada pregunta es una oportunidad para aprender."],
  resumen: ["Resumen del reto", "Un reto terminado. Muchas ideas que se quedan contigo."],
  revision: ["Revisión del reto", "Cada respuesta te ayuda a seguir aprendiendo."],
};

type Archivos = { usuarioId: string; datos: Documento[] } | { usuarioId: string; error: string };
type Peticion =
  | { tipo: "subida" }
  | { tipo: "inicio" | "eliminacion"; documentoId: string }
  | { tipo: "respuesta" };
const perfilClave = "apunta-perfil";

function mensaje(error: unknown) {
  return error instanceof Error ? error.message : "Ocurrió un error. Intenta de nuevo.";
}

export default function Apunta() {
  const [usuarios, setUsuarios] = useState<Usuario[]>();
  const [usuarioId, setUsuarioId] = useState("");
  const [errorUsuarios, setErrorUsuarios] = useState("");
  const [numeroCarga, setNumeroCarga] = useState(0);
  const [archivos, setArchivos] = useState<Archivos>();
  const [numeroCargaArchivos, setNumeroCargaArchivos] = useState(0);
  const [pantalla, setPantalla] = useState<keyof typeof secciones>("inicio");
  const [peticion, setPeticion] = useState<Peticion | null>(null);
  const pendiente = useRef(false);
  const [avisoCarga, setAvisoCarga] = useState("");
  const [errorReto, setErrorReto] = useState("");
  const [documentoPorEliminar, setDocumentoPorEliminar] = useState<Documento | null>(null);
  const [errorEliminacion, setErrorEliminacion] = useState("");
  const [reto, setReto] = useState<Reto>();
  const [mostrarRespuesta, setMostrarRespuesta] = useState(false);
  const [opcionEnviada, setOpcionEnviada] = useState<string | null>(null);
  const cambioDePantalla = useRef(false);

  const usuario = usuarios?.find((perfil) => perfil.id === usuarioId);
  const vistaArchivos = archivos?.usuarioId === usuarioId ? archivos : undefined;
  const documentos = vistaArchivos && "datos" in vistaArchivos ? vistaArchivos.datos : undefined;

  useEffect(() => {
    const control = new AbortController();
    api.usuarios(control.signal).then((perfiles) => {
      if (control.signal.aborted) return;
      let anterior: string | null = null;
      try {
        anterior = window.localStorage.getItem(perfilClave);
      } catch {
        // El selector también funciona sin almacenamiento del navegador.
      }
      setUsuarioId(perfiles.find((perfil) => perfil.id === anterior)?.id ?? perfiles[0]?.id ?? "");
      setUsuarios(perfiles);
    }).catch((error: unknown) => {
      if (!control.signal.aborted) setErrorUsuarios(mensaje(error));
    });
    return () => control.abort();
  }, [numeroCarga]);

  useEffect(() => {
    if (!usuarioId) return;
    const control = new AbortController();
    api.documentos(usuarioId, control.signal).then((datos) => {
      if (!control.signal.aborted) setArchivos({ usuarioId, datos });
    }).catch((error: unknown) => {
      if (!control.signal.aborted) setArchivos({ usuarioId, error: mensaje(error) });
    });
    return () => control.abort();
  }, [usuarioId, numeroCargaArchivos]);

  const paso = reto?.progreso.respondidas;
  useEffect(() => {
    if (!cambioDePantalla.current || (pantalla === "reto" && mostrarRespuesta)) return;
    window.scrollTo(0, 0);
    document.querySelector<HTMLElement>("main h1")?.focus({ preventScroll: true });
  }, [pantalla, paso, mostrarRespuesta]);

  function cambiarPantalla(destino: keyof typeof secciones) {
    cambioDePantalla.current = true;
    setPantalla(destino);
  }

  function cambiarUsuario(id: string) {
    if (pendiente.current) return;
    setUsuarioId(id);
    setArchivos(undefined);
    setErrorReto("");
    setErrorEliminacion("");
    setAvisoCarga("");
    try {
      window.localStorage.setItem(perfilClave, id);
    } catch {
      // Se conserva la selección durante esta visita.
    }
  }

  async function ejecutar(tarea: Peticion, trabajo: () => Promise<void>, alFallar: (error: string) => void) {
    if (pendiente.current) return;
    pendiente.current = true;
    setPeticion(tarea);
    try {
      await trabajo();
    } catch (error) {
      alFallar(mensaje(error));
    } finally {
      pendiente.current = false;
      setPeticion(null);
    }
  }

  function subir(archivo: File) {
    if (pendiente.current || !usuario) return;
    if (!/\.pdf$/i.test(archivo.name) || (archivo.type && archivo.type !== "application/pdf") || archivo.size === 0) {
      setAvisoCarga("Elige un archivo PDF con contenido.");
      return;
    }
    if (archivo.size > 15 * 1024 ** 2) {
      setAvisoCarga("El PDF supera el límite de 15 MB.");
      return;
    }
    const pdf = archivo.type === "application/pdf" ? archivo : new File([archivo], archivo.name, { type: "application/pdf" });
    setAvisoCarga("");
    void ejecutar({ tipo: "subida" }, async () => {
      const subido = await api.subir(pdf, usuario.id);
      setArchivos({ usuarioId: usuario.id, datos: [subido, ...(documentos ?? []).filter((doc) => doc.id !== subido.id)] });
      setAvisoCarga("Archivo subido. Ya puedes iniciar tu reto.");
    }, setAvisoCarga);
  }

  function jugar(documento: Documento) {
    if (pendiente.current || !usuario) return;
    setErrorReto("");
    setAvisoCarga("");
    void ejecutar({ tipo: "inicio", documentoId: documento.id }, async () => {
      const iniciado = await api.iniciarReto(documento, usuario.id);
      setReto(iniciado);
      setMostrarRespuesta(false);
      setOpcionEnviada(null);
      cambiarPantalla("reto");
    }, setErrorReto);
  }

  function solicitarEliminacion(documento: Documento) {
    if (pendiente.current || !usuario) return;
    setErrorEliminacion("");
    setDocumentoPorEliminar(documento);
  }

  function cancelarEliminacion() {
    if (pendiente.current) return;
    setDocumentoPorEliminar(null);
  }

  function confirmarEliminacion() {
    const documento = documentoPorEliminar;
    if (pendiente.current || !usuario || !documento) return;

    setErrorEliminacion("");
    setErrorReto("");
    setAvisoCarga("");
    void ejecutar({ tipo: "eliminacion", documentoId: documento.id }, async () => {
      await api.eliminarDocumento(documento.id, usuario.id);
      setArchivos((actuales) => {
        if (actuales?.usuarioId !== usuario.id || !("datos" in actuales)) return actuales;
        return { ...actuales, datos: actuales.datos.filter((doc) => doc.id !== documento.id) };
      });
      setDocumentoPorEliminar(null);
    }, setErrorEliminacion);
  }

  function responder(preguntaId: string, opcionId: string) {
    if (pendiente.current || !usuario || !reto || mostrarRespuesta) return;
    setErrorReto("");
    setOpcionEnviada(opcionId);
    void ejecutar({ tipo: "respuesta" }, async () => {
      const resultado = await api.responder(reto, preguntaId, opcionId, usuario.id);
      setReto({ ...reto, progreso: resultado.progreso, respuestas: [...reto.respuestas, resultado.respuesta] });
      setMostrarRespuesta(true);
      if (resultado.progreso.estado === "COMPLETADO") {
        const actualizado = await api.usuario(usuario.id).catch(() => ({
          ...usuario, xpTotal: usuario.xpTotal + resultado.progreso.xpGanado,
        }));
        setUsuarios((perfiles) => perfiles?.map((perfil) => perfil.id === actualizado.id ? actualizado : perfil));
      }
    }, setErrorReto);
  }

  function seguir() {
    if (reto?.progreso.estado === "COMPLETADO") {
      cambiarPantalla("resumen");
      return;
    }
    setOpcionEnviada(null);
    setMostrarRespuesta(false);
  }

  function alInicio() {
    if (pendiente.current || pantalla === "inicio") return;
    setErrorReto("");
    setReto(undefined);
    cambiarPantalla("inicio");
  }

  let estadoArchivos;
  if (errorUsuarios) {
    estadoArchivos = (
      <div className="mensaje error" role="alert">{errorUsuarios}
        <button className="boton secundario" type="button" onClick={() => {
          setErrorUsuarios("");
          setNumeroCarga((valor) => valor + 1);
        }}>Reintentar</button>
      </div>
    );
  } else if (usuarios?.length === 0) {
    estadoArchivos = <p className="mensaje" role="status">La API todavía no tiene perfiles de estudio.</p>;
  } else if (vistaArchivos && "error" in vistaArchivos) {
    estadoArchivos = (
      <div className="mensaje error" role="alert">{vistaArchivos.error}
        <button className="boton secundario" type="button" onClick={() => {
          setArchivos(undefined);
          setNumeroCargaArchivos((valor) => valor + 1);
        }}>Reintentar</button>
      </div>
    );
  } else if (!documentos) {
    estadoArchivos = <p className="mensaje" role="status">Cargando tus archivos…</p>;
  }

  return (
    <div className={`app vista-${pantalla}`}>
      <Cabecera usuario={usuario} usuarios={usuarios ?? []} seccion={secciones[pantalla][0]}
        puedeCambiar={pantalla === "inicio" && !peticion} navegacionBloqueada={!!peticion}
        alCambiar={cambiarUsuario} alIrInicio={alInicio} />
      {pantalla === "inicio" && (
        <Inicio usuario={usuario} documentos={documentos} estadoArchivos={estadoArchivos}
          subiendo={peticion?.tipo === "subida"} preparando={peticion?.tipo === "inicio" ? peticion.documentoId : null}
          eliminando={peticion?.tipo === "eliminacion" ? peticion.documentoId : null}
          avisoCarga={avisoCarga} errorReto={errorReto}
          documentoPorEliminar={documentoPorEliminar} errorEliminacion={errorEliminacion}
          alSubir={subir} alJugar={jugar} alEliminar={solicitarEliminacion}
          alCancelarEliminacion={cancelarEliminacion} alConfirmarEliminacion={confirmarEliminacion} />
      )}
      {pantalla === "reto" && reto && (
        <Juego reto={reto} respuesta={mostrarRespuesta ? reto.respuestas.at(-1) : undefined}
          opcionEnviada={opcionEnviada} enviando={peticion?.tipo === "respuesta"} error={errorReto}
          alResponder={responder} alSeguir={seguir} alSalir={alInicio} />
      )}
      {pantalla === "resumen" && reto && usuario && <Resumen reto={reto} usuario={usuario} alInicio={alInicio} alRevisar={() => cambiarPantalla("revision")} />}
      {pantalla === "revision" && reto && <Revision reto={reto} alVolver={() => cambiarPantalla("resumen")} />}
      <Pie>{secciones[pantalla][1]}</Pie>
    </div>
  );
}
