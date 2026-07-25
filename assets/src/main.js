import FrogScene from './FrogScene.js';

const config = {
  type: Phaser.AUTO,
  width: window.innerWidth,
  height: window.innerHeight,
  physics: {
    default: 'arcade',
    arcade: { gravity: { y: 600 }, debug: true }
  },
  scene: [FrogScene]
};

new Phaser.Game(config);