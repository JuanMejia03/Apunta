# Apunta

Frontend en Next.js para convertir apuntes en preguntas y practicar con retos.

## Desarrollo local

Inicia la API Java de `../backend-api`. El frontend usa `http://127.0.0.1:8085` por defecto, que es el puerto publicado por el Docker Compose del proyecto. Si tu API escucha en otra dirección, agrega `APUNTA_API_URL=http://127.0.0.1:8080` a `.env.local` y ajusta el valor.

Instala las dependencias y arranca el frontend desde esta carpeta.

```sh
npm install
npm run dev
```

Abre [Apunta](http://localhost:3000). El frontend selecciona el primer perfil disponible en Java y permite cambiar de perfil si hay varios. La API admite archivos PDF de hasta 15 MB. La generación de preguntas para documentos nuevos requiere Gemini configurado en Java.

## Flujo de estudio

1. El inicio consulta los perfiles y los archivos guardados. Al subir un PDF, envía `file` y `usuarioId` a `POST /api/documentos/subir`.
2. Al elegir un archivo, consulta sus preguntas, las genera si hacen falta e inicia un reto en la API.
3. Cada respuesta se guarda en el reto. El resumen usa los aciertos y la XP de Java. La revisión usa la retroalimentación recibida durante ese intento.

La API actual admite consulta de perfiles existentes. El cronómetro muestra tiempo transcurrido y las respuestas de la revisión están disponibles hasta volver al inicio o recargar la página.

`npm run lint` verifica el código y `npm run build` genera la versión de producción.
