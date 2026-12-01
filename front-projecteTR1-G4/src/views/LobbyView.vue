<script setup>
import cmpPlazaCanvas from '@/components/cmpPlazaCanvas.vue';
import cmpChatGeneral from '@/components/cmpChatGeneral.vue';
import cmpVideotrucada from '@/components/cmpVideotrucada.vue';
import { ref } from 'vue';
import cmpPizarra from '@/components/cmpPizarra.vue';

const mostrarPizarra = ref(false);   // PROVISIONAL: para probar la pizarra

function mostrarMissatge(accio) {
    alert(accio === 'crear_sala' ? 'Crear sala' : 'Unir-se a una sala');
}
</script>

<template>
    <main>
        <h1>Pixel Plaza</h1>

        <div class="contingut">
            <cmpVideotrucada />
            <div>
                <button @click="mostrarPizarra = true">Provar pizarra</button>
                <div v-show="!mostrarPizarra">
                    <cmpPlazaCanvas />
                </div>
                <cmpPizarra v-if="mostrarPizarra" id-pizarra="prova" @tancar="mostrarPizarra = false" />
            </div>
            <cmpChatGeneral />
        </div>

        <VideoCall />
    </main>
</template>

<style scoped>
.contingut {
    display: flex;
    gap: 20px;
    align-items: flex-start;
}
</style>
