<script setup>
import { onBeforeUnmount, onMounted, ref } from "vue";
import Phaser from "phaser";
import { Personatge } from "../phaser/Personatge.js";

const contenidorJoc = ref(null);
const mostrarCrearSala = ref(false);
let jocPhaser = null;

onMounted(function muntarJoc() {
    jocPhaser = new Phaser.Game({
        type: Phaser.AUTO,
        width: 800,
        height: 600,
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
                this.load.spritesheet(
                    "chicoClaro",
                    "/assets/sprites/chico_claro.png",
                    { frameWidth: 64, frameHeight: 64 }
                );
                this.load.spritesheet(
                    "chicoOscuro",
                    "/assets/sprites/chico_oscuro.png",
                    { frameWidth: 64, frameHeight: 64 }
                );
                this.load.spritesheet(
                    "chicaClara",
                    "/assets/sprites/chica_clara.png",
                    { frameWidth: 64, frameHeight: 64 }
                );
                this.load.spritesheet(
                    "chicaOscura",
                    "/assets/sprites/chica_oscura.png",
                    { frameWidth: 64, frameHeight: 64 }
                );

                this.load.image("tilesetSala", "/assets/maps/tileset_sala.png");
                this.load.tilemapTiledJSON("mapaSala", "/assets/maps/sala.json");
            },

            create: function crearEscena() {
                const mapaSala = this.make.tilemap({ key: "mapaSala" });
                const tilesetSala = mapaSala.addTilesetImage("sala", "tilesetSala");

                mapaSala.createLayer("Suelo", tilesetSala, 0, 0);
                const capaUnirse = mapaSala.createLayer("Unirse_sala", tilesetSala, 0, 0);
                const capaCrear = mapaSala.createLayer("Crear_sala", tilesetSala, 0, 0);
                mapaSala.createLayer("Paredes", tilesetSala, 0, 0);

                const objetos = mapaSala.getObjectLayer("Interacciones").objects;

                this.zonaCrearSala = objetos.find(
                    objeto => objeto.name === "crear_sala"
                );

                this.zonaUnirseSala = objetos.find(
                    objeto => objeto.name === "unirse_sala"
                );

                const zoomMapa = Math.min(
                    this.scale.width / mapaSala.widthInPixels,
                    this.scale.height / mapaSala.heightInPixels
                );

                this.cameras.main.setZoom(zoomMapa);
                this.cameras.main.centerOn(
                    mapaSala.widthInPixels / 2,
                    mapaSala.heightInPixels / 2
                );

                this.personatge = new Personatge(this, 200, 150, "chicoClaro");
                this.personatge.sprite.setDepth(10);

                // Configuración visual de las zonas.
                this.zones = [
                    {
                        objeto: this.zonaCrearSala,
                        color: 0xb45cff,
                        colorTexto: "#d9a8ff",
                        titulo: "CREAR SALA",
                        capa: capaCrear,
                        indicador: null,
                        tweenCapa: null,
                        tweenIndicador: null,
                        tweenSalida: null,
                        dentro: false
                    },
                    {
                        objeto: this.zonaUnirseSala,
                        color: 0x35baff,
                        colorTexto: "#8cdeff",
                        titulo: "UNIRSE A SALA",
                        capa: capaUnirse,
                        indicador: null,
                        tweenCapa: null,
                        tweenIndicador: null,
                        tweenSalida: null,
                        dentro: false
                    }
                ];

                this.zones.forEach(zona => {
                    const objeto = zona.objeto;
                    const centroX = objeto.x + objeto.width / 2;
                    const centroY = objeto.y + objeto.height / 2;

                    // Indicador flotante.
                    zona.indicador = this.add.text(
                        centroX,
                        objeto.y - 35,
                        "▲  " + zona.titulo + "  ▲\nPULSA ENTER",
                        {
                            fontFamily: "Arial",
                            fontSize: "20px",
                            fontStyle: "bold",
                            color: "#ffffff",
                            align: "center",
                            backgroundColor: "#171329",
                            padding: {
                                x: 14,
                                y: 10
                            },
                            stroke: zona.colorTexto,
                            strokeThickness: 2
                        }
                    );

                    zona.indicador.setOrigin(0.5);
                    zona.indicador.setDepth(20);
                    zona.indicador.setAlpha(0);
                });
            },

            update: function actualitzarEscena() {
                // Conservamos el movimiento original.
                this.personatge.actualitzar();

                const personaje = this.personatge.sprite;

                this.zones.forEach(zona => {
                    const objeto = zona.objeto;

                    const dentro =
                        personaje.x >= objeto.x &&
                        personaje.x <= objeto.x + objeto.width &&
                        personaje.y >= objeto.y &&
                        personaje.y <= objeto.y + objeto.height;

                    // Entra en la zona.
                    if (dentro && !zona.dentro) {
                        zona.dentro = true;

                        if (zona.tweenSalida) {
                            zona.tweenSalida.stop();
                            zona.tweenSalida = null;
                        }

                        // El botón crece un poco desde el centro de su zona.
                        const escala = 1.06;
                        if (zona.tweenCapa) zona.tweenCapa.stop();
                        zona.tweenCapa = this.tweens.add({
                            targets: zona.capa,
                            scaleX: escala,
                            scaleY: escala,
                            x: (objeto.x + objeto.width / 2) * (1 - escala),
                            y: (objeto.y + objeto.height / 2) * (1 - escala),
                            duration: 150,
                            ease: "Back.easeOut"
                        });

                        zona.tweenIndicador = this.tweens.add({
                            targets: zona.indicador,
                            alpha: 1,
                            y: zona.objeto.y - 55,
                            duration: 500,
                            ease: "Back.easeOut"
                        });
                    }

                    // Sale de la zona.
                    if (!dentro && zona.dentro) {
                        zona.dentro = false;

                        if (zona.tweenCapa) zona.tweenCapa.stop();
                        zona.tweenCapa = this.tweens.add({
                            targets: zona.capa,
                            scaleX: 1,
                            scaleY: 1,
                            x: 0,
                            y: 0,
                            duration: 200
                        });

                        if (zona.tweenIndicador) {
                            zona.tweenIndicador.stop();
                            zona.tweenIndicador = null;
                        }

                        zona.tweenSalida = this.tweens.add({
                            targets: zona.indicador,
                            alpha: 0,
                            duration: 350
                        });
                    }
                });

                // Abrir el formulario al pulsar ENTER en Crear sala.
                const zona = this.zonaCrearSala;

                const dentroCrearSala =
                    personaje.x >= zona.x &&
                    personaje.x <= zona.x + zona.width &&
                    personaje.y >= zona.y &&
                    personaje.y <= zona.y + zona.height;

                if (
                    dentroCrearSala &&
                    Phaser.Input.Keyboard.JustDown(this.personatge.teclaEnter)
                ) {
                    mostrarCrearSala.value = true;
                }
            }
        }
    });
});

onBeforeUnmount(function destruirJoc() {
    if (jocPhaser !== null) {
        jocPhaser.destroy(true);
        jocPhaser = null;
    }
});
</script>

<template>
    <div style="position: relative; display: inline-block;">
        <div ref="contenidorJoc"></div>

        <div v-if="mostrarCrearSala" class="modal-fons">
            <div class="modal">
                <h2>Crear sala</h2>
                <p>¿Quieres crear una nueva sala?</p>
                <button @click="mostrarCrearSala = false">Cerrar</button>
            </div>
        </div>
    </div>
</template>

<style scoped>
.modal-fons {
    position: absolute;
    top: 0;
    left: 0;
    width: 100%;
    height: 100%;
    display: flex;
    justify-content: center;
    align-items: center;
    background: rgba(0, 0, 0, 0.6);
    z-index: 10;
}

.modal {
    background: #eee2d7;
    color: #3b2b2c;
    border: 4px solid #322c46;
    padding: 24px 36px;
    text-align: center;
    font-family: "Courier New", monospace;
}

.modal h2 {
    margin: 0 0 12px;
    font-size: 22px;
    text-transform: uppercase;
}

.modal p {
    margin: 0 0 20px;
}

.modal button {
    background: #8256ce;
    color: #ffffff;
    border: 3px solid #322c46;
    padding: 8px 24px;
    font-family: inherit;
    font-weight: bold;
    cursor: pointer;
}

.modal button:hover {
    background: #9266dc;
}
</style>