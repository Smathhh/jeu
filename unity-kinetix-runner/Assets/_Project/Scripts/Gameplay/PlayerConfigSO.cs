using UnityEngine;

namespace KinetixDash.Gameplay
{
    /// <summary>
    /// Configuration data-driven du PlayerController (Phase 1 — Mobile uniquement).
    /// Modifiable dans l'Inspector sans recompiler le code.
    /// </summary>
    [CreateAssetMenu(fileName = "PlayerConfig", menuName = "Kinetix Dash/Configs/Player Config")]
    public sealed class PlayerConfigSO : ScriptableObject
    {
        [Header("Voies & Déplacement avant")]
        [Tooltip("Distance en mètres entre le centre de deux voies adjacentes.")]
        [Min(1f)]
        public float laneWidth = 2.6f;

        [Tooltip("Vitesse de course avant de base (m/s).")]
        [Min(1f)]
        public float forwardSpeed = 14f;

        [Tooltip("Vitesse maximale de référence (pour la normalisation caméra/FOV).")]
        [Min(1f)]
        public float maxForwardSpeed = 30f;

        [Tooltip("Vitesse latérale de transition entre voies (m/s).")]
        [Min(1f)]
        public float laneSwitchSpeed = 18f;

        [Tooltip("Angle d'inclinaison (roulis) du visuel lors d'un changement de voie.")]
        [Range(0f, 35f)]
        public float bankAngle = 18f;

        [Header("Saut & Plongeon")]
        [Tooltip("Hauteur maximale du saut (mètres).")]
        [Min(0.5f)]
        public float jumpHeight = 2.6f;

        [Tooltip("Durée pour atteindre l'apogée du saut (secondes). Détermine la gravité.")]
        [Min(0.1f)]
        public float timeToApex = 0.34f;

        [Tooltip("Vitesse verticale vers le bas lors d'un plongeon aérien (m/s).")]
        [Min(5f)]
        public float diveSpeed = 34f;

        [Tooltip("Fenêtre de tolérance de saut après avoir quitté un toit (coyote time).")]
        [Range(0f, 0.2f)]
        public float coyoteTime = 0.08f;

        [Header("Roulade & Capsule")]
        [Tooltip("Durée de la roulade au sol (secondes).")]
        [Min(0.15f)]
        public float rollDuration = 0.62f;

        [Tooltip("Hauteur du CharacterController en position debout.")]
        [Min(1f)]
        public float standHeight = 1.9f;

        [Tooltip("Hauteur du CharacterController pendant la roulade.")]
        [Min(0.4f)]
        public float rollHeight = 0.9f;

        [Tooltip("Masque de couches considéré comme plafond empêchant de se relever pendant une roulade.")]
        public LayerMask ceilingMask = ~0;

        [Header("Collisions & Trébuchement")]
        [Tooltip("Fenêtre en secondes pendant laquelle un second trébuchement provoque un crash fatal.")]
        [Min(0.5f)]
        public float stumbleWindowSeconds = 2.5f;

        [Tooltip("Temps d'immunité très court après un trébuchement pour éviter les doubles détections sur le même bloc.")]
        [Min(0.05f)]
        public float stumbleCooldownSeconds = 0.28f;

        [Header("Entrées tactiles (Swipes & Buffer)")]
        [Tooltip("Durée de mémorisation d'un swipe anticipé (secondes).")]
        [Range(0.05f, 0.3f)]
        public float inputBufferSeconds = 0.14f;

        [Tooltip("Ratio minimal de la largeur d'écran pour déclencher un swipe (ex. 0.06 ≈ 65 px sur 1080p).")]
        [Range(0.02f, 0.2f)]
        public float swipeMinScreenWidthRatio = 0.06f;

        [Tooltip("Seuil plancher en pixels si la largeur d'écran est indisponible ou très faible.")]
        [Min(16f)]
        public float swipeMinPixelsFallback = 48f;

        /// <summary>
        /// Gravité négative calculée cinématiquement à partir de jumpHeight et timeToApex.
        /// </summary>
        public float Gravity => -(2f * jumpHeight) / (timeToApex * timeToApex);

        /// <summary>
        /// Vitesse initiale de saut calculée à partir de jumpHeight et timeToApex.
        /// </summary>
        public float JumpVelocity => (2f * jumpHeight) / timeToApex;

        /// <summary>
        /// Distance minimale de swipe recalculée selon la résolution réelle du téléphone.
        /// </summary>
        public float ResolveSwipeMinPixels()
        {
            float scaled = Screen.width * swipeMinScreenWidthRatio;
            return Mathf.Max(swipeMinPixelsFallback, scaled);
        }
    }
}
