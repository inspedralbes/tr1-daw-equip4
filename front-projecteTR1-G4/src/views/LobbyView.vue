<script setup>
import { useRouter } from 'vue-router';
import Swal from 'sweetalert2';
import { socket } from '@/services/socket';
import cmpPlazaCanvas from '@/components/cmpPlazaCanvas.vue';
import cmpChatGeneral from '@/components/cmpChatGeneral.vue';
import cmpUsuarisConnectats from '@/components/cmpUsuarisConnectats.vue';
import cmpHorariAlumne from '@/components/cmpHorariAlumne.vue';

const router = useRouter();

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
            // En fase de captura: SweetAlert2 para la propagación de las teclas
            // dentro del popup (stopKeydownPropagation) y si no, no llegarían aquí
            document.addEventListener('keydown', mover, true);
        },
        willClose: () => {
            document.removeEventListener('keydown', mover, true);
        },
        preConfirm: () => seleccion
    });

    return resultado.isConfirmed ? resultado.value : null;
}

async function gestionarAccio(accio) {
    if (accio !== 'unirse_sala') return;

    socket.emit('demanar-sales');
    const sales = await new Promise(resolve => socket.once('llista-sales', resolve));

    const grups = [...new Set(sales.map(sala => sala.grup))];
    const posGrup = await triarOpcio('On vols anar?', grups.map(grup => ({
        text: grup,
        detall: sales.filter(s => s.grup === grup).reduce((total, s) => total + s.gent, 0) + ' 👤'
    })));

    if (posGrup === null) return;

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
    <main class="pixel-bg">
        <h1>Pixel Plaza</h1>
        <div class="contingut">
            <div class="horari">
            <cmpHorariAlumne />
            </div>

            <div class="mapa">
                <cmpPlazaCanvas @accio="gestionarAccio" />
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