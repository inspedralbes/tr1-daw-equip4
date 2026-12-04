<script setup>
import { onBeforeUnmount, onMounted, ref } from "vue";
import Phaser from "phaser";
import { Personatge } from "../phaser/Personatge.js";
import { socket } from "@/services/socket";
import Swal from "sweetalert2";

const contenidorJoc = ref(null);
const emit = defineEmits(["accio", "canvi-aula", "aula-denegada"]);
let aulaAnterior = null;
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

const configuracionsMapes = {
    lobby: {
        nomTileset: "sala",
        rutaTileset: "/assets/maps/lobby/tileset_sala.png",
        rutaMapa: "/assets/maps/lobby/sala.json",
        // "Crear_sala" amagada: ara les sales són fixes (per tornar-la a mostrar, afegir-la aquí)
        capes: ["Suelo", "Unirse_sala", "Paredes"],
        capaColisions: "Paredes",
        capaInteraccions: "Interacciones",
        colisionsPerObjectes: false,
        escalaPersonatge: 3,
        // Les etiquetes ara es pinten en píxels de pantalla (no escalades per la càmera)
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
        paddingEtiqueta: { x: 6, y: 2 },
    }
};

const configuracioMapa = configuracionsMapes[propietats.tipusMapa];

if (!configuracioMapa) {
    throw new Error("El tipus de mapa indicat no és vàlid: " + propietats.tipusMapa);
}

// Avatar del registre -> textura de Phaser
const texturesAvatar = {
    noi_pell_clara: "chicoClaro",
    noi_pell_fosca: "chicoOscuro",
    noia_pell_clara: "chicaClara",
    noia_pell_fosca: "chicaOscura",
    profe_barba: "profeBarba",
    profe_polo_blau: "profePoloBlau",
    profe_cabell_gris: "profeCabellGris"
};

// Crea el meu personatge i el dels altres, i esborra els que han marxat
function actualitzarJugadors(escena, usuaris) {
    // Només els que són al mateix lloc que jo (lobby = sala null)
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

                // El personatge és del món (càmera amb zoom); que la càmera
                // d'etiquetes no el torni a pintar.
                escena.cameraEtiquetes.ignore(escena.personatge.sprite);

                escena.etiquetes[usuari.id] = crearEtiqueta(escena, {
                    nombre: usuari.nombre,
                    color: usuari.color,
                    x: posicioInicial.x,
                    y: posicioInicial.y
                });

                colocarEtiqueta(escena, escena.etiquetes[usuari.id], escena.personatge.sprite);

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

            escena.cameraEtiquetes.ignore(escena.altresJugadors[usuari.id].sprite);

            escena.etiquetes[usuari.id] = crearEtiqueta(escena, usuari);
            colocarEtiqueta(escena, escena.etiquetes[usuari.id], escena.altresJugadors[usuari.id].sprite);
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

// Mou un altre jugador i posa la seva animació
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

// Crea el text amb el nom: fons gris fosc i nom del color de l'usuari.
// L'etiqueta viu en una càmera de pantalla (sense zoom), així que el text es
// dibuixa 1:1 en píxels reals i no el reescala la càmera del món.
function crearEtiqueta(escena, usuari) {
    const etiqueta = escena.add.text(0, 0, usuari.nombre, {
        fontSize: configuracioMapa.midaEtiqueta,
        color: usuari.color,
        backgroundColor: "#333333",
        padding: configuracioMapa.paddingEtiqueta
    }).setOrigin(0.5);

    // La càmera principal (amb zoom) no ha de pintar l'etiqueta.
    escena.cameras.main.ignore(etiqueta);

    return etiqueta;
}

// Mira a quina aula és el personatge i avisa quan canvia
function comprovarAula(escena) {
    const sprite = escena.personatge.sprite;
    const peus = sprite.body.center;

    const zona = escena.zonesAula.find(function (objecte) {
        return peus.x >= objecte.x && peus.x <= objecte.x + objecte.width &&
               peus.y >= objecte.y && peus.y <= objecte.y + objecte.height;
    });

    const aula = zona ? zona.name : null;

    // Aula prohibida: el tornem on era just abans i avisem
    if (aula && propietats.aulesPermeses && !propietats.aulesPermeses.includes(aula)) {
        sprite.body.reset(escena.ultimaPosicioPermesa.x, escena.ultimaPosicioPermesa.y);

        // Un avís cada 1,5 s com a molt (si no, sortiria a cada fotograma)
        if (escena.time.now - escena.ultimAvisAula > 1500) {
            escena.ultimAvisAula = escena.time.now;
            emit("aula-denegada", aula);
        }
        return;
    }

    // És un lloc permès: el guardem per si hem de tornar-hi
    escena.ultimaPosicioPermesa = { x: sprite.x, y: sprite.y };

    if (aula !== aulaAnterior) {
        aulaAnterior = aula;
        emit("canvi-aula", aula);
    }
}

// Posa el nom a sobre del cap.
// Converteix la posició del món a píxels de pantalla i l'arrodoneix a enters:
// així l'etiqueta es mou a salts de píxel (rígida) com el personatge i no
// s'interpola ni deixa estela.
function colocarEtiqueta(escena, etiqueta, sprite) {
    if (!etiqueta) return;

    const camera = escena.cameras.main;
    const zoom = camera.zoom;

    const x = (sprite.x - camera.worldView.x) * zoom;
    const y = (sprite.y - camera.worldView.y) * zoom
        - (sprite.displayHeight / 2 + 10) * zoom;

    etiqueta.setPosition(Math.round(x), Math.round(y));
}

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
                if (this.zonesAula) comprovarAula(this);

                // Noms a sobre del cap (el lobby no fa follow, així que també
                // els actualitzem aquí; a la sala ho refina "followupdate").
                actualitzarEtiquetesPantalla(this);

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