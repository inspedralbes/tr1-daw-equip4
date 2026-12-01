import { defineStore } from 'pinia';
import { ref } from 'vue';

export const useClavesStore = defineStore('claves', () => {

    
    const clavePublica = ref(null);
    const clavePrivada = ref(null);

    
    function guardarClaves(claves) {
        clavePublica.value = claves.clavePublica;
        clavePrivada.value = claves.clavePrivada;
    }

    // Lo que pueden usar los componentes
    return {
        clavePublica,
        clavePrivada,
        guardarClaves
    };
});