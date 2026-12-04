<script setup>
import { socket } from '@/services/socket';
import { ref, onMounted, nextTick } from 'vue';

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

const GOOGLE_CLIENT_ID = import.meta.env.VITE_GOOGLE_CLIENT_ID;
let botoGoogle = ref(null);   

function tornar() {
    registrar.value = false;
    iniciarSesion.value = false;
    contrasena.value = '';
    repetirContrasena.value = '';
    error.value = '';
    pintarBotoGoogle();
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

    socket.emit('comprovar-correu', correo.value.trim().toLowerCase());
}

// ---------- GOOGLE ----------

// Carrega el script de Google (només un cop)
function carregarScriptGoogle() {
    return new Promise((resolve, reject) => {
        if (window.google?.accounts?.id) {
            resolve();
            return;
        }

        const script = document.createElement('script');
        script.src = 'https://accounts.google.com/gsi/client';
        script.async = true;
        script.onload = resolve;
        script.onerror = reject;
        document.head.appendChild(script);
    });
}

// Pinta el botó "Continuar amb Google" dins del <div ref="botoGoogle">
async function pintarBotoGoogle() {
    if (!GOOGLE_CLIENT_ID) return;      // sense Client ID no es mostra

    await nextTick();                   // esperem que el <div> existeixi
    if (!botoGoogle.value || !window.google?.accounts?.id) return;

    window.google.accounts.id.renderButton(botoGoogle.value, {
        theme: 'outline',
        size: 'large',
        text: 'continue_with',
        shape: 'pill',
        width: 300
    });
}

// Google ens dona un token: l'enviem al servidor perquè el comprovi
async function rebreCredencialGoogle(resposta) {
    error.value = '';
    carregant.value = true;
    await conectar();

    socket.once('resultado-login-google', (resultado) => {
        carregant.value = false;

        if (!resultado.correcto) {
            error.value = resultado.mensaje;
            return;
        }

        if (resultado.nuevo) {
            // Compte nou: anem a crear el personatge (sense contrasenya)
            emit('compte-preparat', {
                correo: resultado.correo,
                nombre: resultado.nombre,
                google: true
            });
        } else {
            // Ja tenia compte: entra directament
            emit('sessio-iniciada', resultado.usuario);
        }
    });

    socket.emit('login-google', { credential: resposta.credential });
}

onMounted(async () => {
    if (!GOOGLE_CLIENT_ID) return;

    try {
        await carregarScriptGoogle();

        window.google.accounts.id.initialize({
            client_id: GOOGLE_CLIENT_ID,
            callback: rebreCredencialGoogle
        });

        pintarBotoGoogle();
    } catch (e) {
        console.error("No s'ha pogut carregar el login de Google", e);
    }
});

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

    <div class="pagina-login">

        <div class="targeta-login">

            <!-- CAPÇALERA -->
            <div class="capcalera">
                <span class="etiqueta">INSTITUT VIRTUAL</span>
                <h1>Benvingut a <span>Pixel Plaza</span></h1>
                <p v-if="!registrar && !iniciarSesion">Inicia sessió o crea el teu compte</p>
                <p v-if="registrar">Crea el teu compte</p>
                <p v-if="iniciarSesion">Inicia sessió amb el teu compte</p>
            </div>

            <!-- Elegir: registrarse o iniciar sesión -->
            <div v-if="registrar === false && iniciarSesion === false" class="opcions">
                <button class="boton-entrar" @click="iniciarSesion = true">Iniciar sessió</button>
                <button class="boton-secundari" @click="registrar = true">Registrar-se</button>
                 <template v-if="GOOGLE_CLIENT_ID">
                    <div class="separador"><span>o</span></div>
                    <div ref="botoGoogle" class="boto-google"></div>
                </template>

                <p v-if="carregant" class="info">Comprovant el compte de Google...</p>
                <p v-if="error" class="error">{{ error }}</p>
            </div>

            <!-- Registrarse: paso 1 -->
            <form v-if="registrar === true" @submit.prevent="enviarRegistro">

                <div class="camp">
                    <label for="correo">Correu electrònic</label>
                    <input type="email" id="correo" v-model="correo" placeholder="nom@inspedralbes.cat" autocomplete="email">
                </div>

                <div class="camp">
                    <label for="contrasena">Contrasenya</label>
                    <input type="password" id="contrasena" v-model="contrasena" placeholder="Mínim 8 caràcters" autocomplete="new-password">
                </div>

                <div class="camp">
                    <label for="repetirContrasena">Repeteix la contrasenya</label>
                    <input type="password" id="repetirContrasena" v-model="repetirContrasena" placeholder="Torna-la a escriure" autocomplete="new-password">
                </div>

                <p v-if="error" class="error">{{ error }}</p>

                <button type="submit" class="boton-entrar" :disabled="carregant">
                    <span v-if="carregant"><span class="roda"></span> Comprovant...</span>
                    <span v-else>Continuar →</span>
                </button>
                <button type="button" class="boton-tornar" @click="tornar">← Tornar</button>

            </form>

            <!-- Iniciar sesión -->
            <form v-if="iniciarSesion === true" @submit.prevent="enviarLogin">

                <div class="camp">
                    <label for="loginCorreo">Correu electrònic</label>
                    <input type="email" id="loginCorreo" v-model="correo" placeholder="nom@inspedralbes.cat" autocomplete="email">
                </div>

                <div class="camp">
                    <label for="loginContrasena">Contrasenya</label>
                    <input type="password" id="loginContrasena" v-model="contrasena" placeholder="La teva contrasenya" autocomplete="current-password">
                </div>

                <p v-if="error" class="error">{{ error }}</p>

                <button type="submit" class="boton-entrar" :disabled="carregant">
                    <span v-if="carregant"><span class="roda"></span> Comprovant...</span>
                    <span v-else>Entrar →</span>
                </button>
                <button type="button" class="boton-tornar" @click="tornar">← Tornar</button>

            </form>

        </div>

    </div>

</template>

<style scoped>

/* FONS */
.pagina-login {
    min-height: 100vh;
    background: linear-gradient(135deg, #dce8ff, #f2e9ff);
    display: flex;
    justify-content: center;
    align-items: center;
    padding: 40px 15px;
    font-family: Arial, sans-serif;
}

/* TARGETA */
.targeta-login {
    background: white;
    width: 100%;
    max-width: 550px;
    padding: 35px;
    border-radius: 22px;
    box-shadow: 0 10px 35px rgba(50, 50, 100, 0.15);
}

/* CAPÇALERA */
.capcalera {
    text-align: center;
    margin-bottom: 30px;
}

.etiqueta {
    color: #6475d9;
    font-size: 12px;
    font-weight: bold;
    letter-spacing: 3px;
}

.capcalera h1 {
    font-size: 27px;
    margin: 12px 0;
    color: #30334b;
}

.capcalera h1 span {
    color: #6475d9;
}

.capcalera p {
    color: #888;
    font-size: 14px;
}

/* OPCIONS */
.opcions {
    display: flex;
    flex-direction: column;
    gap: 12px;
}

/* GOOGLE */
.separador {
    display: flex;
    align-items: center;
    gap: 10px;
    color: #aaa;
    font-size: 13px;
    margin: 4px 0;
}

.separador::before,
.separador::after {
    content: '';
    flex: 1;
    height: 1px;
    background: #e4e6f0;
}

.boto-google {
    display: flex;
    justify-content: center;
}

.info {
    text-align: center;
    color: #6475d9;
    font-size: 14px;
    margin: 0;
}

/* CAMPS */
.camp {
    margin-bottom: 23px;
}

.camp label {
    display: block;
    font-weight: bold;
    color: #42445c;
    margin-bottom: 10px;
}

.camp input {
    width: 100%;
    padding: 13px;
    border: 2px solid #e4e6f0;
    border-radius: 10px;
    font-size: 14px;
    outline: none;
    box-sizing: border-box;
}

.camp input:focus {
    border-color: #6475d9;
}

/* ERROR */
.error {
    background: #fdecec;
    color: #c0392b;
    border: 2px solid #f5c2c0;
    border-radius: 10px;
    padding: 10px 13px;
    font-size: 14px;
    margin: 0 0 10px;
}

/* BOTÓ PRINCIPAL (igual que "Entrar a Pixel Plaza") */
.boton-entrar {
    width: 100%;
    padding: 16px;
    border: none;
    border-radius: 12px;
    background: #6475d9;
    color: white;
    font-size: 16px;
    font-weight: bold;
    cursor: pointer;
    margin-top: 10px;
    transition: 0.2s;
}

.boton-entrar:hover {
    background: #4d5fc5;
    transform: translateY(-2px);
}

.boton-entrar:disabled {
    background: #8f9ae3;
    cursor: wait;
    transform: none;
}

/* BOTÓ SECUNDARI (Registrar-se) */
.boton-secundari {
    width: 100%;
    padding: 16px;
    border: 2px solid #6475d9;
    border-radius: 12px;
    background: white;
    color: #6475d9;
    font-size: 16px;
    font-weight: bold;
    cursor: pointer;
    transition: 0.2s;
}

.boton-secundari:hover {
    background: #e9edff;
    transform: translateY(-2px);
}

/* BOTÓ TORNAR */
.boton-tornar {
    width: 100%;
    padding: 12px;
    border: none;
    background: none;
    color: #888;
    font-size: 14px;
    cursor: pointer;
    margin-top: 8px;
}

.boton-tornar:hover {
    color: #6475d9;
}

/* RODA DE CÀRREGA */
.roda {
    display: inline-block;
    width: 16px;
    height: 16px;
    border: 3px solid rgba(255, 255, 255, 0.4);
    border-top-color: white;
    border-radius: 50%;
    vertical-align: middle;
    margin-right: 8px;
    animation: girar 0.8s linear infinite;
}

@keyframes girar {
    to { transform: rotate(360deg); }
}

</style>