using System.Collections.Generic;
using System.Linq;
using UnityEditor;
using UnityEngine;

namespace BodyScaleFit
{
    public class BodyScaleFitWindow : EditorWindow
    {
        [SerializeField] GameObject avatar;
        [SerializeField] List<GameObject> outfits = new List<GameObject>();
        [SerializeField] string sourceName = "彼方";
        [SerializeField] string targetName = "はるか";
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
            // 変換済みの衣装なら、変換元を今の素体に合わせておく
            var rec = ScaleFitter.FindRecord(go);
            if (rec != null && FindBody(rec.appliedTarget) != null) sourceName = rec.appliedTarget;
        }

        void OnGUI()
        {
            if (bodies == null) bodies = BodyList.Load();
            scroll = EditorGUILayout.BeginScrollView(scroll);

            var info = avatar != null ? AvatarInfo.Build(avatar) : null;

            DrawAvatar(info);
            EditorGUILayout.Space(8);
            DrawOutfits();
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

        void DrawOutfits()
        {
            EditorGUILayout.LabelField("衣装", EditorStyles.boldLabel);

            int remove = -1;
            for (int i = 0; i < outfits.Count; i++)
            {
                using (new EditorGUILayout.HorizontalScope())
                {
                    outfits[i] = (GameObject)EditorGUILayout.ObjectField(outfits[i], typeof(GameObject), true);
                    if (GUILayout.Button("×", GUILayout.Width(22))) remove = i;
                }
                if (outfits[i] != null) DrawOutfitStatus(outfits[i]);
            }
            if (remove >= 0) outfits.RemoveAt(remove);

            using (new EditorGUILayout.HorizontalScope())
            {
                if (GUILayout.Button("＋ 追加")) outfits.Add(null);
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

        void DrawOutfitStatus(GameObject outfit)
        {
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
                var rec = ScaleFitter.FindRecord(outfit);
                if (rec != null)
                {
                    var style = rec.appliedTarget != sourceName ? EditorStyles.boldLabel : EditorStyles.label;
                    EditorGUILayout.LabelField("今", $"{rec.appliedTarget} 用（もとは {rec.sourceBody} 用）", style);
                }
            }
        }

        // ---------------- 変換 ----------------

        void DrawConvert()
        {
            EditorGUILayout.LabelField("変換", EditorStyles.boldLabel);

            var valid = bodies.Where(b => !string.IsNullOrWhiteSpace(b.name) && b.factor > 0).ToList();
            var labels = valid.Select(b => b.Label).ToArray();
            int si = valid.FindIndex(b => b.name == sourceName);
            int ti = valid.FindIndex(b => b.name == targetName);

            using (new EditorGUILayout.HorizontalScope())
            {
                si = EditorGUILayout.Popup(si, labels);
                GUILayout.Label("→", GUILayout.Width(16));
                ti = EditorGUILayout.Popup(ti, labels);
            }
            if (si >= 0) sourceName = valid[si].name;
            if (ti >= 0) targetName = valid[ti].name;

            var source = si >= 0 ? valid[si] : null;
            var target = ti >= 0 ? valid[ti] : null;

            if (source != null && target != null)
            {
                var ratio = target.factor / source.factor;
                EditorGUILayout.LabelField($"衣装の Scale を ×{ratio.ToString("0.####", System.Globalization.CultureInfo.InvariantCulture)} します");
            }

            bool hasOutfit = outfits.Any(o => o != null);
            using (new EditorGUI.DisabledScope(!hasOutfit))
            {
                using (new EditorGUI.DisabledScope(source == null || target == null))
                {
                    var label = source != null && target != null ? $"{source.name} → {target.name} に変換" : "変換";
                    if (GUILayout.Button(label, GUILayout.Height(34))) Run(source, target);
                }

                using (new EditorGUILayout.HorizontalScope())
                {
                    if (GUILayout.Button(new GUIContent("元に戻す", "変換する前の値に戻します")))
                    {
                        string back = null;
                        ForEachOutfit("素体スケールを元に戻す", o =>
                        {
                            var rec = ScaleFitter.FindRecord(o);
                            if (rec != null) back = rec.sourceBody;
                            return ScaleFitter.Revert(o) ? $"{o.name}: 元に戻しました" : $"{o.name}: 変換の記録がありません";
                        });
                        if (back != null && FindBody(back) != null) sourceName = back;
                    }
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

        void Run(BodyDef source, BodyDef target)
        {
            log.Clear();
            logType = MessageType.Info;

            AvatarInfo info = null;
            if (avatar != null)
            {
                info = AvatarInfo.Build(avatar);
                if (info == null)
                {
                    log.Add("アバターの Armature（Hips）が見つからないので、スケール調整と Scale Adjuster は写していません");
                    logType = MessageType.Warning;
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

            bool anyDone = false;
            foreach (var outfit in outfits.Where(o => o != null).Distinct())
            {
                if (!outfit.scene.IsValid())
                {
                    log.Add($"{outfit.name}: シーンに置いた衣装を入れてください");
                    logType = MessageType.Warning;
                    continue;
                }
                var res = ScaleFitter.Apply(outfit, source, target, info, opt, bodies);
                log.Add(res.ToString());
                if (res.error != null) logType = MessageType.Error;
                else anyDone = true;
                foreach (var w in res.warnings)
                {
                    log.Add("　・" + w);
                    if (logType == MessageType.Info) logType = MessageType.Warning;
                }
            }

            Undo.CollapseUndoOperations(group);

            // 衣装は変換先用になったので、次の変換元は今の変換先
            if (anyDone) sourceName = target.name;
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
