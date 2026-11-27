package com.juanm.backendapi.dto.pregunta;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

public record ResponderPreguntaDto(@NotBlank @Size(max = 36) String opcionId) {}
