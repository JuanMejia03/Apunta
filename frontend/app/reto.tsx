import Image from "next/image";
import { useEffect, useRef, useState, type FormEvent } from "react";
import type { Respuesta, Reto, Usuario } from "./api";
import { Icono } from "./interfaz";

function nombreDelReto(archivo: string) {
  return archivo.replace(/\.(pdf|txt)$/i, "").replaceAll("_", " ");
}

function Cronometro({ desde }: { desde: number }) {
  const [segundos, setSegundos] = useState(0);
  useEffect(() => {
    const intervalo = window.setInterval(() => {
      setSegundos(Math.max(0, Math.floor((Date.now() - desde) / 1000)));
    }, 1000);
    return () => window.clearInterval(intervalo);
  }, [desde]);
  const tiempo = [Math.floor(segundos / 60), segundos % 60].map((valor) => String(valor).padStart(2, "0")).join(":");
  return <span className="cronometro" title="Tiempo transcurrido"><Icono nombre="reloj" size={21} /> {tiempo}</span>;
}

export function Juego({ reto, respuesta, opcionEnviada, enviando, error, alResponder, alSeguir, alSalir }: {
  reto: Reto;
  respuesta: Respuesta | undefined;
  opcionEnviada: string | null;
  enviando: boolean;
  error: string;
  alResponder: (preguntaId: string, opcionId: string) => void;
  alSeguir: () => void;
  alSalir: () => void;
}) {
  const indice = reto.progreso.respondidas - (respuesta ? 1 : 0);
  const pregunta = reto.preguntas[indice];
  const titulo = nombreDelReto(reto.documento.nombreArchivo);
  const total = reto.progreso.totalPreguntas;
  const completado = reto.progreso.estado === "COMPLETADO";
  const siguiente = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (respuesta && !enviando) siguiente.current?.focus();
  }, [respuesta, enviando]);

  function responder(evento: FormEvent<HTMLFormElement>) {
    evento.preventDefault();
    const boton = (evento.nativeEvent as SubmitEvent).submitter;
    if (boton instanceof HTMLButtonElement) alResponder(pregunta.id, boton.value);
  }

  return (
    <main className="juego">
      <div className="reto-cabecera">
        <div className="reto-documento">
          <span className="tema-icono"><Icono nombre="tema" size={21} /></span>
          <span>{titulo}</span>
        </div>
        <button type="button" className="boton texto boton-salir" onClick={alSalir} disabled={enviando}>
          <Icono nombre="cerrar" size={16} /> Salir del reto
        </button>
      </div>
      <div className="reto-estado">
        <p>Pregunta {indice + 1} de {total}</p>
        <Cronometro desde={reto.inicio} />
      </div>
      <progress className="barra reto-barra" max={total} value={indice + 1} aria-label={`Pregunta ${indice + 1} de ${total}`} />
      <section className="pregunta">
        <p><Icono nombre="brillo" size={17} /> {pregunta.tema || titulo}</p>
        <h1 id="enunciado" tabIndex={-1}>{pregunta.enunciado}</h1>
      </section>
      <form className="opciones" method="post" aria-labelledby="enunciado" onSubmit={responder}>
        {pregunta.opciones.map((opcion, index) => {
          const elegida = respuesta?.opcionId === opcion.id;
          return (
            <button key={opcion.id} type="submit" name="opcionId" value={opcion.id}
              className={`opcion opcion-${index % 4} ${elegida ? "opcion-elegida" : ""}`}
              disabled={!!respuesta || enviando || (!!opcionEnviada && opcionEnviada !== opcion.id)}>
              <span className="opcion-letra">{opcion.literal}</span>
              <span>{opcion.texto}</span>
              {elegida && <Icono nombre={respuesta.correcta ? "correcto" : "cerrar"} />}
            </button>
          );
        })}
      </form>
      {respuesta ? (
        <div className="retroalimentacion">
          <div role="status">
            <strong><Icono nombre={respuesta.correcta ? "correcto" : "cerrar"} /> {respuesta.correcta ? "¡Respuesta correcta!" : "Respuesta incorrecta"}</strong>
            <p>{respuesta.retroalimentacion}</p>
          </div>
          <button ref={siguiente} type="button" className="boton primario" onClick={alSeguir} disabled={enviando}>
            {completado ? "Ver resumen" : "Siguiente pregunta"} <Icono nombre="adelante" size={18} />
          </button>
        </div>
      ) : (
        <p className="reto-ayuda" role="status"><Icono nombre="cursor" size={17} />
          {enviando ? "Guardando tu respuesta…" : "Elige una respuesta. ¡Confía en lo que has aprendido!"}
        </p>
      )}
      {error && <p className="mensaje error" role="alert">{error}</p>}
    </main>
  );
}

export function Resumen({ reto, usuario, alInicio, alRevisar }: {
  reto: Reto;
  usuario: Usuario;
  alInicio: () => void;
  alRevisar: () => void;
}) {
  const { xpGanado, respuestasAcertadas, totalPreguntas } = reto.progreso;
  return (
    <main className="resultado">
      <section className="resumen" aria-labelledby="titulo-resumen">
        <Image src="/trofeo.png" className="trofeo" width={232} height={190} alt="" unoptimized />
        <h1 id="titulo-resumen" tabIndex={-1}>¡Reto Completado!</h1>
        <p className="resumen-saludo">¡Buen trabajo, {usuario.nombre.trim().split(/\s+/)[0]}! Hoy sabes un poco más que ayer.</p>
        <div className="resultado-cifras">
          <div>
            <span><Icono nombre="rayo" size={21} /></span>
            <strong>+{xpGanado} XP ganados</strong>
            <small>Cada esfuerzo suma</small>
          </div>
          <div>
            <span><Icono nombre="meta" size={21} /></span>
            <strong>Precisión: {respuestasAcertadas}/{totalPreguntas}</strong>
            <small>{respuestasAcertadas} {respuestasAcertadas === 1 ? "respuesta acertada" : "respuestas acertadas"}</small>
          </div>
        </div>
        <p className="experiencia"><Icono nombre="subir" size={19} /> Tu experiencia total ahora es de {usuario.xpTotal} XP.</p>
        <div className="resultado-acciones">
          <button type="button" className="boton primario" onClick={alInicio}><Icono nombre="inicio" /> Volver al Inicio</button>
          <button type="button" className="boton secundario" onClick={alRevisar}><Icono nombre="lista" /> Revisar Respuestas</button>
        </div>
        <p className="resumen-nota">Repasar tus respuestas es el siguiente paso para mejorar.</p>
      </section>
    </main>
  );
}

export function Revision({ reto, alVolver }: { reto: Reto; alVolver: () => void }) {
  return (
    <main className="juego revision">
      <button type="button" className="boton texto" onClick={alVolver}><Icono nombre="atras" size={18} /> Volver al resumen</button>
      <h1 tabIndex={-1}>Revisar respuestas</h1>
      <p>{nombreDelReto(reto.documento.nombreArchivo)}</p>
      <ol className="revision-lista">
        {reto.preguntas.map((pregunta) => {
          const respuesta = reto.respuestas.find((resultado) => resultado.preguntaId === pregunta.id);
          const opcion = pregunta.opciones.find((opcion) => opcion.id === respuesta?.opcionId);
          return (
            <li key={pregunta.id}>
              <h2>{pregunta.enunciado}</h2>
              {respuesta && (
                <>
                  <strong className={respuesta.correcta ? "acierto" : "fallo"}>
                    <Icono nombre={respuesta.correcta ? "correcto" : "cerrar"} size={18} />
                    {respuesta.correcta ? "Respuesta correcta" : "Respuesta incorrecta"}
                  </strong>
                  {opcion && <p>Tu respuesta: {opcion.literal}. {opcion.texto}</p>}
                  <p>{respuesta.retroalimentacion}</p>
                </>
              )}
            </li>
          );
        })}
      </ol>
    </main>
  );
}
