using UnityEngine;
using AtlasRush.Core;

namespace AtlasRush.Characters
{
    /// <summary>
    /// Pont propre vers l'Animator Controller (compatible clips Mixamo Humanoid) :
    /// paramètres hashés à l'avance (0 alloc string en Update) + synchro automatique FaceController.
    /// </summary>
    public class CharacterAnimatorBridge : MonoBehaviour
    {
        [SerializeField] private Animator animator;
        [SerializeField] private FaceController faceController;

        private static readonly int SpeedHash = Animator.StringToHash("Speed");
        private static readonly int GroundedHash = Animator.StringToHash("Grounded");
        private static readonly int JumpHash = Animator.StringToHash("Jump");
        private static readonly int RollHash = Animator.StringToHash("Roll");
        private static readonly int StrafeLeftHash = Animator.StringToHash("StrafeLeft");
        private static readonly int StrafeRightHash = Animator.StringToHash("StrafeRight");
        private static readonly int CrashHash = Animator.StringToHash("Crash");
        private static readonly int IdleMenuHash = Animator.StringToHash("IdleMenu");
        private static readonly int VictoryHash = Animator.StringToHash("Victory");

        public FaceController Face => faceController;

        public void Configure(Animator anim, FaceController face)
        {
            animator = anim;
            faceController = face;
        }

        private void Awake()
        {
            if (animator == null) animator = GetComponentInChildren<Animator>();
            if (faceController == null) faceController = GetComponentInChildren<FaceController>();
        }

        private bool HasController => animator != null && animator.runtimeAnimatorController != null;

        public void PlayIdleMenu()
        {
            if (HasController)
            {
                animator.SetFloat(SpeedHash, 0f);
                animator.SetTrigger(IdleMenuHash);
            }
            if (faceController != null) faceController.SetExpression(FaceExpression.Happy);
        }

        public void SetRunning(float normalizedSpeed, bool grounded)
        {
            if (HasController)
            {
                animator.SetFloat(SpeedHash, normalizedSpeed);
                animator.SetBool(GroundedHash, grounded);
            }
            if (faceController != null)
            {
                faceController.SetExpression(normalizedSpeed > 0.7f ? FaceExpression.Focused : FaceExpression.Neutral);
            }
        }

        public void TriggerJump()
        {
            if (HasController) animator.SetTrigger(JumpHash);
            if (faceController != null) faceController.SetExpression(FaceExpression.Happy);
        }

        public void TriggerRoll()
        {
            if (HasController) animator.SetTrigger(RollHash);
            if (faceController != null) faceController.SetExpression(FaceExpression.Focused);
        }

        public void TriggerStrafe(Lane targetLane, int delta)
        {
            if (HasController)
            {
                animator.SetTrigger(delta < 0 ? StrafeLeftHash : StrafeRightHash);
            }
            if (faceController != null) faceController.LookAt(targetLane);
        }

        public void TriggerCrash()
        {
            if (HasController) animator.SetTrigger(CrashHash);
            if (faceController != null) faceController.SetExpression(FaceExpression.CrashKO);
        }

        public void TriggerVictory()
        {
            if (HasController) animator.SetTrigger(VictoryHash);
            if (faceController != null) faceController.SetExpression(FaceExpression.Victory);
        }
    }
}
