package com.juanm.backendapi.controller;

import com.juanm.backendapi.dto.pregunta.ResponderPreguntaDto;
import com.juanm.backendapi.dto.reto.RespuestaRetoDto;
import com.juanm.backendapi.dto.reto.RetoIniciadoDto;
import com.juanm.backendapi.service.RetoService;
import jakarta.validation.Valid;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/documentos/{documentoId}/retos")
public class RetoController {
    private final RetoService retoService;

    public RetoController(RetoService retoService) {
        this.retoService = retoService;
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public RetoIniciadoDto iniciar(
            @PathVariable @NotBlank @Size(max = 36) String documentoId,
            @RequestParam @NotBlank @Size(max = 36) String usuarioId) {
        return retoService.iniciar(documentoId, usuarioId);
    }

    @PostMapping("/{retoId}/preguntas/{preguntaId}/responder")
    public RespuestaRetoDto responder(
            @PathVariable @NotBlank @Size(max = 36) String documentoId,
            @PathVariable @NotBlank @Size(max = 36) String retoId,
            @PathVariable @NotBlank @Size(max = 36) String preguntaId,
            @RequestParam @NotBlank @Size(max = 36) String usuarioId,
            @Valid @RequestBody ResponderPreguntaDto solicitud) {
        return retoService.responder(documentoId, retoId, preguntaId, usuarioId, solicitud.opcionId());
    }
}
