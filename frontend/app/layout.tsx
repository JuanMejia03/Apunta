import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Apunta | Tu espacio para aprender",
  description: "Convierte tus apuntes en preguntas y practica con retos.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="es">
      <body>{children}</body>
    </html>
  );
}
