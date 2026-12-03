// Tots els grups de l'institut: a quina sala són i quina aula del mapa tenen.
// És l'únic lloc on es defineixen; authManager i salaSocket ho llegeixen d'aquí.

const CURSOS_ESO = ['1r ESO', '2n ESO', '3r ESO', '4t ESO'];
const LLETRES = ['A', 'B', 'C', 'D'];
const CICLES = ['DAM', 'DAW', 'SMIX', 'ASIX'];

const grupsESO = CURSOS_ESO.flatMap(curs =>
    LLETRES.map((lletra, i) => ({
        codi: curs + ' ' + lletra,      // '1r ESO A'
        nom: curs + ' ' + lletra,       // el que es veu a la pantalla
        sala: curs,                     // '1r ESO'
        aula: 'Aula_' + (i + 1)         // A → Aula_1, B → Aula_2...
    }))
);

const grupsCicles = CICLES.flatMap(cicle => [
    { codi: cicle + '1', nom: '1r ' + cicle, sala: cicle, aula: 'Aula_1' },   // 'DAM1' → 1r DAM
    { codi: cicle + '2', nom: '2n ' + cicle, sala: cicle, aula: 'Aula_2' }    // 'DAM2' → 2n DAM
]);

export const GRUPS = [...grupsESO, ...grupsCicles];

export function buscarGrup(codi) {
    return GRUPS.find(g => g.codi === codi) || null;
}