// Phaser Arcade Physics. Dentro de preload():
// this.load.image('escuelaTiles', 'assets/escuela/tileset_escuela.png');
// this.load.tilemapTiledJSON('escuelaMap', 'assets/escuela/escuela.json');
// Dentro de create(), con el sprite player ya creado:
export function crearEscuela(scene, player) {
  const map = scene.make.tilemap({key:'escuelaMap'});
  const tiles = map.addTilesetImage('escuela','escuelaTiles');
  map.createLayer('Fondo',tiles,0,0);
  const solids = scene.physics.add.staticGroup();
  for (const o of map.getObjectLayer('Colisiones').objects) {
    const zone = scene.add.zone(o.x+o.width/2,o.y+o.height/2,o.width,o.height);
    scene.physics.add.existing(zone,true);
    solids.add(zone);
  }
  scene.physics.add.collider(player,solids);
  scene.physics.world.setBounds(0,0,map.widthInPixels,map.heightInPixels);
  player.setCollideWorldBounds(true);
  const spawn = map.getObjectLayer('Interacciones').objects.find(o=>o.name==='Spawn');
  player.setPosition(spawn.x,spawn.y);
  player.setDepth(1);
  return {map,solids};
}
