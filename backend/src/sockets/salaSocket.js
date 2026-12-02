// Nombres de las salas creadas
let sales = [];

export function configurarSales(io) {

    io.on('connection', (socket) => {

        // Enviar todas las salas
        socket.on('demanar-sales', () => {
            const listaSales = sales.map(sala => ({
                nombre: sala.nombre,
                privada: sala.privada
            }));

            socket.emit('llista-sales', listaSales);
        });

        // Crear una sala
        socket.on('crear-sala', (datos) => {

            const existe = sales.some(sala => sala.nombre === datos.nombre);

            if (existe) {
                socket.emit('resultado-sala', {
                    correcto: false,
                    mensaje: 'Ya existe una sala con ese nombre'
                });
                return;
            }

            if (datos.privada && !datos.codigo) {
                socket.emit('resultado-sala', {
                    correcto: false,
                    mensaje: 'Debes introducir un código'
                });
                return;
            }

            sales.push({
                nombre: datos.nombre,
                privada: datos.privada,
                codigo: datos.privada ? datos.codigo : ''
            });

            socket.emit('resultado-sala', {
                correcto: true,
                nombre: datos.nombre
            });
        });

        // Unirse a una sala
        socket.on('unirse-sala', (datos) => {

            const sala = sales.find(sala => sala.nombre === datos.nombre);

            if (!sala || (sala.privada && sala.codigo !== datos.codigo)) {
                socket.emit('resultado-sala', {
                    correcto: false,
                    mensaje: 'El código es incorrecto o la sala no existe'
                });
                return;
            }

            socket.emit('resultado-sala', {
                correcto: true,
                nombre: sala.nombre
            });
        });

    });
}