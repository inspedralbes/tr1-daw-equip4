<script setup>
import { ref, computed, watch, onMounted, onUnmounted } from 'vue';
import { socket } from '@/services/socket';
import { cifrarMensaje, descifrarMensaje } from '@/services/cryptoChat';
import { useClavesStore } from '@/stores/clavesStore';

// Título del chat: "Xat general" en el lobby, el nombre de la sala o del aula en la sala
const props = defineProps({
    titol: { type: String, default: 'Xat general' }
});

const clavesStore = useClavesStore();

let missatges = ref([]);
let texto = ref('');
let usuaris = ref([]);
let inputXat = ref(null);   // el cuadro de texto del chat

// Yo, dentro de la lista de usuarios
let jo = computed(() => usuaris.value.find(u => u.id === socket.id));

// Los que pueden leer lo que escribo (los mismos a los que lo envía el servidor)
let alMateixLloc = computed(() => {
    if (!jo.value) return [];

    if (jo.value.aula) {
        // En un aula: los de mi aula
        return usuaris.value.filter(u => u.sala === jo.value.sala && u.aula === jo.value.aula);
    } else if (jo.value.sala) {
        // En el pasillo: toda mi sala
        return usuaris.value.filter(u => u.sala === jo.value.sala);
    } else {
        // En el lobby: los que no están en ninguna sala
        return usuaris.value.filter(u => u.sala === null);
    }
});

// Si cambio de sitio, empiezo con el chat vacío
watch(() => props.titol, () => {
    missatges.value = [];
});

// Guardamos la lista de usuarios (con sus claves públicas)
function guardarUsuaris(llista) {
    usuaris.value = llista;
}

// Recibir un mensaje cifrado
function rebreMissatge(paquete) {
    const emisor = usuaris.value.find(u => u.id === paquete.emisorId);
    if (!emisor) return;

    const textoDescifrado = descifrarMensaje(
        paquete,
        socket.id,
        clavesStore.clavePrivada,
        emisor.clavePublica
    );

    missatges.value.push({
        nombre: paquete.nombre,
        texto: textoDescifrado ?? '🔒 Missatge no llegible'
    });
}

// Enviar un mensaje cifrado solo para los de mi sitio
function enviarMissatge() {
    if (texto.value.trim() === '') return;

    try {
        const paquete = cifrarMensaje(texto.value, alMateixLloc.value, clavesStore.clavePrivada);
        socket.emit('enviar-missatge', paquete);
        texto.value = '';
        inputXat.value.blur();   // quitamos el cursor del chat para poder movernos
    } catch (error) {
        console.error('Error al cifrar el mensaje:', error);
    }
}

onMounted(() => {
    if (!socket.connected) {
        socket.connect();
    }
    socket.on('nou-missatge', rebreMissatge);
    socket.on('llista-usuaris', guardarUsuaris);
    socket.emit('demanar-usuaris');
});

onUnmounted(() => {
    socket.off('nou-missatge', rebreMissatge);
    socket.off('llista-usuaris', guardarUsuaris);
});
</script>

<template>
    <div class="xat">
        <h3>{{ titol }}</h3>
        <p class="gent">🔒 {{ alMateixLloc.length }} persones poden llegir aquest xat</p>

        <div class="missatges">
            <p v-for="(m, index) in missatges" :key="index">
                <strong>{{ m.nombre }}:</strong> {{ m.texto }}
            </p>
        </div>

        <form @submit.prevent="enviarMissatge">
            <input ref="inputXat" v-model="texto" placeholder="Escriu un missatge...">
            <button type="submit">Enviar</button>
        </form>
    </div>
</template>

<style scoped>
.xat {
    width: 300px;
    border: 2px solid #6475d9;
    border-radius: 10px;
    padding: 10px;
}

.gent {
    margin: 0 0 8px;
    font-size: 12px;
    color: #888;
}

.missatges {
    height: 250px;
    overflow-y: auto;
}
</style>