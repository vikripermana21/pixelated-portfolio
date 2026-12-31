uniform vec3 uColor;

varying vec2 vUv;
varying float vShade;
varying float vFade;

void main() {
    // Leaf shape: two overlapping arcs
    vec2 p = vUv * 2.0 - 1.0;
    if (abs(p.y) > 1.0 - p.x * p.x || vFade < 0.02) discard;

    gl_FragColor = vec4(uColor * mix(0.7, 1.4, vShade), 1.0);
}
