import { OAuth2Client } from 'google-auth-library';

// El Client ID de Google Cloud (va en el .env del backend)
const CLIENT_ID = process.env.GOOGLE_CLIENT_ID;

// Opcional: solo dejar entrar correos de un dominio, p. ej. inspedralbes.cat
const DOMINI = process.env.GOOGLE_DOMINI || '';

const client = new OAuth2Client(CLIENT_ID);

// Comprueba con Google que el token es auténtico y saca el correo y el nombre.
// Nunca nos fiamos de un correo que envíe el navegador directamente.
export async function verificarTokenGoogle(token) {

    if (!CLIENT_ID) {
        return { correcto: false, mensaje: "El login amb Google no està configurat" };
    }

    if (typeof token !== 'string') {
        return { correcto: false, mensaje: "No s'ha pogut verificar el compte de Google" };
    }

    try {
        const ticket = await client.verifyIdToken({
            idToken: token,
            audience: CLIENT_ID      // el token tiene que ser para NUESTRA app
        });

        const datos = ticket.getPayload();

        if (!datos.email || !datos.email_verified) {
            return { correcto: false, mensaje: 'El correu de Google no està verificat' };
        }

        if (DOMINI && !datos.email.endsWith('@' + DOMINI)) {
            return { correcto: false, mensaje: 'Només es pot entrar amb un correu @' + DOMINI };
        }

        return {
            correcto: true,
            perfil: {
                correo: datos.email,
                nombre: datos.name || ''
            }
        };

    } catch (error) {
        return { correcto: false, mensaje: "No s'ha pogut verificar el compte de Google" };
    }
}