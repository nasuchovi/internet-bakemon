using System.Collections.Generic;
using System.IO;
using System.Linq;
using UnityEditor;
using UnityEngine;

namespace BodyScaleFit
{
    internal static class PresetStore
    {
        public const string Folder = "Assets/BodyScaleFit/Presets";
        public static readonly string[] DefaultBodies = { "彼方", "悠莉", "はるか" };

        public static List<BodyScalePreset> LoadAll()
        {
            var list = AssetDatabase.FindAssets("t:" + nameof(BodyScalePreset))
                .Select(g => AssetDatabase.LoadAssetAtPath<BodyScalePreset>(AssetDatabase.GUIDToAssetPath(g)))
                .Where(p => p != null)
                .ToList();
            // 彼方・悠莉・はるか を先に、そのほかは名前順
            return list
                .OrderBy(p => { int i = System.Array.IndexOf(DefaultBodies, p.DisplayName); return i < 0 ? int.MaxValue : i; })
                .ThenBy(p => p.DisplayName, System.StringComparer.Ordinal)
                .ToList();
        }

        /// <summary>アバター（シーン上でも Project の prefab でもよい）の Armature からプリセットを作る／上書きする。</summary>
        public static BodyScalePreset Capture(string bodyName, GameObject source, BodyScalePreset existing, out string message)
        {
            var armature = ArmatureUtil.FindAvatarArmature(source);
            if (armature == null)
            {
                message = $"{source.name} の Armature（Hips）が見つかりません";
                return null;
            }
            var map = BoneMap.Build(armature);
            var bones = map.Entries.Select(kv => new BodyScalePreset.BoneData
            {
                name = kv.Key,
                localPosition = kv.Value.localPosition,
                localScale = kv.Value.localScale,
            }).ToList();

            var preset = existing;
            if (preset == null)
            {
                EnsureFolder(Folder);
                preset = ScriptableObject.CreateInstance<BodyScalePreset>();
                preset.bodyName = bodyName;
                preset.bones = bones;
                var path = AssetDatabase.GenerateUniqueAssetPath($"{Folder}/{SafeFileName(bodyName)}.asset");
                AssetDatabase.CreateAsset(preset, path);
            }
            else
            {
                Undo.RecordObject(preset, "素体プリセットの取り込み");
                preset.bodyName = bodyName;
                preset.bones = bones;
                preset.InvalidateCache();
                EditorUtility.SetDirty(preset);
            }
            AssetDatabase.SaveAssets();

            message = $"「{bodyName}」を {source.name} から取り込みました（ボーン {bones.Count} 本）";
            if (map.Duplicates.Count > 0)
                message += $"。同じ名前のボーンが {map.Duplicates.Count} 個あり、浅い方を使いました";
            if (ScaleFitter.FindRecord(source) != null || HasScaleAdjuster(armature))
                message += "。※ Scale Adjuster などが付いています。改変していない元の prefab から取り込むのがおすすめです";
            return preset;
        }

        static bool HasScaleAdjuster(Transform armature)
        {
            var type = ArmatureUtil.ScaleAdjusterType;
            return type != null && armature.GetComponentsInChildren(type, true).Length > 0;
        }

        static void EnsureFolder(string path)
        {
            if (AssetDatabase.IsValidFolder(path)) return;
            var parent = Path.GetDirectoryName(path)?.Replace('\\', '/');
            if (!string.IsNullOrEmpty(parent)) EnsureFolder(parent);
            AssetDatabase.CreateFolder(parent, Path.GetFileName(path));
        }

        static string SafeFileName(string name)
        {
            foreach (var c in Path.GetInvalidFileNameChars()) name = name.Replace(c, '_');
            return string.IsNullOrWhiteSpace(name) ? "Body" : name;
        }
    }
}
