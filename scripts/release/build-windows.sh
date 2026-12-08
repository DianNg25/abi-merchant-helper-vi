#!/usr/bin/env bash
set -euo pipefail

if [[ $# != 1 ]]; then
    printf 'Usage: %s OUTPUT.exe\n' "$0" >&2
    exit 2
fi

repo=$(cd -- "$(dirname -- "${BASH_SOURCE[0]}")/../.." && pwd)
output=$(realpath -m -- "$1")
if [[ -e "$output" ]]; then
    printf 'Output exists: %s\n' "$output" >&2
    exit 2
fi

upstream_commit=cbacd917fce286592e5e0eac38b2cf886c4b4b16
if [[ -n "${MERCHANT_BUILD_DIR:-}" ]]; then
    mkdir -p -- "$MERCHANT_BUILD_DIR"
    build_dir=$(realpath -- "$MERCHANT_BUILD_DIR")
else
    build_dir=$(mktemp -d)
fi
source="$build_dir/source"
if [[ ! -d "$source/.git" ]]; then
    git clone --quiet --depth 1 --branch v3.3.0 \
        https://github.com/neverh8me/abi-merchant-helper.git "$source"
fi
if [[ "$(git -C "$source" rev-parse HEAD)" != "$upstream_commit" ]]; then
    printf 'Expected upstream commit %s in %s\n' "$upstream_commit" "$source" >&2
    exit 1
fi
git -C "$source" diff --quiet HEAD -- . \
    ':(exclude)src-tauri/Cargo.toml' \
    ':(exclude)src-tauri/Cargo.lock' \
    ':(exclude)src-tauri/src/lib.rs' \
    ':(exclude)src-tauri/tauri.conf.json' \
    ':(exclude)src-tauri/shell/index.html' \
    ':(exclude)lib/daisyui/abi-theme.css'

desktop_patch="$repo/scripts/release/desktop.patch"
desktop_files=(src-tauri/Cargo.lock src-tauri/Cargo.toml src-tauri/src/lib.rs src-tauri/tauri.conf.json)
if git -C "$source" diff --quiet HEAD -- "${desktop_files[@]}"; then
    git -C "$source" apply "$desktop_patch"
elif ! git -C "$source" diff --no-ext-diff --no-color HEAD -- "${desktop_files[@]}" | cmp -s - "$desktop_patch"; then
    printf 'Unexpected desktop changes in %s\n' "$source" >&2
    exit 1
fi

export MERCHANT_UI_VERSION
MERCHANT_UI_VERSION=$(python3 -c 'import json, sys; print(json.load(sys.stdin)["version"])' < "$repo/Merchant-Viet/ui/version.json")
if [[ ! "$MERCHANT_UI_VERSION" =~ ^[0-9]+\.[0-9]+\.[0-9]+-vi\.[0-9]+$ ]]; then
    printf 'Invalid UI version: %s\n' "$MERCHANT_UI_VERSION" >&2
    exit 1
fi
for asset in \
    'scripts/release/startup.html:src-tauri/shell/index.html' \
    'scripts/release/release-update.rs:src-tauri/src/release_update.rs' \
    'Merchant-Viet/ui/lib/daisyui/abi-theme.css:lib/daisyui/abi-theme.css'; do
    input="$repo/${asset%%:*}"
    destination="$source/${asset#*:}"
    if ! cmp -s -- "$input" "$destination"; then
        cp -- "$input" "$destination"
    fi
done
export CARGO_TARGET_DIR="${CARGO_TARGET_DIR:-$build_dir/target}"
export CARGO_TARGET_X86_64_PC_WINDOWS_GNU_LINKER="${CARGO_TARGET_X86_64_PC_WINDOWS_GNU_LINKER:-x86_64-w64-mingw32-gcc}"
target=x86_64-pc-windows-gnu
cargo build --manifest-path "$source/src-tauri/Cargo.toml" --locked --release \
    --target "$target" --bin abi-merchant-helper
native="$CARGO_TARGET_DIR/$target/release"

package_dir=$(mktemp -d "$build_dir/package.XXXXXX")
trap 'rm -rf -- "$package_dir"' EXIT
payload="$package_dir/payload"
mkdir -p -- "$payload/Merchant-Viet" "$(dirname -- "$output")"
cp -- "$native/abi-merchant-helper.exe" "$native/WebView2Loader.dll" "$payload/Merchant-Viet/"
cp -R -- "$repo/Merchant-Viet/ui" "$payload/Merchant-Viet/ui"
cp -- "$repo/LICENSE" "$repo/LICENSE-MIT" "$repo/README.md" "$payload/"

# Put the corresponding source and build inputs inside the single installer.
git -C "$source" archive --format=tar.gz --prefix=upstream-v3.3.0/ HEAD \
    > "$package_dir/upstream-v3.3.0.tar.gz"
python3 - "$repo" "$payload" "$package_dir" <<'PY'
import sys
from pathlib import Path
from zipfile import ZIP_DEFLATED, ZipFile

repo, payload, work = map(Path, sys.argv[1:])
with ZipFile(payload / "source.zip", "w", ZIP_DEFLATED, compresslevel=5) as archive:
    upstream = work / "upstream-v3.3.0.tar.gz"
    archive.write(upstream, upstream.name)
    for path in (
        "LICENSE", "LICENSE-MIT", "README.md", "Merchant-Viet/ui",
        "scripts/merge_tracker_merchant.py", "scripts/release", "tracker-merchant-catalog.json",
    ):
        local = repo / path
        for file in sorted(local.rglob("*")) if local.is_dir() else [local]:
            if file.is_file():
                archive.write(file, file.relative_to(repo))

paths = list(payload.rglob("*"))
with (work / "remove-payload.nsh").open("w", encoding="utf-8") as uninstall:
    for path in sorted(paths, key=lambda path: (-len(path.parts), path)):
        command = "RMDir" if path.is_dir() else "Delete"
        relative = str(path.relative_to(payload)).replace("/", "\\")
        uninstall.write(f'  {command} "$INSTDIR\\{relative}"\n')
PY

makensis -WX -V2 -INPUTCHARSET UTF8 "-DOUTPUT_FILE=$package_dir/installer.exe" \
    "-DPAYLOAD=$payload" "-DREMOVE_PAYLOAD=$package_dir/remove-payload.nsh" \
    "-DAPP_VERSION=$MERCHANT_UI_VERSION" "-DNUMERIC_VERSION=${MERCHANT_UI_VERSION/-vi./.}" \
    "$repo/scripts/release/installer.nsi"
mv -- "$package_dir/installer.exe" "$output"
printf '%s\n' "$output"
