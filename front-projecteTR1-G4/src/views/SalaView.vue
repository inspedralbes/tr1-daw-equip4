<script setup>
import cmpPlazaCanvas from '@/components/cmpPlazaCanvas.vue';
import cmpChatGeneral from '@/components/cmpChatGeneral.vue';
import CmpVideotrucada from '@/components/cmpVideotrucada.vue';
import cmpUsuarisConnectats from '@/components/cmpUsuarisConnectats.vue';

</script>

<template>
    <main>
        <h1>Sala principal</h1>

        <div class="contingut">
            <CmpVideotrucada />
            <cmpPlazaCanvas tipus-mapa="sala"/>
            <cmpChatGeneral />
            <cmpUsuarisConnectats />
        </div>
    </main>
</template>

<style scoped>
.contingut {
    display: flex;
    gap: 20px;
    align-items: flex-start;
}
</style>