import { remarkApiLinks } from "./scripts/remark-api-links.mjs";
import { rehypeLinkIcons } from "./scripts/rehype-link-icons.mjs";
import { remarkD2Preamble } from "./scripts/remark-d2-preamble.mjs";
import { rehypeDiagramSvg } from "./scripts/rehype-diagram-svg.mjs";
import {
  getApiCustomSitemaps,
  xilaApiSitemap,
} from "./scripts/api-sitemap.mjs";
import { getPagefindOptions, xilaSearch } from "./scripts/search-index.mjs";
import { defineConfig } from "astro/config";
import starlight from "@astrojs/starlight";
import starlightThemeBlack from "starlight-theme-black";
import sitemap from "@astrojs/sitemap";
import astroD2 from "astro-d2";
import { sidebar } from "./scripts/sidebar.mjs";
import { BOARD_FLASHER_PAGE } from "./src/data/demonstration-entries.ts";
import { DEMONSTRATION_PAGE } from "./src/data/demonstration-locales.ts";

const site = "https://www.xila.dev";
const shareImage = `${site}/images/xila-social-1280x640.png`;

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
  "/reference/container-runtime",
  "/docs",
];

const headerLink = { "data-header-link": "" };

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
    // binary. The fonts only serve the measurement of the labels.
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
      description: "An open-source operating system for embedded world",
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
          // The theme renders a flat list. On desktop, HeaderNav.astro
          // replaces it with its own header items. The mobile menu keeps this
          // list, and SiteTitle.astro marks the current item in it: the
          // data-header-link attribute selects the items to mark.
          navLinks: [
            { label: "Why Xila", link: "/why-xila/", attrs: headerLink },
            {
              label: "Documentation",
              link: "/documentation/",
              attrs: headerLink,
            },
            { label: "Tutorials", link: "/tutorials/", attrs: headerLink },
            { label: "How-to guides", link: "/how-to/", attrs: headerLink },
            { label: "Reference", link: "/reference/", attrs: headerLink },
            { label: "Explanation", link: "/explanation/", attrs: headerLink },
            { label: "Packages", link: "/packages/", attrs: headerLink },
            {
              label: "Demonstration",
              link: DEMONSTRATION_PAGE,
              attrs: headerLink,
            },
            {
              label: "Demonstration on a board",
              link: BOARD_FLASHER_PAGE,
              attrs: headerLink,
            },
          ],
        }),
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
      // Plain code frames: shell blocks get no terminal title bar.
      expressiveCode: { defaultProps: { frame: "code" } },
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
        {
          tag: "script",
          attrs: {
            defer: true,
            src: "https://s.anneraud.fr/script.js",
            "data-website-id": "6fc0fbb0-ef68-4fd0-bf13-6a48ef2b68e6",
          },
        },
        // Share preview for every Starlight page. Social sites need an absolute URL.
        // Starlight already sets twitter:card to summary_large_image.
        ...[
          { property: "og:image", content: shareImage },
          { property: "og:image:width", content: "1280" },
          { property: "og:image:height", content: "640" },
          { property: "og:image:alt", content: "The Xila logo and name" },
          { name: "twitter:image", content: shareImage },
          { name: "twitter:image:alt", content: "The Xila logo and name" },
        ].map((attrs) => ({ tag: "meta", attrs })),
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
  ],
});
