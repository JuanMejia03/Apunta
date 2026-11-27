package com.juanm.backendapi.service;

import com.juanm.backendapi.dto.usuario.UsuarioDto;
import com.juanm.backendapi.repository.UsuarioRepository;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import java.util.List;

@Service
@Transactional(readOnly = true)
public class UsuarioService {
    private final UsuarioRepository usuarios;

    public UsuarioService(UsuarioRepository usuarios) {
        this.usuarios = usuarios;
    }

    public List<UsuarioDto> listar() {
        return usuarios.findAllByOrderByNombreAscIdAsc();
    }

    public UsuarioDto buscarPorId(String usuarioId) {
        return usuarios.findUsuarioDtoById(usuarioId)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Usuario no encontrado."));
    }
}
