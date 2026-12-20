Shader "AtlasRush/URP/FaceAtlas"
{
    Properties
    {
        [MainTexture] _BaseMap("Face Atlas (4x4)", 2D) = "white" {}
        _SkinColor("Skin Color", Color) = (0.91, 0.71, 0.55, 1)
        _EyeRect("Eye UV Rect (ox, oy, sx, sy)", Vector) = (0, 0.75, 0.25, 0.25)
        _BrowRect("Brow UV Rect (ox, oy, sx, sy)", Vector) = (0, 0.50, 0.25, 0.25)
        _MouthRect("Mouth UV Rect (ox, oy, sx, sy)", Vector) = (0, 0.25, 0.25, 0.25)
        _GazeOffset("Eye Gaze Shift X", Range(-0.08, 0.08)) = 0
    }

    SubShader
    {
        Tags { "RenderType"="Opaque" "RenderPipeline"="UniversalPipeline" "Queue"="Geometry" }
        LOD 100

        Pass
        {
            Name "ForwardLit"
            Tags { "LightMode"="UniversalForward" }

            HLSLPROGRAM
            #pragma vertex vert
            #pragma fragment frag
            #pragma multi_compile_instancing
            #include "Packages/com.unity.render-pipelines.universal/ShaderLibrary/Core.hlsl"
            #include "Packages/com.unity.render-pipelines.universal/ShaderLibrary/Lighting.hlsl"

            struct Attributes
            {
                float4 positionOS : POSITION;
                float3 normalOS   : NORMAL;
                float2 uv         : TEXCOORD0;
                UNITY_VERTEX_INPUT_INSTANCE_ID
            };

            struct Varyings
            {
                float4 positionCS : SV_POSITION;
                float3 normalWS   : TEXCOORD0;
                float2 uv         : TEXCOORD1;
                UNITY_VERTEX_INPUT_INSTANCE_ID
            };

            TEXTURE2D(_BaseMap);
            SAMPLER(sampler_BaseMap);

            CBUFFER_START(UnityPerMaterial)
                float4 _SkinColor;
                float4 _EyeRect;
                float4 _BrowRect;
                float4 _MouthRect;
                float _GazeOffset;
            CBUFFER_END

            Varyings vert(Attributes IN)
            {
                Varyings OUT;
                UNITY_SETUP_INSTANCE_ID(IN);
                UNITY_TRANSFER_INSTANCE_ID(IN, OUT);
                OUT.positionCS = TransformObjectToHClip(IN.positionOS.xyz);
                OUT.normalWS = TransformObjectToWorldNormal(IN.normalOS);
                OUT.uv = IN.uv;
                return OUT;
            }

            half4 SampleLayer(float2 uv, float4 localBox, float4 atlasRect, float shiftX)
            {
                float2 t = (uv - localBox.xy) / max(localBox.zw, float2(0.0001, 0.0001));
                t.x += shiftX;
                if (t.x < 0.0 || t.x > 1.0 || t.y < 0.0 || t.y > 1.0)
                    return half4(0, 0, 0, 0);
                float2 atlasUV = atlasRect.xy + t * atlasRect.zw;
                return SAMPLE_TEXTURE2D(_BaseMap, sampler_BaseMap, atlasUV);
            }

            half4 frag(Varyings IN) : SV_Target
            {
                UNITY_SETUP_INSTANCE_ID(IN);
                half3 col = _SkinColor.rgb;

                // Zone locale des sourcils, yeux et bouche sur le quad du visage
                half4 brows = SampleLayer(IN.uv, float2(0.08, 0.62), _BrowRect, 0.0);
                col = lerp(col, brows.rgb, brows.a);

                half4 eyes = SampleLayer(IN.uv, float2(0.08, 0.36), _EyeRect, -_GazeOffset);
                col = lerp(col, eyes.rgb, eyes.a);

                half4 mouth = SampleLayer(IN.uv, float2(0.20, 0.08), _MouthRect, 0.0);
                col = lerp(col, mouth.rgb, mouth.a);

                // Éclairage cartoon chaud léger (half-Lambert)
                Light mainLight = GetMainLight();
                float ndl = saturate(dot(normalize(IN.normalWS), mainLight.direction) * 0.5 + 0.5);
                half3 lighting = lerp(half3(0.76, 0.70, 0.66), mainLight.color * 1.08, ndl);
                return half4(col * lighting, 1.0);
            }
            ENDHLSL
        }
    }
    Fallback "Universal Render Pipeline/Unlit"
}
