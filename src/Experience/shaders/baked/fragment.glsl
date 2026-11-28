uniform sampler2D uBakedDayTexture;
uniform sampler2D uBakedNightTexture;
uniform sampler2D uBakedNeutralTexture;
uniform sampler2D uLightMapTexture;

uniform sampler2D uThemeMaskTexture;
uniform float uThemeMix;
uniform float uThemeLift;
uniform float uLiftAmount;
uniform vec3 uWallTint;
uniform vec4 uWallParams;
uniform vec3 uFloorTint;
uniform vec4 uFloorParams;
uniform vec3 uFrameTint;
uniform vec4 uFrameParams;

uniform float uNightMix;
uniform float uNeutralMix;

uniform vec3 uLightTvColor;
uniform float uLightTvStrength;

uniform vec3 uLightDeskColor;
uniform float uLightDeskStrength;

uniform vec3 uLightPcColor;
uniform float uLightPcStrength;

varying vec2 vUv;

// #pragma glslify: blend = require(glsl-blend/add)
#pragma glslify: blend = require(glsl-blend/lighten)
// #pragma glslify: blend = require(glsl-blend/normal)
// #pragma glslify: blend = require(glsl-blend/screen)

// Re-colours a baked surface but keeps its baked shading (light + shadows)
vec3 themeColor(vec3 color, vec3 tint, vec4 params)
{
    float luma = dot(color, vec3(0.299, 0.587, 0.114));
    float ratio = pow(max(luma, 0.0001) / params.x, params.y);
    float lift = 1.0 + (uThemeLift - 1.0) * uLiftAmount;
    vec3 result = max((tint * ratio + (color - vec3(luma)) * params.z) * lift, 0.0);
    float limit = params.w * lift;
    float peak = max(max(result.r, result.g), result.b);
    return result * min(1.0, limit / max(peak, 0.0001)); // keeps the hue when brightness is capped
}

void main()
{
    vec3 bakedDayColor = texture2D(uBakedDayTexture, vUv).rgb;
    vec3 bakedNightColor = texture2D(uBakedNightTexture, vUv).rgb;
    vec3 bakedNeutralColor = texture2D(uBakedNeutralTexture, vUv).rgb;
    vec3 bakedColor = mix(mix(bakedDayColor, bakedNightColor, uNightMix), bakedNeutralColor, uNeutralMix);
    vec3 lightMapColor = texture2D(uLightMapTexture, vUv).rgb;

    vec3 themeMask = texture2D(uThemeMaskTexture, vUv).rgb * uThemeMix;
    bakedColor = mix(bakedColor, themeColor(bakedColor, uWallTint, uWallParams), themeMask.r);
    bakedColor = mix(bakedColor, themeColor(bakedColor, uFloorTint, uFloorParams), themeMask.g);
    bakedColor = mix(bakedColor, themeColor(bakedColor, uFrameTint, uFrameParams), themeMask.b);

    float lightTvStrength = lightMapColor.r * uLightTvStrength;
    bakedColor = blend(bakedColor, uLightTvColor, lightTvStrength);

    float lightPcStrength = lightMapColor.b * uLightPcStrength;
    bakedColor = blend(bakedColor, uLightPcColor, lightPcStrength);

    float lightDeskStrength = lightMapColor.g * uLightDeskStrength;
    bakedColor = blend(bakedColor, uLightDeskColor, lightDeskStrength);

    gl_FragColor = vec4(bakedColor, 1.0);
}