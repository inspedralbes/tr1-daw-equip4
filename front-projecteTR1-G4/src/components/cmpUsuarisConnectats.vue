<script setup>
import { ref, onMounted, onUnmounted } from 'vue';
import { socket } from '@/services/socket';

let usuaris = ref([]);

// Guardar la lista que envía el servidor
function rebreUsuaris(llista) {
    usuaris.value = llista;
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
            - {{ u.rol }}
        </p>
    </div>
</template>

<style scoped>
.usuaris {
    width: 300px;
    border: 2px solid #6475d9;
    border-radius: 10px;
    padding: 10px;
}
</style>