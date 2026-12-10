<script setup>
import { ref, watch, onMounted, onBeforeUnmount } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import Swal from 'sweetalert2';
import { socket } from '@/services/socket';
import cmpPlazaCanvas from '@/components/cmpPlazaCanvas.vue';
import cmpChatGeneral from '@/components/cmpChatGeneral.vue';
import CmpVideotrucada from '@/components/cmpVideotrucada.vue';
import cmpUsuarisConnectats from '@/components/cmpUsuarisConnectats.vue';
import cmpPizarra from '@/components/cmpPizarra.vue';
import { useDispositivosStore } from '@/stores/dispositivosStore';

const dispositivos = useDispositivosStore();
const mostrarPizarra = ref(false);
const veurePantalla = ref(false);   // true: vemos la pantalla compartida en lugar del mapa

// Si dejan de compartir mientras la miro, vuelvo al mapa
watch(() => dispositivos.pantallaCompartida, (pantalla) => {
    if (!pantalla) veurePantalla.value = false;
});
const route = useRoute();
const router = useRouter();

const nomSala = route.query.nom || 'Sala';
let aula = ref(null);
let esCreador = ref(false);   // si sóc qui ha creat la reunió

// Nom de cada aula en aquesta sala (ens ho diu el servidor)
let nomsAules = ref({});

// Aules on puc entrar (el canvas no em deixa passar a les altres)
let aulesPermeses = ref(null);

let aulaPropia = ref(null);

function atajoTornarLobby() {
    router.push('/lobby');
}

// Si una aula no té nom (per exemple a les reunions), "Aula_3" → "Aula 3"
function nomAula(codi) {
    return nomsAules.value[codi] || codi.replace('_', ' ');
}

// El canvas avisa quan entro o surto d'una aula
function canviAula(nova) {
    aula.value = nova;
    mostrarPizarra.value = false;
    veurePantalla.value = false;

    if (nova) {
        socket.emit('entrar-aula', { aula: nova });
    } else {
        socket.emit('sortir-aula');
    }
}

function tornarAlLobby() {
    socket.emit('sortir-sala');
    router.push('/lobby');
}

// Només el creador de la reunió veu aquest botó
function tancarReunio() {
    socket.emit('tancar-reunio');
    router.push('/lobby');
}

function onInfoSala(info) {
    esCreador.value = info.esCreador;
    nomsAules.value = info.nomsAules || {};
    aulesPermeses.value = info.aulesPermeses || [];
    aulaPropia.value = info.aulaPropia;
}

// El canvas m'ha tornat enrere perquè no puc entrar a aquesta aula
function avisAulaDenegada(codi) {
    const missatge = codi === 'Profesores'
        ? 'La sala de professors és només per a professors'
        : 'No pots entrar a ' + nomAula(codi) + ', no és la teva aula';

    Swal.fire({
        toast: true,
        position: 'top',
        icon: 'warning',
        title: missatge,
        timer: 2000,
        showConfirmButton: false
    });
}

// La reunió s'ha tancat (l'ha tancada el creador o s'ha quedat buida)
function onSalaTancada(sala) {
    Swal.fire('Reunió tancada', `S'ha tancat "${sala.nombre}".`, 'info');
    router.push('/lobby');
}

onMounted(() => {
    socket.on('sala-tancada', onSalaTancada);
    socket.on('info-sala', onInfoSala);
    socket.emit('demanar-info-sala');
});

onBeforeUnmount(() => {
    socket.off('sala-tancada', onSalaTancada);
    socket.off('info-sala', onInfoSala);
});
</script>

<template>
    <main>
        <h1>{{ nomSala }}</h1>
        <button @click="tornarAlLobby">Tornar al lobby</button>
        <button v-if="esCreador" class="tancar" @click="tancarReunio">Tancar reunió per a tothom</button>

        <div class="contingut">
            <CmpVideotrucada :sala="nomSala" :aula="aula" />
            <div>
    <div v-if="aula">
        <!-- En el mapa: botones para abrir la pizarra o la pantalla compartida -->
        <template v-if="!mostrarPizarra && !veurePantalla">
            <button @click="mostrarPizarra = true">
                Abrir pizarra
            </button>

            <button v-if="dispositivos.pantallaCompartida" @click="veurePantalla = true">
                Ver pantalla compartida
            </button>
        </template>

        <!-- En la pizarra o la pantalla: volver al mapa -->
        <button v-else @click="mostrarPizarra = false; veurePantalla = false">
            Volver al mapa
        </button>
    </div>

            <cmpPlazaCanvas
                v-show="!mostrarPizarra && !veurePantalla"
                tipus-mapa="sala"
                :aules-permeses="aulesPermeses"
                :aula-propia="aulaPropia"
                @canvi-aula="canviAula"
                @aula-denegada="avisAulaDenegada"
                @tornar-lobby="atajoTornarLobby"
            />

            <cmpPizarra
                v-if="mostrarPizarra && aula"
                :key="nomSala + ':' + aula"
                :id-pizarra="nomSala + ':' + aula"
            />

            <!-- La pantalla compartida, del mismo tamaño que el canvas -->
            <video
                v-if="veurePantalla"
                class="pantalla-gran"
                :srcObject="dispositivos.pantallaCompartida"
                autoplay
                playsinline
                muted
            ></video>
        </div>
            <cmpChatGeneral :titol="aula ? nomAula(aula) : nomSala" />
            <cmpUsuarisConnectats />
        </div>
    </main>
</template>

<style scoped>
.tancar {
    margin-left: 10px;
    background: #e05555;
    color: white;
}

.pantalla-gran {
    display: block;
    width: 800px;
    height: 455px;
    object-fit: contain;
    background: black;
    border-radius: 10px;
}

.contingut {
    display: flex;
    gap: 20px;
    align-items: flex-start;
}
</style>