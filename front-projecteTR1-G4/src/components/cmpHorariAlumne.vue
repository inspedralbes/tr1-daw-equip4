<script setup>
import { onBeforeUnmount, onMounted, ref } from 'vue';
import { socket } from '@/services/socket';

const dies = {
    1: 'Dilluns',
    2: 'Dimarts',
    3: 'Dimecres',
    4: 'Dijous',
    5: 'Divendres'
};

const classes = ref([]);
const grup = ref('');
const estat = ref('carregant');
const missatge = ref('');
const horariProva = ref(false);

function rebreHorari(resposta) {
    if (!resposta.correcte) {
        estat.value = 'error';
        missatge.value = resposta.missatge;
        return;
    }

    classes.value = resposta.classes || [];
    grup.value = resposta.grup || '';
    horariProva.value = Boolean(resposta.prova);
    estat.value = 'carregat';
    missatge.value = classes.value.length ? '' : 'No hi ha classes planificades.';
}

onMounted(() => {
    socket.on('resultat-horari', rebreHorari);
    socket.emit('demanar-horari-alumne');
});

onBeforeUnmount(() => {
    socket.off('resultat-horari', rebreHorari);
});
</script>

<template>
    <section>
        <h2>Horari de classes</h2>
        <p v-if="grup">Grup: {{ grup }}</p>
        <p v-if="horariProva">Compte de prova</p>
        <p v-if="estat === 'carregant'">Carregant l’horari...</p>
        <p v-else-if="estat === 'error'">{{ missatge }}</p>
        <p v-else-if="classes.length === 0">{{ missatge }}</p>
        <table v-else>
            <thead>
                <tr>
                    <th>Dia</th>
                    <th>Hora d’inici</th>
                    <th>Hora de fi</th>
                    <th>Aula</th>
                    <th>Assignatura</th>
                    <th>Professor</th>
                </tr>
            </thead>
            <tbody>
                <tr v-for="classe in classes" :key="`${classe.dia}-${classe.horaInici}`">
                    <td>{{ dies[classe.dia] || classe.dia }}</td>
                    <td>{{ classe.horaInici }}</td>
                    <td>{{ classe.horaFi }}</td>
                    <td>{{ classe.aula }}</td>
                    <td>{{ classe.assignatura }}</td>
                    <td>{{ classe.professor }}</td>
                </tr>
            </tbody>
        </table>
    </section>
</template>

<style scoped>
section {
    padding: 12px;
    background: #fff;
    border: 1px solid #ccc;
    border-radius: 4px;
}

h2 {
    margin-top: 0;
}

table {
    width: 100%;
    border-collapse: collapse;
}

th,
td {
    padding: 8px;
    border: 1px solid #ccc;
    text-align: left;
}

th {
    background: #f2f2f2;
}
</style>
