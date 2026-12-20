import sharp from "sharp";

export function getStaticPaths() {
  return ["32", "180", "192", "512"].map((size) => ({ params: { size } }));
}

export async function GET({ params }: { params: { size: string } }) {
  const image = await sharp("public/images/favicon.svg", { density: 512 })
    .resize(Number(params.size))
    .flatten({ background: "#f5f4f0" })
    .png()
    .toBuffer();
  return new Response(new Uint8Array(image), {
    headers: { "Content-Type": "image/png" },
  });
}
