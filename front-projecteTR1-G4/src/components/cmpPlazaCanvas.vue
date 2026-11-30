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
                mapaSala.createLayer("Unirse_sala", tilesetSala, 0, 0);
                mapaSala.createLayer("Crear_sala", tilesetSala, 0, 0);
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
                        luz: null,
                        borde: null,
                        indicador: null,
                        tweenLuz: null,
                        tweenIndicador: null,
                        dentro: false
                    },
                    {
                        objeto: this.zonaUnirseSala,
                        color: 0x35baff,
                        colorTexto: "#8cdeff",
                        titulo: "UNIRSE A SALA",
                        luz: null,
                        borde: null,
                        indicador: null,
                        tweenLuz: null,
                        tweenIndicador: null,
                        dentro: false
                    }
                ];

                this.zones.forEach(zona => {
                    const objeto = zona.objeto;
                    const centroX = objeto.x + objeto.width / 2;
                    const centroY = objeto.y + objeto.height / 2;

                    // Luz de fondo.
                    zona.luz = this.add.rectangle(
                        centroX,
                        centroY,
                        objeto.width,
                        objeto.height,
                        zona.color,
    1
                    );

                    zona.luz.setAlpha(0);
                    zona.luz.setDepth(4);

                    // Borde luminoso.
                    zona.borde = this.add.rectangle(
                        centroX,
                        centroY,
                        objeto.width - 8,
                        objeto.height - 8
                    );

                    zona.borde.setStrokeStyle(5, zona.color, 0);
                    zona.borde.setDepth(5);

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

                        zona.tweenLuz = this.tweens.add({
                            targets: zona.luz,
                            alpha: 0.22,
                            duration: 700,
                            yoyo: true,
                            repeat: -1,
                            ease: "Sine.easeInOut"
                        });

                        zona.tweenIndicador = this.tweens.add({
                            targets: zona.indicador,
                            alpha: 1,
                            y: zona.objeto.y - 55,
                            duration: 500,
                            ease: "Back.easeOut"
                        });

                        zona.borde.setStrokeStyle(5, zona.color, 1);
                    }

                    // Sale de la zona.
                    if (!dentro && zona.dentro) {
                        zona.dentro = false;

                        if (zona.tweenLuz) {
                            zona.tweenLuz.stop();
                            zona.tweenLuz = null;
                        }

                        if (zona.tweenIndicador) {
                            zona.tweenIndicador.stop();
                            zona.tweenIndicador = null;
                        }

                        this.tweens.add({
                            targets: [zona.luz, zona.indicador],
                            alpha: 0,
                            duration: 350
                        });

                        zona.borde.setStrokeStyle(5, zona.color, 0);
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

        <div
            v-if="mostrarCrearSala"
            style="
                position: absolute;
                top: 0;
                left: 0;
                width: 100%;
                height: 100%;
                display: flex;
                justify-content: center;
                align-items: center;
                background: rgba(0, 0, 0, 0.65);
                z-index: 10;
            "
        >
            <div style="
                background: #171329;
                color: white;
                padding: 35px;
                border-radius: 15px;
                text-align: center;
                border: 2px solid #b45cff;
                box-shadow: 0 0 25px #b45cff;
            ">
                <h2>Crear sala</h2>
                <p>¿Quieres crear una nueva sala?</p>

                <button
                    @click="mostrarCrearSala = false"
                    style="
                        padding: 10px 25px;
                        border: none;
                        border-radius: 8px;
                        background: #b45cff;
                        color: white;
                        font-weight: bold;
                        cursor: pointer;
                    "
                >
                    Cerrar
                </button>
            </div>
        </div>
    </div>
</template>