<script setup>
import { ref } from 'vue';
import { socket } from '@/services/socket';

// Avisos a LoginView:
//  - compte-preparat: registro, paso 1 hecho (falta crear el personaje)
//  - sessio-iniciada: login correcto (el usuario ya existe)
const emit = defineEmits(['compte-preparat', 'sessio-iniciada']);

let registrar = ref(false);
let iniciarSesion = ref(false);

let correo = ref('');
let contrasena = ref('');
let repetirContrasena = ref('');
let error = ref('');
let carregant = ref(false);

function tornar() {
    registrar.value = false;
    iniciarSesion.value = false;
    contrasena.value = '';
    repetirContrasena.value = '';
    error.value = '';
}

// Conecta con el servidor si todavía no lo está
async function conectar() {
    if (!socket.connected) {
        socket.connect();
        await new Promise(resolve => socket.once('connect', resolve));
    }
}

// ---------- REGISTRARSE (paso 1) ----------
async function enviarRegistro() {
    error.value = '';

    // Comprobaciones rápidas antes de molestar al servidor
    if (correo.value.trim() === '') {
        error.value = 'Escriu el teu correu';
        return;
    }
    if (contrasena.value.length < 8) {
        error.value = 'La contrasenya ha de tenir com a mínim 8 caràcters';
        return;
    }
    if (contrasena.value !== repetirContrasena.value) {
        error.value = 'Les contrasenyes no coincideixen';
        return;
    }

    carregant.value = true;
    await conectar();

    // El servidor decide si el correo es válido y si está libre
    socket.once('resultat-comprovar-correu', (resultado) => {
        carregant.value = false;

        if (resultado.correcto) {
            emit('compte-preparat', {
                correo: correo.value.trim().toLowerCase(),
                contrasena: contrasena.value
            });
        } else {
            error.value = resultado.mensaje;
        }
    });

    socket.emit('comprovar-correu', correo.value);
}

// ---------- INICIAR SESIÓN ----------
async function enviarLogin() {
    error.value = '';

    if (correo.value.trim() === '' || contrasena.value === '') {
        error.value = 'Escriu el correu i la contrasenya';
        return;
    }

    carregant.value = true;
    await conectar();

    socket.once('resultado-login', (resultado) => {
        carregant.value = false;

        if (resultado.correcto) {
            emit('sessio-iniciada', resultado.usuario);
        } else {
            error.value = resultado.mensaje;
        }
    });

    socket.emit('login', {
        correo: correo.value.trim().toLowerCase(),
        contrasena: contrasena.value
    });
}
</script>

<template>
    <!-- Elegir: registrarse o iniciar sesión -->
    <div v-if="registrar === false && iniciarSesion === false">
        <button @click="registrar = true">Registrar-se</button>
        <button @click="iniciarSesion = true">Iniciar sessió</button>
    </div>

    <!-- Registrarse: paso 1 -->
    <div v-if="registrar === true">
        <form @submit.prevent="enviarRegistro">
            <label for="correo">Correu electrònic:</label>
            <input type="email" id="correo" v-model="correo" autocomplete="email">

            <label for="contrasena">Contrasenya:</label>
            <input type="password" id="contrasena" v-model="contrasena" autocomplete="new-password">

            <label for="repetirContrasena">Repeteix la contrasenya:</label>
            <input type="password" id="repetirContrasena" v-model="repetirContrasena" autocomplete="new-password">

            <p v-if="error">{{ error }}</p>

            <button type="submit" :disabled="carregant">
                {{ carregant ? 'Comprovant...' : 'Continuar →' }}
            </button>
            <button type="button" @click="tornar">← Tornar</button>
        </form>
    </div>

    <!-- Iniciar sesión -->
    <div v-if="iniciarSesion === true">
        <form @submit.prevent="enviarLogin">
            <label for="loginCorreo">Correu electrònic:</label>
            <input type="email" id="loginCorreo" v-model="correo" autocomplete="email">

            <label for="loginContrasena">Contrasenya:</label>
            <input type="password" id="loginContrasena" v-model="contrasena" autocomplete="current-password">

            <p v-if="error">{{ error }}</p>

            <button type="submit" :disabled="carregant">
                {{ carregant ? 'Comprovant...' : 'Entrar →' }}
            </button>
            <button type="button" @click="tornar">← Tornar</button>
        </form>
    </div>
</template>

<style scoped>
</style>