import { pluginLineNumbers } from "@expressive-code/plugin-line-numbers";

/** Marks a block whose title starts with "Xila": a device prints it. */
const deviceBlocks = {
  name: "Device blocks",
  hooks: {
    postprocessRenderedBlockGroup({ renderedGroupContents, renderData }) {
      if (
        renderedGroupContents.some(({ codeBlock }) =>
          codeBlock.props.title?.startsWith("Xila"),
        )
      )
        renderData.groupAst.properties.dataDevice = "";
    },
  },
};

export default {
  themes: ["github-dark-default", "github-light-default"],
  plugins: [pluginLineNumbers(), deviceBlocks],
  defaultProps: {
    frame: "code",
    wrap: true,
    showLineNumbers: false,
    overridesByLang: {
      "sh,bash,zsh": { frame: "terminal", title: "Host terminal" },
    },
  },
  // src/styles/documentation.css gives the grounds.
  styleOverrides: {
    borderRadius: "var(--xila-radius-control)",
    borderWidth: "0px",
    codeFontFamily: "var(--xila-font-mono)",
    codeFontSize: "0.875rem",
    codeForeground: "var(--foreground)",
    codeLineHeight: "1.7",
    codePaddingBlock: "1rem",
    codePaddingInline: "1.25rem",
    gutterForeground: "var(--muted-foreground)",
    uiFontFamily: "var(--xila-font)",
    uiFontSize: "var(--xila-text-label)",
    textMarkers: { backgroundOpacity: "16%", indicatorOpacity: "100%" },
    frames: {
      frameBoxShadowCssValue: "none",
      terminalTitlebarBorderBottomColor: "transparent",
    },
  },
};
