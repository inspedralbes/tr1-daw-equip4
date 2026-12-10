# Protocol de comunicació

Aquí hi ha els missatges de Socket.IO que s'envien el navegador i el servidor.

- **C→S:** el navegador ho envia al servidor.
- **S→C:** el servidor ho envia al navegador.

## 1. Usuaris

| Missatge | Direcció | Per a què serveix |
|---|---|---|
| `comprovar-correu` | C→S | Mirar si el correu es pot fer servir |
| `resultat-comprovar-correu` | S→C | Resposta |
| `demanar-grups` / `llista-grups` | C↔S | Llista de grups per al registre |
| `registre` / `resultado-registre-compte` | C↔S | Crear un compte |
| `login` / `resultado-login` | C↔S | Iniciar sessió |
| `login-google`, `registre-google` / `resultado-login-google` | C↔S | Entrar amb Google |
| `registrar-usuari` / `resultado-registre` | C↔S | Entrar al lobby amb l'avatar |
| `demanar-usuaris`, `obtenir-usuaris` / `llista-usuaris` | C↔S | Usuaris connectats |
| `moure` | C→S | La meva posició |
| `usuari-mogut` | S→C | Posició d'un altre usuari (només id, x, y i direcció) |

## 2. Sales i aules

| Missatge | Direcció | Per a què serveix |
|---|---|---|
| `demanar-sales` / `llista-sales` | C↔S | Sales que hi ha |
| `crear-sala` | C→S | Crear una reunió (només professors) |
| `unirse-sala` | C→S | Entrar a una sala |
| `resultado-sala` | S→C | Si s'ha pogut entrar o crear |
| `demanar-info-sala` / `info-sala` | C↔S | A quines aules puc entrar |
| `entrar-aula` / `sortir-aula` | C→S | Entro o surto d'una aula |
| `aula-denegada` | S→C | No pots entrar a aquesta aula |
| `teletransportar` | C→S | Dreceres amb Shift |
| `sortir-sala` | C→S | Tornar al lobby |
| `tancar-reunio` / `sala-tancada` | C↔S | Tancar una reunió |

## 3. Videotrucada

Cada aula té la seva trucada. Quan entres a l'aula t'hi connectes i quan en surts la deixes.

Socket.IO només serveix perquè els navegadors es trobin. El vídeo i l'àudio van per WebRTC, directament entre navegadors.

| Missatge | Direcció | Per a què serveix |
|---|---|---|
| `unir-trucada` | C→S | Entrar a la trucada de l'aula |
| `usuaris-trucada` | S→C | Qui hi ha dins |
| `senyal` | C→S→C | Dades de Simple-Peer per connectar dos usuaris |
| `sortir-trucada` | C→S | Sortir de la trucada |
| `surt-trucada` | S→C | Algú ha sortit (es treu el seu vídeo) |
| `compartir-pantalla` | C→S | Començo o deixo de compartir pantalla |
| `pantalla-compartida` | S→C | Qui està compartint a l'aula |

Només pot compartir pantalla una persona per aula. Els altres la poden veure en gran amb el botó «Ver pantalla compartida».

## 4. Xat

Els missatges es xifren al navegador i el servidor només els passa, no els pot llegir. No es guarden enlloc.

| Missatge | Direcció | Per a què serveix |
|---|---|---|
| `enviar-missatge` | C→S | Enviar un missatge |
| `nou-missatge` | S→C | Rebre un missatge |

Si estàs en una aula, el reben els de l'aula. Al passadís, tota la sala. Al lobby, els del lobby.

## 5. Pissarra

Cada aula té la seva pissarra. Quan ets dins d'una aula surt el botó «Abrir pizarra».

| Missatge | Direcció | Per a què serveix |
|---|---|---|
| `pizarra:entrar` | C→S | Obrir la pissarra |
| `pizarra:estado` | S→C | El que ja hi ha dibuixat |
| `pizarra:trazo` | C→S→C | Un traç nou |
| `pizarra:borrar` | C→S | Esborrar-la |
| `pizarra:cursor` | C→S→C | On és el ratolí dels altres |
| `pizarra:cursor-eliminar` | S→C | Algú ha tancat la pissarra |
| `pizarra:salir` | C→S | Tancar la pissarra |

## 6. Horari

| Missatge | Direcció | Per a què serveix |
|---|---|---|
| `demanar-horari-alumne` | C→S | Demanar l'horari del meu grup |
| `resultat-horari` | S→C | L'horari de la setmana |

## 7. Quan algú es desconnecta

- Desapareix de la llista d'usuaris.
- Si era en una trucada, els altres deixen de veure el seu vídeo.
- Si compartia pantalla, es deixa de compartir.
