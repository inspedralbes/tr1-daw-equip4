import {
    registrarUsuario,
    eliminarUsuario,
    obtenerUsuarios,
    moureUsuario,
    canviarAula
} from '../managers/userManager.js';

export function configurarSockets(io) {

    io.on('connection', (socket) => {

        console.log('Usuario conectado:', socket.id);

        // Enviar lista de usuarios conectados
        socket.on('obtenir-usuaris', () => {
            socket.emit('llista-usuaris', obtenerUsuarios());
        });

        // Registrar usuario
        socket.on('registrar-usuari', (datos) => {

            const CODI_PROFE = process.env.CODI_PROFE || 'pedralbes2026';

            // Si es profesor, comprobar el código
            if (datos.rol === 'Profesor' && datos.codi !== CODI_PROFE) {
                socket.emit('resultado-registre', {
                    correcto: false,
                    mensaje: 'Codi de professor incorrecte'
                });
                return;
            }

            const resultado = registrarUsuario(datos, socket.id);
            console.log(resultado);

            // Responder al usuario
            socket.emit('resultado-registre', resultado);

            // Actualizar lista de usuarios
            if (resultado.correcto) {
                io.emit('llista-usuaris', obtenerUsuarios());
            }

        });

        // El lobby pide la lista cuando se carga
        socket.on('demanar-usuaris', () => {
            socket.emit('llista-usuaris', obtenerUsuarios());
        });

        // Un usuario se ha movido: se avisa al resto
        socket.on('moure', (dades) => {
            const usuario = moureUsuario(socket.id, dades);
            if (usuario) {
                socket.broadcast.emit('usuari-mogut', usuario);
            }
        });

        // Cuando alguien entra o sale de un aula, guardamos dónde está y avisamos a todos
        socket.on('entrar-aula', ({ aula }) => {
            canviarAula(socket.id, aula);
            io.emit('llista-usuaris', obtenerUsuarios());
        });

        socket.on('sortir-aula', () => {
            canviarAula(socket.id, null);
            io.emit('llista-usuaris', obtenerUsuarios());
        });

        // Desconectar usuario
        socket.on('disconnect', () => {

            eliminarUsuario(socket.id);

            io.emit('llista-usuaris', obtenerUsuarios());

            console.log('Usuario desconectado:', socket.id);

        });

    });

}