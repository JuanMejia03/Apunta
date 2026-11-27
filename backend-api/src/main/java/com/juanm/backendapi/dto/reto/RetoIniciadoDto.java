package com.juanm.backendapi.dto.reto;

import com.juanm.backendapi.dto.pregunta.PreguntaDto;

import java.util.List;

public record RetoIniciadoDto(ProgresoRetoDto progreso, List<PreguntaDto> preguntas) {}
