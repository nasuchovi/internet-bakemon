using System.Collections.Generic;
using System.Linq;
using UnityEditor;
using UnityEngine;

namespace BodyScaleFit
{
    public class BodyScaleFitWindow : EditorWindow
    {
        const string AutoChoice = "";

        [SerializeField] GameObject avatar;
        [SerializeField] List<GameObject> outfits = new List<GameObject>();
        [SerializeField] List<string> outfitSourceChoices = new List<string>();
        [SerializeField] bool copyBoneScales = true;
        [SerializeField] bool copyScaleAdjusters = true;
        [SerializeField] bool bodiesFoldout;

        List<BodyDef> bodies;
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

        void OnEnable() => bodies = BodyList.Load();

        BodyDef FindBody(string name) => bodies.FirstOrDefault(b => b.name == name);

        void AddOutfit(GameObject go)
        {
            if (go == null || outfits.Contains(go) || go == avatar) return;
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
            if (bodies == null) bodies = BodyList.Load();
            SyncLists();
            scroll = EditorGUILayout.BeginScrollView(scroll);

            var info = avatar != null ? AvatarInfo.Build(avatar) : null;

            DrawAvatar(info);
            EditorGUILayout.Space(8);
            DrawOutfits(info);
            EditorGUILayout.Space(8);
            DrawConvert();
            EditorGUILayout.Space(8);
            DrawBodies();

            if (log.Count > 0)
            {
                EditorGUILayout.Space(8);
                EditorGUILayout.HelpBox(string.Join("\n", log), logType);
            }

            EditorGUILayout.EndScrollView();
        }

        // ---------------- アバター ----------------

        void DrawAvatar(AvatarInfo info)
        {
            EditorGUILayout.LabelField("着せるアバター（任意）", EditorStyles.boldLabel);
            avatar = (GameObject)EditorGUILayout.ObjectField("アバター", avatar, typeof(GameObject), true);
            if (avatar == null)
            {
                EditorGUILayout.HelpBox("アバターを入れると、アバターに設定済みのボーンのスケール調整や MA Scale Adjuster も衣装に反映できます。", MessageType.None);
                return;
            }
            if (info == null)
            {
                EditorGUILayout.HelpBox("このアバターの Armature（Hips）が見つかりません。", MessageType.Warning);
                return;
            }

            copyBoneScales = EditorGUILayout.ToggleLeft(
                new GUIContent("アバターのボーンに入れたスケール調整も衣装に反映",
                    "アバターのボーンの Scale（胸を大きくした等）を、衣装の同じ名前のボーンにも写します。"),
                copyBoneScales);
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

        void DrawOutfits(AvatarInfo info)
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
                if (outfits[i] != null) DrawOutfitSource(i, info);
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

        void DrawOutfitSource(int i, AvatarInfo info)
        {
            var outfit = outfits[i];
            using (new EditorGUI.IndentLevelScope())
            {
                if (!outfit.scene.IsValid())
                {
                    EditorGUILayout.HelpBox("Project の prefab ではなく、シーンに置いた衣装を入れてください", MessageType.Warning);
                    return;
                }
                if (!ArmatureUtil.TryFindOutfitArmature(outfit, out _, out _, out _))
                {
                    EditorGUILayout.HelpBox("Armature が見つかりません", MessageType.Warning);
                    return;
                }

                BodyDef source;
                var rec = ScaleFitter.FindRecord(outfit);
                if (rec != null)
                {
                    source = FindBody(rec.sourceBody);
                    EditorGUILayout.LabelField("元の素体", $"{rec.sourceBody}（今: {rec.appliedTarget}）");
                    if (source == null)
                        EditorGUILayout.HelpBox($"素体「{rec.sourceBody}」が一覧にありません。「元に戻す」で選び直せます。", MessageType.Warning);
                }
                else
                {
                    var detected = ScaleFitter.DetectSource(outfit, bodies, out var matched);
                    var names = new List<string>
                    {
                        detected != null ? $"自動（{detected.name}{(matched ? "" : "とみなす")}）" : "自動",
                    };
                    names.AddRange(bodies.Select(b => b.Label));
                    var choice = outfitSourceChoices[i];
                    int idx = choice == AutoChoice ? 0 : bodies.FindIndex(b => b.name == choice) + 1;
                    if (idx < 0) idx = 0;
                    idx = EditorGUILayout.Popup(new GUIContent("元の素体", "この衣装がどの素体用に作られているか。衣装の Scale から自動で判定します"), idx, names.ToArray());
                    outfitSourceChoices[i] = idx == 0 ? AutoChoice : bodies[idx - 1].name;
                    source = idx == 0 ? detected : bodies[idx - 1];
                }

                if (info != null && source != null && ScaleFitter.TryEstimateAvatarFactor(outfit, info, source, out var f))
                    EditorGUILayout.LabelField("アバターに合わせると", ScaleFitter.FactorLabel(bodies, f));
            }
        }

        // ---------------- 変換 ----------------

        void DrawConvert()
        {
            EditorGUILayout.LabelField("変換", EditorStyles.boldLabel);

            bool hasOutfit = outfits.Any(o => o != null);
            using (new EditorGUI.DisabledScope(!hasOutfit))
            {
                var valid = bodies.Where(b => !string.IsNullOrWhiteSpace(b.name) && b.factor > 0).ToList();
                for (int i = 0; i < valid.Count; i += 3)
                {
                    using (new EditorGUILayout.HorizontalScope())
                    {
                        for (int j = i; j < Mathf.Min(i + 3, valid.Count); j++)
                        {
                            if (GUILayout.Button(new GUIContent($"{valid[j].name}に変換", $"衣装の Scale を {valid[j].name}（×{valid[j].factor}）用にします"), GUILayout.Height(32)))
                                Run(valid[j]);
                        }
                    }
                }

                using (new EditorGUI.DisabledScope(avatar == null))
                {
                    if (GUILayout.Button(new GUIContent("アバターに合わせる",
                            "衣装の大きさをアバターの Armature に合わせ、ボーンのスケール調整（Hips 含む）も写します。素体は自動で判定されます"), GUILayout.Height(28)))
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

        void Run(BodyDef target)
        {
            log.Clear();
            logType = MessageType.Info;

            AvatarInfo info = null;
            if (avatar != null)
            {
                info = AvatarInfo.Build(avatar);
                if (info == null)
                {
                    log.Add("アバターの Armature（Hips）が見つかりません");
                    logType = MessageType.Error;
                    if (target == null) return;
                }
            }

            var opt = new FitOptions
            {
                copyBoneScales = copyBoneScales,
                copyScaleAdjusters = copyScaleAdjusters,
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

                BodyDef source;
                var rec = ScaleFitter.FindRecord(outfit);
                if (rec != null) source = FindBody(rec.sourceBody);
                else source = outfitSourceChoices[i] == AutoChoice
                    ? ScaleFitter.DetectSource(outfit, bodies, out _)
                    : FindBody(outfitSourceChoices[i]);
                if (source == null)
                {
                    log.Add($"{outfit.name}: 元の素体が一覧にありません（「元に戻す」で選び直せます）");
                    logType = MessageType.Error;
                    continue;
                }

                var res = ScaleFitter.Apply(outfit, source, target, info, opt, bodies);
                log.Add(res.ToString());
                if (res.error != null) logType = MessageType.Error;
                foreach (var w in res.warnings)
                {
                    log.Add("　・" + w);
                    if (logType == MessageType.Info) logType = MessageType.Warning;
                }
            }

            Undo.CollapseUndoOperations(group);
        }

        // ---------------- 素体の一覧 ----------------

        void DrawBodies()
        {
            bodiesFoldout = EditorGUILayout.Foldout(bodiesFoldout, "素体と倍率（彼方 = 1 が基準）", true, EditorStyles.foldoutHeader);
            if (!bodiesFoldout) return;

            bool changed = false;
            int remove = -1;
            for (int i = 0; i < bodies.Count; i++)
            {
                using (new EditorGUILayout.HorizontalScope())
                {
                    EditorGUI.BeginChangeCheck();
                    var n = EditorGUILayout.TextField(bodies[i].name);
                    var f = EditorGUILayout.FloatField(bodies[i].factor, GUILayout.Width(70));
                    if (EditorGUI.EndChangeCheck())
                    {
                        bodies[i].name = n;
                        bodies[i].factor = f;
                        changed = true;
                    }
                    if (GUILayout.Button("×", GUILayout.Width(22))) remove = i;
                }
            }
            if (remove >= 0)
            {
                bodies.RemoveAt(remove);
                changed = true;
            }

            using (new EditorGUILayout.HorizontalScope())
            {
                if (GUILayout.Button("＋ 素体を追加"))
                {
                    bodies.Add(new BodyDef("新しい素体", 1f));
                    changed = true;
                }
                if (GUILayout.Button("初期値に戻す"))
                {
                    BodyList.ResetToDefaults();
                    bodies = BodyList.Load();
                    GUI.FocusControl(null);
                }
            }
            if (changed) BodyList.Save(bodies);
        }
    }
}
