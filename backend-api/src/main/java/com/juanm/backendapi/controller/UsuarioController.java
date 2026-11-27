package com.juanm.backendapi.controller;

import com.juanm.backendapi.dto.usuario.UsuarioDto;
import com.juanm.backendapi.service.UsuarioService;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;

@RestController
@RequestMapping("/api/usuarios")
public class UsuarioController {
    private final UsuarioService usuarioService;

    public UsuarioController(UsuarioService usuarioService) {
        this.usuarioService = usuarioService;
    }

    @GetMapping
    public List<UsuarioDto> listar() {
        return usuarioService.listar();
    }

    @GetMapping("/{usuarioId}")
    public UsuarioDto buscarPorId(@PathVariable @NotBlank @Size(max = 36) String usuarioId) {
        return usuarioService.buscarPorId(usuarioId);
    }
}
