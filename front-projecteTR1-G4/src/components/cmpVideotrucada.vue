<script setup>
import { shallowRef, watch, onUnmounted } from 'vue';
import SimplePeer from 'simple-peer/simplepeer.min.js';
import { socket } from '@/services/socket';
import { useDispositivosStore } from '@/stores/dispositivosStore';

// La sala y el aula donde estoy (los pasa SalaView)
const props = defineProps({
    sala: String,
    aula: String
});

const dispositivos = useDispositivosStore();

let videos = shallowRef([]);   // vídeos de los demás
let peers = {};                // una conexión por usuario

// Crear la conexión con otro usuario
function crearPeer(id, iniciador) {
    const peer = new SimplePeer({
        initiator: iniciador,
        stream: dispositivos.stream,
        config: { iceServers: [{ urls: 'stun:stun.l.google.com:19302' }] }
    });

    peer.on('signal', (data) => socket.emit('senyal', { to: id, data: data }));
    peer.on('stream', (remoteStream) => {
        videos.value = [...videos.value, { id: id, remoteStream: remoteStream }];
    });

    peers[id] = peer;
}

// Quitar el vídeo y la conexión de un usuario
function treureUsuari(id) {
    if (peers[id]) peers[id].destroy();
    delete peers[id];
    videos.value = videos.value.filter(v => v.id !== id);
}

// Entrar en la llamada del aula
async function entrar(aula) {
    try {
        await dispositivos.prepararTrucada();
    } catch (error) {
        alert('No se ha encontrado cámara o micrófono.');
        return;
    }
    socket.emit('unir-trucada', props.sala + '-' + aula);
}

// Salir: cerrar las conexiones y apagar la cámara
function sortir() {
    socket.emit('sortir-trucada');
    Object.keys(peers).forEach(treureUsuari);
    dispositivos.sortirTrucada();
}

// Al cambiar de aula: colgamos y entramos en la nueva (en el pasillo no hay llamada)
watch(() => props.aula, (novaAula) => {
    if (dispositivos.enTrucada) sortir();
    if (novaAula) entrar(novaAula);
});

// Al entrar, conectamos con los que ya estaban
socket.on('usuaris-trucada', (ids) => ids.forEach(id => crearPeer(id, true)));

// Cuando llega un mensaje de otro usuario
socket.on('senyal', ({ from, data }) => {
    if (!dispositivos.enTrucada) return;
    if (!peers[from]) crearPeer(from, false);
    peers[from].signal(data);
});

// Cuando alguien sale de la llamada, quitamos su vídeo
socket.on('surt-trucada', treureUsuari);

// Al salir de la sala, colgamos y dejamos de escuchar
onUnmounted(() => {
    if (dispositivos.enTrucada) sortir();
    socket.off('usuaris-trucada');
    socket.off('senyal');
    socket.off('surt-trucada');
});
</script>

<template>
    <div class="trucada">
        <p v-if="!dispositivos.enTrucada">Entra en una aula per parlar per vídeo</p>

        <div v-else>
            <div class="videos">
                <video :srcObject="dispositivos.stream" autoplay playsinline muted></video>
                <video v-for="v in videos" :key="v.id" :srcObject="v.remoteStream" autoplay playsinline></video>
            </div>

            <button @click="dispositivos.activarDesactivarMicro">{{ dispositivos.micro ? 'Silenciar micro' : 'Activar micro' }}</button>
            <button @click="dispositivos.activarDesactivarVideo">{{ dispositivos.camara ? 'Apagar càmera' : 'Encendre càmera' }}</button>
        </div>
    </div>
</template>

<style scoped>
.videos {
    display: flex;
    flex-wrap: wrap;
    gap: 10px;
}

video {
    width: 200px;
    border: 2px solid #6475d9;
    border-radius: 10px;
    background: black;
}
</style>