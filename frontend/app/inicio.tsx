import { useEffect, useRef, useState, type ReactNode } from "react";
import type { Documento, Usuario } from "./api";
import { Icono } from "./interfaz";

const pasos = [
  ["Sube tu documento", "Elige lo que quieres repasar."],
  ["Acepta el reto", "Responde, piensa y aprende."],
  ["Suma experiencia", "Celebra cada nuevo avance."],
];

const fechaHoy = new Intl.DateTimeFormat("sv-SE", { timeZone: "America/Bogota" });
const fechaLarga = new Intl.DateTimeFormat("es-CO", { day: "numeric", month: "long", timeZone: "UTC" });
const numero = new Intl.NumberFormat("es-CO", { maximumFractionDigits: 1 });

function fechaDeCarga(valor: string) {
  const fecha = valor.slice(0, 10);
  const dia = new Date(`${fecha}T00:00:00Z`);
  if (Number.isNaN(dia.getTime())) return "";
  const hoy = new Date(`${fechaHoy.format(new Date())}T00:00:00Z`);
  const diferencia = (hoy.getTime() - dia.getTime()) / 86_400_000;
  if (diferencia === 0) return "Añadido hoy";
  if (diferencia === 1) return "Añadido ayer";
  return `Añadido el ${fechaLarga.format(dia)}`;
}

function peso(bytes: number) {
  if (bytes >= 1_048_576) return `${numero.format(bytes / 1_048_576)} MB`;
  if (bytes >= 1024) return `${numero.format(bytes / 1024)} KB`;
  return `${bytes} B`;
}

function Carga({ habilitada, bloqueada, subiendo, aviso, alSubir }: {
  habilitada: boolean;
  bloqueada: boolean;
  subiendo: boolean;
  aviso: string;
  alSubir: (archivo: File) => void;
}) {
  const [arrastrando, setArrastrando] = useState(false);
  const disponible = habilitada && !bloqueada;

  return (
    <section className={`carga ${arrastrando ? "carga-activa" : ""}`} aria-labelledby="titulo-carga"
      onDragOver={(e) => {
        if (!e.dataTransfer.types.includes("Files")) return;
        e.preventDefault();
        e.dataTransfer.dropEffect = disponible ? "copy" : "none";
        setArrastrando(disponible);
      }}
      onDragLeave={(e) => {
        if (!(e.relatedTarget instanceof Node) || !e.currentTarget.contains(e.relatedTarget)) setArrastrando(false);
      }}
      onDrop={(e) => {
        e.preventDefault();
        setArrastrando(false);
        const archivo = e.dataTransfer.files[0];
        if (disponible && archivo) alSubir(archivo);
      }}>
      <span className="carga-icono"><Icono nombre="nube" size={32} /></span>
      <h2 id="titulo-carga">Sube tus apuntes para jugar (.pdf)</h2>
      <p>Arrastra tu archivo aquí o elígelo desde tu equipo.</p>
      <label className={`boton primario selector-archivo ${disponible ? "" : "deshabilitado"}`}>
        <input className="solo-lectores" type="file" name="file" accept="application/pdf,.pdf"
          aria-describedby="limite-archivo" disabled={!disponible} onChange={(e) => {
            const archivo = e.target.files?.[0];
            e.target.value = "";
            if (archivo) alSubir(archivo);
          }} />
        <Icono nombre="mas" /> {subiendo ? "Subiendo archivo…" : "Subir Archivo"}
      </label>
      <small id="limite-archivo">PDF · Hasta 15 MB por archivo</small>
      {aviso && <p className="aviso" role="status">{aviso}</p>}
    </section>
  );
}

export default function Inicio({
  usuario, documentos, estadoArchivos, subiendo, preparando, eliminando, avisoCarga, errorReto,
  documentoPorEliminar, errorEliminacion, alSubir, alJugar, alEliminar,
  alCancelarEliminacion, alConfirmarEliminacion,
}: {
  usuario?: Usuario;
  documentos?: Documento[];
  estadoArchivos?: ReactNode;
  subiendo: boolean;
  preparando: string | null;
  eliminando: string | null;
  avisoCarga: string;
  errorReto: string;
  documentoPorEliminar: Documento | null;
  errorEliminacion: string;
  alSubir: (archivo: File) => void;
  alJugar: (documento: Documento) => void;
  alEliminar: (documento: Documento) => void;
  alCancelarEliminacion: () => void;
  alConfirmarEliminacion: () => void;
}) {
  const modalEliminar = useRef<HTMLDialogElement>(null);
  const tituloArchivos = useRef<HTMLHeadingElement>(null);
  const mostrarConfirmacion = documentoPorEliminar !== null;
  const bloqueada = subiendo || preparando !== null || eliminando !== null;
  const dias = usuario?.diaRacha ?? 0;
  const xp = usuario?.xpTotal ?? 0;
  const meta = usuario?.metaXp ?? 0;

  useEffect(() => {
    const modal = modalEliminar.current;
    if (!modal) return;
    if (mostrarConfirmacion && !modal.open) modal.showModal();
    if (!mostrarConfirmacion && modal.open) {
      modal.close();
      if (document.activeElement === document.body) tituloArchivos.current?.focus();
    }
  }, [mostrarConfirmacion]);

  return (
    <main className="envoltura inicio">
      <div className="bienvenida">
        <div>
          <h1 tabIndex={-1}>{usuario ? `¡Hola, ${usuario.nombre}! ¿Qué aprendemos hoy?` : "¿Qué aprendemos hoy?"}</h1>
          <p>Convierte tus apuntes en preguntas. Cada reto te lleva más lejos.</p>
        </div>
        {usuario && <span className="racha"><Icono nombre="llama" size={19} /> {dias} {dias === 1 ? "día" : "días"} en racha</span>}
      </div>
      <div className="paneles">
        <div className="columna-principal">
          <Carga habilitada={!!usuario && !!documentos} bloqueada={bloqueada} subiendo={subiendo} aviso={avisoCarga} alSubir={alSubir} />
          <section className="archivos" aria-labelledby="titulo-archivos">
            <div className="seccion-archivos">
              <h2 id="titulo-archivos" ref={tituloArchivos} tabIndex={-1}>Tus Archivos</h2>
              {documentos && <span role="status">{documentos.length} {documentos.length === 1 ? "documento guardado" : "documentos guardados"}</span>}
            </div>
            {estadoArchivos}
            {errorReto && <p className="mensaje error" role="alert">{errorReto}</p>}
            {documentos?.length === 0 && <p className="mensaje">Todavía no tienes archivos. Sube un PDF para empezar.</p>}
            {documentos && documentos.length > 0 && (
              <ul className="lista-archivos">
                {documentos.map((documento, index) => (
                  <li className="archivo" key={documento.id}>
                    <span className={`archivo-icono tono-${index % 3}`}><Icono nombre="archivo" size={23} /></span>
                    <div className="archivo-info">
                      <h3>{documento.nombreArchivo}</h3>
                      <p>{[documento.tipo, peso(documento.tamano), fechaDeCarga(documento.fechaSubido)].filter(Boolean).join(" · ")}</p>
                    </div>
                    <div className="archivo-acciones">
                      <button type="button" className="boton primario boton-jugar" disabled={bloqueada}
                        aria-label={`Jugar reto de ${documento.nombreArchivo}`}
                        onClick={() => alJugar(documento)}>
                        <Icono nombre="jugar" /> {preparando === documento.id ? "Preparando…" : "¡Jugar reto!"}
                      </button>
                      <button type="button" className="boton secundario boton-eliminar" disabled={bloqueada}
                        aria-label={`Eliminar ${documento.nombreArchivo}`}
                        aria-haspopup="dialog"
                        onClick={() => alEliminar(documento)}>
                        Eliminar
                      </button>
                    </div>
                  </li>
                ))}
              </ul>
            )}
            {preparando && <span className="solo-lectores" role="status">Preparando las preguntas del reto.</span>}
          </section>
        </div>
        <aside className="columna-lateral">
          <section className="meta">
            <div className="meta-cabecera">
              <h2>Tu próxima meta</h2>
              <span className="meta-icono"><Icono nombre="meta" /></span>
            </div>
            {usuario ? (
              <>
                <p className="meta-valor"><strong>{xp}</strong> {meta > 0 ? `/ ${meta} XP` : "XP"}</p>
                <progress className="barra meta-barra" max={meta || 1} value={meta > 0 ? Math.min(xp, meta) : 0} aria-label="Progreso de experiencia" />
                <p>{meta > 0 && xp >= meta ? "¡Alcanzaste tu meta de experiencia! Sigue practicando." : "¡Vas muy bien! Sigue jugando y alcanza tu objetivo de experiencia."}</p>
              </>
            ) : <p className="meta-vacia">Tu experiencia aparecerá cuando se cargue tu perfil.</p>}
          </section>
          <section className="pasos">
            <h2>De apuntes a superpoderes</h2>
            <ol>
              {pasos.map(([titulo, descripcion], index) => (
                <li key={titulo}>
                  <span className="paso-numero" aria-hidden="true">{index + 1}</span>
                  <div><h3>{titulo}</h3><p>{descripcion}</p></div>
                </li>
              ))}
            </ol>
          </section>
          <p className="consejo"><Icono nombre="idea" size={25} /> Un reto al día hace que lo aprendido se quede contigo.</p>
        </aside>
      </div>
      <dialog ref={modalEliminar} className="modal-eliminar" aria-labelledby="titulo-eliminar"
        aria-describedby="descripcion-eliminar" onCancel={(evento) => {
          evento.preventDefault();
          alCancelarEliminacion();
        }}>
        <h2 id="titulo-eliminar">¿Eliminar documento?</h2>
        <p id="descripcion-eliminar">
          Se eliminará <strong>{documentoPorEliminar?.nombreArchivo}</strong> junto con sus retos asociados.
        </p>
        {errorEliminacion && mostrarConfirmacion && <p className="mensaje error" role="alert">{errorEliminacion}</p>}
        <div className="modal-acciones">
          <button type="button" className="boton secundario" aria-disabled={eliminando !== null}
            onClick={alCancelarEliminacion}>Cancelar</button>
          <button type="button" className="boton peligro" aria-disabled={eliminando !== null}
            onClick={alConfirmarEliminacion}>
            {eliminando ? "Eliminando…" : "Eliminar"}
          </button>
        </div>
        <span className="solo-lectores" role="status">{eliminando ? "Eliminando el archivo." : ""}</span>
      </dialog>
    </main>
  );
}
