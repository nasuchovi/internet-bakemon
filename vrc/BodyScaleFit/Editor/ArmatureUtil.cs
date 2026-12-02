using System;
using System.Collections.Generic;
using System.Reflection;
using System.Text.RegularExpressions;
using UnityEditor;
using UnityEngine;

namespace BodyScaleFit
{
    /// <summary>
    /// Armature 以下のボーンを「名前」で引けるようにしたもの。
    /// Armature 自身は <see cref="RootKey"/> で引く（衣装とアバターで Armature の名前が違っても対応させるため）。
    /// </summary>
    internal sealed class BoneMap
    {
        public const string RootKey = "<Armature>";

        public readonly Transform Root;
        readonly List<KeyValuePair<string, Transform>> _entries = new List<KeyValuePair<string, Transform>>();
        readonly Dictionary<string, Transform> _exact = new Dictionary<string, Transform>();
        readonly Dictionary<string, Transform> _loose = new Dictionary<string, Transform>();
        readonly Dictionary<Transform, string> _keys = new Dictionary<Transform, string>();
        public readonly List<string> Duplicates = new List<string>();

        BoneMap(Transform root) { Root = root; }

        public IReadOnlyList<KeyValuePair<string, Transform>> Entries => _entries;
        public int Count => _entries.Count;

        static readonly Regex TrailingNumber = new Regex(@"(\.\d+|\s*\(\d+\))$");

        /// <summary>ゆるい比較用の名前（大文字小文字・末尾の .001 や (1) を無視）。</summary>
        public static string Loose(string name)
        {
            if (name == null) return "";
            return TrailingNumber.Replace(name.Trim(), "").ToLowerInvariant();
        }

        public static string Strip(string name, string prefix, string suffix)
        {
            if (!string.IsNullOrEmpty(prefix) && name.StartsWith(prefix, StringComparison.Ordinal) && name.Length > prefix.Length)
                name = name.Substring(prefix.Length);
            if (!string.IsNullOrEmpty(suffix) && name.EndsWith(suffix, StringComparison.Ordinal) && name.Length > suffix.Length)
                name = name.Substring(0, name.Length - suffix.Length);
            return name;
        }

        public static BoneMap Build(Transform armatureRoot, string prefix = "", string suffix = "")
        {
            var map = new BoneMap(armatureRoot);
            map.Add(RootKey, armatureRoot);
            foreach (var t in armatureRoot.GetComponentsInChildren<Transform>(true))
            {
                if (t == armatureRoot || IsIgnored(t, armatureRoot)) continue;
                map.Add(Strip(t.name, prefix, suffix), t);
            }
            return map;
        }

        /// <summary>EditorOnly のもの（このツールの記録など）はボーンとして扱わない。</summary>
        static bool IsIgnored(Transform t, Transform root)
        {
            for (var p = t; p != null && p != root; p = p.parent)
            {
                if (p.CompareTag("EditorOnly")) return true;
                if (p.GetComponent<BodyScaleFitRecord>() != null) return true;
            }
            return false;
        }

        void Add(string key, Transform t)
        {
            // GetComponentsInChildren は親から順に返すので、同じ名前があれば浅い方（本体の骨）が残る
            if (_exact.ContainsKey(key))
            {
                Duplicates.Add(key);
                return;
            }
            _exact.Add(key, t);
            _entries.Add(new KeyValuePair<string, Transform>(key, t));
            _keys[t] = key;
            var loose = Loose(key);
            if (!_loose.ContainsKey(loose)) _loose.Add(loose, t);
        }

        public Transform Find(string key)
        {
            if (key == null) return null;
            if (_exact.TryGetValue(key, out var t)) return t;
            return _loose.TryGetValue(Loose(key), out t) ? t : null;
        }

        public string KeyOf(Transform t) => t != null && _keys.TryGetValue(t, out var k) ? k : null;
    }

    internal static class ArmatureUtil
    {
        const string MergeArmatureTypeName = "nadena.dev.modular_avatar.core.ModularAvatarMergeArmature";
        const string ScaleAdjusterTypeName = "nadena.dev.modular_avatar.core.ModularAvatarScaleAdjuster";

        static bool _resolved;
        static Type _mergeArmature;
        static Type _scaleAdjuster;

        static void Resolve()
        {
            if (_resolved) return;
            _resolved = true;
            // Modular Avatar が入っていないプロジェクトでもコンパイルできるよう、型は名前で探す
            foreach (var t in TypeCache.GetTypesDerivedFrom<MonoBehaviour>())
            {
                if (t.FullName == MergeArmatureTypeName) _mergeArmature = t;
                else if (t.FullName == ScaleAdjusterTypeName) _scaleAdjuster = t;
            }
        }

        public static Type MergeArmatureType { get { Resolve(); return _mergeArmature; } }
        public static Type ScaleAdjusterType { get { Resolve(); return _scaleAdjuster; } }

        // ---- MA Scale Adjuster ----

        public static Vector3 GetAdjusterScale(Component c)
        {
            var so = new SerializedObject(c);
            var p = so.FindProperty("m_Scale");
            if (p != null && p.propertyType == SerializedPropertyType.Vector3) return p.vector3Value;
            var prop = c.GetType().GetProperty("Scale", BindingFlags.Public | BindingFlags.Instance);
            if (prop != null && prop.PropertyType == typeof(Vector3)) return (Vector3)prop.GetValue(c);
            return Vector3.one;
        }

        public static void SetAdjusterScale(Component c, Vector3 scale)
        {
            var so = new SerializedObject(c);
            var p = so.FindProperty("m_Scale");
            if (p != null && p.propertyType == SerializedPropertyType.Vector3)
            {
                p.vector3Value = scale;
                so.ApplyModifiedProperties();
                return;
            }
            var prop = c.GetType().GetProperty("Scale", BindingFlags.Public | BindingFlags.Instance);
            if (prop != null && prop.CanWrite && prop.PropertyType == typeof(Vector3))
            {
                Undo.RecordObject(c, "MA Scale Adjuster");
                prop.SetValue(c, scale);
                EditorUtility.SetDirty(c);
            }
        }

        // ---- Armature を探す ----

        /// <summary>アバター（素体）の Armature。Humanoid の Hips の親を使う。</summary>
        public static Transform FindAvatarArmature(GameObject avatar)
        {
            if (avatar == null) return null;
            var hips = FindHips(avatar);
            if (hips != null)
            {
                if (hips.parent == null || hips.parent == avatar.transform) return hips;
                return hips.parent;
            }
            return FindShallowest(avatar.transform, t => t.name.Equals("Armature", StringComparison.OrdinalIgnoreCase));
        }

        public static Transform FindHips(GameObject avatar)
        {
            var animator = avatar.GetComponent<Animator>();
            if (animator != null && animator.avatar != null && animator.avatar.isHuman)
            {
                if (avatar.scene.IsValid())
                {
                    try
                    {
                        var t = animator.GetBoneTransform(HumanBodyBones.Hips);
                        if (t != null) return t;
                    }
                    catch (Exception) { /* 初期化されていない Animator では例外になることがある */ }
                }
                foreach (var hb in animator.avatar.humanDescription.human)
                {
                    if (hb.humanName != "Hips") continue;
                    var name = hb.boneName;
                    var t = FindShallowest(avatar.transform, x => x.name == name);
                    if (t != null) return t;
                }
            }
            return FindShallowest(avatar.transform, t => t.name.Equals("Hips", StringComparison.OrdinalIgnoreCase));
        }

        /// <summary>衣装の Armature と、MA Merge Armature の Prefix / Suffix。</summary>
        public static bool TryFindOutfitArmature(GameObject outfit, out Transform armature, out string prefix, out string suffix)
        {
            armature = null;
            prefix = "";
            suffix = "";
            if (outfit == null) return false;

            var mergeType = MergeArmatureType;
            if (mergeType != null)
            {
                var c = outfit.GetComponentInChildren(mergeType, true);
                if (c != null)
                {
                    armature = c.transform;
                    var so = new SerializedObject(c);
                    prefix = so.FindProperty("prefix")?.stringValue ?? "";
                    suffix = so.FindProperty("suffix")?.stringValue ?? "";
                    return true;
                }
            }

            armature = FindShallowest(outfit.transform, t => t.name.IndexOf("armature", StringComparison.OrdinalIgnoreCase) >= 0);
            if (armature != null) return true;

            var hips = FindShallowest(outfit.transform, t => t.name.IndexOf("hips", StringComparison.OrdinalIgnoreCase) >= 0);
            if (hips != null)
            {
                armature = hips.parent != null && hips.parent != outfit.transform ? hips.parent : hips;
                return true;
            }
            return false;
        }

        /// <summary>幅優先で一番浅いものを探す（衣装の中の同じ名前より、本体の骨を先に見つけるため）。</summary>
        public static Transform FindShallowest(Transform root, Func<Transform, bool> match)
        {
            var queue = new Queue<Transform>();
            queue.Enqueue(root);
            while (queue.Count > 0)
            {
                var t = queue.Dequeue();
                if (t != root && match(t)) return t;
                for (int i = 0; i < t.childCount; i++) queue.Enqueue(t.GetChild(i));
            }
            return null;
        }

        /// <summary>アバターの中にある衣装（MA Merge Armature を持つ、アバター直下のオブジェクト）を集める。</summary>
        public static List<GameObject> CollectOutfits(GameObject avatar)
        {
            var result = new List<GameObject>();
            var mergeType = MergeArmatureType;
            if (avatar == null || mergeType == null) return result;
            var avatarArmature = FindAvatarArmature(avatar);
            foreach (var c in avatar.GetComponentsInChildren(mergeType, true))
            {
                var t = c.transform;
                if (avatarArmature != null && (t == avatarArmature || t.IsChildOf(avatarArmature))) continue;
                while (t.parent != null && t.parent != avatar.transform) t = t.parent;
                if (t.parent != avatar.transform) continue;
                if (!result.Contains(t.gameObject)) result.Add(t.gameObject);
            }
            return result;
        }
    }
}
