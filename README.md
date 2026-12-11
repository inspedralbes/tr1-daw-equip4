# Pixel Plaza

## Integrants

- Llorenç Carnicer Fuster
- Humberto Minaya Ramos
- Patrick Alberto Nima Ramirez
- Roberto Lotreanu
- Juan Carlos Diaz Dual

## Què és

Pixel Plaza és un institut virtual en 2D. Inicies sessió, tries un avatar i et mous pel mapa de l'institut amb els altres usuaris. Quan entres a una aula, et connectes a la videotrucada de l'aula i pots xatejar, compartir pantalla i fer servir la pissarra.

## Què es pot fer

- Registrar-se i iniciar sessió amb correu o amb Google (alumne o professor).
- Triar avatar.
- Veure al lobby els usuaris connectats i l'horari de l'alumne.
- Entrar a la sala del teu curs (ESO, DAM, DAW, SMIX o ASIX).
- Els professors poden crear reunions.
- Moure't pel mapa. Cada alumne només pot entrar a la seva aula.
- Videotrucada a cada aula, amb micro, càmera i compartir pantalla.
- Xat xifrat (aula, sala o lobby).
- Pissarra compartida a cada aula.
- Dreceres amb Shift: Q lobby, W la meva aula, E zona de descans, R sala de professors.

## Tecnologies

Vue 3, Pinia, Phaser 3, Node.js, Socket.IO, WebRTC (Simple-Peer), MySQL i Docker.

## Com arrencar-lo

```bash
# Base de dades
cd docker
docker compose up -d mysql

# Backend
cd ../backend
npm install
npm run dev

# Frontend
cd ../front-projecteTR1-G4
npm install
npm run dev
```

Després obrir http://localhost:5173

## Enllaços

- **Taiga:** https://tree.taiga.io/project/a25juadiadua-projecte-tr01-g4/timeline
- **Penpot:** https://design.penpot.app/?screen=viewer&file-id=7d3e61e0-34c6-81f6-8008-fe656b8ea722&page-id=7d3e61e0-34c6-81f6-8008-fe656b8ea723&section=interactions&index=0&share-id=7cf0c611-6a89-4da4-b640-5cc7ae03c675
- **Producció:** https://plaza.daw.inspedralbes.cat/

## Estat

El projecte està gairebé acabat. Funciona el login, el lobby, les sales, el mapa amb les aules, la videotrucada, compartir pantalla, el xat, la pissarra i l'horari.

## Més documentació

- `doc/README.md`: com està fet i com desplegar-lo.
- `doc/protocol-comunicacio.md`: els missatges de Socket.IO.
- `doc/moviment-personatge-phaser.md`: com es mou el personatge.
