package com.juanm.backendapi.repository;

import com.juanm.backendapi.dto.documento.DocumentoSubidoDto;
import com.juanm.backendapi.model.Documento;
import jakarta.persistence.LockModeType;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;

@Repository
public interface DocumentoRepository extends JpaRepository<Documento, String> {

    @Query("""
            select new com.juanm.backendapi.dto.documento.DocumentoSubidoDto(
                d.id, d.usuario.id, d.nombreArchivo, d.tipo, d.tamano, d.fechaSubido
            )
            from Documento d
            where d.usuario.id = :usuarioId
            order by d.fechaSubido desc, d.id asc
            """)
    List<DocumentoSubidoDto> listarMetadatosPorUsuario(String usuarioId);


    Optional<Documento> findByIdAndUsuarioId(String id, String usuarioId);

    boolean existsByIdAndUsuarioId(String id, String usuarioId);

    @Lock(LockModeType.PESSIMISTIC_WRITE)
    Optional<Documento> findForUpdateByIdAndUsuarioId(String id, String usuarioId);

    @Modifying(clearAutomatically = true)
    @Query("delete from Documento d where d.id = :id and d.usuario.id = :usuarioId")
    void eliminarConCascada(String id, String usuarioId);
}
