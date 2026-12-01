<script setup>
import cmpPlazaCanvas from '@/components/cmpPlazaCanvas.vue';
import cmpChatGeneral from '@/components/cmpChatGeneral.vue';

</script>

<template>
    <main>
        <h1>Sala principal</h1>

        <div class="contingut">
            <cmpPlazaCanvas tipus-mapa="sala"/>
            <cmpChatGeneral />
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