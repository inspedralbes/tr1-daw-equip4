import {
    registrarUsuario,
    eliminarUsuario,
    obtenerUsuarios,
    moureUsuario,
    estaConectado
} from '../managers/userManager.js';
import { obtenirHorariAlumne, obtenirHorariProfessor } from '../managers/horarioManager.js';

import {
    comprobarLogin,
    registrarCuenta,
    comprobarCorreo,
    obtenerGrupos,
    guardarAvatar,
    buscarPorCorreo,
    registrarCuentaGoogle
} from '../managers/authManager.js';

import { verificarTokenGoogle } from '../managers/googleAuth.js';

// Respuesta cuando falla la base de datos (así el servidor no se cae)
const ERROR_SERVIDOR = { correcto: false, mensaje: 'Error del servidor. Torna-ho a provar més tard.' };

export function configurarSockets(io) {

    io.on('connection', (socket) => {

        console.log('Usuario conectado:', socket.id);

        // Registro, paso 1: ¿se puede usar este correo?
        socket.on('comprovar-correu', async (correo) => {
            try {
                const resultado = await comprobarCorreo(correo);
                socket.emit('resultat-comprovar-correu', resultado);
            } catch (error) {
                console.error('Error en comprovar el correu:', error);
                socket.emit('resultat-comprovar-correu', ERROR_SERVIDOR);
            }
        });

        // Iniciar sesión
        socket.on('login', async (datos) => {
            try {
                const resultado = await comprobarLogin(datos?.correo, datos?.contrasena);

                // La misma cuenta no puede entrar dos veces (por ejemplo, en otra pestaña)
                if (resultado.correcto && estaConectado(resultado.usuario.correo)) {
                    socket.emit('resultado-login', { correcto: false, mensaje: 'Aquest compte ja està connectat' });
                    return;
                }

                // Guardamos quién ha iniciado sesión en este socket
                if (resultado.correcto) {
                    socket.data.login = resultado.usuario;
                }

                socket.emit('resultado-login', resultado);
            } catch (error) {
                console.error('Error en el login:', error);
                socket.emit('resultado-login', ERROR_SERVIDOR);
            }
        });

        // Crear la cuenta (al final del paso 2)
        socket.on('registre', async (datos) => {
            try {
                const resultado = await registrarCuenta(datos);

                if (resultado.correcto) {
                    socket.data.login = resultado.usuario;
                }

                socket.emit('resultado-registre-compte', resultado);
            } catch (error) {
                console.error('Error en el registre:', error);
                socket.emit('resultado-registre-compte', ERROR_SERVIDOR);
            }
        });

        // Login con Google: el navegador envía el token que le ha dado Google
        socket.on('login-google', async (datos) => {
            try {
                const verificacion = await verificarTokenGoogle(datos?.credential);

                if (!verificacion.correcto) {
                    socket.emit('resultado-login-google', verificacion);
                    return;
                }

                const perfil = verificacion.perfil;
                const usuario = await buscarPorCorreo(perfil.correo);

                // Ya tiene cuenta: entra directamente
                if (usuario) {

                    // La misma cuenta no puede entrar dos veces (igual que el login normal)
                    if (estaConectado(usuario.correo)) {
                        socket.emit('resultado-login-google', { correcto: false, mensaje: 'Aquest compte ja està connectat' });
                        return;
                    }

                    socket.data.login = usuario;
                    socket.emit('resultado-login-google', { correcto: true, usuario: usuario });
                    return;
                }

                // Cuenta nueva: guardamos el perfil verificado para el registro
                // (así el navegador no puede cambiar el correo después)
                socket.data.googlePendiente = perfil;
                socket.emit('resultado-login-google', {
                    correcto: true,
                    nuevo: true,
                    correo: perfil.correo,
                    nombre: perfil.nombre
                });
            } catch (error) {
                console.error('Error en el login amb Google:', error);
                socket.emit('resultado-login-google', ERROR_SERVIDOR);
            }
        });

        // Registro con Google (al final del paso 2): sin contraseña
        socket.on('registre-google', async (datos) => {

            if (!socket.data.googlePendiente) {
                socket.emit('resultado-registre-compte', { correcto: false, mensaje: 'Primer inicia sessió amb Google' });
                return;
            }

            try {
                const resultado = await registrarCuentaGoogle(socket.data.googlePendiente, datos);

                if (resultado.correcto) {
                    socket.data.login = resultado.usuario;
                    socket.data.googlePendiente = null;
                }

                socket.emit('resultado-registre-compte', resultado);
            } catch (error) {
                console.error('Error en el registre amb Google:', error);
                socket.emit('resultado-registre-compte', ERROR_SERVIDOR);
            }
        });

        // Lista de grupos para el desplegable
        socket.on('demanar-grups', async () => {
            try {
                socket.emit('llista-grups', await obtenerGrupos());
            } catch (error) {
                console.error('Error en carregar els grups:', error);
                socket.emit('llista-grups', []);
            }
        });

        // Enviar lista de usuarios conectados
        socket.on('obtenir-usuaris', () => {
            socket.emit('llista-usuaris', obtenerUsuarios());
        });

        // Entrar al lobby (después del login o del registro)
        socket.on('registrar-usuari', async (datos) => {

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

                // Guardamos el avatar en la base de datos (si falla, se puede jugar igual)
                try {
                    await guardarAvatar(socket.data.login.correo, datos.avatar);
                } catch (error) {
                    console.error("Error en guardar l'avatar:", error);
                }
            }
        });

        // El lobby pide la lista cuando se carga
        socket.on('demanar-usuaris', () => {
            socket.emit('llista-usuaris', obtenerUsuarios());
        });

        socket.on('demanar-horari-alumne', async () => {
            const login = socket.data.login;

            // Profesor: sus clases (por su correo)
            if (login?.rol === 'Profesor') {
                try {
                    const resultat = await obtenirHorariProfessor(login.correo);
                    socket.emit('resultat-horari', { correcte: true, ...resultat });
                } catch (error) {
                    console.error('Error en carregar l’horari del professor:', error);
                    socket.emit('resultat-horari', {
                        correcte: false,
                        missatge: 'No s’ha pogut carregar l’horari. Torna-ho a provar més tard.'
                    });
                }
                return;
            }

            // Alumno: las clases de su grupo
            const grup = login?.grupo;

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

    

        // Desconectar usuario
        socket.on('disconnect', () => {

            eliminarUsuario(socket.id);

            io.emit('llista-usuaris', obtenerUsuarios());

            console.log('Usuario desconectado:', socket.id);

        });

    });

}