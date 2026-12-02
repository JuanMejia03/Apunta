package com.juanm.backendapi.service;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;
import org.springframework.transaction.support.TransactionSynchronization;
import org.springframework.transaction.support.TransactionSynchronizationManager;
import org.springframework.util.StringUtils;
import org.springframework.web.multipart.MultipartFile;

import java.io.IOException;
import java.io.InputStream;
import java.io.UncheckedIOException;
import java.nio.file.Files;
import java.nio.file.LinkOption;
import java.nio.file.NoSuchFileException;
import java.nio.file.Path;
import java.nio.file.Paths;
import java.nio.file.StandardCopyOption;
import java.nio.file.attribute.BasicFileAttributes;
import java.util.Objects;
import java.util.UUID;

@Service
public class StorageService {

    private final Path rootLocation;

    public StorageService(@Value("${app.storage.location:uploads}") String storageLocation) {
        this.rootLocation = Paths.get(storageLocation).toAbsolutePath().normalize();
    }

    void prepararEliminacion(String rutaGuardada, String usuarioId) {
        // Las rutas persistidas usan el prefijo lógico uploads, incluso con otra raíz configurada.
        Path prefijo = Path.of("uploads", usuarioId);
        Path ruta = Path.of(rutaGuardada).normalize();
        if (!ruta.startsWith(prefijo) || ruta.equals(prefijo)) {
            throw new IllegalStateException("Ruta de almacenamiento inválida.");
        }

        Path relativa = Path.of("uploads").relativize(ruta);
        Path archivo = rootLocation.resolve(relativa);
        Path temporal = archivo.resolveSibling(".borrado-" + UUID.randomUUID());
        try {
            Path padreEsperado = rootLocation.toRealPath().resolve(relativa.getParent());
            if (!archivo.getParent().toRealPath().equals(padreEsperado)
                    || !Files.readAttributes(archivo, BasicFileAttributes.class, LinkOption.NOFOLLOW_LINKS).isRegularFile()) {
                throw new IllegalStateException("Ruta de almacenamiento inválida.");
            }
            Files.move(archivo, temporal);
        } catch (NoSuchFileException e) {
            return;
        } catch (IOException e) {
            throw new UncheckedIOException("No se pudo preparar el borrado del archivo.", e);
        }

        TransactionSynchronizationManager.registerSynchronization(new TransactionSynchronization() {
            @Override
            public void afterCommit() {
                try {
                    Files.deleteIfExists(temporal);
                } catch (IOException e) {
                    throw new UncheckedIOException("No se pudo eliminar el archivo: " + temporal, e);
                }
            }

            @Override
            public void afterCompletion(int status) {
                if (status == STATUS_ROLLED_BACK) {
                    try {
                        Files.move(temporal, archivo);
                    } catch (IOException e) {
                        throw new UncheckedIOException("No se pudo recuperar el archivo: " + temporal, e);
                    }
                }
            }
        });
    }

    public String guardarArchivo(MultipartFile file, String usuarioId) {
        if (file.isEmpty()) {
            throw new RuntimeException("Error: No se puede guardar un archivo vacío.");
        }

        String nombreOriginal = StringUtils.cleanPath(Objects.requireNonNull(file.getOriginalFilename()));
        if (nombreOriginal.contains("..")) {
            throw new RuntimeException("Nombre de archivo inválido: " + nombreOriginal);
        }

        try {
            Path directorioUsuario = this.rootLocation.resolve(usuarioId).normalize();
            Files.createDirectories(directorioUsuario);

            String nombreUnico = UUID.randomUUID() + "_" + nombreOriginal;
            Path destinoArchivo = directorioUsuario.resolve(nombreUnico);

            try (InputStream inputStream = file.getInputStream()) {
                Files.copy(inputStream, destinoArchivo, StandardCopyOption.REPLACE_EXISTING);
            }

            return Paths.get("uploads", usuarioId, nombreUnico).toString().replace("\\", "/");

        } catch (IOException e) {
            throw new RuntimeException("Fallo al guardar el archivo en el disco: " + nombreOriginal, e);
        }
    }
}
