package com.juanm.backendapi.repository;

import com.juanm.backendapi.dto.usuario.UsuarioDto;
import com.juanm.backendapi.model.Usuario;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;

import java.util.List;
import java.util.Optional;

public interface UsuarioRepository extends JpaRepository<Usuario, String> {
    List<UsuarioDto> findAllByOrderByNombreAscIdAsc();

    Optional<UsuarioDto> findUsuarioDtoById(String id);

    @Modifying
    @Query("""
            update Usuario u
            set u.xpTotal = u.xpTotal + :xp
            where u.id = :usuarioId
            """)
    void acumularXp(String usuarioId, int xp);
}
