<script setup>
import { useRouter } from 'vue-router';

const router = useRouter();

function anarAlRegistre() {
    router.push('/');
}
</script>

<template>
    <div class="pagina-error">
        <div class="targeta-error">

            <span class="etiqueta">INSTITUT VIRTUAL</span>

            <h1>Ups! <span>No estàs registrat</span></h1>

            <p>Per entrar a Pixel Plaza primer has de crear el teu usuari.</p>

            <button @click="anarAlRegistre">Crear usuari →</button>

        </div>
    </div>
</template>

<style scoped>
.pagina-error {
    min-height: 100vh;
    background: linear-gradient(135deg, #dce8ff, #f2e9ff);
    display: flex;
    justify-content: center;
    align-items: center;
    font-family: Arial, sans-serif;
}

.targeta-error {
    background: white;
    max-width: 450px;
    padding: 35px;
    border-radius: 22px;
    box-shadow: 0 10px 35px rgba(50, 50, 100, 0.15);
    text-align: center;
}

.etiqueta {
    color: #6475d9;
    font-size: 12px;
    font-weight: bold;
    letter-spacing: 3px;
}

h1 {
    color: #30334b;
}

h1 span {
    color: #6475d9;
}

p {
    color: #888;
}

button {
    width: 100%;
    padding: 16px;
    margin-top: 15px;
    border: none;
    border-radius: 12px;
    background: #6475d9;
    color: white;
    font-size: 16px;
    font-weight: bold;
    cursor: pointer;
}

button:hover {
    background: #4d5fc5;
}
</style>