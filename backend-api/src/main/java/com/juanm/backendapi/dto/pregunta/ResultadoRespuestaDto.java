package com.juanm.backendapi.dto.pregunta;

public record ResultadoRespuestaDto(
        String preguntaId,
        String opcionId,
        boolean correcta,
        String retroalimentacion
) {}
