<script setup>
import { ref } from 'vue';
import CmpLogin from '@/components/cmpLogin.vue';
import CmpCreacionUsuario from '@/components/cmpCreacionUsuario.vue';

//(login o registro) o 'personatge' (crear el personaje)
let pas = ref('acces');

// Si viene del registro: correo y contraseña de la cuenta nueva
let compteNou = ref(null);

// Si viene del login: datos del usuario que ya existe
let usuariLogin = ref(null);

// Registro, paso 1 hecho
function compteFet(dades) {
    compteNou.value = dades;
    usuariLogin.value = null;
    pas.value = 'personatge';
}

// Login correcto
function sessioIniciada(usuari) {
    usuariLogin.value = usuari;
    compteNou.value = null;
    pas.value = 'personatge';
}
</script>

<template>
    <div>
        <!-- Paso 1: login o registro -->
        <CmpLogin
            v-if="pas === 'acces'"
            @compte-preparat="compteFet"
            @sessio-iniciada="sessioIniciada"
        />

        <!-- Paso 2: crear el personaje -->
        <CmpCreacionUsuario
            v-if="pas === 'personatge'"
            :compte-nou="compteNou"
            :usuari-login="usuariLogin"
        />
    </div>
</template>

<style scoped>
</style>