uniform float uTime;
uniform float uPower;
uniform vec3 uColor;

varying vec2 vUv;

#include ./noise.glsl

// Small embers rising out of the flame
float sparks(vec2 p) {
    float sum = 0.0;
    for (int i = 0; i < 6; i++) {
        float seed = float(i) * 7.31;
        float life = fract(uTime * (0.16 + hash(vec2(seed, 1.0)) * 0.12) + hash(vec2(seed, 2.0)));
        vec2 at = vec2(
            (hash(vec2(seed, 3.0)) - 0.5) * 0.7 + sin(uTime + seed) * 0.08,
            life * 0.95
        );
        sum += smoothstep(0.03, 0.01, length(p - at)) * sin(life * 3.14159);
    }
    return sum;
}

void main() {
    // x: -0.5 to 0.5, y: 0 at the ground
    vec2 p = vec2(vUv.x - 0.5, vUv.y);

    float height = (p.y - 0.12) / 0.6;
    float sway = (noise(vec2(p.y * 4.0 - uTime * 1.6, 3.0)) - 0.5) * 0.22 * height;
    float width = 0.085 * smoothstep(0.0, 0.2, height) * pow(max(1.0 - height, 0.0), 0.75);
    float across = abs(p.x + sway);

    float inside = step(0.0, height) * step(height, 1.0);
    float body = smoothstep(width, width * 0.35, across) * inside;
    float aura = exp(-length((p - vec2(0.0, 0.32)) * vec2(1.0, 0.6)) * 9.0);
    aura *= smoothstep(0.5, 0.3, abs(p.x)) * smoothstep(0.0, 0.15, p.y);

    vec3 color = mix(uColor, vec3(1.0, 0.96, 0.85), 0.75) * body * 2.2;
    color += uColor * (aura * 0.9 + sparks(p) * 1.5);

    gl_FragColor = vec4(color * uPower, 1.0);
}
