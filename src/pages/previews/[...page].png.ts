import { resolve } from "node:path";
import { getCollection } from "astro:content";
import sharp from "sharp";

export async function getStaticPaths() {
  const pages = await getCollection("docs", ({ data }) => !data.draft);
  return pages.map(({ id, data }) => ({
    params: { page: id || "index" },
    props: { title: data.title, line: data.previewLine },
  }));
}

// The static Montserrat instance retains the family name of the variable font.
async function lettering(value: string, size: number, colour: string) {
  const text = value
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;");
  return sharp({
    text: {
      text: `<span foreground="${colour}">${text}</span>`,
      fontfile: resolve("src/diagrams/fonts/Montserrat-bold.ttf"),
      font: `Montserrat Thin, Bold ${size}`,
      width: 1040,
      rgba: true,
    },
  })
    .png()
    .toBuffer({ resolveWithObject: true });
}

const artwork =
  Buffer.from(`<svg width="1200" height="630" xmlns="http://www.w3.org/2000/svg">
  <rect width="1200" height="630" fill="#101112"/>
  <path stroke="#36383a" stroke-width="3" fill="none" d="M340 100h300l64 64h496M340 120h290l64 64h506M0 470h450l64 64h686"/>
  <path stroke="#ff7044" stroke-width="4" fill="none" d="M340 80h310l64 64h235l98-98h153M290 554h660l96-96h154"/>
  <path fill="#ff7044" d="M330 70h20v20h-20zM280 544h20v20h-20z"/>
</svg>`);

export async function GET({
  props,
}: {
  props: { title: string; line?: string };
}) {
  const heading = await lettering(props.title, 68, "#f7f7f5");
  if (heading.info.height > 260)
    throw new Error(`Preview title is too tall: ${props.title}`);
  const domain = await lettering("www.xila.dev", 22, "#f7f7f5");
  const line = props.line
    ? await lettering(props.line, 31, "#c4c5c6")
    : undefined;
  // The title, and the line under it, share the centre of the card.
  const gap = 28;
  const block = heading.info.height + (line ? gap + line.info.height : 0);
  if (block > 300) throw new Error(`Preview text is too tall: ${props.title}`);
  const top = Math.round(325 - block / 2);
  const image = await sharp(artwork)
    .composite([
      { input: "public/images/xila-horizontal-white.svg", top: 62, left: 80 },
      { input: heading.data, left: 80, top },
      ...(line
        ? [
            {
              input: line.data,
              left: 80,
              top: top + heading.info.height + gap,
            },
          ]
        : []),
      { input: domain.data, left: 80, top: 544 },
    ])
    .png()
    .toBuffer();
  return new Response(new Uint8Array(image), {
    headers: { "Content-Type": "image/png" },
  });
}
