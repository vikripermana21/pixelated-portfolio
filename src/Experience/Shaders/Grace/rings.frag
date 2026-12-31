uniform float uTime;
uniform float uPower;
uniform float uBurst;
uniform vec3 uColor;

varying vec2 vUv;

#include ./noise.glsl

// Thin, broken circle that slowly turns
float restingRing(float r, float angle, float radius, float speed) {
    float wobble = sin(angle * 3.0 + uTime * speed) * 0.012;
    float line = smoothstep(0.018, 0.0, abs(r - radius - wobble));
    float gaps = 0.5 + 0.5 * sin(angle * 2.0 - uTime * speed * 1.7 + radius * 40.0);
    return line * gaps * gaps;
}

float burstRing(float r, vec2 direction, float delay) {
    float progress = clamp((uBurst - delay) / (1.0 - delay), 0.0, 1.0);
    float line = smoothstep(0.06, 0.0, abs(r - progress * 0.95));
    float swirl = noise(direction * 3.0 + vec2(delay * 20.0, r * 4.0 - uTime));
    return line * smoothstep(0.25, 0.7, swirl) * (1.0 - progress) * step(0.001, progress);
}

void main() {
    vec2 p = vUv * 2.0 - 1.0;
    float r = length(p);
    float angle = atan(p.y, p.x);
    vec2 direction = p / max(r, 0.0001);

    float light = restingRing(r, angle, 0.13, 0.7);
    light += restingRing(r, angle, 0.2, -0.5) * 0.7;
    light += restingRing(r, angle, 0.29, 0.35) * 0.4;
    light += exp(-r * 9.0) * 0.5;
    light *= uPower;

    light += (burstRing(r, direction, 0.0) + burstRing(r, direction, 0.15) + burstRing(r, direction, 0.3)) * 1.6;
    light *= smoothstep(1.0, 0.85, r);

    gl_FragColor = vec4(uColor * light, 1.0);
}
