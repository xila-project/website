import { pluginLineNumbers } from "@expressive-code/plugin-line-numbers";

export default {
  plugins: [pluginLineNumbers()],
  defaultProps: {
    frame: "code",
    wrap: true,
    showLineNumbers: false,
    overridesByLang: {
      "sh,bash,zsh": { frame: "terminal", title: "Host terminal" },
    },
  },
  styleOverrides: {
    borderRadius: "var(--xila-radius-large)",
    codeForeground: "var(--foreground)",
    gutterForeground: "var(--muted-foreground)",
    uiFontFamily: "var(--sl-font-mono)",
    uiFontSize: "var(--xila-text-label)",
    textMarkers: {
      backgroundOpacity: "16%",
      indicatorOpacity: "100%",
    },
    frames: {
      editorActiveTabForeground: "var(--foreground)",
      editorActiveTabIndicatorBottomColor: "var(--xila-signal)",
      editorActiveTabIndicatorHeight: "2px",
      terminalTitlebarBackground: "var(--muted)",
      terminalTitlebarForeground: "var(--foreground)",
      terminalTitlebarBorderBottomColor: "var(--border)",
      terminalIcon: `url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 20 16'%3E%3Cpath d='m2 3 5 5-5 5m7 0h9' fill='none' stroke='black' stroke-width='2'/%3E%3C/svg%3E")`,
      terminalTitlebarDotsForeground: "var(--xila-signal-text)",
      terminalTitlebarDotsOpacity: "1",
      inlineButtonForeground: "var(--muted-foreground)",
    },
  },
};
