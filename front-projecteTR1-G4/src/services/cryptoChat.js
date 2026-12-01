import JSEncrypt from 'jsencrypt';
import CryptoJS from 'crypto-js';


// GENERAR CLAVES RSA 
export function generarClaves() {
    return new Promise((resolve) => {

        const rsa = new JSEncrypt({ default_key_size: 2048 });

        rsa.getKey(() => {
            resolve({
                clavePublica: rsa.getPublicKey(),
                clavePrivada: rsa.getPrivateKey()
            });
        });

    });
}


// FIRMAR UN TEXTO
export function firmarMensaje(texto, clavePrivada) {
    const rsa = new JSEncrypt();
    rsa.setPrivateKey(clavePrivada);

    return rsa.sign(texto, CryptoJS.SHA256, 'sha256');
}


// COMPROBAR UNA FIRMA
export function verificarFirma(texto, firma, clavePublica) {
    const rsa = new JSEncrypt();
    rsa.setPublicKey(clavePublica);

    return rsa.verify(texto, firma, CryptoJS.SHA256);
}


// CIFRAR UN MENSAJE PARA VARIOS USUARIOS

export function cifrarMensaje(mensaje, usuarios, clavePrivada) {

    
    const contrasenaAES = CryptoJS.lib.WordArray.random(32).toString();

   
    const mensajeCifrado = CryptoJS.AES.encrypt(mensaje, contrasenaAES).toString();

    
    const claves = {};

    for (const usuario of usuarios) {
        const rsa = new JSEncrypt();
        rsa.setPublicKey(usuario.clavePublica);

        const contrasenaCifrada = rsa.encrypt(contrasenaAES);

        if (!contrasenaCifrada) {
            throw new Error('No se ha podido cifrar para ' + usuario.id);
        }

        claves[usuario.id] = contrasenaCifrada;
    }

    
    const firma = firmarMensaje(JSON.stringify({ mensajeCifrado, claves }), clavePrivada);

    if (!firma) {
        throw new Error('No se ha podido firmar el mensaje');
    }

    return { mensajeCifrado, claves, firma };
}


// DESCIFRAR UN MENSAJE

export function descifrarMensaje(paquete, miId, clavePrivada, clavePublicaEmisor) {
    try {

        const textoFirmado = JSON.stringify({
            mensajeCifrado: paquete.mensajeCifrado,
            claves: paquete.claves
        });

        if (!verificarFirma(textoFirmado, paquete.firma, clavePublicaEmisor)) {
            return null;
        }

     
        const rsa = new JSEncrypt();
        rsa.setPrivateKey(clavePrivada);

        const contrasenaAES = rsa.decrypt(paquete.claves[miId]);

        if (!contrasenaAES) {
            return null; // el mensaje no era para nosotros
        }

       
        const texto = CryptoJS.AES.decrypt(paquete.mensajeCifrado, contrasenaAES)
            .toString(CryptoJS.enc.Utf8);

        return texto || null;

    } catch (error) {
        return null;
    }
}