export function configurarTrucada(io) {

    io.on('connection', (socket) => {

        // Entrar en la llamada de un aula: le decimos quién hay ya dentro
        socket.on('unir-trucada', (nom) => {
            const trucada = io.sockets.adapter.rooms.get(nom);
            const altres = trucada ? [...trucada] : [];

            socket.join(nom);
            socket.data.trucada = nom;   // guardamos en qué llamada está
            socket.emit('usuaris-trucada', altres);
        });

        // Pasar los mensajes de SimplePeer al otro usuario
        socket.on('senyal', ({ to, data }) => {
            io.to(to).emit('senyal', { from: socket.id, data });
        });

        // Salir de la llamada: avisamos a los demás para que quiten mi vídeo
        socket.on('sortir-trucada', () => {
            const nom = socket.data.trucada;
            if (!nom) return;

            socket.leave(nom);
            socket.to(nom).emit('surt-trucada', socket.id);
            socket.data.trucada = null;
        });

        // Si cierra la pestaña, también avisamos
        socket.on('disconnect', () => {
            const nom = socket.data.trucada;
            if (nom) socket.to(nom).emit('surt-trucada', socket.id);
        });

    });

}