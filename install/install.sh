#!/usr/bin/env bash
set -euo pipefail

TARGET="${1:-all}"
REPO_ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"

echo "Installing npm dependencies in $REPO_ROOT..."
(cd "$REPO_ROOT" && npm install --no-audit --no-fund)

link_skill() {
  local dest="$1"
  mkdir -p "$(dirname "$dest")"
  rm -rf "$dest"
  ln -s "$REPO_ROOT" "$dest"
  echo "  [LINK] $dest -> $REPO_ROOT"
}

case "$TARGET" in
  all)
    link_skill "$HOME/.claude/skills/motion-reel"
    link_skill "$HOME/.codex/skills/motion-reel"
    link_skill "$HOME/.gemini/skills/motion-reel"
    link_skill "$HOME/.cursor/skills/motion-reel"
    ;;
  claude) link_skill "$HOME/.claude/skills/motion-reel" ;;
  codex)  link_skill "$HOME/.codex/skills/motion-reel" ;;
  gemini) link_skill "$HOME/.gemini/skills/motion-reel" ;;
  cursor) link_skill "$HOME/.cursor/skills/motion-reel" ;;
  *)
    echo "Usage: $0 [all|claude|codex|gemini|cursor]"
    exit 1
    ;;
esac

echo ""
echo "Running environment check..."
node "$REPO_ROOT/scripts/cli.mjs" doctor
