# Pixel Plaza — Documentació tècnica

## 1. Què fa el projecte

És un institut virtual en 2D on els usuaris es mouen pel mapa i, quan entren a una aula, poden parlar per videotrucada, xatejar i fer servir la pissarra.

## 2. Com està fet

- **Vue 3:** les pantalles.
- **Pinia:** guarda l'estat de la càmera i el micro, i les claus del xat.
- **Phaser 3:** el mapa i el moviment dels personatges.
- **Node.js + Socket.IO:** el servidor i els missatges en temps real.
- **WebRTC (Simple-Peer):** el vídeo i l'àudio.
- **MySQL:** usuaris, grups i horaris.
- **Docker:** per aixecar-ho tot.

Vue i el servidor es parlen amb Socket.IO. El vídeo no passa pel servidor: va directament d'un navegador a l'altre amb WebRTC. El servidor només ajuda a connectar-los.

### Carpetes

```
backend/src/managers/    Lògica (usuaris, login, grups, horaris)
backend/src/sockets/     Missatges de Socket.IO
front-projecteTR1-G4/src/
  components/            Canvas, xat, videotrucada, pissarra...
  views/                 Login, lobby i sala
  phaser/                Personatge, mapes, jugadors i aules
  services/              Socket i xifrat del xat
  stores/                Stores de Pinia
  assets/main.css        Colors i lletra comuns
docker/                  Docker Compose i base de dades
doc/                     Documentació
```

A `doc/` també hi ha el diagrama del sistema, el flux de l'usuari i els wireframes.

## 3. Arrencar-lo en local

```bash
git clone https://github.com/inspedralbes/tr1-daw-equip4.git
cd tr1-daw-equip4

cd docker
docker compose up -d mysql

cd ../backend
npm install
npm run dev        # port 3000

cd ../front-projecteTR1-G4
npm install
npm run dev        # port 5173
```

## 4. Desplegament

```bash
cp docker/.env.example docker/.env
docker compose --env-file docker/.env -f docker/docker-compose.yml up --build -d
```

Abans de desplegar, cal canviar al `docker/.env` les contrasenyes de MySQL, el `CODI_PROFE` (codi per registrar-se com a professor) i les dades de Google si es fa servir.

La base de dades es crea amb `docker/mysql/init.sql` la primera vegada.

Per veure la base de dades amb Adminer (http://localhost:8081):

```bash
docker compose --env-file docker/.env -f docker/docker-compose.yml --profile dev up -d
```

Per aturar-ho:

```bash
docker compose --env-file docker/.env -f docker/docker-compose.yml down
```

Amb `down -v` també s'esborra la base de dades.

## 5. Comunicació

Tot va per Socket.IO. Els missatges estan explicats a `protocol-comunicacio.md`.
