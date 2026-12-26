#!/bin/zsh
# Makes the files to download, in dist/: one for Mac and one for Windows, each with a Python of its own.
# Run it on a Mac: release/build.sh [mac-arm64] [mac-x86_64] [windows]. Without a choice all are made.
set -eu
cd -- "${0:A:h}/.."
from=https://github.com/astral-sh/python-build-standalone/releases/download/20261215
version=3.13.18
kept=${PARAPLUI_CACHE:-$HOME/Library/Caches/paraplui-release}
typeset -A system sum
system=(mac-arm64 aarch64-apple-darwin mac-x86_64 x86_64-apple-darwin windows x86_64-pc-windows-msvc)
# From SHA256SUMS of the same release. A new version of Python needs new sums.
sum=(mac-arm64 d48c41b0e03bb060c3a87e18b00e4b1947671fb0286fa6c9066e1637f40c82c8
     mac-x86_64 f42a1c210e73a27dcbecb5bafc0ef6733b5d9f2606c73fc714ecef3e3428cfc0
     windows 8eeb270d51cc9cd544cb6c314719f170b251859b61016ec7915494d016ef5932)
work=$(mktemp -d)
trap 'rm -rf "$work"' EXIT
mkdir -p "$kept" dist

for target in ${@:-mac-arm64 mac-x86_64 windows}; do
  file="$kept/python-$version-$target.tar.gz"
  [[ -f "$file" ]] || { curl -fL --retry 3 -o "$file.part" "$from/cpython-$version%2B${from:t}-${system[$target]}-install_only_stripped.tar.gz"; mv "$file.part" "$file"; }
  [[ "$(shasum -a 256 "$file" | cut -d' ' -f1)" == "${sum[$target]}" ]] || { echo "The sum of $file is not the expected one. Remove it and try again."; exit 1; }
  out="$work/$target/Paraplui"
  mkdir -p "$out"
  tar -xzf "$file" -C "$work/$target"
  # Named one by one, so that nothing personal can come along.
  for part in agents docs organizer tests web README.md LICENSE AGENTS.md CLAUDE.md plan .gitignore; do ditto "$part" "$out/$part"; done
  find "$out" \( -name __pycache__ -o -name .DS_Store \) -prune -exec rm -rf {} +
  python="$work/$target/python"
  if [[ $target == windows ]]; then
    rm -rf "$python/include" "$python/libs" "$python/Scripts" "$python/Lib/"{ensurepip,idlelib,test,turtledemo,site-packages}
    cp Paraplui.cmd plan.cmd "$out"
    mv "$python" "$out/python"
  else
    # The dialogs of the Mac are used there, so Tk is left out.
    lib="$python/lib/python${version%.*}"
    rm -rf "$python/include" "$python/share" "$python/lib/"{pkgconfig,itcl*,tcl*,thread*,tk*,libtcl*} "$lib/"{ensurepip,idlelib,test,tkinter,turtledemo,site-packages} "$lib/lib-dynload/"_tkinter*
    ditto mac "$out/mac"
    ( cd "$out" && mac/build.sh "$python" >/dev/null )
  fi
  rm -f "dist/Paraplui-$target.zip"
  ( cd "$work/$target" && ditto -c -k --norsrc --noextattr --keepParent Paraplui "$OLDPWD/dist/Paraplui-$target.zip" )
  echo "Done: dist/Paraplui-$target.zip"
done
