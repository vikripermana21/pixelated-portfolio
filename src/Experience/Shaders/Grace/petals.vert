attribute vec4 aSeed;

uniform float uAge;
uniform float uLife;

varying vec2 vUv;
varying float vShade;
varying float vFade;

void main() {
    float angle = aSeed.x * 6.28318;
    float reach = mix(4.0, 24.0, sqrt(aSeed.y));
    float burst = 1.0 - exp(-uAge * 1.6);

    vec3 center = vec3(cos(angle), 0.0, sin(angle)) * reach * burst;
    center.y = 2.0 + mix(5.0, 17.0, aSeed.z) * burst - uAge * mix(0.6, 1.8, aSeed.w);
    center.x += sin(uAge * 1.3 + aSeed.w * 20.0) * 0.8;
    center.z += cos(uAge * 1.1 + aSeed.z * 20.0) * 0.8;

    // Tumbling: spin on screen, and flip by squashing one side
    float spin = uAge * mix(1.0, 3.0, aSeed.y) + aSeed.x * 20.0;
    vec2 corner = position.xy * mix(0.7, 1.2, aSeed.w);
    corner.y *= mix(0.35, 1.0, abs(cos(uAge * mix(2.0, 5.0, aSeed.z) + aSeed.y * 20.0)));
    corner = mat2(cos(spin), sin(spin), -sin(spin), cos(spin)) * corner;

    float end = uLife * mix(0.65, 1.0, aSeed.x);
    vFade = smoothstep(0.0, 0.25, uAge) * smoothstep(end, end - 1.2, uAge);
    vShade = aSeed.z;
    vUv = uv;

    vec4 view = modelViewMatrix * vec4(center, 1.0);
    view.xy += corner * vFade;
    gl_Position = projectionMatrix * view;
}
