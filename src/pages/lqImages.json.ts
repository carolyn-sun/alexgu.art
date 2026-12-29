import type { APIRoute } from "astro";

import { getAllLqPhotos } from "../utils/gallery-meta";

export const GET: APIRoute = () => {
  const urls = getAllLqPhotos().map(({ url }) => url);
  return new Response(JSON.stringify(urls), {
    headers: {
      "Content-Type": "application/json; charset=utf-8",
    },
  });
};
