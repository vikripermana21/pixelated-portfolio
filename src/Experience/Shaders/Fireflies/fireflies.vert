attribute vec4 aSeed;

uniform float uTime;
uniform float uGather; // 0: around the ruins, 1: around the player
uniform vec3 uPlayer;
uniform vec4 uLeads[LEADS]; // position and glow of those with a real light

varying vec2 vUv;
varying float vGlow;

vec3 aroundRuins() {
    // Home spot, spread evenly
    float angle = aSeed.x * 6.28318;
    float reach = 18.0 * sqrt(aSeed.y);
    vec3 center = vec3(cos(angle), 0.0, sin(angle)) * reach;
    // Low over the grass, but above the stone platform in the middle
    center.y = mix(mix(7.5, 3.0, smoothstep(9.0, 14.0, reach)), 14.0, aSeed.z);
    return center;
}

vec3 aroundPlayer() {
    float turn = uTime * mix(0.25, 0.6, aSeed.w) * (aSeed.z < 0.5 ? 1.0 : -1.0);
    float angle = aSeed.x * 6.28318 + turn;
    vec3 offset = vec3(cos(angle), 0.0, sin(angle)) * mix(3.5, 8.0, aSeed.y);
    offset.y = mix(1.5, 9.0, aSeed.z);
    return uPlayer + offset;
}

void main() {
    // They leave one after the other
    float gather = smoothstep(aSeed.w * 0.5, 0.5 + aSeed.w * 0.5, uGather);
    vec3 center = mix(aroundRuins(), aroundPlayer(), gather);

    // Wandering: a slow drift with a smaller, quicker one on top
    float t = uTime * mix(0.25, 0.5, aSeed.w);
    vec3 phase = aSeed.xyz * 40.0;
    vec3 wander = sin(t * vec3(1.0, 1.3, 0.8) + phase) * vec3(3.0, 1.4, 3.0);
    wander += sin(t * vec3(3.1, 3.7, 2.7) + phase.zxy) * vec3(0.8, 0.5, 0.8);
    center += wander * mix(1.0, 0.35, gather);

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
