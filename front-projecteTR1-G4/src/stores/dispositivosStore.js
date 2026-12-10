import { defineStore } from 'pinia';
import { ref } from 'vue';

export const useDispositivosStore = defineStore('dispositivos', () => {

    const camara = ref(false);
    const micro = ref(true);
    const stream = ref(null);
    const enTrucada = ref(false);
    const pantallaCompartida = ref(null);   // la pantalla que alguien comparte en mi aula (o null)

    // Apagar cámara y micro
    function apagar() {
        if (stream.value) stream.value.getTracks().forEach(t => t.stop());
        stream.value = null;
        camara.value = false;
    }

    // Botón de cámara del registro
    async function activarDesactivarCamara() {
        if (camara.value) return apagar();
        stream.value = await navigator.mediaDevices.getUserMedia({ video: true, audio: false });
        camara.value = true;
    }

    // Botón de micro (registro y llamada)
    function activarDesactivarMicro() {
        micro.value = !micro.value;
        if (stream.value) stream.value.getAudioTracks().forEach(t => t.enabled = micro.value);
    }

    // Entrar en la llamada: pedimos cámara y micro
    async function prepararTrucada() {
        apagar();
        stream.value = await navigator.mediaDevices.getUserMedia({ video: true, audio: true });
        stream.value.getAudioTracks().forEach(t => t.enabled = micro.value);
        camara.value = true;
        enTrucada.value = true;
    }

    // Botón de cámara de la llamada (sin colgar)
    function activarDesactivarVideo() {
        camara.value = !camara.value;
        stream.value.getVideoTracks().forEach(t => t.enabled = camara.value);
    }

    // Salir de la llamada
    function sortirTrucada() {
        apagar();
        enTrucada.value = false;
        pantallaCompartida.value = null;
    }

    return { camara, micro, stream, enTrucada, pantallaCompartida, activarDesactivarCamara, activarDesactivarMicro, prepararTrucada, activarDesactivarVideo, sortirTrucada };
});