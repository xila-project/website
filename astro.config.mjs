import { xilaMarkdown } from "./scripts/documentation-markdown.mjs";
import { remarkApiLinks } from "./scripts/remark-api-links.mjs";
import { rehypeLinkIcons } from "./scripts/rehype-link-icons.mjs";
import { remarkD2Preamble } from "./scripts/remark-d2-preamble.mjs";
import { rehypeDiagramSvg } from "./scripts/rehype-diagram-svg.mjs";
import {
  getApiCustomSitemaps,
  xilaApiSitemap,
} from "./scripts/api-sitemap.mjs";
import { getPagefindOptions, xilaSearch } from "./scripts/search-index.mjs";
import { xilaThemeTextSize } from "./scripts/theme-text-size.mjs";
import { defineConfig } from "astro/config";
import starlight from "@astrojs/starlight";
import starlightThemeBlack from "starlight-theme-black";
import sitemap from "@astrojs/sitemap";
import astroD2 from "astro-d2";
import { sidebar } from "./scripts/sidebar.mjs";
const site = "https://www.xila.dev";

// Documentation pages that moved to another URL. Each old URL has a custom
// redirect page (src/pages/... rendering src/components/LegacyRedirect.astro)
// that keeps the URL fragment working. The redirect pages stay out of the
// sitemap.
const movedDocumentation = [
  "/how-to/run-nano-33-ble",
  "/how-to/flash-wt32-sc01",
  "/how-to/validate-core",
  "/how-to/run-container-guest",
  "/how-to/reset-browser-storage",
  "/how-to/package-application",
  "/how-to/submit-package",
  "/reference/container-runtime",
  "/explanation/architecture/components",
  "/explanation/architecture/executables/calculator",
  "/explanation/architecture/executables/clock",
  "/explanation/architecture/executables/pixel_painter",
  "/explanation/architecture/executables/synth",
  "/explanation/architecture/executables/text_editor",
  "/explanation/architecture/executables/weather",
  "/docs",
  "/hardware",
  "/why-xila",
];

export default defineConfig({
  site,
  trailingSlash: "ignore",
  // The directories of the two APIs have no page of rustdoc: they lead to the
  // crate roots. Astro writes a page with a link for each of them.
  redirects: {
    "/api/host": "/api/host/xila/index.html",
    "/api/guest": "/api/guest/wasm/index.html",
  },
  markdown: {
    remarkPlugins: [remarkD2Preamble, remarkApiLinks],
    rehypePlugins: [rehypeDiagramSvg, rehypeLinkIcons],
  },
  integrations: [
    // The sitemap index lists sitemap-api.xml, which xilaApiSitemap() writes
    // from the API index. It must come after sitemap().
    sitemap({
      customSitemaps: getApiCustomSitemaps(site),
      filter: (page) =>
        !movedDocumentation.includes(new URL(page).pathname.replace(/\/$/, "")),
    }),
    xilaApiSitemap(),
    // D2 renders the code fences with the language `d2` to inline SVG at
    // build time. D2.js runs D2 as WebAssembly, so the build needs no `d2`
    // binary. D2 uses these fonts to measure labels.
    astroD2({
      inline: true,
      layout: "elk",
      pad: 8,
      theme: { default: "0", dark: false },
      experimental: { useD2js: true },
      fonts: {
        regular: "src/diagrams/fonts/Montserrat-regular.ttf",
        italic: "src/diagrams/fonts/Montserrat-italic.ttf",
        bold: "src/diagrams/fonts/Montserrat-bold.ttf",
        semibold: "src/diagrams/fonts/Montserrat-semibold.ttf",
      },
    }),
    starlight({
      title: "Xila",
      description:
        "Xila is an open-source operating system for microcontrollers.",
      favicon: "/images/favicon.svg",
      // The horizontal lockup of the brand: the symbol and the name in one
      // reviewed drawing, in place of the symbol and a text title.
      logo: {
        light: "./public/images/xila-horizontal-ink.svg",
        dark: "./public/images/xila-horizontal-white.svg",
        replacesTitle: true,
      },
      plugins: [
        starlightThemeBlack({
          // Honour `collapsed` on sidebar groups; without it every nested
          // Architecture group is always expanded.
          sidebar: { useDropdowns: true },
          // Remove two entries of the "Copy page" menu. They are of no use to
          // a reader of the documentation.
          docs: {
            showMarkdownActions: { agents: { v0: false, scira: false } },
          },
        }),
        xilaThemeTextSize(),
      ],
      customCss: [
        "./src/styles/xila.css",
        "./src/styles/page-icons.css",
        "./src/styles/diagrams.css",
      ],
      lastUpdated: true,
      // scripts/search-index.mjs writes the search index of the API items;
      // the search merges it with the index of the pages.
      pagefind: getPagefindOptions(),
      social: [
        {
          icon: "github",
          label: "GitHub",
          href: "https://github.com/xila-project",
        },
        {
          icon: "matrix",
          label: "Matrix",
          href: "https://matrix.to/#/#xila:anneraud.fr",
        },
      ],
      editLink: {
        baseUrl: "https://github.com/xila-project/website/edit/main/",
      },
      sidebar,
      head: [
        // Runs before the page is drawn: marks that scripts run, so controls
        // that need a script can show, and applies the stored Datasheet mode
        // (decision record 0028) without a layout shift. Storage can be
        // unavailable, for example in a private window.
        {
          tag: "script",
          content:
            'document.documentElement.dataset.xilaScript="";try{if(localStorage.getItem("xila-datasheet")==="on")document.documentElement.dataset.datasheet="on"}catch{}',
        },
        // The two faces of the site (decision record 0023). The text face and
        // the code face are needed on every page, so they load first.
        { tag: "link", attrs: { rel: "stylesheet", href: "/fonts/fonts.css" } },
        ...["Montserrat-normal", "GeistMono-normal"].map((name) => ({
          tag: "link",
          attrs: {
            rel: "preload",
            href: `/fonts/${name}.woff2`,
            as: "font",
            type: "font/woff2",
            crossorigin: "",
          },
        })),
        {
          tag: "link",
          attrs: { rel: "stylesheet", href: "/styles/api-colors.css" },
        },
        // The website runs only scripts that it serves itself. This is the
        // released Umami script; the events go to the analytics server.
        {
          tag: "script",
          attrs: {
            async: true,
            src: "/scripts/umami.js",
            "data-host-url": "https://s.anneraud.fr",
            "data-website-id": "6fc0fbb0-ef68-4fd0-bf13-6a48ef2b68e6",
          },
        },
        // The page background of each theme (decision record 0023), one for
        // each colour scheme of the visitor's system.
        {
          tag: "meta",
          attrs: {
            name: "theme-color",
            content: "#FFFFFF",
            media: "(prefers-color-scheme: light)",
          },
        },
        {
          tag: "meta",
          attrs: {
            name: "theme-color",
            content: "#101112",
            media: "(prefers-color-scheme: dark)",
          },
        },
      ],
      components: {
        Banner: "./src/components/Banner.astro",
        EditLink: "./src/components/EditLink.astro",
        Hero: "./src/components/Hero.astro",
        Footer: "./src/components/Footer.astro",
        // Starlight's head without the Geist preloads of the theme.
        Head: "./src/components/Head.astro",
        Header: "./src/components/Header.astro",
        LastUpdated: "./src/components/LastUpdated.astro",
        MarkdownContent: "./src/components/MarkdownContent.astro",
        PageSidebar: "./src/components/PageSidebar.astro",
        PageTitle: "./src/components/PageTitle.astro",
        Search: "./src/components/Search.astro",
        Sidebar: "./src/components/Sidebar.astro",
        SiteTitle: "./src/components/SiteTitle.astro",
        // Local replacement for the theme's ThemeSelect override, which calls
        // the StarlightThemeProvider global that Starlight 0.43 removed.
        ThemeSelect: "./src/components/ThemeSelect.astro",
      },
    }),
    xilaSearch(),
    xilaMarkdown(site),
  ],
});
