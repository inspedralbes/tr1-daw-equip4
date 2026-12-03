import {
    registrarUsuario,
    eliminarUsuario,
    obtenerUsuarios,
    moureUsuario
} from '../managers/userManager.js';

import { 
    comprobarLogin,
    registrarCuenta,
    comprobarCorreoDisponible, 
    GRUPOS
    } from '../managers/authManager.js';

export function configurarSockets(io) {

    io.on('connection', (socket) => {

        console.log('Usuario conectado:', socket.id);

        // Registro, paso 1: ¿se puede usar este correo?
        socket.on('comprovar-correu', async (correo) => {
            const resultado = await comprobarCorreoDisponible(correo);
            socket.emit('resultat-comprovar-correu', resultado);
        });

                // Iniciar sesión
        socket.on('login', async (datos) => {
            const resultado = await comprobarLogin(datos?.correo, datos?.contrasena);

            // Guardamos quién ha iniciado sesión en este socket
            if (resultado.correcto) {
                socket.data.login = resultado.usuario;
            }

            socket.emit('resultado-login', resultado);
        });

        // Crear la cuenta (al final del paso 2)
        socket.on('registre', async (datos) => {
            const resultado = await registrarCuenta(datos);

            if (resultado.correcto) {
                socket.data.login = resultado.usuario;
            }

            socket.emit('resultado-registre-compte', resultado);
        });

        // Lista de grupos para el desplegable
        socket.on('demanar-grups', () => {
            socket.emit('llista-grups', GRUPOS);
        });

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

        // Desconectar usuario
        socket.on('disconnect', () => {

            eliminarUsuario(socket.id);

            io.emit('llista-usuaris', obtenerUsuarios());

            console.log('Usuario desconectado:', socket.id);

        });

    });

}
