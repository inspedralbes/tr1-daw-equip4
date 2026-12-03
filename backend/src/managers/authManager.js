import bcrypt from 'bcryptjs';

// Grupos que existen (los mismos que en la base de datos)
export const GRUPOS = [
    '1r ESO A', '1r ESO B', '2n ESO A', '2n ESO B',
    '3r ESO A', '3r ESO B', '4t ESO A', '4t ESO B',
    'DAW1', 'DAW2', 'DAM1', 'DAM2', 'ASIX1', 'ASIX2', 'SMIX1', 'SMIX2'
];

// Usuarios de prueba (contraseña: 1234).
// PROVISIONAL: cuando conectemos MySQL, esta lista desaparece.
const usuarios = [
    { correo: 'pmartinez@inspedralbes.cat', contrasena: '$2b$10$/pjlz3lhOdcs0qt1nTOGDeD.KfSxjoae1PUXOfrhrcj7H/kVmpWAy', nombre: 'Pere',  rol: 'Profesor', grupo: null },
    { correo: 'lgarcia@inspedralbes.cat',   contrasena: '$2b$10$8bPi8Yt7SbFYkgrKkn.S1O3TduDt/PzNpSgU873JBSafRenVQx15m', nombre: 'Laura', rol: 'Profesor', grupo: null },
    { correo: 'jroca@inspedralbes.cat',     contrasena: '$2b$10$bSbMIkaADUNAAd0bEooS4OLYKnuYYRx3pagS8Xr/ox7NCeQNf.cEq', nombre: 'Jordi', rol: 'Profesor', grupo: null },
    { correo: 'afont@inspedralbes.cat',     contrasena: '$2b$10$GxFouTXsrfhyNyRjLA0z6.UOkbm4I6HlcfQyaIvipu8NtYJZmVj4u', nombre: 'Anna',  rol: 'Alumno',   grupo: 'DAW1' },
    { correo: 'mserra@inspedralbes.cat',    contrasena: '$2b$10$WCokRQ5aGOH.JmV1uQV.ROeFBYL3GTvlPZoen3gWJ.9N70PYFwq9a', nombre: 'Marc',  rol: 'Alumno',   grupo: 'DAW2' }
];


// ---------- INICIAR SESIÓN ----------
export async function comprobarLogin(correo, contrasena) {

    // Si no llegan textos, no seguimos (así el servidor no se cae)
    if (typeof correo !== 'string' || typeof contrasena !== 'string') {
        return { correcto: false, mensaje: 'Correu o contrasenya incorrectes' };
    }

    const usuario = usuarios.find(u => u.correo === correo);

    // Mismo mensaje si el correo no existe o si la contraseña está mal
    if (!usuario || !(await bcrypt.compare(contrasena, usuario.contrasena))) {
        return { correcto: false, mensaje: 'Correu o contrasenya incorrectes' };
    }

    return {
        correcto: true,
        usuario: { correo: usuario.correo, nombre: usuario.nombre, rol: usuario.rol, grupo: usuario.grupo }
    };
}


// ---------- REGISTRO, PASO 1: ¿el correo se puede usar? ----------
export function comprobarCorreo(correo) {

    if (typeof correo !== 'string' || !correo.includes('@')) {
        return { correcto: false, mensaje: 'El correu no és vàlid' };
    }

    if (usuarios.some(u => u.correo === correo)) {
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
    const resultadoCorreo = comprobarCorreo(datos.correo);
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

    // 3. Alumno: grupo válido. Profesor: código correcto.
    // TODO: antes de la entrega, quitar 'pedralbes2026' y ponerlo solo en el .env
    if (datos.rol === 'Alumno' && !GRUPOS.includes(datos.grupo)) {
        return { correcto: false, mensaje: 'Tria el teu grup' };
    }
    if (datos.rol === 'Profesor' && datos.codi !== (process.env.CODI_PROFE || 'pedralbes2026')) {
        return { correcto: false, mensaje: 'Codi de professorat incorrecte' };
    }
    if (datos.rol !== 'Alumno' && datos.rol !== 'Profesor') {
        return { correcto: false, mensaje: 'Rol no vàlid' };
    }

    // 4. Guardar con la contraseña cifrada
    const nuevo = {
        correo: datos.correo,
        contrasena: await bcrypt.hash(datos.contrasena, 10),
        nombre: datos.nombre.trim(),
        rol: datos.rol,
        grupo: datos.rol === 'Alumno' ? datos.grupo : null
    };

    usuarios.push(nuevo);
    console.log(nuevo)

    return {
        correcto: true,
        usuario: { correo: nuevo.correo, nombre: nuevo.nombre, rol: nuevo.rol, grupo: nuevo.grupo }
    };
}