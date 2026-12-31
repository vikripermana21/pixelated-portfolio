uniform vec3 uColor;

varying float vAlong;
varying float vSide;
varying float vHead;

void main() {
    float behind = vHead - vAlong;
    float trail = smoothstep(0.0, 0.08, behind) * smoothstep(0.7, 0.1, behind);
    float ends = smoothstep(0.0, 0.15, vAlong) * smoothstep(1.0, 0.8, vAlong);

    float core = exp(-vSide * vSide * 60.0);
    float haze = exp(-vSide * vSide * 3.0) * (1.0 - abs(vSide));

    vec3 color = mix(uColor, vec3(1.0, 0.95, 0.8), 0.6) * core + uColor * haze * 0.45;
    gl_FragColor = vec4(color * trail * ends * 0.8, 1.0);
}
