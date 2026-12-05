import type { ReactNode } from "react";
import type { Usuario } from "./api";

const iconos = {
  libro: <><path d="M12 6v15m0-15a8 8 0 0 0-9-2v14a8 8 0 0 1 9 2 8 8 0 0 1 9-2V4a8 8 0 0 0-9 2Z" /></>,
  rayo: <path d="m13 2-9 12h7l-1 8 10-12h-7l1-8Z" />,
  flechaAbajo: <path d="m6 9 6 6 6-6" />,
  llama: <path d="M12 22c-4 0-7-3-7-7 0-2 1-4 3-6 0 3 2 4 2 4 2-3 2-6 1-11 4 2 6 5 6 9l2-2c1 2 2 4 2 6 0 4-4 7-9 7Z" />,
  nube: <><path d="M7 17H6a4 4 0 0 1-1-8 6 6 0 0 1 11-2 5 5 0 0 1 2 10h-1" /><path d="M12 21v-9m-4 4 4-4 4 4" /></>,
  mas: <path d="M12 5v14M5 12h14" />,
  meta: <><circle cx="12" cy="12" r="9" /><circle cx="12" cy="12" r="5" /><circle cx="12" cy="12" r="1" /></>,
  archivo: <><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8Z" /><path d="M14 2v6h6M8 12h8m-8 4h8m-8-8h2" /></>,
  jugar: <path d="M8 4.7c-.9-.5-2 .1-2 1.2v12.2c0 1.1 1.1 1.7 2 1.2l11-6.1c.9-.5.9-1.9 0-2.4Z" />,
  idea: <><path d="M9 18h6m-5 4h4M8 15c0-1-1-2-2-3a6 6 0 1 1 12 0c-1 1-2 2-2 3" /></>,
  tema: <><path d="m3 9 9-5 9 5H3Zm2 3v5m5-5v5m4-5v5m5-5v5M3 20h18" /></>,
  cerrar: <path d="m6 6 12 12M18 6 6 18" />,
  reloj: <><circle cx="12" cy="14" r="7" /><path d="M12 14l2-3M10 3h4m4 3 2 2" /></>,
  brillo: <><path d="m10 3 1.7 5.3L17 10l-5.3 1.7L10 17l-1.7-5.3L3 10l5.3-1.7L10 3Zm8 10v6m-3-3h6m-4-9h4m-2-2v4" /></>,
  cursor: <path d="m4 4 16 6-7 3-3 7-6-16Z" />,
  subir: <path d="m3 17 6-6 4 4 7-9m-5 0h5v5" />,
  inicio: <><path d="m3 10 9-7 9 7v9a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-9Z" /><path d="M9 21v-8h6v8" /></>,
  lista: <><path d="m3 6 2 2 3-4m-5 8 2 2 3-4m-5 8 2 2 3-4m4-9h9m-9 6h9m-9 6h9" /></>,
  correcto: <path d="m5 12 4 4L19 6" />,
  adelante: <path d="M4 12h15m-6-6 6 6-6 6" />,
  atras: <path d="M20 12H5m6-6-6 6 6 6" />,
};

export function Icono({ nombre, size = 20 }: { nombre: keyof typeof iconos; size?: number }) {
  return (
    <svg aria-hidden="true" width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor"
      strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round">
      {iconos[nombre]}
    </svg>
  );
}

export function Cabecera({ usuario, usuarios, seccion, puedeCambiar, navegacionBloqueada, alCambiar, alIrInicio }: {
  usuario?: Usuario;
  usuarios: Usuario[];
  seccion: string;
  puedeCambiar: boolean;
  navegacionBloqueada: boolean;
  alCambiar: (id: string) => void;
  alIrInicio: () => void;
}) {
  const iniciales = usuario?.nombre.trim().split(/\s+/).slice(0, 2).map((nombre) => nombre[0]).join("").toUpperCase();
  return (
    <header className="cabecera">
      <div className="cabecera-contenido">
        <div className="marca">
          <button type="button" className="marca-boton" onClick={alIrInicio} disabled={navegacionBloqueada} aria-label="Apunta, inicio">
            <span className="marca-icono"><Icono nombre="libro" size={25} /></span>
            <span>apunta</span>
          </button>
          <span className="seccion">{seccion}</span>
        </div>
        {usuario && (
          <div className="identidad">
            <span className="insignia-xp"><Icono nombre="rayo" size={18} /> {usuario.xpTotal} XP</span>
            <div className="perfil">
              <span className="avatar" aria-hidden="true">{iniciales}</span>
              {usuarios.length > 1 && puedeCambiar ? (
                <label className="perfil-selector">
                  <span className="solo-lectores">Perfil de estudio</span>
                  <select value={usuario.id} onChange={(e) => alCambiar(e.target.value)}>
                    {usuarios.map((perfil) => <option key={perfil.id} value={perfil.id}>{perfil.nombre}</option>)}
                  </select>
                  <Icono nombre="flechaAbajo" size={14} />
                </label>
              ) : <span className="perfil-nombre">{usuario.nombre}</span>}
            </div>
          </div>
        )}
      </div>
    </header>
  );
}

export function Pie({ children }: { children: ReactNode }) {
  return (
    <footer className="pie envoltura">
      <span>{children}</span>
      <span><Icono nombre="libro" size={14} /> Tu espacio para aprender.</span>
    </footer>
  );
}
