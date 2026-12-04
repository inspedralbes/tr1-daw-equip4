let usuarios = [];

// Correo de cada usuario conectado: { id, correo }
// Va aparte para no enviar los correos a todos con la lista de usuarios
let correos = [];


export function registrarUsuario(datos, id) {

    const avatares = [
        'noi_pell_clara',
        'noi_pell_fosca',
        'noia_pell_clara',
        'noia_pell_fosca',
        'profe_barba',
        'profe_cabell_gris',
        'profe_polo_blau'
    ];

    // Validar datos
    if (!datos.nombre || datos.nombre.trim().length < 2) {
        return { correcto: false, mensaje: 'Nombre no válido' };
    }

    if (!['Alumno', 'Profesor'].includes(datos.rol)) {
        return { correcto: false, mensaje: 'Rol no válido' };
    }

    if (!avatares.includes(datos.avatar)) {
        return { correcto: false, mensaje: 'Avatar no válido' };
    }

    // La misma cuenta no puede estar conectada dos veces (por ejemplo, en dos pestañas)
    if (estaConectado(datos.correo)) {
        return { correcto: false, mensaje: 'Aquest compte ja està connectat' };
    }

    //Comprobar si tiene clave publica
   if (!datos.clavePublica || !datos.clavePublica.includes('BEGIN PUBLIC KEY')) {
        return { correcto: false, mensaje: 'Clave pública no válida' };
    }

    // Colores para diferenciar a los usuarios
    const colores = ['#ff6b6b', '#4dabf7', '#51cf66', '#fcc419', '#cc5de8', '#ff922b'];
    
    // Guardar usuario
    const usuario = {
        id: id,
        nombre: datos.nombre.trim(),
        rol: datos.rol,
        avatar: datos.avatar,
        color: colores[Math.floor(Math.random() * colores.length)],
        x: 200,
        y: 150,
        direccio: 'avall',
        enMoviment: false,
        clavePublica: datos.clavePublica,
        grupo: datos.grupo || null,
        sala: null,
        aula: null,
    };

    usuarios.push(usuario);
    correos.push({ id: id, correo: datos.correo });

    return { correcto: true, usuario };
}

// ¿Esta cuenta ya está dentro del juego?
export function estaConectado(correo) {
    return correos.some(c => c.correo === correo);
}

export function eliminarUsuario(id) {
    usuarios = usuarios.filter(usuario => usuario.id !== id);
    correos = correos.filter(c => c.id !== id);
}

export function obtenerUsuarios() {
    return usuarios;
}

// Guardar la nueva posición de un usuario
export function moureUsuario(id, dades) {
    const usuario = usuarios.find(u => u.id === id);
    if (!usuario) return null;

    usuario.x = dades.x;
    usuario.y = dades.y;
    usuario.direccio = dades.direccio;
    usuario.enMoviment = dades.enMoviment;

    return usuario;
}

// Guardar en qué aula está un usuario (null = pasillo)
export function canviarAula(id, aula) {
    const usuario = usuarios.find(u => u.id === id);
    if (usuario) usuario.aula = aula;
}