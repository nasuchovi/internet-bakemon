using System;
using System.Collections.Generic;
using UnityEngine;

namespace BodyScaleFit
{
    /// <summary>
    /// 衣装を変換する前の値を覚えておく記録。
    /// 衣装の直下に「EditorOnly」タグの子オブジェクトとして置かれ、アップロード時には取り除かれる。
    /// 何度変換しても、この記録の値（元の値）から計算し直すので、倍率が重なっていかない。
    /// </summary>
    [DisallowMultipleComponent]
    [AddComponentMenu("")]
    public class BodyScaleFitRecord : MonoBehaviour
    {
        /// <summary>最初に変換したときの変換元（衣装がもともと合わせてあった素体）の名前。</summary>
        public string sourceBody = "";

        /// <summary>今どの素体用になっているか（最後に変換した先）。</summary>
        public string appliedTarget = "";

        /// <summary>衣装のいちばん上のオブジェクトの元の Scale。</summary>
        public Vector3 rootScale = Vector3.one;

        public List<BoneState> bones = new List<BoneState>();
        public List<AdjusterState> adjusters = new List<AdjusterState>();

        [Serializable]
        public class BoneState
        {
            public Transform bone;
            public Vector3 localPosition;
            public Vector3 localScale = Vector3.one;
        }

        [Serializable]
        public class AdjusterState
        {
            public Transform bone;
            /// <summary>変換前から MA Scale Adjuster が付いていたか（付いていなければ元に戻すときに外す）。</summary>
            public bool existed;
            public Vector3 originalScale = Vector3.one;
        }
    }
}
