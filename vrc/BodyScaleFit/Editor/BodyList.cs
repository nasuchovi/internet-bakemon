using System;
using System.Collections.Generic;
using System.Globalization;
using System.Linq;
using UnityEditor;

namespace BodyScaleFit
{
    /// <summary>素体の名前と、基準の素体（彼方）に対する倍率。</summary>
    [Serializable]
    internal sealed class BodyDef
    {
        public string name;
        public float factor;

        public BodyDef(string name, float factor)
        {
            this.name = name;
            this.factor = factor;
        }

        public string Label => $"{name}（×{factor.ToString("0.###", CultureInfo.InvariantCulture)}）";
    }

    /// <summary>素体の一覧。ウィンドウで書き換えられ、EditorPrefs に保存される。</summary>
    internal static class BodyList
    {
        const string PrefKey = "BodyScaleFit.Bodies";

        /// <summary>彼方を基準（1）に、はるか 0.97・悠莉 1.08。</summary>
        public static List<BodyDef> Defaults() => new List<BodyDef>
        {
            new BodyDef("彼方", 1.00f),
            new BodyDef("悠莉", 1.08f),
            new BodyDef("はるか", 0.97f),
        };

        public static List<BodyDef> Load()
        {
            var text = EditorPrefs.GetString(PrefKey, "");
            if (string.IsNullOrEmpty(text)) return Defaults();
            var list = new List<BodyDef>();
            foreach (var line in text.Split('\n'))
            {
                var i = line.LastIndexOf('=');
                if (i <= 0) continue;
                if (!float.TryParse(line.Substring(i + 1), NumberStyles.Float, CultureInfo.InvariantCulture, out var f)) continue;
                list.Add(new BodyDef(line.Substring(0, i), f));
            }
            return list.Count > 0 ? list : Defaults();
        }

        public static void Save(List<BodyDef> list)
        {
            EditorPrefs.SetString(PrefKey, string.Join("\n",
                list.Where(b => !string.IsNullOrWhiteSpace(b.name) && b.factor > 0)
                    .Select(b => $"{b.name.Trim()}={b.factor.ToString("R", CultureInfo.InvariantCulture)}")));
        }

        public static void ResetToDefaults() => EditorPrefs.DeleteKey(PrefKey);

        /// <summary>倍率が 1 の素体（基準）。無ければ先頭。</summary>
        public static BodyDef Base(IList<BodyDef> list)
        {
            return list.FirstOrDefault(b => Math.Abs(b.factor - 1f) < 1e-4f) ?? list.FirstOrDefault();
        }

        /// <summary>倍率がいちばん近い素体。tolerance より離れていれば null。</summary>
        public static BodyDef Nearest(IList<BodyDef> list, float factor, float tolerance)
        {
            BodyDef best = null;
            float bestDiff = float.MaxValue;
            foreach (var b in list)
            {
                var d = Math.Abs(b.factor - factor);
                if (d < bestDiff)
                {
                    bestDiff = d;
                    best = b;
                }
            }
            return bestDiff <= tolerance ? best : null;
        }
    }
}
