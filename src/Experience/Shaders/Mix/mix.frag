uniform sampler2D baseTexture;
uniform sampler2D bloomTexture;

uniform vec2 uResolution;
uniform float uPixelSize;
uniform float uVignette;
uniform float uDim;
uniform vec2 uRippleCenter;
uniform float uRippleProgress;
uniform float uRippleStrength;

varying vec2 vUv;

// Pushes the image outward along one expanding circle
vec2 rippleOffset() {
    float aspect = uResolution.x / uResolution.y;
    vec2 away = (vUv - uRippleCenter) * vec2(aspect, 1.0);
    float r = length(away);

    float wave = smoothstep(0.16, 0.0, abs(r - uRippleProgress * 1.3));
    float strength = uRippleStrength * wave * (1.0 - uRippleProgress);
    vec2 offset = away / max(r, 0.0001) * strength / vec2(aspect, 1.0);

    // Move in whole art pixels to keep the pixelated look
    vec2 pixel = uPixelSize / uResolution;
    return floor(offset / pixel + 0.5) * pixel;
}

void main() {
    vec2 uv = vUv;
    if (uRippleProgress > 0.0 && uRippleProgress < 1.0) uv -= rippleOffset();

    vec4 color = texture2D(baseTexture, uv) + texture2D(bloomTexture, uv);

    float edge = smoothstep(0.35, 0.8, length(vUv - 0.5));
    color.rgb *= (1.0 - edge * uVignette) * (1.0 - uDim);

    gl_FragColor = color;
}
