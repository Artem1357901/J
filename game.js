const canvas = document.getElementById("screen");
const engine = new BABYLON.Engine(canvas, true);
const scene = new BABYLON.Scene(engine);
scene.clearColor = new BABYLON.Color4(0.68, 0.86, 1, 1);
const camera = new BABYLON.ArcRotateCamera(
"camera", -Math.PI / 2, 0.95, 24,
new BABYLON.Vector3(0, 0, 0), scene);

const skyLight = new BABYLON.HemisphericLight(
"sky", new BABYLON.Vector3(0, 1, 0), scene
);
skyLight.intensity = 0.75;
const sun = new BABYLON.DirectionalLight(
"sun", new BABYLON.Vector3(-1, -2, 1), scene
);
sun.intensity = 0.55;

const cube = BABYLON.MeshBuilder.CreateBox(
"cube", { size: 1 }, scene);

const orange = new BABYLON.StandardMaterial("orange", scene);
orange.diffuseColor = new BABYLON.Color3(1, 0.44, 0.12);
cube.material = orange;
cube.position.set(-6, 0.5, 0);

const platforms = [];
const enemies = [];
const zarayd =[];
const green = new BABYLON.StandardMaterial("green", scene);
green.diffuseColor = new BABYLON.Color3(0.22, 0.72, 0.43);
const grass = new BABYLON.DynamicTexture(
"grass", { width: 128, height: 128 }, scene, true
);
const ctx = grass.getContext();
ctx.fillStyle = "#71c950";
ctx.fillRect(0, 0, 128, 128);
ctx.fillStyle = "#91df65";
ctx.fillRect(0, 0, 64, 64);
ctx.fillRect(64, 64, 64, 64);
grass.update();
green.diffuseTexture = grass;
green.diffuseColor = new BABYLON.Color3(1, 1, 1);
green.specularColor = new BABYLON.Color3(0, 0, 0);
const blue = new BABYLON.StandardMaterial("blue", scene);
blue.diffuseColor = new BABYLON.Color3(0.12, 0.55, 0.95);
const red = new BABYLON.StandardMaterial("red", scene);
red.diffuseColor = new BABYLON.Color3(0.95, 0.18, 0.25);
const decorations = [];
function makeMaterial(name, r, g, b) {
const mat = new BABYLON.StandardMaterial(name, scene);
mat.diffuseColor = new BABYLON.Color3(r, g, b);
return mat;
}
const bark = makeMaterial("bark", 0.48, 0.25, 0.12);
const leaves = makeMaterial("leaves", 0.15, 0.65, 0.28);
const stone = makeMaterial("stone", 0.54, 0.60, 0.69);
const soil = makeMaterial("soil", 0.58, 0.35, 0.18);
const cloudMat = makeMaterial("cloud", 0.94, 0.98, 1);
const ringMat = makeMaterial("ring", 0.15, 0.9, 1);
ringMat.emissiveColor = new BABYLON.Color3(0, 0.45, 0.55);
blue.emissiveColor = new BABYLON.Color3(0, 0.12, 0.25);

const ENEMY_SPEED = 1.6;
function addPlatform(x, z, width, depth, top, material) {
const mesh = BABYLON.MeshBuilder.CreateBox(
"platform", { width, height: 0.6, depth }, scene);


mesh.position.set(x, top - 0.3, z);
mesh.material = material;
platforms.push({mesh, x, z, width, depth, top });}

const levels = 
[
    [
        [-6, 0, 3, 4, 0],
        [-1.7, 0, 3, 4, 0.4],
        [2.7, 0, 3, 4, 0.9],
        [6.8, 0, 3, 4, 1.4]
    ],
    [
        [-6, -1, 3, 4, 0],
        [-1.7, 1, 3, 4, 0.4],
        [2.7, -1, 3, 4, 0.8],
        [6.8, 1, 3, 4, 1.2]
    ],
    [
        [-7, 0, 3.2, 4, 0],
        [-2.6, 1.2, 3.2, 4, 0.5],
        [1.8, -0.4, 3.2, 4, 1],
        [6.2, 0.8, 3.2, 4, 1.5]
    ]
];

let keys = {};
let jumpRequested = false;
window.addEventListener("keydown", (event) => {
if (state !== "playing") return;
keys[event.code] = true;

keys[event.code] = true;
if (event.code === "Space") {
event.preventDefault();
if (!event.repeat) jumpRequested = true;}});

window.addEventListener("keyup", (event) => {
keys[event.code] = false;});

window.addEventListener("blur", () => {
keys = {};
jumpRequested = false;});

const scoreBox = document.getElementById("score");
const hint = document.getElementById("hint");
const message = document.getElementById("message");
const restart = document.getElementById("restart");
const menu = document.getElementById("menu");
const play = document.getElementById("play");
const soundButton = document.getElementById("sound");
const openMenu = document.getElementById("openMenu");
const audio = new Audio();
audio.volume = 0.35;
let soundOn = true;
function playSound(name) {
if (!soundOn) return;
audio.src = "./sounds/" + name + ".wav";
audio.play().catch((error) => {
console.warn("Звук не запустился:", error);
});
}
soundButton.addEventListener("click", () => {
soundOn = !soundOn;
soundButton.textContent = soundOn ?
"Звук: вкл." : "Звук: выкл.";
if (!soundOn) audio.pause();
else playSound("start");
soundButton.blur();
});


const SPEED = 4.5;
const JUMP = 6.8;
const GRAVITY = 16;
let vy = 0;
let grounded = true;
let lives = 3;
let state = "playing";
let level = 0;

function addTree(p) {
const x = p.x - p.width / 2 + 0.48;
const z = p.z + p.depth / 2 - 0.48;
const trunk = BABYLON.MeshBuilder.CreateCylinder(
"trunk", { height: 0.8, diameter: 0.22 }, scene
);
trunk.position.set(x, p.top + 0.4, z);
trunk.material = bark;
const crown = BABYLON.MeshBuilder.CreateSphere(
"crown", { diameter: 0.95, segments: 8 }, scene
);
crown.position.set(x, p.top + 1.05, z);
crown.material = leaves;
decorations.push(trunk, crown);
}
function addRock(p) {
const rock = BABYLON.MeshBuilder.CreateSphere(
"rock", { diameter: 0.65, segments: 6 }, scene
);
rock.scaling.set(1, 0.6, 0.8);
rock.position.set(p.x - p.width / 2 + 0.5,
p.top + 0.195, p.z + p.depth / 2 - 0.5);
rock.material = stone;
decorations.push(rock);
}
function addBase(p) {
const base = BABYLON.MeshBuilder.CreateBox(
"base", { width: p.width, height: 0.8,
depth: p.depth }, scene
);
base.position.set(p.x, p.top - 1, p.z);
base.material = soil;
decorations.push(base);
}

function decorateLevel() {
for (const p of platforms) addBase(p);
addTree(platforms[0]);
addRock(platforms[1]);
const last = platforms[platforms.length - 1];
const ring = BABYLON.MeshBuilder.CreateTorus(
"ring", { diameter: 1.5, thickness: 0.12 }, scene
);
ring.position.set(last.x, last.top + 0.08, last.z);
ring.material = ringMat;
decorations.push(ring);
}

function addCloud(x, y, z) {
for (let i = 0; i < 3; i++) {
const puff = BABYLON.MeshBuilder.CreateSphere(
"cloud", { diameter: 1.7, segments: 12 }, scene
);
puff.position.set(x + i * 0.8, y, z);
puff.scaling.set(1, 0.55, 0.7);
puff.material = cloudMat;
}
}
addCloud(-9, 3.5, 6);
addCloud(1, 4.2, 8);
addCloud(8, 3.5, 7);

function loadLevel(index)
{
    for (const mesh of decorations) {
mesh.dispose();
}
decorations.length = 0;
    for (const e of enemies)
    {
        e.mesh.dispose();
    }
    enemies.length = 0;
    for (const p of platforms)
    {
        p.mesh.dispose();
    }
    platforms.length = 0;
    level = index;
    const map = levels[level];
    for (let i = 0; i < map.length; i++)
    {
        const [x, z, width, depth, top] = map[i];
        const material = i === map.length - 1 ? blue : green;
        addPlatform(x, z, width, depth, top, material);
    }
    decorateLevel();
addEnemy(platforms[1]);
addEnemy(platforms[2]);
    hint.textContent = "Избегай красных шаров!";
    respawn();
    updateHUD();
}

function addEnemy(p)
{
    const mesh = BABYLON.MeshBuilder.CreateSphere("enemy", { diameter: 0.9}, scene);
    mesh.material = red;
    mesh.position.set(p.x, p.top + 0.45, p.z - 1.2);
    enemies.push({ mesh, minZ: p.z - 1.2, maxZ: p.z + 1.2, direction: 1 });
}



function moveEnemies(dt)
{
    for (const e of enemies)
    {
        const pos = e.mesh.position;
        pos.z += e.direction * ENEMY_SPEED * dt;
        if (pos.z >= e.maxZ)
        {
            pos.z = e.maxZ;
            e.direction = -1;
        }
        else if (pos.z <= e.minZ)
        {
            pos.z = e.minZ;
            e.direction = 1;
        }
    }
}

function touchEnemy()
{
    for (const e of enemies)
    {
        const distance = BABYLON.Vector3.Distance(cube.position, e.mesh.position);
        if (distance < 0.95) return true;
    }
    return false;
}

function loseLife(text) {
lives -= 1;
respawn();
updateHUD();
hint.textContent = text;
if (lives === 0) {
finish("Проигрыш! Попробуй ещё раз.", "lose");
} else {
playSound("hit");
}
}


function updateHUD() 
{
    scoreBox.textContent = "Уровень: " + (level + 1) +
    "/" + levels.length + " Жизни: "  + lives;
}

function respawn() 
{
    const start = platforms[0];
    cube.position.set(start.x, start.top + 0.5, start.z);
    vy = 0;
    grounded = true;
    keys = {};
    jumpRequested = false;
}

function finish(text, soundName) {
state = "finished";
message.textContent = text;
playSound(soundName);
}


function resetGame() 
{
    lives = 3;
    state = "playing";
    message.textContent = "";
    hint.textContent = "WASD + пробел. Дойди до финиша.";
    loadLevel(0);
    restart.blur();
}


function showMenu() {
state = "menu";
keys = {};
jumpRequested = false;
audio.pause();
menu.hidden = false;
play.focus();
}
function startGame() {
menu.hidden = true;
resetGame();
play.blur();
playSound("start");
}
play.addEventListener("click", startGame);
restart.addEventListener("click", startGame);
openMenu.addEventListener("click", showMenu);
resetGame();
showMenu();


function overPlatform(p) {
return Math.abs(cube.position.x - p.x) <= p.width / 2 &&
Math.abs(cube.position.z - p.z) <= p.depth / 2;}

function moveVertical(dt) {
if (jumpRequested && grounded) {
if (jumpRequested && grounded) {
playSound("jump");
vy = JUMP;
grounded = false;
}

vy = JUMP;
grounded = false;}

jumpRequested = false;
const oldFoot = cube.position.y - 0.5;
vy -= GRAVITY * dt;
cube.position.y += vy * dt;
const newFoot = cube.position.y - 0.5;
grounded = false;
for (const p of platforms) {
if (vy <= 0 && overPlatform(p) &&
oldFoot >= p.top - 0.0001 && newFoot <= p.top) {
cube.position.y = p.top + 0.5;
vy = 0;
grounded = true;
break;}}}

engine.runRenderLoop(() => {
if (state === "playing") {
const dt = Math.min(engine.getDeltaTime() / 1000, 0.05);
const step = SPEED * dt;
if (keys["KeyA"]) cube.position.x -= step;
if (keys["KeyD"]) cube.position.x += step;
if (keys["KeyW"]) cube.position.z += step;
if (keys["KeyS"]) cube.position.z -= step;
moveVertical(dt);
moveEnemies(dt);
if (touchEnemy())
{
    loseLife("Попался! Вернись к старту.");
}
else if (cube.position.y < -4)
{
    loseLife("ТЫ упал! Попробуй снова.");
}


const last = platforms[platforms.length - 1];
if (state === "playing" && grounded && overPlatform(last))
{
    if (level + 1 < levels.length) {
playSound("next");
loadLevel(level + 1);
} else {
finish("Победа! Все уровни пройдены!", "win");
}


}}

scene.render();});
window.addEventListener("resize", () => engine.resize());

