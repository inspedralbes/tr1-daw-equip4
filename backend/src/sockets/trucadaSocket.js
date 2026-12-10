// Quién comparte pantalla en cada llamada: { 'DAW-Aula_1': idDelSocket }
let compartint = {};

export function configurarTrucada(io) {

    // Avisa a todos los de una llamada de quién comparte pantalla (o null si nadie)
    function avisarPantalla(nom) {
        io.to(nom).emit('pantalla-compartida', compartint[nom] || null);
    }

    // Si el que se va estaba compartiendo, ya no comparte nadie
    function deixarDeCompartir(socket) {
        const nom = socket.data.trucada;
        if (nom && compartint[nom] === socket.id) {
            delete compartint[nom];
            avisarPantalla(nom);
        }
    }

    io.on('connection', (socket) => {

        // Entrar en la llamada de un aula: le decimos quién hay ya dentro
        socket.on('unir-trucada', (nom) => {
            const trucada = io.sockets.adapter.rooms.get(nom);
            const altres = trucada ? [...trucada] : [];

            socket.join(nom);
            socket.data.trucada = nom;   // guardamos en qué llamada está
            socket.emit('usuaris-trucada', altres);

            // Le decimos al nuevo si alguien está compartiendo
            socket.emit('pantalla-compartida', compartint[nom] || null);
        });

        // Pasar los mensajes de SimplePeer al otro usuario
        socket.on('senyal', ({ to, data }) => {
            io.to(to).emit('senyal', { from: socket.id, data });
        });

        // Empiezo o dejo de compartir pantalla
        socket.on('compartir-pantalla', (siONo) => {
            const nom = socket.data.trucada;
            if (!nom) return;

            if (siONo) {
                compartint[nom] = socket.id;
                avisarPantalla(nom);
            } else {
                deixarDeCompartir(socket);
            }
        });

        // Salir de la llamada con el botón o al cambiar de aula
        socket.on('sortir-trucada', () => {
            deixarDeCompartir(socket);
            const nom = socket.data.trucada;
            if (!nom) return;

            socket.leave(nom);
            socket.to(nom).emit('surt-trucada', socket.id);   // avisamos a los demás
            socket.data.trucada = null;
        });

        // Si cierra la pestaña
        socket.on('disconnect', () => {
            deixarDeCompartir(socket);
            const nom = socket.data.trucada;
            if (nom) socket.to(nom).emit('surt-trucada', socket.id);
        });

    });

}