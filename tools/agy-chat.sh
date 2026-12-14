#!/bin/bash
# Giao việc cho agent của Antigravity IDE như người dùng: Cmd+L mở ô "Code with Agent", dán câu lệnh, bấm Enter.
# Dùng: tools/agy-chat.sh "câu lệnh"
# Cần: Antigravity IDE đang mở repo này; tiến trình chạy lệnh có quyền Accessibility để bấm phím.
# (Lệnh `antigravity-ide chat` không điền vào khung agent của Antigravity nên không dùng.)
set -e
[ -n "$1" ] || { echo "thiếu câu lệnh" >&2; exit 1; }
old=$(pbpaste 2>/dev/null || true)          # giữ lại clipboard của người dùng (chỉ chữ)
printf '%s' "$1" | pbcopy
osascript -e 'tell application id "com.google.antigravity-ide" to activate' -e 'delay 0.8' \
  -e 'tell application "System Events"' \
  -e '  keystroke "l" using command down' -e '  delay 1.2' \
  -e '  keystroke "v" using command down' -e '  delay 0.6' \
  -e '  key code 36' -e 'end tell'
sleep 1
printf '%s' "$old" | pbcopy
