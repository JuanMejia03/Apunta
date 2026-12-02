ALTER TABLE retos
    DROP FOREIGN KEY fk_reto_documento,
    ADD CONSTRAINT fk_reto_documento_cascada
    FOREIGN KEY (documento_id) REFERENCES documentos(id) ON DELETE CASCADE;
