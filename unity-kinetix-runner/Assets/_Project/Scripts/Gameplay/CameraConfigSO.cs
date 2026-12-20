using UnityEngine;

namespace KinetixDash.Gameplay
{
    /// <summary>
    /// Configuration data-driven de la caméra suiveuse 3e personne (portrait 1080x1920).
    /// </summary>
    [CreateAssetMenu(fileName = "CameraConfig", menuName = "Kinetix Dash/Configs/Camera Config")]
    public sealed class CameraConfigSO : ScriptableObject
    {
        [Header("Positionnement & Visée")]
        [Tooltip("Décalage de base de la caméra derrière et au-dessus du joueur.")]
        public Vector3 offset = new Vector3(0f, 5.4f, -8.8f);

        [Tooltip("Décalage du point de visée devant le joueur.")]
        public Vector3 lookAtOffset = new Vector3(0f, 1.8f, 9f);

        [Header("Suivi fluide")]
        [Tooltip("Vitesse de lissage horizontal (axe X).")]
        [Min(0.5f)]
        public float followLerpX = 8.5f;

        [Tooltip("Vitesse de lissage vertical (axe Y). Plus faible que X pour amortir les petits sauts.")]
        [Min(0.5f)]
        public float followLerpY = 4.2f;

        [Tooltip("Part du déplacement latéral du joueur suivie par la caméra (0.5 = suivi partiel confortable).")]
        [Range(0f, 1f)]
        public float laneFollowRatio = 0.58f;

        [Tooltip("Vitesse d'orientation douce vers le point de visée.")]
        [Min(1f)]
        public float rotationLerp = 12f;

        [Header("Champ de vision (FOV dynamique)")]
        [Tooltip("FOV vertical de base (adapté au format portrait mobile).")]
        [Range(40f, 80f)]
        public float baseFov = 58f;

        [Tooltip("FOV vertical maximal à pleine vitesse.")]
        [Range(45f, 95f)]
        public float maxFov = 70f;

        [Tooltip("Vitesse de transition du FOV.")]
        [Min(0.5f)]
        public float fovLerp = 4f;

        [Header("Secousses d'impact")]
        [Tooltip("Amplitude de la secousse lors d'un trébuchement.")]
        [Min(0f)]
        public float stumbleShakeIntensity = 0.22f;

        [Tooltip("Durée de la secousse lors d'un trébuchement (secondes).")]
        [Min(0f)]
        public float stumbleShakeDuration = 0.22f;

        [Tooltip("Amplitude de la secousse lors d'un crash fatal.")]
        [Min(0f)]
        public float crashShakeIntensity = 0.55f;

        [Tooltip("Durée de la secousse lors d'un crash fatal (secondes).")]
        [Min(0f)]
        public float crashShakeDuration = 0.45f;
    }
}
