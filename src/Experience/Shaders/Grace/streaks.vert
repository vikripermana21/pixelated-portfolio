// x: position along the streak (0 to 1), y: side (-1 or 1)
attribute vec2 aRibbon;
// heading, radius, height, delay
attribute vec4 aArc;

uniform float uProgress;

varying float vAlong;
varying float vSide;
varying float vHead;

// Dome-shaped path over the Grace
vec3 path(float t) {
    float turn = mix(-0.15, 0.85, t) * 3.14159;
    float heading = aArc.x + t * 0.5;
    vec3 outward = vec3(cos(heading), 0.0, sin(heading));
    vec3 point = outward * -cos(turn) * aArc.y;
    point.y = sin(turn) * aArc.z + 2.0;
    return point;
}

void main() {
    vec4 here = modelViewMatrix * vec4(path(aRibbon.x), 1.0);
    vec4 next = modelViewMatrix * vec4(path(aRibbon.x + 0.01), 1.0);
    vec2 along = normalize(next.xy - here.xy + vec2(0.00001));

    // Always face the camera
    float width = 1.5 * sin(aRibbon.x * 3.14159) + 0.1;
    here.xy += vec2(-along.y, along.x) * aRibbon.y * width;

    vAlong = aRibbon.x;
    vSide = aRibbon.y;
    // The bright head runs past the end so the tail can follow
    vHead = clamp((uProgress - aArc.w) / (1.0 - aArc.w), 0.0, 1.0) * 1.7;

    gl_Position = projectionMatrix * here;
}
