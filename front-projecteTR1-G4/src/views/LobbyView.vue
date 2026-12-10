<script setup>
import { useRouter } from 'vue-router';
import Swal from 'sweetalert2';
import { socket } from '@/services/socket';
import cmpPlazaCanvas from '@/components/cmpPlazaCanvas.vue';
import cmpChatGeneral from '@/components/cmpChatGeneral.vue';
import cmpUsuarisConnectats from '@/components/cmpUsuarisConnectats.vue';
import { ref } from 'vue';
import cmpPizarra from '@/components/cmpPizarra.vue';
import cmpHorariAlumne from '@/components/cmpHorariAlumne.vue';

const mostrarPizarra = ref(false);   // PROVISIONAL: para probar la pizarra

const router = useRouter();

// Muestra una lista de opciones (ratón o flechas + ENTER) y devuelve la posición elegida, o null
async function triarOpcio(titol, opcions) {
    let seleccion = 0;

    function mover(event) {
        if (event.key === 'ArrowDown') {
            event.preventDefault();
            seleccion = (seleccion + 1) % opcions.length;
            actualizarSeleccion();
        }

        if (event.key === 'ArrowUp') {
            event.preventDefault();
            seleccion = (seleccion - 1 + opcions.length) % opcions.length;
            actualizarSeleccion();
        }

        if (event.key === 'Enter') {
            event.preventDefault();
            Swal.clickConfirm();
        }
    }

    function actualizarSeleccion() {
        document.querySelectorAll('.opcion-sala').forEach((opcion, i) => {
            opcion.style.background = i === seleccion ? '#555' : '#222';
            opcion.style.borderColor = i === seleccion ? '#00aaff' : '#777';
        });
    }

    const resultado = await Swal.fire({
        title: titol,
        html: `
            <div style="display:flex; flex-direction:column; gap:8px;">
                ${opcions.map((opcio) => `
                    <div class="opcion-sala"
                        style="display:flex; justify-content:space-between; align-items:center;
                        padding:12px; border:2px solid #777; border-radius:8px;
                        cursor:pointer; background:#222; color:white;">
                        <span>${opcio.text}</span>
                        <span>${opcio.detall || ''}</span>
                    </div>
                `).join('')}
            </div>
            <p style="margin-top:12px;">↑ ↓ Moverse · ENTER Seleccionar</p>
        `,
        showCancelButton: true,
        showConfirmButton: false,
        didOpen: () => {
            document.querySelectorAll('.opcion-sala').forEach((opcion, i) => {
                opcion.addEventListener('click', () => {
                    seleccion = i;
                    Swal.clickConfirm();
                });
            });

            actualizarSeleccion();
            document.addEventListener('keydown', mover);
        },
        // Quitar el listener al cerrar, si no se acumulan entre diálogos
        willClose: () => {
            document.removeEventListener('keydown', mover);
        },
        preConfirm: () => seleccion
    });

    return resultado.isConfirmed ? resultado.value : null;
}

// Cuando se pulsa una zona del mapa
async function gestionarAccio(accio) {
    // Crear sala está oculto: las salas son fijas
    if (accio !== 'unirse_sala') return;

    socket.emit('demanar-sales');
    const sales = await new Promise(resolve => socket.once('llista-sales', resolve));

    // 1. Elegir ESO o Cicles Formatius
    const grups = [...new Set(sales.map(sala => sala.grup))];
    const posGrup = await triarOpcio('On vols anar?', grups.map(grup => ({
        text: grup,
        detall: sales.filter(s => s.grup === grup).reduce((total, s) => total + s.gent, 0) + ' 👤'
    })));

    if (posGrup === null) return;

    // 2. Elegir el curso
    const salesGrup = sales.filter(sala => sala.grup === grups[posGrup]);
    const posSala = await triarOpcio(grups[posGrup], salesGrup.map(sala => ({
        text: sala.nombre,
        detall: sala.gent + ' 👤'
    })));

    if (posSala === null) return;

    socket.emit('unirse-sala', { nombre: salesGrup[posSala].nombre });
    const respuesta = await new Promise(resolve => socket.once('resultado-sala', resolve));

    if (!respuesta.correcto) {
        Swal.fire('Error', respuesta.mensaje, 'error');
        return;
    }

    router.push({ path: '/sala', query: { nom: respuesta.nombre } });
}
</script>

<template>
    <main>
        <h1>Pixel Plaza</h1>

        <div class="contingut">
            <div class="horari">
                <cmpHorariAlumne />
            </div>

            <div class="mapa">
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
main {
    padding: 16px;
    min-height: 100vh;
    box-sizing: border-box;
    color: var(--pixel-fosc);
    font-family: var(--pixel-font);
    background-image:
        linear-gradient(rgba(37, 33, 58, 0.045) 1px, transparent 1px),
        linear-gradient(90deg, rgba(37, 33, 58, 0.045) 1px, transparent 1px),
        linear-gradient(135deg, #fff3e7 0%, #e8ecff 100%);
    background-size: 32px 32px, 32px 32px, 100% 100%;
}

h1 {
    margin: 0 0 16px;
}

.contingut {
    display: flex;
    gap: 16px;
}

.contingut > div {
    min-width: 0;
}

.horari {
    width: 30%;
}

.mapa {
    flex: 1;
}

.columna-dreta {
    width: 25%;
    display: flex;
    flex-direction: column;
    gap: 12px;
}
</style>
