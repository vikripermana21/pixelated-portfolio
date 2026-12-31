varying vec2 vUv;

void main() {
    vUv = uv;

    // Always faces the camera, and in front of the lantern's corner posts
    vec4 view = modelViewMatrix * vec4(0.0, 0.0, 0.0, 1.0);
    view.xy += position.xy * 5.0;
    view.z += 1.6;
    gl_Position = projectionMatrix * view;
}
