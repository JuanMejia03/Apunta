package com.juanm.backendapi.repository;

import com.juanm.backendapi.model.Reto;
import jakarta.persistence.LockModeType;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;

import java.util.Optional;

public interface RetoRepository extends JpaRepository<Reto, String> {
    @Lock(LockModeType.PESSIMISTIC_WRITE)
    Optional<Reto> findForUpdateByIdAndDocumentoIdAndUsuarioId(String id, String documentoId, String usuarioId);
}
