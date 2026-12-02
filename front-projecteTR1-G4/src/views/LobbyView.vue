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

    if (crear) {
        const resultado = await Swal.fire({
            title: 'Crear sala',
            html: `
                <input id="nombre-sala" class="swal2-input" placeholder="Nombre de la sala">
                <select id="tipo-sala" class="swal2-select">
                    <option value="publica">Pública</option>
                    <option value="privada">Privada</option>
                </select>
                <input id="codigo-sala" class="swal2-input" placeholder="Código privado" style="display:none">
            `,
            showCancelButton: true,
            confirmButtonText: 'Crear',
            didOpen: () => {
                document.getElementById('tipo-sala').addEventListener('change', function () {
                    document.getElementById('codigo-sala').style.display =
                        this.value === 'privada' ? 'block' : 'none';
                });
            },
            preConfirm: () => {
                const nombre = document.getElementById('nombre-sala').value.trim();
                const privada = document.getElementById('tipo-sala').value === 'privada';
                const codigo = document.getElementById('codigo-sala').value.trim();

                if (!nombre || (privada && !codigo)) {
                    Swal.showValidationMessage('Completa los campos necesarios');
                    return false;
                }

                return { nombre, privada, codigo };
            }
        });

        if (!resultado.isConfirmed) return;

        socket.emit('crear-sala', resultado.value);
        const respuesta = await new Promise(resolve => socket.once('resultado-sala', resolve));

        if (!respuesta.correcto) {
            Swal.fire('Error', respuesta.mensaje, 'error');
            return;
        }

        router.push({ path: '/sala', query: { nom: respuesta.nombre } });

    } else {
        socket.emit('demanar-sales');
        const sales = await new Promise(resolve => socket.once('llista-sales', resolve));

        if (sales.length === 0) {
            Swal.fire('No hay salas', 'Todavía no se ha creado ninguna sala', 'info');
            return;
        }

        let seleccion = 0;

        const resultado = await Swal.fire({
            title: 'Selecciona una sala',
            html: `
                <div id="lista-sales" style="display:flex; flex-direction:column; gap:8px;">
                    ${sales.map((sala, i) => `
                        <div class="opcion-sala" data-index="${i}"
                            style="display:flex; justify-content:space-between; align-items:center;
                            padding:12px; border:2px solid #777; border-radius:8px;
                            cursor:pointer; background:${i === 0 ? '#444' : '#222'};">
                            <span>${sala.nombre}</span>
                            <span style="font-size:30px;">
                                ${sala.privada ? '🔒' : '🔓'}
                            </span>
                        </div>
                    `).join('')}
                </div>
                <p style="margin-top:12px;">↑ ↓ Moverse · ENTER Seleccionar</p>
            `,
            showCancelButton: true,
            showConfirmButton: false,
            didOpen: () => {
                const opciones = document.querySelectorAll('.opcion-sala');

                function actualizarSeleccion() {
                    opciones.forEach((opcion, i) => {
                        opcion.style.background = i === seleccion ? '#555' : '#222';
                        opcion.style.borderColor = i === seleccion ? '#00aaff' : '#777';
                    });
                }

                opciones.forEach((opcion, i) => {
                    opcion.addEventListener('click', () => {
                        seleccion = i;
                        actualizarSeleccion();
                        Swal.clickConfirm();
                    });
                });

                function mover(event) {
                    if (event.key === 'ArrowDown') {
                        event.preventDefault();
                        seleccion = (seleccion + 1) % sales.length;
                        actualizarSeleccion();
                    }

                    if (event.key === 'ArrowUp') {
                        event.preventDefault();
                        seleccion = (seleccion - 1 + sales.length) % sales.length;
                        actualizarSeleccion();
                    }

                    if (event.key === 'Enter') {
                        event.preventDefault();
                        Swal.clickConfirm();
                    }
                }

                document.addEventListener('keydown', mover);
                Swal.getPopup().addEventListener('swalClosed', () => {
                    document.removeEventListener('keydown', mover);
                });
            },
            preConfirm: () => sales[seleccion]
        });

        if (!resultado.isConfirmed) return;

        const sala = resultado.value;
        let codigo = '';

        if (sala.privada) {
            const respuestaCodigo = await Swal.fire({
                title: '🔒 Sala privada',
                text: 'Introduce el código para entrar',
                input: 'text',
                inputPlaceholder: 'Código de acceso',
                showCancelButton: true,
                confirmButtonText: 'Entrar'
            });

            if (!respuestaCodigo.isConfirmed) return;

            codigo = respuestaCodigo.value;
        }

        socket.emit('unirse-sala', {
            nombre: sala.nombre,
            codigo: codigo
        });

        const respuesta = await new Promise(resolve => socket.once('resultado-sala', resolve));

        if (!respuesta.correcto) {
            Swal.fire('Error', respuesta.mensaje, 'error');
            return;
        }

        router.push({ path: '/sala', query: { nom: respuesta.nombre } });
    }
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