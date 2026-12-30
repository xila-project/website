import { defineCollection, z } from "astro:content";
import { docsLoader } from "@astrojs/starlight/loaders";
import { docsSchema } from "@astrojs/starlight/schema";

const docs = defineCollection({
  loader: docsLoader(),
  schema: docsSchema({
    extend: z.object({
      docType: z.string().optional(),
      // One line under the title on the preview picture of a shared link.
      previewLine: z.string().max(70).optional(),
      // The buttons at the start of a page: copy, ask, previous and next.
      showMarkdownActions: z.boolean().default(true),
    }),
  }),
});

export const collections = { docs };
