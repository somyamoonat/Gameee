// ============================================================================
// Steal the KITKAT — Complete Standalone JavaScript Bundle
// Source: https://github.com/js13kGames/ninja-vs-evilcorp
// ============================================================================

// --- Constants (from config/constants.json & build.js) ---
const CANVAS_WIDTH = 1600;
const CANVAS_HEIGHT = 800;
const DIFFICULTY_PROMPT_DEATH_COUNT = 3;
const LEVEL_ROWS = 20;
const LEVEL_COLS = 20;
const CELL_SIZE = 40;
const LEVEL_MESSAGE_DELAY = 1;
const TITLE_Y = 264;
const INTER_TITLE_Y = 344;
const THUNDER_INTERVAL = 5;
const GRAVITY_ACCELERATION = 4000;
const WALL_GRAVITY_ACCELERATION = 100;
const WALL_FALL_DOWN_CAP = 200;
const PLAYER_RADIUS = 15;
const PLAYER_HORIZONTAL_SPEED = 400;
const PLAYER_HORIZONTAL_FLOOR_ACCELERATION = 3000;
const PLAYER_HORIZONTAL_FLIGHT_ACCELERATION = 3000;
const COYOTE_RADIUS = 5;
const COYOTE_RADIUS_WALLJUMP = 20;
const MAX_BANDANA_LENGTH = 50;
const MAIN_MENU_BANDANA_X_INTERVAL = 5;
const BLINK_INTERVAL = 4;
const BLINK_TIME = 0.3;
const CAMERA_HALF_FOV = 0.4;
const CAMERA_MAX_DISTANCE = 400;
const GUARD_HALF_FOV = 0.7;
const GUARD_MAX_DISTANCE = 200;
const GUARD_WALKING_SPEED = 80;
const MIN_JUMP_VY = 200;
const MAX_JUMP_VY = 800;
const MAX_JUMP_HOLD_TIME = 0.2;
const RAIN_DROP_LENGTH = 20;
const MOBILE_CONTROLS_HEIGHT = 200;
const MOBILE_BUTTON_SIZE = 100;
const KEYBOARD_TAB = 9;
const KEYBOARD_ENTER = 13;
const KEYBOARD_ESC = 27;
const KEYBOARD_SPACE = 32;
const KEYBOARD_LEFT = 37;
const KEYBOARD_UP = 38;
const KEYBOARD_RIGHT = 39;
const KEYBOARD_DOWN = 40;
const KEYBOARD_RIGHT_SHIFT = 13;
const KEYBOARD_LEFT_SHIFT = 16;
const KEYBOARD_A = 65;
const KEYBOARD_B = 66;
const KEYBOARD_C = 67;
const KEYBOARD_D = 68;
const KEYBOARD_E = 69;
const KEYBOARD_F = 70;
const KEYBOARD_G = 71;
const KEYBOARD_H = 72;
const KEYBOARD_I = 73;
const KEYBOARD_J = 74;
const KEYBOARD_K = 75;
const KEYBOARD_N = 78;
const KEYBOARD_P = 80;
const KEYBOARD_Q = 81;
const KEYBOARD_R = 82;
const KEYBOARD_S = 83;
const KEYBOARD_T = 84;
const KEYBOARD_W = 87;
const KEYBOARD_X = 88;
const KEYBOARD_Y = 89;
const KEYBOARD_Z = 90;
const DEBUG = false;
const LEVEL_WIDTH = 800;
const LEVEL_HEIGHT = 800;
const TOWER_BASE_HEIGHT = 0;
const LEVEL_X = 400;

// --- src/js/debug.js ---
if (DEBUG) {
    getDebugValue = (key, defaultValue) => {
        if (!(key in sessionStorage)) {
            return defaultValue;
        }
        return JSON.parse(sessionStorage[key]);
    }

    setDebugValue = (key, x) => {
        sessionStorage[key] = JSON.stringify(x);
    }

    // In game level editor
    addEventListener('click', event => {
        const canvasCoords = CANVAS.getBoundingClientRect();
        const x = CANVAS.width * (event.pageX - canvasCoords.left) / canvasCoords.width;
        const y = CANVAS.height * (event.pageY - canvasCoords.top) / canvasCoords.height;

        if (getDebugValue('editor')) {
            const row = toCellUnit(y - TOWER_BASE_HEIGHT);
            const col = toCellUnit(x - LEVEL_X);

            if (row >= 0 && row < LEVEL_ROWS && col >= 0 && col < LEVEL_COLS) {
                G.level.definition.matrix[row][col] = !G.level.definition.matrix[row][col];
                G.level.background = null;
            }
        }
    }, false);

    addEventListener('keydown', e => {
        if (getDebugValue('editor') && e.keyCode == KEYBOARD_S) {
            prompt(
                'Level matrix',
                JSON.stringify(G.level.definition.matrix.map(row => row.map(x => !!x + 0)))
            );
        }

        if (e.keyCode == KEYBOARD_T) {
            setDebugValue('grid', !getDebugValue('grid', 0));
        }

        if (e.keyCode == KEYBOARD_N) {
            G.nextLevel();
        }
    }, false);

    const lastLogTime = performance.now();
    perfLogs = [];
    resetPerfLogs = () => perfLogs = [];
    logPerf = label => {
        if (!getDebugValue('perf')) {
            return;
        }

        const now = performance.now();
        perfLogs.push([label, now - lastTime]);
        lastTime = now;
    };
}


// --- src/js/globals.js ---
let R, // canvas context
    G, // Game instance
    w = window,
    CANVAS = g,
    DIFFICULTY_INSTRUCTION = 'Tap [DIFF] on phone to change difficulty';


// --- src/js/math.js ---
limit = (a, b, c) => b < a ? a : (b > c ? c : b);
between = (a, b, c) => b >= a && b <= c;
rnd = (min, max) => random() * (max - min) + min;
distP = (x1, y1, x2, y2) => sqrt((x1 - x2)**2 + (y1 - y2)**2);
dist = (a, b) => distP(a.x, a.y, b.x, b.y);
normalize = x => moduloWithNegative(x, PI);
angleBetween = (a, b) => atan2(b.y - a.y, b.x - a.x);
roundToNearest = (x, precision) => round(x / precision) * precision;
pick = a => a[~~(random() * a.length)];

// Modulo centered around zero: the result will be between -y and +y
moduloWithNegative = (x, y) => {
    x = x % (y * 2);
    if (x > y) {
        x -= y * 2;
    }
    if (x < -y) {
        x += y * 2;
    }
    return x;
};

// Make Math global
const math = Math;
Object.getOwnPropertyNames(math).forEach(n => w[n] = w[n] || math[n]);

TWO_PI = PI * 2;


// --- src/js/canvas-additions.js ---
const canvasProto = CanvasRenderingContext2D.prototype;

// A couple extra canvas functions
canvasProto.wrap = function(f) {
    this.save();
    f();
    this.restore();
};
canvasProto.fr = canvasProto.fillRect;
canvasProto.fs = function(x) {
    this.fillStyle = x;
};

canvasProto.roundedRectangle = function(x, y, w, h, rounded) {
    const radiansInCircle = 2 * PI;
    const halfRadians = PI;
    const quarterRadians = PI / 2;

    this.arc(rounded + x, rounded + y, rounded, -quarterRadians, halfRadians, true)
    this.arc(rounded + x, h - rounded + y, rounded, halfRadians, quarterRadians, true)
    this.arc(x + w - rounded, y + h - rounded, rounded, quarterRadians, 0, true)
    this.arc(x + w - rounded, y + rounded, rounded, 0, -quarterRadians, true)
}

canvasProto.fillCircle = function(x, y, radius) {
    this.beginPath();
    this.arc(x, y, radius, 0, PI * 2, true);
    this.fill();
};

canvasProto.outlinedText = function(s, x, y) {
    this.fillText(s, x, y);
    this.strokeText(s, x, y);
};

canvasProto.shadowedText = function(s, x, y, maxWidth) {
    this.wrap(() => {
        this.fs('#000');
        fillText(s, x, y + 5, maxWidth);
    })
    this.fillText(s, x, y, maxWidth);
};


// --- src/js/util/resizer.js ---
onresize = () => {
    var windowWidth = innerWidth,
        windowHeight = innerHeight,

        availableRatio = windowWidth / windowHeight, // available ratio
        canvasRatio = CANVAS_WIDTH / CANVAS.height, // base ratio
        appliedWidth,
        appliedHeight,
        containerStyle = t.style;

    if (availableRatio <= canvasRatio) {
        appliedWidth = windowWidth;
        appliedHeight = appliedWidth / canvasRatio;
    } else {
        appliedHeight = windowHeight;
        appliedWidth = appliedHeight * canvasRatio;
    }

    containerStyle.width = appliedWidth + 'px';
    containerStyle.height = appliedHeight + 'px';
};


// --- src/js/util/interp.js ---
linear = t => t;
easeOutQuad = t => t * (2 - t);
easeOutQuint = t => 1 + (--t) * t * t * t * t;
easeInQuint = t => t * t * t * t * t;
easeInOutCubic = t => t < .5 ? 4 * t * t * t : (t - 1) * (2 * t - 2) * (2 * t - 2) + 1;

interp = (
    obj,
    property,
    fromValue,
    toValue,
    duration,
    delay,
    easing,
    endCallback
) => {
    let progress = 0;

    const interpolation = {
        'cycle': e => {
            progress += e;

            const progressAsRatio = limit(0, (progress - (delay || 0)) / duration, 1);
            obj[property] = (easing || linear)(progressAsRatio) * (toValue - fromValue) + fromValue;

            if (progressAsRatio >= 1) {
                remove(INTERPOLATIONS, interpolation);
                endCallback && endCallback();
            }
        }
    };
    INTERPOLATIONS.push(interpolation);
};

INTERPOLATIONS = [];


// --- src/js/util/raycasting.js ---
castRay = (x, y, angle, maxDistance) => {
    const castHorizontal = castAgainstHorizontal(x, y, angle, maxDistance);
    const castVertical = castAgainstVertical(x, y, angle, maxDistance);

    let cast;
    if (!castHorizontal) {
        cast = castVertical;
    } else if(!castVertical) {
        cast = castHorizontal;
    } else {
        impact = distP(x, y, castHorizontal.x, castHorizontal.y) < distP(x, y, castVertical.x, castVertical.y) ? castHorizontal : castVertical;
    }

    if (distP(x, y, impact.x, impact.y) > maxDistance) {
        impact = {
            'x': x + cos(angle) * maxDistance,
            'y': y + sin(angle) * maxDistance
        };
    }

    return impact;
}

castAgainstHorizontal = (startX, startY, angle, maxDistance) => {
    const pointingDown = sin(angle) > 0;

    const y = ~~(startY / CELL_SIZE) * CELL_SIZE + (pointingDown ? CELL_SIZE : -0.0001);
    const x = startX + (y - startY) / tan(angle);

    const yStep = pointingDown ? CELL_SIZE : -CELL_SIZE;
    const xStep = yStep / tan(angle);

    return doCast(x, y, xStep, yStep, maxDistance);
}

castAgainstVertical = (startX, startY, angle, maxDistance) => {
    const pointingRight = cos(angle) > 0;

    const x = ~~(startX / CELL_SIZE) * CELL_SIZE + (pointingRight ? CELL_SIZE : -0.0001);
    const y = startY + (x - startX) * tan(angle);

    const xStep = pointingRight ? CELL_SIZE : -CELL_SIZE;
    const yStep = xStep * tan(angle);

    return doCast(x, y, xStep, yStep, maxDistance);
}

doCast = (startX, startY, xStep, yStep, maxDistance) => {
    let x = startX,
        y = startY;

    while (distP(x, y, startX, startY) < maxDistance) {
        if (DEBUG) {
            G.castIterations++;
        }
        if (internalHasBlock(x, y)) {
            // Got a block!
            return {
                'x': x,
                'y': y
            };
        } else if(isOut(x, y)) {
            // Out of bounds
            break;
        } else {
            x += xStep;
            y += yStep;
        }
    }

    return {
        'x': x,
        'y': y
    };
}

hasBlock = (x, y, radius = 0) => {
    return internalHasBlock(x, y) ||
        internalHasBlock(x - radius, y - radius) ||
        internalHasBlock(x - radius, y + radius) ||
        internalHasBlock(x + radius, y - radius) ||
        internalHasBlock(x + radius, y + radius);
}

internalHasBlock = (x, y) => {
    return !isOut(x, y) && G.level.definition.matrix[toCellUnit(y)][toCellUnit(x)];
}

isOut = (x, y) => {
    return !between(0, x, LEVEL_WIDTH) || !between(0, y, LEVEL_HEIGHT);
}

toCellUnit = x => ~~(x / CELL_SIZE);
toCellCoord = rowOrCol => rowOrCol * CELL_SIZE;
toMiddleCellCoord = rowOrCol => toCellCoord(rowOrCol + 0.5)


// --- src/js/util/array-utils.js ---
remove = (array, value) => {
    const index = array.indexOf(value);
    if (index >= 0) {
        array.splice(index, 1);
    }
};


// --- src/js/util/rng.js ---
createNumberGenerator = seed => {
    const ints = new Uint32Array([
        imul(seed, 0x85ebca6b),
        imul(seed, 0xc2b2ae35),
    ]);

    const generateFloat = () => {
        const s0 = ints[0];
        const s1 = ints[1] ^ s0;
        ints[0] = (s0 << 26 | s0 >> 8) ^ s1 ^ s1 << 9;
        ints[1] = s1 << 13 | s1 >> 19;
        return (imul(s0, 0x9e3779bb) >>> 0) / 0xffffffff;
    };

    return {
        'between': (a, b) => generateFloat() * (b - a) + a,
        'floating': generateFloat
    };
};


// --- src/js/util/format-time.js ---
addZeroes = x => {
    return (x < 10 ? '0' : '') + ~~x;
};

formatTime = seconds => {
    return addZeroes(~~(seconds / 60)) + ':' + addZeroes(~~seconds % 60) + '.' + addZeroes(100 * (seconds % 1));
};


// --- src/js/util/loop.js ---
loop = (func, nextFrameFunc) => {
    let lastFrame = performance.now();
    const iteration = () => {
        const n = performance.now();
        const e = min((n - lastFrame) / 1000, 1000 / 10);

        lastFrame = n;
        func(e, ~~(1 / e));

        nextFrameFunc(iteration);
    };

    iteration();
};


// --- src/js/graphics/create-canvas.js ---
const createCanvas = (w, h, instructions) => {
    const can = document.createElement('canvas');
    can.width = w;
    can.height = h;

    const ctx = can.getContext('2d');

    return instructions(ctx, can) || can;
};


// --- src/js/graphics/create-pattern.js ---
createCanvasPattern = (patternWidth, patternHeight, instructions) => {
    const x = createCanvas(patternWidth, patternHeight, instructions);
    const pattern = x.getContext('2d').createPattern(x, 'repeat');

    // Add some extra properties (background rendering needs to know the size of patterns)
    pattern.width = patternWidth;
    pattern.height = patternHeight;

    return pattern;
};


// --- src/js/graphics/pad-canvas.js ---
padCanvas = (rows, cols, anchorY, image) => createCanvas(CELL_SIZE * cols, CELL_SIZE * rows, (c, can) => {
    let y;

    y = (can.height - image.height) * anchorY;

    c.drawImage(
        image,
        (can.width - image.width) / 2,
        y
    );
});


// --- src/js/graphics/font.js ---
FONT = createCanvas(1, 1, (c) => {
    // Pick a string that will most likely have a bunch of characters
    const testText = location;

    // Measure the width for a font that we know does not exist
    c.font = '99pt d';
    const reference = c.measureText(testText).width;

    // Then measure the same width for fonts that we may support
    return [
        'Impact',
        'Arial Black'
    ].filter(fontName => {
        c.font = '99pt ' + fontName;
        return c.measureText(testText).width != reference;
    })[0] || 'serif';
});

font = size => size + 'pt ' + FONT;
italicFont = size => `italic ` + font(size);


// --- src/js/graphics/assets.js ---
GOD_RAY = createCanvas(CELL_SIZE * 0.6, CELL_SIZE * 4, (c, can) => {
    const g = c.createLinearGradient(0, 0, 0, CELL_SIZE * 4);
    g.addColorStop(0, 'rgba(255,255,255, 0)');
    g.addColorStop(0.5, 'rgba(255,255,255, 0.5)');
    g.addColorStop(1, 'rgba(255,255,255, 0)');

    c.fs(g);
    c.fr(0, 0, 99, 999);
});

HALO = createCanvas(CELL_SIZE * 4, CELL_SIZE * 4, (c, can) => {
    const g = c.createRadialGradient(can.width / 2, can.height / 2, 0, can.width / 2, can.height / 2, can.width / 2);
    g.addColorStop(0.5, 'rgba(255,255,255, 0.5)');
    g.addColorStop(1, 'rgba(255,255,255, 0)');

    c.fs(g);
    c.fr(0, 0, 999, 999);
});

RED_HALO = createCanvas(CELL_SIZE * 6, CELL_SIZE * 6, (c, can) => {
    const g = c.createRadialGradient(
        can.width / 2, can.height / 2, 0,
        can.width / 2, can.height / 2, can.width / 2
    );
    g.addColorStop(0.5, 'rgba(255,0,0, 0.5)');
    g.addColorStop(1, 'rgba(255,0,0, 0)');

    c.fs(g);
    c.fr(0, 0, 999, 999);
});

WINDOW_PATTERN = createCanvasPattern(CELL_SIZE * 2, CELL_SIZE * 2, (c, can) => {
    c.fs('#67b');
    c.fr(0, 0, 999, 999);

    c.fs('#235');
    c.fr(can.width / 10, can.height / 4, can.width * 8 / 10, can.height / 2);
});

BUILDING_PATTERN = createCanvasPattern(CELL_SIZE * LEVEL_COLS, CELL_SIZE * 10, (c, can) => {
    c.fs('#457');
    c.fr(0, 0, can.width, 999);

    // c.translate(CELL_SIZE / 4, CELL_SIZE / 4);

    c.fs(WINDOW_PATTERN);
    c.fr(0, CELL_SIZE / 4, can.width, can.height - CELL_SIZE / 2);
});

SIGN_HOLDER_PATTERN = createCanvasPattern(CELL_SIZE * 2, CELL_SIZE * 2, (c, can) => {
    c.fillStyle = c.strokeStyle = '#111';
    c.lineWidth = 4;
    c.fr(0, 0, 99, 99);
    c.clearRect(4, 4, can.width - 8, can.height - 8);

    c.beginPath();
    c.moveTo(0, 0);
    c.lineTo(99, 99);
    c.moveTo(can.width, 0);
    c.lineTo(0, can.height);
    c.stroke();
});

renderMobileArrow = () => {
    beginPath();
    moveTo(MOBILE_BUTTON_SIZE / 2, 0);
    lineTo(-MOBILE_BUTTON_SIZE / 2, MOBILE_BUTTON_SIZE / 2);
    lineTo(-MOBILE_BUTTON_SIZE / 2, -MOBILE_BUTTON_SIZE / 2);
    fill();
};


// --- src/js/graphics/details.js ---
UNPADDED_WINDOW = createCanvas(
    CELL_SIZE * 0.8,
    CELL_SIZE * 1.2,
    (c, can) => {
        // Window
        const g = c.createLinearGradient(0, 0, can.width, can.height);
        g.addColorStop(0, 'rgba(255,255,255,0)');
        g.addColorStop(0.25, 'rgba(255,255,255,0.3)');
        g.addColorStop(0.5, 'rgba(255,255,255,0.1)');
        g.addColorStop(0.75, 'rgba(255,255,255,0.3)');
        g.addColorStop(1, 'rgba(255,255,255,0)');
        c.fs(g);
        c.fr(0, 0, can.width, can.height);

        // Frame
        c.fs('#888');
        c.fr(0, 0, can.width, 2);
        c.fr(0, can.height, can.width, -2);
        c.fr(0, 0, 2, can.height);
        c.fr(can.width, 0, -2, can.height);
        c.fr(0, can.height * 0.7, can.width, 4);
    }
);

WINDOW = padCanvas(2, 1, 0.5, UNPADDED_WINDOW);

UNPADDED_DESK = createCanvas(CELL_SIZE * 1.1, CELL_SIZE * 0.5, (c, can) => {
    // Legs
    c.fs('#000');
    c.fr(2, 0, 2, can.height);
    c.fr(can.width - 2, 0, -2, can.height);

    // Top
    c.fs('#494742');
    c.fr(0, 0, 99, 4);

    // Drawers
    c.fs('#ccc');
    c.fr(4, 4, can.width / 4, can.height / 3);
    c.fr(can.width - 4, 4, -can.width / 4, can.height / 3);
});

COMPUTER = createCanvas(CELL_SIZE * 0.9, CELL_SIZE * 0.52, (c, can) => {
    const w = can.width;
    const h = can.height;

    // Crimped silver/white wrapper ends
    c.fs('#f4f4f5');
    c.fr(0, 2, 3, h - 4);
    c.fr(w - 3, 2, 3, h - 4);
    c.fs('#d4d4d8');
    for (let y = 3; y < h - 3; y += 3) {
        c.fr(0, y, 2, 1);
        c.fr(w - 2, y, 2, 1);
    }

    // Classic KitKat red wrapper body
    c.fs('#cc1417');
    c.fr(3, 1, w - 6, h - 2);

    // Subtle top/bottom shading for depth
    c.fs('#e11d21');
    c.fr(3, 1, w - 6, 4);
    c.fs('#8f0d10');
    c.fr(3, h - 5, w - 6, 4);

    // Dark wrapper outline
    c.strokeStyle = '#000';
    c.lineWidth = 1.5;
    c.strokeRect(3, 1, w - 6, h - 2);

    // White tilted oval badge in the center
    c.save();
    c.translate(w / 2, h / 2);
    c.rotate(-0.14);
    c.fillStyle = '#fff';
    c.beginPath();
    c.ellipse(0, 0, w * 0.34, h * 0.32, 0, 0, Math.PI * 2);
    c.fill();
    c.strokeStyle = '#8f0d10';
    c.lineWidth = 1;
    c.stroke();

    // Bold KitKat text
    c.fillStyle = '#cc1417';
    c.font = 'bold 7.5px Arial, sans-serif';
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    c.fillText('KitKat', 0, 0.5);
    c.restore();
});

FRAME = padCanvas(1, 1, 0.5, createCanvas(CELL_SIZE * 0.6, CELL_SIZE * 0.8, (c, can) => {
    c.fs('#925e2a');
    c.fr(0, 0, 99, 99);

    c.fs('#fcf3d7');
    c.fr(4, 4, can.width - 8, can.height - 8);

    c.fs('#ccc');
    c.fr(can.width / 2 - 5, can.height / 2 - 5, 10, 10);
}));

DESK = padCanvas(1, 2, 1, UNPADDED_DESK);

TRASH = padCanvas(1, 1, 1, createCanvas(CELL_SIZE * 0.3, CELL_SIZE * 0.4, (c, can) => {
    c.fs('#4c80be');
    c.fr(0, 0, 99, 99);

    c.fs('#78a1d6');
    c.fr(0, 0, 99, 4);
}));

OUTLET = padCanvas(1, 1, 0.75, createCanvas(CELL_SIZE * 0.2, CELL_SIZE * 0.2, (c, can) => {
    c.fs('#fff');
    c.fr(0, 0, 99, 99);
}));

LIGHT = padCanvas(3, 10, 0, createCanvas(CELL_SIZE * 5, CELL_SIZE * 3, (c, can) => {
    const g = c.createRadialGradient(can.width / 2, 0, 0, can.width / 2, 0, can.height);
    g.addColorStop(0, 'rgba(255,255,255,0.2)');
    g.addColorStop(1, 'rgba(255,255,255,0)');
    c.fs(g);

    c.beginPath();
    c.moveTo(can.width / 2, 0);
    c.arc(can.width / 2, 0, can.height, PI / 6, PI * 5 / 6, false);
    c.fill();
}));


// --- src/js/graphics/background.js ---
BUILDINGS_BACKGROUND = [
    ['#000', 600],
    ['#222', 500],
    ['#333', 300]
].map(([color, patternHeight]) => createCanvasPattern(400, patternHeight, (c, can) => {
    c.fs(color);

    const rng = createNumberGenerator(patternHeight * 5);

    let x = 0;
    while (x < can.width) {
        const buildingWidth = ~~rng.between(80, 120);
        c.fr(x, rng.floating() * 200, buildingWidth, patternHeight);
        x += buildingWidth;
    }
}));

SKY_BACKGROUND = createCanvas(1, CANVAS_HEIGHT, (c) => {
    const gradient = c.createLinearGradient(0, 0, 0, CANVAS_HEIGHT);
    gradient.addColorStop(0, '#04121d');
    gradient.addColorStop(0.55, '#0b2a3c');
    gradient.addColorStop(1, '#134048');
    return gradient;
});


// --- src/js/graphics/level-background.js ---
LEVEL_BACKGROUND_PATTERN = createCanvasPattern(CELL_SIZE * 4, CELL_SIZE * 6, (c, can) => {
    c.fs('#000');
    c.globalAlpha = 0.05;

    // Horizontal ridges
    c.fr(0, 0, CELL_SIZE * 4, 2);
    c.fr(0, CELL_SIZE * 3, CELL_SIZE * 4, 2);

    // Vertical ridges
    c.fr(0, 0, 2, CELL_SIZE * 3);
    c.fr(CELL_SIZE * 2, CELL_SIZE * 3, 2, CELL_SIZE * 10);
});

LEVEL_COLORS = [
    '#3d7c68', // holly pine green
    '#c85a5a', // warm cranberry
    '#5e93b8', // frosted winter blue
    '#7c6296', // plum sugar
    '#b58d52'  // gingerbread gold
];

darken = (color, amount = 0.5) => {
    const num = parseInt(color.slice(1), 16);
    let r = (num >> 16);
    let g = (num >> 8) & 0xff;
    let b = num & 0xff;

    return '#' + (amount * r << 16 | amount * g << 8 | amount * b).toString(16).padStart(6, '0');
};

// document.body.appendChild(createCanvas(LEVEL_COLORS.length * 100, 200, (c) => {
//     LEVEL_COLORS.forEach((color, i) => {
//         c.fillStyle = color;
//         c.fillRect(i * 100, 0, 100, 100);
//
//         c.fillStyle = darken(color);
//         c.fillRect(i * 100, 100, 100, 100);
//     });
// }));

createLevelBackground = (level) => createCanvas(LEVEL_WIDTH, LEVEL_WIDTH, (c, can) => {
    c.fs(level.backgroundColor);
    c.fr(0, 0, LEVEL_WIDTH, LEVEL_HEIGHT);

    c.fs(LEVEL_BACKGROUND_PATTERN);
    c.fr(0, 0, LEVEL_WIDTH, LEVEL_HEIGHT);

    // Add a gradient from the top left to make the background less flat
    const grad = c.createRadialGradient(0, 0, 0, 0, 0, LEVEL_WIDTH);
    grad.addColorStop(0, 'rgba(255,255,255,0.5)');
    grad.addColorStop(1, 'rgba(255,255,255,0)');
    c.fs(grad);
    c.fr(0, 0, LEVEL_WIDTH, LEVEL_HEIGHT);

    const rng = createNumberGenerator(1);

    const matrix = level.definition.matrix;

    // Map of spots that are already taken by a detail
    const taken = matrix.map((arr) => arr.slice());

    const [messageRow] = level.definition.message || [0]

    // No detail on the spawn
    // taken[level.definition.exit[0]][level.definition.exit[1]] = true;

    for (let row = 1 ; row < LEVEL_ROWS - 1 ; row++) {
        for (let col = 1 ; col < LEVEL_ROWS - 1 ; col++) {
            if (
                taken[row][col] ||
                abs(row - messageRow) < 1 ||
                abs(row - level.definition.exit[0]) < 2 && abs(col - level.definition.exit[1]) < 2
            ) {
                continue;
            }

            const maybeAdd = (image, prerender) => {
                if (rng.floating() > 0.2) {
                    return;
                }

                // return () => {
                // Make sure the spot is free
                for (let takenRow = 0 ; takenRow < image.height / CELL_SIZE ; takenRow++) {
                    for (let takenCol = 0 ; takenCol < image.width / CELL_SIZE ; takenCol++) {
                        if (taken[row + takenRow][col + takenCol]) {
                            return;
                        }
                    }
                }

                // Mark them as taken
                for (let takenRow = 0 ; takenRow < image.height / CELL_SIZE ; takenRow++) {
                    for (let takenCol = 0 ; takenCol < image.width / CELL_SIZE ; takenCol++) {
                        taken[row + takenRow][col + takenCol] = true;
                    }
                }

                //
                const x = toCellCoord(col);
                const y = toCellCoord(row);

                // Maybe do some prerendering
                if (prerender) {
                    prerender(x, y);
                }

                // Render the detail
                c.drawImage(
                    image,
                    x,
                    y
                );
            }

            const current = taken[row][col];
            const right = taken[row][col + 1];
            const below = taken[row + 1][col];
            const above = taken[row - 1][col];
            const belowBelow = taken[row + 2] && taken[row + 2][col];
            const belowRight = taken[row + 1][col + 1];

            // Trash and outlets just need floor
            if (!current && below) {
                maybeAdd(TRASH);
                maybeAdd(OUTLET);
            }

            // Lights need a ceiling to hang onto
            if (matrix[row - 1][col] && !matrix[row][col] && !matrix[row + 1][col] && !(col % 2)) {
                // No need to take extra room for lights
                c.drawImage(
                    LIGHT,
                    (col + 0.5) * CELL_SIZE - LIGHT.width / 2,
                    row * CELL_SIZE
                );
            }

            // Frames and windows need two rows
            if (!below && belowBelow) {
                maybeAdd(FRAME);
                maybeAdd(WINDOW, (x, y) => {
                    c.clearRect(
                        x + (CELL_SIZE - UNPADDED_WINDOW.width) / 2,
                        y + (CELL_SIZE * 2 - UNPADDED_WINDOW.height) / 2,
                        UNPADDED_WINDOW.width,
                        UNPADDED_WINDOW.height
                    );
                });
            }

            // Desks need one row but two columns
            if (below && !right && belowRight) {
                maybeAdd(DESK);
            }
        }
    }
});


// --- src/js/graphics/particle.js ---
class Particle {
    constructor({
        x,
        y,
        duration = 1,
        color = '#f00',
        size = [5, 5],
        alpha = [1, -1],
        onFinish
    }) {
        this.color = color;
        this.size = size;

        interp(this, 'x', x[0], x[0] + x[1], duration);
        interp(this, 'y', y[0], y[0] + y[1], duration);
        interp(this, 'alpha', alpha[0], alpha[0] + alpha[1], duration);
        interp(this, 'size', size[0], size[0] + (size[1] || 0), duration, 0, null, onFinish);
    }

    render() {
        R.globalAlpha = this.alpha;
        fs(this.color);
        fr(this.x - this.size / 2, this.y - this.size / 2, this.size, this.size);
    }
}


// --- src/js/graphics/menu.js ---
class Menu {

    constructor(title, subtitle, footer) {
        this.title = title;
        this.subtitle = subtitle;
        this.footer = footer || '';

        this.titlePosition = this.subtitlePosition = 9999;
        this.dimAlpha = 0;
        this.dim = true;
    }

    animateIn() {
        interp(this, 'titlePosition', -CANVAS_WIDTH / 2, (LEVEL_WIDTH / 2), 0.5, 0, easeOutQuint);
        interp(this, 'subtitlePosition', CANVAS_WIDTH * 3 / 2, (LEVEL_WIDTH / 2), 0.5, 1, easeOutQuint);
        interp(this, 'dimAlpha', 0, 1, 0.3);
    }

    animateOut() {
        interp(this, 'titlePosition', (LEVEL_WIDTH / 2), CANVAS_WIDTH * 3 / 2, 0.5, 0, easeInQuint);
        interp(this, 'subtitlePosition', (LEVEL_WIDTH / 2), -CANVAS_WIDTH / 2, 0.5, 0, easeInQuint, () => G.menu = null);
        interp(this, 'dimAlpha', 1, 0, 0.3, 0.2);
    }

    render() {
        translate(
            (CANVAS_WIDTH - LEVEL_WIDTH) / 2,
            (CANVAS_HEIGHT - LEVEL_HEIGHT) / 2
        );

        if (this.dim) {
            beginPath();
            rect(0, 0, LEVEL_WIDTH, LEVEL_HEIGHT);
            clip();

            // Dim
            fs('rgba(0,0,0,' + this.dimAlpha * 0.8 + ')');
            fr(0, 0, LEVEL_WIDTH, LEVEL_HEIGHT);
        }


        R.textAlign = 'center';
        R.textBaseline = 'middle';
        fs('#fff');

        R.font = italicFont(24);
        shadowedText(this.title, this.titlePosition, LEVEL_HEIGHT / 2 - 25, LEVEL_WIDTH - 48);

        R.font = italicFont(48);
        shadowedText(this.subtitle, this.subtitlePosition, LEVEL_HEIGHT / 2 + 25, LEVEL_WIDTH - 48);

        fs('#888');
        R.font = italicFont(16);
        shadowedText(this.footer, LEVEL_WIDTH / 2, LEVEL_HEIGHT - 20, LEVEL_WIDTH - 48);
    }

}


// --- src/js/graphics/render-vision.js ---
renderVision = (x, y, fromAngle, toAngle, maxDistance, color) => wrap(() => {
    R.fillStyle = R.strokeStyle = color;
    R.lineWidth = 2;

    beginPath();
    moveTo(x, y);

    const angleInterval = PI / 100;
    const subAngles = ceil(normalize(toAngle - fromAngle) / angleInterval);

    for (let i = 0 ; i <= subAngles ; i++) {
        let angle = (i / subAngles) * (toAngle - fromAngle) + fromAngle;

        // For all angles in between, round them so that it looks a bit better when the vision is
        // interpolated.
        if (i && i < subAngles) {
            angle = roundToNearest(angle, angleInterval);
        }

        const impact = castRay(x, y, angle, maxDistance);
        lineTo(impact.x, impact.y);
    }

    closePath();

    R.globalAlpha = 0.3;
    fill();

    R.globalAlpha = 0.8;
    stroke();
});


// --- src/js/graphics/create-character-body.js ---
const legLength = 6;
const visualRadius = PLAYER_RADIUS + 2;
const bodyWidth = visualRadius * 2 - 8;
const bodyHeight = visualRadius * 2 - 4;

createCharacterBody = (instructions, baseColor) => createCanvas(bodyWidth, bodyHeight + legLength, (c, can) => {
    c.fs(baseColor || '#000');

    c.beginPath();
    c.roundedRectangle(
        0,
        0,
        can.width,
        bodyHeight,
        6
    );
    c.fill();

    c.globalCompositeOperation = 'source-atop';

    instructions(c, can);
});

PLAYER_BODY = createCharacterBody((c, can) => {
    // Skin
    c.fs('#daab79');
    c.fr(can.width, 6, -bodyWidth / 2 - 4, 6);

    // Belt
    c.fs('#400');
    c.fr(0, bodyHeight - 10, 99, 4);
});

const COLORED_PLAYER_BODIES = {};
function getColoredPlayerBody(color) {
    if (!color || color === '#000') return PLAYER_BODY;
    if (!COLORED_PLAYER_BODIES[color]) {
        COLORED_PLAYER_BODIES[color] = createCharacterBody((c, can) => {
            // Suit tint
            c.fs(color);
            c.fr(0, 0, 99, 99);

            // Skin
            c.fs('#daab79');
            c.fr(can.width, 6, -bodyWidth / 2 - 4, 6);

            // Dark belt
            c.fs('rgba(0,0,0,0.45)');
            c.fr(0, bodyHeight - 10, 99, 4);

            // Subtle dark outline so bright suits pop on any floor
            c.strokeStyle = 'rgba(0,0,0,0.45)';
            c.lineWidth = 2;
            c.beginPath();
            c.roundedRectangle(1, 1, can.width - 2, bodyHeight - 2, 5);
            c.stroke();
        }, color);
    }
    return COLORED_PLAYER_BODIES[color];
}

GUARD_BODY = createCharacterBody((c, can) => {
    // Shirt
    c.fs('#a3b5ce');
    c.fr(0, 0, 99, 99);

    // Skin
    c.fs('#daab79');
    c.fr(0, 0, 99, 14);

    // Pants
    c.fs('#010640');
    c.fr(0, 25, 99, 99);

    // Tie
    c.fs('#f00');
    c.fr(bodyWidth - 6, 14, 2, 10);
});

renderCharacter = (
    context,
    clock,
    body,
    legs,
    facing,
    walking,
    jumpRatio,
    legColor
) => {
    context.scale(facing, 1);

    wrap(() => {
        // Bobbing
        if (walking) {
            context.rotate(
                sin(clock * PI * 2 / 0.25) * PI / 32
            );
        }

        // Flip animation
        context.rotate(jumpRatio * PI * 2);

        context.translate(-body.width / 2, -body.height / 2);
        context.drawImage(body, 0, 0);

        renderEyes(context, clock);

        // Festive Santa hat (for ninjas, skip guards)
        if (body !== GUARD_BODY) {
            context.save();
            // Red cone hat
            context.fillStyle = '#dc2626';
            context.beginPath();
            context.moveTo(1, 2);
            context.lineTo(body.width - 1, 2);
            context.lineTo(body.width * 0.25, -10);
            context.closePath();
            context.fill();

            // Floppy tail tip
            context.beginPath();
            context.moveTo(body.width * 0.25, -10);
            context.lineTo(-2, -6);
            context.lineTo(body.width * 0.3, -4);
            context.closePath();
            context.fill();

            // White fur brim
            context.fillStyle = '#f8fafc';
            context.fillRect(0, 0, body.width, 4);

            // White pom-pom
            context.beginPath();
            context.arc(-3, -6, 3, 0, Math.PI * 2);
            context.fill();
            context.restore();
        }
    });

    // Legs
    if (legs) {
        renderLegs(context, clock, walking, legColor);
    }
};

renderEyes = (context, clock) => {
    context.fs('#000');

    const moduloTime = clock % BLINK_INTERVAL;
    const middleBlinkTime = BLINK_INTERVAL - BLINK_TIME / 2;
    const eyeScale = min(1, max(-moduloTime + middleBlinkTime, moduloTime - middleBlinkTime) / (BLINK_TIME / 2));

    context.fr(bodyWidth - 1, 7, -4, 4 * eyeScale);
    context.fr(bodyWidth - 8, 7, -4, 4 * eyeScale);
};

renderLegs = (context, clock, walking, color) => {
    context.fs(color || '#000');

    const legLengthRatio = sin(clock * PI * 2 / 0.25) * 0.5 + 0.5;
    const leftRatio = walking ? legLengthRatio : 1
    const rightRatio = walking ? 1 - legLengthRatio : 1;
    context.fr(-8, visualRadius - legLength, 4, leftRatio * legLength);
    context.fr(8, visualRadius - legLength, -4, rightRatio * legLength);
}

renderBandana = (context, characterPosition, bandanaTrail, color) => {
    R.lineWidth = 8;
    R.strokeStyle = color || '#000';
    R.lineJoin = 'round';
    beginPath();
    moveTo(characterPosition.x, characterPosition.y);

    let remainingLength = MAX_BANDANA_LENGTH;

    for (let i = 0 ; i < bandanaTrail.length && remainingLength > 0 ; i++) {
        const current = bandanaTrail[i];
        const previous = bandanaTrail[i - 1] || characterPosition;

        const actualDistance = dist(current, previous);
        const renderedDist = min(actualDistance, remainingLength);
        remainingLength -= renderedDist;
        const ratio = renderedDist / actualDistance;

        lineTo(
            previous.x + ratio * (current.x - previous.x),
            previous.y + ratio * (current.y - previous.y)
        );
    }
    stroke();
};


// --- src/js/elements/player.js ---
class Player {
    constructor(level, x, y, meta) {
        this.level = level;
        this.x = x;
        this.y = y;
        this.spawnX = x;
        this.spawnY = y;
        this.safeX = x;
        this.safeY = y;
        this.meta = meta || null;
        this.previous = {};

        this.vX = this.vY = 0;
        this.facing = 1;
        this.walking = false;
        this.facingScale = 1;

        this.jumpHoldTime = 0;
        this.jumpReleased = true;
        this.jumpStartY = 0;
        this.jumpEndY = 0;
        this.jumpPeakTime = 0;
        this.lastLanded = {'x':0, 'y': 0};
        this.lastWallStick = {'x':0, 'y': 0, 'direction': 0};

        this.stickingToWallX = 0;

        this.clock = 0;

        this.alive = true;
        this.invulnTimer = 0;
        this.respawnTimer = 0;
        this.speedTimer = 0;
        this.ghostTimer = 0;

        this.bandanaTrail = [];
    }

    get inputState() {
        return (this.meta && this.meta.input) ? this.meta.input : remoteDown;
    }

    get landed() {
        const leftX = this.x - PLAYER_RADIUS;
        const rightX = this.x + PLAYER_RADIUS - 1; // -1 so we can't jump off a wall
        const bottomY = this.y + PLAYER_RADIUS + 1;

        return hasBlock(leftX, bottomY) || hasBlock(rightX, bottomY);
    }

    get canJump() {
        // Don't jump until the player has release the jump key
        if (!this.jumpReleased) {
            return false;
        }

        // Avoid double jumping unless we're sticking to a wall
        if (this.isRising && !this.sticksToWall) {
            return false;
        }

        // If the user hasn't landed recently, don't let us jump
        if (dist(this, this.lastLanded) > COYOTE_RADIUS && abs(this.x - this.lastWallStick.x) > COYOTE_RADIUS_WALLJUMP) {
            return false;
        }

        return true;
    }

    get isRising() {
        return this.clock < this.jumpStartTime + this.jumpPeakTime;
    }

    cycle(e) {
        if (!this.alive) {
            this.respawnTimer -= e;
            if (this.respawnTimer <= 0 && !this.level.ended) {
                this.alive = true;
                this.invulnTimer = 1.5;
                this.speedTimer = 0;
                this.ghostTimer = 0;
                const rx = this.safeX != null ? this.safeX : this.spawnX;
                const ry = this.safeY != null ? this.safeY : this.spawnY;
                this.x = rx;
                this.y = ry;
                this.vX = this.vY = 0;
                this.jumpHoldTime = 0;
                this.jumpReleased = true;
                this.jumpPeakTime = 0;
                this.stickingToWallX = 0;
                this.sticksToWall = 0;
                this.lastLanded = {'x': rx, 'y': ry};
                this.lastWallStick = {'x': 0, 'y': 0, 'direction': 0};
                this.bandanaTrail = [];
                this.spawn();
                if (this.meta && window.sendPlayerHaptic) {
                    window.sendPlayerHaptic(this.meta, 'respawn');
                }
            }
            return;
        }
        if (this.invulnTimer > 0) {
            this.invulnTimer = max(0, this.invulnTimer - e);
        }
        if (this.speedTimer > 0) {
            this.speedTimer = max(0, this.speedTimer - e);
        }
        if (this.ghostTimer > 0) {
            this.ghostTimer = max(0, this.ghostTimer - e);
        }

        let remaining = e;
        do {
            const sub = min(remaining, 1 / 60);
            remaining -= sub;
            this.subCycle(sub);
        } while (remaining > 0);
    }

    subCycle(e) {
        // Save the previous state
        this.previous.x = this.x;
        this.previous.y = this.y;
        this.previous.clock = this.clock;
        this.previous.facing = this.facing;
        this.previous.landed = this.landed;
        this.previous.jumpHoldTime = this.jumpHoldTime;

        this.clock += e;

        const holdingJump = this.inputState.jump;
        this.jumpReleased = this.jumpReleased || !holdingJump;

        if (holdingJump) {
            this.jumpHoldTime += e;
        } else {
            this.jumpHoldTime = 0;
        }

        if (holdingJump && this.canJump) {
            this.jumpReleased = false;
            this.jumpStartY = this.y;
            this.jumpStartTime = this.clock;

            if (this.sticksToWall) {
                this.vX = this.lastWallStick.direction * 800;
            }

            // Fixes a walljump issue: vY would keep accumulating even though a new jump was
            // started, causing bad physics once the jump reaches its peak.
            this.vY = 0;

            jumpSound();
        }

        if (holdingJump && !this.jumpReleased) {
            const jumpHoldRatio = min(this.jumpHoldTime, MAX_JUMP_HOLD_TIME) / MAX_JUMP_HOLD_TIME;
            const steppedRatio = max(0.33, roundToNearest(jumpHoldRatio, 0.33));
            const height = CELL_SIZE / 2 + steppedRatio * CELL_SIZE * 3;

            this.jumpPeakTime = 0.1 + 0.2 * steppedRatio;
            this.jumpEndY = this.jumpStartY - height;
        }

        if (this.isRising) {
            // Rise up
            const jumpRatio = (this.clock - this.jumpStartTime) / this.jumpPeakTime;
            this.y = easeOutQuad(jumpRatio) * (this.jumpEndY - this.jumpStartY) + this.jumpStartY;
        } else {
            // Fall down
            const gravity = this.sticksToWall && this.vY > 0 ? WALL_GRAVITY_ACCELERATION : GRAVITY_ACCELERATION;
            this.vY = max(0, this.vY + gravity * e);
            if (this.sticksToWall) {
                this.vY = min(this.vY, WALL_FALL_DOWN_CAP);
            }

            this.y += this.vY * e;
        }

        // Left/right (boosted when Speed power-up is active)
        const speedMult = this.speedTimer > 0 ? 1.45 : 1;
        let dX = 0, targetVX = 0;
        if (this.inputState.left) {
            dX = -1;
            targetVX = -PLAYER_HORIZONTAL_SPEED * speedMult;
        }
        if (this.inputState.right) {
            dX = 1;
            targetVX = PLAYER_HORIZONTAL_SPEED * speedMult;
        }

        if (this.landed && dX) {
            this.facing = dX;
        }
        if (this.facing != this.previous.facing) {
            interp(this, 'facingScale', -1, 1, 0.1);
        }
        this.walking = dX;

        const horizontalAcceleration = this.landed ? PLAYER_HORIZONTAL_FLOOR_ACCELERATION : PLAYER_HORIZONTAL_FLIGHT_ACCELERATION;
        this.vX += limit(
            -horizontalAcceleration * e,
            targetVX - this.vX,
            horizontalAcceleration * e
        );
        this.x += this.vX * e;

        this.readjust();

        if (this.landed) {
            this.lastLanded.x = this.x;
            this.lastLanded.y = this.y;
        }

        // Bandana gravity
        this.bandanaTrail.forEach(position => position.y += e * 100);

        // Bandana
        const newTrail = this.bandanaTrail.length > 100 ? this.bandanaTrail.pop() : {};
        newTrail.x = this.x - this.facing * 5;
        newTrail.y = this.y - 10 + rnd(-3, 3) * sign(this.vX);
        this.bandanaTrail.unshift(newTrail);

        // Trail
        if (!this.landed && !this.sticksToWall && this.level.clock) {
            const { renderCharacterParams, x, y } = this;

            const renderable = {
                'render': () => {
                    R.globalAlpha = renderable.alpha;
                    translate(x, y);
                    renderCharacter.apply(null, renderCharacterParams);
                }
            };

            this.level.renderables.push(renderable);
            interp(renderable, 'alpha', 0.1, 0, 0.5, 0.2, null, () => {
                remove(this.level.renderables, renderable);
            });
        }

        if (this.sticksToWall) {
            for (let i = 0 ; i < 10 ; i++) {
                this.level.particle({
                    'size': [6],
                    'color': '#fff',
                    'duration': rnd(0.4, 0.8),
                    'x': [this.x - this.sticksToWall * PLAYER_RADIUS, rnd(-20, 20)],
                    'y': [this.y + rnd(-PLAYER_RADIUS, PLAYER_RADIUS), rnd(-20, 20)]
                });
            }
        }
    }

    goToClosestAdjustment(reference, adjustments) {
        let closestAdjustment,
            closestAdjustmentDistance = 999;
        for (let i = 0 ; i < adjustments.length ; i++) {
            const distance = dist(reference, adjustments[i]);
            if (distance < closestAdjustmentDistance) {
                closestAdjustment = adjustments[i];
                closestAdjustmentDistance = distance;
            }
        }

        if (closestAdjustment) {
            this.x = closestAdjustment.x;
            this.y = closestAdjustment.y;
        }

        return closestAdjustment;
    }

    allSnapAdjustments() {
        const leftX = this.x - PLAYER_RADIUS;
        const rightX = this.x + PLAYER_RADIUS;
        const topY = this.y - PLAYER_RADIUS;
        const bottomY = this.y + PLAYER_RADIUS;

        const leftCol = toCellUnit(leftX);
        const rightCol = toCellUnit(rightX);
        const topRow = toCellUnit(topY);
        const bottomRow = toCellUnit(bottomY);

        const topLeft = hasBlock(leftX, topY);
        const topRight = hasBlock(rightX, topY);
        const bottomLeft = hasBlock(leftX, bottomY);
        const bottomRight = hasBlock(rightX, bottomY);

        const snapX = [this.previous.x, this.x];
        const snapY = [this.previous.y, this.y];
        for (let col = leftCol ; col <= rightCol ; col++) {
            snapX.push(
                col * CELL_SIZE + PLAYER_RADIUS,
                (col + 1) * CELL_SIZE - PLAYER_RADIUS - 0.0001
            );
        }
        for (let row = topRow ; row <= bottomRow ; row++) {
            snapY.push(
                row * CELL_SIZE + PLAYER_RADIUS,
                (row + 1) * CELL_SIZE - PLAYER_RADIUS - 0.0001
            );
        }

        const res = [];
        snapX.forEach((x) => snapY.forEach((y) => {
            if (!hasBlock(x, y, PLAYER_RADIUS)) {
                res.push({
                    'x': x,
                    'y': y
                });
            }
        }));
        return res;
    }

    dust(y) {
        for (let i = 0 ; i < 10 ; i++) {
            this.level.particle({
                'size': [8],
                'color': '#fff',
                'duration': rnd(0.4, 0.8),
                'x': [this.x + rnd(-PLAYER_RADIUS, PLAYER_RADIUS), rnd(-20, 20)],
                'y': [y, sign(this.y - y) * rnd(15, 10)]
            });
        }

        // This function is only called when landing or tapping, we can safely play the sound
        landSound();
    }

    spawn() {
        for (let i = 0 ; i < 100 ; i++) {
            this.level.particle({
                'size': [10, -10],
                'color': '#000',
                'duration': rnd(1, 2),
                'x': [this.x + rnd(-PLAYER_RADIUS, PLAYER_RADIUS) * 1.5, rnd(-20, 20)],
                'y': [this.y + rnd(-PLAYER_RADIUS, PLAYER_RADIUS) * 1.5, rnd(-20, 20)]
            });
        }
    }

    readjust() {
        // Desired position
        const { x, y } = this;

        const allAdjustments = this.allSnapAdjustments();
        const adjustment = this.goToClosestAdjustment(this, allAdjustments);

        if (this.landed) {
            // Landed, reset the jump
            this.vY = min(0, this.vY);

            if (!this.previous.landed) {
                this.dust(this.y + PLAYER_RADIUS);
                this.jumpStartTime = -1;
            }
            // Remember last grounded position so multiplayer respawn happens nearby
            if (this.alive && this.invulnTimer <= 0 && !this.level.ended) {
                this.safeX = this.x;
                this.safeY = this.y;
            }
        } else if (this.y > y) {
            this.dust(this.y - PLAYER_RADIUS);

            // Tapped its head, cancel all jump
            this.vY = max(0, this.vY);
            this.jumpStartTime = -1;
        }

        const hitWall = this.x != x;
        const adjustmentDirectionX = sign(this.x - x)

        // Player hit a wall in the face, reset horizontal momentum
        if (hitWall && adjustmentDirectionX != sign(this.vX)) {
            this.vX = 0;
        }

        // Player hit a wall and isn't on the floor, stick to the wall
        if (hitWall && !this.landed) {
            this.sticksToWall = adjustmentDirectionX;
        }

        // Player has landed or is moving horizontally without hitting a wall, stop sticking to a wall
        if (this.landed || this.x != this.previous.x && !hitWall) {
            this.sticksToWall = 0;
        }

        // No block on the left or right, cancel wall sticking
        const leftX = this.x - PLAYER_RADIUS - 1;
        const rightX = this.x + PLAYER_RADIUS + 1;
        if (!hasBlock(leftX, this.y) && !hasBlock(rightX, this.y)) {
            this.sticksToWall = false;
        }

        if (this.sticksToWall) {
            this.lastWallStick.x = this.x;
            this.lastWallStick.y = this.y;
            this.lastWallStick.direction = this.sticksToWall;
        }
    }

    get renderCharacterParams() {
        const isMulti = this.level.players && this.level.players.length > 1;
        const suitColor = (isMulti && this.meta) ? this.meta.color : '#000';
        return [
            R,
            this.level.clock,
            getColoredPlayerBody(suitColor),
            this.landed,
            this.facing * this.facingScale,
            this.walking,
            limit(0, (this.clock - this.jumpStartTime) / this.jumpPeakTime, 1),
            suitColor
        ];
    }

    render() {
        if (!this.alive) {
            return;
        }

        const isMulti = this.level.players && this.level.players.length > 1;
        const bandanaColor = (isMulti && this.meta) ? this.meta.color : '#000';

        if (this.ghostTimer > 0) {
            R.globalAlpha = 0.35 + sin(G.clock * 12) * 0.1;
        } else if (this.invulnTimer > 0 && Math.floor(this.invulnTimer * 12) % 2 === 0) {
            R.globalAlpha = 0.45;
        }

        if (this.speedTimer > 0) {
            wrap(() => {
                R.globalAlpha = 0.45 + sin(G.clock * 18) * 0.2;
                R.strokeStyle = '#facc15';
                R.lineWidth = 3;
                beginPath();
                arc(this.x, this.y, PLAYER_RADIUS + 6, 0, PI * 2);
                stroke();
            });
        }

        renderBandana(R, this, this.bandanaTrail, bandanaColor);

        // Then render the actual character
        wrap(() => {
            translate(this.x, this.y);
            renderCharacter.apply(null, this.renderCharacterParams);
        });

        // Show colored player badge above head in multiplayer
        if (isMulti && this.meta) {
            wrap(() => {
                R.globalAlpha = 1;
                R.font = 'bold 12px Courier, monospace';
                R.textAlign = 'center';
                R.textBaseline = 'middle';
                const tagY = this.y - PLAYER_RADIUS - 14;
                fs('rgba(0,0,0,0.72)');
                fr(this.x - 14, tagY - 8, 28, 16);
                fs(this.meta.color);
                fillText(this.meta.label, this.x, tagY + 1);
            });
        }
    }
}


// --- Power-Up Pickup (Golden Speed Bolt / Ghost Cloak) ---
class PowerUp {
    constructor(level, x, y, type) {
        this.level = level;
        this.x = x;
        this.y = y;
        this.type = type; // 'speed' or 'ghost'
        this.active = true;
        this.respawnTimer = 0;
    }

    cycle(e) {
        if (!this.active) {
            this.respawnTimer -= e;
            if (this.respawnTimer <= 0) {
                this.active = true;
            }
            return;
        }
        const players = this.level.players || [];
        for (let i = 0; i < players.length; i++) {
            const p = players[i];
            if (!p || !p.alive) continue;
            if (dist(this, p) < PLAYER_RADIUS + 16) {
                this.active = false;
                this.respawnTimer = 10;
                if (this.type === 'speed') {
                    p.speedTimer = 6;
                } else {
                    p.ghostTimer = 5;
                }
                if (p.meta && window.sendPlayerHaptic) {
                    window.sendPlayerHaptic(p.meta, 'powerup');
                }
                beepSound();
                const col = this.type === 'speed' ? '#facc15' : '#c084fc';
                for (let k = 0; k < 14; k++) {
                    this.level.particle({
                        size: [6, 1],
                        color: col,
                        duration: rnd(0.25, 0.55),
                        x: [this.x, rnd(-55, 55)],
                        y: [this.y, rnd(-55, 55)]
                    });
                }
                return;
            }
        }
    }

    render() {
        if (!this.active) return;
        const bob = sin(G.clock * 4) * 4;
        const isSpeed = this.type === 'speed';
        const color = isSpeed ? '#facc15' : '#a855f7';
        const border = isSpeed ? '#fef08a' : '#e9d5ff';

        wrap(() => {
            translate(this.x, this.y + bob);
            R.globalAlpha = 0.25 + sin(G.clock * 6) * 0.1;
            fs(color);
            fillCircle(0, 0, 17);

            R.globalAlpha = 1;
            fs(color);
            R.strokeStyle = border;
            R.lineWidth = 2;
            beginPath();
            arc(0, 0, 12, 0, PI * 2);
            fill();
            stroke();

            fs('#09090b');
            R.font = 'bold 11px Courier, monospace';
            R.textAlign = 'center';
            R.textBaseline = 'middle';
            fillText(isSpeed ? '2X' : 'G', 0, 1);
        });
    }
}


// --- src/js/elements/exit.js ---
class Exit {
    constructor(level, x, y) {
        this.level = level;
        this.x = x;
        this.y = y;
    }

    cycle(e) {
        const players = this.level.players && this.level.players.length
            ? this.level.players
            : (this.level.player ? [this.level.player] : []);
        for (let i = 0; i < players.length; i++) {
            const p = players[i];
            if (p && p.alive && dist(this, p) < CELL_SIZE / 2) {
                this.level.foundExit(p);
                return;
            }
        }
    }

    render() {
        wrap(() => {
            translate(this.x, this.y);
            drawImage(HALO, -HALO.width / 2, -HALO.height / 2);

            [G.clock * PI, -G.clock * PI / 2, G.clock * PI / 4].forEach(angle => {
                wrap(() => {
                    rotate(angle);
                    drawImage(GOD_RAY, -GOD_RAY.width / 2, -GOD_RAY.height / 2);
                });
            });
        });

        const height = COMPUTER.height + UNPADDED_DESK.height;
        // translate(this.x, this.y);

        const row = toCellUnit(this.y);
        translate(this.x, (row + 1) * CELL_SIZE - height);

        drawImage(COMPUTER, -COMPUTER.width / 2, -4 + sin(G.clock * 4) * 3);
        drawImage(UNPADDED_DESK, -UNPADDED_DESK.width / 2, COMPUTER.height);
    }
}


// --- src/js/elements/player-spotter.js ---
class PlayerSpotter {
    constructor(level) {
        this.level = level;
        this.angle = 0;
        this.halfFov = 0;
        this.maxDistance = 100;
        this.radius = 0;
    }

    get appliedMaxDistance() {
        return G.difficulty.visionFactor * this.maxDistance;
    }

    cycle() {
        const spotted = this.findSpottedPlayer();
        if (spotted) {
            if (!this.level.players || this.level.players.length <= 1) {
                this.foundPlayer = true;
                this.level.wasFound();
            } else {
                this.level.playerSpotted(spotted, this);
            }
        } else {
            this.foundPlayer = false;
        }
    }

    findSpottedPlayer() {
        if (G.difficulty.noSpotters) {
            return null;
        }
        if (DEBUG && getDebugValue('invisible')) {
            return null;
        }

        const players = this.level.players && this.level.players.length
            ? this.level.players
            : (this.level.player ? [this.level.player] : []);

        for (let i = 0; i < players.length; i++) {
            const p = players[i];
            if (!p || !p.alive || p.invulnTimer > 0 || p.ghostTimer > 0) {
                continue;
            }

            const angleToPlayer = angleBetween(this, p);
            const distToPlayer = dist(this, p);

            if (distToPlayer < PLAYER_RADIUS + this.radius) {
                return p;
            }

            if (abs(normalize(this.angle - angleToPlayer)) > this.halfFov || distToPlayer > this.appliedMaxDistance) {
                continue;
            }

            const impact = castRay(this.x, this.y, angleToPlayer, this.appliedMaxDistance);
            if (dist(this, impact) >= distToPlayer) {
                return p;
            }
        }
        return null;
    }

    get seesPlayer() {
        return !!this.findSpottedPlayer();
    }

    render() {
        let visionColor = this.foundPlayer ? '#f00': '#ff0';
        if (G.difficulty.noSpotters) {
            visionColor = '#888';
        }

        renderVision(
            this.x,
            this.y,
            this.angle - this.halfFov,
            this.angle + this.halfFov,
            this.appliedMaxDistance,
            visionColor
        );
    }
}


// --- src/js/elements/camera.js ---
class Camera extends PlayerSpotter {
    constructor(level, cycleDefinition) {
        super(level);
        this.cycleDefinition = cycleDefinition;
        this.maxDistance = CAMERA_MAX_DISTANCE;
        this.halfFov = CAMERA_HALF_FOV;
    }

    cycle(e) {
        if (!this.foundPlayer) {
            this.cycleDefinition.update(this, this.level.clock);
        }

        super.cycle(e);
    }

    render() {
        super.render();

        wrap(() => {
            translate(this.x, this.y);
            rotate(this.angle);

            fs('#888');
            fr(-10, -5, 20, 10);

            fs('#444');
            fr(10, -2, 4, 4);

            fs(this.level.clock % 2 > 1 ? '#f00' : '#0f0');
            fr(6, -3, 2, 2);
        });
    }
}


// --- src/js/elements/guard.js ---
class Guard extends PlayerSpotter {
    constructor(level, cycleDefinition) {
        super(level);
        this.cycleDefinition = cycleDefinition;
        this.maxDistance = GUARD_MAX_DISTANCE;
        this.halfFov = GUARD_HALF_FOV;
        this.facing = 1;
        this.facingScale = 1;
        this.radius = PLAYER_RADIUS / 2;
    }

    cycle(e) {
        const { facing } = this;

        if (!this.foundPlayer) {
            this.cycleDefinition.update(this, this.level.clock);
        } else {
            this.facing = sign(this.level.player.x - this.x);
            this.walking = false;
        }

        // If the guard is facing back, add a quick 180 degrees
        this.angle = this.facing > 0 ? 0 : PI;

        super.cycle(e);

        if (facing != this.facing) {
            interp(this, 'facingScale', -1, 1, 0.1);
            interp(this, 'maxDistance', 0, GUARD_MAX_DISTANCE, 0.2);
        }
    }

    render() {
        super.render();

        wrap(() => {
            translate(this.x, this.y);

            renderCharacter(
                R,
                this.level.clock,
                GUARD_BODY,
                true,
                this.facing * this.facingScale,
                this.walking,
                0
            );
        });
    }
}


// --- src/js/elements/cycle.js ---
class Cycle {
    constructor() {
        this.items = [];
        this.totalDuration = 0;
        this.phase = 0;
    }

    withPhase(phase) {
        this.phase = phase;
        return this;
    }

    add(duration, action) {
        this.items.push([duration, this.totalDuration, action]);
        this.totalDuration += duration;
        return this;
    }

    update(element, clock) {
        this.constants(element);

        if (!this.items.length) {
            return;
        }

        const progressInCycle = (this.phase + clock + this.totalDuration) % this.totalDuration;

        // Find which item is currently relevant
        let index = this.items.length - 1;
        while (this.items[index][1] > progressInCycle) {
            index--;
        }

        // Find the progress within that item
        const [duration, startTime, update] = this.items[index];
        const progressWithinItem = progressInCycle - startTime;
        const progressRatio = progressWithinItem / duration;

        update(element, progressRatio);
    }
}

class CameraCycle extends Cycle {
    constructor(row, col, angle) {
        super();
        this.lastAngle = angle;
        this.x = toMiddleCellCoord(col);
        this.y = toMiddleCellCoord(row);
    }

    wait(duration) {
        const { lastAngle } = this;
        return this.add(duration, camera => {
            camera.angle = lastAngle;
        });
    }

    rotateTo(duration, toAngle) {
        const { lastAngle } = this;
        this.lastAngle = toAngle;
        return this.add(duration, (camera, ratio) => {
            camera.angle = ratio * (toAngle - lastAngle) + lastAngle;
        });
    }

    rotateBy(duration, angleOffset) {
        return this.rotateTo(duration, this.lastAngle + angleOffset);
    }

    constants(camera) {
        camera.x = this.x;
        camera.y = this.y;
        camera.angle = this.lastAngle;
    }

    patrol(rotationDuration, toAngle, pauseDuration) {
        const { lastAngle } = this;
        return this.wait(pauseDuration).rotateTo(rotationDuration, toAngle).wait(pauseDuration).rotateTo(rotationDuration, lastAngle);
    }
}

class GuardCycle extends Cycle {
    constructor(row, col) {
        super();
        this.lastFacing = 1;
        this.lastX = toMiddleCellCoord(col);
        this.y = toMiddleCellCoord(row) + CELL_SIZE / 2 - PLAYER_RADIUS;
    }

    wait(duration) {
        const { lastFacing, lastX } = this;
        return this.add(duration, guard => {
            guard.walking = false;
            guard.x = lastX;
        });
    }

    walkTo(col) {
        const { lastX } = this;
        const x = toMiddleCellCoord(col);
        const duration = abs(this.lastX - x) / GUARD_WALKING_SPEED;
        const facing = sign(x - lastX);
        this.lastX = x;
        this.lastFacing = facing;
        return this.add(duration, (guard, ratio) => {
            guard.facing = facing;
            guard.walking = true;
            guard.x = ratio * (x - lastX) + lastX;
        });
    }

    constants(guard) {
        guard.y = this.y;
        guard.x = this.lastX;
    }

    patrol(pauseFrom, toCol, pauseTo) {
        const fromCol = toCellUnit(this.lastX);
        return this.wait(pauseFrom).walkTo(toCol).wait(pauseTo).walkTo(fromCol);
    }
}


// --- src/js/levels/level.js ---
class Level {
    constructor(index, definition) {
        this.index = index;
        this.definition = definition;

        this.deathCount = 0;

        this.backgroundColor = LEVEL_COLORS[index % LEVEL_COLORS.length];
        this.obstacleColor = darken(this.backgroundColor, 0.2);

        this.stop();
    }

    endWith(f) {
        if (!this.ended) {
            this.ended = true;
            f();
        }
    }

    foundExit(winner) {
        this.endWith(() => {
            exitSound();

            const hasNextLevel = LEVELS[this.index + 1];
            const isMulti = this.players && this.players.length > 1;
            if (isMulti && winner && winner.meta) {
                winner.meta.score = (winner.meta.score || 0) + 1;
            }
            if (winner && winner.meta && window.sendPlayerHaptic) {
                window.sendPlayerHaptic(winner.meta, 'win');
            }

            let titleText = pick([
                'CHECKING THE DESK FOR KITKAT...',
                'LIFTING THE WRAPPER...',
                'SNACK CHECK: FLOOR ' + (this.index + 1) + '...',
                'RUMMAGING THROUGH DRAWERS...',
            ]);
            let subtitleText = hasNextLevel ? pick([
                'EMPTY WRAPPER!',
                'NO KITKAT HERE',
                'ONLY CRUMBS...',
            ]) : 'KITKAT STOLEN!';

            if (isMulti && winner && winner.meta) {
                if (hasNextLevel) {
                    titleText = winner.meta.label + ' CHECKED THE DESK!';
                    subtitleText = winner.meta.label + ' +1 POINT';
                } else {
                    const sorted = window.REMOTE_PLAYERS.slice().sort((a, b) => (b.score || 0) - (a.score || 0));
                    const champ = sorted[0] || winner.meta;
                    titleText = 'KITKAT STOLEN!';
                    subtitleText = champ.label + ' WINS (' + (champ.score || 0) + ' PTS)';
                }
            }

            if (!hasNextLevel && window.launchConfetti) {
                window.launchConfetti();
            }

            G.menu = new Menu(titleText, subtitleText);
            G.menu.animateIn();

            setTimeout(() => {
                (hasNextLevel ? notFoundSound : finishSound)();
            }, 1000);

            setTimeout(() => {
                G.menu.animateOut();
            }, 2000);

            setTimeout(() => {
                if (hasNextLevel) {
                    G.nextLevel();
                } else {
                    G.endAnimation();
                    if (window.showPodiumOverlay) {
                        window.showPodiumOverlay();
                    }
                }
            }, 2500);
        });
    }

    playerSpotted(p, spotter) {
        if (!p || !p.alive || p.invulnTimer > 0) return;
        p.alive = false;
        p.respawnTimer = 1.5;
        if (p.meta) {
            p.meta.deaths = (p.meta.deaths || 0) + 1;
            if (window.sendPlayerHaptic) {
                window.sendPlayerHaptic(p.meta, 'die');
            }
        }
        failSound();

        // Burst particles in the player's color
        const color = (p.meta && p.meta.color) ? p.meta.color : '#f00';
        for (let i = 0; i < 18; i++) {
            this.particle({
                size: [8, 2],
                color: color,
                duration: rnd(0.3, 0.7),
                x: [p.x, rnd(-90, 90)],
                y: [p.y, rnd(-90, 90)]
            });
        }

        // If every player is caught at the same time, end the round normally
        const anyAlive = this.players.some(pl => pl.alive);
        if (!anyAlive) {
            if (spotter) spotter.foundPlayer = true;
            this.wasFound();
        }
    }

    wasFound() {
        this.endWith(() => {
            this.deathCount++;

            G.menu = new Menu(
                'YOU WERE FOUND!',
                'TAP [RETRY] TO TRY AGAIN',
                DIFFICULTY_INSTRUCTION.toUpperCase()
            );
            G.menu.animateIn();

            failSound();

            setTimeout(() => {
                if (this.ended) {
                    this.waitingForRetry = true;
                }
            }, 1000);
        });
    }

    spawnRemotePlayer(meta) {
        if (!this.players) this.players = [];
        if (this.players.some(p => p.meta && p.meta.id === meta.id)) {
            return;
        }
        const slotIndex = meta.slot || 0;
        const offset = (slotIndex % 2 === 0 ? -1 : 1) * (Math.floor(slotIndex / 2) * 14 + (this.players.length > 0 ? 8 : 0));
        const baseX = toMiddleCellCoord(this.definition.spawn[1]);
        const spawnX = limit(CELL_SIZE + PLAYER_RADIUS, baseX + offset, LEVEL_WIDTH - CELL_SIZE - PLAYER_RADIUS);
        const spawnY = toMiddleCellCoord(this.definition.spawn[0]);

        const p = new Player(this, spawnX, spawnY, meta);
        this.players.push(p);
        this.cyclables.push(p);
        if (!this.player) {
            this.player = p;
        }
        if (this.started) {
            p.spawn();
            this.renderables.push(p);
        }
    }

    prepare() {
        this.ended = false;
        this.started = false;

        this.clock = 0;

        this.cyclables = [];
        this.renderables = [];
        this.players = [];

        const spawnX = toMiddleCellCoord(this.definition.spawn[1]);
        const spawnY = toMiddleCellCoord(this.definition.spawn[0]);
        const activeMetas = (window.REMOTE_PLAYERS && window.REMOTE_PLAYERS.length)
            ? window.REMOTE_PLAYERS
            : [{ id: 'solo', slot: 0, label: 'P1', color: '#000', input: remoteDown, score: 0, deaths: 0 }];

        activeMetas.forEach((meta, idx) => {
            const offset = activeMetas.length > 1
                ? ((idx - (activeMetas.length - 1) / 2) * 14)
                : 0;
            const p = new Player(
                this,
                limit(CELL_SIZE + PLAYER_RADIUS, spawnX + offset, LEVEL_WIDTH - CELL_SIZE - PLAYER_RADIUS),
                spawnY,
                meta
            );
            this.players.push(p);
            this.cyclables.push(p);
        });
        this.player = this.players[0];

        const exit = new Exit(
            this,
            toMiddleCellCoord(this.definition.exit[1]),
            toMiddleCellCoord(this.definition.exit[0])
        );
        this.cyclables.push(exit);
        this.renderables.push(exit);

        this.definition.cameras.forEach(cameraDefinition => {
            const camera = new Camera(this, cameraDefinition);
            this.cyclables.push(camera);
            this.renderables.push(camera);
        });

        this.definition.guards.forEach(guardDefinition => {
            const guard = new Guard(this, guardDefinition);
            this.cyclables.push(guard);
            this.renderables.push(guard);
        });

        // Spawn a Speed or Ghost power-up on Floor 6+ on a reachable open tile
        if (this.index >= 5) {
            const candidates = [];
            for (let row = 2; row < LEVEL_ROWS - 1; row++) {
                for (let col = 2; col < LEVEL_COLS - 2; col++) {
                    if (!this.definition.matrix[row][col] && this.definition.matrix[row + 1][col]) {
                        const px = toMiddleCellCoord(col);
                        const py = toMiddleCellCoord(row);
                        const dSpawn = dist({ x: px, y: py }, { x: spawnX, y: spawnY });
                        const dExit = dist({ x: px, y: py }, { x: exit.x, y: exit.y });
                        if (dSpawn > CELL_SIZE * 3 && dExit > CELL_SIZE * 3) {
                            candidates.push([px, py]);
                        }
                    }
                }
            }
            if (candidates.length) {
                const chosen = candidates[(this.index * 7) % candidates.length];
                const puType = this.index % 2 === 0 ? 'speed' : 'ghost';
                const pu = new PowerUp(this, chosen[0], chosen[1], puType);
                this.cyclables.push(pu);
                this.renderables.push(pu);
            }
        }

        // Give cyclables a cycle so they're in place
        this.cyclables.forEach((cyclable) => {
            cyclable.cycle(0);
        });
    }

    start() {
        this.started = true;

        this.players.forEach(p => {
            p.alive = true;
            p.invulnTimer = 0.8;
            p.spawn();
            if (this.renderables.indexOf(p) === -1) {
                this.renderables.push(p);
            }
        });
    }

    stop() {
        this.cyclables = [];
        this.renderables = [];
    }

    resolvePlayerCollisions() {
        if (!window.PVP_COLLISION_ENABLED || !this.players || this.players.length < 2) {
            return;
        }
        const minDist = PLAYER_RADIUS * 1.9;
        for (let i = 0; i < this.players.length; i++) {
            const a = this.players[i];
            if (!a || !a.alive) continue;
            for (let j = i + 1; j < this.players.length; j++) {
                const b = this.players[j];
                if (!b || !b.alive) continue;

                const dx = b.x - a.x;
                const dy = b.y - a.y;
                if (abs(dx) < minDist && abs(dy) < PLAYER_RADIUS * 1.9) {
                    // Check for head-bounce (one ninja landing on top of the other)
                    if (abs(dx) < PLAYER_RADIUS * 1.5 && abs(dy) > PLAYER_RADIUS * 0.65) {
                        const top = a.y < b.y ? a : b;
                        const bottom = a.y < b.y ? b : a;
                        if (!top.isRising && top.vY >= 0) {
                            top.y = bottom.y - PLAYER_RADIUS * 1.9;
                            top.jumpStartY = top.y;
                            top.jumpStartTime = top.clock;
                            top.jumpPeakTime = 0.22;
                            top.jumpEndY = top.y - CELL_SIZE * 2.4;
                            top.vY = 0;
                            top.jumpReleased = true;
                            top.lastLanded = { x: top.x, y: top.y };
                            jumpSound();
                            continue;
                        }
                    }

                    // Gentle horizontal push-apart (body block)
                    const push = (minDist - abs(dx)) * 0.35;
                    const dir = dx >= 0 ? 1 : -1;
                    const ax = a.x - dir * push;
                    const bx = b.x + dir * push;
                    if (!hasBlock(ax - PLAYER_RADIUS, a.y) && !hasBlock(ax + PLAYER_RADIUS, a.y)) {
                        a.x = ax;
                    }
                    if (!hasBlock(bx - PLAYER_RADIUS, b.y) && !hasBlock(bx + PLAYER_RADIUS, b.y)) {
                        b.x = bx;
                    }
                }
            }
        }
    }

    cycle(e) {
        e *= G.difficulty.timeFactor;

        if (this.started && !this.ended) {
            this.clock += e;
            this.cyclables.forEach(x => x.cycle(e));
            this.resolvePlayerCollisions();
        }

        if (INPUT.jump() && this.waitingForRetry || remoteDown.retry && this.started) {
            remoteDown.retry = false;
            this.waitingForRetry = false;
            if (G.menu) {
                G.menu.animateOut();

                if (!G.difficultyPromptShown && this.deathCount > DIFFICULTY_PROMPT_DEATH_COUNT) {
                    G.difficultyPromptShown = true;
                    alert(DIFFICULTY_INSTRUCTION);
                }
            }
            this.prepare();

            setTimeout(() => this.start(), 1000);

            beepSound();
        }
    }

    render() {
        this.background = this.background || createLevelBackground(this);
        drawImage(this.background, 0, 0);

        if (DEBUG && getDebugValue('grid')) {
            R.fs('rgba(0,0,0,0.2)');
            for (let k = 0 ; k < LEVEL_ROWS ; k++) {
                fr(0, k * CELL_SIZE, LEVEL_COLS * CELL_SIZE, 1);
                fr(k * CELL_SIZE, 0, 1, LEVEL_ROWS * CELL_SIZE);
            }

            R.fs('#fff');
            R.textAlign = 'center';
            R.textBaseline = 'middle';
            R.font = '8pt Arial';
            for (let row = 0 ; row < LEVEL_ROWS ; row++) {
                for (let col = 0 ; col < LEVEL_ROWS ; col++) {
                    fillText(
                        `${row}-${col}`,
                        toMiddleCellCoord(col),
                        toMiddleCellCoord(row)
                    );
                }
            }
        }

        // Message
        wrap(() => {
            const ratio = limit(0, (this.clock - LEVEL_MESSAGE_DELAY) * 3, 1);
            R.globalAlpha = ratio;
            translate(0, (1 - ratio) * -10);

            const [row, message] = this.definition.message || [0, ''];
            R.textAlign = 'center';
            R.textBaseline = 'middle';
            R.fs('rgba(255,255,255,0.7)');
            R.font = font(26);
            fillText(
                message,
                LEVEL_WIDTH / 2,
                toMiddleCellCoord(row)
            );
        });

        // Renderables
        this.renderables.forEach(x => wrap(() => x.render()));

        // Matrix (with crisp Christmas snow caps on exposed top edges)
        for (let row = 0 ; row < LEVEL_ROWS ; row++) {
            for (let col = 0 ; col < LEVEL_COLS ; col++) {
                if (this.definition.matrix[row][col]) {
                    R.fs(this.obstacleColor);
                    fr(col * CELL_SIZE, row * CELL_SIZE, CELL_SIZE, CELL_SIZE);

                    // Snow cap on top of platforms (inside the level ceiling)
                    if (row > 0 && !this.definition.matrix[row - 1][col]) {
                        R.fs('rgba(248, 250, 252, 0.88)');
                        fr(col * CELL_SIZE, row * CELL_SIZE, CELL_SIZE, 5);
                    }
                }
            }
        }

        // Festive twinkling Christmas string lights along the top ceiling
        wrap(() => {
            const bulbColors = ['#ef4444', '#22c55e', '#facc15', '#38bdf8'];
            R.strokeStyle = 'rgba(0,0,0,0.45)';
            R.lineWidth = 2;
            beginPath();
            for (let x = CELL_SIZE; x <= LEVEL_WIDTH - CELL_SIZE; x += 20) {
                const sag = Math.sin((x / 80) * Math.PI) * 5 + 4;
                if (x === CELL_SIZE) moveTo(x, CELL_SIZE + sag);
                else lineTo(x, CELL_SIZE + sag);
            }
            stroke();

            for (let i = 0, x = CELL_SIZE + 14; x < LEVEL_WIDTH - CELL_SIZE; i++, x += 36) {
                const sag = Math.sin((x / 80) * Math.PI) * 5 + 5;
                const col = bulbColors[i % bulbColors.length];
                const pulse = 0.55 + 0.45 * sin(G.clock * 4 + i * 1.1);
                R.globalAlpha = pulse * 0.45;
                fs(col);
                fillCircle(x, CELL_SIZE + sag + 3, 7);
                R.globalAlpha = pulse;
                fillCircle(x, CELL_SIZE + sag + 3, 3.2);
            }
        });
    }

    particle(properties) {
        let particle;
        properties.onFinish = () => remove(this.renderables, particle);
        this.renderables.push(particle = new Particle(properties));
    }

}


// --- src/js/levels/levels.js ---
LEVELS = [
    // Tutorial 1: walk straight to the KitKat
    {
        'matrix': [
            [1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1],
            [1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 1],
            [1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 1],
            [1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 1],
            [1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 1],
            [1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 1],
            [1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 1],
            [1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 1],
            [1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 1],
            [1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 1],
            [1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 1],
            [1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 1],
            [1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 1],
            [1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 1],
            [1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 1],
            [1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 1],
            [1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 1],
            [1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 1],
            [1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 1],
            [1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1]
        ],
        'spawn': [18, 2],
        'exit': [18, 17],
        'message': [10, 'HOLD [RIGHT] TO REACH THE KITKAT'],
        'cameras': [],
        'guards': []
    },

    // Tutorial 2: simple low hops over small blocks
    {
        'matrix': [
            [1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1],
            [1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 1],
            [1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 1],
            [1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 1],
            [1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 1],
            [1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 1],
            [1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 1],
            [1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 1],
            [1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 1],
            [1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 1],
            [1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 1],
            [1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 1],
            [1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 1],
            [1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 1],
            [1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 1],
            [1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 1],
            [1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 1, 1, 1, 1, 1],
            [1, 0, 0, 0, 0, 0, 0, 0, 0, 1, 1, 0, 0, 1, 1, 1, 1, 1, 1, 1],
            [1, 0, 0, 0, 0, 1, 1, 0, 0, 1, 1, 0, 0, 1, 1, 1, 1, 1, 1, 1],
            [1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1]
        ],
        'spawn': [18, 2],
        'exit': [15, 17],
        'message': [9, 'TAP [JUMP] TO HOP OVER BLOCKS'],
        'cameras': [],
        'guards': []
    },

    // Tutorial 3: climb wide platforms using Jump
    {
        'matrix': [
            [1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1],
            [1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 1],
            [1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 1],
            [1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 1],
            [1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 1],
            [1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 1],
            [1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 1],
            [1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 1],
            [1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 1],
            [1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 1],
            [1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 1, 1, 1, 1, 1, 1, 1, 1],
            [1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 1],
            [1, 0, 0, 0, 1, 1, 1, 1, 1, 1, 1, 0, 0, 0, 0, 0, 0, 0, 0, 1],
            [1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 1],
            [1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 1, 1, 1, 1, 1, 1, 1, 1, 1],
            [1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 1],
            [1, 0, 0, 0, 0, 0, 1, 1, 1, 1, 1, 1, 1, 0, 0, 0, 0, 0, 0, 1],
            [1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 1],
            [1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 1],
            [1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1]
        ],
        'spawn': [18, 2],
        'exit': [9, 16],
        'message': [5, 'HOLD [JUMP] TO CLIMB PLATFORMS'],
        'cameras': [],
        'guards': []
    },

    // First level, learn to jump
    {
        'matrix': [
            [1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1],
            [1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 1],
            [1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 1],
            [1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 1],
            [1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 1],
            [1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 1],
            [1, 1, 1, 1, 1, 0, 0, 0, 0, 0, 0, 1, 1, 1, 1, 1, 1, 1, 1, 1],
            [1, 1, 1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 1],
            [1, 1, 1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 1],
            [1, 1, 1, 0, 0, 1, 1, 1, 1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 1],
            [1, 0, 0, 0, 0, 1, 0, 0, 1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 1],
            [1, 0, 0, 0, 0, 1, 0, 0, 1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 1],
            [1, 0, 0, 0, 0, 1, 0, 0, 1, 1, 1, 1, 1, 0, 0, 0, 0, 0, 0, 1],
            [1, 1, 1, 0, 0, 1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 1, 1, 1, 1],
            [1, 1, 1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 1],
            [1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 1],
            [1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 1, 1, 1, 1, 1, 1, 1, 0, 0, 1],
            [1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 1],
            [1, 0, 0, 0, 0, 1, 1, 1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 1],
            [1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1]
        ],
        'spawn': [16, 2],
        'exit': [5, 17],
        'message': [3, 'TAP [JUMP] ON PHONE, HOLD TO JUMP HIGHER'],
        'cameras': [],
        'guards': []
    },

    // Second level, learn to walljump
    {
        'matrix': [
            [1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1],
            [1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 1],
            [1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 1],
            [1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 1],
            [1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 1],
            [1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 1],
            [1, 0, 0, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 0, 0, 0, 1],
            [1, 0, 0, 0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 1, 1, 1, 0, 0, 0, 1],
            [1, 0, 0, 0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 1, 1, 1, 0, 0, 0, 1],
            [1, 1, 1, 1, 0, 0, 0, 1, 0, 0, 0, 0, 0, 1, 1, 1, 0, 0, 0, 1],
            [1, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0, 0, 0, 0, 0, 1, 0, 0, 0, 1],
            [1, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0, 0, 0, 0, 0, 1],
            [1, 0, 0, 0, 0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0, 0, 0, 0, 0, 1],
            [1, 0, 0, 0, 0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0, 0, 0, 0, 0, 1],
            [1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 1, 0, 0, 0, 1, 1, 1, 1, 1],
            [1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 0, 0, 1],
            [1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 0, 0, 1],
            [1, 0, 0, 0, 0, 0, 1, 1, 1, 1, 1, 1, 0, 0, 0, 0, 0, 0, 0, 1],
            [1, 0, 0, 0, 0, 0, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1],
            [1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1]
        ],
        'spawn': [16, 2],
        'exit': [5, 4],
        'message': [3, 'WALL JUMPS GET YOU HIGHER'],
        'cameras': [],
        'guards': []
    },

    // Third level, first cameras
    {
        'matrix': [
            [1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1],
            [1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 1],
            [1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 1, 1, 1, 1, 0, 0, 0, 0, 1],
            [1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 1, 0, 0, 1],
            [1, 0, 0, 0, 1, 1, 1, 1, 0, 0, 0, 0, 0, 0, 0, 0, 1, 0, 0, 1],
            [1, 0, 0, 0, 1, 0, 0, 0, 0, 0, 0, 1, 0, 0, 0, 1, 1, 0, 0, 1],
            [1, 0, 0, 0, 1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 1],
            [1, 0, 1, 1, 1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 1],
            [1, 0, 0, 0, 1, 1, 0, 0, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1],
            [1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 1],
            [1, 1, 1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 1],
            [1, 1, 1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 1],
            [1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 0, 0, 0, 0, 1],
            [1, 0, 0, 1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1],
            [1, 0, 0, 1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1],
            [1, 0, 0, 1, 0, 0, 0, 0, 1, 1, 1, 1, 0, 0, 1, 1, 0, 0, 0, 1],
            [1, 0, 0, 1, 1, 1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 1],
            [1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 1, 1],
            [1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 1],
            [1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1]
        ],
        'spawn': [16, 2],
        'exit': [7, 17],
        'message': [13.5, 'AVOID CAMERAS'],
        'cameras': [
            new CameraCycle(16, 9.5, PI / 2),
            new CameraCycle(5, 6.5, PI * 3 / 4).patrol(2, PI / 4, 1),
            new CameraCycle(3, 12, PI / 2).patrol(2, PI / 9, 1)
        ],
        'guards': []
    },


    // Two guards - one camera (simple route but alternative is hard)
    {
        'matrix': [
            [1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1],
            [1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 1],
            [1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 1],
            [1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 1],
            [1, 0, 1, 1, 1, 1, 1, 1, 0, 0, 1, 1, 1, 0, 0, 1, 1, 1, 1, 1],
            [1, 0, 0, 1, 1, 1, 0, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 1, 1, 1],
            [1, 0, 0, 1, 1, 1, 0, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 1, 1, 1],
            [1, 0, 0, 0, 1, 1, 1, 1, 1, 0, 0, 1, 0, 0, 0, 0, 1, 1, 1, 1],
            [1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 1],
            [1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 1],
            [1, 0, 0, 0, 0, 0, 0, 0, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 0, 1],
            [1, 0, 1, 1, 0, 0, 1, 1, 1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 1],
            [1, 0, 0, 1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 1],
            [1, 0, 0, 1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 1, 1, 1, 1],
            [1, 0, 0, 1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 1],
            [1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 1],
            [1, 0, 0, 0, 0, 0, 0, 0, 1, 1, 1, 0, 0, 1, 1, 1, 1, 0, 0, 1],
            [1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 0, 0, 0, 1],
            [1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 1],
            [1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1]
        ],
        'spawn': [17, 2],
        'exit': [3, 17],
        'message': [13, 'OBSERVE PATROLS'],
        'cameras': [
            new CameraCycle(4, 13.5, PI / 5).patrol(3, 4 * PI / 5, 1),
        ],
        'guards': [
            new GuardCycle(6, 6).patrol(2, 8, 2),
            new GuardCycle(15, 13).patrol(2, 16, 2),
        ]
    },

    // Cameras moving up and down
    {
        'matrix': [
            [1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1],
            [1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 1],
            [1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1],
            [1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 0, 0, 0, 1, 0, 0, 0, 0, 1],
            [1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 1, 1, 1, 1, 0, 1],
            [1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 1, 0, 0, 0, 1],
            [1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 1, 0, 0, 0, 1],
            [1, 0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0, 1, 1, 0, 1, 0, 0, 1, 1],
            [1, 0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 1, 1],
            [1, 0, 0, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1],
            [1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 1],
            [1, 1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 1],
            [1, 1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 1],
            [1, 1, 0, 0, 1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 1],
            [1, 1, 1, 1, 1, 0, 0, 1, 1, 0, 0, 1, 1, 0, 0, 1, 1, 0, 0, 1],
            [1, 0, 0, 0, 0, 0, 0, 1, 1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 1],
            [1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 1],
            [1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 1, 1, 1],
            [1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 1, 1, 1],
            [1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1]
        ],
        'spawn': [16, 2],
        'exit': [3, 16],
        'message': [11, 'STUDY THE PATTERNS'],
        'cameras': [
            new CameraCycle(12.5, 5.5, PI / 2).wait(3).rotateBy(5, -PI * 2).withPhase(2),
            new CameraCycle(12.5, 9.5, PI / 2).wait(3).rotateBy(5, -PI * 2).withPhase(2.5),
            new CameraCycle(12.5, 13.5, PI / 2).wait(3).rotateBy(5, -PI * 2).withPhase(3),

            new CameraCycle(5, 14, PI * 7 / 8).patrol(1, PI / 2, 2),
        ],
        'guards': [
            new GuardCycle(2, 1).patrol(1, 10, 1),
        ]
    },

    // Simple level: avoid guards and cameras
    {
        'matrix': [
            [1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1],
            [1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 1],
            [1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 1],
            [1, 0, 0, 0, 0, 0, 0, 0, 1, 1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 1],
            [1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 1, 1, 0, 0, 1, 1, 1, 1],
            [1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 1, 1],
            [1, 0, 0, 0, 0, 1, 1, 1, 1, 1, 1, 1, 1, 0, 0, 0, 0, 1, 1, 1],
            [1, 1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 1, 1, 1],
            [1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 1, 1, 1],
            [1, 0, 0, 0, 0, 0, 1, 1, 0, 0, 0, 0, 1, 1, 0, 0, 0, 0, 0, 1],
            [1, 0, 1, 1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 1],
            [1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 1],
            [1, 0, 0, 0, 0, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 0, 0, 0, 0, 1],
            [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 0, 0, 0, 1, 0, 0, 1, 1, 1],
            [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1],
            [1, 1, 1, 1, 1, 1, 0, 0, 0, 1, 1, 0, 0, 0, 1, 0, 0, 0, 0, 1],
            [1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 1, 1, 1, 0, 0, 1],
            [1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 1],
            [1, 0, 0, 0, 0, 0, 0, 0, 1, 1, 1, 1, 0, 0, 0, 0, 0, 0, 0, 1],
            [1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1]
        ],
        'spawn': [16, 2],
        'exit': [3, 17],
        'cameras': [
            new CameraCycle(1, 8.5, PI / 4).patrol(2, PI * 2 / 3, 1),
        ],
        'guards': [
            new GuardCycle(17, 8).patrol(1, 11, 1),
            new GuardCycle(11, 5).patrol(1, 14, 1)
        ]
    },

    // Guards and camera
    {
        'matrix': [
            [1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1],
            [1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 1],
            [1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 1],
            [1, 0, 0, 0, 1, 1, 1, 1, 1, 1, 1, 0, 1, 1, 0, 1, 0, 0, 0, 1],
            [1, 0, 0, 0, 0, 0, 0, 1, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 1],
            [1, 0, 0, 0, 1, 0, 0, 1, 0, 0, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1],
            [1, 1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 1],
            [1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 1],
            [1, 0, 0, 0, 0, 0, 1, 1, 0, 0, 1, 1, 1, 1, 1, 0, 0, 0, 0, 1],
            [1, 1, 1, 1, 1, 1, 1, 0, 0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 0, 1],
            [1, 0, 0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 1, 1, 1],
            [1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 1],
            [1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 1],
            [1, 0, 0, 0, 0, 0, 0, 0, 0, 1, 1, 1, 0, 0, 0, 1, 1, 0, 0, 1],
            [1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 1],
            [1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 1],
            [1, 0, 0, 0, 0, 1, 1, 1, 1, 0, 0, 1, 1, 1, 1, 0, 0, 1, 1, 1],
            [1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 1],
            [1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 1],
            [1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1]
        ],
        'spawn': [16, 2],
        'exit': [4, 17],
        'cameras': [
            new CameraCycle(4.5, 5.5, 0).rotateBy(5, PI * 2)
        ],
        'guards': [
            new GuardCycle(15, 5).patrol(1, 8, 1),
            new GuardCycle(15, 11).patrol(1, 14, 1),
            new GuardCycle(2, 12).patrol(2.5, 13, 2.5),
        ]
    },

    // Wall jump past camera then jump between three guards
    {
        'matrix': [
            [1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1],
            [1, 0, 0, 0, 0, 0, 0, 0, 1, 1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 1],
            [1, 0, 0, 0, 0, 0, 0, 0, 1, 1, 0, 0, 0, 1, 0, 0, 0, 0, 0, 1],
            [1, 0, 0, 0, 0, 0, 0, 0, 1, 1, 0, 0, 0, 1, 1, 1, 1, 0, 0, 1],
            [1, 0, 0, 0, 1, 1, 1, 0, 1, 1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 1],
            [1, 0, 0, 0, 0, 0, 1, 0, 1, 1, 0, 0, 0, 0, 0, 0, 0, 0, 1, 1],
            [1, 0, 0, 0, 0, 0, 1, 0, 1, 1, 0, 0, 0, 0, 0, 0, 0, 0, 1, 1],
            [1, 0, 1, 1, 0, 0, 1, 0, 1, 1, 1, 1, 0, 0, 0, 0, 1, 1, 1, 1],
            [1, 0, 0, 0, 0, 0, 1, 0, 1, 0, 0, 0, 0, 0, 0, 0, 1, 1, 1, 1],
            [1, 0, 0, 0, 0, 0, 1, 0, 1, 0, 0, 0, 0, 0, 0, 0, 1, 1, 1, 1],
            [1, 1, 1, 1, 0, 0, 1, 0, 1, 0, 0, 0, 0, 1, 1, 1, 1, 1, 1, 1],
            [1, 1, 1, 1, 0, 0, 1, 0, 1, 0, 0, 0, 0, 0, 0, 0, 1, 1, 1, 1],
            [1, 1, 1, 1, 0, 0, 1, 0, 1, 0, 0, 0, 0, 0, 0, 0, 1, 1, 1, 1],
            [1, 1, 1, 1, 0, 0, 1, 0, 1, 1, 1, 1, 0, 0, 0, 0, 1, 1, 1, 1],
            [1, 1, 1, 1, 0, 0, 1, 0, 1, 0, 0, 0, 0, 0, 0, 0, 1, 1, 1, 1],
            [1, 1, 1, 1, 0, 0, 1, 0, 1, 0, 0, 0, 0, 0, 0, 0, 1, 1, 1, 1],
            [1, 0, 0, 0, 0, 0, 1, 0, 1, 0, 0, 0, 0, 1, 1, 1, 1, 1, 1, 1],
            [1, 0, 0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 1, 1, 1, 1],
            [1, 0, 0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 1, 1, 1, 1],
            [1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1]
        ],
        'spawn': [17, 2],
        'exit': [2, 15],
        'cameras': [
            new CameraCycle(5, 4.5, PI / 2).patrol(1, PI, 2),
        ],
        'guards': [
            new GuardCycle(15, 13).patrol(1, 15, 2.5),
            new GuardCycle(12, 11).patrol(1, 9, 2.5).withPhase(-0.5),
            new GuardCycle(9, 13).patrol(1, 15, 2.5).withPhase(-1)
        ]
    },

    // Zigzag
    {
        'matrix': [
            [1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1],
            [1, 0, 0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 1, 1],
            [1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 1, 1, 0, 0, 0, 0, 0, 0, 1, 1],
            [1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 1, 1, 1, 1, 0, 0, 0, 1, 1],
            [1, 0, 0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 1, 1, 1],
            [1, 0, 0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 1],
            [1, 0, 0, 0, 0, 1, 1, 1, 1, 0, 1, 1, 0, 0, 0, 0, 0, 0, 0, 1],
            [1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 1, 0, 0, 0, 1, 1, 0, 0, 1],
            [1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 1, 1, 1, 1, 1, 1, 0, 0, 1],
            [1, 0, 0, 1, 1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 1, 0, 0, 1],
            [1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 1, 1, 1, 1],
            [1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 1],
            [1, 0, 0, 0, 0, 1, 1, 1, 1, 1, 1, 1, 1, 0, 0, 0, 0, 0, 0, 1],
            [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 0, 1],
            [1, 1, 1, 1, 1, 1, 0, 0, 0, 0, 0, 0, 1, 1, 1, 0, 0, 0, 0, 1],
            [1, 0, 0, 0, 0, 1, 0, 0, 1, 1, 0, 0, 1, 1, 1, 0, 0, 0, 0, 1],
            [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 0, 1, 1, 1, 1, 1, 0, 0, 1],
            [1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 1],
            [1, 0, 0, 0, 0, 0, 0, 0, 1, 1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 1],
            [1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1]
        ],
        'spawn': [16, 2],
        'exit': [2, 13],
        'cameras': [
            new CameraCycle(12, 1, 0).patrol(1, -PI / 3, 1),
            new CameraCycle(7, 18, PI / 2).patrol(1, PI * 5 / 4, 1)
        ],
        'guards': [
            new GuardCycle(17, 8).patrol(1.1, 9, 1.1)
        ]
    },

    // Two guards crossing each other
    {
        'matrix': [
            [1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1],
            [1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 1],
            [1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 1],
            [1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 1],
            [1, 0, 0, 0, 0, 1, 1, 1, 1, 0, 0, 1, 1, 0, 0, 1, 1, 1, 1, 1],
            [1, 1, 1, 0, 0, 1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 1],
            [1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 1, 0, 0, 1],
            [1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 1],
            [1, 1, 1, 1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 1],
            [1, 1, 1, 1, 0, 0, 0, 0, 0, 1, 1, 0, 0, 1, 1, 0, 0, 0, 0, 1],
            [1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 0, 0, 1, 1, 1, 1, 0, 0, 1],
            [1, 0, 0, 0, 0, 0, 0, 0, 0, 1, 1, 1, 1, 1, 0, 0, 0, 0, 0, 1],
            [1, 0, 0, 0, 0, 0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 0, 0, 0, 1, 1],
            [1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 1, 1],
            [1, 0, 0, 0, 0, 1, 1, 1, 0, 0, 0, 1, 1, 1, 0, 0, 0, 0, 1, 1],
            [1, 0, 0, 1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 1, 0, 1, 1, 1, 1, 1],
            [1, 1, 1, 1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 1, 1, 1, 1, 1],
            [1, 0, 0, 0, 0, 0, 1, 1, 1, 1, 1, 1, 1, 0, 0, 1, 1, 1, 1, 1],
            [1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 1, 1, 1, 1, 1],
            [1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1]
        ],
        'spawn': [14, 2],
        'exit': [3, 17],
        'cameras': [
            new CameraCycle(10, 11.5, PI / 2).wait(1).rotateBy(1, PI).wait(1).rotateBy(1, PI)
        ],
        'guards': [
            new GuardCycle(16, 6).patrol(2, 12, 2),
            new GuardCycle(16, 12).patrol(2, 6, 2),
            new GuardCycle(7, 1).patrol(1, 3, 1),
        ]
    },

    // Two cameras and two guards + one guarding the exit
    {
        'matrix': [
            [1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1],
            [1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 1],
            [1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 1],
            [1, 0, 0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 1],
            [1, 0, 0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1],
            [1, 0, 0, 0, 1, 1, 1, 0, 0, 1, 1, 1, 0, 0, 1, 1, 1, 0, 0, 1],
            [1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 1],
            [1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 1],
            [1, 0, 0, 1, 1, 1, 1, 1, 0, 0, 0, 0, 1, 1, 1, 0, 0, 1, 1, 1],
            [1, 0, 0, 0, 0, 1, 1, 0, 0, 0, 0, 0, 0, 1, 1, 0, 0, 0, 0, 1],
            [1, 0, 0, 0, 0, 1, 1, 0, 0, 0, 0, 0, 0, 1, 1, 0, 0, 0, 0, 1],
            [1, 1, 1, 0, 0, 1, 1, 0, 0, 0, 0, 0, 0, 1, 1, 1, 1, 0, 0, 1],
            [1, 1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 1],
            [1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 1],
            [1, 0, 0, 0, 1, 1, 1, 0, 0, 0, 0, 0, 0, 1, 1, 1, 0, 0, 0, 1],
            [1, 0, 0, 0, 0, 1, 1, 0, 0, 0, 0, 0, 0, 1, 1, 0, 0, 0, 0, 1],
            [1, 1, 1, 0, 0, 1, 1, 1, 1, 1, 0, 0, 1, 1, 1, 0, 0, 1, 1, 1],
            [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 1],
            [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 1],
            [1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1]
        ],
        'spawn': [18, 2],
        'exit': [18, 8],
        'message': [9.5, 'BE PATIENT'],
        'cameras': [
            new CameraCycle(13, 8, PI).patrol(1, PI / 2, 3),
            new CameraCycle(13, 11, PI / 2).patrol(1, 0, 3),
        ],
        'guards': [
            new GuardCycle(7, 7).patrol(2, 3, 2),
            new GuardCycle(7, 12).patrol(2, 14, 2),
            new GuardCycle(18, 6).patrol(0, 18, 0).withPhase(2)
        ]
    },

    // Walljump steps
    {
        'matrix': [
            [1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1],
            [1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 1],
            [1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 1],
            [1, 0, 0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 1],
            [1, 1, 1, 1, 0, 0, 1, 1, 1, 0, 1, 1, 1, 0, 0, 0, 0, 0, 0, 1],
            [1, 0, 0, 0, 0, 0, 1, 1, 0, 0, 0, 1, 1, 1, 0, 0, 1, 1, 1, 1],
            [1, 0, 0, 0, 0, 0, 1, 1, 0, 0, 0, 1, 1, 0, 0, 0, 0, 0, 0, 1],
            [1, 0, 0, 0, 0, 0, 1, 1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 1],
            [1, 0, 0, 0, 1, 1, 1, 0, 0, 0, 0, 1, 1, 1, 1, 0, 0, 0, 0, 1],
            [1, 0, 0, 0, 1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 1],
            [1, 0, 0, 0, 1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 1, 1, 1],
            [1, 0, 0, 0, 1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 1],
            [1, 1, 1, 1, 1, 0, 0, 1, 1, 1, 1, 1, 0, 0, 0, 0, 0, 0, 0, 1],
            [1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 1, 1, 1, 0, 0, 0, 1],
            [1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 1],
            [1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 1],
            [1, 0, 0, 0, 1, 1, 1, 1, 1, 0, 0, 1, 1, 1, 0, 0, 0, 1, 1, 1],
            [1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 1],
            [1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 1],
            [1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1]
        ],
        'spawn': [18, 2],
        'exit': [11, 2],
        'cameras': [
            new CameraCycle(13.5, 9.5, PI * 5 / 6).patrol(1, PI / 2, 1),
            new CameraCycle(9, 12.5, PI / 6).patrol(1, PI * 5 / 6, 1),
        ],
        'guards': [
            new GuardCycle(4, 18).patrol(1, 16, 1),
            new GuardCycle(3, 1).patrol(1, 3, 1)
        ]
    },

    // Shortcut over guard
    {
        'matrix': [
            [1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1],
            [1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 1],
            [1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 1],
            [1, 0, 0, 0, 0, 0, 1, 1, 1, 1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 1],
            [1, 0, 0, 1, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 0, 1, 0, 0, 1],
            [1, 0, 1, 1, 0, 0, 0, 0, 0, 1, 1, 1, 1, 1, 1, 1, 1, 0, 0, 1],
            [1, 0, 0, 0, 0, 0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 1],
            [1, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 1],
            [1, 1, 0, 0, 0, 0, 1, 1, 1, 1, 0, 0, 0, 1, 1, 1, 0, 0, 0, 1],
            [1, 1, 0, 0, 0, 1, 1, 1, 1, 1, 0, 0, 0, 1, 0, 0, 0, 0, 0, 1],
            [1, 1, 1, 0, 0, 0, 0, 1, 1, 1, 0, 0, 0, 1, 0, 0, 0, 0, 0, 1],
            [1, 1, 1, 0, 0, 0, 0, 1, 1, 1, 0, 0, 0, 1, 0, 0, 0, 0, 0, 1],
            [1, 1, 1, 1, 1, 0, 0, 1, 1, 1, 0, 0, 0, 1, 0, 0, 0, 1, 1, 1],
            [1, 1, 1, 1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 1],
            [1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 1],
            [1, 0, 0, 0, 0, 0, 1, 1, 1, 1, 0, 0, 0, 1, 0, 0, 0, 0, 0, 1],
            [1, 0, 0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 1],
            [1, 0, 0, 0, 0, 1, 1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 1],
            [1, 0, 0, 0, 0, 1, 1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 1],
            [1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1]
        ],
        'spawn': [18, 2],
        'exit': [18, 8],
        'cameras': [
            new CameraCycle(4, 8, PI / 2).patrol(1, PI * 4 / 5, 1),
            new CameraCycle(13, 17, PI * 3 / 4).patrol(1, PI / 2, 1).withPhase(-0.5),
        ],
        'guards': [
            new GuardCycle(14, 6).patrol(1, 9, 1),
            new GuardCycle(4, 10).patrol(1, 15, 1),
        ]
    },

    // Weird level, not sure what's up
    {
        'matrix': [
            [1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1],
            [1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 1],
            [1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 1],
            [1, 1, 1, 1, 1, 1, 0, 1, 1, 1, 1, 1, 1, 0, 0, 1, 1, 1, 1, 1],
            [1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 1],
            [1, 0, 0, 1, 1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 1],
            [1, 1, 0, 0, 1, 0, 0, 0, 1, 0, 0, 1, 0, 1, 1, 1, 1, 0, 0, 1],
            [1, 0, 0, 1, 1, 0, 0, 0, 0, 0, 0, 0, 0, 1, 1, 0, 0, 0, 0, 1],
            [1, 0, 0, 0, 1, 1, 1, 0, 0, 0, 0, 0, 0, 1, 1, 0, 0, 1, 1, 1],
            [1, 0, 0, 0, 1, 1, 1, 1, 1, 0, 0, 1, 1, 1, 0, 0, 0, 0, 0, 1],
            [1, 0, 0, 0, 1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 1],
            [1, 0, 1, 1, 1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 1, 1, 1, 0, 0, 1],
            [1, 0, 0, 1, 0, 0, 0, 0, 1, 1, 1, 1, 0, 0, 0, 0, 0, 0, 0, 1],
            [1, 0, 0, 1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 1],
            [1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 1, 1, 0, 0, 1, 0, 0, 1],
            [1, 0, 0, 0, 0, 1, 1, 1, 0, 0, 0, 0, 1, 1, 0, 0, 1, 0, 0, 1],
            [1, 0, 0, 0, 0, 0, 1, 1, 0, 0, 0, 0, 0, 0, 0, 0, 1, 1, 0, 1],
            [1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 1],
            [1, 1, 1, 1, 0, 0, 0, 0, 0, 1, 1, 0, 0, 0, 0, 0, 0, 0, 0, 1],
            [1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1]
        ],
        'spawn': [17, 2],
        'exit': [2, 2],
        'cameras': [
            new CameraCycle(12, 14.5, PI * 92 / 128).patrol(1, PI / 4, 1.5),
            new CameraCycle(4, 10, PI / 4).patrol(1, PI * 4 / 5, 1.5),
        ],
        'guards': [
            new GuardCycle(14, 5).patrol(1, 7, 1),
            new GuardCycle(2, 15).patrol(3, 18, 3),
        ]
    },

    // Stairs with guards
    {
        'matrix': [
            [1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1],
            [1, 1, 1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 0, 1],
            [1, 1, 1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 0, 1],
            [1, 1, 1, 0, 0, 0, 1, 1, 1, 0, 0, 0, 1, 0, 0, 0, 0, 0, 0, 1],
            [1, 1, 1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 0, 1],
            [1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 0, 1],
            [1, 0, 0, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 1, 1, 0, 0, 1],
            [1, 0, 0, 0, 1, 1, 0, 0, 0, 1, 1, 0, 1, 0, 0, 0, 0, 0, 0, 1],
            [1, 0, 0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 1, 0, 0, 0, 0, 0, 0, 1],
            [1, 0, 0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 1, 1, 0, 0, 0, 0, 0, 1],
            [1, 1, 1, 0, 0, 1, 1, 1, 1, 1, 0, 0, 0, 0, 0, 0, 1, 1, 1, 1],
            [1, 0, 0, 0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 1, 1],
            [1, 0, 0, 0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 1, 1],
            [1, 0, 1, 1, 1, 1, 0, 1, 0, 0, 0, 0, 0, 0, 1, 1, 1, 1, 1, 1],
            [1, 0, 0, 0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 0, 0, 0, 1, 1, 1, 1],
            [1, 0, 0, 0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 0, 0, 0, 1, 1, 1, 1],
            [1, 1, 1, 0, 0, 1, 1, 1, 0, 0, 0, 0, 1, 1, 1, 1, 1, 1, 1, 1],
            [1, 0, 0, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 1, 1, 1, 1, 1, 1, 1],
            [1, 0, 0, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 1, 1, 1, 1, 1, 1, 1],
            [1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1]
        ],
        'spawn': [18, 1],
        'exit': [5, 15.5],
        'cameras': [
            new CameraCycle(14, 3.5, PI * 3 / 4).patrol(1.5, PI / 4, 1),
            new CameraCycle(4, 7, PI * 3 / 4).patrol(1, PI / 4, 1),
        ],
        'guards': [
            new GuardCycle(12, 5).patrol(1, 2, 1),
            new GuardCycle(15, 15).patrol(2, 12, 0),
            new GuardCycle(12, 17).patrol(2, 14, 0),
        ]
    },

    // Alternate wall jumps
    {
        'matrix': [
            [1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1],
            [1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 1],
            [1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 1, 1, 1, 1, 1, 0, 0, 0, 1],
            [1, 0, 0, 0, 0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0, 1],
            [1, 1, 1, 1, 1, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0, 1],
            [1, 0, 0, 0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 0, 0, 1, 0, 0, 0, 1],
            [1, 0, 0, 0, 0, 0, 0, 1, 1, 1, 1, 1, 1, 1, 0, 1, 0, 0, 0, 1],
            [1, 0, 0, 0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 1],
            [1, 1, 1, 1, 1, 0, 0, 1, 0, 0, 0, 0, 0, 1, 1, 1, 1, 1, 0, 1],
            [1, 0, 0, 0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 1],
            [1, 0, 0, 0, 0, 0, 0, 1, 0, 0, 1, 0, 0, 0, 0, 1, 1, 1, 1, 1],
            [1, 0, 0, 0, 0, 0, 0, 1, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 1],
            [1, 1, 1, 1, 1, 0, 0, 1, 0, 0, 1, 0, 0, 0, 1, 1, 0, 0, 0, 1],
            [1, 0, 0, 0, 0, 0, 0, 1, 0, 0, 1, 0, 0, 0, 1, 1, 0, 0, 0, 1],
            [1, 0, 0, 0, 0, 0, 0, 1, 0, 0, 1, 0, 0, 0, 0, 0, 0, 0, 0, 1],
            [1, 0, 0, 0, 0, 0, 0, 1, 0, 0, 1, 0, 0, 0, 0, 0, 0, 0, 0, 1],
            [1, 1, 1, 1, 1, 0, 0, 1, 0, 0, 1, 1, 1, 1, 1, 1, 0, 0, 0, 1],
            [1, 0, 0, 0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 1],
            [1, 0, 0, 0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 1],
            [1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1]
        ],
        'spawn': [18, 2],
        'exit': [18, 9],
        'cameras': [
            new CameraCycle(13, 1, PI / 3).patrol(1, 2 * PI / 3, 1),
            new CameraCycle(9, 1, PI * 2 / 3).patrol(1, PI / 3, 1),
            new CameraCycle(5, 1, PI / 3).patrol(1, 2 * PI / 3, 1),
            new CameraCycle(3, 12, PI / 2).wait(4).rotateTo(1, 0).wait(1).rotateTo(1, PI / 2),
            new CameraCycle(7, 8, 0).patrol(1, PI / 2, 1),
            new CameraCycle(11, 17, PI * 3 / 4).wait(5).rotateTo(1, PI / 3).wait(1).rotateTo(1, PI * 3 / 4),
        ],
        'guards': []
    },

    // Final level: a million routes
    {
        'matrix': [
            [1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1],
            [1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 1],
            [1, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 1],
            [1, 0, 0, 1, 1, 1, 0, 1, 1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 1],
            [1, 0, 0, 1, 0, 0, 0, 0, 1, 1, 1, 1, 1, 1, 0, 1, 1, 1, 1, 1],
            [1, 0, 0, 0, 0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 0, 1, 0, 0, 0, 1],
            [1, 0, 0, 1, 1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 1],
            [1, 0, 0, 1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 1],
            [1, 0, 0, 1, 0, 0, 0, 1, 1, 1, 1, 1, 1, 0, 1, 1, 0, 0, 0, 1],
            [1, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1],
            [1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 1],
            [1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 1, 1, 1],
            [1, 0, 0, 0, 0, 0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 1],
            [1, 0, 0, 0, 0, 1, 1, 0, 0, 1, 1, 0, 0, 0, 1, 0, 0, 0, 0, 1],
            [1, 1, 1, 1, 1, 1, 0, 0, 0, 0, 1, 1, 1, 1, 1, 0, 0, 0, 0, 1],
            [1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 1],
            [1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 1, 1, 1],
            [1, 0, 0, 0, 0, 0, 0, 0, 0, 1, 1, 0, 0, 0, 0, 0, 0, 0, 0, 1],
            [1, 0, 0, 0, 0, 0, 0, 0, 0, 1, 1, 0, 0, 0, 0, 0, 0, 0, 0, 1],
            [1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1]
        ],
        'spawn': [16, 2],
        'exit': [3, 11],
        'message': [10.5, 'THIS IS IT'],
        'cameras': [
            new CameraCycle(17, 18, PI / 2).patrol(1, 8 * PI / 9, 1),
            new CameraCycle(5, 9, PI / 6).wait(4).rotateTo(1, PI / 2).wait(1).rotateTo(1, PI / 6),
        ],
        'guards': [
            new GuardCycle(13, 11).patrol(1, 13, 1),
            new GuardCycle(3, 13).patrol(1, 9, 1),
            new GuardCycle(13, 1).patrol(1, 4, 1),
        ]
    }

].map((definition, i) => new Level(i, definition));

if (DEBUG) {
    LEVELS = LEVELS.slice(0, getDebugValue('levelCount', 0) || LEVELS.length);
}

MAX_LEVEL_ALTITUDE = LEVELS.length * LEVEL_HEIGHT + TOWER_BASE_HEIGHT - LEVEL_HEIGHT;


// --- src/js/sound/jsfxr.js ---
/**
* SfxrParams
*
* Copyright 2010 Thomas Vian
*
* Licensed under the Apache License, Version 2.0 (the "License");
* you may not use this file except in compliance with the License.
* You may obtain a copy of the License at
*
*   http://www.apache.org/licenses/LICENSE-2.0
*
* Unless required by applicable law or agreed to in writing, software
* distributed under the License is distributed on an "AS IS" BASIS,
* WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
* See the License for the specific language governing permissions and
* limitations under the License.
*
* @author Thomas Vian
*/
/** @constructor */
function SfxrParams() {
    //--------------------------------------------------------------------------
    //
    //  Settings String Methods
    //
    //--------------------------------------------------------------------------

    /**
    * Parses a settings array into the parameters
    * @param array Array of the settings values, where elements 0 - 23 are
    *                a: waveType
    *                b: attackTime
    *                c: sustainTime
    *                d: sustainPunch
    *                e: decayTime
    *                f: startFrequency
    *                g: minFrequency
    *                h: slide
    *                i: deltaSlide
    *                j: vibratoDepth
    *                k: vibratoSpeed
    *                l: changeAmount
    *                m: changeSpeed
    *                n: squareDuty
    *                o: dutySweep
    *                p: repeatSpeed
    *                q: phaserOffset
    *                r: phaserSweep
    *                s: lpFilterCutoff
    *                t: lpFilterCutoffSweep
    *                u: lpFilterResonance
    *                v: hpFilterCutoff
    *                w: hpFilterCutoffSweep
    *                x: masterVolume
    * @return If the string successfully parsed
    */
    this.setSettings = function(values){
        for(var i = 0 ; i < 24 ; i++){
            this[String.fromCharCode(97 + i)] = values[i] || 0;
        }

        // I moved this here from the reset(true) function
        if (this.c < 0.01) {
            this.c = 0.01;
        }

        var totalTime = this.b + this.c + this.e;
        if (totalTime < 0.18) {
            var multiplier = 0.18 / totalTime;
            this.b *= multiplier;
            this.c *= multiplier;
            this.e *= multiplier;
        }
    };
}

/**
* SfxrSynth
*
* Copyright 2010 Thomas Vian
*
* Licensed under the Apache License, Version 2.0 (the "License");
* you may not use this file except in compliance with the License.
* You may obtain a copy of the License at
*
*   http://www.apache.org/licenses/LICENSE-2.0
*
* Unless required by applicable law or agreed to in writing, software
* distributed under the License is distributed on an "AS IS" BASIS,
* WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
* See the License for the specific language governing permissions and
* limitations under the License.
*
* @author Thomas Vian
*/
/** @constructor */
function SfxrSynth() {
    // All variables are kept alive through function closures

    //--------------------------------------------------------------------------
    //
    //  Sound Parameters
    //
    //--------------------------------------------------------------------------

    this._params = new SfxrParams();  // Params instance

    //--------------------------------------------------------------------------
    //
    //  Synth Variables
    //
    //--------------------------------------------------------------------------

    var _envelopeLength0, // Length of the attack stage
        _envelopeLength1, // Length of the sustain stage
        _envelopeLength2, // Length of the decay stage

        _period,          // Period of the wave
        _maxPeriod,       // Maximum period before sound stops (from minFrequency)

        _slide,           // Note slide
        _deltaSlide,      // Change in slide

        _changeAmount,    // Amount to change the note by
        _changeTime,      // Counter for the note change
        _changeLimit,     // Once the time reaches this limit, the note changes

        _squareDuty,      // Offset of center switching point in the square wave
        _dutySweep;       // Amount to change the duty by

    //--------------------------------------------------------------------------
    //
    //  Synth Methods
    //
    //--------------------------------------------------------------------------

    /**
    * Resets the runing variables from the params
    * Used once at the start (total reset) and for the repeat effect (partial reset)
    */
    this.resetManglable = function() {
        // Shorter reference
        var p = this._params;

        _period       = 100 / (p.f * p.f + 0.001);
        _maxPeriod    = 100 / (p.g   * p.g   + 0.001);

        _slide        = 1 - p.h * p.h * p.h * 0.01;
        _deltaSlide   = -p.i * p.i * p.i * 0.000001;

        if(!p.a){
            _squareDuty = 0.5 - p.n / 2;
            _dutySweep  = -p.o * 0.00005;
        }

        _changeAmount = 1 + p.l * p.l * (p.l > 0 ? -0.9 : 10);
        _changeTime   = 0;
        _changeLimit  = p.m == 1 ? 0 : (1 - p.m) * (1 - p.m) * 20000 + 32;
    };

    // I split the reset() function into two functions for better readability
    this.totalReset = function() {
        this.resetManglable();

        // Shorter reference
        var p = this._params;

        // Calculating the length is all that remained here, everything else moved somewhere
        _envelopeLength0 = p.b  * p.b  * 100000;
        _envelopeLength1 = p.c * p.c * 100000;
        _envelopeLength2 = p.e   * p.e   * 100000 + 12;
        // Full length of the volume envelop (and therefore sound)
        // Make sure the length can be divided by 3 so we will not need the padding "==" after base64 encode
        return ((_envelopeLength0 + _envelopeLength1 + _envelopeLength2) / 3 | 0) * 3;
    };

    /**
    * Writes the wave to the supplied buffer ByteArray
    * @param buffer A ByteArray to write the wave to
    * @return If the wave is finished
    */
    this.synthWave = function(buffer, length) {
        // Shorter reference
        var p = this._params;

        // If the filters are active
        var _filters = p.s != 1 || p.v,
            // Cutoff multiplier which adjusts the amount the wave position can move
            _hpFilterCutoff = p.v * p.v * 0.1,

            // Speed of the high-pass cutoff multiplier
            _hpFilterDeltaCutoff = 1 + p.w * 0.0003,

            // Cutoff multiplier which adjusts the amount the wave position can move
            _lpFilterCutoff = p.s * p.s * p.s * 0.1,

            // Speed of the low-pass cutoff multiplier
            _lpFilterDeltaCutoff = 1 + p.t * 0.0001,

            // If the low pass filter is active
            _lpFilterOn = p.s != 1,

            // masterVolume * masterVolume (for quick calculations)
            _masterVolume = p.x * p.x,

            // Minimum frequency before stopping
            _minFreqency = p.g,

            // If the phaser is active
            _phaser = p.q || p.r,

            // Change in phase offset
            _phaserDeltaOffset = p.r * p.r * p.r * 0.2,

            // Phase offset for phaser effect
            _phaserOffset = p.q * p.q * (p.q < 0 ? -1020 : 1020),

            // Once the time reaches this limit, some of the    iables are reset
            _repeatLimit = p.p ? ((1 - p.p) * (1 - p.p) * 20000 | 0) + 32 : 0,

            // The punch factor (louder at begining of sustain)
            _sustainPunch = p.d,

            // Amount to change the period of the wave by at the peak of the vibrato wave
            _vibratoAmplitude = p.j / 2,

            // Speed at which the vibrato phase moves
            _vibratoSpeed = p.k * p.k * 0.01,

            // The type of wave to generate
            _waveType = p.a;

        var _envelopeLength      = _envelopeLength0,     // Length of the current envelope stage
            _envelopeOverLength0 = 1 / _envelopeLength0, // (for quick calculations)
            _envelopeOverLength1 = 1 / _envelopeLength1, // (for quick calculations)
            _envelopeOverLength2 = 1 / _envelopeLength2; // (for quick calculations)

        // Damping muliplier which restricts how fast the wave position can move
        var _lpFilterDamping = 5 / (1 + p.u * p.u * 20) * (0.01 + _lpFilterCutoff);
        if (_lpFilterDamping > 0.8) {
            _lpFilterDamping = 0.8;
        }
        _lpFilterDamping = 1 - _lpFilterDamping;

        var _finished = false,     // If the sound has finished
            _envelopeStage    = 0, // Current stage of the envelope (attack, sustain, decay, end)
            _envelopeTime     = 0, // Current time through current enelope stage
            _envelopeVolume   = 0, // Current volume of the envelope
            _hpFilterPos      = 0, // Adjusted wave position after high-pass filter
            _lpFilterDeltaPos = 0, // Change in low-pass wave position, as allowed by the cutoff and damping
            _lpFilterOldPos,       // Previous low-pass wave position
            _lpFilterPos      = 0, // Adjusted wave position after low-pass filter
            _periodTemp,           // Period modified by vibrato
            _phase            = 0, // Phase through the wave
            _phaserInt,            // Integer phaser offset, for bit maths
            _phaserPos        = 0, // Position through the phaser buffer
            _pos,                  // Phase expresed as a Number from 0-1, used for fast sin approx
            _repeatTime       = 0, // Counter for the repeats
            _sample,               // Sub-sample calculated 8 times per actual sample, averaged out to get the super sample
            _superSample,          // Actual sample writen to the wave
            _vibratoPhase     = 0; // Phase through the vibrato sine wave

        // Buffer of wave values used to create the out of phase second wave
        var _phaserBuffer = new Array(1024),

            // Buffer of random values used to generate noise
            _noiseBuffer  = new Array(32);

        for (var i = _phaserBuffer.length; i--; ) {
            _phaserBuffer[i] = 0;
        }
        for (i = _noiseBuffer.length; i--; ) {
            _noiseBuffer[i] = rnd(-1, 1);
        }

        for (i = 0; i < length; i++) {
            if (_finished) {
                return i;
            }

            // Repeats every _repeatLimit times, partially resetting the sound parameters
            if (_repeatLimit) {
                if (++_repeatTime >= _repeatLimit) {
                    _repeatTime = 0;
                    this.resetManglable();
                }
            }

            // If _changeLimit is reached, shifts the pitch
            if (_changeLimit) {
                if (++_changeTime >= _changeLimit) {
                    _changeLimit = 0;
                    _period *= _changeAmount;
                }
            }

            // Acccelerate and apply slide
            _slide += _deltaSlide;
            _period *= _slide;

            // Checks for frequency getting too low, and stops the sound if a minFrequency was set
            if (_period > _maxPeriod) {
                _period = _maxPeriod;
                if (_minFreqency > 0) {
                    _finished = true;
                }
            }

            _periodTemp = _period;

            // Applies the vibrato effect
            if (_vibratoAmplitude > 0) {
                _vibratoPhase += _vibratoSpeed;
                _periodTemp *= 1 + sin(_vibratoPhase) * _vibratoAmplitude;
            }

            _periodTemp |= 0;
            if (_periodTemp < 8) {
                _periodTemp = 8;
            }

            // Sweeps the square duty
            if (!_waveType) {
                _squareDuty += _dutySweep;
                if (_squareDuty < 0) {
                    _squareDuty = 0;
                } else if (_squareDuty > 0.5) {
                    _squareDuty = 0.5;
                }
            }

            // Moves through the different stages of the volume envelope
            if (++_envelopeTime > _envelopeLength) {
                _envelopeTime = 0;

                switch (++_envelopeStage)  {
                    case 1:
                        _envelopeLength = _envelopeLength1;
                        break;
                    case 2:
                        _envelopeLength = _envelopeLength2;
                }
            }

            // Sets the volume based on the position in the envelope
            switch (_envelopeStage) {
                case 0:
                    _envelopeVolume = _envelopeTime * _envelopeOverLength0;
                    break;
                case 1:
                    _envelopeVolume = 1 + (1 - _envelopeTime * _envelopeOverLength1) * 2 * _sustainPunch;
                    break;
                case 2:
                    _envelopeVolume = 1 - _envelopeTime * _envelopeOverLength2;
                    break;
                case 3:
                    _envelopeVolume = 0;
                    _finished = true;
            }

            // Moves the phaser offset
            if (_phaser) {
                _phaserOffset += _phaserDeltaOffset;
                _phaserInt = _phaserOffset | 0;
                if (_phaserInt < 0) {
                    _phaserInt = -_phaserInt;
                } else if (_phaserInt > 1023) {
                    _phaserInt = 1023;
                }
            }

            // Moves the high-pass filter cutoff
            if (_filters && _hpFilterDeltaCutoff) {
                _hpFilterCutoff *= _hpFilterDeltaCutoff;
                if (_hpFilterCutoff < 0.00001) {
                    _hpFilterCutoff = 0.00001;
                } else if (_hpFilterCutoff > 0.1) {
                    _hpFilterCutoff = 0.1;
                }
            }

            _superSample = 0;
            for (var j = 8; j--; ) {
                // Cycles through the period
                _phase++;
                if (_phase >= _periodTemp) {
                    _phase %= _periodTemp;

                    // Generates new random noise for this period
                    if (_waveType == 3) {
                        for (var n = _noiseBuffer.length; n--; ) {
                            _noiseBuffer[n] = rnd(-1, 1);
                        }
                    }
                }

                // Gets the sample from the oscillator
                switch (_waveType) {
                    case 0: // Square wave
                        _sample = ((_phase / _periodTemp) < _squareDuty) ? 0.5 : -0.5;
                        break;
                    case 1: // Saw wave
                        _sample = 1 - _phase / _periodTemp * 2;
                        break;
                    case 2: // Sine wave (fast and accurate approx)
                        _pos = _phase / _periodTemp;
                        _pos = (_pos > 0.5 ? _pos - 1 : _pos) * 6.28318531;
                        _sample = 1.27323954 * _pos + 0.405284735 * _pos * _pos * (_pos < 0 ? 1 : -1);
                        _sample = 0.225 * ((_sample < 0 ? -1 : 1) * _sample * _sample  - _sample) + _sample;
                        break;
                    case 3: // Noise
                        _sample = _noiseBuffer[abs(_phase * 32 / _periodTemp | 0)];
                }

                // Applies the low and high pass filters
                if (_filters) {
                    _lpFilterOldPos = _lpFilterPos;
                    _lpFilterCutoff *= _lpFilterDeltaCutoff;
                    if (_lpFilterCutoff < 0) {
                        _lpFilterCutoff = 0;
                    } else if (_lpFilterCutoff > 0.1) {
                        _lpFilterCutoff = 0.1;
                    }

                    if (_lpFilterOn) {
                        _lpFilterDeltaPos += (_sample - _lpFilterPos) * _lpFilterCutoff;
                        _lpFilterDeltaPos *= _lpFilterDamping;
                    } else {
                        _lpFilterPos = _sample;
                        _lpFilterDeltaPos = 0;
                    }

                    _lpFilterPos += _lpFilterDeltaPos;

                    _hpFilterPos += _lpFilterPos - _lpFilterOldPos;
                    _hpFilterPos *= 1 - _hpFilterCutoff;
                    _sample = _hpFilterPos;
                }

                // Applies the phaser effect
                if (_phaser) {
                    _phaserBuffer[_phaserPos % 1024] = _sample;
                    _sample += _phaserBuffer[(_phaserPos - _phaserInt + 1024) % 1024];
                    _phaserPos++;
                }

                _superSample += _sample;
            }

            // Averages out the super samples and applies volumes
            _superSample *= 0.125 * _envelopeVolume * _masterVolume;

            // Clipping if too loud
            buffer[i] = _superSample >= 1 ? 32767 : _superSample <= -1 ? -32768 : _superSample * 32767 | 0;
        }

        return length;
    };
}

// Adapted from http://codebase.es/riffwave/
var synth = new SfxrSynth();

// Export for the Closure Compiler
var jsfxr = function(settings) {
    // Initialize SfxrParams
    synth._params.setSettings(settings);

    // Synthesize Wave
    var envelopeFullLength = synth.totalReset();
    var data = new Uint8Array(((envelopeFullLength + 1) / 2 | 0) * 4 + 44);
    var used = synth.synthWave(new Uint16Array(data.buffer, 44), envelopeFullLength) * 2;
    var dv = new Uint32Array(data.buffer, 0, 44);

    // Initialize header
    dv[0] = 0x46464952; // "RIFF"
    dv[1] = used + 36;  // put total size here
    dv[2] = 0x45564157; // "WAVE"
    dv[3] = 0x20746D66; // "fmt "
    dv[4] = 0x00000010; // size of the following
    dv[5] = 0x00010001; // Mono: 1 channel, PCM format
    dv[6] = 0x0000AC44; // 44,100 samples per second
    dv[7] = 0x00015888; // byte rate: two bytes per sample
    dv[8] = 0x00100002; // 16 bits per sample, aligned on every two bytes
    dv[9] = 0x61746164; // "data"
    dv[10] = used;      // put number of samples here

    // Base64 encoding written by me, @maettig
    used += 44;
    var i = 0,
        base64Characters = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/',
        output = 'data:audio/wav;base64,';
    for (; i < used; i += 3){
        var a = data[i] << 16 | data[i + 1] << 8 | data[i + 2];
        output += base64Characters[a >> 18] + base64Characters[a >> 12 & 63] + base64Characters[a >> 6 & 63] + base64Characters[a & 63];
    }

    var wavBytes = new Uint8Array(data.slice(0, used));
    var fallbackAudio = new Audio();
    fallbackAudio.src = output;

    return {
        wavBuffer: wavBytes.buffer,
        fallbackAudio: fallbackAudio
    };
};


// --- src/js/sound/sounds.js ---
let GAME_AUDIO_CTX = null;
let GAME_SOUND_MUTED = false;
let GAME_SOUND_UNLOCKED = false;
const PENDING_SOUNDS = [];

function getAudioCtx() {
    if (!GAME_AUDIO_CTX && (window.AudioContext || window.webkitAudioContext)) {
        const Ctx = window.AudioContext || window.webkitAudioContext;
        GAME_AUDIO_CTX = new Ctx();
    }
    return GAME_AUDIO_CTX;
}

function updateSoundButtonUI() {
    const btn = document.getElementById('sound-toggle');
    const icon = document.getElementById('sound-icon');
    const label = document.getElementById('sound-label');
    if (!btn || !icon || !label) return;
    if (GAME_SOUND_MUTED) {
        btn.classList.remove('sound-on');
        icon.innerHTML = '&#128263;';
        label.textContent = 'Muted';
    } else {
        btn.classList.add('sound-on');
        icon.innerHTML = '&#128266;';
        label.textContent = 'Sound On';
    }
}

function unlockGameAudio() {
    const ctx = getAudioCtx();
    if (!ctx) return;
    if (ctx.state === 'suspended') {
        ctx.resume().then(() => {
            GAME_SOUND_UNLOCKED = ctx.state === 'running';
            updateSoundButtonUI();
        }).catch(() => {});
    } else if (ctx.state === 'running') {
        GAME_SOUND_UNLOCKED = true;
        updateSoundButtonUI();
    }
    while (PENDING_SOUNDS.length) {
        PENDING_SOUNDS.shift()();
    }
}

sound = definition => {
    const entry = jsfxr(definition);
    let audioBuffer = null;
    let decodingStarted = false;

    function ensureDecoded() {
        if (decodingStarted || audioBuffer) return;
        const ctx = getAudioCtx();
        if (!ctx) return;
        decodingStarted = true;
        ctx.decodeAudioData(entry.wavBuffer.slice(0))
            .then(buf => { audioBuffer = buf; })
            .catch(() => { decodingStarted = false; });
    }

    PENDING_SOUNDS.push(ensureDecoded);

    return () => {
        if (GAME_SOUND_MUTED) return;
        const ctx = getAudioCtx();
        if (ctx) {
            if (ctx.state === 'suspended') {
                ctx.resume().catch(() => {});
            }
            ensureDecoded();
            if (audioBuffer && ctx.state === 'running') {
                const src = ctx.createBufferSource();
                src.buffer = audioBuffer;
                src.connect(ctx.destination);
                src.start(0);
                return;
            }
        }
        try {
            entry.fallbackAudio.currentTime = 0;
            const p = entry.fallbackAudio.play();
            if (p && p.catch) p.catch(() => {});
        } catch (e) {}
    };
};

beepSound = sound([0,,0.0759,0.3764,0.3201,0.5109,,,,,,,,,,,,,1,,,,,0.53]);
exitSound = sound([0,,0.0424,0.4676,0.4241,0.4421,,,,,,0.3703,0.5339,,,,,,1,,,,,0.53]);
failSound = sound([0,0.05,0.19,0.41,0.29,0.12,,,,0.2,1,,,,,,,,1,,,,,0.53]);
finishSound = sound([0,,0.01,0.3568,0.432,0.71,,,,,,0.5058,0.6842,,,,,,1,,,,,0.53]);
jumpSound = sound([0,,0.0119,,0.29,0.18,,0.2838,,,,,,0.4169,,,,,1,,,0.191,,0.53]);
landSound = sound([3,,0.06,,0.24,0.99,,0.1979,,,,,,,,,,,1,,,,,0.2]);
nextLevelSound = sound([3,0.42,0.01,,0.48,0.99,,-0.04,-0.04,,,-0.04,,,,0.6839,,,0.27,-0.02,,,,0.53]);
notFoundSound = sound([0,,0.0759,0.22,0.36,0.13,,,,0.03,0.23,-0.06,,,,,,,1,,,,,0.53]);


// --- src/js/keyboard.js (disabled: phone-only WebRTC controls) ---
down = {};
onkeydown = () => {};
onkeyup = () => {};
onblur = oncontextmenu = () => {};

if (DEBUG) {
    mousePosition = {'x': 0, 'y': 0};
    onmousemove = e => {
        const canvasCoords = CANVAS.getBoundingClientRect();

        const x = CANVAS_WIDTH * (e.pageX - canvasCoords.left) / canvasCoords.width;
        const y = CANVAS.height * (e.pageY - canvasCoords.top) / canvasCoords.height;

        mousePosition.x = x;
        mousePosition.y = y;
    };
}


// --- src/js/touch.js (disabled on host: phone-only WebRTC controls) ---
ontouchstart = ontouchmove = ontouchend = ontouchcancel = () => {};


// --- src/js/gamepad.js ---
gamepads = () => (navigator.getGamepads ? Array.from(navigator.getGamepads()) : []).filter(x => !!x);

isGamepadButtonPressed = buttonIndex => {
    const pads = gamepads();
    for (var i = 0; i < pads.length; i++) {
        try {
            if (pads[i].buttons[buttonIndex].pressed) {
                return true;
            }
        } catch (e) {}
    }
};

isGamepadAxisNearValue = (axisIndex, targetValue) => {
    const pads = gamepads();
    for (var i = 0; i < pads.length; i++) {
        try {
            if (abs(targetValue - pads[i].axes[axisIndex]) < 0.5) {
                return true;
            }
        } catch (e) {}
    }
};


// --- src/js/input.js (phone-only WebRTC controller input) ---
remoteDown = {
    'left': false,
    'right': false,
    'jump': false,
    'retry': false
};

INPUT = {
    'jump': () => remoteDown.jump,
    'left': () => remoteDown.left,
    'right': () => remoteDown.right,
};


// --- src/js/difficulty.js ---
NORMAL_DIFFICULTY = {
    'label': 'HARD',
    'timeFactor': 1,
    'visionFactor': 1
};
EASY_DIFFICULTY = {
    'label': 'NORMAL',
    'timeFactor': 0.8,
    'visionFactor': 0.7
};
SUPER_EASY_DIFFICULTY = {
    'label': 'EASY',
    'timeFactor': 0.6,
    'visionFactor': 0.5
};
HARD_DIFFICULTY = {
    'label': 'NIGHTMARE',
    'timeFactor': 1,
    'visionFactor': 10
};

difficultySettings = () => {
    const settings = [
        SUPER_EASY_DIFFICULTY,
        EASY_DIFFICULTY,
        NORMAL_DIFFICULTY,
        HARD_DIFFICULTY
    ]

    if (document.monetization && document.monetization.state === 'started') {
        settings.push({
            'label': 'PRACTICE',
            'timeFactor': 1,
            'visionFactor': 1,
            'noSpotters': true
        });
    }

    return settings;
};


// --- src/js/game.js ---
const NINJA_POSITION = {
    'x': LEVEL_WIDTH / 2 + 30,
    'y': -PLAYER_RADIUS
};
const TITLE_FONT = italicFont(120);
const INTER_TITLE_FONT = italicFont(24);

class Game {

    constructor() {
        G = this;
        G.clock = 0;

        G.timer = 0;
        G.timerActive = false;

        G.difficulty = EASY_DIFFICULTY;
        G.wasDifficultyChangedDuringRun = false;
        G.difficultyPromptShown = false;

        G.level = LEVELS[0];
        G.level.prepare();

        G.renderables = [];

        G.bottomScreenAltitude = MAX_LEVEL_ALTITUDE + LEVEL_HEIGHT - CANVAS_HEIGHT / 2 + 100;
        G.windowsAlpha = 1;

        G.introAlpha = 1;
        G.mainTitleAlpha = 1;
        G.mainTitleYOffset = 1;
        G.interTitleYOffset = 1;

        G.bandanaSource = {'x': NINJA_POSITION.x, 'y': NINJA_POSITION.y - 10};
        G.bandanaTrail = Array(~~(MAX_BANDANA_LENGTH / MAIN_MENU_BANDANA_X_INTERVAL)).fill(0).map((x, i) => {
            return { 'x': G.bandanaSource.x + PLAYER_RADIUS / 2 + i * MAIN_MENU_BANDANA_X_INTERVAL};
        })

        G.mainTitle = 'STEAL';
        G.interTitle = 'THE';

        interp(G, 'introAlpha', 1, 0, 1, 2, null, () => {
            if (!G.isStarted && !window.IS_PHONE_CONNECTED && window.showPhoneConnectModal) {
                setTimeout(() => {
                    if (!G.isStarted && !window.IS_PHONE_CONNECTED) {
                        window.showPhoneConnectModal();
                    }
                }, 400);
            }
        });
        interp(G, 'mainTitleYOffset', -CANVAS_HEIGHT , 0, 0.3, 0.5, null, () => {
            G.shakeTitleTime = 0.1;

            R.font = TITLE_FONT;
            G.dust(measureText(G.mainTitle).width / 2, TITLE_Y + 50, 100);
        });
        interp(G, 'interTitleYOffset', CANVAS_HEIGHT, 0, 0.3, 1, null, () => {
            G.shakeTitleTime = 0.1;

            R.font = INTER_TITLE_FONT;
            G.dust(measureText(G.interTitle).width / 2, INTER_TITLE_Y - 20, 5);
        });
    }

    dust(spreadRadius, y, count) {
        for (let i = 0 ; i < count ; i++) {
            G.particle({
                'size': [16],
                'color': '#fff',
                'duration': rnd(0.4, 0.8),
                'x': [CANVAS_WIDTH / 2 + rnd(-spreadRadius, spreadRadius), rnd(-40, 40)],
                'y': [y + rnd(-10, 10), rnd(-15, 15)]
            });
        }
    }

    changeDifficulty() {
        if (G.isStarted) {
            G.wasDifficultyChangedDuringRun = true;
        }

        const settings = difficultySettings();
        const currentDifficultyIndex = settings.indexOf(G.difficulty);
        G.difficulty = settings[(currentDifficultyIndex + 1) % settings.length];
    };

    startAnimation() {
        if (G.isStarted) {
            return;
        }

        G.isStarted = true;

        G.timer = 0;

        G.wasDifficultyChangedDuringRun = false;
        G.queuedTweet = null;

        const startIdx = limit(0, Number(window.START_FLOOR_INDEX) || 0, LEVELS.length - 1);
        G.level = LEVELS[startIdx];
        if (DEBUG) {
            G.level = LEVELS[getDebugValue('level', startIdx)];
        }
        G.level.prepare();
        if (window.updateFloorLabel) window.updateFloorLabel(G.level.index);

        // Fade the title and intertitle out
        interp(G, 'mainTitleAlpha', 1, 0, 0.5);

        // Center the level, hide the windows, then start it
        G.centerLevel(
            G.level.index,
            5,
            0.5,
            () => {
                // Hide the windows, then start the level
                interp(G, 'windowsAlpha', 1, 0, 1, 0, null, () => {
                    G.timerActive = true;
                    G.level.start()
                });
            }
        )

        setTimeout(() => {
            G.menu = new Menu(
                'INFILTRATE THE TOWER',
                'STEAL THE KITKAT'
            );
            G.menu.dim = false;
            G.menu.animateIn();

            setTimeout(() => G.menu.animateOut(), 3000);
        }, 1000);

        beepSound();
    }

    get bestTime() {
        try {
            return parseFloat(localStorage[G.bestTimeKey]) || 0;
        } catch(e) {
            return 0;
        }
    }

    get bestTimeKey() {
        return location.pathname + G.difficulty.label;
    }

    mainMenu() {
        INTERPOLATIONS = [];

        // Go to the top of the tower
        interp(
            G,
            'bottomScreenAltitude',
            G.bottomScreenAltitude,
            MAX_LEVEL_ALTITUDE + LEVEL_HEIGHT - CANVAS_HEIGHT / 2 + 100,
            2,
            0.5,
            easeInOutCubic
        );

        // Show the windows so the tower can be rendered again
        interp(G, 'windowsAlpha', G.windowsAlpha, 1, 1, 1);
        interp(G, 'mainTitleAlpha', 0, 1, 1, 3);

        G.isStarted = false;
        G.timerActive = false;
        G.timer = 0;
    }

    endAnimation() {
        // Allow the player to start the game again
        G.isStarted = false;
        G.timerActive = false;

        // Only save the best time if the player didn't switch the difficulty during
        if (!G.wasDifficultyChangedDuringRun) {
            localStorage[G.bestTimeKey] = min(G.bestTime || 999999, G.timer);
        }

        G.queuedTweet = 'I beat ' + document.title + ' in ' + formatTime(G.timer) + ' on ' + G.difficulty.label + ' ' + 'difficulty!';

        G.mainMenu();

        // Replace the title
        G.mainTitle = 'YOU BEAT';
        G.interTitle = '';

        // Trophies for OS13K (not checking if the player changed difficulty just so they can win trophies more easily)
        const hardTrophy = G.difficulty == HARD_DIFFICULTY;
        const normalTrophy = G.difficulty == NORMAL_DIFFICULTY || hardTrophy;

        const keyPrefix = `OS13kTrophy,GG,${document.title},Beat the game - `;
        const value = `Steal the KitKat`;

        if (normalTrophy) {
            localStorage[keyPrefix + 'normal'] = value;
        }

        if (hardTrophy) {
            localStorage[keyPrefix + 'nightmare'] = value;
        }

        localStorage[keyPrefix + 'any'] = value;
    }

    cycle(e) {
        if (DEBUG) {
            if (down[KEYBOARD_F]) {
                e *= 4;
            }
            if (down[KEYBOARD_G]) {
                e *= 0.25;
            }
        }

        if (G.timerActive) {
            G.timer += e;
        }
        G.clock += e;
        G.shakeTitleTime -= e;

        if (window.LOBBY_OPEN && G.isStarted) {
            const jumpNow = INPUT.jump();
            if (jumpNow && !G.lobbyJumpWasDown && (Date.now() - (window.LOBBY_OPENED_AT || 0)) > 350) {
                if (window.closeLobbyModal) window.closeLobbyModal();
                beepSound();
            }
            G.lobbyJumpWasDown = jumpNow;
        } else {
            G.lobbyJumpWasDown = INPUT.jump();
        }

        if (INPUT.jump() && !window.LOBBY_OPEN) {
            G.startAnimation();
        }

        G.level.cycle(e);
        INTERPOLATIONS.slice().forEach(i => i.cycle(e));
    }

    centerLevel(levelIndex, duration, delay, callback) {
        // Move the camera to the new level, and only then start it
        interp(
            G,
            'bottomScreenAltitude',
            G.bottomScreenAltitude,
            G.levelBottomAltitude(levelIndex) - TOWER_BASE_HEIGHT,
            duration,
            delay,
            easeInOutCubic,
            callback
        );
    }

    nextLevel() {
        // Stop the previous level
        G.level.stop();

        // Prepare the new one
        G.level = LEVELS[G.level.index + 1];
        if (window.updateFloorLabel) window.updateFloorLabel(G.level.index);
        G.level.prepare();

        // Move the camera to the new level, and only then start it
        G.centerLevel(G.level.index, 0.5, 0, () => G.level.start());

        nextLevelSound();
    }

    levelBottomAltitude(levelIndex) {
        return levelIndex * LEVEL_HEIGHT;
    }

    render() {
        if (DEBUG) {
            resetPerfLogs();
        }

        if (DEBUG) {
            G.castIterations = 0;
        }

        if (DEBUG && getDebugValue('zoom')) {
            translate(-mousePosition.x + CANVAS_WIDTH / 2, -mousePosition.y + CANVAS_HEIGHT / 2);
            translate(CANVAS_WIDTH / 2, CANVAS_HEIGHT / 2);
            scale(getDebugValue('zoom'), getDebugValue('zoom'));
            translate(-CANVAS_WIDTH / 2, -CANVAS_HEIGHT / 2);
        }

        // Sky
        fs(SKY_BACKGROUND);
        fr(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT); // TODO maybe split into two?

        if (DEBUG) logPerf('sky');

        // Twinkling stars
        wrap(() => {
            const starRng = createNumberGenerator(7);
            for (let i = 0; i < 60; i++) {
                const sx = starRng.floating() * CANVAS_WIDTH;
                const sy = starRng.floating() * CANVAS_HEIGHT * 0.6;
                const sr = starRng.between(1, 2.5);
                R.globalAlpha = 0.3 + 0.7 * (sin(G.clock * starRng.between(1.5, 4) + i) * 0.5 + 0.5);
                fs('#fef9c3');
                fillCircle(sx, sy, sr);
            }
        });

        // Moon with soft winter halo
        wrap(() => {
            R.globalAlpha = 0.14;
            fs('#e0f2fe');
            fillCircle(CANVAS_WIDTH - 200, 100, 78);
            R.globalAlpha = 1;
            fs('#f8fafc');
            fillCircle(CANVAS_WIDTH - 200, 100, 50);
        });

        if (DEBUG) logPerf('moon');

        // Buildings in the background
        BUILDINGS_BACKGROUND.forEach((layer, i) => wrap (() => {
            const layerRatio = 0.2 + 0.8 * i / (BUILDINGS_BACKGROUND.length - 1);

            const altitudeRatio = G.bottomScreenAltitude / MAX_LEVEL_ALTITUDE;

            fs(layer);
            translate(0, ~~(CANVAS_HEIGHT - layer.height + altitudeRatio * layerRatio * 400));

            fr(0, 0, CANVAS_WIDTH, layer.height);
        }));

        if (DEBUG) logPerf('builds bg');

        // Gentle falling Christmas snow
        wrap(() => {
            const rng = createNumberGenerator(1);
            for (let i = 0; i < 160; i++) {
                const startX = rng.floating();
                const startY = rng.floating();
                const speed = rng.between(0.05, 0.16);
                const radius = rng.between(1.5, 4);
                const swayAmp = rng.between(10, 35);
                const swaySpeed = rng.between(0.8, 2.2);
                const alpha = rng.between(0.35, 0.9);

                const y = ((startY + G.clock * speed) % 1.08) * CANVAS_HEIGHT - 12;
                const x = (startX * CANVAS_WIDTH + sin(G.clock * swaySpeed + i) * swayAmp + CANVAS_WIDTH) % CANVAS_WIDTH;

                R.globalAlpha = alpha;
                fs('#f8fafc');
                fillCircle(x, y, radius);
            }
        });

        if (DEBUG) logPerf('rain');

        // Render the tower
        wrap(() => {
            translate(LEVEL_X, ~~G.bottomScreenAltitude + LEVEL_HEIGHT + TOWER_BASE_HEIGHT);

            // Render the rooftop (sign, lights)
            wrap(() => {
                translate(0, -MAX_LEVEL_ALTITUDE - LEVEL_HEIGHT);

                wrap(() => {
                    R.globalAlpha = 0.5;

                    drawImage(
                        GOD_RAY,
                        0, 0,
                        GOD_RAY.width,
                        GOD_RAY.height / 2,
                        0,
                        -100,
                        LEVEL_WIDTH,
                        100
                    );
                });

                // Sign holder
                wrap(() => {
                    translate(LEVEL_WIDTH / 2 - CELL_SIZE * 6, 0);
                    fs(SIGN_HOLDER_PATTERN);
                    fr(0, 0, CELL_SIZE * 12, -CELL_SIZE * 2);
                });

                // Halo behind the sign
                [
                    30,
                    90,
                    150,
                    210
                ].forEach(x => wrap(() => {
                    R.globalAlpha = (sin(G.clock * PI * 2 / 2) * 0.5 + 0.5) * 0.1 + 0.2;
                    drawImage(RED_HALO, LEVEL_WIDTH / 2 + x - RED_HALO.width / 2, -200);
                    drawImage(RED_HALO, LEVEL_WIDTH / 2 - x - RED_HALO.width / 2, -200);
                }));

                // Sign
                R.textAlign = 'center';
                R.textBaseline = 'alphabetic';
                fs('#900');
                R.strokeStyle = '#f00';
                R.lineWidth = 5;
                R.font = italicFont(96);
                outlinedText('KITKAT', LEVEL_WIDTH / 2, -30);

                // Christmas lights around rooftop KITKAT sign
                wrap(() => {
                    const bulbColors = ['#ef4444', '#22c55e', '#facc15', '#38bdf8'];
                    const left = LEVEL_WIDTH / 2 - CELL_SIZE * 5.6;
                    const right = LEVEL_WIDTH / 2 + CELL_SIZE * 5.6;
                    for (let i = 0, x = left; x <= right; i++, x += 38) {
                        const col = bulbColors[i % bulbColors.length];
                        const pulse = 0.55 + 0.45 * sin(G.clock * 4.5 + i * 0.9);
                        R.globalAlpha = pulse * 0.45;
                        fs(col);
                        fillCircle(x, -CELL_SIZE * 2, 8);
                        R.globalAlpha = pulse;
                        fillCircle(x, -CELL_SIZE * 2, 3.8);
                    }
                });

                wrap(() => {
                    const ninjaScale = 1.5;

                    G.bandanaTrail.forEach((item, i, arr) => {
                        const ratio = i / arr.length
                        const amplitude = 15 * ratio;
                        item.y = G.bandanaSource.y - ratio * 30 + sin(-ratio * 20 + G.clock * 35) * amplitude;
                    });

                    scale(1.5, 1.5);
                    renderBandana(R, G.bandanaSource, G.bandanaTrail);

                    translate(NINJA_POSITION.x, NINJA_POSITION.y);
                    renderCharacter(
                        R,
                        G.clock,
                        PLAYER_BODY,
                        true,
                        -1,
                        0,
                        0
                    );
                });
            });

            if (DEBUG) logPerf('roof');

            // Render the levels
            const currentLevelIndex = LEVELS.indexOf(G.level);
            for (let i = max(0, currentLevelIndex - 1) ; i < min(LEVELS.length, currentLevelIndex + 2) ; i++) {
                wrap(() => {
                    translate(0, -G.levelBottomAltitude(i) - LEVEL_HEIGHT);
                    LEVELS[i].render();
                });
            }

            if (DEBUG) logPerf('levels');

            // Render the windows in front
            R.globalAlpha = G.windowsAlpha;
            fs(BUILDING_PATTERN);
            wrap(() => {
                // translate(-CELL_SIZE / 2, 0);
                fr(0, 0, LEVEL_WIDTH, -MAX_LEVEL_ALTITUDE - LEVEL_HEIGHT);
            });

            if (DEBUG) logPerf('windows');
        });

        if (G.menu) {
            wrap(() => G.menu.render());
        }

        wrap(() => {
            if (DEBUG && getDebugValue('nohud')) {
                return;
            }

            // Instructions
            if (G.clock % 2 < 1.5 && G.mainTitleAlpha == 1) {
                const instructions = [
                    'TAP [JUMP] ON PHONE TO START',
                    DIFFICULTY_INSTRUCTION.toUpperCase(),
                ]
                if (G.queuedTweet) {
                    instructions.unshift('PRESS [T] TO TWEET YOUR TIME');
                }
                instructions.forEach((s, i) => {
                    R.textAlign = 'center';
                    R.textBaseline = 'middle';
                    R.font = font(24);
                    fs('#fff');
                    R.strokeStyle = '#000';
                    R.lineWidth = 2;

                    outlinedText(s, CANVAS_WIDTH / 2, CANVAS_HEIGHT * 4 / 5 + i * 50);
                });
            }
        });

        if (DEBUG) logPerf('instructions');

        // Mobile controls
        fs('#000');
        fr(0, CANVAS_HEIGHT, CANVAS_WIDTH, MOBILE_CONTROLS_HEIGHT);

        fs('#fff');

        wrap(() => {
            R.globalAlpha = 0.5 + 0.5 * !!down[KEYBOARD_LEFT];
            translate(CANVAS_WIDTH / 8, CANVAS_HEIGHT + MOBILE_CONTROLS_HEIGHT / 2);
            scale(-1, 1);
            renderMobileArrow();
        });

        wrap(() => {
            R.globalAlpha = 0.5 + 0.5 * !!down[KEYBOARD_RIGHT];
            translate(CANVAS_WIDTH * 3 / 8, CANVAS_HEIGHT + MOBILE_CONTROLS_HEIGHT / 2);
            renderMobileArrow();
        });

        wrap(() => {
            R.globalAlpha = 0.5 + 0.5 * !!down[KEYBOARD_SPACE];
            fillCircle(
                CANVAS_WIDTH * 3 / 4,
                CANVAS_HEIGHT + MOBILE_CONTROLS_HEIGHT / 2,
                MOBILE_BUTTON_SIZE / 2
            );
        });

        if (DEBUG) logPerf('mobile');

        // HUD
        const hudItems = [
            ['DIFFICULTY:', G.difficulty.label]
        ];

        if (G.timer) {
            hudItems.push([
                'LEVEL:',
                (G.level.index + 1) + '/' + LEVELS.length
            ]);
            hudItems.push([
                'TIME'  + (G.wasDifficultyChangedDuringRun ? ' (INVALIDATED):' : ':'),
                formatTime(G.timer)
            ]);
        }

        hudItems.push([
            'BEST [' + G.difficulty.label + ']:',
            formatTime(G.bestTime)
        ]);

        if (DEBUG) {
            hudItems.push(['Render FPS', ~~G.renderFps]);
            hudItems.push(['Cycle FPS', ~~G.cycleFps]);
            hudItems.push(['Interpolations', INTERPOLATIONS.length]);
            hudItems.push(['Cast iterations', ~~G.castIterations]);
            perfLogs.forEach(log => {
                hudItems.push(log);
            });
        }

        hudItems.forEach(([label, value], i) => wrap(() => {
            if (DEBUG && getDebugValue('nohud')) {
                return;
            }

            R.textAlign = 'left';
            R.textBaseline = 'middle';
            fs('#fff');

            // Label
            R.font = italicFont(18);
            shadowedText(label, 20, 30 + i * 90);

            // Value
            R.font = font(36);
            shadowedText(value, 20, 30 + 40 + i * 90);
        }));

        // Multiplayer scoreboard (right side panel, shown when 2+ players joined)
        if (window.REMOTE_PLAYERS && window.REMOTE_PLAYERS.length > 1) {
            const sorted = window.REMOTE_PLAYERS.slice().sort((a, b) => (b.score || 0) - (a.score || 0));
            const sbX = CANVAS_WIDTH - 20;
            R.textAlign = 'right';
            R.textBaseline = 'middle';
            R.font = italicFont(18);
            shadowedText('SCOREBOARD:', sbX, 46);

            sorted.forEach((pl, idx) => {
                const rowY = 92 + idx * 46;
                R.font = font(28);
                fs('#000');
                fillText(pl.label + '  ' + (pl.score || 0), sbX, rowY + 3);
                fs(pl.color);
                fillText(pl.label + '  ' + (pl.score || 0), sbX, rowY);
            });
        }

        // Phone controller status
        R.textAlign = 'right';
        R.textBaseline = 'alphabetic';
        R.font = '18pt Courier';
        const pCount = window.REMOTE_PLAYERS ? window.REMOTE_PLAYERS.length : 0;
        fs(pCount > 0 ? '#4ade80' : '#f59e0b');
        fillText(
            pCount > 0 ? ('Players: ' + pCount + '/4') : 'Phone: scan QR',
            CANVAS_WIDTH - 20,
            CANVAS_HEIGHT - 20
        );

        // Intro background
        wrap(() => {
            R.globalAlpha = G.introAlpha;
            fs('#000');
            fr(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);
        });

        // Title
        wrap(() => {
            if (G.shakeTitleTime > 0) {
                translate(rnd(-10, 10), rnd(-10, 10));
            }

            R.globalAlpha = G.mainTitleAlpha;
            R.textAlign = 'center';
            R.textBaseline = 'middle';
            fs('#fff');
            R.strokeStyle = '#000';

            // Main title
            R.lineWidth = 5;
            R.font = TITLE_FONT;
            outlinedText(G.mainTitle, CANVAS_WIDTH / 2, TITLE_Y + G.mainTitleYOffset);

            // "Inter" title (between the title and EVILCORP)
            R.font = INTER_TITLE_FONT;
            R.lineWidth = 2;
            outlinedText(G.interTitle, CANVAS_WIDTH / 2, INTER_TITLE_Y + G.interTitleYOffset);
        });

        G.renderables.forEach(renderable => wrap(() => renderable.render()));
    }

    jumpToLevel(targetIndex) {
        const idx = limit(0, targetIndex, LEVELS.length - 1);
        if (G.level) G.level.stop();
        G.level = LEVELS[idx];
        G.level.prepare();
        if (window.updateFloorLabel) window.updateFloorLabel(idx);
        if (!G.isStarted) {
            G.isStarted = true;
            G.timer = 0;
            G.wasDifficultyChangedDuringRun = false;
            interp(G, 'mainTitleAlpha', G.mainTitleAlpha, 0, 0.3);
            interp(G, 'windowsAlpha', G.windowsAlpha, 0, 0.4);
        }
        G.centerLevel(idx, 1.0, 0, () => {
            G.timerActive = true;
            G.level.start();
        });
        beepSound();
    }

    particle(props) {
        let particle;
        props.onFinish = () => remove(G.renderables, particle);
        G.renderables.push(particle = new Particle(props));
    }

}


// --- src/js/social.js ---
tweet = message => {
    open(
        '//twitter.com/intent/tweet?' +
        'hashtags=js13k' +
        '&url=' + location +
        '&text=' + encodeURIComponent(message)
    );
};


// --- Phone Controller Transport (Instant TLS WebSocket / MQTT Relay + QR Code) ---
const URL_PARAMS = new URLSearchParams(location.search);
const IS_CONTROLLER_MODE = URL_PARAMS.get('mode') === 'controller' && !!URL_PARAMS.get('peer');
const RELAY_BROKERS = [
    'wss://broker.emqx.io:8084/mqtt',
    'wss://broker.hivemq.com:8884/mqtt'
];

function makeRoomCode() {
    const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
    let out = '';
    for (let i = 0; i < 6; i++) {
        out += chars[Math.floor(Math.random() * chars.length)];
    }
    return out;
}

function setDotState(el, state) {
    if (!el) return;
    el.className = 'rtc-dot' + (state ? ' ' + state : '');
}

function clearRemoteInputs() {
    remoteDown.left = false;
    remoteDown.right = false;
    remoteDown.jump = false;
    remoteDown.retry = false;
}

const RTC_ICE_CONFIG = {
    iceServers: [
        { urls: 'stun:stun.l.google.com:19302' },
        { urls: 'stun:stun1.l.google.com:19302' },
        { urls: 'stun:stun.cloudflare.com:3478' }
    ]
};

const PLAYER_COLORS = ['#ef4444', '#06b6d4', '#f59e0b', '#22c55e'];
const PLAYER_LABELS = ['P1', 'P2', 'P3', 'P4'];
const MAX_PLAYERS = 4;
window.REMOTE_PLAYERS = [];
window.IS_PHONE_CONNECTED = false;
window.LOBBY_OPEN = false;
window.PVP_COLLISION_ENABLED = true;
window.START_FLOOR_INDEX = 0;

window.launchConfetti = () => {
    const colors = ['#ef4444', '#06b6d4', '#f59e0b', '#22c55e', '#facc15', '#c084fc', '#fff'];
    for (let i = 0; i < 120; i++) {
        if (G && G.particle) {
            G.particle({
                size: [rnd(8, 14), rnd(4, 8)],
                color: pick(colors),
                duration: rnd(1.5, 3.2),
                x: [rnd(100, CANVAS_WIDTH - 100), rnd(-180, 180)],
                y: [rnd(-40, 120), rnd(420, 860)]
            });
        }
    }
};

function getOrCreatePhoneId() {
    try {
        let id = sessionStorage.getItem('nve_player_id');
        if (!id) {
            id = 'p-' + Math.random().toString(36).slice(2, 8);
            sessionStorage.setItem('nve_player_id', id);
        }
        return id;
    } catch (e) {
        return 'p-' + Math.random().toString(36).slice(2, 8);
    }
}

function applyStateMaskTo(target, mask) {
    target.left = !!(mask & 1);
    target.right = !!(mask & 2);
    target.jump = !!(mask & 4);
}

function syncGlobalRemoteDown() {
    let anyLeft = false, anyRight = false, anyJump = false, anyRetry = false;
    window.REMOTE_PLAYERS.forEach(p => {
        if (p.input.left) anyLeft = true;
        if (p.input.right) anyRight = true;
        if (p.input.jump) anyJump = true;
        if (p.input.retry) anyRetry = true;
    });
    remoteDown.left = anyLeft;
    remoteDown.right = anyRight;
    remoteDown.jump = anyJump;
    remoteDown.retry = anyRetry;
}

function applyStateMask(mask) {
    applyStateMaskTo(remoteDown, mask);
}

function initWebRTCHost() {
    const fab = document.getElementById('rtc-fab');
    const fabDot = document.getElementById('rtc-fab-dot');
    const fabLabel = document.getElementById('rtc-fab-label');
    const modal = document.getElementById('rtc-modal');
    const closeBtn = document.getElementById('rtc-close');
    const statusDot = document.getElementById('rtc-status-dot');
    const statusText = document.getElementById('rtc-status-text');
    const pingEl = document.getElementById('rtc-ping');
    const qrEl = document.getElementById('rtc-qr');
    const playersEl = document.getElementById('rtc-players');
    const startBtn = document.getElementById('rtc-start-btn');
    const warningEl = document.getElementById('rtc-warning');
    const disconnectBtn = document.getElementById('rtc-disconnect-btn');

    if (!fab || !modal) return;

    let client = null;
    let roomCode = '';
    let watchdogTimer = null;
    let brokerIndex = 0;

    function topicCtrlWildcard() { return 'nve-game/' + roomCode + '/ctrl/+'; }
    function topicHostFor(pid) { return 'nve-game/' + roomCode + '/host/' + pid; }

    function setLobbyOpen(isOpen) {
        window.LOBBY_OPEN = !!isOpen;
        if (isOpen) {
            window.LOBBY_OPENED_AT = Date.now();
        }
        modal.classList.toggle('hidden', !isOpen);
    }

    window.closeLobbyModal = () => setLobbyOpen(false);

    function updateWarning() {
        const base = location.origin + location.pathname;
        if (location.protocol === 'file:') {
            warningEl.classList.remove('hidden');
            warningEl.textContent = 'Opened via file:// — open over your deployed HTTPS URL or LAN IP so phones can scan.';
        } else if (/^https?:\/\/(localhost|127\.0\.0\.1)(:|\/|$)/i.test(base)) {
            warningEl.classList.remove('hidden');
            warningEl.textContent = 'Currently using localhost — open over your deployed HTTPS URL or LAN IP so phones can join.';
        } else {
            warningEl.classList.add('hidden');
        }
    }

    function buildControllerUrl() {
        const base = location.origin + location.pathname;
        const sep = base.includes('?') ? '&' : '?';
        return `${base}${sep}mode=controller&peer=${encodeURIComponent(roomCode)}`;
    }

    function renderQR() {
        const url = buildControllerUrl();
        updateWarning();
        qrEl.innerHTML = '';
        if (typeof QRCode === 'undefined') {
            qrEl.textContent = 'QR library unavailable (offline?)';
            return;
        }
        new QRCode(qrEl, {
            text: url,
            width: 200,
            height: 200,
            colorDark: '#000000',
            colorLight: '#ffffff',
            correctLevel: QRCode.CorrectLevel.M
        });
    }

    function renderPlayersUI() {
        const list = window.REMOTE_PLAYERS;
        const count = list.length;
        window.IS_PHONE_CONNECTED = count > 0;

        if (playersEl) {
            let html = '';
            for (let i = 0; i < MAX_PLAYERS; i++) {
                const p = list.find(x => x.slot === i);
                if (p) {
                    const inLobby = !(G && G.isStarted);
                    const meta = (inLobby && p.ready)
                        ? 'READY'
                        : (p.p2pOpen
                            ? ('P2P' + (p.rtt !== null ? ' ' + p.rtt + 'ms' : ''))
                            : (p.rtt !== null ? p.rtt + 'ms' : 'Joined'));
                    html += `<div class="rtc-slot joined${(inLobby && p.ready) ? ' is-ready' : ''}" style="--slot-color:${p.color}">
                        <span class="rtc-slot-dot"></span>
                        <span class="rtc-slot-label">${p.label}</span>
                        <span class="rtc-slot-meta">${meta}</span>
                    </div>`;
                } else {
                    html += `<div class="rtc-slot">
                        <span class="rtc-slot-dot"></span>
                        <span class="rtc-slot-label">${PLAYER_LABELS[i]}</span>
                        <span class="rtc-slot-meta">Open</span>
                    </div>`;
                }
            }
            playersEl.innerHTML = html;
        }

        if (startBtn) {
            startBtn.classList.toggle('hidden', count === 0);
            startBtn.textContent = (G && G.isStarted) ? 'Resume Game' : (count > 1 ? `Start Race (${count}P)` : 'Start Game');
        }
        if (disconnectBtn) {
            disconnectBtn.classList.toggle('hidden', count === 0);
        }

        if (count > 0) {
            setDotState(fabDot, 'connected');
            setDotState(statusDot, 'connected');
            fabLabel.textContent = count === 1 ? '1 Player' : `${count} Players`;
            statusText.textContent = count === MAX_PLAYERS
                ? 'Lobby full (4/4 ready!)'
                : `${count}/4 player${count > 1 ? 's' : ''} — tap START on phones`;
            if (pingEl) {
                const p2pCount = list.filter(p => p.p2pOpen).length;
                if (p2pCount > 0) {
                    pingEl.textContent = p2pCount === count ? 'All P2P' : `${p2pCount} P2P`;
                    pingEl.classList.remove('hidden');
                } else {
                    pingEl.classList.add('hidden');
                }
            }
        } else {
            setDotState(fabDot, 'waiting');
            setDotState(statusDot, 'waiting');
            fabLabel.textContent = 'Scan QR to Play';
            statusText.textContent = 'Waiting for players to scan QR...';
            if (pingEl) pingEl.classList.add('hidden');
        }
    }

    function publishHostTo(pid, payload) {
        if (client && client.connected) {
            client.publish(topicHostFor(pid), JSON.stringify(payload), { qos: 0 });
        }
    }

    window.sendPlayerHaptic = (meta, eventName) => {
        if (!meta || !meta.id || meta.id === 'solo') return;
        publishHostTo(meta.id, { type: 'haptic', event: eventName });
    };

    function closePlayerP2P(p) {
        p.p2pOpen = false;
        if (p.dc) { try { p.dc.close(); } catch (e) {} p.dc = null; }
        if (p.pc) { try { p.pc.close(); } catch (e) {} p.pc = null; }
    }

    function startP2POfferFor(p) {
        if (typeof RTCPeerConnection === 'undefined') return;
        closePlayerP2P(p);
        try {
            const pc = new RTCPeerConnection(RTC_ICE_CONFIG);
            const dc = pc.createDataChannel('ctrl', { ordered: false, maxRetransmits: 0 });
            dc.binaryType = 'arraybuffer';
            p.pc = pc;
            p.dc = dc;

            dc.onopen = () => {
                p.p2pOpen = true;
                renderPlayersUI();
            };
            dc.onclose = () => {
                p.p2pOpen = false;
                renderPlayersUI();
            };
            dc.onmessage = ev => {
                p.lastSeenAt = Date.now();
                if (ev.data instanceof ArrayBuffer) {
                    const view = new Uint8Array(ev.data);
                    if (view.length === 1) {
                        applyStateMaskTo(p.input, view[0]);
                        syncGlobalRemoteDown();
                    }
                    return;
                }
                if (typeof ev.data === 'string') {
                    if (ev.data.startsWith('p:')) {
                        try { dc.send('q:' + ev.data.slice(2)); } catch (e) {}
                    } else if (ev.data.startsWith('r:')) {
                        p.rtt = parseInt(ev.data.slice(2), 10) || 0;
                        renderPlayersUI();
                    }
                }
            };

            pc.onicecandidate = ev => {
                if (ev.candidate) {
                    publishHostTo(p.id, { type: 'rtc-ice', candidate: ev.candidate });
                }
            };
            pc.onconnectionstatechange = () => {
                if (p.pc && (p.pc.connectionState === 'failed' || p.pc.connectionState === 'closed')) {
                    p.p2pOpen = false;
                    renderPlayersUI();
                }
            };

            pc.createOffer().then(offer => pc.setLocalDescription(offer)).then(() => {
                if (p.pc && p.pc.localDescription) {
                    publishHostTo(p.id, { type: 'rtc-offer', sdp: p.pc.localDescription });
                }
            }).catch(() => {});
        } catch (e) {
            closePlayerP2P(p);
        }
    }

    function getOrAssignPlayer(pid) {
        let p = window.REMOTE_PLAYERS.find(x => x.id === pid);
        if (p) {
            p.lastSeenAt = Date.now();
            return p;
        }
        if (window.REMOTE_PLAYERS.length >= MAX_PLAYERS) {
            return null;
        }
        const usedSlots = new Set(window.REMOTE_PLAYERS.map(x => x.slot));
        let slot = 0;
        while (usedSlots.has(slot) && slot < MAX_PLAYERS) slot++;

        p = {
            id: pid,
            slot: slot,
            label: PLAYER_LABELS[slot],
            color: PLAYER_COLORS[slot],
            input: { left: false, right: false, jump: false, retry: false },
            score: 0,
            deaths: 0,
            ready: false,
            pc: null,
            dc: null,
            p2pOpen: false,
            lastSeenAt: Date.now(),
            rtt: null
        };
        window.REMOTE_PLAYERS.push(p);
        window.REMOTE_PLAYERS.sort((a, b) => a.slot - b.slot);

        // If the game is already running, spawn the new ninja mid-round!
        if (G && G.level && G.isStarted) {
            G.level.spawnRemotePlayer(p);
        }
        renderPlayersUI();
        return p;
    }

    function removePlayer(pid) {
        const idx = window.REMOTE_PLAYERS.findIndex(x => x.id === pid);
        if (idx === -1) return;
        const p = window.REMOTE_PLAYERS[idx];
        closePlayerP2P(p);
        window.REMOTE_PLAYERS.splice(idx, 1);
        syncGlobalRemoteDown();

        if (G && G.level && G.level.players && window.REMOTE_PLAYERS.length > 0) {
            const entIdx = G.level.players.findIndex(ent => ent.meta && ent.meta.id === pid);
            if (entIdx !== -1) {
                const ent = G.level.players[entIdx];
                G.level.players.splice(entIdx, 1);
                remove(G.level.cyclables, ent);
                remove(G.level.renderables, ent);
            }
        }
        renderPlayersUI();
        if (window.REMOTE_PLAYERS.length === 0) {
            setLobbyOpen(true);
        }
    }

    function broadcastGameState() {
        const started = !!(G && G.isStarted);
        window.REMOTE_PLAYERS.forEach(p => {
            publishHostTo(p.id, { type: started ? 'game-started' : 'in-lobby' });
        });
    }

    function launchGameIfAllReady() {
        const list = window.REMOTE_PLAYERS;
        if (!list.length || (G && G.isStarted)) return;
        const allReady = list.every(p => p.ready);
        if (allReady) {
            list.forEach(p => { p.ready = false; });
            setLobbyOpen(false);
            if (G && !G.isStarted) {
                G.startAnimation();
            }
            broadcastGameState();
            renderPlayersUI();
        }
    }
    function disconnectAllPlayers() {
        window.REMOTE_PLAYERS.slice().forEach(p => {
            publishHostTo(p.id, { type: 'bye' });
            closePlayerP2P(p);
        });
        window.REMOTE_PLAYERS = [];
        clearRemoteInputs();
        renderPlayersUI();
    }

    function startRoom(newCode) {
        if (watchdogTimer) clearInterval(watchdogTimer);
        if (client) {
            try { client.end(true); } catch (e) {}
            client = null;
        }
        disconnectAllPlayers();

        if (newCode || !roomCode) {
            roomCode = makeRoomCode();
        }
        renderQR();

        if (typeof mqtt === 'undefined') {
            setDotState(statusDot, 'error');
            statusText.textContent = 'Relay library failed to load';
            return;
        }

        const brokerUrl = RELAY_BROKERS[brokerIndex % RELAY_BROKERS.length];
        setDotState(statusDot, 'waiting');
        statusText.textContent = 'Connecting to lobby...';

        client = mqtt.connect(brokerUrl, {
            clientId: 'nve-host-' + roomCode + '-' + Math.random().toString(16).slice(2, 6),
            clean: true,
            reconnectPeriod: 2000,
            connectTimeout: 8000
        });

        client.on('connect', () => {
            client.subscribe(topicCtrlWildcard(), { qos: 0 }, err => {
                if (err) {
                    setDotState(statusDot, 'error');
                    statusText.textContent = 'Failed to open lobby';
                    return;
                }
                renderPlayersUI();
            });
        });

        client.on('message', (topic, buf) => {
            const parts = topic.split('/');
            const pid = parts[3];
            if (!pid) return;

            const raw = buf.toString();

            // Compact bitmask state packet ("s:5")
            if (raw.length >= 3 && raw[0] === 's' && raw[1] === ':') {
                const p = window.REMOTE_PLAYERS.find(x => x.id === pid);
                if (!p) return;
                p.lastSeenAt = Date.now();
                if (!p.p2pOpen) {
                    applyStateMaskTo(p.input, parseInt(raw.slice(2), 10) || 0);
                    syncGlobalRemoteDown();
                }
                return;
            }

            let msg;
            try { msg = JSON.parse(raw); } catch (e) { return; }
            if (!msg || typeof msg !== 'object') return;

            if (msg.type === 'hello') {
                const p = getOrAssignPlayer(pid);
                if (!p) {
                    publishHostTo(pid, { type: 'full' });
                    return;
                }
                publishHostTo(pid, {
                    type: 'welcome',
                    slot: p.slot,
                    label: p.label,
                    color: p.color,
                    inLobby: !(G && G.isStarted)
                });
                startP2POfferFor(p);
                return;
            }

            const p = window.REMOTE_PLAYERS.find(x => x.id === pid);
            if (!p) return;
            p.lastSeenAt = Date.now();

            if (msg.type === 'rtc-answer' && p.pc && msg.sdp) {
                p.pc.setRemoteDescription(new RTCSessionDescription(msg.sdp)).catch(() => {});
                return;
            }
            if (msg.type === 'rtc-ice' && p.pc && msg.candidate) {
                p.pc.addIceCandidate(new RTCIceCandidate(msg.candidate)).catch(() => {});
                return;
            }
            if (msg.type === 'bye') {
                removePlayer(pid);
                return;
            }
            if (msg.type === 'ping') {
                publishHostTo(pid, { type: 'pong', t: msg.t });
                if (!p.p2pOpen && typeof msg.rtt === 'number') {
                    p.rtt = msg.rtt;
                    renderPlayersUI();
                }
                return;
            }
            if (msg.type === 'action') {
                if (msg.key === 'ready') {
                    if (!G || !G.isStarted) {
                        p.ready = !p.ready;
                        publishHostTo(pid, { type: 'ready-ack', ready: p.ready });
                        renderPlayersUI();
                        launchGameIfAllReady();
                    }
                } else if (msg.key === 'retry') {
                    p.input.retry = true;
                    syncGlobalRemoteDown();
                    setTimeout(() => {
                        p.input.retry = false;
                        syncGlobalRemoteDown();
                    }, 120);
                } else if (msg.key === 'difficulty' && G) {
                    G.changeDifficulty();
                    beepSound();
                } else if (msg.key === 'exit' && G && G.isStarted && G.timerActive) {
                    G.mainMenu();
                    window.REMOTE_PLAYERS.forEach(pl => { pl.ready = false; });
                    setLobbyOpen(true);
                    broadcastGameState();
                    renderPlayersUI();
                }
            }
        });

        client.on('error', () => {
            brokerIndex++;
            setDotState(statusDot, 'error');
            statusText.textContent = 'Relay error — retrying...';
        });

        watchdogTimer = setInterval(() => {
            const now = Date.now();
            window.REMOTE_PLAYERS.slice().forEach(p => {
                if (now - p.lastSeenAt > 12000) {
                    removePlayer(p.id);
                }
            });
        }, 2500);
    }

    window.addEventListener('beforeunload', () => {
        window.REMOTE_PLAYERS.forEach(p => publishHostTo(p.id, { type: 'bye' }));
    });

    fab.addEventListener('click', () => {
        renderPlayersUI();
        setLobbyOpen(true);
        if (!client) startRoom(true);
    });

    closeBtn.addEventListener('click', () => {
        setLobbyOpen(false);
    });

    modal.addEventListener('click', e => {
        if (e.target === modal) setLobbyOpen(false);
    });

    if (startBtn) {
        startBtn.addEventListener('click', () => {
            window.REMOTE_PLAYERS.forEach(p => { p.ready = false; });
            setLobbyOpen(false);
            if (G && !G.isStarted) {
                G.startAnimation();
            }
            broadcastGameState();
            renderPlayersUI();
        });
    }

    if (disconnectBtn) {
        disconnectBtn.addEventListener('click', () => {
            disconnectAllPlayers();
        });
    }

    // Expose modal trigger so it pops up cleanly right after the intro animation finishes
    window.showPhoneConnectModal = () => {
        if (window.REMOTE_PLAYERS.length === 0) {
            setLobbyOpen(true);
        }
    };

    // Start lobby room immediately in the background
    startRoom(true);

    // Floor select, Bump toggle, Floor skip buttons, and Podium overlay
    const floorSelect = document.getElementById('rtc-floor-select');
    const pvpToggle = document.getElementById('rtc-pvp-toggle');
    const floorPrevBtn = document.getElementById('floor-prev');
    const floorNextBtn = document.getElementById('floor-next');
    const floorLabel = document.getElementById('floor-label');
    const podiumOverlay = document.getElementById('podium-overlay');
    const podiumSubtitle = document.getElementById('podium-subtitle');
    const podiumList = document.getElementById('podium-list');
    const podiumPlayAgain = document.getElementById('podium-play-again');
    const podiumLobbyBtn = document.getElementById('podium-lobby-btn');

    window.updateFloorLabel = idx => {
        if (floorLabel) floorLabel.textContent = 'F' + (idx + 1);
        if (floorSelect) floorSelect.value = String(idx);
    };

    if (floorSelect) {
        let opts = '';
        for (let i = 0; i < LEVELS.length; i++) {
            opts += `<option value="${i}">Floor ${i + 1}</option>`;
        }
        floorSelect.innerHTML = opts;
        floorSelect.value = String(window.START_FLOOR_INDEX || 0);
        floorSelect.addEventListener('change', () => {
            window.START_FLOOR_INDEX = parseInt(floorSelect.value, 10) || 0;
            if (window.updateFloorLabel) window.updateFloorLabel(window.START_FLOOR_INDEX);
            if (G && G.isStarted) {
                G.jumpToLevel(window.START_FLOOR_INDEX);
            }
        });
    }

    if (pvpToggle) {
        pvpToggle.addEventListener('click', () => {
            window.PVP_COLLISION_ENABLED = !window.PVP_COLLISION_ENABLED;
            pvpToggle.classList.toggle('is-on', window.PVP_COLLISION_ENABLED);
            pvpToggle.textContent = 'Bump: ' + (window.PVP_COLLISION_ENABLED ? 'ON' : 'OFF');
        });
    }

    if (floorPrevBtn) {
        floorPrevBtn.addEventListener('click', e => {
            e.stopPropagation();
            if (!G || !G.level) return;
            const prevIdx = Math.max(0, G.level.index - 1);
            window.START_FLOOR_INDEX = prevIdx;
            G.jumpToLevel(prevIdx);
        });
    }
    if (floorNextBtn) {
        floorNextBtn.addEventListener('click', e => {
            e.stopPropagation();
            if (!G || !G.level) return;
            const nextIdx = Math.min(LEVELS.length - 1, G.level.index + 1);
            window.START_FLOOR_INDEX = nextIdx;
            G.jumpToLevel(nextIdx);
        });
    }

    window.showPodiumOverlay = () => {
        if (!podiumOverlay || !podiumList) return;
        const players = window.REMOTE_PLAYERS && window.REMOTE_PLAYERS.length
            ? window.REMOTE_PLAYERS.slice().sort((a, b) => (b.score || 0) - (a.score || 0) || (a.deaths || 0) - (b.deaths || 0))
            : [{ label: 'P1', color: '#ef4444', score: 1, deaths: 0 }];
        const ranks = ['1ST', '2ND', '3RD', '4TH'];
        podiumList.innerHTML = players.map((p, idx) => `
            <div class="podium-row${idx === 0 ? ' is-first' : ''}" style="--row-color:${p.color}">
                <span class="podium-rank">${ranks[idx] || (idx + 1)}</span>
                <span class="podium-name">${p.label}</span>
                <span class="podium-stats">${p.score || 0} wins · ${p.deaths || 0} deaths</span>
            </div>
        `).join('');
        if (podiumSubtitle) {
            podiumSubtitle.textContent = players.length > 1
                ? `${players[0].label} takes the KitKat!`
                : `Completed in ${formatTime(G ? G.timer : 0)}`;
        }
        podiumOverlay.classList.remove('hidden');
    };

    if (podiumPlayAgain) {
        podiumPlayAgain.addEventListener('click', () => {
            podiumOverlay.classList.add('hidden');
            window.REMOTE_PLAYERS.forEach(p => { p.score = 0; p.deaths = 0; });
            if (G) G.startAnimation();
        });
    }
    if (podiumLobbyBtn) {
        podiumLobbyBtn.addEventListener('click', () => {
            podiumOverlay.classList.add('hidden');
            window.REMOTE_PLAYERS.forEach(p => { p.score = 0; p.deaths = 0; p.ready = false; });
            broadcastGameState();
            renderPlayersUI();
            setLobbyOpen(true);
        });
    }
}

function initWebRTCController() {
    const gameWrap = document.getElementById('t');
    const fab = document.getElementById('rtc-fab');
    const modal = document.getElementById('rtc-modal');
    const ui = document.getElementById('controller-ui');
    const hostTopBar = document.getElementById('host-top-bar');
    const playerBadge = document.getElementById('ctrl-player-badge');
    const dot = document.getElementById('ctrl-dot');
    const statusText = document.getElementById('ctrl-status-text');
    const pingEl = document.getElementById('ctrl-ping');
    const overlay = document.getElementById('ctrl-overlay');
    const overlayMsg = document.getElementById('ctrl-overlay-msg');
    const reconnectBtn = document.getElementById('ctrl-reconnect-btn');

    const dpadEl = document.getElementById('ctrl-dpad');
    const joystickEl = document.getElementById('ctrl-joystick');
    const joyKnob = document.getElementById('ctrl-joy-knob');
    const layoutToggleBtn = document.getElementById('ctrl-layout-toggle');
    const fullscreenBtn = document.getElementById('ctrl-fullscreen');
    const hudBtn = document.getElementById('ctrl-hud-btn');
    const hudBar = document.getElementById('ctrl-hud-bar');
    const hudTargetLabel = document.getElementById('ctrl-hud-target');
    const hudSizeDec = document.getElementById('ctrl-size-dec');
    const hudSizeInc = document.getElementById('ctrl-size-inc');
    const hudAlphaDec = document.getElementById('ctrl-alpha-dec');
    const hudAlphaInc = document.getElementById('ctrl-alpha-inc');
    const hudResetBtn = document.getElementById('ctrl-hud-reset');
    const hudDoneBtn = document.getElementById('ctrl-hud-done');
    const deckLeft = document.getElementById('ctrl-deck-left');
    const deckRight = document.getElementById('ctrl-deck-right');
    const leftBtn = document.getElementById('ctrl-left');
    const rightBtn = document.getElementById('ctrl-right');
    const jumpZone = document.getElementById('ctrl-jump-zone');
    const jumpBtn = document.getElementById('ctrl-jump');
    const startCtrlBtn = document.getElementById('ctrl-start');
    const retryBtn = document.getElementById('ctrl-retry');
    const diffBtn = document.getElementById('ctrl-diff');
    const escBtn = document.getElementById('ctrl-esc');

    if (gameWrap) gameWrap.classList.add('hidden');
    if (hostTopBar) hostTopBar.classList.add('hidden');
    if (fab) fab.classList.add('hidden');
    if (modal) modal.classList.add('hidden');
    if (ui) ui.classList.remove('hidden');

    const roomCode = (URL_PARAMS.get('peer') || '').replace(/^nve-/i, '');
    const playerId = getOrCreatePhoneId();
    const topicCtrl = 'nve-game/' + roomCode + '/ctrl/' + playerId;
    const topicHost = 'nve-game/' + roomCode + '/host/' + playerId;

    let client = null;
    let connectedToHost = false;
    let helloTimer = null;
    let pingTimer = null;
    let lastRtt = null;
    let brokerIndex = 0;
    let pc = null;
    let dc = null;
    let p2pOpen = false;
    const stateBuf = new Uint8Array(1);

    const state = { left: false, right: false, jump: false };

    function closeP2P() {
        p2pOpen = false;
        if (dc) { try { dc.close(); } catch (e) {} dc = null; }
        if (pc) { try { pc.close(); } catch (e) {} pc = null; }
    }

    function applyPlayerIdentity(label, color) {
        if (color && ui) {
            ui.style.setProperty('--player-color', color);
        }
        if (playerBadge && label) {
            playerBadge.textContent = label;
            playerBadge.classList.remove('hidden');
        }
    }

    function handleP2POffer(sdp) {
        if (typeof RTCPeerConnection === 'undefined') return;
        closeP2P();
        try {
            pc = new RTCPeerConnection(RTC_ICE_CONFIG);
            pc.ondatachannel = ev => {
                dc = ev.channel;
                dc.binaryType = 'arraybuffer';
                dc.onopen = () => {
                    p2pOpen = true;
                    setCtrlStatus('connected', 'P2P', false);
                    sendState();
                };
                dc.onclose = () => {
                    p2pOpen = false;
                    if (connectedToHost) {
                        setCtrlStatus('connected', 'Relay', false);
                    }
                };
                dc.onmessage = msgEv => {
                    if (typeof msgEv.data === 'string' && msgEv.data.startsWith('q:')) {
                        const t = parseFloat(msgEv.data.slice(2));
                        if (!isNaN(t)) {
                            lastRtt = Math.round(performance.now() - t);
                            pingEl.textContent = lastRtt + ' ms';
                            try { dc.send('r:' + lastRtt); } catch (e) {}
                        }
                    }
                };
            };
            pc.onicecandidate = ev => {
                if (ev.candidate) {
                    publishCtrl({ type: 'rtc-ice', candidate: ev.candidate });
                }
            };
            pc.setRemoteDescription(new RTCSessionDescription(sdp))
                .then(() => pc.createAnswer())
                .then(answer => pc.setLocalDescription(answer))
                .then(() => {
                    if (pc && pc.localDescription) {
                        publishCtrl({ type: 'rtc-answer', sdp: pc.localDescription });
                    }
                }).catch(() => {});
        } catch (e) {
            closeP2P();
        }
    }

    function vibrate(ms) {
        if (navigator.vibrate) {
            try { navigator.vibrate(ms); } catch (e) {}
        }
    }

    function publishCtrl(payload) {
        if (client && client.connected) {
            client.publish(topicCtrl, JSON.stringify(payload), { qos: 0 });
        }
    }

    function sendState() {
        const mask = (state.left ? 1 : 0) | (state.right ? 2 : 0) | (state.jump ? 4 : 0);
        if (p2pOpen && dc && dc.readyState === 'open') {
            stateBuf[0] = mask;
            try { dc.send(stateBuf); } catch (e) {}
        } else if (client && client.connected) {
            client.publish(topicCtrl, 's:' + mask, { qos: 0 });
        }
        leftBtn.classList.toggle('active', state.left);
        rightBtn.classList.toggle('active', state.right);
        jumpBtn.classList.toggle('active', state.jump);
    }

    function sendAction(key) {
        publishCtrl({ type: 'action', key });
        vibrate(15);
    }

    function updateDpadFromTouches(e) {
        e.preventDefault();
        const leftRect = leftBtn.getBoundingClientRect();
        const rightRect = rightBtn.getBoundingClientRect();
        let nextLeft = false;
        let nextRight = false;
        const touches = e.touches || [];
        for (let i = 0; i < touches.length; i++) {
            const tx = touches[i].clientX;
            const ty = touches[i].clientY;
            if (tx >= leftRect.left && tx <= leftRect.right && ty >= leftRect.top && ty <= leftRect.bottom) {
                nextLeft = true;
            } else if (tx >= rightRect.left && tx <= rightRect.right && ty >= rightRect.top && ty <= rightRect.bottom) {
                nextRight = true;
            }
        }
        if (nextLeft !== state.left || nextRight !== state.right) {
            const hit = (nextLeft && !state.left) || (nextRight && !state.right);
            state.left = nextLeft;
            state.right = nextRight;
            sendState();
            if (hit) vibrate(8);
        }
    }

    function setJump(pressed) {
        if (pressed !== state.jump) {
            state.jump = pressed;
            sendState();
            if (pressed) vibrate(10);
        }
    }

    dpadEl.addEventListener('touchstart', updateDpadFromTouches, { passive: false });
    dpadEl.addEventListener('touchmove', updateDpadFromTouches, { passive: false });
    dpadEl.addEventListener('touchend', updateDpadFromTouches, { passive: false });
    dpadEl.addEventListener('touchcancel', updateDpadFromTouches, { passive: false });

    leftBtn.addEventListener('pointerdown', e => { if (e.pointerType !== 'touch') { state.left = true; sendState(); } });
    leftBtn.addEventListener('pointerup', e => { if (e.pointerType !== 'touch') { state.left = false; sendState(); } });
    leftBtn.addEventListener('pointerleave', e => { if (e.pointerType !== 'touch' && state.left) { state.left = false; sendState(); } });
    rightBtn.addEventListener('pointerdown', e => { if (e.pointerType !== 'touch') { state.right = true; sendState(); } });
    rightBtn.addEventListener('pointerup', e => { if (e.pointerType !== 'touch') { state.right = false; sendState(); } });
    rightBtn.addEventListener('pointerleave', e => { if (e.pointerType !== 'touch' && state.right) { state.right = false; sendState(); } });

    jumpZone.addEventListener('touchstart', e => { e.preventDefault(); setJump(true); }, { passive: false });
    jumpZone.addEventListener('touchend', e => { e.preventDefault(); setJump(false); }, { passive: false });
    jumpZone.addEventListener('touchcancel', e => { e.preventDefault(); setJump(false); }, { passive: false });
    jumpZone.addEventListener('pointerdown', e => { if (e.pointerType !== 'touch') setJump(true); });
    jumpZone.addEventListener('pointerup', e => { if (e.pointerType !== 'touch') setJump(false); });
    jumpZone.addEventListener('pointerleave', e => { if (e.pointerType !== 'touch') setJump(false); });

    // Control style toggle: buttons (default) or joystick
    let ctrlMode = 'buttons';
    try {
        if (localStorage.getItem('nve_ctrl_mode') === 'joystick') {
            ctrlMode = 'joystick';
        }
    } catch (e) {}

    function resetJoystickVisual() {
        if (joyKnob) {
            joyKnob.classList.remove('active');
            joyKnob.style.transform = 'translate(0px, 0px)';
        }
    }

    function applyCtrlMode(mode) {
        ctrlMode = mode === 'joystick' ? 'joystick' : 'buttons';
        const isJoy = ctrlMode === 'joystick';
        if (dpadEl) dpadEl.classList.toggle('hidden', isJoy);
        if (joystickEl) joystickEl.classList.toggle('hidden', !isJoy);
        if (layoutToggleBtn) {
            layoutToggleBtn.textContent = isJoy ? 'PAD' : 'STICK';
        }
        state.left = false;
        state.right = false;
        resetJoystickVisual();
        sendState();
        try { localStorage.setItem('nve_ctrl_mode', ctrlMode); } catch (e) {}
    }

    if (layoutToggleBtn) {
        layoutToggleBtn.addEventListener('click', () => {
            applyCtrlMode(ctrlMode === 'joystick' ? 'buttons' : 'joystick');
        });
    }

    function updateJoystickFromPoint(clientX, clientY) {
        if (!joystickEl || !joyKnob) return;
        const ring = joystickEl.querySelector('.ctrl-joy-ring');
        if (!ring) return;
        const rect = ring.getBoundingClientRect();
        const cx = rect.left + rect.width / 2;
        const cy = rect.top + rect.height / 2;
        const isRotated = window.innerHeight > window.innerWidth;

        // Map screen coordinates to controller-local coordinates
        let dx = isRotated ? (clientY - cy) : (clientX - cx);
        let dy = isRotated ? (cx - clientX) : (clientY - cy);

        const maxRadius = rect.width * 0.34;
        const distVal = Math.hypot(dx, dy);
        if (distVal > maxRadius && distVal > 0) {
            const scale = maxRadius / distVal;
            dx *= scale;
            dy *= scale;
        }

        joyKnob.classList.add('active');
        joyKnob.style.transform = `translate(${dx.toFixed(1)}px, ${dy.toFixed(1)}px)`;

        const deadZone = maxRadius * 0.24;
        const nextLeft = dx < -deadZone;
        const nextRight = dx > deadZone;
        if (nextLeft !== state.left || nextRight !== state.right) {
            const hit = (nextLeft && !state.left) || (nextRight && !state.right);
            state.left = nextLeft;
            state.right = nextRight;
            sendState();
            if (hit) vibrate(8);
        }
    }

    function releaseJoystick() {
        resetJoystickVisual();
        if (state.left || state.right) {
            state.left = false;
            state.right = false;
            sendState();
        }
    }

    if (joystickEl) {
        let joyTouchId = null;
        joystickEl.addEventListener('touchstart', e => {
            e.preventDefault();
            if (e.changedTouches && e.changedTouches.length) {
                const t = e.changedTouches[0];
                joyTouchId = t.identifier;
                updateJoystickFromPoint(t.clientX, t.clientY);
            }
        }, { passive: false });
        joystickEl.addEventListener('touchmove', e => {
            e.preventDefault();
            const touches = e.touches || [];
            for (let i = 0; i < touches.length; i++) {
                if (touches[i].identifier === joyTouchId) {
                    updateJoystickFromPoint(touches[i].clientX, touches[i].clientY);
                    return;
                }
            }
        }, { passive: false });
        const endJoyTouch = e => {
            e.preventDefault();
            const touches = e.touches || [];
            for (let i = 0; i < touches.length; i++) {
                if (touches[i].identifier === joyTouchId) return;
            }
            joyTouchId = null;
            releaseJoystick();
        };
        joystickEl.addEventListener('touchend', endJoyTouch, { passive: false });
        joystickEl.addEventListener('touchcancel', endJoyTouch, { passive: false });

        let joyPointerDown = false;
        joystickEl.addEventListener('pointerdown', e => {
            if (e.pointerType === 'touch') return;
            joyPointerDown = true;
            updateJoystickFromPoint(e.clientX, e.clientY);
        });
        joystickEl.addEventListener('pointermove', e => {
            if (e.pointerType === 'touch' || !joyPointerDown) return;
            updateJoystickFromPoint(e.clientX, e.clientY);
        });
        joystickEl.addEventListener('pointerup', e => {
            if (e.pointerType === 'touch') return;
            joyPointerDown = false;
            releaseJoystick();
        });
        joystickEl.addEventListener('pointerleave', e => {
            if (e.pointerType === 'touch' || !joyPointerDown) return;
            joyPointerDown = false;
            releaseJoystick();
        });
    }

    applyCtrlMode(ctrlMode);

    // One-tap fullscreen toggle on phone
    if (fullscreenBtn) {
        const fsSupported = !!(document.documentElement.requestFullscreen || document.documentElement.webkitRequestFullscreen);
        if (!fsSupported) {
            fullscreenBtn.classList.add('hidden');
        } else {
            const updateFsBtn = () => {
                const isFs = !!(document.fullscreenElement || document.webkitFullscreenElement);
                fullscreenBtn.textContent = isFs ? 'EXIT' : 'FULL';
            };
            fullscreenBtn.addEventListener('click', () => {
                const isFs = !!(document.fullscreenElement || document.webkitFullscreenElement);
                if (isFs) {
                    const exit = document.exitFullscreen || document.webkitExitFullscreen;
                    if (exit) exit.call(document).catch(() => {});
                } else {
                    const el = document.documentElement;
                    const req = el.requestFullscreen || el.webkitRequestFullscreen;
                    if (req) req.call(el).catch(() => {});
                }
            });
            document.addEventListener('fullscreenchange', updateFsBtn);
            document.addEventListener('webkitfullscreenchange', updateFsBtn);
        }
    }

    function triggerHapticEvent(eventName) {
        if (eventName === 'die') {
            vibrate([80, 40, 120]);
        } else if (eventName === 'respawn') {
            vibrate(25);
        } else if (eventName === 'win') {
            vibrate([40, 30, 40, 30, 90]);
        } else if (eventName === 'powerup') {
            vibrate([25, 25, 45]);
        }
        if (ui && (eventName === 'die' || eventName === 'win' || eventName === 'powerup')) {
            const cls = 'flash-' + eventName;
            ui.classList.remove('flash-die', 'flash-win', 'flash-powerup');
            void ui.offsetWidth;
            ui.classList.add(cls);
        }
    }

    // --- Custom HUD Editor (drag LEFT, RIGHT, STICK, and JUMP independently) ---
    const HUD_STORAGE_KEY = 'nve_hud_layout_v2';
    const DEFAULT_HUD = {
        left: { x: 0, y: 0, scale: 1, opacity: 1 },
        right: { x: 0, y: 0, scale: 1, opacity: 1 },
        stick: { x: 0, y: 0, scale: 1, opacity: 1 },
        jump: { x: 0, y: 0, scale: 1, opacity: 1 }
    };
    const hudLayout = {
        left: Object.assign({}, DEFAULT_HUD.left),
        right: Object.assign({}, DEFAULT_HUD.right),
        stick: Object.assign({}, DEFAULT_HUD.stick),
        jump: Object.assign({}, DEFAULT_HUD.jump)
    };
    try {
        const saved = JSON.parse(localStorage.getItem(HUD_STORAGE_KEY) || 'null');
        if (saved && typeof saved === 'object') {
            ['left', 'right', 'stick', 'jump'].forEach(k => {
                if (saved[k]) {
                    hudLayout[k] = {
                        x: Number(saved[k].x) || 0,
                        y: Number(saved[k].y) || 0,
                        scale: limit(0.6, Number(saved[k].scale) || 1, 1.5),
                        opacity: limit(0.35, Number(saved[k].opacity) || 1, 1)
                    };
                }
            });
        }
    } catch (e) {}

    const hudItems = {
        left: leftBtn,
        right: rightBtn,
        stick: joystickEl,
        jump: deckRight
    };
    Object.values(hudItems).forEach(el => {
        if (el) el.classList.add('ctrl-hud-item');
    });

    let hudEditing = false;
    let selectedHudKey = 'left';

    function saveHudLayout() {
        try { localStorage.setItem(HUD_STORAGE_KEY, JSON.stringify(hudLayout)); } catch (e) {}
    }

    function applyHudLayout() {
        ['left', 'right', 'stick', 'jump'].forEach(k => {
            const el = hudItems[k];
            if (!el) return;
            const cfg = hudLayout[k];
            el.style.transform = `translate(${cfg.x.toFixed(1)}px, ${cfg.y.toFixed(1)}px) scale(${cfg.scale.toFixed(2)})`;
            el.style.opacity = String(cfg.opacity.toFixed(2));
            el.classList.toggle('hud-selected', hudEditing && selectedHudKey === k);
        });
        if (hudTargetLabel) {
            const cfg = hudLayout[selectedHudKey];
            hudTargetLabel.textContent = `${selectedHudKey.toUpperCase()} · ${Math.round(cfg.scale * 100)}% · ${Math.round(cfg.opacity * 100)}%`;
        }
    }

    function setHudEditing(on) {
        hudEditing = !!on;
        if (ui) ui.classList.toggle('ctrl-editing', hudEditing);
        if (hudBar) hudBar.classList.toggle('hidden', !hudEditing);
        if (hudBtn) {
            hudBtn.classList.toggle('ctrl-hud-active-btn', hudEditing);
            hudBtn.textContent = hudEditing ? 'EDITING' : 'HUD';
        }
        if (hudEditing) {
            selectedHudKey = ctrlMode === 'joystick' ? 'stick' : 'left';
            state.left = state.right = state.jump = false;
            resetJoystickVisual();
            sendState();
        } else {
            saveHudLayout();
        }
        applyHudLayout();
    }

    if (hudBtn) {
        hudBtn.addEventListener('click', () => setHudEditing(!hudEditing));
    }
    if (hudDoneBtn) {
        hudDoneBtn.addEventListener('click', () => setHudEditing(false));
    }
    if (hudResetBtn) {
        hudResetBtn.addEventListener('click', () => {
            ['left', 'right', 'stick', 'jump'].forEach(k => {
                hudLayout[k] = Object.assign({}, DEFAULT_HUD[k]);
            });
            saveHudLayout();
            applyHudLayout();
        });
    }
    if (hudSizeDec) {
        hudSizeDec.addEventListener('click', () => {
            hudLayout[selectedHudKey].scale = limit(0.6, +(hudLayout[selectedHudKey].scale - 0.1).toFixed(2), 1.5);
            saveHudLayout();
            applyHudLayout();
        });
    }
    if (hudSizeInc) {
        hudSizeInc.addEventListener('click', () => {
            hudLayout[selectedHudKey].scale = limit(0.6, +(hudLayout[selectedHudKey].scale + 0.1).toFixed(2), 1.5);
            saveHudLayout();
            applyHudLayout();
        });
    }
    if (hudAlphaDec) {
        hudAlphaDec.addEventListener('click', () => {
            hudLayout[selectedHudKey].opacity = limit(0.35, +(hudLayout[selectedHudKey].opacity - 0.1).toFixed(2), 1);
            saveHudLayout();
            applyHudLayout();
        });
    }
    if (hudAlphaInc) {
        hudAlphaInc.addEventListener('click', () => {
            hudLayout[selectedHudKey].opacity = limit(0.35, +(hudLayout[selectedHudKey].opacity + 0.1).toFixed(2), 1);
            saveHudLayout();
            applyHudLayout();
        });
    }

    // Intercept drags independently for LEFT, RIGHT, STICK, and JUMP in edit mode
    ['left', 'right', 'stick', 'jump'].forEach(key => {
        const el = hudItems[key];
        if (!el) return;
        let dragStart = null;

        function startDrag(clientX, clientY) {
            selectedHudKey = key;
            el.classList.add('hud-dragging');
            dragStart = {
                x: clientX,
                y: clientY,
                ox: hudLayout[key].x,
                oy: hudLayout[key].y
            };
            applyHudLayout();
        }

        function moveDrag(clientX, clientY) {
            if (!dragStart) return;
            const isRotated = window.innerHeight > window.innerWidth;
            const dx = isRotated ? (clientY - dragStart.y) : (clientX - dragStart.x);
            const dy = isRotated ? (dragStart.x - clientX) : (clientY - dragStart.y);
            hudLayout[key].x = limit(-280, dragStart.ox + dx, 280);
            hudLayout[key].y = limit(-180, dragStart.oy + dy, 180);
            applyHudLayout();
        }

        function endDrag() {
            if (!dragStart) return;
            dragStart = null;
            el.classList.remove('hud-dragging');
            saveHudLayout();
        }

        el.addEventListener('touchstart', e => {
            if (!hudEditing) return;
            e.preventDefault();
            e.stopPropagation();
            if (e.touches && e.touches.length) {
                startDrag(e.touches[0].clientX, e.touches[0].clientY);
            }
        }, { capture: true, passive: false });
        el.addEventListener('touchmove', e => {
            if (!hudEditing || !dragStart) return;
            e.preventDefault();
            e.stopPropagation();
            if (e.touches && e.touches.length) {
                moveDrag(e.touches[0].clientX, e.touches[0].clientY);
            }
        }, { capture: true, passive: false });
        el.addEventListener('touchend', e => {
            if (!hudEditing || !dragStart) return;
            e.preventDefault();
            e.stopPropagation();
            endDrag();
        }, { capture: true, passive: false });
        el.addEventListener('touchcancel', e => {
            if (!hudEditing || !dragStart) return;
            e.preventDefault();
            e.stopPropagation();
            endDrag();
        }, { capture: true, passive: false });

        el.addEventListener('pointerdown', e => {
            if (!hudEditing || e.pointerType === 'touch') return;
            e.preventDefault();
            e.stopPropagation();
            startDrag(e.clientX, e.clientY);
        }, { capture: true });
        window.addEventListener('pointermove', e => {
            if (!hudEditing || e.pointerType === 'touch' || !dragStart) return;
            moveDrag(e.clientX, e.clientY);
        });
        window.addEventListener('pointerup', e => {
            if (!hudEditing || e.pointerType === 'touch' || !dragStart) return;
            endDrag();
        });
    });

    applyHudLayout();

    let isReady = false;

    function updateStartBtn(inLobby, readyVal) {
        if (!startCtrlBtn) return;
        isReady = !!readyVal;
        startCtrlBtn.classList.toggle('hidden', !inLobby);
        startCtrlBtn.classList.toggle('ready', isReady);
        startCtrlBtn.textContent = isReady ? 'READY' : 'START';
    }

    if (startCtrlBtn) {
        startCtrlBtn.addEventListener('click', () => sendAction('ready'));
    }
    retryBtn.addEventListener('click', () => sendAction('retry'));
    diffBtn.addEventListener('click', () => sendAction('difficulty'));
    escBtn.addEventListener('click', () => sendAction('exit'));

    function setCtrlStatus(stateName, text, showOverlay, msg) {
        setDotState(dot, stateName);
        statusText.textContent = text;
        overlay.classList.toggle('hidden', !showOverlay);
        if (msg) overlayMsg.textContent = msg;
    }

    function stopTimers() {
        if (helloTimer) { clearInterval(helloTimer); helloTimer = null; }
        if (pingTimer) { clearInterval(pingTimer); pingTimer = null; }
    }

    function connect() {
        stopTimers();
        closeP2P();
        connectedToHost = false;
        if (client) { try { client.end(true); } catch (e) {} }
        state.left = state.right = state.jump = false;
        sendState();

        if (typeof mqtt === 'undefined') {
            setCtrlStatus('error', 'Error', true, 'Could not load relay library (check internet connection).');
            return;
        }

        const brokerUrl = RELAY_BROKERS[brokerIndex % RELAY_BROKERS.length];
        setCtrlStatus('waiting', 'Connecting...', false);

        client = mqtt.connect(brokerUrl, {
            clientId: 'nve-phone-' + roomCode + '-' + playerId,
            clean: true,
            reconnectPeriod: 2000,
            connectTimeout: 8000
        });

        client.on('connect', () => {
            client.subscribe(topicHost, { qos: 0 }, () => {
                setCtrlStatus('waiting', 'Joining...', false);
                publishCtrl({ type: 'hello' });
                helloTimer = setInterval(() => {
                    if (!connectedToHost) publishCtrl({ type: 'hello' });
                }, 1000);
            });
        });

        client.on('message', (_topic, buf) => {
            let msg;
            try { msg = JSON.parse(buf.toString()); } catch (e) { return; }
            if (!msg || typeof msg !== 'object') return;

            if (msg.type === 'full') {
                stopTimers();
                setCtrlStatus('error', 'Lobby full', true, 'All 4 player slots are currently taken.');
                return;
            }
            if (msg.type === 'welcome') {
                applyPlayerIdentity(msg.label, msg.color);
                if (typeof msg.inLobby === 'boolean') {
                    updateStartBtn(msg.inLobby, false);
                }
                if (!connectedToHost) {
                    connectedToHost = true;
                    if (helloTimer) { clearInterval(helloTimer); helloTimer = null; }
                    setCtrlStatus('connected', p2pOpen ? 'P2P' : 'Relay', false);
                    sendState();
                    pingTimer = setInterval(() => {
                        if (p2pOpen && dc && dc.readyState === 'open') {
                            try { dc.send('p:' + performance.now()); } catch (e) {}
                        }
                        publishCtrl({ type: 'ping', t: performance.now(), rtt: lastRtt });
                    }, 2000);
                }
                return;
            }
            if (msg.type === 'ready-ack') {
                updateStartBtn(true, !!msg.ready);
                return;
            }
            if (msg.type === 'game-started') {
                updateStartBtn(false, false);
                return;
            }
            if (msg.type === 'in-lobby') {
                updateStartBtn(true, false);
                return;
            }
            if (msg.type === 'haptic') {
                triggerHapticEvent(msg.event);
                return;
            }
            if (msg.type === 'rtc-offer' && msg.sdp) {
                handleP2POffer(msg.sdp);
                return;
            }
            if (msg.type === 'rtc-ice' && pc && msg.candidate) {
                pc.addIceCandidate(new RTCIceCandidate(msg.candidate)).catch(() => {});
                return;
            }
            if (msg.type === 'pong' && typeof msg.t === 'number') {
                if (!p2pOpen) {
                    lastRtt = Math.round(performance.now() - msg.t);
                    pingEl.textContent = lastRtt + ' ms';
                }
                return;
            }
            if (msg.type === 'bye') {
                stopTimers();
                closeP2P();
                connectedToHost = false;
                setCtrlStatus('error', 'Disconnected', true, 'Disconnected from game lobby.');
            }
        });

        client.on('error', () => {
            brokerIndex++;
            setCtrlStatus('error', 'Retrying...', false);
        });
    }

    window.addEventListener('beforeunload', () => {
        if (connectedToHost) publishCtrl({ type: 'bye' });
    });

    reconnectBtn.addEventListener('click', connect);
    connect();
}


// --- src/js/main.js ---
onload = () => {
    if (IS_CONTROLLER_MODE) {
        initWebRTCController();
        return;
    }

    initWebRTCHost();

    // Start with sound ON by default and eagerly unlock/decode Web Audio on launch
    GAME_SOUND_MUTED = false;
    unlockGameAudio();
    const soundBtn = document.getElementById('sound-toggle');
    if (soundBtn) {
        soundBtn.addEventListener('click', e => {
            e.stopPropagation();
            if (!GAME_SOUND_UNLOCKED) {
                GAME_SOUND_MUTED = false;
                unlockGameAudio();
                setTimeout(() => { if (!GAME_SOUND_MUTED) beepSound(); }, 60);
            } else {
                GAME_SOUND_MUTED = !GAME_SOUND_MUTED;
                updateSoundButtonUI();
                if (!GAME_SOUND_MUTED) beepSound();
            }
        });
    }
    ['pointerdown', 'click', 'keydown', 'touchstart'].forEach(evt => {
        window.addEventListener(evt, () => {
            if (!GAME_SOUND_UNLOCKED) unlockGameAudio();
        }, { passive: true });
    });
    updateSoundButtonUI();

    CANVAS.width = CANVAS_WIDTH;
    CANVAS.height = CANVAS_HEIGHT;

    if (navigator.userAgent.match(/andro|ipho|ipa|ipo/i)) {
        CANVAS.height += MOBILE_CONTROLS_HEIGHT;
    }

    onresize(); // trigger initial sizing pass

    R = CANVAS.getContext('2d');

    // Shortcut for all canvas methods to the main canvas
    Object.getOwnPropertyNames(canvasProto).forEach(n => {
        if (R[n].call) {
            w[n] = canvasProto[n].bind(R);
        }
    });

    // Create the game
    new Game();

    // Run the game at 200 FPS
    let didCycle = false;
    loop(
        (e, fps) => {
            G.cycle(e);
            didCycle = true;

            if (DEBUG) {
                G.cycleFps = fps;
            }
        },
        func => setTimeout(func, 1000 / 200)
    );

    // Render at 60 FPS
    loop(
        (e, fps) => {
            // Don't render if nothing was updated
            if (didCycle) {
                wrap(() => G.render());

                if (DEBUG) {
                    G.renderFps = fps;
                }
            }
        },
        func => requestAnimationFrame(func)
    );

};
