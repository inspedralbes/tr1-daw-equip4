// Carteles con el nombre real del grupo encima de cada aula del mapa de sala.
// Imitan el cartel original del mapa (fondo crema, borde oscuro, esquinas
// redondeadas y letra en negrita) y lo tapan por completo.

// Un poco más grande que el cartel del mapa (149 x 43) para taparlo entero
const AMPLADA_CARTELL = 154;
const ALCADA_CARTELL = 48;
const RADI = 7;
const GRUIX_VORA = 2.5;

const COLOR_VORA = 0x1c1428;
const COLOR_OMBRA = 0xc9b2b4;
const COLOR_FONS = 0xfae1d0;
const COLOR_FONS_PROPIA = 0xffd84d;
const COLOR_OMBRA_PROPIA = 0xd9a92a;

const COLOR_TEXT = "#1b1320";
const COLOR_TANCADA = "#8a8290";

// Pixelify Sans no se lee a este tamaño (el «2» parece un «8»): el canvas
// mide 800 px y la letra queda a ~12 px reales. Tahoma en negrita sí se lee.
const FONT = 'Tahoma, Verdana, "Segoe UI", sans-serif';
const MIDA_FONT = "21px";

// Dibuja el fondo del cartel: borde oscuro, relleno y una franja de sombra abajo
function dibuixarFons(fons, colorFons, colorOmbra) {
    const x = -AMPLADA_CARTELL / 2;
    const y = -ALCADA_CARTELL / 2;

    fons.clear();

    fons.fillStyle(COLOR_VORA, 1);
    fons.fillRoundedRect(x, y, AMPLADA_CARTELL, ALCADA_CARTELL, RADI);

    const xi = x + GRUIX_VORA;
    const yi = y + GRUIX_VORA;
    const ai = AMPLADA_CARTELL - GRUIX_VORA * 2;
    const hi = ALCADA_CARTELL - GRUIX_VORA * 2;

    fons.fillStyle(colorOmbra, 1);
    fons.fillRoundedRect(xi, yi, ai, hi, RADI - 2);

    fons.fillStyle(colorFons, 1);
    fons.fillRoundedRect(xi, yi, ai, hi - 4, RADI - 2);
}

// Crea un cartel por cada zona Aula_ del mapa, encima del cartel original.
// El cartel del mapa está centrado encima de la pizarra de cada aula
// ("Pizarra aula N" en la capa de colisiones); si no la encontramos,
// lo ponemos centrado encima de la zona del aula.
export function crearCartells(escena, mapa, capaColisions) {
    escena.cartellsAula = {};

    if (!escena.zonesAula) return;

    const capa = mapa.getObjectLayer(capaColisions);
    const objectesColisio = capa ? capa.objects : [];

    escena.zonesAula.forEach(function (zona) {
        if (!zona.name.startsWith("Aula_")) return;

        const numero = zona.name.replace("Aula_", "");

        const pizarra = objectesColisio.find(function (objecte) {
            return objecte.name === "Pizarra aula " + numero;
        });

        const x = pizarra
            ? pizarra.x + pizarra.width / 2
            : zona.x + zona.width / 2;

        const y = pizarra
            ? pizarra.y - 23
            : zona.y - 77;

        const fons = escena.add.graphics({ x: x, y: y });
        fons.setDepth(1);
        fons.setVisible(false);

        const text = escena.add.text(x, y - 2, "", {
            fontFamily: FONT,
            fontSize: MIDA_FONT,
            fontStyle: "bold",
            color: COLOR_TEXT,
            align: "center"
        });

        text.setOrigin(0.5, 0.5);
        // La cámara de la sala reduce el mapa (zoom < 1) y el juego no suaviza
        // (pixelArt). Si el texto se pinta a otra escala, se pierden píxeles
        // de las letras; con resolución = zoom queda 1:1 con el canvas.
        text.setResolution(escena.cameras.main.zoom);
        text.setDepth(2);
        text.setVisible(false);

        escena.cartellsAula[zona.name] = { text: text, fons: fons };
    });
}

// En mayúsculas como los carteles del mapa, pero con la letra del ordinal
// en minúscula: '1r DAM' y no '1R DAM', '2n ESO B' y no '2N ESO B'
function textCartell(nom) {
    return nom.toUpperCase().replace(/(\d)([A-Z]+)/g, function (_, numero, lletres) {
        return numero + lletres.toLowerCase();
    });
}

// Pone el nombre de cada aula según lo que envía el servidor en info-sala
export function actualitzarCartells(escena, nomsAules, aulaPropia) {
    if (!escena || !escena.cartellsAula) return;

    const noms = nomsAules || {};

    // En las reuniones no hay nombres de aula: dejamos los carteles del mapa
    const hiHaNoms = Object.keys(noms).some(function (clau) {
        return clau.startsWith("Aula_");
    });

    Object.keys(escena.cartellsAula).forEach(function (aula) {
        const { text, fons } = escena.cartellsAula[aula];

        if (!hiHaNoms) {
            text.setVisible(false);
            fons.setVisible(false);
            return;
        }

        const nom = noms[aula];

        if (!nom) {
            // Aula sin grupo (p. ej. Aula 3 y 4 en FP)
            text.setText("TANCADA");
            text.setColor(COLOR_TANCADA);
            dibuixarFons(fons, COLOR_FONS, COLOR_OMBRA);
        } else if (aula === aulaPropia) {
            text.setText("★ " + textCartell(nom));
            text.setColor(COLOR_TEXT);
            dibuixarFons(fons, COLOR_FONS_PROPIA, COLOR_OMBRA_PROPIA);
        } else {
            text.setText(textCartell(nom));
            text.setColor(COLOR_TEXT);
            dibuixarFons(fons, COLOR_FONS, COLOR_OMBRA);
        }

        text.setVisible(true);
        fons.setVisible(true);
    });
}
