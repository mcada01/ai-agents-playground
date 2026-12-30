-- Datos de ejemplo para el proyecto 02 (agente con herramientas).
-- Es seguro volver a ejecutarlo: reinicia estas dos tablas.

DROP TABLE IF EXISTS ventas;
DROP TABLE IF EXISTS productos;

CREATE TABLE productos (
  id        SERIAL PRIMARY KEY,
  nombre    TEXT    NOT NULL,
  categoria TEXT    NOT NULL,
  precio    NUMERIC(12, 2) NOT NULL,
  stock     INTEGER NOT NULL
);

CREATE TABLE ventas (
  id          SERIAL PRIMARY KEY,
  producto_id INTEGER NOT NULL REFERENCES productos (id),
  cantidad    INTEGER NOT NULL,
  fecha       DATE    NOT NULL
);

INSERT INTO productos (nombre, categoria, precio, stock) VALUES
  ('Laptop Pro 14',        'Electrónica', 3200000, 12),
  ('Mouse inalámbrico',    'Accesorios',    85000, 150),
  ('Teclado mecánico',     'Accesorios',   240000,  40),
  ('Monitor 27 pulgadas',  'Electrónica',  980000,  18),
  ('Silla ergonómica',     'Muebles',      750000,   9),
  ('Escritorio ajustable', 'Muebles',     1250000,   5);

INSERT INTO ventas (producto_id, cantidad, fecha) VALUES
  (1, 2, CURRENT_DATE - 2),
  (2, 15, CURRENT_DATE - 3),
  (3, 4, CURRENT_DATE - 5),
  (4, 3, CURRENT_DATE - 7),
  (2, 22, CURRENT_DATE - 9),
  (5, 2, CURRENT_DATE - 11),
  (1, 1, CURRENT_DATE - 14),
  (6, 1, CURRENT_DATE - 16),
  (3, 6, CURRENT_DATE - 20),
  (4, 2, CURRENT_DATE - 24),
  (2, 30, CURRENT_DATE - 27),
  (1, 3, CURRENT_DATE - 45),
  (5, 4, CURRENT_DATE - 60);
