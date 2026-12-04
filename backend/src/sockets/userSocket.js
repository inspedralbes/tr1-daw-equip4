import {
    registrarUsuario,
    eliminarUsuario,
    obtenerUsuarios,
    moureUsuario,
    canviarAula
} from '../managers/userManager.js';
import { obtenirHorariAlumne } from '../managers/horarioManager.js';

import {
    comprobarLogin,
    registrarCuenta,
    comprobarCorreo,
    GRUPOS
} from '../managers/authManager.js';

export function configurarSockets(io) {

    io.on('connection', (socket) => {

        console.log('Usuario conectado:', socket.id);

        // Registro, paso 1: ¿se puede usar este correo?
        socket.on('comprovar-correu', (correo) => {
            const resultado = comprobarCorreo(correo);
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

        // Entrar al lobby (después del login o del registro)
        socket.on('registrar-usuari', (datos) => {

            // Solo puede entrar quien ha iniciado sesión
            if (!socket.data.login) {
                socket.emit('resultado-registre', { correcto: false, mensaje: "Has d'iniciar sessió" });
                return;
            }

            // Nombre, rol y grupo vienen del login, no del navegador
            const resultado = registrarUsuario({
                correo: socket.data.login.correo,
                nombre: socket.data.login.nombre,
                rol: socket.data.login.rol,
                grupo: socket.data.login.grupo,
                avatar: datos?.avatar,
                clavePublica: datos?.clavePublica
            }, socket.id);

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
            const grup = socket.data.login?.grupo;

            if (!grup) {
                socket.emit('resultat-horari', {
                    correcte: false,
                    missatge: 'No tens cap grup assignat.'
                });
                return;
            }

            try {
                const resultat = await obtenirHorariAlumne(grup);
                socket.emit('resultat-horari', { correcte: true, ...resultat });
            } catch (error) {
                console.error('Error en carregar l’horari de l’alumne:', error);
                socket.emit('resultat-horari', {
                    correcte: false,
                    missatge: 'No s’ha pogut carregar l’horari. Torna-ho a provar més tard.'
                });
            }
        });

                // Un usuario se ha movido: se avisa al resto (solo la posición)
        socket.on('moure', (dades) => {
            const usuario = moureUsuario(socket.id, dades);
            if (usuario) {
                socket.broadcast.emit('usuari-mogut', {
                    id: socket.id,
                    x: usuario.x,
                    y: usuario.y,
                    direccio: dades.direccio,
                    enMoviment: dades.enMoviment
                });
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