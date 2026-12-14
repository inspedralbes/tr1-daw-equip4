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


// ¿El cuerpo del personaje, con el sprite en (x, y), toca algún obstáculo?
function xocaAmbObstacle(escena, x, y) {
    const sprite = escena.personatge.sprite;
    const cos = sprite.body;

    // El cuerpo físico está desplazado respecto al centro del sprite (a los pies)
    const centreX = x + (cos.center.x - sprite.x);
    const centreY = y + (cos.center.y - sprite.y);
    const marge = 2;

    const esquerra = centreX - cos.width / 2 - marge;
    const dalt = centreY - cos.height / 2 - marge;
    const amplada = cos.width + marge * 2;
    const alcada = cos.height + marge * 2;

    return (escena.obstaclesColisio || []).some(function (o) {
        return esquerra < o.x + o.width && esquerra + amplada > o.x &&
               dalt < o.y + o.height && dalt + alcada > o.y;
    });
}

// Busca el punto libre más cercano al centro de la zona (en espiral),
// para no teletransportar al personaje dentro de una mesa o una pared.
export function posicioLliure(escena, zona) {
    const centreX = zona.x + zona.width / 2;
    const centreY = zona.y + zona.height / 2;
    const pas = 12;

    for (let anell = 0; anell <= 25; anell++) {
        for (let dx = -anell; dx <= anell; dx++) {
            for (let dy = -anell; dy <= anell; dy++) {
                // Solo el borde del anillo (el interior ya se ha probado)
                if (Math.max(Math.abs(dx), Math.abs(dy)) !== anell) continue;

                const x = centreX + dx * pas;
                const y = centreY + dy * pas;

                const dinsZona = x >= zona.x && x <= zona.x + zona.width &&
                                 y >= zona.y && y <= zona.y + zona.height;

                if (dinsZona && !xocaAmbObstacle(escena, x, y)) {
                    return { x: x, y: y };
                }
            }
        }
    }

    return { x: centreX, y: centreY };
}
