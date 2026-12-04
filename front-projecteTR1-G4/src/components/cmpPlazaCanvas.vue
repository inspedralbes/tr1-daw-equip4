<script setup>
import { onBeforeUnmount, onMounted, ref } from "vue";
import Phaser from "phaser";
import { Personatge } from "../phaser/Personatge.js";
import { socket } from "@/services/socket";
import Swal from "sweetalert2";

const contenidorJoc = ref(null);
const mostrarMenuAtajos = ref(false);
const esProfessor = ref(false);

const emit = defineEmits([
    "accio",
    "canvi-aula",
    "aula-denegada",
    "tornar-lobby"
]);
let aulaAnterior = null;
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
    }
});

// Mostrar el menú al mantener Shift
function teclaPulsada(event) {
    const element = event.target;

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

    const x = zona.x + zona.width / 2;
    const y = zona.y + zona.height / 2;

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
        aulaAnterior = destino;

        emit("canvi-aula", destino);
    });
}
const configuracionsMapes = {
    lobby: {
        nomTileset: "sala",
        rutaTileset: "/assets/maps/lobby/tileset_sala.png",
        rutaMapa: "/assets/maps/lobby/sala.json",
        capes: ["Suelo", "Unirse_sala", "Paredes"],
        capaColisions: "Paredes",
        capaInteraccions: "Interacciones",
        colisionsPerObjectes: false,
        escalaPersonatge: 3
    },
    sala: {
        nomTileset: "escuela",
        rutaTileset: "/assets/maps/SalaInstitut/tileset_escuela.png",
        rutaMapa: "/assets/maps/SalaInstitut/escuela.json",
        capes: ["Fondo"],
        capaColisions: "Colisiones",
        capaInteraccions: "Interacciones",
        colisionsPerObjectes: true,
        escalaPersonatge: 1.5
    }
};

const configuracioMapa = configuracionsMapes[propietats.tipusMapa];

if (!configuracioMapa) {
    throw new Error("El tipus de mapa indicat no és vàlid: " + propietats.tipusMapa);
}

const texturesAvatar = {
    noi_pell_clara: "chicoClaro",
    noi_pell_fosca: "chicoOscuro",
    noia_pell_clara: "chicaClara",
    noia_pell_fosca: "chicaOscura",
    profe_barba: "profeBarba",
    profe_polo_blau: "profePoloBlau",
    profe_cabell_gris: "profeCabellGris"
};

function actualitzarJugadors(escena, usuaris) {
    const jo = usuaris.find(u => u.id === socket.id);
    const salaMeva = jo ? jo.sala : null;

    // Saber si el jugador és professor
    esProfessor.value = jo?.rol === "Profesor";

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

function moureAltreJugador(escena, usuari) {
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

function crearEtiqueta(escena, usuari) {
    return escena.add.text(usuari.x, usuari.y, usuari.nombre, {
        fontSize: "40px",
        color: usuari.color,
        backgroundColor: "#333333",
        padding: { x: 12, y: 4 }
    }).setOrigin(0.5);
}

function comprovarAula(escena) {
    const sprite = escena.personatge.sprite;
    const peus = sprite.body.center;

    const zona = escena.zonesAula.find(function (objecte) {
        return peus.x >= objecte.x && peus.x <= objecte.x + objecte.width &&
               peus.y >= objecte.y && peus.y <= objecte.y + objecte.height;
    });

    const aula = zona ? zona.name : null;

    if (aula && propietats.aulesPermeses && !propietats.aulesPermeses.includes(aula)) {
        sprite.body.reset(escena.ultimaPosicioPermesa.x, escena.ultimaPosicioPermesa.y);

        if (escena.time.now - escena.ultimAvisAula > 1500) {
            escena.ultimAvisAula = escena.time.now;
            emit("aula-denegada", aula);
        }
        return;
    }

    escena.ultimaPosicioPermesa = { x: sprite.x, y: sprite.y };

    if (aula !== aulaAnterior) {
        aulaAnterior = aula;
        emit("canvi-aula", aula);
    }
}

function colocarEtiqueta(etiqueta, sprite) {
    etiqueta.setPosition(sprite.x, sprite.y - sprite.displayHeight / 2 - 10);
}

onMounted(function muntarJoc() {
    window.addEventListener("keydown", teclaPulsada);
    window.addEventListener("keyup", teclaSoltada);
    window.addEventListener("blur", perdreFocus);

    jocPhaser = new Phaser.Game({
        type: Phaser.AUTO,
        width: 800,
        height: 455,
        pixelArt: true,
        parent: contenidorJoc.value,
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
                this.load.spritesheet("chicoClaro", "/assets/sprites/chico_claro.png", { frameWidth: 64, frameHeight: 64 });
                this.load.spritesheet("chicoOscuro", "/assets/sprites/chico_oscuro.png", { frameWidth: 64, frameHeight: 64 });
                this.load.spritesheet("chicaClara", "/assets/sprites/chica_clara.png", { frameWidth: 64, frameHeight: 64 });
                this.load.spritesheet("chicaOscura", "/assets/sprites/chica_oscura.png", { frameWidth: 64, frameHeight: 64 });
                this.load.spritesheet("profeBarba", "/assets/sprites/profe_barba.png", { frameWidth: 64, frameHeight: 64 });
                this.load.spritesheet("profePoloBlau", "/assets/sprites/profe_polo_blau.png", { frameWidth: 64, frameHeight: 64 });
                this.load.spritesheet("profeCabellGris", "/assets/sprites/profe_cabell_gris.png", { frameWidth: 64, frameHeight: 64 });
                this.load.image("tilesetSala", configuracioMapa.rutaTileset);
                this.load.tilemapTiledJSON("mapaSala", configuracioMapa.rutaMapa);
            },

            create: function crearEscena() {
                escenaActual = this;

                const mapaSala = this.make.tilemap({ key: "mapaSala" });
                const tilesetSala = mapaSala.addTilesetImage(
                    configuracioMapa.nomTileset,
                    "tilesetSala"
                );

                this.capesBotons = {};
                this.zonesBotons = [];

                configuracioMapa.capes.forEach(function (nomCapa) {
                    const capaMapa = mapaSala.createLayer(nomCapa, tilesetSala, 0, 0);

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
                }

                const zoomMapa = Math.min(
                    this.scale.width / mapaSala.widthInPixels,
                    this.scale.height / mapaSala.heightInPixels
                ) * (propietats.tipusMapa === "sala" ? 2 : 1);

                this.escalaPersonatge = configuracioMapa.escalaPersonatge;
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
                        throw new Error("No s'ha definit cap punt Spawn al mapa de la sala.");
                    }

                    this.zonesAula = objectes.filter(function (objecte) {
                        return objecte.type === "trigger";
                    });

                    this.posicioInicial = {
                        x: puntSpawn.x,
                        y: puntSpawn.y
                    };

                    this.ultimaPosicioPermesa = { ...this.posicioInicial };
                    this.ultimAvisAula = -Infinity;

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

                this.input.keyboard.on("keydown-ENTER", (event) => {
                    const etiqueta = event.target.tagName;

                    if (etiqueta === "INPUT" || etiqueta === "SELECT" || etiqueta === "TEXTAREA" || etiqueta === "BUTTON") return;
                    if (Swal.isVisible()) return;

                    const zona = this.zonesBotons.find((z) => z.dins);
                    if (zona) emit("accio", zona.objecte.name);
                });

                socket.on("llista-usuaris", (usuaris) => actualitzarJugadors(this, usuaris));
                socket.on("usuari-mogut", (usuari) => moureAltreJugador(this, usuari));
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

                if (this.zonesAula) comprovarAula(this);

                colocarEtiqueta(this.etiquetes[socket.id], this.personatge.sprite);

                Object.keys(this.altresJugadors).forEach((id) => {
                    colocarEtiqueta(this.etiquetes[id], this.altresJugadors[id].sprite);
                });

                const sprite = this.personatge.sprite;
                const enMoviment = sprite.body.velocity.x !== 0 || sprite.body.velocity.y !== 0;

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

onBeforeUnmount(function destruirJoc() {
    window.removeEventListener("keydown", teclaPulsada);
    window.removeEventListener("keyup", teclaSoltada);
    window.removeEventListener("blur", perdreFocus);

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
        <div ref="contenidorJoc"></div>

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
    display: inline-block;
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