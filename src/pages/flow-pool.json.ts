import type { APIRoute } from "astro";
import { flowThumbnail, getAllLqPhotos } from "../utils/gallery-meta";

export const GET: APIRoute = async () => {
  const pool = await Promise.all(
    getAllLqPhotos().map(async ({ url, slug }) => ({
      u: await flowThumbnail(url),
      s: slug,
    })),
  );
  return new Response(JSON.stringify(pool), {
    headers: {
      "Content-Type": "application/json; charset=utf-8",
    },
  });
};
