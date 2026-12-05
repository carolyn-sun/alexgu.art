import type { APIRoute } from "astro";

interface AssetModule {
  default: string | { src: string };
}

const lqModules = import.meta.glob<AssetModule>("../../docs/**/*_lq.jpeg", {
  eager: true,
});

export const GET: APIRoute = () => {
  const urls = Object.entries(lqModules)
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([, mod]) =>
      typeof mod.default === "string" ? mod.default : mod.default.src,
    )
    .filter((src): src is string => Boolean(src));

  return new Response(JSON.stringify(urls), {
    headers: {
      "Content-Type": "application/json; charset=utf-8",
    },
  });
};
