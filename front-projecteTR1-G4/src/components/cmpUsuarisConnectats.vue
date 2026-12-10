<script setup>
import { ref, onMounted, onUnmounted } from 'vue';
import { socket } from '@/services/socket';

let usuaris = ref([]);

// Nombres bonitos de las zonas del mapa
const nomsAules = {
    Aula_1: 'Aula 1',
    Aula_2: 'Aula 2',
    Profesores: 'Sala de professors',
    Descanso: 'Zona de descans'
};

// Dónde está un usuario: lobby, pasillo o el aula
function ubicacio(u) {
    if (!u.sala) return 'Lobby';
    if (!u.aula) return 'Passadís';
    return nomsAules[u.aula] || u.aula;
}

// Guardar solo los usuarios que están en mi misma sala
function rebreUsuaris(llista) {
    const jo = llista.find(u => u.id === socket.id);
    const salaMeva = jo ? jo.sala : null;

    usuaris.value = llista.filter(u => u.sala === salaMeva);
}

onMounted(() => {
    socket.on('llista-usuaris', rebreUsuaris);
    socket.emit('demanar-usuaris');   // pedir la lista al entrar
});

onUnmounted(() => {
    socket.off('llista-usuaris', rebreUsuaris);
});
</script>

<template>
    <div class="usuaris">
        <h3>Usuaris connectats ({{ usuaris.length }})</h3>

        <p v-for="u in usuaris" :key="u.id">
            <strong :style="{ color: u.color }">{{ u.nombre }}</strong>
            <span v-if="u.id === socket.id"> (tu)</span>
            - {{ u.rol }} · {{ ubicacio(u) }}
        </p>
    </div>
</template>

<style scoped>
.usuaris {
    width: 100%;
    padding: 10px;
    box-sizing: border-box;
    border: 2px solid var(--pixel-fosc);
    border-radius: var(--pixel-radi);
    background: var(--pixel-fons);
    color: var(--pixel-fosc);
    font-family: var(--pixel-font);
}

.usuaris h3 {
    margin: 0 0 10px;
}

.usuaris p {
    margin: 0 0 8px;
    padding: 8px;
    border: 1px solid var(--pixel-fosc);
    border-radius: var(--pixel-radi);
    background: #fff;
}
</style>