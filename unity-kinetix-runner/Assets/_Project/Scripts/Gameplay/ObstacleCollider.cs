using KinetixDash.Core;
using UnityEngine;

namespace KinetixDash.Gameplay
{
    /// <summary>
    /// Descripteur léger placé sur chaque collider d'obstacle pour qualifier
    /// instantanément son comportement (FullBlock, LowBarrier, HighGate, SurfableTop).
    /// </summary>
    [RequireComponent(typeof(Collider))]
    public sealed class ObstacleCollider : MonoBehaviour
    {
        [SerializeField] private ObstacleKind _kind = ObstacleKind.FullBlock;
        [Tooltip("Décalage optionnel appliqué au sommet du collider pour les surfaces praticables.")]
        [SerializeField] private float _topSurfaceOffset;

        private Collider _cachedCollider;

        public ObstacleKind Kind => _kind;

        /// <summary>
        /// Altitude mondiale (Y) du dessus de l'obstacle, mise en cache sans GetComponent à chaque collision.
        /// </summary>
        public float TopY
        {
            get
            {
                if (_cachedCollider == null)
                {
                    _cachedCollider = GetComponent<Collider>();
                }

                return _cachedCollider != null
                    ? _cachedCollider.bounds.max.y + _topSurfaceOffset
                    : transform.position.y + _topSurfaceOffset;
            }
        }

        private void Awake()
        {
            _cachedCollider = GetComponent<Collider>();
        }

        public void Configure(ObstacleKind kind, float topSurfaceOffset = 0f)
        {
            _kind = kind;
            _topSurfaceOffset = topSurfaceOffset;
            if (_cachedCollider == null)
            {
                _cachedCollider = GetComponent<Collider>();
            }
        }
    }
}
