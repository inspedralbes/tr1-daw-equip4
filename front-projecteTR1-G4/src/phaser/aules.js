// Mira en qué aula está el personaje y avisa al componente cuando cambia
// aulesPermeses: aulas donde puede entrar (null = no se bloquea nada)
// emit: la función emit del componente, para avisar a SalaView
export function comprovarAula(escena, aulesPermeses, emit) {
    const sprite = escena.personatge.sprite;
    const peus = sprite.body.center;

    const zona = escena.zonesAula.find(function (objecte) {
        return peus.x >= objecte.x && peus.x <= objecte.x + objecte.width &&
               peus.y >= objecte.y && peus.y <= objecte.y + objecte.height;
    });

    const aula = zona ? zona.name : null;

    // Aula prohibida: lo devolvemos donde estaba justo antes y avisamos
    if (aula && aulesPermeses && !aulesPermeses.includes(aula)) {
        sprite.body.reset(escena.ultimaPosicioPermesa.x, escena.ultimaPosicioPermesa.y);

        // Un aviso cada 1,5 s como mucho (si no, saldría en cada fotograma)
        if (escena.time.now - escena.ultimAvisAula > 1500) {
            escena.ultimAvisAula = escena.time.now;
            emit("aula-denegada", aula);
        }
        return;
    }

    // Es un sitio permitido: lo guardamos por si tenemos que volver
    escena.ultimaPosicioPermesa = { x: sprite.x, y: sprite.y };

    if (aula !== escena.aulaAnterior) {
        escena.aulaAnterior = aula;
        emit("canvi-aula", aula);
    }
}
