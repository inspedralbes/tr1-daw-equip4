import { obtenerUsuarios } from '../managers/userManager.js';

export function configurarChat(io) {

    io.on('connection', (socket) => {

        socket.on('enviar-missatge', (paquete) => {

            const usuario = obtenerUsuarios().find(u => u.id === socket.id);
            if (!usuario) return;

            if (!paquete || !paquete.mensajeCifrado || !paquete.claves || !paquete.firma) return;

            // Solo los que están en el mismo sitio: misma sala y misma aula
           
            const destinatarios = obtenerUsuarios()
                .filter(u => u.sala === usuario.sala && u.aula === usuario.aula)
                .map(u => u.id);

            io.to(destinatarios).emit('nou-missatge', {
                emisorId: socket.id,
                nombre: usuario.nombre,
                mensajeCifrado: paquete.mensajeCifrado,
                claves: paquete.claves,
                firma: paquete.firma
            });

        });

    });

}