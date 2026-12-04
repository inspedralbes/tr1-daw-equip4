import { obtenerUsuarios } from '../managers/userManager.js';

// Trazos guardados de cada pizarra
const pizarras = {};

// Nombre del room de Socket.IO de una pizarra
function nombreRoom(idPizarra) {
    return 'pizarra:' + idPizarra;
}

// Sacar a un usuario de su pizarra y avisar para que borren su cursor
function salirDePizarra(socket, io) {
    const idPizarra = socket.data.pizarra;
    if (!idPizarra) return;

    socket.leave(nombreRoom(idPizarra));
    socket.data.pizarra = null;

    io.to(nombreRoom(idPizarra)).emit('pizarra:cursor-eliminar', socket.id);
}

export function configurarPizarra(io) {

    io.on('connection', (socket) => {

        // 1. Entrar en una pizarra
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
            salirDePizarra(socket, io);
        });

        
        socket.on('disconnect', () => {
            salirDePizarra(socket, io);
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

            
            socket.to(nombreRoom(idPizarra)).emit('pizarra:trazo', nuevoTrazo);
        });

        // 4. El cursor se mueve
        socket.on('pizarra:cursor', (posicion) => {

            const idPizarra = socket.data.pizarra;
            if (!idPizarra || !posicion) return;

            const usuario = obtenerUsuarios().find(u => u.id === socket.id);
            if (!usuario) return;

            socket.to(nombreRoom(idPizarra)).emit('pizarra:cursor', {
                id: socket.id,
                nombre: usuario.nombre,
                color: usuario.color,
                x: posicion.x,
                y: posicion.y
            });
        });

        // 5. Borrar solo los trazos propios
        socket.on('pizarra:borrar', () => {

            const idPizarra = socket.data.pizarra;
            if (!idPizarra) return;

            pizarras[idPizarra] = pizarras[idPizarra].filter(t => t.autor !== socket.id);

            // A TODOS (también a mí)
            io.to(nombreRoom(idPizarra)).emit('pizarra:estado', pizarras[idPizarra]);
        });

    });

}