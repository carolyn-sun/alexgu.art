import type { APIRoute } from "astro";
import { getAllLqPhotos } from "../utils/gallery-meta";

export const GET: APIRoute = () => {
  const pool = getAllLqPhotos().map(({ url, slug }) => ({ u: url, s: slug }));
  return new Response(JSON.stringify(pool), {
    headers: {
      "Content-Type": "application/json; charset=utf-8",
    },
  });
};
