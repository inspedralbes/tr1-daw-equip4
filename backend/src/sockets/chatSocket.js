import { obtenerUsuarios } from '../managers/userManager.js';

export function configurarChat(io) {

    io.on('connection', (socket) => {

            socket.on('enviar-missatge', (paquete) => {

            
            const usuario = obtenerUsuarios().find(u => u.id === socket.id);
            if (!usuario) return;

            
            if (!paquete || !paquete.mensajeCifrado || !paquete.claves || !paquete.firma) return;

            
            io.emit('nou-missatge', {
                emisorId: socket.id,
                nombre: usuario.nombre,
                mensajeCifrado: paquete.mensajeCifrado,
                claves: paquete.claves,
                firma: paquete.firma
            });

        });

    });

}