using System;
using UnityEngine;
using AtlasRush.Core;

namespace AtlasRush.Characters
{
    [Serializable]
    public struct FaceExpressionPreset
    {
        public FaceExpression expression;
        public Vector2Int eyeCell;   // (col, row) depuis le haut-gauche
        public Vector2Int browCell;
        public Vector2Int mouthCell;
    }

    /// <summary>
    /// Définit un atlas de visage (grille N×M : yeux, sourcils, bouches) et le mapping vers chaque expression.
    /// </summary>
    [CreateAssetMenu(fileName = "FaceSet_New", menuName = "Atlas Rush/Face Set")]
    public class FaceSet : ScriptableObject
    {
        [Header("Atlas Texture")]
        public Texture2D atlasTexture;
        [Min(1)] public int columns = 4;
        [Min(1)] public int rows = 4;

        [Header("Blink & Gaze")]
        public Vector2Int blinkEyeCell = new Vector2Int(3, 0);
        [Range(0.01f, 0.08f)] public float maxGazeShift = 0.045f;

        [Header("Expression Mappings")]
        public FaceExpressionPreset[] presets = new FaceExpressionPreset[]
        {
            new FaceExpressionPreset { expression = FaceExpression.Neutral, eyeCell = new Vector2Int(0, 0), browCell = new Vector2Int(0, 1), mouthCell = new Vector2Int(0, 2) },
            new FaceExpressionPreset { expression = FaceExpression.Happy,   eyeCell = new Vector2Int(1, 0), browCell = new Vector2Int(1, 1), mouthCell = new Vector2Int(1, 2) },
            new FaceExpressionPreset { expression = FaceExpression.Scared,  eyeCell = new Vector2Int(2, 0), browCell = new Vector2Int(2, 1), mouthCell = new Vector2Int(2, 2) },
            new FaceExpressionPreset { expression = FaceExpression.Focused, eyeCell = new Vector2Int(0, 0), browCell = new Vector2Int(3, 1), mouthCell = new Vector2Int(0, 2) },
            new FaceExpressionPreset { expression = FaceExpression.CrashKO, eyeCell = new Vector2Int(2, 3), browCell = new Vector2Int(2, 1), mouthCell = new Vector2Int(2, 2) },
            new FaceExpressionPreset { expression = FaceExpression.Victory, eyeCell = new Vector2Int(1, 0), browCell = new Vector2Int(1, 1), mouthCell = new Vector2Int(3, 2) },
            new FaceExpressionPreset { expression = FaceExpression.Wink,    eyeCell = new Vector2Int(1, 3), browCell = new Vector2Int(1, 1), mouthCell = new Vector2Int(1, 2) }
        };

        /// <summary>
        /// Convertit une coordonnée cellule (col, row depuis le haut) en rect UV (ox, oy, sx, sy).
        /// </summary>
        public Vector4 GetCellRect(Vector2Int cell)
        {
            float sx = 1f / Mathf.Max(1, columns);
            float sy = 1f / Mathf.Max(1, rows);
            float ox = Mathf.Clamp(cell.x, 0, columns - 1) * sx;
            float oy = 1f - (Mathf.Clamp(cell.y, 0, rows - 1) + 1) * sy;
            return new Vector4(ox, oy, sx, sy);
        }

        public FaceExpressionPreset GetPreset(FaceExpression expr)
        {
            if (presets != null)
            {
                for (int i = 0; i < presets.Length; i++)
                {
                    if (presets[i].expression == expr) return presets[i];
                }
            }
            return new FaceExpressionPreset
            {
                expression = FaceExpression.Neutral,
                eyeCell = Vector2Int.zero,
                browCell = new Vector2Int(0, 1),
                mouthCell = new Vector2Int(0, 2)
            };
        }
    }
}
