export ZSH=/opt/omz
ZSH_THEME=$PREVIEW_THEME
plugins=()
if [[ $ZSH_THEME == emotty ]]; then
  plugins=(emoji emotty)
fi
zstyle ':omz:update' mode disabled
zstyle ':omz:alpha:lib:git' async-prompt no
source "$ZSH/oh-my-zsh.sh" > /tmp/startup 2>&1
alias ls='command ls --color=always --group-directories-first -x'
export LS_COLORS='di=34:fi=0'
autoload -Uz add-zle-hook-widget
preview_ready() {
  print -r -- "$PWD" >> /tmp/ready
}
add-zle-hook-widget line-init preview_ready
