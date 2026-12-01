import { obtenerUsuarios } from '../managers/userManager.js';

// Trazos guardados de cada pizarra: { 'prova': [trazo, trazo, ...] }
const pizarras = {};

// Nombre del room de Socket.IO de una pizarra
function nombreRoom(idPizarra) {
    return 'pizarra:' + idPizarra;
}

export function configurarPizarra(io) {

    io.on('connection', (socket) => {

        // 1. Entrar en una pizarra: le enviamos todo lo que ya está dibujado
        socket.on('pizarra:entrar', (idPizarra) => {

            const usuario = obtenerUsuarios().find(u => u.id === socket.id);
            if (!usuario || !idPizarra) return;

            if (!pizarras[idPizarra]) {
                pizarras[idPizarra] = [];
            }

            socket.join(nombreRoom(idPizarra));
            socket.data.pizarra = idPizarra;

            socket.emit('pizarra:estado', pizarras[idPizarra]);
        });

        // 2. Salir de la pizarra
        socket.on('pizarra:salir', () => {
            if (!socket.data.pizarra) return;

            socket.leave(nombreRoom(socket.data.pizarra));
            socket.data.pizarra = null;
        });

        // 3. Un trozo de línea nuevo: lo guardamos y lo enviamos a los demás
        socket.on('pizarra:trazo', (trazo) => {

            const idPizarra = socket.data.pizarra;
            if (!idPizarra || !trazo) return;

            const nuevoTrazo = {
                x0: trazo.x0,
                y0: trazo.y0,
                x1: trazo.x1,
                y1: trazo.y1,
                color: trazo.color,
                grosor: trazo.grosor,
                autor: socket.id
            };

            pizarras[idPizarra].push(nuevoTrazo);

            // A todos los de la pizarra MENOS al que lo ha dibujado
            socket.to(nombreRoom(idPizarra)).emit('pizarra:trazo', nuevoTrazo);
        });

        // 4. Borrar solo los trazos propios
        socket.on('pizarra:borrar', () => {

            const idPizarra = socket.data.pizarra;
            if (!idPizarra) return;

            pizarras[idPizarra] = pizarras[idPizarra].filter(t => t.autor !== socket.id);

            // A TODOS (también a mí): la pizarra entera actualizada
            io.to(nombreRoom(idPizarra)).emit('pizarra:estado', pizarras[idPizarra]);
        });

    });

}