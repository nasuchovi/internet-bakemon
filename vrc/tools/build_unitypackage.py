#!/usr/bin/env python3
"""vrc/BodyScaleFit から .meta を補い、Assets/BodyScaleFit として入る .unitypackage を作る。

使い方: python3 vrc/tools/build_unitypackage.py
"""
import io
import os
import re
import tarfile
import uuid

HERE = os.path.dirname(os.path.abspath(__file__))
SRC = os.path.normpath(os.path.join(HERE, "..", "BodyScaleFit"))
OUT = os.path.normpath(os.path.join(HERE, "..", "BodyScaleFit.unitypackage"))
INSTALL_ROOT = "Assets/BodyScaleFit"
# unitypackage には入れないもの（Package Manager 用）
EXCLUDE = {"package.json"}

TAIL = "  userData: \n  assetBundleName: \n  assetBundleVariant: \n"


def meta_text(path, guid):
    head = f"fileFormatVersion: 2\nguid: {guid}\n"
    if os.path.isdir(path):
        return head + "folderAsset: yes\nDefaultImporter:\n  externalObjects: {}\n" + TAIL
    ext = os.path.splitext(path)[1].lower()
    if ext == ".cs":
        return head + ("MonoImporter:\n  externalObjects: {}\n  serializedVersion: 2\n"
                       "  defaultReferences: []\n  executionOrder: 0\n  icon: {instanceID: 0}\n") + TAIL
    if ext == ".asmdef":
        return head + "AssemblyDefinitionImporter:\n  externalObjects: {}\n" + TAIL
    if os.path.basename(path) == "package.json":
        return head + "PackageManifestImporter:\n  externalObjects: {}\n" + TAIL
    if ext in (".md", ".txt", ".json"):
        return head + "TextScriptImporter:\n  externalObjects: {}\n" + TAIL
    return head + "DefaultImporter:\n  externalObjects: {}\n" + TAIL


def ensure_meta(path):
    meta = path + ".meta"
    if os.path.exists(meta):
        with open(meta, encoding="utf-8") as f:
            text = f.read()
        return re.search(r"^guid: ([0-9a-f]{32})", text, re.M).group(1), text
    guid = uuid.uuid4().hex
    text = meta_text(path, guid)
    with open(meta, "w", encoding="utf-8", newline="\n") as f:
        f.write(text)
    return guid, text


def add_bytes(tar, name, data):
    info = tarfile.TarInfo(name)
    info.size = len(data)
    info.mode = 0o644
    tar.addfile(info, io.BytesIO(data))


def main():
    entries = []  # (path, relative)
    for root, dirs, files in os.walk(SRC):
        dirs.sort()
        for d in dirs:
            p = os.path.join(root, d)
            entries.append((p, os.path.relpath(p, SRC)))
        for fn in sorted(files):
            if fn.endswith(".meta"):
                continue
            p = os.path.join(root, fn)
            entries.append((p, os.path.relpath(p, SRC)))

    for p, _ in entries:
        ensure_meta(p)

    with tarfile.open(OUT, "w:gz", format=tarfile.GNU_FORMAT) as tar:
        # ルートのフォルダ（Assets/BodyScaleFit）。リポジトリには置かないので固定の GUID
        root_guid = "6f3b1c0e2a5d4e8f9b7a1c2d3e4f5a60"
        add_bytes(tar, f"{root_guid}/asset.meta", meta_text(SRC, root_guid).encode())
        add_bytes(tar, f"{root_guid}/pathname", INSTALL_ROOT.encode())
        for p, rel in entries:
            if os.path.basename(p) in EXCLUDE:
                continue
            guid, meta = ensure_meta(p)
            pathname = INSTALL_ROOT + "/" + rel.replace(os.sep, "/")
            if os.path.isfile(p):
                with open(p, "rb") as f:
                    add_bytes(tar, f"{guid}/asset", f.read())
            add_bytes(tar, f"{guid}/asset.meta", meta.encode())
            add_bytes(tar, f"{guid}/pathname", pathname.encode())
    print("wrote", OUT)


if __name__ == "__main__":
    main()
