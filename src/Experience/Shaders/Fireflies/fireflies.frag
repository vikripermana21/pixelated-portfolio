uniform vec3 uColor;

varying vec2 vUv;
varying float vGlow;

void main() {
    float d = length(vUv * 2.0 - 1.0);
    if (d > 1.0 || vGlow < 0.02) discard;

    // A bright body inside a soft halo
    float body = step(d, 0.26);
    float halo = (1.0 - d) * (1.0 - d) * 0.45;
    gl_FragColor = vec4((uColor * halo + mix(uColor, vec3(1.0), 0.45) * body) * vGlow, 1.0);
}
