using System;
using System.Collections.Generic;

namespace KinetixDash.Core
{
    /// <summary>
    /// Registre de services léger (sans singleton MonoBehaviour).
    /// Permet au point de composition (GameBootstrap) d'exposer les services
    /// clés avec une recherche O(1) et sans allocation lors des appels.
    /// </summary>
    public static class ServiceLocator
    {
        private static readonly Dictionary<Type, object> Services = new Dictionary<Type, object>(16);

        /// <summary>
        /// Enregistre ou remplace une instance de service pour le type T.
        /// </summary>
        public static void Register<T>(T service) where T : class
        {
            if (service == null)
            {
                throw new ArgumentNullException(nameof(service), $"[ServiceLocator] Impossible d'enregistrer null pour {typeof(T).Name}.");
            }

            Services[typeof(T)] = service;
        }

        /// <summary>
        /// Retire le service enregistré pour le type T (utile lors de la destruction de scène).
        /// </summary>
        public static void Unregister<T>() where T : class
        {
            Services.Remove(typeof(T));
        }

        /// <summary>
        /// Retire le service seulement si l'instance correspond à celle enregistrée.
        /// </summary>
        public static void Unregister<T>(T service) where T : class
        {
            Type key = typeof(T);
            if (Services.TryGetValue(key, out object existing) && ReferenceEquals(existing, service))
            {
                Services.Remove(key);
            }
        }

        /// <summary>
        /// Retourne le service enregistré pour T, ou lève une exception explicite.
        /// </summary>
        public static T Get<T>() where T : class
        {
            if (Services.TryGetValue(typeof(T), out object existing))
            {
                return (T)existing;
            }

            throw new InvalidOperationException($"[ServiceLocator] Service introuvable pour le type {typeof(T).Name}.");
        }

        /// <summary>
        /// Tente de récupérer le service T sans lever d'exception.
        /// </summary>
        public static bool TryGet<T>(out T service) where T : class
        {
            if (Services.TryGetValue(typeof(T), out object existing))
            {
                service = (T)existing;
                return true;
            }

            service = null;
            return false;
        }

        /// <summary>
        /// Vide entièrement le registre (à appeler lors du rechargement de domaine / tests).
        /// </summary>
        public static void Clear()
        {
            Services.Clear();
        }
    }
}
