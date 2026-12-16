set -euo pipefail
export PREVIEW_THEME=$1
bg=black fg=white
if [[ $2 != dark ]]; then bg=white fg=black; fi
if [[ $2 == light-variant ]]; then export "${SETTING:?}"; fi
clock=(env LD_PRELOAD=/opt/clock.so FAKETIME='2026-12-16 14:35:20' FAKETIME_DONT_FAKE_MONOTONIC=1)
if [[ ${3:-} == probe ]]; then
    "${clock[@]}" zsh -fc 'print -P "%D{%Y-%m-%d} %*"; date "+%F %T"'
    exit
fi
mkdir Documents Downloads projects
touch notes.txt todo.md
git init -q -b main projects/atlas
(
    cd projects/atlas
    echo atlas > README.md
    git add README.md
    GIT_AUTHOR_DATE='2026-12-15T10:00:00Z' GIT_COMMITTER_DATE='2026-12-15T10:00:00Z' \
        git -c user.name=Alex -c user.email=alex@example.org commit -qm Initial
    echo edit >> README.md
)
cp /opt/session.zsh .zshrc
Xvfb :99 -screen 0 2000x1600x24 -nolisten tcp -dpi 96 >&2 &
until [[ -S /tmp/.X11-unix/X99 ]]; do sleep .01; done
args=()
i=0
for color in $TANGO; do
    args+=(-xrm "XTerm*color$i: $color")
    ((i+=1))
done
xterm -geometry 80x28+0+0 -fa 'JetBrainsMonoNL Nerd Font Mono' -fs 24 -b 0 -bw 0 \
    -bg "$bg" -fg "$fg" -cr "$fg" +sb +bc -u8 -tn xterm-256color \
    -xrm "XTerm*vt100.Translations: #override <Key>F12: print-immediate()" \
    -xrm "XTerm*printFileImmediate: /tmp/screen" \
    -xrm 'XTerm*boldColors: false' -xrm 'XTerm*cursorBlink: false' "${args[@]}" \
    -e "${clock[@]}" zsh -i >&2 &
win=$(xdotool search --sync --onlyvisible --class XTerm | head -1)
xdotool windowfocus "$win"
touch /tmp/ready
wait_prompt() {
    for attempt in {1..150}; do
        if [[ $(wc -l < /tmp/ready) -ge $1 ]]; then return; fi
        sleep .02
    done
    cat /tmp/startup >&2
    echo "timeout on prompt $1" >&2
    exit 1
}
if [[ ${3:-} == stall ]]; then wait_prompt 99; fi
wait_prompt 1
if [[ -s /tmp/startup ]]; then cat /tmp/startup >&2; exit 1; fi
n=1
for cmd in ls 'cd projects/atlas' false; do
    xdotool type --delay 1 "$cmd"
    xdotool key Return
    ((n+=1))
    wait_prompt "$n"
done
diff -u <(printf '%s\n' "$HOME" "$HOME" "$HOME/projects/atlas" "$HOME/projects/atlas") /tmp/ready >&2
xdotool key F12
for attempt in {1..50}; do
    if compgen -G '/tmp/screen*' >/dev/null; then break; fi
    sleep .02
done
# The emulator's text dump lets us reject clipped sessions before cropping pixels.
screen=$(cat /tmp/screen*)
if ! grep -Fq 'Documents  Downloads  projects  notes.txt  todo.md' <<< "$screen" ||
   ! grep -Fq 'cd projects/atlas' <<< "$screen" || ! grep -Fq 'false' <<< "$screen" ||
   ! grep -Fq 'ls' <<< "$screen" || grep -Ei 'command not found|no such file|permission denied' <<< "$screen"; then
    echo "$screen" >&2
    exit 1
fi
import -window "$win" /tmp/first.ppm
sleep .05
import -window "$win" /tmp/last.ppm
cmp /tmp/first.ppm /tmp/last.ppm >&2
# Include the cursor even when the last input line contains only whitespace.
geometry=$(convert /tmp/last.ppm -bordercolor "$bg" -border 1 -format '%w %h %@' info:)
[[ $geometry =~ ^([0-9]+)\ ([0-9]+)\ [0-9]+x([0-9]+)\+[0-9]+\+([0-9]+)$ ]]
width=$((BASH_REMATCH[1] - 2))
row=$(((BASH_REMATCH[2] - 2) / 28))
ink=${BASH_REMATCH[3]}
top=$((BASH_REMATCH[4] - 1))
start=$((top / row))
end=$(((top + ink + row - 1) / row))
if (( end >= 28 || end - start < 5 )); then
    echo "Unexpected terminal extent: $geometry" >&2
    exit 1
fi
convert /tmp/last.ppm -crop "${width}x$(((end-start)*row))+0+$((start*row))" +repage \
    -bordercolor "$bg" -border 32 -depth 8 -strip png:-
