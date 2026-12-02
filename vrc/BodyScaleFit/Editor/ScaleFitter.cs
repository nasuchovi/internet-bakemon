using System;
using System.Collections.Generic;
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
        /// <summary>アバターの素体（自動判定または指定）。分からなければ null。</summary>
        public BodyScalePreset body;
        public bool bodyDetected;
        public bool bodyAmbiguous;

        public static AvatarInfo Build(GameObject avatar, IList<BodyScalePreset> presets, string bodyChoice)
        {
            if (avatar == null) return null;
            var armature = ArmatureUtil.FindAvatarArmature(avatar);
            if (armature == null) return null;
            var info = new AvatarInfo { root = avatar, map = BoneMap.Build(armature) };
            if (!string.IsNullOrEmpty(bodyChoice))
            {
                info.body = presets.FirstOrDefault(p => p.DisplayName == bodyChoice);
            }
            if (info.body == null)
            {
                info.body = ScaleFitter.Detect(info.map, presets, out _, out info.bodyAmbiguous);
                info.bodyDetected = info.body != null;
            }
            return info;
        }
    }

    internal sealed class FitOptions
    {
        /// <summary>アバターのボーンに入れてある拡大縮小（素体の値との差）を衣装にも足す。</summary>
        public bool includeAvatarTweaks = true;
        /// <summary>アバターの MA Scale Adjuster を衣装の同じボーンにも付ける。</summary>
        public bool copyScaleAdjusters = true;
        /// <summary>ボーンの位置の差も反映する。</summary>
        public bool applyPosition = true;
    }

    internal sealed class FitResult
    {
        public string outfitName;
        public string error;
        public string sourceLabel;
        public string targetLabel;
        public int changedBones;
        public int adjusters;
        public readonly List<string> warnings = new List<string>();

        public override string ToString()
        {
            if (error != null) return $"{outfitName}: {error}";
            var s = $"{outfitName}: {sourceLabel} → {targetLabel}（ボーン {changedBones} 本";
            if (adjusters > 0) s += $"、Scale Adjuster {adjusters} 個";
            return s + "）";
        }
    }

    internal static class ScaleFitter
    {
        public const string RecordObjectName = "BodyScaleFit (EditorOnly)";
        public const string AsIsLabel = "衣装の元の値";
        public const string AvatarCurrentLabel = "アバターの今の状態";
        const float Eps = 1e-6f;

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
            Undo.RegisterCreatedObjectUndo(go, "素体スケール変換");
            return rec;
        }

        /// <summary>まだ記録していないボーンの今の値を「元の値」として記録する。</summary>
        static void Snapshot(BodyScaleFitRecord rec, BoneMap map)
        {
            var known = new HashSet<Transform>(rec.bones.Where(b => b != null && b.bone != null).Select(b => b.bone));
            rec.bones.RemoveAll(b => b == null || b.bone == null);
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

        // ---------- 素体の判定 ----------

        /// <summary>ボーンのスケールが一番近いプリセットを返す。</summary>
        public static BodyScalePreset Detect(BoneMap map, IList<BodyScalePreset> presets, out float score, out bool ambiguous)
        {
            return Detect(key => map.Find(key) is Transform t ? t.localScale : (Vector3?)null, presets, out score, out ambiguous);
        }

        public static BodyScalePreset Detect(Func<string, Vector3?> scaleOf, IList<BodyScalePreset> presets, out float score, out bool ambiguous)
        {
            BodyScalePreset best = null;
            float bestScore = float.MaxValue, secondScore = float.MaxValue;
            foreach (var p in presets)
            {
                if (p == null || p.bones.Count == 0) continue;
                double sum = 0;
                int n = 0;
                foreach (var b in p.bones)
                {
                    var s = scaleOf(b.name);
                    if (!s.HasValue) continue;
                    for (int i = 0; i < 3; i++)
                    {
                        float a = Mathf.Abs(s.Value[i]), e = Mathf.Abs(b.localScale[i]);
                        if (a < Eps || e < Eps) continue;
                        sum += Math.Abs(Math.Log(a / e));
                        n++;
                    }
                }
                if (n == 0) continue;
                float sc = (float)(sum / n);
                if (sc < bestScore)
                {
                    secondScore = bestScore;
                    bestScore = sc;
                    best = p;
                }
                else if (sc < secondScore)
                {
                    secondScore = sc;
                }
            }
            score = best != null ? bestScore : float.NaN;
            // 違いの出るボーンが衣装に無いと、どの素体でも同じ点になる（その場合はどれを選んでも変換結果は同じ）
            ambiguous = best != null && secondScore < float.MaxValue && Mathf.Abs(secondScore - bestScore) < 1e-5f;
            return best;
        }

        /// <summary>衣装がもともとどの素体用か（記録があれば記録の値から）。</summary>
        public static BodyScalePreset DetectOutfit(GameObject outfit, IList<BodyScalePreset> presets, out bool ambiguous)
        {
            ambiguous = false;
            if (!ArmatureUtil.TryFindOutfitArmature(outfit, out var armature, out var prefix, out var suffix)) return null;
            var map = BoneMap.Build(armature, prefix, suffix);
            var rec = FindRecord(outfit);
            Dictionary<Transform, Vector3> original = null;
            if (rec != null)
            {
                original = new Dictionary<Transform, Vector3>();
                foreach (var b in rec.bones)
                    if (b != null && b.bone != null) original[b.bone] = b.localScale;
            }
            return Detect(key =>
            {
                var t = map.Find(key);
                if (t == null) return null;
                if (original != null && original.TryGetValue(t, out var s)) return s;
                return t.localScale;
            }, presets, out _, out ambiguous);
        }

        // ---------- 変換 ----------

        static Vector3 Mul(Vector3 a, Vector3 b) => new Vector3(a.x * b.x, a.y * b.y, a.z * b.z);

        static Vector3 Ratio(Vector3 to, Vector3 from)
        {
            return new Vector3(
                Mathf.Abs(from.x) < Eps ? 1f : to.x / from.x,
                Mathf.Abs(from.y) < Eps ? 1f : to.y / from.y,
                Mathf.Abs(from.z) < Eps ? 1f : to.z / from.z);
        }

        static bool Same(Vector3 a, Vector3 b) => (a - b).sqrMagnitude < 1e-12f;

        /// <summary>
        /// 衣装を変換する。
        /// 新しい値 = 衣装の元の値 × (変換先の値 ÷ 元の素体の値)。位置は差を足す。
        /// </summary>
        /// <param name="sourceName">衣装の元の素体の名前（記録に残す）。空なら「衣装の元の値」。</param>
        /// <param name="source">元の素体のプリセット。null なら衣装の元の値をそのまま元とする。</param>
        /// <param name="target">変換先のプリセット。null ならアバターの今の状態に合わせる。</param>
        public static FitResult Apply(GameObject outfit, string sourceName, BodyScalePreset source,
            BodyScalePreset target, AvatarInfo avatar, FitOptions opt)
        {
            var res = new FitResult
            {
                outfitName = outfit != null ? outfit.name : "(なし)",
                sourceLabel = source != null ? source.DisplayName : AsIsLabel,
                targetLabel = target != null ? target.DisplayName : AvatarCurrentLabel,
            };
            if (outfit == null)
            {
                res.error = "衣装がありません";
                return res;
            }
            if (avatar != null && (outfit == avatar.root || avatar.map.Root.IsChildOf(outfit.transform)))
            {
                res.error = "アバター本体は衣装の欄に入れないでください";
                return res;
            }
            if (target == null && avatar == null)
            {
                res.error = "アバターが指定されていません";
                return res;
            }
            if (!ArmatureUtil.TryFindOutfitArmature(outfit, out var armature, out var prefix, out var suffix))
            {
                res.error = "衣装の Armature が見つかりません";
                return res;
            }

            var map = BoneMap.Build(armature, prefix, suffix);
            foreach (var d in map.Duplicates.Distinct().Take(5))
                res.warnings.Add($"衣装に同じ名前のボーン「{d}」が複数あります（浅い方だけ変換しました）");

            var rec = FindRecord(outfit);
            if (rec == null) rec = CreateRecord(outfit, sourceName);
            Undo.RecordObject(rec, "素体スケール変換");
            Snapshot(rec, map);
            var originals = new Dictionary<Transform, BodyScaleFitRecord.BoneState>();
            foreach (var b in rec.bones)
                if (!originals.ContainsKey(b.bone)) originals.Add(b.bone, b);

            bool useTweak = target != null && avatar != null && opt.includeAvatarTweaks;
            if (useTweak && avatar.body == null)
            {
                res.warnings.Add("アバターの素体が分からないので、アバターに入れたスケール調整は反映していません（素体のプリセットを取り込んでください）");
                useTweak = false;
            }

            int missingInTarget = 0;
            foreach (var kv in map.Entries)
            {
                var key = kv.Key;
                var bone = kv.Value;
                if (!originals.TryGetValue(bone, out var orig)) continue;

                Vector3 srcS = orig.localScale, srcP = orig.localPosition;
                if (source != null && source.TryGet(key, out var sb))
                {
                    srcS = sb.localScale;
                    srcP = sb.localPosition;
                }

                bool hasTarget = false;
                Vector3 tgtS = Vector3.one, tgtP = Vector3.zero;
                if (target == null)
                {
                    var ab = avatar.map.Find(key);
                    if (ab != null)
                    {
                        tgtS = ab.localScale;
                        tgtP = ab.localPosition;
                        hasTarget = true;
                    }
                }
                else if (target.TryGet(key, out var tb))
                {
                    tgtS = tb.localScale;
                    tgtP = tb.localPosition;
                    hasTarget = true;
                    if (useTweak)
                    {
                        var ab = avatar.map.Find(key);
                        if (ab != null && avatar.body.TryGet(key, out var bb))
                        {
                            tgtS = Mul(tgtS, Ratio(ab.localScale, bb.localScale));
                            tgtP += ab.localPosition - bb.localPosition;
                        }
                    }
                }

                Vector3 newS = orig.localScale, newP = orig.localPosition;
                if (hasTarget)
                {
                    newS = Mul(orig.localScale, Ratio(tgtS, srcS));
                    // Armature 自身の位置は衣装の置き場所なので動かさない
                    if (opt.applyPosition && key != BoneMap.RootKey) newP = orig.localPosition + (tgtP - srcP);
                }
                else
                {
                    missingInTarget++;
                }

                if (!Same(bone.localScale, newS) || !Same(bone.localPosition, newP))
                {
                    Undo.RecordObject(bone, "素体スケール変換");
                    bone.localScale = newS;
                    bone.localPosition = newP;
                    PrefabUtility.RecordPrefabInstancePropertyModifications(bone);
                }
                if (!Same(newS, orig.localScale) || !Same(newP, orig.localPosition)) res.changedBones++;
            }

            ApplyScaleAdjusters(rec, map, avatar, opt, res);

            rec.appliedTarget = res.targetLabel;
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
