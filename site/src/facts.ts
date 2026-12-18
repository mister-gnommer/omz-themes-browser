export type FactInfo = {
  /** Key in a catalog entry's `tags`. */
  key: string;
  label: string;
  description: string;
  group: string;
};

/** Every fact the page filters on, in display order. */
export const FACTS: readonly FactInfo[] = [
  { key: "two-line", label: "Two lines", description: "The prompt spans two or more lines, including an info line printed above it.", group: "Layout" },
  { key: "right-prompt", label: "Right prompt", description: "Shows something on the right edge of the line.", group: "Layout" },
  { key: "user", label: "User name", description: "Shows the user name, even if only over SSH or as root.", group: "Content" },
  { key: "host", label: "Host name", description: "Shows the machine name, even if only over SSH.", group: "Content" },
  { key: "time", label: "Clock", description: "Shows the time of day. A date or a command duration doesn't count.", group: "Content" },
  { key: "exit-status", label: "Failed command", description: "The prompt changes after a command fails, by code, symbol or color.", group: "Content" },
  { key: "git-branch", label: "Git branch", description: "Shows the current branch name.", group: "Git" },
  { key: "git-status", label: "Git status", description: "Marks a dirty, staged, ahead or behind repository, by a symbol or a color.", group: "Git" },
  { key: "path-full", label: "Full path", description: "Can show the whole working directory, with or without ~.", group: "Path" },
  { key: "path-short", label: "Short path", description: "Can show a shortened path: the last folders, a truncated path, or a path inside the repository.", group: "Path" },
  { key: "venv", label: "Python env", description: "Shows the active virtualenv or conda environment.", group: "Environment" },
  { key: "language-version", label: "Language version", description: "Shows a language or runtime version, such as Ruby, Node or Python.", group: "Environment" },
  { key: "nerd-font", label: "Needs Nerd Font", description: "Uses icons that only render with a Nerd Font or a patched font.", group: "Font" },
  { key: "light-friendly", label: "Light background", description: "Every colored part of the prompt stays readable on a light background.", group: "Background" },
  { key: "dark-friendly", label: "Dark background", description: "Every colored part of the prompt stays readable on a dark background.", group: "Background" },
  { key: "light-variant", label: "Light variant", description: "Offers a setting for light terminals, independent of contrast.", group: "Background" },
];

/** Fact keys in display order. */
export const FACT_KEYS: readonly string[] = FACTS.map((f) => f.key);
