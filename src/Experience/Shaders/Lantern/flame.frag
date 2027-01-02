uniform float uTime;
uniform float uLit; // 0: out, 1: burning
uniform vec3 uColor;

varying vec2 vUv;

void main() {
    if (uLit < 0.01) discard;
    vec2 p = (vUv * 2.0 - 1.0) * 2.5;

    // A drop shaped flame, bending at the tip
    float up = p.y + 0.35;
    float sway = sin(uTime * 4.0 + p.y * 2.0) * 0.12 * max(up, 0.0);
    float width = 0.34 * (1.0 - smoothstep(0.0, 1.15, up)) * smoothstep(-0.35, 0.05, up);
    float body = step(abs(p.x - sway), width * uLit);

    float halo = max(1.0 - length(p) / 2.5, 0.0);
    halo = halo * halo * 0.4;

    vec3 color = uColor * halo + mix(uColor, vec3(1.0), 0.55) * body;
    gl_FragColor = vec4(color * uLit, 1.0);
}
