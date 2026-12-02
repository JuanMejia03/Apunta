package com.juanm.backendapi.service;

import com.juanm.backendapi.dto.documento.DocumentoSubidoDto;
import com.juanm.backendapi.dto.documento.SubirDocumentoDto;
import com.juanm.backendapi.model.Documento;
import com.juanm.backendapi.model.TipoDocumento;
import com.juanm.backendapi.model.Usuario;
import com.juanm.backendapi.repository.DocumentoRepository;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.web.multipart.MultipartFile;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import java.util.List;
import java.util.UUID;

@Service
public class DocumentoService {

    private final StorageService storageService;
    private final PdfService pdfService;
    private final DocumentoRepository documentoRepository;

    public DocumentoService(
            StorageService storageService,
            PdfService pdfService,
            DocumentoRepository documentoRepository) {
        this.storageService = storageService;
        this.pdfService = pdfService;
        this.documentoRepository = documentoRepository;
    }

    @Transactional(readOnly = true)
    public List<DocumentoSubidoDto> listarPorUsuario(String usuarioId) {
        return documentoRepository.listarMetadatosPorUsuario(usuarioId);
    }

    @Transactional
    public void eliminar(String documentoId, String usuarioId) {
        Documento documento = documentoRepository.findForUpdateByIdAndUsuarioId(documentoId, usuarioId)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Documento no encontrado."));
        storageService.prepararEliminacion(documento.getRutaAlmacenamiento(), documento.getUsuario().getId());
        documentoRepository.eliminarConCascada(documentoId, usuarioId);
    }

    @Transactional
    public DocumentoSubidoDto procesarYGuardarDocumento(SubirDocumentoDto solicitud) {
        MultipartFile file = solicitud.file();
        String usuarioId = solicitud.usuarioId();
        String contentType = file.getContentType();
        if (contentType == null || !contentType.equals("application/pdf")) {
            throw new RuntimeException("Solo se permiten archivos PDF.");
        }

        String textoExtraido = pdfService.extraerTextoDePdf(file);
        String rutaGuardada = storageService.guardarArchivo(file, usuarioId);

        Usuario usuarioMock = new Usuario();
        usuarioMock.setId(usuarioId);

        Documento documento = new Documento();
        documento.setId(UUID.randomUUID().toString());
        documento.setUsuario(usuarioMock);
        documento.setNombreArchivo(file.getOriginalFilename());
        documento.setTipo(TipoDocumento.PDF);
        documento.setTamano(file.getSize());
        documento.setRutaAlmacenamiento(rutaGuardada);
        documento.setTextoExtraido(textoExtraido);

        Documento guardado = documentoRepository.save(documento);
        return new DocumentoSubidoDto(guardado.getId(), usuarioId, guardado.getNombreArchivo(),
                guardado.getTipo(), guardado.getTamano(), guardado.getFechaSubido());
    }
}
