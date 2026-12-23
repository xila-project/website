// Loads src/styles/theme-text-size.css after the stylesheets of
// starlight-theme-black. Starlight loads `customCss` before the files that the
// theme appends, so this plugin must be listed after the theme.
export function xilaThemeTextSize() {
  return {
    name: "xila-theme-text-size",
    hooks: {
      "config:setup"({ config, updateConfig }) {
        updateConfig({
          customCss: [
            ...(config.customCss ?? []),
            "./src/styles/theme-text-size.css",
          ],
        });
      },
    },
  };
}
