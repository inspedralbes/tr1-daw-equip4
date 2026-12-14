<script setup>
import { onBeforeUnmount, onMounted, ref, watch } from "vue";
import Phaser from "phaser";
import { configuracionsMapes } from "../phaser/configMapes.js";
import {
    actualitzarJugadors,
    moureAltreJugador,
    colocarEtiqueta
} from "../phaser/jugadors.js";
import { comprovarAula, posicioLliure } from "../phaser/aules.js";
import { crearCartells, actualitzarCartells } from "../phaser/cartellsAula.js";
import { socket } from "@/services/socket";
import Swal from "sweetalert2";

const contenidorJoc = ref(null);
const canvasJoc = ref(null);
const mostrarMenuAtajos = ref(false);
const esProfessor = ref(false);

const emit = defineEmits([
    "accio",
    "canvi-aula",
    "aula-denegada",
    "tornar-lobby"
]);

let jocPhaser = null;
let escenaActual = null;

const propietats = defineProps({
    tipusMapa: {
        type: String,
        default: "lobby"
    },
    aulesPermeses: {
        type: Array,
        default: null
    },
    aulaPropia: {
        type: String,
        default: null
    },
    nomsAules: {
        type: Object,
        default: () => ({})
    }
});

const configuracioMapa = configuracionsMapes[propietats.tipusMapa];

if (!configuracioMapa) {
    throw new Error("El tipus de mapa indicat no és vàlid: " + propietats.tipusMapa);
}

// ¿El elemento es un campo donde se escribe (chat, formularios...)?
function esCampText(element) {
    if (!element) return false;

    return element.tagName === "INPUT" ||
        element.tagName === "TEXTAREA" ||
        element.tagName === "SELECT" ||
        element.isContentEditable;
}

// Activa o desactiva el teclado de Phaser (mientras se escribe en el chat,
// las teclas no deben mover el avatar ni ser capturadas por el juego)
function activarTecladoJoc(actiu) {
    const teclat = escenaActual?.input?.keyboard;
    if (!teclat) return;

    teclat.enabled = actiu;

    if (actiu) {
        teclat.enableGlobalCapture();
    } else {
        teclat.disableGlobalCapture();
    }

    teclat.resetKeys();
}

function focusEntrat(event) {
    if (esCampText(event.target)) activarTecladoJoc(false);
}

function focusSortit(event) {
    // Si el foco pasa a otro campo de texto, el teclado sigue desactivado
    if (esCampText(event.target) && !esCampText(event.relatedTarget)) {
        activarTecladoJoc(true);
    }
}

// Phaser cancela el mousedown del canvas y el input no pierde el foco:
// al clicar en el mapa lo quitamos nosotros
function clicCanvas() {
    if (esCampText(document.activeElement)) {
        document.activeElement.blur();
    }
}

// Al volver a la ventana (p. ej. después de un aviso), ninguna tecla
// se queda "pegada"
function recuperarFocus() {
    escenaActual?.input?.keyboard?.resetKeys();
}

// Mostrar el menú al mantener Shift
function teclaPulsada(event) {
    const element = event.target;

    // Esc quita el cursor del chat para volver a moverse
    if (event.key === "Escape" && esCampText(element)) {
        element.blur();
        return;
    }

    if (
        event.key === "Shift" &&
        element.tagName !== "INPUT" &&
        element.tagName !== "TEXTAREA" &&
        element.tagName !== "SELECT"
    ) {
        mostrarMenuAtajos.value = true;
    }

    usarAtajo(event);
}

// Ocultar el menú al soltar Shift
function teclaSoltada(event) {
    if (event.key === "Shift") {
        mostrarMenuAtajos.value = false;
    }
}

function perdreFocus() {
    mostrarMenuAtajos.value = false;
    escenaActual?.input?.keyboard?.resetKeys();
}

function usarAtajo(event) {
    if (!event.shiftKey || event.repeat) return;

    const tecla = event.key.toLowerCase();

    if (propietats.tipusMapa !== "sala") return;

    if (["q", "w", "e", "r"].includes(tecla)) {
        event.preventDefault();
    }

    // Shift + Q: volver al lobby
    if (tecla === "q") {
        socket.emit("teletransportar", { destino: "lobby" }, (respuesta) => {
            if (respuesta?.correcto) {
                emit("tornar-lobby");
            }
        });
        return;
    }

    let destino = null;

    // Shift + W: ir a mi aula
    if (tecla === "w") {
        destino = propietats.aulaPropia;
    }

    // Shift + E: zona de descanso
    if (tecla === "e") {
        destino = "Descanso";
    }

    // Shift + R: sala de profesores
    if (tecla === "r" && esProfessor.value) {
        destino = "Profesores";
    }

    if (!destino || !escenaActual || !escenaActual.personatge) return;

    teletransportarAula(destino);
}

function teletransportarAula(destino) {
    const zona = escenaActual.zonesAula.find(function (objecte) {
        return objecte.name === destino;
    });

    if (!zona) {
        console.warn("No se encontró la zona:", destino);
        return;
    }

    // El centro de algunas zonas cae dentro de una mesa: buscamos un punto libre
    const { x, y } = posicioLliure(escenaActual, zona);

    socket.emit("teletransportar", {
        destino: destino,
        x: x,
        y: y
    }, (respuesta) => {
        if (!respuesta?.correcto) {
            emit("aula-denegada", destino);
            return;
        }

        const sprite = escenaActual.personatge.sprite;
        sprite.body.reset(x, y);

        escenaActual.ultimaPosicioPermesa = { x: x, y: y };
        escenaActual.aulaAnterior = destino;

        emit("canvi-aula", destino);
    });
}

// Actualitza les etiquetes en píxels de pantalla.
// Reposiciona totes les etiquetes en píxels de pantalla
function actualitzarEtiquetesPantalla(escena) {
    if (escena.personatge) {
        colocarEtiqueta(escena, escena.etiquetes[socket.id], escena.personatge.sprite);
    }

    Object.keys(escena.altresJugadors).forEach(function (id) {
        colocarEtiqueta(escena, escena.etiquetes[id], escena.altresJugadors[id].sprite);
    });
}

onMounted(function muntarJoc() {
    window.addEventListener("keydown", teclaPulsada);
    window.addEventListener("keyup", teclaSoltada);
    window.addEventListener("blur", perdreFocus);
    window.addEventListener("focus", recuperarFocus);
    document.addEventListener("focusin", focusEntrat);
    document.addEventListener("focusout", focusSortit);
    canvasJoc.value.addEventListener("pointerdown", clicCanvas);

    jocPhaser = new Phaser.Game({
        type: Phaser.CANVAS,
        width: 800,
        height: 455,
        pixelArt: true,
        parent: contenidorJoc.value,
        canvas: canvasJoc.value,
        physics: {
            default: "arcade",
            arcade: {
                gravity: { y: 0 },
                fps: 60,
                debug: false
            }
        },
        scene: {
            preload: function carregarRecursos() {
                this.load.spritesheet("chicoClaro", "/assets/sprites/chico_claro.png", {
                    frameWidth: 64,
                    frameHeight: 64
                });
                this.load.spritesheet("chicoOscuro", "/assets/sprites/chico_oscuro.png", {
                    frameWidth: 64,
                    frameHeight: 64
                });
                this.load.spritesheet("chicaClara", "/assets/sprites/chica_clara.png", {
                    frameWidth: 64,
                    frameHeight: 64
                });
                this.load.spritesheet("chicaOscura", "/assets/sprites/chica_oscura.png", {
                    frameWidth: 64,
                    frameHeight: 64
                });
                this.load.spritesheet("profeBarba", "/assets/sprites/profe_barba.png", {
                    frameWidth: 64,
                    frameHeight: 64
                });
                this.load.spritesheet("profePoloBlau", "/assets/sprites/profe_polo_blau.png", {
                    frameWidth: 64,
                    frameHeight: 64
                });
                this.load.spritesheet("profeCabellGris", "/assets/sprites/profe_cabell_gris.png", {
                    frameWidth: 64,
                    frameHeight: 64
                });

                this.load.image("tilesetSala", configuracioMapa.rutaTileset);
                this.load.tilemapTiledJSON("mapaSala", configuracioMapa.rutaMapa);
            },

            create: function crearEscena() {
                escenaActual = this;

                // Si ya se estaba escribiendo en el chat, el juego empieza sin teclado
                if (esCampText(document.activeElement)) activarTecladoJoc(false);

                const mapaSala = this.make.tilemap({ key: "mapaSala" });

                const tilesetSala = mapaSala.addTilesetImage(
                    configuracioMapa.nomTileset,
                    "tilesetSala"
                );

                this.capesBotons = {};
                this.zonesBotons = [];

                configuracioMapa.capes.forEach(function (nomCapa) {
                    const capaMapa = mapaSala.createLayer(
                        nomCapa,
                        tilesetSala,
                        0,
                        0
                    );

                    if (nomCapa === "Crear_sala" || nomCapa === "Unirse_sala") {
                        this.capesBotons[nomCapa.toLowerCase()] = capaMapa;
                    }

                    if (nomCapa === configuracioMapa.capaColisions) {
                        capaMapa.setCollisionByExclusion([-1]);
                        this.capaParedes = capaMapa;
                    }
                }, this);

                if (configuracioMapa.colisionsPerObjectes) {
                    const grupColisions = this.physics.add.staticGroup();

                    const objectesColisio = mapaSala
                        .getObjectLayer(configuracioMapa.capaColisions)
                        .objects;

                    const escena = this;

                    objectesColisio.forEach(function (objecte) {
                        const obstacle = escena.add.rectangle(
                            objecte.x + objecte.width / 2,
                            objecte.y + objecte.height / 2,
                            objecte.width,
                            objecte.height
                        );

                        obstacle.setVisible(false);
                        grupColisions.add(obstacle);
                    });

                    this.capaParedes = grupColisions;
                    this.obstaclesColisio = objectesColisio;
                }

                const zoomMapa = Math.min(
                    this.scale.width / mapaSala.widthInPixels,
                    this.scale.height / mapaSala.heightInPixels
                ) * (propietats.tipusMapa === "sala" ? 2 : 1);

                this.escalaPersonatge = configuracioMapa.escalaPersonatge;
                this.configuracioMapa = configuracioMapa;
                this.cameras.main.setZoom(zoomMapa);

                this.cameras.main.centerOn(
                    mapaSala.widthInPixels / 2,
                    mapaSala.heightInPixels / 2
                );

                this.personatge = null;

                this.teclaShift = this.input.keyboard.addKey(
                    Phaser.Input.Keyboard.KeyCodes.SHIFT
                );

                this.altresJugadors = {};
                this.etiquetes = {};
                this.estavaEnMoviment = false;
                this.ultimEnviament = 0;

                const objectes = mapaSala
                    .getObjectLayer(configuracioMapa.capaInteraccions)
                    .objects;

                const escena = this;

                if (propietats.tipusMapa === "sala") {
                    const puntSpawn = objectes.find(function (objecte) {
                        return objecte.name === "Spawn";
                    });

                    if (!puntSpawn) {
                        throw new Error(
                            "No s'ha definit cap punt Spawn al mapa de la sala."
                        );
                    }

                    this.zonesAula = objectes.filter(function (objecte) {
                        return objecte.type === "trigger";
                    });

                    this.posicioInicial = {
                        x: puntSpawn.x,
                        y: puntSpawn.y
                    };

                    // Carteles con el nombre real del grupo de cada aula
                    crearCartells(this, mapaSala, configuracioMapa.capaColisions);
                    actualitzarCartells(this, propietats.nomsAules, propietats.aulaPropia);

                    this.ultimaPosicioPermesa = { ...this.posicioInicial };
                    this.ultimAvisAula = -Infinity;
                    this.aulaAnterior = null;

                    this.cameras.main.setBounds(
                        0,
                        0,
                        mapaSala.widthInPixels,
                        mapaSala.heightInPixels
                    );
                }

                objectes.forEach(function (objecte) {
                    if (objecte.name !== "unirse_sala") return;

                    escena.zonesBotons.push({
                        objecte: objecte,
                        capa: escena.capesBotons[objecte.name],
                        tween: null,
                        dins: false
                    });

                    const zona = escena.add.zone(
                        objecte.x + objecte.width / 2,
                        objecte.y + objecte.height / 2,
                        objecte.width,
                        objecte.height
                    );

                    zona.setInteractive();

                    zona.on("pointerdown", function (pointer) {
                        if (pointer.event.target !== escena.game.canvas) return;
                        if (Swal.isVisible()) return;

                        emit("accio", objecte.name);
                    });
                });

                // Càmera exclusiva per als noms: sense zoom i sense scroll, així
                // el text es pinta 1:1 en píxels de pantalla i es pot arrodonir.
                this.cameraEtiquetes = this.cameras.add(
                    0,
                    0,
                    this.scale.width,
                    this.scale.height
                );
                this.cameraEtiquetes.setName("etiquetes");
                this.cameraEtiquetes.setZoom(1);

                // Aquesta càmera no ha de pintar res del món (mapa, objectes...).
                this.cameraEtiquetes.ignore(this.children.list.slice());

                // La càmera calcula la seva posició definitiva just abans de
                // pintar. Reposicionem les etiquetes en aquell moment perquè
                // no vagin un fotograma endarrerides respecte del personatge.
                this.cameras.main.on("followupdate", () => {
                    actualitzarEtiquetesPantalla(this);
                });

                this.input.keyboard.on("keydown-ENTER", (event) => {
                    const etiqueta = event.target.tagName;

                    if (
                        etiqueta === "INPUT" ||
                        etiqueta === "SELECT" ||
                        etiqueta === "TEXTAREA" ||
                        etiqueta === "BUTTON"
                    ) return;

                    if (Swal.isVisible()) return;

                    const zona = this.zonesBotons.find((z) => z.dins);

                    if (zona) emit("accio", zona.objecte.name);
                });

                socket.on("llista-usuaris", (usuaris) => {
                    const jo = usuaris.find((usuari) => usuari.id === socket.id);
                    esProfessor.value = jo?.rol === "Profesor";
                    actualitzarJugadors(this, usuaris);
                });

                socket.on("usuari-mogut", (usuari) => {
                    moureAltreJugador(this, usuari);
                });

                socket.emit("demanar-usuaris");
            },

            update: function actualitzarEscena(time) {
                if (!this.personatge) return;

                if (this.teclaShift.isDown) {
                    this.personatge.sprite.setVelocity(0, 0);
                    this.personatge.sprite.anims.stop();
                } else {
                    this.personatge.actualitzar();
                }

                if (this.zonesAula) {
                    comprovarAula(this, propietats.aulesPermeses, emit);
                }

                // Noms a sobre del cap (el lobby no fa follow, així que també
                // els actualitzem aquí; a la sala ho refina "followupdate").
                actualitzarEtiquetesPantalla(this);

                const sprite = this.personatge.sprite;

                const enMoviment =
                    sprite.body.velocity.x !== 0 ||
                    sprite.body.velocity.y !== 0;

                const hanPassat50ms = time - this.ultimEnviament >= 50;
                const mAcaboDeParar = !enMoviment && this.estavaEnMoviment;

                if ((enMoviment && hanPassat50ms) || mAcaboDeParar) {
                    socket.emit("moure", {
                        x: sprite.x,
                        y: sprite.y,
                        direccio: this.personatge.direccioActual,
                        enMoviment: enMoviment
                    });

                    this.ultimEnviament = time;
                }

                this.estavaEnMoviment = enMoviment;

                const peuX = sprite.body.center.x;
                const peuY = sprite.body.center.y;

                this.zonesBotons.forEach((zona) => {
                    const objecte = zona.objecte;

                    const dins =
                        peuX >= objecte.x &&
                        peuX <= objecte.x + objecte.width &&
                        peuY >= objecte.y &&
                        peuY <= objecte.y + objecte.height;

                    if (dins === zona.dins) return;

                    zona.dins = dins;

                    const escala = dins ? 1.15 : 1;

                    if (zona.tween) zona.tween.stop();

                    zona.tween = this.tweens.add({
                        targets: zona.capa,
                        scaleX: escala,
                        scaleY: escala,
                        x: (objecte.x + objecte.width / 2) * (1 - escala),
                        y: (objecte.y + objecte.height / 2) * (1 - escala),
                        duration: dins ? 150 : 200,
                        ease: dins ? "Back.easeOut" : "Linear"
                    });
                });
            }
        }
    });
});

// Cuando llega info-sala (o cambia), actualizamos los carteles de las aulas
watch(
    () => [propietats.nomsAules, propietats.aulaPropia],
    function () {
        actualitzarCartells(escenaActual, propietats.nomsAules, propietats.aulaPropia);
    },
    { deep: true }
);

onBeforeUnmount(function destruirJoc() {
    window.removeEventListener("keydown", teclaPulsada);
    window.removeEventListener("keyup", teclaSoltada);
    window.removeEventListener("blur", perdreFocus);
    window.removeEventListener("focus", recuperarFocus);
    document.removeEventListener("focusin", focusEntrat);
    document.removeEventListener("focusout", focusSortit);
    canvasJoc.value?.removeEventListener("pointerdown", clicCanvas);

    socket.off("llista-usuaris");
    socket.off("usuari-mogut");

    if (jocPhaser !== null) {
        jocPhaser.destroy(true);
        jocPhaser = null;
    }
});
</script>

<template>
    <div class="contenidor-joc">
        <div ref="contenidorJoc">
            <canvas ref="canvasJoc" width="800" height="455"></canvas>
        </div>

        <div v-if="mostrarMenuAtajos" class="menu-atajos">
            <h3>ATAJOS</h3>

            <div class="atajo">
                <span>Q</span>
                <p>Volver al lobby</p>
            </div>

            <div v-if="!esProfessor" class="atajo">
                <span>W</span>
                <p>Mi aula</p>
            </div>

            <div class="atajo">
                <span>E</span>
                <p>Zona de descanso</p>
            </div>

            <div v-if="esProfessor" class="atajo">
                <span>R</span>
                <p>Sala de profesores</p>
            </div>
        </div>
    </div>
</template>

<style scoped>
.contenidor-joc {
    position: relative;
    display: block;
    width: 100%;
}

.contenidor-joc canvas {
    display: block;
    width: 100%;
    max-width: 100%;
    height: auto;
    image-rendering: pixelated;
}

.menu-atajos {
    position: absolute;
    top: 12px;
    right: 12px;
    z-index: 10;
    width: 190px;
    padding: 12px;
    background: rgba(25, 25, 35, 0.95);
    color: white;
    border: 1px solid #777;
    border-radius: 10px;
    box-shadow: 0 3px 10px rgba(0, 0, 0, 0.4);
}

.menu-atajos h3 {
    margin: 0 0 10px;
    text-align: center;
    font-size: 16px;
}

.atajo {
    display: flex;
    align-items: center;
    gap: 10px;
    margin-top: 7px;
}

.atajo span {
    display: flex;
    align-items: center;
    justify-content: center;
    width: 28px;
    height: 28px;
    background: #444;
    border: 1px solid #aaa;
    border-radius: 5px;
    font-weight: bold;
}

.atajo p {
    margin: 0;
    font-size: 13px;
}
</style>