ALTER TABLE proyectos
    DROP CONSTRAINT proyectos_estado_check;

ALTER TABLE proyectos
    ADD CONSTRAINT proyectos_estado_check
    CHECK (estado IN ('Por iniciar', 'En proceso', 'Ampliado', 'Finalizado'));

UPDATE proyectos SET estado = 'Ampliado' WHERE estado = 'Postergado';
