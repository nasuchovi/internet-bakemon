using System.Collections.Generic;
using System.Globalization;
using System.Linq;
using UnityEditor;
using UnityEngine;

namespace BodyScaleFit
{
    /// <summary>着せる先のアバターの情報。</summary>
    internal sealed class AvatarInfo
    {
        public GameObject root;
        public BoneMap map;

        public static AvatarInfo Build(GameObject avatar)
        {
            if (avatar == null) return null;
            var armature = ArmatureUtil.FindAvatarArmature(avatar);
            if (armature == null) return null;
            return new AvatarInfo { root = avatar, map = BoneMap.Build(armature) };
        }
    }

    internal sealed class FitOptions
    {
        /// <summary>アバターのボーンのスケール（自分で入れた調整）を衣装の同じボーンにも写す。</summary>
        public bool copyBoneScales = true;
        /// <summary>アバターの MA Scale Adjuster を衣装の同じボーンにも付ける。</summary>
        public bool copyScaleAdjusters = true;
    }

    internal sealed class FitResult
    {
        public string outfitName;
        public string error;
        public string sourceLabel;
        public string targetLabel;
        public Vector3 rootScale;
        public int changedBones;
        public int adjusters;
        public readonly List<string> warnings = new List<string>();

        public override string ToString()
        {
            if (error != null) return $"{outfitName}: {error}";
            var s = $"{outfitName}: {sourceLabel} → {targetLabel}（Scale {F(rootScale.x)}";
            if (changedBones > 0) s += $"、ボーン {changedBones} 本";
            if (adjusters > 0) s += $"、Scale Adjuster {adjusters} 個";
            return s + "）";
        }

        static string F(float v) => v.ToString("0.####", CultureInfo.InvariantCulture);
    }

    internal static class ScaleFitter
    {
        public const string RecordObjectName = "BodyScaleFit (EditorOnly)";
        const float Eps = 1e-6f;
        
        static Vector3 Mul(Vector3 a, Vector3 b) => new Vector3(a.x * b.x, a.y * b.y, a.z * b.z);

        static bool Same(Vector3 a, Vector3 b) => (a - b).sqrMagnitude < 1e-12f;

        static string F(float v) => v.ToString("0.###", CultureInfo.InvariantCulture);

        // ---------- 記録 ----------

        public static BodyScaleFitRecord FindRecord(GameObject outfit)
        {
            if (outfit == null) return null;
            foreach (Transform child in outfit.transform)
            {
                var r = child.GetComponent<BodyScaleFitRecord>();
                if (r != null) return r;
            }
            return null;
        }

        static BodyScaleFitRecord CreateRecord(GameObject outfit, string sourceBody)
        {
            var go = new GameObject(RecordObjectName);
            go.tag = "EditorOnly";
            go.transform.SetParent(outfit.transform, false);
            var rec = go.AddComponent<BodyScaleFitRecord>();
            rec.sourceBody = sourceBody ?? "";
            rec.rootScale = outfit.transform.localScale;
            Undo.RegisterCreatedObjectUndo(go, "素体スケール変換");
            return rec;
        }

        /// <summary>まだ記録していないボーンの今の値を「元の値」として記録する。</summary>
        static void Snapshot(BodyScaleFitRecord rec, BoneMap map)
        {
            rec.bones.RemoveAll(b => b == null || b.bone == null);
            var known = new HashSet<Transform>(rec.bones.Select(b => b.bone));
            foreach (var kv in map.Entries)
            {
                if (known.Contains(kv.Value)) continue;
                rec.bones.Add(new BodyScaleFitRecord.BoneState
                {
                    bone = kv.Value,
                    localPosition = kv.Value.localPosition,
                    localScale = kv.Value.localScale,
                });
            }
        }

        // ---------- 変換 ----------

        /// <summary>
        /// 衣装を「source 用」から「target 用」に変換する。
        /// 衣装の Scale = 今の Scale ÷ 変換元の倍率 × 変換先の倍率（記録があれば最初の値から計算し直す）。
        /// アバターを渡すと、ボーンのスケールと MA Scale Adjuster も衣装の同じボーンに写す（オプション）。
        /// </summary>
        public static FitResult Apply(GameObject outfit, BodyDef source, BodyDef target, AvatarInfo avatar,
            FitOptions opt, IList<BodyDef> bodies)
        {
            var res = new FitResult
            {
                outfitName = outfit != null ? outfit.name : "(なし)",
                sourceLabel = source != null ? source.name : "?",
                targetLabel = target != null ? target.name : "?",
            };
            if (outfit == null)
            {
                res.error = "衣装がありません";
                return res;
            }
            if (source == null || target == null || source.factor <= 0 || target.factor <= 0)
            {
                res.error = "変換元と変換先を選んでください";
                return res;
            }
            if (avatar != null && (outfit == avatar.root || avatar.map.Root.IsChildOf(outfit.transform)))
            {
                res.error = "アバター本体は衣装の欄に入れないでください";
                return res;
            }
            var existing = FindRecord(outfit);
            if (existing != null && !string.IsNullOrEmpty(existing.appliedTarget) && existing.appliedTarget != source.name)
            {
                res.error = $"この衣装は今「{existing.appliedTarget}」用になっています。変換元を「{existing.appliedTarget}」にしてください";
                return res;
            }
            if (!ArmatureUtil.TryFindOutfitArmature(outfit, out var armature, out var prefix, out var suffix))
            {
                res.error = "衣装の Armature が見つかりません";
                return res;
            }

            var map = BoneMap.Build(armature, prefix, suffix);
            foreach (var d in map.Duplicates.Distinct().Take(5))
                res.warnings.Add($"衣装に同じ名前のボーン「{d}」が複数あります（浅い方だけ扱いました）");

            var rec = FindRecord(outfit) ?? CreateRecord(outfit, source.name);
            Undo.RecordObject(rec, "素体スケール変換");
            Snapshot(rec, map);

            // --- 衣装全体の Scale ---
            // 最初の変換元が一覧にあれば、記録した最初の Scale から計算し直す（何度切り替えても誤差が積もらない）
            var first = bodies.FirstOrDefault(b => b.name == rec.sourceBody);
            Vector3 newRoot = first != null && first.factor > 0
                ? rec.rootScale * (target.factor / first.factor)
                : outfit.transform.localScale * (target.factor / source.factor);
            if (!Same(outfit.transform.localScale, newRoot))
            {
                Undo.RecordObject(outfit.transform, "素体スケール変換");
                outfit.transform.localScale = newRoot;
                PrefabUtility.RecordPrefabInstancePropertyModifications(outfit.transform);
            }
            res.rootScale = newRoot;

            // --- ボーンのスケール（アバターに入れた調整を写す） ---
            var originals = new Dictionary<Transform, BodyScaleFitRecord.BoneState>();
            foreach (var b in rec.bones)
                if (!originals.ContainsKey(b.bone)) originals.Add(b.bone, b);

            bool copy = avatar != null && opt.copyBoneScales;
            foreach (var kv in map.Entries)
            {
                var key = kv.Key;
                var bone = kv.Value;
                // Armature 自身は衣装全体の Scale で合わせるので触らない
                if (key == BoneMap.RootKey || bone == outfit.transform) continue;
                if (!originals.TryGetValue(bone, out var orig)) continue;

                var newS = orig.localScale;
                if (copy)
                {
                    var ab = avatar.map.Find(key);
                    if (ab != null) newS = ab.localScale;
                }

                if (!Same(bone.localScale, newS) || !Same(bone.localPosition, orig.localPosition))
                {
                    Undo.RecordObject(bone, "素体スケール変換");
                    bone.localScale = newS;
                    bone.localPosition = orig.localPosition;
                    PrefabUtility.RecordPrefabInstancePropertyModifications(bone);
                }
                if (!Same(newS, orig.localScale)) res.changedBones++;
            }

            ApplyScaleAdjusters(rec, map, avatar, opt, res);

            rec.appliedTarget = target.name;
            EditorUtility.SetDirty(rec);
            PrefabUtility.RecordPrefabInstancePropertyModifications(rec);
            return res;
        }

        static void ApplyScaleAdjusters(BodyScaleFitRecord rec, BoneMap map, AvatarInfo avatar, FitOptions opt, FitResult res)
        {
            var type = ArmatureUtil.ScaleAdjusterType;
            if (type == null) return;

            // 衣装のボーン → 付けたい Scale Adjuster の値（アバター側の値）
            var desired = new Dictionary<Transform, Vector3>();
            if (opt.copyScaleAdjusters && avatar != null)
            {
                foreach (var c in avatar.map.Root.GetComponentsInChildren(type, true))
                {
                    var key = avatar.map.KeyOf(c.transform);
                    if (key == null) continue; // アバターの骨ではない（中に入れた衣装など）
                    var ob = map.Find(key);
                    if (ob == null)
                    {
                        if (res.warnings.Count < 20)
                            res.warnings.Add($"Scale Adjuster の付いた「{c.transform.name}」は衣装に無いのでコピーしていません");
                        continue;
                    }
                    if (ob == c.transform) continue;
                    desired[ob] = ArmatureUtil.GetAdjusterScale(c);
                }
            }

            // 前の変換で付けた／変えたもので、今回は要らないものを元に戻す
            foreach (var st in rec.adjusters.ToList())
            {
                if (st == null || st.bone == null)
                {
                    rec.adjusters.Remove(st);
                    continue;
                }
                if (desired.ContainsKey(st.bone)) continue;
                var c = st.bone.GetComponent(type);
                if (c != null)
                {
                    if (st.existed) ArmatureUtil.SetAdjusterScale(c, st.originalScale);
                    else Undo.DestroyObjectImmediate(c);
                }
                rec.adjusters.Remove(st);
            }

            foreach (var kv in desired)
            {
                var bone = kv.Key;
                var c = bone.GetComponent(type);
                var st = rec.adjusters.Find(a => a.bone == bone);
                if (st == null)
                {
                    st = new BodyScaleFitRecord.AdjusterState
                    {
                        bone = bone,
                        existed = c != null,
                        originalScale = c != null ? ArmatureUtil.GetAdjusterScale(c) : Vector3.one,
                    };
                    rec.adjusters.Add(st);
                }
                if (c == null) c = Undo.AddComponent(bone.gameObject, type);
                var value = Mul(st.existed ? st.originalScale : Vector3.one, kv.Value);
                if (!Same(ArmatureUtil.GetAdjusterScale(c), value)) ArmatureUtil.SetAdjusterScale(c, value);
                res.adjusters++;
            }
        }

        // ---------- 元に戻す / 確定 ----------

        /// <summary>記録してある元の値に戻し、記録を消す。</summary>
        public static bool Revert(GameObject outfit)
        {
            var rec = FindRecord(outfit);
            if (rec == null) return false;
            foreach (var b in rec.bones)
            {
                if (b == null || b.bone == null) continue;
                if (Same(b.bone.localScale, b.localScale) && Same(b.bone.localPosition, b.localPosition)) continue;
                Undo.RecordObject(b.bone, "素体スケールを元に戻す");
                b.bone.localScale = b.localScale;
                b.bone.localPosition = b.localPosition;
                PrefabUtility.RecordPrefabInstancePropertyModifications(b.bone);
            }
            if (!Same(outfit.transform.localScale, rec.rootScale))
            {
                Undo.RecordObject(outfit.transform, "素体スケールを元に戻す");
                outfit.transform.localScale = rec.rootScale;
                PrefabUtility.RecordPrefabInstancePropertyModifications(outfit.transform);
            }
            var type = ArmatureUtil.ScaleAdjusterType;
            if (type != null)
            {
                foreach (var st in rec.adjusters)
                {
                    if (st == null || st.bone == null) continue;
                    var c = st.bone.GetComponent(type);
                    if (c == null) continue;
                    if (st.existed) ArmatureUtil.SetAdjusterScale(c, st.originalScale);
                    else Undo.DestroyObjectImmediate(c);
                }
            }
            Undo.DestroyObjectImmediate(rec.gameObject);
            return true;
        }

        /// <summary>今の値のまま記録だけ消す（手で微調整したいとき用）。</summary>
        public static bool Commit(GameObject outfit)
        {
            var rec = FindRecord(outfit);
            if (rec == null) return false;
            Undo.DestroyObjectImmediate(rec.gameObject);
            return true;
        }
    }
}
