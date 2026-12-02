using System;
using System.Collections.Generic;
using UnityEngine;

namespace BodyScaleFit
{
    /// <summary>
    /// 素体（彼方・悠莉・はるか など）ごとのボーンの値。
    /// 改変していない元のアバターから「取り込む」で作る。
    /// </summary>
    public class BodyScalePreset : ScriptableObject
    {
        [Tooltip("素体の名前（ボタンに出る名前）")]
        public string bodyName = "";

        [Tooltip("取り込んだボーン。名前は Armature 以下のオブジェクト名。Armature 自身は <Armature>")]
        public List<BoneData> bones = new List<BoneData>();

        [Serializable]
        public class BoneData
        {
            public string name;
            public Vector3 localPosition;
            public Vector3 localScale = Vector3.one;
        }

        [NonSerialized] Dictionary<string, BoneData> _exact;
        [NonSerialized] Dictionary<string, BoneData> _loose;

        public string DisplayName => string.IsNullOrEmpty(bodyName) ? name : bodyName;

        void OnValidate() => InvalidateCache();

        public void InvalidateCache()
        {
            _exact = null;
            _loose = null;
        }

        void BuildCache()
        {
            _exact = new Dictionary<string, BoneData>();
            _loose = new Dictionary<string, BoneData>();
            foreach (var b in bones)
            {
                if (b == null || string.IsNullOrEmpty(b.name)) continue;
                if (!_exact.ContainsKey(b.name)) _exact.Add(b.name, b);
                var loose = BoneMap.Loose(b.name);
                if (!_loose.ContainsKey(loose)) _loose.Add(loose, b);
            }
        }

        public bool TryGet(string key, out BoneData data)
        {
            if (_exact == null) BuildCache();
            if (_exact.TryGetValue(key, out data)) return true;
            return _loose.TryGetValue(BoneMap.Loose(key), out data);
        }
    }
}
