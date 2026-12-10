import { db as pool } from '../db.js';

export async function obtenirHorariAlumne(grup) {
    const [grups] = await pool.execute(
        'SELECT id, nombre FROM grupos WHERE nombre = ?',
        [grup]
    );

    if (grups.length === 0) {
        return { estat: 'carregat', grup: '', classes: [] };
    }

    const grupId = grups[0].id;
    const [classes] = await pool.execute(
        `SELECT h.dia_semana AS dia,
                TIME_FORMAT(h.hora_inicio, '%H:%i') AS horaInici,
                TIME_FORMAT(h.hora_fin, '%H:%i') AS horaFi,
                a.nombre AS assignatura,
                aula.nombre AS aula,
                professor.nombre AS professor
         FROM horarios h
         INNER JOIN grupos g ON g.id = h.grupo_id
         INNER JOIN aulas aula ON aula.id = g.aula_id
         INNER JOIN asignaturas a ON a.id = h.asignatura_id
         INNER JOIN usuarios professor ON professor.id = h.profesor_id
         WHERE h.grupo_id = ?
         ORDER BY h.dia_semana, h.hora_inicio`,
        [grupId]
    );

    return {
        estat: 'carregat',
        grup: grups[0].nombre,
        classes
    };
}

// Horario de un profesor: las clases que da él, con el grupo en lugar del profesor
export async function obtenirHorariProfessor(correo) {
    const [classes] = await pool.execute(
        `SELECT h.dia_semana AS dia,
                TIME_FORMAT(h.hora_inicio, '%H:%i') AS horaInici,
                TIME_FORMAT(h.hora_fin, '%H:%i') AS horaFi,
                a.nombre AS assignatura,
                aula.nombre AS aula,
                g.nombre AS grup
         FROM horarios h
         INNER JOIN grupos g ON g.id = h.grupo_id
         INNER JOIN aulas aula ON aula.id = g.aula_id
         INNER JOIN asignaturas a ON a.id = h.asignatura_id
         INNER JOIN usuarios professor ON professor.id = h.profesor_id
         WHERE professor.correo = ?
         ORDER BY h.dia_semana, h.hora_inicio`,
        [correo]
    );

    return {
        estat: 'carregat',
        grup: '',
        esProfessor: true,
        classes
    };
}