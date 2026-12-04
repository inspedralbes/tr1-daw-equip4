import mysql from 'mysql2/promise';

const pool = mysql.createPool({
    host: process.env.MYSQL_HOST || '127.0.0.1',
    port: Number(process.env.MYSQL_PORT || 3306),
    user: process.env.MYSQL_USER || 'pixelplaza',
    password: process.env.MYSQL_PASSWORD || 'pixelplaza_dev',
    database: process.env.MYSQL_DATABASE || 'pixelplaza',
    allowPublicKeyRetrieval: process.env.NODE_ENV !== 'production',
    waitForConnections: true,
    connectionLimit: 10
});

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
