-- Esquema inicial de Pixel Plaza. Docker lo ejecuta al crear el volumen vacío.
SET NAMES utf8mb4;
CREATE DATABASE IF NOT EXISTS pixelplaza CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
USE pixelplaza;

CREATE TABLE salas (
  id INT AUTO_INCREMENT PRIMARY KEY,
  nombre VARCHAR(20) NOT NULL UNIQUE,
  etapa ENUM('ESO', 'FP') NOT NULL
);

CREATE TABLE aulas (
  id INT AUTO_INCREMENT PRIMARY KEY,
  nombre VARCHAR(50) NOT NULL,
  codigo_mapa VARCHAR(30) NOT NULL UNIQUE,
  solo_profesores BOOLEAN NOT NULL DEFAULT FALSE,
  tiene_pizarra BOOLEAN NOT NULL DEFAULT FALSE
);

CREATE TABLE grupos (
  id INT AUTO_INCREMENT PRIMARY KEY,
  nombre VARCHAR(20) NOT NULL UNIQUE,
  sala_id INT NOT NULL,
  aula_id INT NOT NULL,
  FOREIGN KEY (sala_id) REFERENCES salas(id) ON DELETE CASCADE,
  FOREIGN KEY (aula_id) REFERENCES aulas(id),
  UNIQUE (sala_id, aula_id)
);

CREATE TABLE usuarios (
  id INT AUTO_INCREMENT PRIMARY KEY,
  correo VARCHAR(100) NOT NULL UNIQUE,
  contrasena_hash VARCHAR(255) NOT NULL,
  nombre VARCHAR(50) NOT NULL,
  rol ENUM('Alumno', 'Profesor') NOT NULL,
  avatar VARCHAR(30),
  grupo_id INT NULL,
  FOREIGN KEY (grupo_id) REFERENCES grupos(id) ON DELETE SET NULL
);

CREATE TABLE asignaturas (
  id INT AUTO_INCREMENT PRIMARY KEY,
  nombre VARCHAR(100) NOT NULL UNIQUE
);

CREATE TABLE grupo_asignatura (
  grupo_id INT NOT NULL,
  asignatura_id INT NOT NULL,
  PRIMARY KEY (grupo_id, asignatura_id),
  FOREIGN KEY (grupo_id) REFERENCES grupos(id) ON DELETE CASCADE,
  FOREIGN KEY (asignatura_id) REFERENCES asignaturas(id) ON DELETE CASCADE
);

CREATE TABLE horarios (
  id INT AUTO_INCREMENT PRIMARY KEY,
  grupo_id INT NOT NULL,
  asignatura_id INT NOT NULL,
  profesor_id INT NOT NULL,
  dia_semana TINYINT NOT NULL CHECK (dia_semana BETWEEN 1 AND 5),
  hora_inicio TIME NOT NULL,
  hora_fin TIME NOT NULL,
  FOREIGN KEY (grupo_id) REFERENCES grupos(id) ON DELETE CASCADE,
  FOREIGN KEY (asignatura_id) REFERENCES asignaturas(id) ON DELETE CASCADE,
  FOREIGN KEY (profesor_id) REFERENCES usuarios(id) ON DELETE CASCADE,
  UNIQUE (grupo_id, dia_semana, hora_inicio),
  UNIQUE (profesor_id, dia_semana, hora_inicio)
);

INSERT INTO salas (nombre, etapa) VALUES
  ('1r ESO', 'ESO'), ('2n ESO', 'ESO'), ('3r ESO', 'ESO'), ('4t ESO', 'ESO'),
  ('DAW', 'FP'), ('DAM', 'FP'), ('ASIX', 'FP'), ('SMIX', 'FP');

INSERT INTO aulas (nombre, codigo_mapa, solo_profesores, tiene_pizarra) VALUES
  ('Aula 1', 'Aula_1', FALSE, TRUE),
  ('Aula 2', 'Aula_2', FALSE, TRUE),
  ('Sala de professors', 'Profesores', TRUE, FALSE),
  ('Zona de descans', 'Descanso', FALSE, FALSE);

INSERT INTO grupos (nombre, sala_id, aula_id) VALUES
  ('1r ESO A', 1, 1), ('1r ESO B', 1, 2),
  ('2n ESO A', 2, 1), ('2n ESO B', 2, 2),
  ('3r ESO A', 3, 1), ('3r ESO B', 3, 2),
  ('4t ESO A', 4, 1), ('4t ESO B', 4, 2),
  ('DAW1', 5, 1), ('DAW2', 5, 2),
  ('DAM1', 6, 1), ('DAM2', 6, 2),
  ('ASIX1', 7, 1), ('ASIX2', 7, 2),
  ('SMIX1', 8, 1), ('SMIX2', 8, 2);

INSERT INTO asignaturas (nombre) VALUES
  ('Matemàtiques'), ('Llengua Catalana'), ('Llengua Castellana'),
  ('Anglès'), ('Ciències'), ('Tecnologia'),
  ('Programació'), ('Bases de dades'), ('Sistemes informàtics'), ('Xarxes'),
  ('Desenvolupament web'), ('Desplegament'), ('Seguretat informàtica'), ('Programació mòbil');

INSERT INTO grupo_asignatura (grupo_id, asignatura_id)
SELECT g.id, a.id
FROM grupos g CROSS JOIN asignaturas a
WHERE g.id BETWEEN 1 AND 8 AND a.id BETWEEN 1 AND 6;

INSERT INTO grupo_asignatura (grupo_id, asignatura_id) VALUES
  (9, 7), (9, 8), (9, 9),
  (10, 11), (10, 12),
  (11, 7), (11, 8), (11, 9),
  (12, 14), (12, 8),
  (13, 10), (13, 9), (13, 8),
  (14, 13), (14, 12),
  (15, 9), (15, 10),
  (16, 13), (16, 10);

-- Contraseña de desarrollo de todos los usuarios: 1234.
INSERT INTO usuarios (correo, contrasena_hash, nombre, rol, avatar, grupo_id) VALUES
  ('pmartinez@inspedralbes.cat', '$2b$10$/pjlz3lhOdcs0qt1nTOGDeD.KfSxjoae1PUXOfrhrcj7H/kVmpWAy', 'Pere', 'Profesor', 'profe_barba', NULL),
  ('lgarcia@inspedralbes.cat', '$2b$10$8bPi8Yt7SbFYkgrKkn.S1O3TduDt/PzNpSgU873JBSafRenVQx15m', 'Laura', 'Profesor', 'profe_polo_blau', NULL),
  ('jroca@inspedralbes.cat', '$2b$10$bSbMIkaADUNAAd0bEooS4OLYKnuYYRx3pagS8Xr/ox7NCeQNf.cEq', 'Jordi', 'Profesor', 'profe_cabell_gris', NULL),
  ('afont@inspedralbes.cat', '$2b$10$GxFouTXsrfhyNyRjLA0z6.UOkbm4I6HlcfQyaIvipu8NtYJZmVj4u', 'Anna', 'Alumno', 'noia_pell_clara', 9),
  ('mserra@inspedralbes.cat', '$2b$10$WCokRQ5aGOH.JmV1uQV.ROeFBYL3GTvlPZoen3gWJ.9N70PYFwq9a', 'Marc', 'Alumno', 'noi_pell_fosca', 10),
  ('nvidal@inspedralbes.cat', '$2b$10$kPqHYWmsY1gvqlBC.RK4ReQMStooHd0gLyWIwYrSZcuc8FmWXW/di', 'Núria', 'Alumno', 'noia_pell_fosca', 13),
  ('pcasas@inspedralbes.cat', '$2b$10$3e62gPnmEdM4bTMfCMjfkOki8b06EvfpVdfIPjjZnYFp6Ec.Lapg6', 'Pau', 'Alumno', 'noi_pell_clara', 1),
  ('ebosch@inspedralbes.cat', '$2b$10$tQNCXAkT4cV99eHbFCRIAeWXNwjWK1hV2CIMVFvYh4f.ptd/mLLvi', 'Eva', 'Alumno', 'noia_pell_clara', 2);

INSERT INTO horarios (grupo_id, asignatura_id, profesor_id, dia_semana, hora_inicio, hora_fin) VALUES
  (9, 7, 1, 1, '08:00', '10:00'),
  (10, 11, 2, 1, '08:00', '10:00'),
  (13, 10, 3, 1, '08:00', '10:00'),
  (1, 1, 1, 1, '10:30', '11:30'),
  (2, 1, 2, 1, '10:30', '11:30');