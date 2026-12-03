import {
    registrarUsuario,
    eliminarUsuario,
    obtenerUsuarios,
    moureUsuario
} from '../managers/userManager.js';
import { obtenirHorariAlumne } from '../managers/horarioManager.js';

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

        socket.on('demanar-horari-alumne', async () => {
            let identificadorUsuariBD = socket.data.identificadorUsuariBD;
            const horariProva = !identificadorUsuariBD && process.env.NODE_ENV !== 'production';

            if (horariProva) {
                identificadorUsuariBD = 4;
            }

            if (!identificadorUsuariBD) {
                socket.emit('resultat-horari', {
                    correcte: false,
                    missatge: 'El compte encara no està vinculat a la base de dades.'
                });
                return;
            }

            try {
                const resultat = await obtenirHorariAlumne(identificadorUsuariBD);
                socket.emit('resultat-horari', { correcte: true, ...resultat, prova: horariProva });
            } catch (error) {
                console.error('Error en carregar l’horari de l’alumne:', error);
                socket.emit('resultat-horari', {
                    correcte: false,
                    missatge: 'No s’ha pogut carregar l’horari. Torna-ho a provar més tard.'
                });
            }
        });

        // Un usuario se ha movido: se avisa al resto
        socket.on('moure', (dades) => {
            const usuario = moureUsuario(socket.id, dades);
            if (usuario) {
                socket.broadcast.emit('usuari-mogut', usuario);
            }
        });

        // Desconectar usuario
        socket.on('disconnect', () => {

            eliminarUsuario(socket.id);

            io.emit('llista-usuaris', obtenerUsuarios());

            console.log('Usuario desconectado:', socket.id);

        });

    });

}
