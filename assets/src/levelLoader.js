export function getRandomLevelKey() {
  return ['level1','level2','level3'][Math.floor(Math.random()*3)];
}

export function loadNextLevel(scene) {
    clearLevel(scene);
    
    scene.currentLevelKey = getRandomLevelKey();
    const levelData = scene.cache.text.get(scene.currentLevelKey);
    
    loadLevel(scene, levelData);
    
    if (scene.square && scene.square.body) {
        scene.square.body.enable = true;
        scene.square.setVelocity(0, 0);
        scene.square.x = 350;
        scene.square.y = 100;
    }
    
    scene.finishReached = false;
    scene.onGround = false;
}

export function loadLevel(scene, levelData) {
    function makePlatform(scene, x, y, displayWidth, displayHeight) {
        displayWidth = displayWidth || 200;
        displayHeight = displayHeight || 30;

        var p = scene.physics.add.staticImage(x, y, null);
        p.displayWidth = displayWidth;
        p.displayHeight = displayHeight;
        p.setOrigin(0.5, 0.5);

        p.body.setSize(p.displayWidth, p.displayHeight);
        p.body.setOffset(-p.displayWidth / 2 + 15, -39);

        scene.levelObjects.push(p);

        var g = scene.add.graphics();
        g.fillStyle(0x00ff00, 1);
        g.fillRect(p.x - p.displayWidth / 2, p.y - p.displayHeight / 2, p.displayWidth, p.displayHeight);
        scene.levelGraphics.push(g);

        var collider = scene.physics.add.collider(scene.square, p, function (squareObj, platformObj) {
            if (squareObj.body.touching.down && platformObj.body.touching.up) {
                scene.square.setVelocity(0, 0);
                scene.onGround = true;
            }
        });
        scene.levelColliders.push(collider);

        return p;
    }

    if (!levelData) {
        console.error('Missing level data for', currentLevelKey);
        return;
    }

    levelData = levelData.replace(/\r/g, '').trim();
    var lines = levelData.split('\n');

    var tileWidth = window.innerHeight / 8;
    var tileHeight = window.innerHeight / 8;
    var levelWidth = lines[0].length * tileWidth;
    var levelHeight = lines.length * tileHeight;

    scene.cameras.main.setBounds(0, 0, levelWidth, levelHeight);
    scene.physics.world.setBounds(0, 0, levelWidth, levelHeight);

    for (var row = 0; row < lines.length; row++) {
        var line = lines[row].trim();
        for (var col = 0; col < line.length; col++) {
            var char = line[col];
            var x = col * tileWidth + tileWidth / 2;
            var y = row * tileHeight + tileHeight / 2;

            if (char === 'P') {
                makePlatform(scene, x, y, tileWidth, tileHeight);
            } else if (char === 'F') {
                scene.finishLine = scene.physics.add.staticImage(x, y, null);
                scene.finishLine.displayWidth = tileWidth;
                scene.finishLine.displayHeight = tileHeight;
                scene.finishLine.setOrigin(0.5, 0.5);
                scene.finishLine.body.setSize(scene.finishLine.displayWidth, scene.finishLine.displayHeight);
                scene.finishLine.body.setOffset(-scene.finishLine.displayWidth / 2 + 15, -scene.finishLine.displayHeight / 2 + 15);
                scene.levelObjects.push(scene.finishLine);

                var fg = scene.add.graphics();
                fg.fillStyle(0xffffff, 1);
                fg.fillRect(scene.finishLine.x - scene.finishLine.displayWidth/2, scene.finishLine.y - scene.finishLine.displayHeight/2, scene.finishLine.displayWidth, scene.finishLine.displayHeight);
                scene.levelGraphics.push(fg);

                var overlap = scene.physics.add.overlap(scene.square, scene.finishLine, function (sq, f) {
                    if (!scene.finishReached) {
                        scene.finishReached = true;
                        console.log("Finish reached!");
                        if (scene.square && scene.square.body) {
                            scene.square.setVelocity(0, 0);
                            scene.square.body.enable = false;
                        }

                        scene.time.delayedCall(2000, () => {
                            loadNextLevel(scene);
                        });
                    }
                }, null, scene);
                scene.levelColliders.push(overlap);
            }
        }
    }
}

export function clearLevel(scene) {
    scene.levelColliders.forEach(function(c) {
        if (c && c.destroy) {
            c.destroy();
        }
    });
    scene.levelColliders = [];

    scene.levelObjects.forEach(function(obj) {
        if (obj && obj.destroy) {
            obj.destroy();
        }
    });
    scene.levelObjects = [];

    scene.levelGraphics.forEach(function(g) { g.destroy(); });
    scene.levelGraphics = [];

    scene.finishLine = null;
}