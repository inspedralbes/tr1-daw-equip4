import { obtenerUsuarios } from '../managers/userManager.js';
import { GRUPS, buscarGrup } from '../managers/grupsManager.js';

// Salas fijas del instituto (siempre abiertas)
// En la ESO cada aula es un grupo (A, B, C, D); en los ciclos, cada aula es un curso
// (los nombres de las aulas salen de grupsManager.js)
const SALES = [
    { nombre: '1r ESO', grup: 'ESO', aules: aulesDeSala('1r ESO') },
    { nombre: '2n ESO', grup: 'ESO', aules: aulesDeSala('2n ESO') },
    { nombre: '3r ESO', grup: 'ESO', aules: aulesDeSala('3r ESO') },
    { nombre: '4t ESO', grup: 'ESO', aules: aulesDeSala('4t ESO') },
    { nombre: 'DAM', grup: 'Cicles Formatius', aules: aulesDeSala('DAM') },
    { nombre: 'DAW', grup: 'Cicles Formatius', aules: aulesDeSala('DAW') },
    { nombre: 'SMIX', grup: 'Cicles Formatius', aules: aulesDeSala('SMIX') },
    { nombre: 'ASIX', grup: 'Cicles Formatius', aules: aulesDeSala('ASIX') }
];

// Nom de cada aula d'una sala, a partir dels grups: { Aula_1: '1r DAM', Aula_2: '2n DAM' }
function aulesDeSala(sala) {
    const aules = {};
    GRUPS.filter(g => g.sala === sala).forEach(g => {
        aules[g.aula] = g.nom;
    });
    return aules;
}

// Aulas comunes a todas las salas
const AULES_COMUNS = {
    Profesores: 'Sala de professors',
    Descanso: 'Zona de descans'
};

// Reuniones creadas por profes (solo para profes)
// Siguen abiertas mientras haya alguien dentro; si se quedan vacías, se cierran al cabo de un rato
let reunions = [];

// Tiempo que una reunión vacía espera antes de cerrarse (2 minutos)
const TEMPS_REUNIO_BUIDA = Number(process.env.TEMPS_REUNIO_BUIDA) || 2 * 60 * 1000;

// Todas las zonas de aula que puede haber en el mapa del instituto
const AULES = ['Aula_1', 'Aula_2', 'Aula_3', 'Aula_4', 'Profesores', 'Descanso'];

export function configurarSales(io) {

    function buscarUsuari(id) {
        return obtenerUsuarios().find(u => u.id === id);
    }

    function esProfe(usuari) {
        return usuari && usuari.rol === 'Profesor';
    }

    // Avisar a todos para que cada canvas pinte solo a los de su sala
    function enviarUsuaris() {
        io.emit('llista-usuaris', obtenerUsuarios());
    }

    function comptarGent(nombre) {
        return obtenerUsuarios().filter(u => u.sala === nombre).length;
    }

    // Lista de salas para un usuario: las fijas para todos, las reuniones solo para profes
    function llistaSales(usuari) {
        const fixes = SALES.map(sala => ({
            nombre: sala.nombre,
            grup: sala.grup,
            privada: false,
            gent: comptarGent(sala.nombre)
        }));

        if (!esProfe(usuari)) return fixes;

        const deReunio = reunions.map(reunio => ({
            nombre: reunio.nombre,
            grup: 'Reunions',
            privada: reunio.privada,
            gent: comptarGent(reunio.nombre)
        }));

        return fixes.concat(deReunio);
    }

    // Nombres de las rooms de Socket.IO
    function roomSala(nombre) {
        return 'sala:' + nombre;
    }

    function roomAula(usuari) {
        return roomSala(usuari.sala) + ':' + usuari.aula;
    }

    function sortirAula(socket, usuari) {
        if (!usuari.aula) return;
        socket.leave(roomAula(usuari));
        usuari.aula = null;
    }

    function tornarAlLobby(usuari) {
        usuari.sala = null;
        usuari.aula = null;
        usuari.x = 200;
        usuari.y = 150;
    }

    // Si la reunión se ha quedado vacía, programar su cierre
    function comprovarReunioBuida(nombre) {
        const reunio = reunions.find(r => r.nombre === nombre);
        if (!reunio || reunio.temporitzador) return;
        if (comptarGent(nombre) > 0) return;

        reunio.temporitzador = setTimeout(() => {
            reunio.temporitzador = null;
            // Si en este tiempo ha entrado alguien, no se cierra
            if (comptarGent(nombre) === 0) tancarReunio(reunio);
        }, TEMPS_REUNIO_BUIDA);
    }

    // Cerrar una reunión y devolver a todos al lobby
    function tancarReunio(reunio) {
        if (reunio.temporitzador) clearTimeout(reunio.temporitzador);

        obtenerUsuarios()
            .filter(u => u.sala === reunio.nombre)
            .forEach(u => tornarAlLobby(u));

        const room = roomSala(reunio.nombre);
        io.to(room).emit('sala-tancada', { nombre: reunio.nombre });
        io.in(room).socketsLeave(room);
        AULES.forEach(aula => io.in(room + ':' + aula).socketsLeave(room + ':' + aula));

        reunions = reunions.filter(r => r.nombre !== reunio.nombre);
        enviarUsuaris();
    }

    // Sacar al usuario de su sala (si era una reunión y queda vacía, se programa el cierre)
    function sortirSala(socket, usuari) {
        if (!usuari.sala) return;

        const salaAnterior = usuari.sala;
        sortirAula(socket, usuari);
        socket.leave(roomSala(salaAnterior));
        tornarAlLobby(usuari);

        comprovarReunioBuida(salaAnterior);
    }

    function entrarSala(socket, usuari, nombre) {
        sortirSala(socket, usuari);   // si ya estaba en otra, sale primero
        usuari.sala = nombre;
        usuari.aula = null;
        socket.join(roomSala(nombre));

        // Si era una reunión vacía a punto de cerrarse, ya no se cierra
        const reunio = reunions.find(r => r.nombre === nombre);
        if (reunio && reunio.temporitzador) {
            clearTimeout(reunio.temporitzador);
            reunio.temporitzador = null;
        }
    }

    // ---------- PERMISOS ----------

    // ¿Puede este usuario entrar en esta sala?
    function potEntrarSala(usuari, nombreSala) {
        if (esProfe(usuari)) return true;

        const fixa = SALES.find(s => s.nombre === nombreSala);
        if (!fixa) return false;                    // las reuniones son solo para profes

        const grup = buscarGrup(usuari.grupo);
        return !!grup && grup.sala === fixa.nombre; // el alumno, solo a la sala de su curso
    }

    // ¿Puede este usuario entrar en esta aula de su sala actual?
    function potEntrarAula(usuari, aula) {
        const fixa = SALES.find(s => s.nombre === usuari.sala);

        // Aula que no se usa en esta sala (p. ej. Aula_3 en DAM): cerrada para todos
        if (fixa && !fixa.aules[aula] && !AULES_COMUNS[aula]) return false;

        if (esProfe(usuari)) return true;
        if (aula === 'Profesores') return false;    // solo profes
        if (aula === 'Descanso') return true;       // todos los de la sala

        const grup = buscarGrup(usuari.grupo);
        return !!grup && grup.aula === aula;        // el alumno, solo a la de su grupo
    }

    // Aulas en las que puede entrar (el canvas lo usa para no dejarle pasar)
    function aulesPermeses(usuari) {
        return AULES.filter(aula => potEntrarAula(usuari, aula));
    }

    io.on('connection', (socket) => {

        // Enviar las salas (cada uno ve las que puede usar)
        socket.on('demanar-sales', () => {
            socket.emit('llista-sales', llistaSales(buscarUsuari(socket.id)));
        });

        // Crear una reunión (solo profesores)
        socket.on('crear-sala', (datos) => {
            const usuari = buscarUsuari(socket.id);
            const nombre = (datos?.nombre || '').trim();

            if (!esProfe(usuari)) {
                socket.emit('resultado-sala', { correcto: false, mensaje: 'Solo los profesores pueden crear reuniones' });
                return;
            }

            if (nombre.length < 2) {
                socket.emit('resultado-sala', { correcto: false, mensaje: 'Nombre no válido' });
                return;
            }

            if (reunions.some(r => r.profeId === socket.id)) {
                socket.emit('resultado-sala', { correcto: false, mensaje: 'Ya tienes una reunión abierta' });
                return;
            }

            const existe = SALES.some(s => s.nombre === nombre) || reunions.some(r => r.nombre === nombre);
            if (existe) {
                socket.emit('resultado-sala', { correcto: false, mensaje: 'Ya existe una sala con ese nombre' });
                return;
            }

            if (datos.privada && !datos.codigo) {
                socket.emit('resultado-sala', { correcto: false, mensaje: 'Debes introducir un código' });
                return;
            }

            entrarSala(socket, usuari, nombre);

            reunions.push({
                nombre: nombre,
                privada: !!datos.privada,
                codigo: datos.privada ? datos.codigo : '',
                profeId: socket.id,
                temporitzador: null
            });

            enviarUsuaris();
            socket.emit('resultado-sala', { correcto: true, nombre: nombre });
        });

        // Unirse a una sala fija o a una reunión
        socket.on('unirse-sala', (datos) => {
            const usuari = buscarUsuari(socket.id);
            const fixa = SALES.find(s => s.nombre === datos?.nombre);
            const reunio = reunions.find(r => r.nombre === datos?.nombre);

            if (!usuari || (!fixa && !reunio)) {
                socket.emit('resultado-sala', { correcto: false, mensaje: 'La sala no existe' });
                return;
            }

            if (reunio && !esProfe(usuari)) {
                socket.emit('resultado-sala', { correcto: false, mensaje: 'Las reuniones son solo para profesores' });
                return;
            }

            if (!potEntrarSala(usuari, datos.nombre)) {
                const grup = buscarGrup(usuari.grupo);
                socket.emit('resultado-sala', {
                    correcto: false,
                    mensaje: grup
                        ? 'Només pots entrar a la sala del teu curs (' + grup.sala + ')'
                        : 'No tens cap grup assignat'
                });
                return;
            }

            if (reunio && reunio.privada && reunio.codigo !== datos.codigo) {
                socket.emit('resultado-sala', { correcto: false, mensaje: 'El código es incorrecto' });
                return;
            }

            entrarSala(socket, usuari, datos.nombre);
            enviarUsuaris();
            socket.emit('resultado-sala', { correcto: true, nombre: datos.nombre });
        });

        // Entrar a un aula (cuando el personaje entra en la zona del mapa)
        socket.on('entrar-aula', (datos) => {
            const usuari = buscarUsuari(socket.id);
            if (!usuari || !usuari.sala || !AULES.includes(datos?.aula)) return;
            if (usuari.aula === datos.aula) return;

            // El servidor también lo comprueba (el front se puede saltar)
            if (!potEntrarAula(usuari, datos.aula)) {
                socket.emit('aula-denegada', { aula: datos.aula });
                return;
            }

            sortirAula(socket, usuari);
            usuari.aula = datos.aula;
            socket.join(roomAula(usuari));
            enviarUsuaris();
        });

        // Salir del aula (vuelve al pasillo)
        socket.on('sortir-aula', () => {
            const usuari = buscarUsuari(socket.id);
            if (!usuari || !usuari.aula) return;

            sortirAula(socket, usuari);
            enviarUsuaris();
        });

        // Teletransportarse usando los atajos
        socket.on('teletransportar', (datos, responder) => {
            const usuari = buscarUsuari(socket.id);

            function respuesta(resultado) {
                if (typeof responder === 'function') responder(resultado);
            }

            if (!usuari) {
                respuesta({ correcto: false });
                return;
            }

            // Volver al lobby
            if (datos?.destino === 'lobby') {
                sortirSala(socket, usuari);
                enviarUsuaris();
                respuesta({ correcto: true, destino: 'lobby' });
                return;
            }

            // Teletransportarse a un aula
            const destino = datos?.destino;

            if (!usuari.sala || !AULES.includes(destino)) {
                respuesta({ correcto: false });
                return;
            }

            if (!potEntrarAula(usuari, destino)) {
                respuesta({ correcto: false });
                return;
            }

            if (!Number.isFinite(datos.x) || !Number.isFinite(datos.y)) {
                respuesta({ correcto: false });
                return;
            }

            sortirAula(socket, usuari);

            usuari.aula = destino;
            usuari.x = datos.x;
            usuari.y = datos.y;

            socket.join(roomAula(usuari));

            enviarUsuaris();
            respuesta({ correcto: true, destino });
        });

        // Info de la sala actual (para saber si soy el creador de la reunión)
        socket.on('demanar-info-sala', () => {
            const usuari = buscarUsuari(socket.id);
            const reunio = usuari ? reunions.find(r => r.nombre === usuari.sala) : null;

            const fixa = usuari ? SALES.find(s => s.nombre === usuari.sala) : null;

            socket.emit('info-sala', {
                nombre: usuari ? usuari.sala : null,
                esReunio: !!reunio,
                esCreador: !!reunio && reunio.profeId === socket.id,
                aulaPropia: usuari && !esProfe(usuari)
                    ? (buscarGrup(usuari.grupo)?.aula || null)
                    : null,
                // Nombre de cada aula en esta sala (en las reuniones, Aula 1, Aula 2...)
                nomsAules: { ...(fixa ? fixa.aules : {}), ...AULES_COMUNS },
                // Aulas donde puede entrar (las demás, el canvas no le deja pasar)
                aulesPermeses: usuari ? aulesPermeses(usuari) : []
            });
        });

        // El creador cierra la reunión para todos
        socket.on('tancar-reunio', () => {
            const usuari = buscarUsuari(socket.id);
            if (!usuari) return;

            const reunio = reunions.find(r => r.nombre === usuari.sala && r.profeId === socket.id);
            if (!reunio) return;

            socket.leave(roomSala(reunio.nombre));   // el creador no recibe su propio aviso
            tancarReunio(reunio);
        });

        // Volver al lobby
        socket.on('sortir-sala', () => {
            const usuari = buscarUsuari(socket.id);
            if (!usuari) return;

            sortirSala(socket, usuari);
            enviarUsuaris();
        });

        // Si alguien se desconecta (se le cae internet, cierra la pestaña...),
        // userSocket ya lo ha borrado: miramos si alguna reunión se ha quedado vacía
        socket.on('disconnect', () => {
            reunions.forEach(r => comprovarReunioBuida(r.nombre));
        });

    });
}