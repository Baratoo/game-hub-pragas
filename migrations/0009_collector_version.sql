-- Versão do coletor no último contato. NULL: anterior à 0.4.0, que não a informava.
ALTER TABLE devices ADD COLUMN version TEXT;
