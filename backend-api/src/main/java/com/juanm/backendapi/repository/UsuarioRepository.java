package com.juanm.backendapi.repository;

import com.juanm.backendapi.model.Usuario;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;

public interface UsuarioRepository extends JpaRepository<Usuario, String> {
    @Modifying
    @Query("""
            update Usuario u
            set u.xpTotal = u.xpTotal + :xp
            where u.id = :usuarioId
            """)
    void acumularXp(String usuarioId, int xp);
}
