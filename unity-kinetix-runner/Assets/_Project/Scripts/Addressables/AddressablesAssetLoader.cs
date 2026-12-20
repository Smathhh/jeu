using System;
using System.Collections.Generic;
using KinetixDash.Core;
using UnityEngine;
using UnityEngine.AddressableAssets;
using UnityEngine.ResourceManagement.AsyncOperations;

namespace KinetixDash.Addressables
{
    /// <summary>
    /// Implémentation Addressables de IAssetLoader.
    /// Compilée automatiquement dès que com.unity.addressables >= 1.0.0 est installé
    /// (contrainte KINETIX_ADDRESSABLES définie dans KinetixDash.Addressables.asmdef).
    /// Suit les handles actifs pour garantir la libération mémoire sur mobile.
    /// </summary>
    public sealed class AddressablesAssetLoader : IAssetLoader
    {
        private readonly Dictionary<UnityEngine.Object, AsyncOperationHandle> _activeHandles =
            new Dictionary<UnityEngine.Object, AsyncOperationHandle>(32);

        public void LoadAssetAsync<T>(string key, Action<T> onLoaded) where T : UnityEngine.Object
        {
            if (string.IsNullOrEmpty(key))
            {
                onLoaded?.Invoke(null);
                return;
            }

            AsyncOperationHandle<T> handle = UnityEngine.AddressableAssets.Addressables.LoadAssetAsync<T>(key);
            handle.Completed += op =>
            {
                if (op.Status == AsyncOperationStatus.Succeeded && op.Result != null)
                {
                    _activeHandles[op.Result] = op;
                    onLoaded?.Invoke(op.Result);
                }
                else
                {
                    Debug.LogError($"[KinetixDash] Échec du chargement Addressables : {key} ({op.OperationException?.Message})");
                    if (op.IsValid())
                    {
                        UnityEngine.AddressableAssets.Addressables.Release(op);
                    }

                    onLoaded?.Invoke(null);
                }
            };
        }

        public void Release(UnityEngine.Object asset)
        {
            if (asset == null)
            {
                return;
            }

            if (_activeHandles.TryGetValue(asset, out AsyncOperationHandle handle))
            {
                _activeHandles.Remove(asset);
                if (handle.IsValid())
                {
                    UnityEngine.AddressableAssets.Addressables.Release(handle);
                }
            }
            else
            {
                UnityEngine.AddressableAssets.Addressables.Release(asset);
            }
        }

        public void ReleaseAll()
        {
            foreach (KeyValuePair<UnityEngine.Object, AsyncOperationHandle> pair in _activeHandles)
            {
                if (pair.Value.IsValid())
                {
                    UnityEngine.AddressableAssets.Addressables.Release(pair.Value);
                }
            }

            _activeHandles.Clear();
        }
    }
}
