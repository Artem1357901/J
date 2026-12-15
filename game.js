const canvas = document.getElementById("screen");
const engine = new BABYLON.Engine(canvas, true);
const scene = new BABYLON.Scene(engine);
scene.clearColor = new BABYLON.Color4(0.68, 0.86, 1, 1);
const camera = new BABYLON.ArcRotateCamera(
"camera", -Math.PI / 2, 0.95, 24,
new BABYLON.Vector3(0, 0, 0), scene);

new BABYLON.HemisphericLight(
"sun", new BABYLON.Vector3(0, 1, 0), scene);

const cube = BABYLON.MeshBuilder.CreateBox(
"cube", { size: 1 }, scene);

const orange = new BABYLON.StandardMaterial("orange", scene);
orange.diffuseColor = new BABYLON.Color3(1, 0.44, 0.12);
cube.material = orange;
cube.position.set(-6, 0.5, 0);

const platforms = [];
const enemies = [];
const charges = [];
const green = new BABYLON.StandardMaterial("green", scene);
green.diffuseColor = new BABYLON.Color3(0.22, 0.72, 0.43);
const blue = new BABYLON.StandardMaterial("blue", scene);
blue.diffuseColor = new BABYLON.Color3(0.12, 0.55, 0.95);
const red = new BABYLON.StandardMaterial("red", scene);
red.diffuseColor = new BABYLON.Color3(0.95, 0.18, 0.25);
const yellow = new BABYLON.StandardMaterial("yellow", scene);
yellow.diffuseColor = new BABYLON.Color3(1, 0.9, 0.1);
const ENEMY_SPEED = 1.6;
const GOAL_TEXT = "Собери все заряды и доберись до маяка";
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
    ]
];

let keys = {};
let jumpRequested = false;
window.addEventListener("keydown", (event) => {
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
const goal = document.getElementById("goal");
const livesBox = document.getElementById("lives");
const restart = document.getElementById("restart");
const SPEED = 4.5;
const JUMP = 6.8;
const GRAVITY = 16;
let vy = 0;
let grounded = true;
let lives = 3;
let state = "playing";
let level = 0;
let collected = 0;
const TOTAL_CHARGES = levels.length * 2;

function loadLevel(index)
{
    for (const e of enemies)
    {
        e.mesh.dispose();
    }
    enemies.length = 0;
    for (const c of charges)
    {
        c.mesh.dispose();
    }
    charges.length = 0;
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
    addEnemy(platforms[1]);
    addEnemy(platforms[2]);
    addCharge(platforms[1]);
    addCharge(platforms[2]);
    respawn();
    updateHUD();
}

function addCharge(p)
{
    const mesh = BABYLON.MeshBuilder.CreateSphere(
    "charge", { diameter: 0.55 }, scene);
    mesh.material = yellow;
    mesh.position.set(p.x - 0.9, p.top + 0.32, p.z);
    charges.push({ mesh, collected: false });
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

function collectCharges()
{
    for (const c of charges)
    {
        if (!c.collected)
        {
            const distance = BABYLON.Vector3.Distance(cube.position, c.mesh.position);
            if (distance < 0.9)
            {
                c.collected = true;
                c.mesh.setEnabled(false);
                collected += 1;
                updateHUD();
            }
        }
    }
}

function allChargesCollected()
{
    for (const c of charges)
    {
        if (!c.collected) return false;
    }
    return true;
}

function loseLife()
{
    lives -= 1;
    respawn();
    updateHUD();
    if (lives === 0)
        {
            finish("Проигрыш! Попробуй ещё раз.")
        }
    
}

function updateHUD() 
{
    livesBox.textContent = "Жизни: " + lives;
    scoreBox.textContent = "Заряды: " + collected + "/" + TOTAL_CHARGES;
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

function finish(text) {
state = "finished";
goal.textContent = text;}

function resetGame() 
{
    lives = 3;
    collected = 0;
    state = "playing";
    goal.textContent = GOAL_TEXT;
    loadLevel(0);
    restart.blur();
}

restart.addEventListener("click", resetGame);
resetGame();

function overPlatform(p) {
return Math.abs(cube.position.x - p.x) <= p.width / 2 &&
Math.abs(cube.position.z - p.z) <= p.depth / 2;}

function moveVertical(dt) {
if (jumpRequested && grounded) {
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
collectCharges();
if (touchEnemy())
{
    loseLife();
}
else if (cube.position.y < -4)
{
    loseLife();
}

const last = platforms[platforms.length - 1];
if (state === "playing" && grounded && overPlatform(last))
{
    if (level + 1 < levels.length)
    {
        if (allChargesCollected())
        {
            loadLevel(level + 1);
        }
    }
    else if (collected === TOTAL_CHARGES)
    {
        finish("Победа! Маяк заряжен! Все заряды собраны!")
    }

}}

scene.render();});
window.addEventListener("resize", () => engine.resize());