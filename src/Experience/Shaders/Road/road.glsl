// The road, described as a formula so the floor and the grass always agree and
// it works at any distance. It starts endlessly far away, passes the first
// Grace at (0, 0) and ends at the ruins at (-70, -70).

const float ROAD_HALF_WIDTH = 10.0;
const float ROAD_LENGTH = 98.995; // between the two Graces
const float START_CLEARING = 14.0;
const float RUINS_CLEARING = 19.0;
const float STONE_SIZE = 1.7;

vec2 roadHash2(vec2 p) {
    p = mod(p, 1024.0); // keeps the randomness intact far from the start
    vec3 q = fract(p.xyx * vec3(0.1031, 0.1030, 0.0973));
    q += dot(q, q.yzx + 33.33);
    return fract((q.xx + q.yz) * q.zy);
}

float roadNoise(vec2 p) {
    vec2 i = floor(p);
    vec2 f = fract(p);
    vec2 u = f * f * (3.0 - 2.0 * f);

    return mix(
        mix(roadHash2(i).x, roadHash2(i + vec2(1.0, 0.0)).x, u.x),
        mix(roadHash2(i + vec2(0.0, 1.0)).x, roadHash2(i + vec2(1.0, 1.0)).x, u.x),
        u.y
    );
}

// Sideways bend. Zero at both Graces, so the road always passes through them.
float roadBend(float along) {
    float anchor = sin(along * 3.14159265 / ROAD_LENGTH);
    return anchor * (13.0 + 9.0 * sin(along * 0.037 + 0.8));
}

float roadSmoothMin(float a, float b) {
    float h = max(6.0 - abs(a - b), 0.0) / 6.0;
    return min(a, b) - h * h * 1.5;
}

// Distance to the edge of the road: negative on the road, positive on grass
float roadDistance(vec2 world) {
    float along = -(world.x + world.y) * 0.70710678; // grows towards the ruins
    float across = (world.x - world.y) * 0.70710678;

    float slope = (roadBend(along + 0.5) - roadBend(along - 0.5));
    float side = abs(across - roadBend(along)) / sqrt(1.0 + slope * slope);
    float past = max(along - ROAD_LENGTH, 0.0);
    float road = length(vec2(side, past)) - ROAD_HALF_WIDTH;

    road = roadSmoothMin(road, length(world) - START_CLEARING);
    road = roadSmoothMin(road, length(world + 70.0) - RUINS_CLEARING);

    // Uneven border
    return road + (roadNoise(world * 0.35) - 0.5) * 3.0;
}

// Flat tones for the surface, multiplied with the lit color
vec3 roadSurface(vec2 world, float road, vec3 stoneTint) {
    float inside = -road;
    float patches = roadNoise(world * 0.22 + 40.0);

    // Packed dirt
    vec3 tone = vec3(1.0);
    if (patches > 0.64) tone = vec3(1.16);
    if (patches < 0.33) tone = vec3(0.86);

    // Cracked stones: find the closest one, and how close we are to its border
    vec2 p = world / STONE_SIZE;
    vec2 cell = floor(p);
    float nearest = 8.0;
    float second = 8.0;
    vec2 stone = vec2(0.0);

    for (int y = -1; y <= 1; y++) {
        for (int x = -1; x <= 1; x++) {
            vec2 id = cell + vec2(float(x), float(y));
            float d = length(id + 0.15 + roadHash2(id) * 0.7 - p);
            if (d < nearest) {
                second = nearest;
                nearest = d;
                stone = id;
            } else if (d < second) {
                second = d;
            }
        }
    }

    // Mostly near the edges, decided per stone so they break up unevenly.
    // A few are scattered in the dirt.
    vec2 random = roadHash2(stone + 7.0);
    bool isStone = inside < 0.6 + patches * 3.2 + random.x * 2.7 || random.x > 0.95;
    if (isStone) {
        tone = stoneTint * (random.y < 0.35 ? 0.85 : random.y < 0.75 ? 1.0 : 1.14);
        if (second - nearest < 0.1) tone = stoneTint * 0.6;
    }

    // Dark rim under the grass
    if (inside < 0.35) tone *= 0.6;
    return tone;
}
