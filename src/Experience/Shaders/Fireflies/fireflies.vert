attribute vec4 aSeed;

uniform float uTime;
uniform vec4 uLeads[LEADS]; // position and glow of those with a real light

varying vec2 vUv;
varying float vGlow;

void main() {
    // Home spot, spread evenly around the ruins
    float angle = aSeed.x * 6.28318;
    float reach = 18.0 * sqrt(aSeed.y);
    vec3 center = vec3(cos(angle), 0.0, sin(angle)) * reach;
    // Low over the grass, but above the stone platform in the middle
    center.y = mix(mix(7.5, 3.0, smoothstep(9.0, 14.0, reach)), 14.0, aSeed.z);

    // Wandering: a slow drift with a smaller, quicker one on top
    float t = uTime * mix(0.25, 0.5, aSeed.w);
    vec3 phase = aSeed.xyz * 40.0;
    center += sin(t * vec3(1.0, 1.3, 0.8) + phase) * vec3(3.0, 1.4, 3.0);
    center += sin(t * vec3(3.1, 3.7, 2.7) + phase.zxy) * vec3(0.8, 0.5, 0.8);

    // Blinking: a quick flash, a slow fade, then dark for a while
    float beat = fract(uTime / mix(2.5, 5.0, aSeed.z) + aSeed.w * 7.0);
    vGlow = smoothstep(0.0, 0.12, beat) * smoothstep(0.75, 0.2, beat);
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
