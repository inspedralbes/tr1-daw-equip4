<script setup>
import { ref, onMounted, onUnmounted } from 'vue';
import { socket } from '@/services/socket';

// Qué pizarra abrimos 
const props = defineProps({
    idPizarra: {
        type: String,
        required: true
    }
});

// Avisa al componente padre de que queremos volver al mapa
const emit = defineEmits(['tancar']);

const canvas = ref(null);
const color = ref('#000000');
const grosor = ref(3);

let ctx = null;
let dibujando = false;
let ultimoX = 0;
let ultimoY = 0;

// Cursores de los demás
const cursores = ref({});
let ultimoEnvioCursor = 0;

// Dibuja UN trozo de línea
function dibujarTrazo(trazo) {
    ctx.beginPath();
    ctx.strokeStyle = trazo.color;
    ctx.lineWidth = trazo.grosor;
    ctx.lineCap = 'round';
    ctx.moveTo(trazo.x0, trazo.y0);
    ctx.lineTo(trazo.x1, trazo.y1);
    ctx.stroke();
}

// Limpia la pizarra y dibuja todos los trazos que envía el servidor
function dibujarTodo(trazos) {
    ctx.clearRect(0, 0, canvas.value.width, canvas.value.height);
    trazos.forEach(dibujarTrazo);
}

// ----- RATÓN -----

function empezar(event) {
    dibujando = true;
    ultimoX = event.offsetX;
    ultimoY = event.offsetY;
}

function mover(event) {
    enviarCursor(event.offsetX, event.offsetY);

    if (!dibujando) return;

    const trazo = {
        x0: ultimoX,
        y0: ultimoY,
        x1: event.offsetX,
        y1: event.offsetY,
        color: color.value,
        grosor: grosor.value
    };

    dibujarTrazo(trazo);                  
    socket.emit('pizarra:trazo', trazo);  

    ultimoX = event.offsetX;
    ultimoY = event.offsetY;
}

// Enviamos la posición del ratón como máximo cada 50 ms
function enviarCursor(x, y) {
    const ahora = Date.now();
    if (ahora - ultimoEnvioCursor < 50) return;

    socket.emit('pizarra:cursor', { x, y });
    ultimoEnvioCursor = ahora;
}

// Llega el cursor de otro usuario
function recibirCursor(datos) {
    cursores.value[datos.id] = datos;
}

// Otro usuario ha salido de la pizarra: quitamos su cursor
function eliminarCursor(id) {
    delete cursores.value[id];
}

function parar() {
    dibujando = false;
}

// ----- BOTONES Y TECLAS -----

function borrarLoMio() {
    socket.emit('pizarra:borrar');
}

function tecla(event) {
    if (event.key === 'Escape') {
        emit('tancar');
    }
}

// ----- AL ABRIR Y CERRAR -----

onMounted(() => {
    ctx = canvas.value.getContext('2d');

    socket.on('pizarra:trazo', dibujarTrazo);
    socket.on('pizarra:estado', dibujarTodo);
    socket.on('pizarra:cursor', recibirCursor);
    socket.on('pizarra:cursor-eliminar', eliminarCursor);
    window.addEventListener('keydown', tecla);

    socket.emit('pizarra:entrar', props.idPizarra);
});

onUnmounted(() => {
    socket.emit('pizarra:salir');

    socket.off('pizarra:trazo', dibujarTrazo);
    socket.off('pizarra:estado', dibujarTodo);
    socket.off('pizarra:cursor', recibirCursor);
    socket.off('pizarra:cursor-eliminar', eliminarCursor);
    window.removeEventListener('keydown', tecla);
});
</script>

<template>
    <div class="pizarra">

        <!-- HERRAMIENTAS -->
        <div class="eines">
            <button @click="emit('tancar')">← Tornar al mapa</button>

            <label>
                Color
                <input type="color" v-model="color">
            </label>

            <label>
                Gruix
                <input type="range" min="1" max="20" v-model.number="grosor">
            </label>

            <button @click="borrarLoMio">Esborrar el meu</button>
        </div>

        <!-- LIENZO (mismo tamaño que el mapa) + CURSORES -->
        <div class="zona-dibujo">
        <canvas
            ref="canvas"
            width="800"
            height="455"
            @mousedown="empezar"
            @mousemove="mover"
            @mouseup="parar"
            @mouseleave="parar"
        ></canvas>

        <div
            v-for="(cursor, id) in cursores"
            :key="id"
            class="cursor"
            :style="{ left: cursor.x + 'px', top: cursor.y + 'px', color: cursor.color }"
        >
            <span class="punt"></span>{{ cursor.nombre }}
        </div>
        </div>

    </div>
</template>

<style scoped>
.pizarra {
    display: inline-block;
}

.eines {
    display: flex;
    align-items: center;
    gap: 15px;
    padding: 8px 12px;
    background: #eee2d7;
    border: 4px solid #322c46;
    border-bottom: none;
    font-family: "Courier New", monospace;
    font-weight: bold;
    color: #3b2b2c;
}

.eines label {
    display: flex;
    align-items: center;
    gap: 6px;
}

.eines button {
    background: #8256ce;
    color: white;
    border: 3px solid #322c46;
    padding: 4px 12px;
    font-family: inherit;
    font-weight: bold;
    cursor: pointer;
}

.eines button:hover {
    background: #9266dc;
}

/* Contenedor para poner los cursores encima del canvas */
.zona-dibujo {
    position: relative;
}

.cursor {
    position: absolute;
    pointer-events: none;   /* el cursor no bloquea el ratón al dibujar */
    transform: translate(9px, 9px);
    padding: 3px 8px;
    background: white;
    border: 2px solid currentColor;
    font-family: "Courier New", monospace;
    font-size: 12px;
    font-weight: bold;
    white-space: nowrap;
}

.punt {
    display: inline-block;
    width: 7px;
    height: 7px;
    margin-right: 5px;
    border-radius: 50%;
    background: currentColor;
}

canvas {
    display: block;
    width: 800px;
    height: 455px;
    background: white;
    border: 4px solid #322c46;
    cursor: crosshair;
}
</style>