<script setup>
import { ref, onMounted, onUnmounted } from 'vue';
import { socket } from '@/services/socket';
import { cifrarMensaje, descifrarMensaje } from '@/services/cryptoChat';   
import { useClavesStore } from '@/stores/clavesStore';                     

const clavesStore = useClavesStore();                                      

let missatges = ref([]);
let texto = ref('');
let usuaris = ref([]);                                                     

//guardamos la lista de usuarios (con sus claves públicas)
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

// Enviar un mensaje cifrado
function enviarMissatge() {
    if (texto.value.trim() === '') return;

    try {
        const paquete = cifrarMensaje(texto.value, usuaris.value, clavesStore.clavePrivada);
        socket.emit('enviar-missatge', paquete);
        texto.value = '';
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
        <h3>Xat general</h3>

        <div class="missatges">
            <p v-for="(m, index) in missatges" :key="index">
                <strong>{{ m.nombre }}:</strong> {{ m.texto }}
            </p>
        </div>

        <form @submit.prevent="enviarMissatge">
            <input v-model="texto" placeholder="Escriu un missatge...">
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

.missatges {
    height: 250px;
    overflow-y: auto;
}
</style>