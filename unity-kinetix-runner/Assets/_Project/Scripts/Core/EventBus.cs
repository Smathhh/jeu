using System;
using System.Collections.Generic;

namespace KinetixDash.Core
{
    /// <summary>
    /// Interface marqueur pour tous les événements transitant sur l'EventBus.
    /// Les événements doivent être des structs (readonly struct) pour éviter toute allocation.
    /// </summary>
    public interface IGameEvent
    {
    }

    /// <summary>
    /// Bus d'événements statique fortement typé.
    /// Chaque type T possède son propre slot générique (zéro boxing, zéro lookup dictionnaire,
    /// zéro allocation lors de Publish).
    /// </summary>
    public static class EventBus
    {
        private static readonly List<Action> ResetCallbacks = new List<Action>(16);

        private static class Channel<T> where T : struct, IGameEvent
        {
            private static bool _registered;
            private static Action<T> _listeners;

            public static void Subscribe(Action<T> handler)
            {
                if (handler == null)
                {
                    return;
                }

                if (!_registered)
                {
                    _registered = true;
                    ResetCallbacks.Add(ClearChannel);
                }

                _listeners += handler;
            }

            public static void Unsubscribe(Action<T> handler)
            {
                if (handler == null)
                {
                    return;
                }

                _listeners -= handler;
            }

            public static void Publish(in T gameEvent)
            {
                Action<T> snapshot = _listeners;
                snapshot?.Invoke(gameEvent);
            }

            public static void ClearChannel()
            {
                _listeners = null;
            }
        }

        /// <summary>
        /// Abonne un écouteur à l'événement de type T.
        /// </summary>
        public static void Subscribe<T>(Action<T> handler) where T : struct, IGameEvent
        {
            Channel<T>.Subscribe(handler);
        }

        /// <summary>
        /// Désabonne un écouteur de l'événement de type T.
        /// </summary>
        public static void Unsubscribe<T>(Action<T> handler) where T : struct, IGameEvent
        {
            Channel<T>.Unsubscribe(handler);
        }

        /// <summary>
        /// Publie un événement de type T à tous les abonnés, sans allocation mémoire.
        /// </summary>
        public static void Publish<T>(in T gameEvent) where T : struct, IGameEvent
        {
            Channel<T>.Publish(in gameEvent);
        }

        /// <summary>
        /// Supprime tous les abonnements enregistrés sur tous les canaux.
        /// </summary>
        public static void Clear()
        {
            int count = ResetCallbacks.Count;
            for (int i = 0; i < count; i++)
            {
                ResetCallbacks[i]?.Invoke();
            }
        }
    }
}
