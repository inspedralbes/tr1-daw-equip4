<script setup>
import { ref, shallowRef, watch, onUnmounted } from 'vue';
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

let compartint = ref(false);       // ¿estoy compartiendo pantalla?
let pantalla = shallowRef(null);   // el vídeo de mi pantalla
let compartintId = ref(null);      // quién comparte pantalla en mi aula (o null)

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

    // Si alguien entra mientras comparto, que vea la pantalla y no la cámara
    if (compartint.value) {
        const pistaCamara = dispositivos.stream.getVideoTracks()[0];
        const pistaPantalla = pantalla.value.getVideoTracks()[0];
        peer.replaceTrack(pistaCamara, pistaPantalla, dispositivos.stream);
    }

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
    deixarDeCompartir();
    socket.emit('sortir-trucada');
    Object.keys(peers).forEach(treureUsuari);
    compartintId.value = null;
    dispositivos.sortirTrucada();
}

// ---------- COMPARTIR PANTALLA ----------

// Cambia la imagen que envío a todos (de cámara a pantalla o al revés)
function canviarImatge(pistaVella, pistaNova) {
    Object.values(peers).forEach(peer => {
        peer.replaceTrack(pistaVella, pistaNova, dispositivos.stream);
    });
}

// Ponemos en el store la pantalla que se puede ver en grande
function actualitzarPantalla() {
    if (!compartintId.value) {
        dispositivos.pantallaCompartida = null;
    } else if (compartintId.value === socket.id) {
        dispositivos.pantallaCompartida = pantalla.value;   // la mía
    } else {
        const video = videos.value.find(v => v.id === compartintId.value);
        dispositivos.pantallaCompartida = video ? video.remoteStream : null;
    }
}

// El servidor nos dice quién comparte pantalla en el aula
function onPantallaCompartida(id) {
    compartintId.value = id;
    actualitzarPantalla();
}

// Empezar a compartir la pantalla
async function compartirPantalla() {
    // Solo puede compartir una persona a la vez
    if (compartintId.value && compartintId.value !== socket.id) {
        alert('Ja hi ha algú compartint la pantalla.');
        return;
    }

    try {
        pantalla.value = await navigator.mediaDevices.getDisplayMedia({ video: true });
    } catch (error) {
        return;   // el usuario ha cancelado
    }

    const pistaCamara = dispositivos.stream.getVideoTracks()[0];
    const pistaPantalla = pantalla.value.getVideoTracks()[0];

    canviarImatge(pistaCamara, pistaPantalla);
    compartint.value = true;
    socket.emit('compartir-pantalla', true);

    // Si pulsa "Dejar de compartir" en la barra del navegador
    pistaPantalla.onended = deixarDeCompartir;
}

// Volver a enviar la cámara
function deixarDeCompartir() {
    if (!compartint.value) return;

    const pistaCamara = dispositivos.stream.getVideoTracks()[0];
    const pistaPantalla = pantalla.value.getVideoTracks()[0];

    canviarImatge(pistaPantalla, pistaCamara);
    pistaPantalla.stop();
    pantalla.value = null;
    compartint.value = false;
    socket.emit('compartir-pantalla', false);
}

// Al cambiar de aula: colgamos y entramos en la nueva (en el pasillo no hay llamada)
watch(() => props.aula, (novaAula) => {
    if (dispositivos.enTrucada) sortir();
    if (novaAula) entrar(novaAula);
});

// El vídeo de quien comparte puede llegar después del aviso
watch(videos, actualitzarPantalla);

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

// Quién comparte pantalla en el aula
socket.on('pantalla-compartida', onPantallaCompartida);

// Al salir de la sala, colgamos y dejamos de escuchar
onUnmounted(() => {
    if (dispositivos.enTrucada) sortir();
    socket.off('usuaris-trucada');
    socket.off('senyal');
    socket.off('surt-trucada');
    socket.off('pantalla-compartida', onPantallaCompartida);
});
</script>

<template>
    <div class="trucada">
        <p v-if="!dispositivos.enTrucada">Entra en una aula per parlar per vídeo</p>

        <div v-else>
            <div class="videos">
                <video :srcObject="dispositivos.stream" autoplay playsinline muted></video>
<video v-for="v in videos" v-show="v.id !== compartintId" :key="v.id" :srcObject="v.remoteStream" autoplay playsinline></video>            </div>

            <button @click="dispositivos.activarDesactivarMicro">{{ dispositivos.micro ? 'Silenciar micro' : 'Activar micro' }}</button>
            <button @click="dispositivos.activarDesactivarVideo">{{ dispositivos.camara ? 'Apagar càmera' : 'Encendre càmera' }}</button>
            <button @click="compartint ? deixarDeCompartir() : compartirPantalla()">
                {{ compartint ? 'Deixar de compartir' : 'Compartir pantalla' }}
            </button>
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
.pantalla {
    border-color: #2fb36b;   /* verde: es mi pantalla compartida */
}
</style>