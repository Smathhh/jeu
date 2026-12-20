using UnityEngine;
using AtlasRush.Core;

namespace AtlasRush.Characters
{
    /// <summary>
    /// Génère des placeholders low-poly propres et un atlas de visage 4×4 (1024×1024)
    /// lorsque les modèles/textures d'artiste finaux ne sont pas encore importés.
    /// </summary>
    public static class CharacterProceduralBuilder
    {
        private static readonly int BaseColorId = Shader.PropertyToID("_BaseColor");
        private static readonly int ColorId = Shader.PropertyToID("_Color");

        public static Vector3 GetMorphScale(BodyMorph morph)
        {
            return morph switch
            {
                BodyMorph.Slim => new Vector3(0.88f, 1.03f, 0.90f),
                BodyMorph.Athletic => new Vector3(1.00f, 1.00f, 1.00f),
                BodyMorph.Compact => new Vector3(0.96f, 0.88f, 0.96f),
                BodyMorph.Tall => new Vector3(0.94f, 1.12f, 0.94f),
                BodyMorph.Broad => new Vector3(1.16f, 1.00f, 1.10f),
                BodyMorph.Agile => new Vector3(0.92f, 0.96f, 0.92f),
                BodyMorph.Stocky => new Vector3(1.12f, 0.92f, 1.12f),
                BodyMorph.Heroic => new Vector3(1.08f, 1.08f, 1.04f),
                _ => Vector3.one
            };
        }

        /// <summary>
        /// Construit un personnage low-poly complet avec FaceController et matériaux partagés + MPB.
        /// </summary>
        public static GameObject BuildProceduralCharacter(CharacterData data, Material bodySharedMat, Material faceSharedMat, Transform parent = null)
        {
            GameObject root = new GameObject(data != null ? data.displayName : "AtlasRunner_Placeholder");
            if (parent != null) root.transform.SetParent(parent, false);

            Vector3 morph = data != null ? GetMorphScale(data.bodyMorph) : Vector3.one;
            Transform bodyRoot = new GameObject("BodyRoot").transform;
            bodyRoot.SetParent(root.transform, false);
            bodyRoot.localScale = morph;

            Color skin = data != null ? data.skinColor : new Color(0.91f, 0.71f, 0.55f);
            Color primary = data != null ? data.outfitPrimary : new Color(0.05f, 0.6f, 0.65f);
            Color secondary = data != null ? data.outfitSecondary : new Color(0.95f, 0.39f, 0.19f);
            Color pants = data != null ? data.pantsColor : new Color(0.11f, 0.21f, 0.34f);
            Color shoes = data != null ? data.shoeColor : new Color(1f, 0.72f, 0.01f);
            Color hair = data != null ? data.hairColor : new Color(0.16f, 0.12f, 0.1f);

            // Torse & ceinture
            CreatePart("Torso", PrimitiveType.Cube, bodyRoot, new Vector3(0f, 1.15f, 0f), new Vector3(0.68f, 0.76f, 0.38f), primary, bodySharedMat);
            CreatePart("BeltStripe", PrimitiveType.Cube, bodyRoot, new Vector3(0f, 0.84f, 0f), new Vector3(0.71f, 0.14f, 0.40f), secondary, bodySharedMat);

            // Bras gauche & droit
            CreatePart("Arm_L", PrimitiveType.Cube, bodyRoot, new Vector3(-0.46f, 1.18f, 0f), new Vector3(0.20f, 0.62f, 0.20f), skin, bodySharedMat);
            CreatePart("Arm_R", PrimitiveType.Cube, bodyRoot, new Vector3(0.46f, 1.18f, 0f), new Vector3(0.20f, 0.62f, 0.20f), skin, bodySharedMat);

            // Jambes & baskets
            CreatePart("Leg_L", PrimitiveType.Cube, bodyRoot, new Vector3(-0.18f, 0.48f, 0f), new Vector3(0.24f, 0.64f, 0.24f), pants, bodySharedMat);
            CreatePart("Leg_R", PrimitiveType.Cube, bodyRoot, new Vector3(0.18f, 0.48f, 0f), new Vector3(0.24f, 0.64f, 0.24f), pants, bodySharedMat);
            CreatePart("Shoe_L", PrimitiveType.Cube, bodyRoot, new Vector3(-0.18f, 0.11f, 0.07f), new Vector3(0.28f, 0.20f, 0.44f), shoes, bodySharedMat);
            CreatePart("Shoe_R", PrimitiveType.Cube, bodyRoot, new Vector3(0.18f, 0.11f, 0.07f), new Vector3(0.28f, 0.20f, 0.44f), shoes, bodySharedMat);

            // Tête
            Transform head = new GameObject("Head").transform;
            head.SetParent(bodyRoot, false);
            head.localPosition = new Vector3(0f, 1.88f, 0f);
            CreatePart("HeadMesh", PrimitiveType.Sphere, head, Vector3.zero, new Vector3(0.68f, 0.68f, 0.68f), skin, bodySharedMat);

            // Quad de visage UV-mappé sur la face avant (+Z) pour l'atlas FaceController
            GameObject faceQuad = GameObject.CreatePrimitive(PrimitiveType.Quad);
            faceQuad.name = "FacePlate";
            faceQuad.transform.SetParent(head, false);
            faceQuad.transform.localPosition = new Vector3(0f, 0.01f, 0.345f);
            faceQuad.transform.localRotation = Quaternion.Euler(0f, 180f, 0f);
            faceQuad.transform.localScale = new Vector3(0.50f, 0.46f, 1f);
            Collider faceCol = faceQuad.GetComponent<Collider>();
            if (faceCol != null) Object.DestroyImmediate(faceCol);

            Renderer faceRend = faceQuad.GetComponent<Renderer>();
            if (faceSharedMat != null) faceRend.sharedMaterial = faceSharedMat;

            // Coiffure procédurale (15 variantes par forme/échelle)
            int hairIdx = data != null ? data.hairStyleIndex : 0;
            BuildHairPlaceholder(head, hairIdx, hair, bodySharedMat);

            // Accessoire modulaire (8 types)
            AccessoryType acc = data != null ? data.accessory : AccessoryType.None;
            BuildAccessoryPlaceholder(bodyRoot, head, acc, secondary, shoes, bodySharedMat);

            // Composants Animator + FaceController + AnimatorBridge
            Animator anim = root.AddComponent<Animator>();
            if (data != null && data.animatorOverride != null) anim.runtimeAnimatorController = data.animatorOverride;

            FaceController faceCtrl = root.AddComponent<FaceController>();
            faceCtrl.Initialize(faceRend, data != null ? data.faceSet : null, skin);

            CharacterAnimatorBridge bridge = root.AddComponent<CharacterAnimatorBridge>();
            bridge.Configure(anim, faceCtrl);

            return root;
        }

        private static void BuildHairPlaceholder(Transform head, int styleIndex, Color hairColor, Material mat)
        {
            int shape = styleIndex % 5;
            switch (shape)
            {
                case 0: // Coupe courte
                    CreatePart("HairCap", PrimitiveType.Sphere, head, new Vector3(0f, 0.14f, -0.02f), new Vector3(0.70f, 0.46f, 0.70f), hairColor, mat);
                    break;
                case 1: // Volume bouclé
                    CreatePart("HairAfro", PrimitiveType.Sphere, head, new Vector3(0f, 0.22f, -0.04f), new Vector3(0.84f, 0.72f, 0.80f), hairColor, mat);
                    break;
                case 2: // Crête stylisée
                    CreatePart("HairMohawk", PrimitiveType.Cube, head, new Vector3(0f, 0.36f, -0.02f), new Vector3(0.18f, 0.32f, 0.54f), hairColor, mat);
                    break;
                case 3: // Carré / côtés longs
                    CreatePart("HairTop", PrimitiveType.Sphere, head, new Vector3(0f, 0.14f, -0.04f), new Vector3(0.74f, 0.52f, 0.74f), hairColor, mat);
                    CreatePart("HairSideL", PrimitiveType.Capsule, head, new Vector3(-0.34f, -0.05f, -0.05f), new Vector3(0.16f, 0.24f, 0.16f), hairColor, mat);
                    CreatePart("HairSideR", PrimitiveType.Capsule, head, new Vector3(0.34f, -0.05f, -0.05f), new Vector3(0.16f, 0.24f, 0.16f), hairColor, mat);
                    break;
                default: // Queue de cheval / chignon arrière
                    CreatePart("HairBase", PrimitiveType.Sphere, head, new Vector3(0f, 0.14f, -0.02f), new Vector3(0.71f, 0.48f, 0.71f), hairColor, mat);
                    CreatePart("HairBun", PrimitiveType.Sphere, head, new Vector3(0f, 0.20f, -0.38f), new Vector3(0.28f, 0.28f, 0.28f), hairColor, mat);
                    break;
            }
        }

        private static void BuildAccessoryPlaceholder(Transform body, Transform head, AccessoryType acc, Color accent, Color trim, Material mat)
        {
            switch (acc)
            {
                case AccessoryType.Cap:
                    CreatePart("Acc_CapDome", PrimitiveType.Sphere, head, new Vector3(0f, 0.22f, 0f), new Vector3(0.74f, 0.42f, 0.74f), accent, mat);
                    CreatePart("Acc_CapBrim", PrimitiveType.Cube, head, new Vector3(0f, 0.16f, 0.34f), new Vector3(0.50f, 0.06f, 0.32f), accent, mat);
                    break;
                case AccessoryType.Beanie:
                    CreatePart("Acc_Beanie", PrimitiveType.Sphere, head, new Vector3(0f, 0.24f, 0f), new Vector3(0.76f, 0.50f, 0.76f), accent, mat);
                    CreatePart("Acc_Pom", PrimitiveType.Sphere, head, new Vector3(0f, 0.52f, -0.04f), new Vector3(0.18f, 0.18f, 0.18f), trim, mat);
                    break;
                case AccessoryType.Glasses:
                    CreatePart("Acc_GlassesL", PrimitiveType.Cube, head, new Vector3(-0.14f, 0.05f, 0.36f), new Vector3(0.20f, 0.12f, 0.04f), new Color(0.1f, 0.12f, 0.18f), mat);
                    CreatePart("Acc_GlassesR", PrimitiveType.Cube, head, new Vector3(0.14f, 0.05f, 0.36f), new Vector3(0.20f, 0.12f, 0.04f), new Color(0.1f, 0.12f, 0.18f), mat);
                    break;
                case AccessoryType.Headphones:
                    CreatePart("Acc_Band", PrimitiveType.Cube, head, new Vector3(0f, 0.38f, 0f), new Vector3(0.78f, 0.06f, 0.10f), accent, mat);
                    CreatePart("Acc_CupL", PrimitiveType.Cylinder, head, new Vector3(-0.39f, 0.04f, 0f), new Vector3(0.20f, 0.08f, 0.20f), trim, mat).transform.localRotation = Quaternion.Euler(0, 0, 90);
                    CreatePart("Acc_CupR", PrimitiveType.Cylinder, head, new Vector3(0.39f, 0.04f, 0f), new Vector3(0.20f, 0.08f, 0.20f), trim, mat).transform.localRotation = Quaternion.Euler(0, 0, 90);
                    break;
                case AccessoryType.Backpack:
                    CreatePart("Acc_Backpack", PrimitiveType.Cube, body, new Vector3(0f, 1.20f, -0.28f), new Vector3(0.48f, 0.56f, 0.22f), accent, mat);
                    break;
                case AccessoryType.CyberVisor:
                    CreatePart("Acc_Visor", PrimitiveType.Cube, head, new Vector3(0f, 0.06f, 0.35f), new Vector3(0.58f, 0.16f, 0.12f), new Color(0.06f, 0.78f, 0.96f), mat);
                    break;
                case AccessoryType.Crown:
                    CreatePart("Acc_Crown", PrimitiveType.Cylinder, head, new Vector3(0f, 0.44f, 0f), new Vector3(0.50f, 0.16f, 0.50f), new Color(1f, 0.75f, 0.05f), mat);
                    break;
            }
        }

        private static GameObject CreatePart(string name, PrimitiveType type, Transform parent, Vector3 localPos, Vector3 localScale, Color color, Material sharedMat)
        {
            GameObject go = GameObject.CreatePrimitive(type);
            go.name = name;
            go.transform.SetParent(parent, false);
            go.transform.localPosition = localPos;
            go.transform.localScale = localScale;

            Collider col = go.GetComponent<Collider>();
            if (col != null) Object.DestroyImmediate(col);

            Renderer rend = go.GetComponent<Renderer>();
            if (sharedMat != null) rend.sharedMaterial = sharedMat;

            // Utilisation stricte de MaterialPropertyBlock (0 instanciation de matériau !)
            MaterialPropertyBlock mpb = new MaterialPropertyBlock();
            rend.GetPropertyBlock(mpb);
            mpb.SetColor(BaseColorId, color);
            mpb.SetColor(ColorId, color);
            rend.SetPropertyBlock(mpb);
            return go;
        }

        /// <summary>
        /// Génère une texture d'atlas de visage 4×4 (1024×1024, fond transparent).
        /// Row 0 : Yeux (Neutre, Content, Effrayé, Fermés/Blink)
        /// Row 1 : Sourcils (Neutre, Relevés, Froncés/Effrayé, Concentré)
        /// Row 2 : Bouches (Neutre, Sourire, Cri/KO, Victoire)
        /// Row 3 : Extras (Yeux étoile, Clin d'œil, Yeux KO croix, Sourire large)
        /// </summary>
        public static Texture2D GeneratePlaceholderFaceAtlas(int size = 1024)
        {
            Texture2D tex = new Texture2D(size, size, TextureFormat.RGBA32, false);
            tex.name = "FaceAtlas_Placeholder";
            Color[] pixels = new Color[size * size];
            for (int i = 0; i < pixels.Length; i++) pixels[i] = Color.clear;
            tex.SetPixels(pixels);

            int cell = size / 4;
            Color ink = new Color(0.11f, 0.14f, 0.22f, 1f);
            Color white = Color.white;
            Color tongue = new Color(0.92f, 0.32f, 0.28f, 1f);

            // Row 0 (top): Eyes
            DrawEyes(tex, 0, 0, cell, ink, white, 0); // Neutral
            DrawEyes(tex, 1, 0, cell, ink, white, 1); // Happy arcs
            DrawEyes(tex, 2, 0, cell, ink, white, 2); // Scared wide
            DrawEyes(tex, 3, 0, cell, ink, white, 3); // Blink closed

            // Row 1: Eyebrows
            DrawBrows(tex, 0, 1, cell, ink, 0);
            DrawBrows(tex, 1, 1, cell, ink, 1);
            DrawBrows(tex, 2, 1, cell, ink, 2);
            DrawBrows(tex, 3, 1, cell, ink, 3);

            // Row 2: Mouths
            DrawMouth(tex, 0, 2, cell, ink, tongue, 0); // Neutral
            DrawMouth(tex, 1, 2, cell, ink, tongue, 1); // Smile
            DrawMouth(tex, 2, 2, cell, ink, tongue, 2); // Open scared / KO
            DrawMouth(tex, 3, 2, cell, ink, tongue, 3); // Victory grin

            // Row 3: Extras
            DrawEyes(tex, 0, 3, cell, ink, white, 1);
            DrawEyes(tex, 1, 3, cell, ink, white, 4); // Wink
            DrawEyes(tex, 2, 3, cell, ink, white, 5); // KO X-eyes
            DrawMouth(tex, 3, 3, cell, ink, tongue, 3);

            tex.Apply();
            return tex;
        }

        private static void DrawEyes(Texture2D tex, int col, int rowFromTop, int cell, Color ink, Color white, int style)
        {
            int ox = col * cell;
            int oy = tex.height - (rowFromTop + 1) * cell;
            int lx = ox + (int)(cell * 0.28f);
            int rx = ox + (int)(cell * 0.72f);
            int cy = oy + cell / 2;

            if (style == 0) // Neutral
            {
                FillCircle(tex, lx, cy, cell / 9, ink);
                FillCircle(tex, rx, cy, cell / 9, ink);
                FillCircle(tex, lx - cell / 28, cy + cell / 28, cell / 28, white);
                FillCircle(tex, rx - cell / 28, cy + cell / 28, cell / 28, white);
            }
            else if (style == 1) // Happy
            {
                DrawThickLine(tex, lx - 24, cy - 8, lx, cy + 16, 12, ink);
                DrawThickLine(tex, lx, cy + 16, lx + 24, cy - 8, 12, ink);
                DrawThickLine(tex, rx - 24, cy - 8, rx, cy + 16, 12, ink);
                DrawThickLine(tex, rx, cy + 16, rx + 24, cy - 8, 12, ink);
            }
            else if (style == 2) // Scared wide
            {
                FillCircle(tex, lx, cy, cell / 7, white);
                FillCircle(tex, rx, cy, cell / 7, white);
                FillCircle(tex, lx, cy, cell / 16, ink);
                FillCircle(tex, rx, cy, cell / 16, ink);
            }
            else if (style == 3) // Blink
            {
                DrawThickLine(tex, lx - 26, cy, lx + 26, cy, 10, ink);
                DrawThickLine(tex, rx - 26, cy, rx + 26, cy, 10, ink);
            }
            else if (style == 4) // Wink
            {
                FillCircle(tex, lx, cy, cell / 9, ink);
                FillCircle(tex, lx - cell / 28, cy + cell / 28, cell / 28, white);
                DrawThickLine(tex, rx - 26, cy, rx + 26, cy, 11, ink);
            }
            else // KO X-eyes
            {
                DrawThickLine(tex, lx - 22, cy - 22, lx + 22, cy + 22, 11, ink);
                DrawThickLine(tex, lx - 22, cy + 22, lx + 22, cy - 22, 11, ink);
                DrawThickLine(tex, rx - 22, cy - 22, rx + 22, cy + 22, 11, ink);
                DrawThickLine(tex, rx - 22, cy + 22, rx + 22, cy - 22, 11, ink);
            }
        }

        private static void DrawBrows(Texture2D tex, int col, int rowFromTop, int cell, Color ink, int style)
        {
            int ox = col * cell;
            int oy = tex.height - (rowFromTop + 1) * cell;
            int lx = ox + (int)(cell * 0.28f);
            int rx = ox + (int)(cell * 0.72f);
            int cy = oy + cell / 2;

            if (style == 0) { DrawThickLine(tex, lx - 26, cy, lx + 26, cy, 11, ink); DrawThickLine(tex, rx - 26, cy, rx + 26, cy, 11, ink); }
            else if (style == 1) { DrawThickLine(tex, lx - 26, cy - 6, lx + 26, cy + 12, 11, ink); DrawThickLine(tex, rx - 26, cy + 12, rx + 26, cy - 6, 11, ink); }
            else if (style == 2) { DrawThickLine(tex, lx - 26, cy - 12, lx + 26, cy + 18, 11, ink); DrawThickLine(tex, rx - 26, cy + 18, rx + 26, cy - 12, 11, ink); }
            else { DrawThickLine(tex, lx - 26, cy + 14, lx + 26, cy - 10, 12, ink); DrawThickLine(tex, rx - 26, cy - 10, rx + 26, cy + 14, 12, ink); }
        }

        private static void DrawMouth(Texture2D tex, int col, int rowFromTop, int cell, Color ink, Color tongue, int style)
        {
            int ox = col * cell;
            int oy = tex.height - (rowFromTop + 1) * cell;
            int cx = ox + cell / 2;
            int cy = oy + cell / 2;

            if (style == 0) { DrawThickLine(tex, cx - 32, cy, cx + 32, cy, 10, ink); }
            else if (style == 1)
            {
                DrawThickLine(tex, cx - 38, cy + 12, cx, cy - 16, 11, ink);
                DrawThickLine(tex, cx, cy - 16, cx + 38, cy + 12, 11, ink);
            }
            else if (style == 2)
            {
                FillCircle(tex, cx, cy, cell / 6, ink);
                FillCircle(tex, cx, cy - cell / 18, cell / 10, tongue);
            }
            else
            {
                FillCircle(tex, cx, cy + 4, cell / 5, ink);
                FillCircle(tex, cx, cy - 6, cell / 8, tongue);
            }
        }

        private static void FillCircle(Texture2D tex, int cx, int cy, int r, Color col)
        {
            int r2 = r * r;
            for (int y = -r; y <= r; y++)
            {
                int py = cy + y;
                if (py < 0 || py >= tex.height) continue;
                for (int x = -r; x <= r; x++)
                {
                    int px = cx + x;
                    if (px < 0 || px >= tex.width) continue;
                    if (x * x + y * y <= r2) tex.SetPixel(px, py, col);
                }
            }
        }

        private static void DrawThickLine(Texture2D tex, int x0, int y0, int x1, int y1, int thickness, Color col)
        {
            int steps = Mathf.Max(Mathf.Abs(x1 - x0), Mathf.Abs(y1 - y0));
            if (steps == 0) return;
            int r = Mathf.Max(1, thickness / 2);
            for (int i = 0; i <= steps; i++)
            {
                float t = (float)i / steps;
                FillCircle(tex, Mathf.RoundToInt(Mathf.Lerp(x0, x1, t)), Mathf.RoundToInt(Mathf.Lerp(y0, y1, t)), r, col);
            }
        }
    }
}
