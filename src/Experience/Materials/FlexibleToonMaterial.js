import * as THREE from "three";
import road from "../Shaders/Road/road.glsl";

// Shared by all the grass, so every blade moves on the same beat
export const wind = {
  strength: { value: 1.35 },
  speed: { value: 1 },
  poses: { value: 30 }, // per second: lower looks more like stop-motion
};

const PRESSED_TONE = "0.68"; // brightness of grass that was walked on

export class FlexibleToonMaterial extends THREE.MeshToonMaterial {
  constructor(params = {}) {
    super(params);

    this.userData.isGrass = params.isGrass;
    this.userData.isGround = params.isGround; // paints the road
    this.userData.isStone = params.isStone; // dark on the side away from a light
    // Leaves: sway, and when transparent each copy has its own opacity
    this.userData.isFoliage = params.isFoliage;
    this.userData.uDirtColor = new THREE.Color(params.dirtColor);
    this.userData.uStoneColor = new THREE.Color(params.stoneColor);
    this.userData.uTime = params.time ?? 0.0;
    this.userData.uStep = params.step ?? 5.0;

    // Grass only: blades wrap around uCenter inside a square of uPatchSize
    this.userData.uCenter = new THREE.Vector2();
    this.userData.uPatchSize = 1;
    this.userData.uTrail = null; // where the grass is pressed, see TrailMap

    this._shader = null;

    this.onBeforeCompile = (shader) => {
      this._shader = shader;

      shader.uniforms.uTime = { value: this.userData.uTime };
      shader.uniforms.uStep = { value: this.userData.uStep };
      shader.uniforms.IS_GRASS = { value: this.userData.isGrass };
      shader.uniforms.uDirtColor = { value: this.userData.uDirtColor };
      shader.uniforms.uStoneColor = { value: this.userData.uStoneColor };
      shader.uniforms.uCenter = { value: this.userData.uCenter };
      shader.uniforms.uPatchSize = { value: this.userData.uPatchSize };
      shader.uniforms.uTrail = { value: this.userData.uTrail };
      shader.uniforms.uWindStrength = wind.strength;
      shader.uniforms.uWindSpeed = wind.speed;
      shader.uniforms.uWindPoses = wind.poses;

      shader.vertexShader = shader.vertexShader.replace(
        "#include <common>",
        `#include <common>

        uniform float uTime;
        uniform float uWindStrength;
          uniform float uWindSpeed;
          uniform float uWindPoses;
        uniform vec2 uCenter;
        uniform float uPatchSize;

        flat varying vec4 vShadowCoord;

            // Hash
                    float hash(vec3 p) {
                      p = fract(p * 0.3183099 + vec3(0.1));
                      p *= 17.0;
                      return fract(p.x * p.y * p.z * (p.x + p.y + p.z));
                    }
            `,
      );

      if (this.userData.isGround) this.addRoad(shader);
      if (this.userData.isFoliage) this.addFoliage(shader);

      if (this.userData.isGrass) {
        shader.vertexShader = shader.vertexShader.replace(
          "void main() {",
          `${road}
          uniform sampler2D uTrail;
          flat varying float vPressed;
          void main() {`,
        );
        shader.fragmentShader = shader.fragmentShader
          .replace("void main() {", "flat varying float vPressed;\nvoid main() {")
          .replace(
            "#include <opaque_fragment>",
            `outgoingLight *= mix(1.0, ${PRESSED_TONE}, vPressed);
            #include <opaque_fragment>`,
          );
        shader.vertexShader = shader.vertexShader.replace(
          "#include <begin_vertex>",
          `
          vec3 transformed = position;

            // Instance world position
            vec3 instancePosition = instanceMatrix[3].xyz;

            // 🌱 Per-instance random offset (stable)
            float instanceSeed = hash(instancePosition);

            // ♾️ Shift the blade by whole patches so it stays around the camera
            vec2 wrap = floor((uCenter - instancePosition.xz) / uPatchSize + 0.5) * uPatchSize;
            vec3 wrapOffset = vec3(wrap.x, 0.0, wrap.y);
            instancePosition += wrapOffset;

            // ⏱ Stepped time (toon-style animation)
            float t = floor(uTime * uWindPoses) / uWindPoses * uWindSpeed;

            // 🌬 Wind blows to the right of the screen: gusts swell and calm down,
            // and blades sway in waves while leaning with the gust. Between -1 and 1.
            float downwind = dot(instancePosition.xz, vec2(0.95, -0.32));
            float crosswind = dot(instancePosition.xz, vec2(0.32, 0.95));
            float gust = 0.5 + 0.5 * sin(downwind * 0.08 - crosswind * 0.03 - t * 0.9);
            float sway = sin(downwind * 0.18 - t * 2.0 + instanceSeed * 0.8);
            float wind = gust * 0.45 + sway * (0.2 + 0.35 * gust);

            // Blade stiffness (bottom fixed, top moves)
            float heightFactor = uv.y;

            // Apply wind (bend sideways)
            transformed.x += wind * uWindStrength * heightFactor;
            transformed.z += wind * uWindStrength * 0.5 * heightFactor;

            // 👣 Pressed by the character: lean away from the path and down
            vec3 trail = texture2D(uTrail, instancePosition.xz / uPatchSize).rgb;
            vec2 push = (trail.rg * 255.0 - 128.0) / 127.0;
            vec3 lean = vec3(push.x * 1.3, -1.25 * trail.b, push.y * 1.3) * heightFactor;
            // Each blade gets up at its own moment
            vPressed = step(0.2 + instanceSeed * 0.45, trail.b);

            // World offset -> blade space (instances are rotated, never scaled)
            transformed += transpose(mat3(instanceMatrix)) * (wrapOffset + lean);

            // 🛤 No blades on the road: collapse them to nothing, with a ragged edge
            if (roadDistance(instancePosition.xz) < instanceSeed * 1.6 - 0.4) {
              transformed = vec3(0.0);
            }
          `,
        );
        shader.vertexShader = shader.vertexShader.replace(
          "#include <shadowmap_vertex>",
          `#include <shadowmap_vertex>
          vec4 worldOrigin = modelMatrix * vec4(instancePosition, 1.0);
        vShadowCoord = directionalShadowMatrix[0] * worldOrigin;

        // One shadow sample per blade, taken at its root
        #if defined( USE_SHADOWMAP ) && NUM_POINT_LIGHT_SHADOWS > 0
          #pragma unroll_loop_start
          for ( int i = 0; i < NUM_POINT_LIGHT_SHADOWS; i ++ ) {
            vPointShadowCoord[ i ] = pointShadowMatrix[ i ] * worldOrigin;
          }
          #pragma unroll_loop_end
        #endif
`,
        );
      }

      shader.fragmentShader = shader.fragmentShader.replace(
        "#include <common>",
        `#include <common>

        uniform float uStep;

        flat varying vec4 vShadowCoord;
        `,
      );

      // three softens shadow edges with per-pixel screen noise, which shows up as
      // flickering dots on the blades. Take one clean sample: lit or in shadow.
      shader.fragmentShader = shader.fragmentShader.replace(
        "#include <shadowmap_pars_fragment>",
        `#include <shadowmap_pars_fragment>

        #if defined( USE_SHADOWMAP ) && defined( SHADOWMAP_TYPE_PCF )

        float getToonShadow( sampler2DShadow shadowMap, vec2 shadowMapSize, float shadowIntensity, float shadowBias, float shadowRadius, vec4 shadowCoord ) {
          shadowCoord.xyz /= shadowCoord.w;
          shadowCoord.z += shadowBias;

          bool inFrustum = shadowCoord.x >= 0.0 && shadowCoord.x <= 1.0 && shadowCoord.y >= 0.0 && shadowCoord.y <= 1.0;
          if ( ! inFrustum || shadowCoord.z > 1.0 ) return 1.0;

          float lit = step( 0.5, texture( shadowMap, shadowCoord.xyz ) );
          return mix( 1.0, lit, shadowIntensity );
        }

        #define getShadow getToonShadow

        #if NUM_POINT_LIGHT_SHADOWS > 0

        // Same, but the shadow map is a cube around the light
        float getToonPointShadow( samplerCubeShadow shadowMap, vec2 shadowMapSize, float shadowIntensity, float shadowBias, float shadowRadius, vec4 shadowCoord, float near, float far ) {
          vec3 away = abs( shadowCoord.xyz );
          float depth = max( max( away.x, away.y ), away.z );
          if ( depth < near || depth > far ) return 1.0;

          float compare = far * ( depth - near ) / ( depth * ( far - near ) ) + shadowBias;
          float lit = step( 0.5, texture( shadowMap, vec4( normalize( shadowCoord.xyz ), compare ) ) );
          return mix( 1.0, lit, shadowIntensity );
        }

        #define getPointShadow getToonPointShadow

        #endif

        #endif
        `,
      );

      if (this.userData.isStone) {
        shader.fragmentShader = shader.fragmentShader
          // three keeps faces that look away from a light at 70% brightness
          .replace(
            "#include <gradientmap_pars_fragment>",
            `vec3 getGradientIrradiance( vec3 normal, vec3 lightDirection ) {
              float facing = dot( normal, lightDirection );
              return vec3( facing < 0.05 ? 0.0 : facing < 0.45 ? 0.6 : 1.0 );
            }`,
          )
          // The moon's shadow map has no bias, so stones would shade themselves
          .replace(
            "#include <lights_fragment_begin>",
            `#undef getShadow
            #define getShadow( map, size, intensity, bias, radius, coord ) 1.0
            #include <lights_fragment_begin>`,
          );
      }

      if (this.userData.isGrass) {
        shader.fragmentShader = shader.fragmentShader.replace(
          "#include <lights_toon_pars_fragment>",
          `varying vec3 vViewPosition;

        struct ToonMaterial {

	vec3 diffuseColor;

        };

        void RE_Direct_Toon( const in IncidentLight directLight, const in vec3 geometryPosition, const in vec3 geometryNormal, const in vec3 geometryViewDir, const in vec3 geometryClearcoatNormal, const in ToonMaterial material, inout ReflectedLight reflectedLight ) {

	vec3 irradiance = getGradientIrradiance( geometryNormal, directLight.direction ) * directLight.color;

	reflectedLight.directDiffuse += directLight.color * BRDF_Lambert( material.diffuseColor );

        }

        void RE_IndirectDiffuse_Toon( const in vec3 irradiance, const in vec3 geometryPosition, const in vec3 geometryNormal, const in vec3 geometryViewDir, const in vec3 geometryClearcoatNormal, const in ToonMaterial material, inout ReflectedLight reflectedLight ) {

	reflectedLight.indirectDiffuse += irradiance * BRDF_Lambert( material.diffuseColor );

        }

        #define RE_Direct				RE_Direct_Toon
        #define RE_IndirectDiffuse		RE_IndirectDiffuse_Toon`,
        );

        shader.fragmentShader = shader.fragmentShader.replace(
          "#include <lights_fragment_begin>",
          `
        /**
         * This is a template that can be used to light a material, it uses pluggable
         * RenderEquations (RE)for specific lighting scenarios.
         *
         * Instructions for use:
         * - Ensure that both RE_Direct, RE_IndirectDiffuse and RE_IndirectSpecular are defined
         * - Create a material parameter that is to be passed as the third parameter to your lighting functions.
         *
         * TODO:
         * - Add area light support.
         * - Add sphere light support.
         * - Add diffuse light probe (irradiance cubemap) support.
         */

        vec3 geometryPosition = - vViewPosition;
        vec3 geometryNormal = normal;
        vec3 geometryViewDir = ( isOrthographic ) ? vec3( 0, 0, 1 ) : normalize( vViewPosition );

        vec3 geometryClearcoatNormal = vec3( 0.0 );

        #ifdef USE_CLEARCOAT

	geometryClearcoatNormal = clearcoatNormal;

        #endif

        #ifdef USE_IRIDESCENCE

	float dotNVi = saturate( dot( normal, geometryViewDir ) );

	if ( material.iridescenceThickness == 0.0 ) {

		material.iridescence = 0.0;

	} else {

		material.iridescence = saturate( material.iridescence );

	}

	if ( material.iridescence > 0.0 ) {

		material.iridescenceFresnelDielectric = evalIridescence( 1.0, material.iridescenceIOR, dotNVi, material.iridescenceThickness, material.specularColor );
		material.iridescenceFresnelMetallic = evalIridescence( 1.0, material.iridescenceIOR, dotNVi, material.iridescenceThickness, material.diffuseColor );

		material.iridescenceFresnel = mix( material.iridescenceFresnelDielectric, material.iridescenceFresnelMetallic, material.metalness );

		// Iridescence F0 approximation
		material.iridescenceF0 = Schlick_to_F0( material.iridescenceFresnel, 1.0, dotNVi );

	}

        #endif

        IncidentLight directLight;

        #if ( NUM_POINT_LIGHTS > 0 ) && defined( RE_Direct )

	PointLight pointLight;
	#if defined( USE_SHADOWMAP ) && NUM_POINT_LIGHT_SHADOWS > 0
	PointLightShadow pointLightShadow;
	#endif

	#pragma unroll_loop_start
	for ( int i = 0; i < NUM_POINT_LIGHTS; i ++ ) {

		pointLight = pointLights[ i ];

		getPointLightInfo( pointLight, geometryPosition, directLight );

		#if defined( USE_SHADOWMAP ) && ( UNROLLED_LOOP_INDEX < NUM_POINT_LIGHT_SHADOWS ) && ( defined( SHADOWMAP_TYPE_PCF ) || defined( SHADOWMAP_TYPE_BASIC ) )
		pointLightShadow = pointLightShadows[ i ];
		directLight.color *= ( directLight.visible && receiveShadow ) ? getPointShadow( pointShadowMap[ i ], pointLightShadow.shadowMapSize, pointLightShadow.shadowIntensity, pointLightShadow.shadowBias, pointLightShadow.shadowRadius, vPointShadowCoord[ i ], pointLightShadow.shadowCameraNear, pointLightShadow.shadowCameraFar ) : 1.0;
		#endif

		RE_Direct( directLight, geometryPosition, geometryNormal, geometryViewDir, geometryClearcoatNormal, material, reflectedLight );

	}
	#pragma unroll_loop_end

        #endif

        #if ( NUM_SPOT_LIGHTS > 0 ) && defined( RE_Direct )

	SpotLight spotLight;
	vec4 spotColor;
	vec3 spotLightCoord;
	bool inSpotLightMap;

	#if defined( USE_SHADOWMAP ) && NUM_SPOT_LIGHT_SHADOWS > 0
	SpotLightShadow spotLightShadow;
	#endif

	#pragma unroll_loop_start
	for ( int i = 0; i < NUM_SPOT_LIGHTS; i ++ ) {

		spotLight = spotLights[ i ];

		getSpotLightInfo( spotLight, geometryPosition, directLight );

		// spot lights are ordered [shadows with maps, shadows without maps, maps without shadows, none]
		#if ( UNROLLED_LOOP_INDEX < NUM_SPOT_LIGHT_SHADOWS_WITH_MAPS )
		#define SPOT_LIGHT_MAP_INDEX UNROLLED_LOOP_INDEX
		#elif ( UNROLLED_LOOP_INDEX < NUM_SPOT_LIGHT_SHADOWS )
		#define SPOT_LIGHT_MAP_INDEX NUM_SPOT_LIGHT_MAPS
		#else
		#define SPOT_LIGHT_MAP_INDEX ( UNROLLED_LOOP_INDEX - NUM_SPOT_LIGHT_SHADOWS + NUM_SPOT_LIGHT_SHADOWS_WITH_MAPS )
		#endif

		#if ( SPOT_LIGHT_MAP_INDEX < NUM_SPOT_LIGHT_MAPS )
			spotLightCoord = vSpotLightCoord[ i ].xyz / vSpotLightCoord[ i ].w;
			inSpotLightMap = all( lessThan( abs( spotLightCoord * 2. - 1. ), vec3( 1.0 ) ) );
			spotColor = texture2D( spotLightMap[ SPOT_LIGHT_MAP_INDEX ], spotLightCoord.xy );
			directLight.color = inSpotLightMap ? directLight.color * spotColor.rgb : directLight.color;
		#endif

		#undef SPOT_LIGHT_MAP_INDEX

		#if defined( USE_SHADOWMAP ) && ( UNROLLED_LOOP_INDEX < NUM_SPOT_LIGHT_SHADOWS )
		spotLightShadow = spotLightShadows[ i ];
		directLight.color *= ( directLight.visible && receiveShadow ) ? getShadow( spotShadowMap[ i ], spotLightShadow.shadowMapSize, spotLightShadow.shadowIntensity, spotLightShadow.shadowBias, spotLightShadow.shadowRadius, vShadowCoord ) : 1.0;
		#endif

		RE_Direct( directLight, geometryPosition, geometryNormal, geometryViewDir, geometryClearcoatNormal, material, reflectedLight );

	}
	#pragma unroll_loop_end

        #endif

        #if ( NUM_DIR_LIGHTS > 0 ) && defined( RE_Direct )

	DirectionalLight directionalLight;
	#if defined( USE_SHADOWMAP ) && NUM_DIR_LIGHT_SHADOWS > 0
	DirectionalLightShadow directionalLightShadow;
	#endif

	#pragma unroll_loop_start
	for ( int i = 0; i < NUM_DIR_LIGHTS; i ++ ) {

		directionalLight = directionalLights[ i ];

		getDirectionalLightInfo( directionalLight, directLight );

		#if defined( USE_SHADOWMAP ) && ( UNROLLED_LOOP_INDEX < NUM_DIR_LIGHT_SHADOWS )
		directionalLightShadow = directionalLightShadows[ i ];
		directLight.color *= ( directLight.visible && receiveShadow ) ? getShadow( directionalShadowMap[ i ], directionalLightShadow.shadowMapSize, directionalLightShadow.shadowIntensity, directionalLightShadow.shadowBias, directionalLightShadow.shadowRadius, vShadowCoord ) : 1.0;
		#endif

		RE_Direct( directLight, geometryPosition, geometryNormal, geometryViewDir, geometryClearcoatNormal, material, reflectedLight );

	}
	#pragma unroll_loop_end

        #endif

        #if ( NUM_RECT_AREA_LIGHTS > 0 ) && defined( RE_Direct_RectArea )

	RectAreaLight rectAreaLight;

	#pragma unroll_loop_start
	for ( int i = 0; i < NUM_RECT_AREA_LIGHTS; i ++ ) {

		rectAreaLight = rectAreaLights[ i ];
		RE_Direct_RectArea( rectAreaLight, geometryPosition, geometryNormal, geometryViewDir, geometryClearcoatNormal, material, reflectedLight );

	}
	#pragma unroll_loop_end

        #endif

        #if defined( RE_IndirectDiffuse )

	vec3 iblIrradiance = vec3( 0.0 );

	vec3 irradiance = getAmbientLightIrradiance( ambientLightColor );

	#if defined( USE_LIGHT_PROBES )

		irradiance += getLightProbeIrradiance( lightProbe, geometryNormal );

	#endif

	#if ( NUM_HEMI_LIGHTS > 0 )

		#pragma unroll_loop_start
		for ( int i = 0; i < NUM_HEMI_LIGHTS; i ++ ) {

			irradiance += getHemisphereLightIrradiance( hemisphereLights[ i ], geometryNormal );

		}
		#pragma unroll_loop_end

	#endif

        #endif

        #if defined( RE_IndirectSpecular )

	vec3 radiance = vec3( 0.0 );
	vec3 clearcoatRadiance = vec3( 0.0 );

        #endif        `,
        );
      }

      shader.fragmentShader = shader.fragmentShader.replace(
        "#include <aomap_fragment>",
        `#include <aomap_fragment>

        float directIntensity = max(
          reflectedLight.directDiffuse.r,
          max(
            reflectedLight.directDiffuse.g,
            reflectedLight.directDiffuse.b
          )
        );

        directIntensity = clamp(directIntensity, 0.0, 1.0);
        directIntensity = floor(directIntensity * uStep) / uStep;

        reflectedLight.directDiffuse *= directIntensity;
        `,
      );

      // shader.fragmentShader = shader.fragmentShader.replace(
      //   "#include <aomap_fragment>",
      //   `#include <aomap_fragment>
      //         // Step ONLY direct light (exclude ambient / hemi / probes)
      //             float directIntensity = max(
      //               reflectedLight.directDiffuse.r,
      //               max(
      //                 reflectedLight.directDiffuse.g,
      //                 reflectedLight.directDiffuse.b
      //               )
      //             );

      //             directIntensity = floor(directIntensity * uStep) / uStep;

      //             reflectedLight.directDiffuse *= directIntensity;

      //         `,
      // );
    };
  }

  // Without this, three may reuse the floor's shader for the pillars
  customProgramCacheKey() {
    const { isGrass, isGround, isStone, isFoliage } = this.userData;
    return `toon-${!!isGrass}-${!!isGround}-${!!isStone}-${!!isFoliage}-${this.transparent}`;
  }

  addFoliage(shader) {
    shader.vertexShader = shader.vertexShader
      .replace(
        "void main() {",
        this.transparent
          ? `attribute float aOpacity;
            flat varying float vOpacity;
            void main() {
            vOpacity = aOpacity;`
          : `flat varying float vOpacity;
            void main() {
            vOpacity = 1.0;`,
      )
      .replace(
        "#include <begin_vertex>",
        `#include <begin_vertex>
        float swayTime = floor(uTime * uWindPoses) / uWindPoses * uWindSpeed;
        vec2 root = instanceMatrix[3].xz; // so copies do not move in step
        float sway = sin((position.x + root.x + root.y) * 0.3 - swayTime * 1.4 + position.y * 0.5);
        transformed.xz += vec2(0.95, -0.32) * sway * 0.13 * uWindStrength;`,
      );
    shader.fragmentShader = shader.fragmentShader
      .replace(
        "void main() {",
        "flat varying float vOpacity;\nvoid main() {",
      )
      .replace(
        "#include <color_fragment>",
        `#include <color_fragment>
        diffuseColor.a = vOpacity;`,
      )
      // Leaves are seen from both sides, but always shaded from the outside
      .replace(
        "#include <normal_fragment_begin>",
        `vec3 normal = normalize( vNormal );
        vec3 nonPerturbedNormal = normal;`,
      );
  }

  addRoad(shader) {
    shader.vertexShader = shader.vertexShader
      .replace("void main() {", "varying vec2 vGround;\nvoid main() {")
      .replace(
        "#include <project_vertex>",
        `#include <project_vertex>
        vGround = (modelMatrix * vec4(transformed, 1.0)).xz;`,
      );

    shader.fragmentShader = shader.fragmentShader
      .replace(
        "void main() {",
        `varying vec2 vGround;
        uniform vec3 uDirtColor;
        uniform vec3 uStoneColor;
        uniform sampler2D uTrail;
        uniform float uPatchSize;
        ${road}
        void main() {`,
      )
      .replace(
        "#include <color_fragment>",
        `#include <color_fragment>
        float road = roadDistance(vGround);
        if (road < 0.0) diffuseColor.rgb = uDirtColor;`,
      )
      // Tones go on after the lighting, so its steps don't exaggerate them
      .replace(
        "#include <opaque_fragment>",
        `if (road < 0.0) outgoingLight *= roadSurface(vGround, road, uStoneColor / uDirtColor);
        else if (texture2D(uTrail, vGround / uPatchSize).b > 0.4) outgoingLight *= ${PRESSED_TONE};
        #include <opaque_fragment>`,
      );
  }

  setPatch(size) {
    this.userData.uPatchSize = size;
    if (this._shader) {
      this._shader.uniforms.uPatchSize.value = size;
    }
  }

  setTrail(texture) {
    this.userData.uTrail = texture;
    if (this._shader) {
      this._shader.uniforms.uTrail.value = texture;
    }
  }

  setCenter(position) {
    this.userData.uCenter.set(position.x, position.z);
  }

  set step(value) {
    this.userData.uStep = value;
    if (this._shader) {
      this._shader.uniforms.uStep.value = value;
    }
  }

  get step() {
    return this.userData.uStep;
  }

  set time(value) {
    this.userData.uTime = value;
    if (this._shader) {
      this._shader.uniforms.uTime.value = value;
    }
  }

  get time() {
    return this.userData.uTime;
  }
}
