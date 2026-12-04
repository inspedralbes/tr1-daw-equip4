<script setup>
import { onBeforeUnmount, onMounted, ref } from "vue";
import Phaser from "phaser";
import { configuracionsMapes } from "../phaser/configMapes.js";
import { actualitzarJugadors, moureAltreJugador, colocarEtiqueta } from "../phaser/jugadors.js";
import { comprovarAula } from "../phaser/aules.js";
import { socket } from "@/services/socket";
import Swal from "sweetalert2";

const contenidorJoc = ref(null);
const emit = defineEmits(["accio", "canvi-aula", "aula-denegada"]);
let jocPhaser = null;

const propietats = defineProps({
    tipusMapa: {
        type: String,
        default: "lobby"
    },
    // Aules on pot entrar (a la sala). null = encara no ho sabem, no es bloqueja res
    aulesPermeses: {
        type: Array,
        default: null
    }
});

const configuracioMapa = configuracionsMapes[propietats.tipusMapa];

if (!configuracioMapa) {
    throw new Error("El tipus de mapa indicat no és vàlid: " + propietats.tipusMapa);
}

onMounted(function muntarJoc() {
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
                const mapaSala = this.make.tilemap({ key: "mapaSala" });
                const tilesetSala = mapaSala.addTilesetImage(
                    configuracioMapa.nomTileset,
                    "tilesetSala"
                );

                this.capesBotons = {};
                this.zonesBotons = [];

                configuracioMapa.capes.forEach(function (nomCapa) {
                    const capaMapa = mapaSala.createLayer(nomCapa, tilesetSala, 0, 0);

                    // Guardem les capes dels botons del lobby per fer-los créixer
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

                    // Zones de les aules (objectes "trigger" del mapa)
                    this.zonesAula = objectes.filter(function (objecte) {
                        return objecte.type === "trigger";
                    });

                    this.posicioInicial = {
                        x: puntSpawn.x,
                        y: puntSpawn.y
                    };

                    // Per tornar enrere si intenta entrar a una aula que no és seva
                    this.ultimaPosicioPermesa = { ...this.posicioInicial };
                    this.ultimAvisAula = -Infinity;
                    this.aulaAnterior = null;   // aula donde estaba (null = pasillo)

                    this.cameras.main.setBounds(
                        0,
                        0,
                        mapaSala.widthInPixels,
                        mapaSala.heightInPixels
                    );
                }

                objectes.forEach(function (objecte) {
                    // Només la zona d'unir-se (crear sala està amagada)
                    if (objecte.name !== "unirse_sala") return;

                    // Zona + capa del botó, per fer-lo créixer quan el personatge hi entra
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

                    // Activamos la zona para que detecte los clics
                    zona.setInteractive();

                    zona.on("pointerdown", function (pointer) {
                        // Només clics fets directament sobre el mapa (no sobre un Swal que el tapa)
                        if (pointer.event.target !== escena.game.canvas) return;
                        if (Swal.isVisible()) return;

                        emit("accio", objecte.name);
                    });
                });

                // ENTER también abre el formulario de la zona donde está el personaje
                this.input.keyboard.on("keydown-ENTER", (event) => {
                    // Si se escribe al chat o hay un diálogo abierto, ENTER no hace nada aquí
                    const etiqueta = event.target.tagName;

                    if (etiqueta === "INPUT" || etiqueta === "SELECT" || etiqueta === "TEXTAREA" || etiqueta === "BUTTON") return;
                    if (Swal.isVisible()) return;

                    const zona = this.zonesBotons.find((z) => z.dins);
                    if (zona) emit("accio", zona.objecte.name);
                });

                // Llista de jugadors i moviment dels altres
                socket.on("llista-usuaris", (usuaris) => actualitzarJugadors(this, usuaris));
                socket.on("usuari-mogut", (usuari) => moureAltreJugador(this, usuari));
                socket.emit("demanar-usuaris");
            },

            // Phaser actualitza el moviment i la direcció del personatge cada fotograma.
            update: function actualitzarEscena(time) {
                if (!this.personatge) return;

                this.personatge.actualitzar();

                // A la sala, mirar a quina aula sóc
                if (this.zonesAula) comprovarAula(this, propietats.aulesPermeses, emit);

                // Noms a sobre del cap
                colocarEtiqueta(this.etiquetes[socket.id], this.personatge.sprite);

                Object.keys(this.altresJugadors).forEach((id) => {
                    colocarEtiqueta(this.etiquetes[id], this.altresJugadors[id].sprite);
                });

                // Envio la posición mientras me muevo, y una vez más cuando me paro
                const sprite = this.personatge.sprite;
                const enMoviment = sprite.body.velocity.x !== 0 || sprite.body.velocity.y !== 0;

                // Envío la posición como máximo cada 50 ms, y siempre cuando me paro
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

                // El botó creix una mica quan el personatge és dins de la seva zona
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
    socket.off("llista-usuaris");
    socket.off("usuari-mogut");

    if (jocPhaser !== null) {
        jocPhaser.destroy(true);
        jocPhaser = null;
    }
});
</script>

<template>
    <div style="position: relative; display: inline-block;">
        <div ref="contenidorJoc"></div>

    </div>
</template>