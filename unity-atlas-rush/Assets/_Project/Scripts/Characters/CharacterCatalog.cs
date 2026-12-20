using System.Collections.Generic;
using UnityEngine;

namespace AtlasRush.Characters
{
    /// <summary>
    /// Catalogue central de tous les personnages du jeu avec lookup O(1) en mémoire.
    /// </summary>
    [CreateAssetMenu(fileName = "CharacterCatalog", menuName = "Atlas Rush/Character Catalog")]
    public class CharacterCatalog : ScriptableObject
    {
        public List<CharacterData> characters = new List<CharacterData>();

        private Dictionary<string, CharacterData> _lookup;

        public void RebuildLookup()
        {
            _lookup = new Dictionary<string, CharacterData>(characters.Count);
            for (int i = 0; i < characters.Count; i++)
            {
                CharacterData c = characters[i];
                if (c != null && !string.IsNullOrEmpty(c.id))
                {
                    _lookup[c.id] = c;
                }
            }
        }

        public CharacterData GetById(string id)
        {
            if (_lookup == null || _lookup.Count != characters.Count) RebuildLookup();
            if (!string.IsNullOrEmpty(id) && _lookup.TryGetValue(id, out CharacterData found))
            {
                return found;
            }
            return characters.Count > 0 ? characters[0] : null;
        }
    }
}
