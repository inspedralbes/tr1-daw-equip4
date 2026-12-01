<script setup>
import { useRoute, useRouter } from 'vue-router';

const route = useRoute();
const router = useRouter();

// Volver al lobby
function tornarLobby() {
    router.push('/lobby');
}
</script>

<template>
    <main>
        <h1>Sala: {{ route.params.nom }}</h1>
        <p>Aquí anirà el mapa de l'aula i la videotrucada.</p>
        <button @click="tornarLobby">Tornar al lobby</button>
    </main>
</template>