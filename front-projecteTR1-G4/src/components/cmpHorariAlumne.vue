<script setup>
import { computed, onBeforeUnmount, onMounted, ref } from 'vue';
import { socket } from '@/services/socket';

const dies = {
    1: 'Dilluns',
    2: 'Dimarts',
    3: 'Dimecres',
    4: 'Dijous',
    5: 'Divendres'
};

// Nom curt per a les pestanyes
const diesCurts = { 1: 'Dl', 2: 'Dt', 3: 'Dc', 4: 'Dj', 5: 'Dv' };

const classes = ref([]);
const grup = ref('');
const estat = ref('carregant');
const missatge = ref('');

// Avui: getDay() dona 0 = diumenge, 1 = dilluns ... 6 = dissabte
// (coincideix amb dia_semana de la base de dades: 1 = dilluns ... 5 = divendres)
const avui = new Date().getDay();
const esCapDeSetmana = avui === 0 || avui === 6;

// Dia que es mostra: avui, o cap (null) si és cap de setmana
const diaSeleccionat = ref(esCapDeSetmana ? null : avui);

// Només les classes del dia triat
const classesDelDia = computed(function () {
    return classes.value.filter(function (classe) {
        return classe.dia === diaSeleccionat.value;
    });
});

function rebreHorari(resposta) {
    if (!resposta.correcte) {
        estat.value = 'error';
        missatge.value = resposta.missatge;
        return;
    }

    classes.value = resposta.classes || [];
    grup.value = resposta.grup || '';
    estat.value = 'carregat';
    missatge.value = classes.value.length ? '' : 'No hi ha classes planificades.';
}

onMounted(function () {
    socket.on('resultat-horari', rebreHorari);
    socket.emit('demanar-horari-alumne');
});

onBeforeUnmount(function () {
    socket.off('resultat-horari', rebreHorari);
});
</script>

<template>
    <section>
        <h2>Horari de classes</h2>
        <p v-if="grup">Grup: {{ grup }}</p>
        <p v-if="estat === 'carregant'">Carregant l’horari...</p>
        <p v-else-if="estat === 'error'">{{ missatge }}</p>
        <p v-else-if="classes.length === 0">{{ missatge }}</p>

        <template v-else>
            <!-- Pestanyes per canviar de dia (avui, marcat) -->
            <div class="pestanyes">
                <button
                    v-for="(nom, dia) in diesCurts"
                    :key="dia"
                    :class="{ actiu: Number(dia) === diaSeleccionat, avui: Number(dia) === avui }"
                    @click="diaSeleccionat = Number(dia)"
                >
                    {{ nom }}
                </button>
            </div>

            <div class="contingut-dia">
                <!-- Cap de setmana (i encara no s'ha triat cap dia) -->
                <p v-if="diaSeleccionat === null" class="sense-classes">Avui no hi ha classes.</p>

                <template v-else>
                    <h3>{{ dies[diaSeleccionat] }}<span v-if="diaSeleccionat === avui"> (avui)</span></h3>

                    <p v-if="classesDelDia.length === 0" class="sense-classes">Aquest dia no hi ha classes.</p>

                    <table v-else>
                        <thead>
                            <tr>
                                <th>Hora </th>
                                <th>Aula</th>
                                <th>Assignatura</th>
                                <th>Prof.</th>
                            </tr>
                        </thead>
                        <tbody>
                            <tr v-for="classe in classesDelDia" :key="classe.dia + '-' + classe.horaInici">
                                <td>{{ classe.horaInici }}"-"{{ classe.horaFi }}</td>
                                <td>{{ classe.aula }}</td>
                                <td>{{ classe.assignatura }}</td>
                                <td>{{ classe.professor }}</td>
                            </tr>
                        </tbody>
                    </table>
                </template>
            </div>
        </template>
    </section>
</template>

<style scoped>
@import url('https://fonts.googleapis.com/css2?family=Pixelify+Sans:wght@400;500;600;700&display=swap');

section {
    padding: 18px 20px;
    background: #fff3e7;
    border: 2px solid #25213a;
    border-radius: 4px;
    color: #25213a;
    font-family: "Pixelify Sans", sans-serif;
}

h2 {
    margin: 0 0 4px;
    font-size: 22px;
}

section > p {
    margin: 0 0 18px;
    color: #44516a;
}

h3 {
    display: flex;
    justify-content: space-between;
    margin: 20px 0 14px;
}

table {
    width: 100%;
    border-collapse: collapse;
    overflow: hidden;
    border: 2px solid #25213a;
    border-radius: 4px;
    background: #fff;
}

th,
td {
    padding: 10px 8px;
    border: 1px solid #c8cbd8;
    text-align: left;
}

th {
    background: #f3e7da;
    font-size: 14px;
}

.pestanyes {
    display: flex;
    gap: 7px;
    margin: 18px 0;
}

.pestanyes button {
    flex: 1;
    padding: 9px 0;
    border: 2px solid #25213a;
    border-radius: 4px;
    background: #fff;
    color: #25213a;
    font-family: inherit;
    font-weight: bold;
    cursor: pointer;
}

.pestanyes button.avui {
    border-color: #084ac1;
}

.pestanyes button.actiu {
    border-color: #25213a;
    background: #084ac1;
    color: white;
}

.contingut-dia {
    min-height: 280px;
}
</style>