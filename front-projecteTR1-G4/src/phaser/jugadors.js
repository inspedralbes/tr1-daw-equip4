import { Personatge } from "./Personatge.js";
import { socket } from "@/services/socket";
import { texturesAvatar } from "./configMapes.js";

// Crea mi personaje y el de los demás, y borra los que se han ido
export function actualitzarJugadors(escena, usuaris) {
    // Solo los que están en el mismo sitio que yo (lobby = sala null)
    const jo = usuaris.find(u => u.id === socket.id);
    const salaMeva = jo ? jo.sala : null;
    usuaris = usuaris.filter(u => u.sala === salaMeva);

    usuaris.forEach(function (usuari) {
        const textura = texturesAvatar[usuari.avatar];

        if (usuari.id === socket.id) {
            if (!escena.personatge) {
                const posicioInicial = escena.posicioInicial || usuari;

                escena.personatge = new Personatge(
                    escena,
                    posicioInicial.x,
                    posicioInicial.y,
                    textura,
                    escena.escalaPersonatge
                );

                escena.physics.add.collider(escena.personatge.sprite, escena.capaParedes);

                escena.etiquetes[usuari.id] = crearEtiqueta(escena, {
                    nombre: usuari.nombre,
                    color: usuari.color,
                    x: posicioInicial.x,
                    y: posicioInicial.y
                });

                if (escena.posicioInicial) {
                    escena.cameras.main.startFollow(escena.personatge.sprite, true);

                    // Aviso de mi posición inicial para que los demás me vean en la entrada
                    socket.emit("moure", {
                        x: posicioInicial.x,
                        y: posicioInicial.y,
                        direccio: "avall",
                        enMoviment: false
                    });
                }
            }
        } else if (!escena.altresJugadors[usuari.id]) {
            escena.altresJugadors[usuari.id] = new Personatge(
                escena,
                usuari.x,
                usuari.y,
                textura,
                escena.escalaPersonatge
            );

            escena.etiquetes[usuari.id] = crearEtiqueta(escena, usuari);
        }
    });

    Object.keys(escena.altresJugadors).forEach(function (id) {
        if (!usuaris.some(u => u.id === id)) {
            escena.altresJugadors[id].sprite.destroy();
            escena.etiquetes[id].destroy();
            delete escena.altresJugadors[id];
            delete escena.etiquetes[id];
        }
    });
}

// Mueve a otro jugador y pone su animación
export function moureAltreJugador(escena, usuari) {
    const jugador = escena.altresJugadors[usuari.id];
    if (!jugador) return;

    escena.tweens.killTweensOf(jugador.sprite);
    escena.tweens.add({
        targets: jugador.sprite,
        x: usuari.x,
        y: usuari.y,
        duration: 50
    });

    if (usuari.enMoviment) {
        jugador.sprite.anims.play(jugador.textura + "-caminar-" + usuari.direccio, true);
    } else {
        jugador.sprite.anims.stop();
        jugador.sprite.setFrame(jugador.fotogramesAturats[usuari.direccio]);
    }
}

// Crea el texto con el nombre: fondo gris oscuro y nombre del color del usuario
export function crearEtiqueta(escena, usuari) {
    return escena.add.text(usuari.x, usuari.y, usuari.nombre, {
        fontSize: "40px",
        color: usuari.color,
        backgroundColor: "#333333",
        padding: { x: 12, y: 4 }
    }).setOrigin(0.5);
}

// Pone el nombre encima de la cabeza
export function colocarEtiqueta(etiqueta, sprite) {
    etiqueta.setPosition(sprite.x, sprite.y - sprite.displayHeight / 2 - 10);
}
