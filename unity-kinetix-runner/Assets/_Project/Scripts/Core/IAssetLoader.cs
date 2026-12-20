using System;
using UnityEngine;

namespace KinetixDash.Core
{
    /// <summary>
    /// Abstraction de chargement asynchrone pour découpler le jeu des Addressables.
    /// Permet de basculer sans modifier Gameplay entre le fallback Resources et
    /// AddressablesAssetLoader (dès que com.unity.addressables est installé).
    /// </summary>
    public interface IAssetLoader
    {
        void LoadAssetAsync<T>(string key, Action<T> onLoaded) where T : UnityEngine.Object;
        void Release(UnityEngine.Object asset);
    }

    /// <summary>
    /// Implémentation de secours utilisant Resources tant que le package Addressables
    /// n'est pas encore installé dans le projet Unity.
    /// </summary>
    public sealed class ResourcesFallbackAssetLoader : IAssetLoader
    {
        public void LoadAssetAsync<T>(string key, Action<T> onLoaded) where T : UnityEngine.Object
        {
            if (string.IsNullOrEmpty(key))
            {
                onLoaded?.Invoke(null);
                return;
            }

            ResourceRequest request = Resources.LoadAsync<T>(key);
            request.completed += _ =>
            {
                T asset = request.asset as T;
                if (asset == null)
                {
                    Debug.LogWarning($"[KinetixDash] Asset introuvable via Resources fallback : {key}");
                }

                onLoaded?.Invoke(asset);
            };
        }

        public void Release(UnityEngine.Object asset)
        {
            if (asset == null)
            {
                return;
            }

            if (!(asset is GameObject) && !(asset is Component))
            {
                Resources.UnloadAsset(asset);
            }
        }
    }
}
