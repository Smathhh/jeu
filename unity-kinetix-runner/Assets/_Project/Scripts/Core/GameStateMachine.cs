using System;
using System.Collections.Generic;

namespace KinetixDash.Core
{
    /// <summary>
    /// Contrat minimal d'un état de la machine à états globale.
    /// </summary>
    public interface IGameState
    {
        GameStateId Id { get; }
        void Enter();
        void Tick(float deltaTime);
        void Exit();
    }

    /// <summary>
    /// Machine à états globale (sans MonoBehaviour singleton).
    /// Pilote les transitions entre Menu, Playing, Paused et GameOver
    /// et publie GameStateChangedEvent sur l'EventBus.
    /// </summary>
    public sealed class GameStateMachine
    {
        private readonly Dictionary<GameStateId, IGameState> _states = new Dictionary<GameStateId, IGameState>(8);
        private IGameState _currentState;

        public GameStateId CurrentStateId => _currentState != null ? _currentState.Id : GameStateId.Menu;
        public IGameState CurrentState => _currentState;

        public void RegisterState(IGameState state)
        {
            if (state == null)
            {
                throw new ArgumentNullException(nameof(state));
            }

            _states[state.Id] = state;
        }

        public void ChangeState(GameStateId nextStateId)
        {
            if (!_states.TryGetValue(nextStateId, out IGameState nextState))
            {
                throw new InvalidOperationException($"[GameStateMachine] État non enregistré : {nextStateId}");
            }

            if (_currentState != null && _currentState.Id == nextStateId)
            {
                return;
            }

            GameStateId previousId = _currentState != null ? _currentState.Id : nextStateId;
            _currentState?.Exit();
            _currentState = nextState;
            _currentState.Enter();

            EventBus.Publish(new GameStateChangedEvent(previousId, nextStateId));
        }

        public void Tick(float deltaTime)
        {
            _currentState?.Tick(deltaTime);
        }
    }

    /// <summary>
    /// État d'attente au lancement (Menu / prêt à démarrer la course en Phase 1).
    /// </summary>
    public sealed class MenuState : IGameState
    {
        public GameStateId Id => GameStateId.Menu;

        private readonly Action _onEnter;
        private readonly Action _onExit;

        public MenuState(Action onEnter = null, Action onExit = null)
        {
            _onEnter = onEnter;
            _onExit = onExit;
        }

        public void Enter() => _onEnter?.Invoke();
        public void Tick(float deltaTime) { }
        public void Exit() => _onExit?.Invoke();
    }

    /// <summary>
    /// État de course active : avance joueur, physique, caméra et lecture des inputs.
    /// </summary>
    public sealed class PlayingState : IGameState
    {
        public GameStateId Id => GameStateId.Playing;

        private readonly Action _onEnter;
        private readonly Action<float> _onTick;
        private readonly Action _onExit;

        public PlayingState(Action onEnter = null, Action<float> onTick = null, Action onExit = null)
        {
            _onEnter = onEnter;
            _onTick = onTick;
            _onExit = onExit;
        }

        public void Enter() => _onEnter?.Invoke();
        public void Tick(float deltaTime) => _onTick?.Invoke(deltaTime);
        public void Exit() => _onExit?.Invoke();
    }

    /// <summary>
    /// État de pause : fige la simulation sans détruire la progression courante.
    /// </summary>
    public sealed class PausedState : IGameState
    {
        public GameStateId Id => GameStateId.Paused;

        private readonly Action _onEnter;
        private readonly Action _onExit;

        public PausedState(Action onEnter = null, Action onExit = null)
        {
            _onEnter = onEnter;
            _onExit = onExit;
        }

        public void Enter() => _onEnter?.Invoke();
        public void Tick(float deltaTime) { }
        public void Exit() => _onExit?.Invoke();
    }

    /// <summary>
    /// État de fin de course après collision fatale ou double trébuchement.
    /// </summary>
    public sealed class GameOverState : IGameState
    {
        public GameStateId Id => GameStateId.GameOver;

        private readonly Action _onEnter;
        private readonly Action _onExit;

        public GameOverState(Action onEnter = null, Action onExit = null)
        {
            _onEnter = onEnter;
            _onExit = onExit;
        }

        public void Enter() => _onEnter?.Invoke();
        public void Tick(float deltaTime) { }
        public void Exit() => _onExit?.Invoke();
    }
}
