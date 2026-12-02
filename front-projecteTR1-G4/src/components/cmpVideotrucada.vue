<script setup>
import { shallowRef, onUnmounted } from 'vue';
import SimplePeer from 'simple-peer/simplepeer.min.js';
import { socket } from '@/services/socket';
import { useDispositivosStore } from '@/stores/dispositivosStore';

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

// Entrar en la llamada
async function entrar() {
    try {
        await dispositivos.prepararTrucada();
    } catch (error) {
        alert('No se ha encontrado cámara o micrófono.');
        return;
    }
    socket.emit('unir-trucada');
}

// Salir: cerrar las conexiones y apagar la cámara
function sortir() {
    socket.emit('sortir-trucada');
    Object.values(peers).forEach(peer => peer.destroy());
    peers = {};
    videos.value = [];
    dispositivos.sortirTrucada();
}

// Al entrar, conectamos con los que ya estaban
socket.on('usuaris-trucada', (ids) => ids.forEach(id => crearPeer(id, true)));

// Cuando llega un mensaje de otro usuario
socket.on('senyal', ({ from, data }) => {
    if (!dispositivos.enTrucada) return;
    if (!peers[from]) crearPeer(from, false);
    peers[from].signal(data);
});

// Dejar de escuchar al salir del lobby
onUnmounted(() => {
    socket.off('usuaris-trucada');
    socket.off('senyal');
});
</script>

<template>
    <div class="trucada">
        <button v-if="!dispositivos.enTrucada" @click="entrar">Entrar a la videotrucada</button>

        <div v-else>
            <div class="videos">
                <video :srcObject="dispositivos.stream" autoplay playsinline muted></video>
                <video v-for="v in videos" :key="v.id" :srcObject="v.remoteStream" autoplay playsinline></video>
            </div>

            <button @click="dispositivos.activarDesactivarMicro">{{ dispositivos.micro ? 'Silenciar micro' : 'Activar micro' }}</button>
            <button @click="dispositivos.activarDesactivarVideo">{{ dispositivos.camara ? 'Apagar càmera' : 'Encendre càmera' }}</button>
            <button @click="sortir">Sortir de la trucada</button>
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