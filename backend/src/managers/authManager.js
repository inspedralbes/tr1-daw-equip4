import bcrypt from 'bcryptjs';
import crypto from 'node:crypto';
import { db } from '../db.js';


// ---------- GRUPOS PARA EL DESPLEGABLE ----------
export async function obtenerGrupos() {
    const [filas] = await db.execute('SELECT nombre FROM grupos ORDER BY id');
    return filas.map(f => f.nombre);
}


// ---------- INICIAR SESIÓN ----------
export async function comprobarLogin(correo, contrasena) {

    // Si no llegan textos, no seguimos (así el servidor no se cae)
    if (typeof correo !== 'string' || typeof contrasena !== 'string') {
        return { correcto: false, mensaje: 'Correu o contrasenya incorrectes' };
    }

    // Buscamos el usuario y el nombre de su grupo
    const [filas] = await db.execute(
        `SELECT u.correo, u.contrasena_hash, u.nombre, u.rol, u.avatar, g.nombre AS grupo
         FROM usuarios u
         LEFT JOIN grupos g ON g.id = u.grupo_id
         WHERE u.correo = ?`,
        [correo]
    );
    const usuario = filas[0];

    // Mismo mensaje si el correo no existe o si la contraseña está mal
    if (!usuario || !(await bcrypt.compare(contrasena, usuario.contrasena_hash))) {
        return { correcto: false, mensaje: 'Correu o contrasenya incorrectes' };
    }

    return {
        correcto: true,
        usuario: {
            correo: usuario.correo,
            nombre: usuario.nombre,
            rol: usuario.rol,
            grupo: usuario.grupo,
            avatar: usuario.avatar
        }
    };
}


// ---------- REGISTRO, PASO 1: ¿el correo se puede usar? ----------
export async function comprobarCorreo(correo) {

    if (typeof correo !== 'string' || !correo.includes('@')) {
        return { correcto: false, mensaje: 'El correu no és vàlid' };
    }

    const [filas] = await db.execute('SELECT id FROM usuarios WHERE correo = ?', [correo]);
    if (filas.length > 0) {
        return { correcto: false, mensaje: 'Aquest correu ja està registrat' };
    }

    return { correcto: true };
}


// ---------- REGISTRO, PASO 2: crear la cuenta ----------
export async function registrarCuenta(datos) {

    if (!datos) {
        return { correcto: false, mensaje: 'Falten dades' };
    }

    // 1. El correo (otra vez, por si alguien lo ha cogido mientras tanto)
    const resultadoCorreo = await comprobarCorreo(datos.correo);
    if (!resultadoCorreo.correcto) {
        return resultadoCorreo;
    }

    // 2. Contraseña y nombre
    if (typeof datos.contrasena !== 'string' || datos.contrasena.length < 8) {
        return { correcto: false, mensaje: 'La contrasenya ha de tenir com a mínim 8 caràcters' };
    }
    if (typeof datos.nombre !== 'string' || datos.nombre.trim().length < 2) {
        return { correcto: false, mensaje: 'Nom no vàlid' };
    }

    // 3. Rol. Profesor: código correcto. Alumno: un grupo que exista en la base de datos.
    // TODO: antes de la entrega, quitar 'pedralbes2026' y ponerlo solo en el .env
    if (datos.rol !== 'Alumno' && datos.rol !== 'Profesor') {
        return { correcto: false, mensaje: 'Rol no vàlid' };
    }
    if (datos.rol === 'Profesor' && datos.codi !== (process.env.CODI_PROFE || 'pedralbes2026')) {
        return { correcto: false, mensaje: 'Codi de professorat incorrecte' };
    }

    let grupoId = null;
    if (datos.rol === 'Alumno') {
        const [grupos] = await db.execute('SELECT id FROM grupos WHERE nombre = ?', [datos.grupo ?? '']);
        if (grupos.length === 0) {
            return { correcto: false, mensaje: 'Tria el teu grup' };
        }
        grupoId = grupos[0].id;
    }

    // 4. Guardar con la contraseña cifrada
    const hash = await bcrypt.hash(datos.contrasena, 10);
    const nombre = datos.nombre.trim();

    try {
        await db.execute(
            'INSERT INTO usuarios (correo, contrasena_hash, nombre, rol, grupo_id) VALUES (?, ?, ?, ?, ?)',
            [datos.correo, hash, nombre, datos.rol, grupoId]
        );
    } catch (error) {
        // Dos registros con el mismo correo a la vez: la base de datos no deja el segundo
        if (error.code === 'ER_DUP_ENTRY') {
            return { correcto: false, mensaje: 'Aquest correu ja està registrat' };
        }
        throw error;
    }

    return {
        correcto: true,
        usuario: {
            correo: datos.correo,
            nombre,
            rol: datos.rol,
            grupo: datos.rol === 'Alumno' ? datos.grupo : null
        }
    };
}


// ---------- GUARDAR EL AVATAR ELEGIDO ----------
// Se llama al entrar al lobby; así la próxima vez sale ya seleccionado
export async function guardarAvatar(correo, avatar) {
    await db.execute('UPDATE usuarios SET avatar = ? WHERE correo = ?', [avatar, correo]);
}


// ---------- GOOGLE ----------

// Datos de un usuario por su correo (o null si no existe)
export async function buscarPorCorreo(correo) {
    const [filas] = await db.execute(
        `SELECT u.correo, u.nombre, u.rol, u.avatar, g.nombre AS grupo
         FROM usuarios u
         LEFT JOIN grupos g ON g.id = u.grupo_id
         WHERE u.correo = ?`,
        [correo]
    );
    const usuario = filas[0];
    if (!usuario) return null;

    return {
        correo: usuario.correo,
        nombre: usuario.nombre,
        rol: usuario.rol,
        grupo: usuario.grupo,
        avatar: usuario.avatar
    };
}

// Crear una cuenta con Google.
// "perfil" viene de Google (ya verificado en el servidor), "datos" del formulario.
// Reutilizamos registrarCuenta (mismas comprobaciones y mismo INSERT) con una
// contraseña aleatoria que nadie conoce: así la cuenta solo puede entrar con Google.
export async function registrarCuentaGoogle(perfil, datos) {

    if (!perfil || !datos) {
        return { correcto: false, mensaje: 'Falten dades' };
    }

    const contrasenaAleatoria = crypto.randomBytes(32).toString('hex');

    return registrarCuenta({
        ...datos,
        correo: perfil.correo,           // el correo es el de Google, no el del navegador
        contrasena: contrasenaAleatoria
    });
}
