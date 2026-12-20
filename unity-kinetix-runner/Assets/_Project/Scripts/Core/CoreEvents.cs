using UnityEngine;

namespace KinetixDash.Core
{
    /// <summary>
    /// Identifiants des états globaux du jeu (Phase 1).
    /// </summary>
    public enum GameStateId
    {
        Menu = 0,
        Playing = 1,
        Paused = 2,
        GameOver = 3
    }

    /// <summary>
    /// Les 3 voies du runner. Les valeurs (-1, 0, +1) servent directement de multiplicateur de position X.
    /// </summary>
    public enum Lane
    {
        Left = -1,
        Center = 0,
        Right = 1
    }

    /// <summary>
    /// Catégories d'obstacles utilisées par la détection de collision de la Phase 1.
    /// </summary>
    public enum ObstacleKind
    {
        FullBlock = 0,
        LowBarrier = 1,
        HighGate = 2,
        SurfableTop = 3
    }

    /// <summary>
    /// Paliers de qualité graphique adaptative (cible mobile Android / iOS).
    /// </summary>
    public enum QualityTier
    {
        Low = 0,
        Medium = 1,
        High = 2
    }

    public readonly struct GameStateChangedEvent : IGameEvent
    {
        public readonly GameStateId PreviousState;
        public readonly GameStateId NewState;

        public GameStateChangedEvent(GameStateId previousState, GameStateId newState)
        {
            PreviousState = previousState;
            NewState = newState;
        }
    }

    public readonly struct LaneChangedEvent : IGameEvent
    {
        public readonly Lane PreviousLane;
        public readonly Lane NewLane;

        public LaneChangedEvent(Lane previousLane, Lane newLane)
        {
            PreviousLane = previousLane;
            NewLane = newLane;
        }
    }

    public readonly struct PlayerJumpedEvent : IGameEvent
    {
        public readonly Vector3 Position;

        public PlayerJumpedEvent(Vector3 position)
        {
            Position = position;
        }
    }

    public readonly struct PlayerRolledEvent : IGameEvent
    {
        public readonly Vector3 Position;
        public readonly bool FromDive;

        public PlayerRolledEvent(Vector3 position, bool fromDive)
        {
            Position = position;
            FromDive = fromDive;
        }
    }

    public readonly struct PlayerDivedEvent : IGameEvent
    {
        public readonly Vector3 Position;

        public PlayerDivedEvent(Vector3 position)
        {
            Position = position;
        }
    }

    public readonly struct PlayerStumbledEvent : IGameEvent
    {
        public readonly int StumbleCount;
        public readonly Vector3 HitPoint;
        public readonly ObstacleKind ObstacleKind;

        public PlayerStumbledEvent(int stumbleCount, Vector3 hitPoint, ObstacleKind obstacleKind)
        {
            StumbleCount = stumbleCount;
            HitPoint = hitPoint;
            ObstacleKind = obstacleKind;
        }
    }

    public readonly struct PlayerCrashedEvent : IGameEvent
    {
        public readonly Vector3 HitPoint;
        public readonly ObstacleKind ObstacleKind;
        public readonly bool FromDoubleStumble;

        public PlayerCrashedEvent(Vector3 hitPoint, ObstacleKind obstacleKind, bool fromDoubleStumble)
        {
            HitPoint = hitPoint;
            ObstacleKind = obstacleKind;
            FromDoubleStumble = fromDoubleStumble;
        }
    }

    public readonly struct StartRunRequestedEvent : IGameEvent
    {
    }

    public readonly struct PauseRequestedEvent : IGameEvent
    {
    }

    public readonly struct ResumeRequestedEvent : IGameEvent
    {
    }

    public readonly struct RestartRequestedEvent : IGameEvent
    {
    }

    public readonly struct AppPausedEvent : IGameEvent
    {
        public readonly bool IsPaused;

        public AppPausedEvent(bool isPaused)
        {
            IsPaused = isPaused;
        }
    }

    public readonly struct AppFocusChangedEvent : IGameEvent
    {
        public readonly bool HasFocus;

        public AppFocusChangedEvent(bool hasFocus)
        {
            HasFocus = hasFocus;
        }
    }

    public readonly struct QualityTierChangedEvent : IGameEvent
    {
        public readonly QualityTier PreviousTier;
        public readonly QualityTier NewTier;
        public readonly bool IsAutomatic;

        public QualityTierChangedEvent(QualityTier previousTier, QualityTier newTier, bool isAutomatic)
        {
            PreviousTier = previousTier;
            NewTier = newTier;
            IsAutomatic = isAutomatic;
        }
    }
}
