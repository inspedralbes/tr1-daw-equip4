<script setup>
import { useRouter } from 'vue-router';
import Swal from 'sweetalert2';
import { socket } from '@/services/socket';
import cmpPlazaCanvas from '@/components/cmpPlazaCanvas.vue';
import cmpChatGeneral from '@/components/cmpChatGeneral.vue';
import cmpVideotrucada from '@/components/cmpVideotrucada.vue';
import cmpUsuarisConnectats from '@/components/cmpUsuarisConnectats.vue';
import { ref } from 'vue';
import cmpPizarra from '@/components/cmpPizarra.vue';

const mostrarPizarra = ref(false);   // PROVISIONAL: para probar la pizarra

const router = useRouter();

// Cuando se pulsa una mesa del mapa
async function gestionarAccio(accio) {
    const crear = accio === 'crear_sala';

    // Pedimos al servidor las salas que existen
    socket.emit('demanar-sales');
    const sales = await new Promise(resolve => socket.once('llista-sales', resolve));

    // Para unirse tiene que haber alguna sala
    if (!crear && sales.length === 0) {
        Swal.fire('No hi ha sales', 'Crea una sala primer', 'info');
        return;
    }

    // Opciones del desplegable: { nombre: nombre }
    const opcions = {};
    sales.forEach(s => opcions[s] = s);

    // Crear: escribir el nombre. Unirse: elegir de la lista
    const resultat = await Swal.fire({
        title: crear ? 'Crear sala' : 'Unir-se a una sala',
        input: crear ? 'text' : 'select',
        inputPlaceholder: crear ? 'Nom de la sala' : 'Tria una sala',
        inputOptions: opcions,
        showCancelButton: true,
        confirmButtonText: crear ? 'Crear' : 'Entrar'
    });

    const nom = (resultat.value || '').trim();
    if (!resultat.isConfirmed || nom === '') return;

    if (crear) socket.emit('crear-sala', nom);

    // Ir a la sala de la escuela
    router.push({ path: '/sala', query: { nom: nom } });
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
                    <cmpPlazaCanvas @accio="gestionarAccio" />
                </div>
                <cmpPizarra v-if="mostrarPizarra" id-pizarra="prova" @tancar="mostrarPizarra = false" />
            </div>
            <div class="columna-dreta">
                <cmpChatGeneral />
                <cmpUsuarisConnectats />
            </div>
        </div>
    </main>
</template>

<style scoped>
.contingut {
    display: flex;
    gap: 20px;
    align-items: flex-start;
}

.columna-dreta {
    display: flex;
    flex-direction: column;
    gap: 20px;
}
</style>