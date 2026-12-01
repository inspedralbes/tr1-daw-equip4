<script setup>
import cmpPlazaCanvas from '@/components/cmpPlazaCanvas.vue';
import cmpChatGeneral from '@/components/cmpChatGeneral.vue';
import cmpVideotrucada from '@/components/cmpVideotrucada.vue';
import cmpUsuarisConnectats from '@/components/cmpUsuarisConnectats.vue';

function mostrarMissatge(accio) {
    alert(accio === 'crear_sala' ? 'Crear sala' : 'Unir-se a una sala');
}
</script>

<template>
    <main>
        <h1>Pixel Plaza</h1>

        <div class="contingut">
            <cmpVideotrucada />
            <cmpPlazaCanvas @accio="mostrarMissatge" />
                    <div class="columna-dreta">
                <cmpChatGeneral />
                <cmpUsuarisConnectats />
            </div>
        </div>

        <VideoCall />
    </main>
</template>

<style scoped>
.contingut {
    display: flex;
    gap: 20px;
    align-items: flex-start;
    .columna-dreta {
    display: flex;
    flex-direction: column;
    gap: 20px;
}
}
</style>
