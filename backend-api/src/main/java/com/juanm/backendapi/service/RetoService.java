package com.juanm.backendapi.service;

import com.juanm.backendapi.dto.reto.ProgresoRetoDto;
import com.juanm.backendapi.dto.reto.RespuestaRetoDto;
import com.juanm.backendapi.dto.reto.RetoIniciadoDto;
import com.juanm.backendapi.model.EstadoReto;
import com.juanm.backendapi.model.RespuestaUsuario;
import com.juanm.backendapi.model.Reto;
import com.juanm.backendapi.repository.DocumentoRepository;
import com.juanm.backendapi.repository.PreguntaRepository;
import com.juanm.backendapi.repository.RetoRepository;
import com.juanm.backendapi.repository.UsuarioRepository;
import jakarta.persistence.EntityManager;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import java.time.Duration;
import java.time.LocalDateTime;
import java.util.UUID;

@Service
public class RetoService {
    private static final int XP_POR_ACIERTO = 10;

    private final DocumentoRepository documentos;
    private final PreguntaRepository preguntas;
    private final RetoRepository retos;
    private final UsuarioRepository usuarios;
    private final PreguntaService preguntaService;
    private final EntityManager entityManager;

    public RetoService(DocumentoRepository documentos, PreguntaRepository preguntas, RetoRepository retos,
                       UsuarioRepository usuarios, PreguntaService preguntaService, EntityManager entityManager) {
        this.documentos = documentos;
        this.preguntas = preguntas;
        this.retos = retos;
        this.usuarios = usuarios;
        this.preguntaService = preguntaService;
        this.entityManager = entityManager;
    }

    @Transactional
    public RetoIniciadoDto iniciar(String documentoId, String usuarioId) {
        var documento = documentos.findByIdAndUsuarioId(documentoId, usuarioId)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Documento no encontrado."));
        var preguntasDelReto = preguntaService.listarPreguntas(documentoId, usuarioId);
        if (preguntasDelReto.isEmpty()) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "Primero genera las preguntas del documento.");
        }

        Reto reto = new Reto();
        reto.setId(UUID.randomUUID().toString());
        reto.setDocumento(documento);
        reto.setUsuario(documento.getUsuario());
        reto.setTotalPreguntas(preguntasDelReto.size());
        entityManager.persist(reto);
        return new RetoIniciadoDto(progreso(reto), preguntasDelReto);
    }

    @Transactional
    public RespuestaRetoDto responder(String documentoId, String retoId, String preguntaId, String usuarioId,
                                      String opcionId) {
        Reto reto = retos.findForUpdateByIdAndDocumentoIdAndUsuarioId(retoId, documentoId, usuarioId)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Reto no encontrado."));
        var opcion = preguntaService.buscarOpcion(documentoId, preguntaId, usuarioId, opcionId);
        var pregunta = opcion.getPregunta();
        var respuestaAnterior = reto.getRespuestasUsuario().stream()
                .filter(respuesta -> respuesta.getPregunta().getId().equals(pregunta.getId()))
                .findFirst();
        if (respuestaAnterior.isPresent()) {
            if (!respuestaAnterior.get().getOpcion().getId().equals(opcion.getId())) {
                throw new ResponseStatusException(HttpStatus.CONFLICT, "La pregunta ya fue respondida en este reto.");
            }
            return new RespuestaRetoDto(progreso(reto), PreguntaService.resultadoRespuesta(opcion));
        }
        if (reto.getEstado() != EstadoReto.EN_PROCESO) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "El reto ya está cerrado.");
        }

        RespuestaUsuario respuesta = new RespuestaUsuario();
        respuesta.setId(UUID.randomUUID().toString());
        respuesta.setReto(reto);
        respuesta.setPregunta(pregunta);
        respuesta.setOpcion(opcion);
        respuesta.setEsCorrecta(opcion.isEsCorrecta());
        respuesta.setOrdenPregunta(preguntas.countByDocumentoIdAndIdLessThan(documentoId, pregunta.getId()) + 1);
        entityManager.persist(respuesta);
        reto.getRespuestasUsuario().add(respuesta);
        if (respuesta.isEsCorrecta()) {
            reto.setRespuestasAcertadas(reto.getRespuestasAcertadas() + 1);
        }
        if (reto.getRespuestasUsuario().size() == reto.getTotalPreguntas()) {
            completar(reto);
        }
        return new RespuestaRetoDto(progreso(reto), PreguntaService.resultadoRespuesta(opcion));
    }

    private void completar(Reto reto) {
        LocalDateTime fechaFin = LocalDateTime.now();
        long segundos = Duration.between(reto.getFechaInicio(), fechaFin).getSeconds();
        reto.setFechaFin(fechaFin);
        reto.setDuracionSegundos((int) Math.clamp(segundos, 0, Integer.MAX_VALUE));
        reto.setEstado(EstadoReto.COMPLETADO);
        int xpGanado = calcularXp(reto);
        reto.setXpGanado(xpGanado);
        if (xpGanado > 0) {
            usuarios.acumularXp(reto.getUsuario().getId(), xpGanado);
        }
    }

    private static ProgresoRetoDto progreso(Reto reto) {
        int xpGanado = reto.getEstado() == EstadoReto.EN_PROCESO ? calcularXp(reto) : reto.getXpGanado();
        return new ProgresoRetoDto(reto.getId(), reto.getEstado(), reto.getTotalPreguntas(),
                reto.getRespuestasUsuario().size(), reto.getRespuestasAcertadas(), xpGanado);
    }

    private static int calcularXp(Reto reto) {
        return reto.getRespuestasAcertadas() * XP_POR_ACIERTO;
    }
}
