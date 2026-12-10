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
const esProfessor = ref(false);   // el profesor ve el grupo en lugar del profesor
const estat = ref('carregant');
const missatge = ref('');

// Avui: getDay() dona 0 = diumenge, 1 = dilluns ... 6 = dissabte
// (coincideix amb dia_semana de la base de dades: 1 = dilluns ... 5 = divendres)
const avui = new Date().getDay();
const esCapDeSetmana = avui === 0 || avui === 6;

// Dia que es mostra: avui, o cap (null) si és cap de setmana
const diaSeleccionat = ref(esCapDeSetmana ? null : avui);

// Només les classes del dia triat
const classesDelDia = computed(() =>
    classes.value.filter(classe => classe.dia === diaSeleccionat.value)
);

function rebreHorari(resposta) {
    if (!resposta.correcte) {
        estat.value = 'error';
        missatge.value = resposta.missatge;
        return;
    }

    classes.value = resposta.classes || [];
    grup.value = resposta.grup || '';
    esProfessor.value = resposta.esProfessor === true;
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

            <!-- Cap de setmana (i encara no s'ha triat cap dia) -->
            <p v-if="diaSeleccionat === null" class="sense-classes">Avui no hi ha classes.</p>

            <template v-else>
                <h3>{{ dies[diaSeleccionat] }}<span v-if="diaSeleccionat === avui"> (avui)</span></h3>

                <p v-if="classesDelDia.length === 0" class="sense-classes">Aquest dia no hi ha classes.</p>

                <table v-else>
                    <thead>
                        <tr>
                            <th>Hora d’inici</th>
                            <th>Hora de fi</th>
                            <th>Aula</th>
                            <th>Assignatura</th>
                            <th>{{ esProfessor ? 'Grup' : 'Professor' }}</th>
                        </tr>
                    </thead>
                    <tbody>
                        <tr v-for="classe in classesDelDia" :key="`${classe.dia}-${classe.horaInici}`">
                            <td>{{ classe.horaInici }}</td>
                            <td>{{ classe.horaFi }}</td>
                            <td>{{ classe.aula }}</td>
                            <td>{{ classe.assignatura }}</td>
                            <td>{{ esProfessor ? classe.grup : classe.professor }}</td>
                        </tr>
                    </tbody>
                </table>
            </template>
        </template>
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

h3 {
    margin: 10px 0;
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

/* PESTANYES */
.pestanyes {
    display: flex;
    gap: 6px;
}

.pestanyes button {
    flex: 1;
    padding: 6px 0;
    border: 1px solid #ccc;
    border-radius: 4px;
    background: #f7f7f7;
    cursor: pointer;
}

.pestanyes button.avui {
    border-color: #6475d9;
    font-weight: bold;
}

.pestanyes button.actiu {
    background: #6475d9;
    color: white;
}

.sense-classes {
    color: #888;
}
</style>