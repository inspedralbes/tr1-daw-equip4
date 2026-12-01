// Lista de salas creadas (en memoria)
let sales = [];

export function configurarSales(io) {

    io.on('connection', (socket) => {

        // Enviar la lista de salas a quien la pida
        socket.on('demanar-sales', () => {
            socket.emit('llista-sales', sales);
        });

        // Crear una sala nueva
        socket.on('crear-sala', (nom) => {
            if (!nom || nom.trim() === '') return;

            // No dejamos crear dos salas con el mismo nombre
            if (sales.some(s => s.nom === nom.trim())) {
                socket.emit('error-sala', 'Ja existeix una sala amb aquest nom');
                return;
            }

            const sala = { nom: nom.trim() };
            sales.push(sala);
            socket.emit('sala-creada', sala);
        });

    });

}