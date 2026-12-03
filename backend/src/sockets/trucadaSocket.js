// Id de quien está compartiendo pantalla (o null si nadie)
let compartintId = null;

export function configurarTrucada(io) {

    // Avisa a todos los de la llamada de quién comparte pantalla
    function avisarPantalla() {
        io.to('trucada').emit('pantalla-compartida', compartintId);
    }

    // Si el que se va estaba compartiendo, ya no comparte nadie
    function deixarDeCompartir(socket) {
        if (compartintId === socket.id) {
            compartintId = null;
            avisarPantalla();
        }
    }

    io.on('connection', (socket) => {

        // Entrar en la llamada: le decimos quién hay ya dentro
        socket.on('unir-trucada', () => {
            const sala = io.sockets.adapter.rooms.get('trucada');
            const altres = sala ? [...sala] : [];

            socket.join('trucada');
            socket.emit('usuaris-trucada', altres);

            // Si alguien ya está compartiendo, se lo decimos al nuevo
            if (compartintId) {
                socket.emit('pantalla-compartida', compartintId);
            }
        });

        // Pasar los mensajes de SimplePeer al otro usuario
        socket.on('senyal', ({ to, data }) => {
            io.to(to).emit('senyal', { from: socket.id, data });
        });

        // empiezo o dejo de compartir pantalla
        socket.on('compartir-pantalla', (compartint) => {
            if (compartint) {
                compartintId = socket.id;
                avisarPantalla();
            } else {
                deixarDeCompartir(socket);
            }
        });

        // Salir de la llamada con el botón
        socket.on('sortir-trucada', () => {
            deixarDeCompartir(socket);
            socket.leave('trucada');
        });

        // si cierra la pestaña mientras comparte
        socket.on('disconnect', () => {
            deixarDeCompartir(socket);
        });

    });

}