attribute vec4 aSeed;
attribute vec2 aHome; // its spot on the grass, seen from the ruins
attribute vec4 aFlight; // where it is from there, and its glow, see flight.js

uniform float uTime;
uniform vec4 uLeads[LEADS]; // position and glow of those with a real light

varying vec2 vUv;
varying float vGlow;

void main() {
    vec3 center = vec3(aHome.x, mix(2.5, 7.0, aSeed.z), aHome.y) + aFlight.xyz;

    // Blinking: a quick flash, a slow fade, then dark for a while
    float beat = fract(uTime / mix(2.5, 5.0, aSeed.z) + aSeed.w * 7.0);
    vGlow = smoothstep(0.0, 0.12, beat) * smoothstep(0.75, 0.2, beat) * aFlight.w;
    float size = mix(0.8, 1.2, aSeed.w);

    if (gl_InstanceID < LEADS) {
        vec4 lead = uLeads[gl_InstanceID];
        center = lead.xyz;
        vGlow = lead.w;
        size = 1.7;
    }

    vUv = uv;

    vec4 view = modelViewMatrix * vec4(center, 1.0);
    view.xy += position.xy * size;
    gl_Position = projectionMatrix * view;
}
