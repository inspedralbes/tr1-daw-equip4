import { obtenerUsuarios } from '../managers/userManager.js';

export function configurarChat(io) {

    io.on('connection', (socket) => {

        socket.on('enviar-missatge', (paquete) => {

            const usuario = obtenerUsuarios().find(u => u.id === socket.id);
            if (!usuario) return;

            if (!paquete || !paquete.mensajeCifrado || !paquete.claves || !paquete.firma) return;

            const missatge = {
                emisorId: socket.id,
                nombre: usuario.nombre,
                mensajeCifrado: paquete.mensajeCifrado,
                claves: paquete.claves,
                firma: paquete.firma
            };

            if (usuario.aula) {
                // En un aula: solo los de esa aula
                io.to('sala:' + usuario.sala + ':' + usuario.aula).emit('nou-missatge', missatge);
            } else if (usuario.sala) {
                // En el pasillo: toda la sala (también los que están en las aulas)
                io.to('sala:' + usuario.sala).emit('nou-missatge', missatge);
            } else {
                // En el lobby no hay room: los que no están en ninguna sala
                const delLobby = obtenerUsuarios().filter(u => u.sala === null).map(u => u.id);
                io.to(delLobby).emit('nou-missatge', missatge);
            }

        });

    });

}