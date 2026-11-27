package com.juanm.backendapi.dto.reto;

import com.juanm.backendapi.model.EstadoReto;

public record ProgresoRetoDto(
        String retoId,
        EstadoReto estado,
        int totalPreguntas,
        int respondidas,
        int respuestasAcertadas,
        int xpGanado
) {}
