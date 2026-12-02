using System.Collections.Generic;
using System.Linq;
using UnityEditor;
using UnityEngine;

namespace BodyScaleFit
{
    public class BodyScaleFitWindow : EditorWindow
    {
        const string AutoChoice = "";
        const string AsIsChoice = "*";

        [SerializeField] GameObject avatar;
        [SerializeField] string avatarBodyChoice = AutoChoice;
        [SerializeField] List<GameObject> outfits = new List<GameObject>();
        [SerializeField] List<string> outfitSourceChoices = new List<string>();
        [SerializeField] bool includeAvatarTweaks = true;
        [SerializeField] bool copyScaleAdjusters = true;
        [SerializeField] bool applyPosition = true;
        [SerializeField] bool presetFoldout = true;
        [SerializeField] List<string> extraSlots = new List<string>();
        [SerializeField] string newSlotName = "";

        List<BodyScalePreset> presets = new List<BodyScalePreset>();
        readonly Dictionary<string, GameObject> captureSources = new Dictionary<string, GameObject>();
        readonly List<string> log = new List<string>();
        MessageType logType = MessageType.Info;
        Vector2 scroll;

        [MenuItem("Tools/BodyScaleFit/素体スケール変換")]
        public static BodyScaleFitWindow Open()
        {
            var w = GetWindow<BodyScaleFitWindow>();
            w.titleContent = new GUIContent("素体スケール変換");
            w.minSize = new Vector2(380, 420);
            w.Show();
            return w;
        }

        [MenuItem("GameObject/BodyScaleFit/素体スケール変換に衣装を追加", false, 20)]
        static void OpenWithSelection()
        {
            var w = Open();
            foreach (var go in Selection.gameObjects) w.AddOutfit(go);
            w.Repaint();
        }

        void OnEnable() => RefreshPresets();
        void OnFocus() => RefreshPresets();
        void OnProjectChange() { RefreshPresets(); Repaint(); }

        void RefreshPresets()
        {
            presets = PresetStore.LoadAll();
            foreach (var p in presets) p.InvalidateCache();
        }

        BodyScalePreset FindPreset(string name) => presets.FirstOrDefault(p => p != null && p.DisplayName == name);

        void AddOutfit(GameObject go)
        {
            if (go == null || outfits.Contains(go)) return;
            if (go == avatar) return;
            outfits.Add(go);
            outfitSourceChoices.Add(AutoChoice);
        }

        void SyncLists()
        {
            while (outfitSourceChoices.Count < outfits.Count) outfitSourceChoices.Add(AutoChoice);
            while (outfitSourceChoices.Count > outfits.Count) outfitSourceChoices.RemoveAt(outfitSourceChoices.Count - 1);
        }

        void OnGUI()
        {
            SyncLists();
            scroll = EditorGUILayout.BeginScrollView(scroll);

            DrawAvatar();
            EditorGUILayout.Space(8);
            DrawOutfits();
            EditorGUILayout.Space(8);
            DrawConvert();
            EditorGUILayout.Space(8);
            DrawPresets();

            if (log.Count > 0)
            {
                EditorGUILayout.Space(8);
                EditorGUILayout.HelpBox(string.Join("\n", log), logType);
            }

            EditorGUILayout.EndScrollView();
        }

        // ---------------- アバター ----------------

        void DrawAvatar()
        {
            EditorGUILayout.LabelField("着せるアバター（任意）", EditorStyles.boldLabel);
            avatar = (GameObject)EditorGUILayout.ObjectField("アバター", avatar, typeof(GameObject), true);
            if (avatar == null)
            {
                EditorGUILayout.HelpBox("アバターを入れると、アバターに設定済みのボーンのスケール調整や MA Scale Adjuster も衣装に反映できます。", MessageType.None);
                return;
            }

            var armature = ArmatureUtil.FindAvatarArmature(avatar);
            if (armature == null)
            {
                EditorGUILayout.HelpBox("このアバターの Armature（Hips）が見つかりません。", MessageType.Warning);
                return;
            }

            var names = new List<string> { "自動判定" };
            names.AddRange(presets.Select(p => p.DisplayName));
            int idx = avatarBodyChoice == AutoChoice ? 0 : presets.FindIndex(p => p.DisplayName == avatarBodyChoice) + 1;
            if (idx < 0) idx = 0;
            if (presets.Count > 0 && idx == 0)
            {
                var info = AvatarInfo.Build(avatar, presets, AutoChoice);
                if (info != null && info.body != null)
                    names[0] = $"自動判定（{info.body.DisplayName}{(info.bodyAmbiguous ? "?" : "")}）";
            }
            idx = EditorGUILayout.Popup("アバターの素体", idx, names.ToArray());
            avatarBodyChoice = idx == 0 ? AutoChoice : presets[idx - 1].DisplayName;

            includeAvatarTweaks = EditorGUILayout.ToggleLeft(
                new GUIContent("アバターのボーンに入れたスケール調整も衣装に反映",
                    "アバターのボーンの値と、素体プリセットの値の差（胸を大きくした等）を、変換先の値に掛けます。"),
                includeAvatarTweaks);
            using (new EditorGUI.DisabledScope(ArmatureUtil.ScaleAdjusterType == null))
            {
                copyScaleAdjusters = EditorGUILayout.ToggleLeft(
                    new GUIContent("MA Scale Adjuster を衣装の同じボーンにもコピー",
                        "アバターのボーンに付いている MA Scale Adjuster を、衣装の同じ名前のボーンにも付けます。"),
                    copyScaleAdjusters);
            }
            if (ArmatureUtil.ScaleAdjusterType == null)
                EditorGUILayout.LabelField("（Modular Avatar が見つからないため、Scale Adjuster のコピーは使えません）", EditorStyles.miniLabel);
        }

        // ---------------- 衣装 ----------------

        void DrawOutfits()
        {
            EditorGUILayout.LabelField("衣装", EditorStyles.boldLabel);

            int remove = -1;
            for (int i = 0; i < outfits.Count; i++)
            {
                using (new EditorGUILayout.HorizontalScope())
                {
                    var before = outfits[i];
                    outfits[i] = (GameObject)EditorGUILayout.ObjectField(outfits[i], typeof(GameObject), true);
                    if (outfits[i] != before) outfitSourceChoices[i] = AutoChoice;
                    if (GUILayout.Button("×", GUILayout.Width(22))) remove = i;
                }
                if (outfits[i] != null) DrawOutfitSource(i);
            }
            if (remove >= 0)
            {
                outfits.RemoveAt(remove);
                outfitSourceChoices.RemoveAt(remove);
            }

            using (new EditorGUILayout.HorizontalScope())
            {
                if (GUILayout.Button("＋ 追加")) { outfits.Add(null); outfitSourceChoices.Add(AutoChoice); }
                if (GUILayout.Button("選択中を追加"))
                    foreach (var go in Selection.gameObjects) AddOutfit(go);
                using (new EditorGUI.DisabledScope(avatar == null || ArmatureUtil.MergeArmatureType == null))
                {
                    if (GUILayout.Button(new GUIContent("アバター内の衣装を集める", "アバター直下にある、MA Merge Armature の付いた衣装を全部入れます")))
                        foreach (var go in ArmatureUtil.CollectOutfits(avatar)) AddOutfit(go);
                }
            }

            // Hierarchy からドラッグ＆ドロップ
            var drop = GUILayoutUtility.GetRect(0, 28, GUILayout.ExpandWidth(true));
            GUI.Box(drop, "ここに衣装をドラッグ＆ドロップ（複数可）", EditorStyles.helpBox);
            var e = Event.current;
            if ((e.type == EventType.DragUpdated || e.type == EventType.DragPerform) && drop.Contains(e.mousePosition))
            {
                DragAndDrop.visualMode = DragAndDropVisualMode.Copy;
                if (e.type == EventType.DragPerform)
                {
                    DragAndDrop.AcceptDrag();
                    foreach (var o in DragAndDrop.objectReferences)
                        if (o is GameObject go) AddOutfit(go);
                }
                e.Use();
            }
        }

        void DrawOutfitSource(int i)
        {
            var outfit = outfits[i];
            using (new EditorGUI.IndentLevelScope())
            {
                if (!ArmatureUtil.TryFindOutfitArmature(outfit, out _, out _, out _))
                {
                    EditorGUILayout.HelpBox("Armature が見つかりません", MessageType.Warning);
                    return;
                }
                if (outfit.scene.IsValid() == false)
                {
                    EditorGUILayout.HelpBox("Project の prefab ではなく、シーンに置いた衣装を入れてください", MessageType.Warning);
                    return;
                }

                var rec = ScaleFitter.FindRecord(outfit);
                if (rec != null)
                {
                    var src = string.IsNullOrEmpty(rec.sourceBody) ? ScaleFitter.AsIsLabel : rec.sourceBody;
                    EditorGUILayout.LabelField("元の素体", $"{src}（今: {rec.appliedTarget}）");
                    return;
                }

                var names = new List<string> { "自動判定", "衣装の今の値をそのまま元にする" };
                names.AddRange(presets.Select(p => p.DisplayName));
                var choice = outfitSourceChoices[i];
                int idx = choice == AutoChoice ? 0 : choice == AsIsChoice ? 1 : presets.FindIndex(p => p.DisplayName == choice) + 2;
                if (idx < 0) idx = 0;
                if (idx == 0)
                {
                    var detected = ScaleFitter.DetectOutfit(outfit, presets, out var ambiguous);
                    names[0] = detected != null
                        ? $"自動判定（{detected.DisplayName}{(ambiguous ? "?" : "")}）"
                        : "自動判定（プリセットなし → 今の値）";
                }
                idx = EditorGUILayout.Popup("元の素体", idx, names.ToArray());
                outfitSourceChoices[i] = idx == 0 ? AutoChoice : idx == 1 ? AsIsChoice : presets[idx - 2].DisplayName;
            }
        }

        // ---------------- 変換 ----------------

        void DrawConvert()
        {
            EditorGUILayout.LabelField("変換", EditorStyles.boldLabel);
            applyPosition = EditorGUILayout.ToggleLeft(
                new GUIContent("ボーンの位置の差も反映", "素体どうしでボーンの位置が違うとき、その差も衣装のボーンに足します。"),
                applyPosition);

            bool hasOutfit = outfits.Any(o => o != null);
            using (new EditorGUI.DisabledScope(!hasOutfit))
            {
                var registered = presets.Where(p => p.bones.Count > 0).ToList();
                if (registered.Count == 0)
                {
                    EditorGUILayout.HelpBox("素体のプリセットがまだありません。下の「素体プリセット」で、彼方・悠莉・はるかの元の prefab から取り込んでください。\n（プリセットが無くても「アバターの今の状態に合わせる」は使えます）", MessageType.Info);
                }
                for (int i = 0; i < registered.Count; i += 3)
                {
                    using (new EditorGUILayout.HorizontalScope())
                    {
                        for (int j = i; j < Mathf.Min(i + 3, registered.Count); j++)
                        {
                            if (GUILayout.Button($"{registered[j].DisplayName}に変換", GUILayout.Height(32)))
                                Run(registered[j]);
                        }
                    }
                }

                using (new EditorGUI.DisabledScope(avatar == null))
                {
                    if (GUILayout.Button(new GUIContent("アバターの今の状態に合わせる",
                            "アバターのボーンの値（スケール調整込み）をそのまま変換先にします"), GUILayout.Height(28)))
                        Run(null);
                }

                using (new EditorGUILayout.HorizontalScope())
                {
                    if (GUILayout.Button(new GUIContent("元に戻す", "変換する前の値に戻します")))
                        ForEachOutfit("素体スケールを元に戻す", o => ScaleFitter.Revert(o) ? $"{o.name}: 元に戻しました" : $"{o.name}: 変換の記録がありません");
                    if (GUILayout.Button(new GUIContent("今の値で確定", "変換の記録を消します。このあと手で微調整したいときに使います（元に戻すはできなくなります）")))
                        ForEachOutfit("素体スケールを確定", o => ScaleFitter.Commit(o) ? $"{o.name}: 今の値で確定しました" : $"{o.name}: 変換の記録がありません");
                }
            }
        }

        void ForEachOutfit(string undoName, System.Func<GameObject, string> action)
        {
            log.Clear();
            logType = MessageType.Info;
            Undo.IncrementCurrentGroup();
            Undo.SetCurrentGroupName(undoName);
            int group = Undo.GetCurrentGroup();
            foreach (var o in outfits.Where(o => o != null).Distinct()) log.Add(action(o));
            Undo.CollapseUndoOperations(group);
        }

        void Run(BodyScalePreset target)
        {
            log.Clear();
            logType = MessageType.Info;

            AvatarInfo info = null;
            if (avatar != null)
            {
                info = AvatarInfo.Build(avatar, presets, avatarBodyChoice);
                if (info == null)
                {
                    log.Add("アバターの Armature（Hips）が見つかりません");
                    logType = MessageType.Error;
                    if (target == null) return;
                }
            }

            var opt = new FitOptions
            {
                includeAvatarTweaks = includeAvatarTweaks,
                copyScaleAdjusters = copyScaleAdjusters,
                applyPosition = applyPosition,
            };

            Undo.IncrementCurrentGroup();
            Undo.SetCurrentGroupName("素体スケール変換");
            int group = Undo.GetCurrentGroup();

            for (int i = 0; i < outfits.Count; i++)
            {
                var outfit = outfits[i];
                if (outfit == null || outfits.IndexOf(outfit) != i) continue;
                if (!outfit.scene.IsValid())
                {
                    log.Add($"{outfit.name}: シーンに置いた衣装を入れてください");
                    logType = MessageType.Warning;
                    continue;
                }
                if (!ResolveSource(outfit, outfitSourceChoices[i], out var sourceName, out var source, out var error))
                {
                    log.Add($"{outfit.name}: {error}");
                    logType = MessageType.Error;
                    continue;
                }
                var res = ScaleFitter.Apply(outfit, sourceName, source, target, info, opt);
                log.Add(res.ToString());
                if (res.error != null) logType = MessageType.Error;
                foreach (var w in res.warnings)
                {
                    log.Add("　・" + w);
                    if (logType == MessageType.Info) logType = MessageType.Warning;
                }
            }

            if (info != null && target != null && includeAvatarTweaks && info.body != null)
                log.Add($"（アバターの素体: {info.body.DisplayName}{(info.bodyDetected ? "・自動判定" : "")}。この素体との差をスケール調整として反映）");

            Undo.CollapseUndoOperations(group);
        }

        bool ResolveSource(GameObject outfit, string choice, out string sourceName, out BodyScalePreset source, out string error)
        {
            error = null;
            source = null;
            sourceName = "";

            var rec = ScaleFitter.FindRecord(outfit);
            if (rec != null)
            {
                sourceName = rec.sourceBody ?? "";
                if (sourceName.Length == 0) return true;
                source = FindPreset(sourceName);
                if (source == null) error = $"元の素体「{sourceName}」のプリセットが見つかりません（「元に戻す」で記録を消すと選び直せます）";
                return source != null;
            }

            if (choice == AsIsChoice) return true;
            if (choice == AutoChoice)
            {
                source = ScaleFitter.DetectOutfit(outfit, presets, out _);
                sourceName = source != null ? source.DisplayName : "";
                return true;
            }
            source = FindPreset(choice);
            if (source == null)
            {
                error = $"プリセット「{choice}」が見つかりません";
                return false;
            }
            sourceName = source.DisplayName;
            return true;
        }

        // ---------------- プリセット ----------------

        void DrawPresets()
        {
            presetFoldout = EditorGUILayout.Foldout(presetFoldout, "素体プリセット", true, EditorStyles.foldoutHeader);
            if (!presetFoldout) return;

            EditorGUILayout.HelpBox(
                "各素体の「改変していない元のアバター prefab」（Project の prefab でもシーンに置いたものでも可）を入れて「取り込む」を押すと、ボーンの値を記録します。プリセットは Assets/BodyScaleFit/Presets に保存されます。",
                MessageType.None);

            var slots = new List<string>(PresetStore.DefaultBodies);
            foreach (var p in presets) if (!slots.Contains(p.DisplayName)) slots.Add(p.DisplayName);
            foreach (var s in extraSlots) if (!slots.Contains(s)) slots.Add(s);

            foreach (var slot in slots)
            {
                var preset = FindPreset(slot);
                using (new EditorGUILayout.HorizontalScope())
                {
                    var status = preset != null ? $"{slot}（{preset.bones.Count} 本）" : $"{slot}（未登録）";
                    if (preset != null)
                    {
                        if (GUILayout.Button(status, EditorStyles.label, GUILayout.Width(130))) EditorGUIUtility.PingObject(preset);
                    }
                    else
                    {
                        GUILayout.Label(status, GUILayout.Width(130));
                    }
                    captureSources.TryGetValue(slot, out var src);
                    src = (GameObject)EditorGUILayout.ObjectField(src, typeof(GameObject), true);
                    captureSources[slot] = src;
                    using (new EditorGUI.DisabledScope(src == null))
                    {
                        if (GUILayout.Button(preset != null ? "取り直す" : "取り込む", GUILayout.Width(64)))
                        {
                            if (preset == null || EditorUtility.DisplayDialog("素体プリセット", $"「{slot}」を {src.name} の値で上書きしますか？", "上書き", "やめる"))
                            {
                                log.Clear();
                                var created = PresetStore.Capture(slot, src, preset, out var msg);
                                log.Add(msg);
                                logType = created != null ? MessageType.Info : MessageType.Error;
                                captureSources[slot] = null;
                                RefreshPresets();
                            }
                        }
                    }
                }
            }

            using (new EditorGUILayout.HorizontalScope())
            {
                newSlotName = EditorGUILayout.TextField("ほかの素体を足す", newSlotName);
                using (new EditorGUI.DisabledScope(string.IsNullOrWhiteSpace(newSlotName)))
                {
                    if (GUILayout.Button("追加", GUILayout.Width(48)))
                    {
                        var n = newSlotName.Trim();
                        if (!extraSlots.Contains(n)) extraSlots.Add(n);
                        newSlotName = "";
                        GUI.FocusControl(null);
                    }
                }
            }
        }
    }
}
