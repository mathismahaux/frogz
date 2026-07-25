import { loadLevel, clearLevel, getRandomLevelKey } from './levelLoader.js';
// import { effectsPool, showEffectChoices } from './effects.js';

export default class FrogScene extends Phaser.Scene {
    constructor() {
        super({ key: 'FrogScene' });
        this.square;
        this.squareSize = 70;
        this.spaceKey;
        this.leftKey;
        this.rightKey;
        this.holdStart = 0;
        this.maxHold = 500;
        this.isCharging = false;
        this.onGround = false;
        this.jumpDirection = 1;
        this.platform;
        this.aimAngle = -90;
        this.aimLength = 120;
        this.aimGraphics;
        this.finishLine;
        this.finishReached = false;
        this.completionText;
        this.resetKey;
        this.worldWidth;
        this.effectsPool = [];
        this.currentChoices = [];
        this.choiceUI = null;
        this.forceMultiplier = 1.0;
        this.appliedEffects = [];
        this.levelGraphics = [];
        this.levelObjects = [];
        this.levelColliders = [];
        this.levelKeys = ['level1', 'level2', 'level3'];
        this.currentLevelKey;
    }

    preload () {
        this.load.image('sky', 'assets/backgrounds/space3.png');
        this.load.image('red', 'assets/particles/red.png');
        this.load.image('player_left', 'assets/sprites/player/player_left.png');
        this.load.image('player_up', 'assets/sprites/player/player_up.png');
        this.load.image('player_right', 'assets/sprites/player/player_right.png');
        this.load.text('level1', 'level1.txt');
        this.load.text('level2', 'level2.txt');
        this.load.text('level3', 'level3.txt');
    }

    create () {
 //       this.effectsPool = effectsPool;
        this.currentLevelKey = getRandomLevelKey();
        this.particles = this.add.particles('red');

        this.emitter = this.particles.createEmitter({
            speed: 75,
            scale: { start: 1, end: 0 },
            blendMode: 'ADD'
        });

        this.levelData = this.cache.text.get(this.currentLevelKey);
        this.lines = this.levelData.split('\n');
        this.tileWidth = window.innerHeight / 8;
        this.tileHeight = window.innerHeight / 8;
        this.levelDims = {
            width: this.lines[0].length * this.tileWidth,
            height: this.lines.length * this.tileHeight
        };

        this.add.tileSprite(0, 0, this.levelDims.width, this.levelDims.height, 'sky').setOrigin(0, 0);
        this.cameras.main.setBounds(0, 0, this.levelDims.width, this.levelDims.height);
        this.physics.world.setBounds(0, 0, this.levelDims.width, this.levelDims.height);

        this.squareGraphics = this.add.graphics();
        this.squareGraphics.fillStyle(0xff0000, 1);
        this.squareGraphics.fillRect(0, 0, this.squareSize, this.squareSize);
        this.squareGraphics.generateTexture('square', this.squareSize, this.squareSize);
        this.squareGraphics.destroy();

        this.square = this.physics.add.image(350, 100, 'player_up');
        this.square.setDisplaySize(this.squareSize, this.squareSize);
        this.square.setCollideWorldBounds(true);
        this.square.setImmovable(false);
        this.square.body.setAllowGravity(true);
        this.square.body.setVelocity(0, 0);

        loadLevel(this, this.levelData);

        this.emitter.startFollow(this.square);

        this.cameras.main.startFollow(this.square, true, 0.1, 0.1);

        this.aimGraphics = this.add.graphics();
        this.aimGraphics.setDepth(1000);

        this.spaceKey = this.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.SPACE);
        this.leftKey = this.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.LEFT);
        this.rightKey = this.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.RIGHT);
        this.resetKey = this.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.R);
    }

    update () {
        if (this.finishReached && this.resetKey.isDown) {
            this.finishReached = false;
            this.squareSize = 70;
            this.square.x = 350;
            this.square.y = 100;
            this.square.setVelocity(0, 0);
            this.onGround = false;
            this.isCharging = false;
            this.aimAngle = -90;
            this.forceMultiplier = 1.0;
            this.maxHold = 500;
            this.aimLength = 120;
            this.appliedEffects = [];
            this.physics.world.gravity.y = 600;
            if (this.completionText) {
                this.completionText.destroy();
                this.completionText = null;
            }
            destroyChoiceUI();
            if (this.square && this.square.body) {
                this.square.body.enable = true;
            }
        }

        if (this.onGround) {
            if (this.leftKey.isDown) {
                this.aimAngle -= 1.8;
            }
            if (this.rightKey.isDown) {
                this.aimAngle += 1.8;
            }
            this.aimAngle = Phaser.Math.Clamp(this.aimAngle, -170, -10);

            //updatePlayerTexture();
        }

        this.aimGraphics.clear();
        if (this.onGround) {
            this.aimGraphics.lineStyle(3, 0xffff00, 1);
            var rad = Phaser.Math.DegToRad(this.aimAngle);
            var sx = this.square.x;
            var sy = this.square.y;
            var ex = sx + Math.cos(rad) * this.aimLength;
            var ey = sy + Math.sin(rad) * this.aimLength;
            this.aimGraphics.beginPath();
            this.aimGraphics.moveTo(sx, sy);
            this.aimGraphics.lineTo(ex, ey);
            this.aimGraphics.strokePath();
        }

        if (this.spaceKey.isDown && !this.isCharging && this.onGround) {
            this.holdStart = this.time.now;
            this.isCharging = true;
            console.log("Charging...");
        }

        if (this.square.y + this.square.height / 2 >= this.physics.world.bounds.bottom) {
            this.onGround = true;
        }

        if (this.onGround) {
            this.square.setVelocity(0, 0);
        }

        if (this.isCharging && this.spaceKey.isUp) {
            var holdTime = Phaser.Math.Clamp(this.time.now - this.holdStart, 0, this.maxHold);
            var force = Phaser.Math.Linear(100, 600, holdTime / this.maxHold);
            var rad = Phaser.Math.DegToRad(this.aimAngle);
            var vx = Math.cos(rad) * force;
            var vy = Math.sin(rad) * force;
            this.square.setVelocity(vx, vy);
            this.onGround = false;
            this.isCharging = false;
        }
    }

    applyChoice(choice) {
        console.log("Applying effect:", choice.id);
        choice.apply(this);
        this.appliedEffects.push(choice.id);

        destroyChoiceUI();
        clearLevel(this);

        this.currentLevelKey = getRandomLevelKey();
        var levelData = scene.cache.text.get(this.currentLevelKey);
        if (!levelData) {
            console.error('Failed to load level text for', this.currentLevelKey);
            return;
        }

        loadLevel(this, levelData);

        if (this.square && this.square.body) {
            this.square.body.enable = true;
            this.square.setVelocity(0, 0);
            this.square.x = 350;
            this.square.y = 100;
        }
        this.finishReached = false;
        this.onGround = false;
    }

/*     updatePlayerTexture() {
        if (!this.square) return;

        if (this.aimAngle < -120) {
            this.square.setTexture('player_left');
        } else if (this.aimAngle > -60) {
            this.square.setTexture('player_right');
        } else {
            this.square.setTexture('player_up');
        }
    }

    destroyChoiceUI() {
        if (!this.choiceUI) return;
        this.choiceUI.overlay.destroy();
        this.choiceUI.bg.destroy();
        this.choiceUI.title.destroy();
        this.choiceUI.hint.destroy();
        this.choiceUI.buttons.forEach(function(b){ b.rect.destroy(); b.nameText.destroy(); b.descText.destroy(); });
        this.choiceUI = null;
    } */
}