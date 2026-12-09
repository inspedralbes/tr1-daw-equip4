// Configuración de cada mapa: qué tileset, qué capas y qué escala usar
export const configuracionsMapes = {
    lobby: {
        nomTileset: "sala",
        rutaTileset: "/assets/maps/lobby/tileset_sala.png",
        rutaMapa: "/assets/maps/lobby/sala.json",
        // "Crear_sala" oculta: ahora las salas son fijas (para volver a mostrarla, añadirla aquí)
        capes: ["Suelo", "Unirse_sala", "Paredes"],
        capaColisions: "Paredes",
        capaInteraccions: "Interacciones",
        colisionsPerObjectes: false,
        escalaPersonatge: 3,
        midaEtiqueta: "18px",
        paddingEtiqueta: { x: 6, y: 2 }
    },
    sala: {
        nomTileset: "escuela",
        rutaTileset: "/assets/maps/SalaInstitut/tileset_escuela.png",
        rutaMapa: "/assets/maps/SalaInstitut/escuela.json",
        capes: ["Fondo"],
        capaColisions: "Colisiones",
        capaInteraccions: "Interacciones",
        colisionsPerObjectes: true,
        escalaPersonatge: 1.5,
        midaEtiqueta: "18px",
        paddingEtiqueta: { x: 6, y: 2 }
    }
};

// Avatar del registro -> textura de Phaser
export const texturesAvatar = {
    noi_pell_clara: "chicoClaro",
    noi_pell_fosca: "chicoOscuro",
    noia_pell_clara: "chicaClara",
    noia_pell_fosca: "chicaOscura",
    profe_barba: "profeBarba",
    profe_polo_blau: "profePoloBlau",
    profe_cabell_gris: "profeCabellGris"
};
