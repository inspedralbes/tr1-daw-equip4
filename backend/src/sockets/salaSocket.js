// Nombres de las salas creadas
let sales = [];

export function configurarSales(io) {

    io.on('connection', (socket) => {

        // Enviar la lista de salas
        socket.on('demanar-sales', () => {
            socket.emit('llista-sales', sales);
        });

        // Crear una sala si no existe
        socket.on('crear-sala', (nom) => {
            if (!sales.includes(nom)) {
                sales.push(nom);
            }
        });

    });

}