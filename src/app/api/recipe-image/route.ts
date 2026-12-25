import { NextRequest } from "next/server";

const CURATED_FOOD_IMAGES: Array<{ keywords: string[]; url: string }> = [
  {
    keywords: ["rendang", "daging", "sapi", "rawon", "semur", "empal"],
    url: "https://images.unsplash.com/photo-1544025162-d76694265947?w=800&auto=format&fit=crop&q=80",
  },
  {
    keywords: ["nasi goreng", "nasi", "fried rice", "uduk", "liwet", "kuning"],
    url: "https://images.unsplash.com/photo-1512058564366-18510be2db19?w=800&auto=format&fit=crop&q=80",
  },
  {
    keywords: ["soto", "sup", "sop", "bakso", "kuah", "sayur asem", "lodeh"],
    url: "https://images.unsplash.com/photo-1547592166-23ac45744acd?w=800&auto=format&fit=crop&q=80",
  },
  {
    keywords: ["gado", "pecel", "sayur", "tumis", "kangkung", "urap", "lalapan"],
    url: "https://images.unsplash.com/photo-1512621776951-a57141f2eefd?w=800&auto=format&fit=crop&q=80",
  },
  {
    keywords: ["cendol", "es ", "minuman", "jus", "kolak", "wedang", "teh", "kopi", "dessert"],
    url: "https://images.unsplash.com/photo-1563805042-7684c019e1cb?w=800&auto=format&fit=crop&q=80",
  },
  {
    keywords: ["ayam", "bebek", "sate", "ungkep", "bakar", "penyet"],
    url: "https://images.unsplash.com/photo-1598515214211-89d3c73ae83b?w=800&auto=format&fit=crop&q=80",
  },
  {
    keywords: ["ikan", "udang", "seafood", "lele", "gurame", "tongkol", "cumi"],
    url: "https://images.unsplash.com/photo-1519708227418-c8fd9a32b7a2?w=800&auto=format&fit=crop&q=80",
  },
  {
    keywords: ["mie", "mi ", "bihun", "kwetiau"],
    url: "https://images.unsplash.com/photo-1569718212165-3a8278d5f624?w=800&auto=format&fit=crop&q=80",
  },
  {
    keywords: ["tempe", "tahu", "telur", "orek", "balado"],
    url: "https://images.unsplash.com/photo-1546069901-ba9599a7e63c?w=800&auto=format&fit=crop&q=80",
  },
];

const DEFAULT_FOOD_IMAGE =
  "https://images.unsplash.com/photo-1504674900247-0877df9cc836?w=800&auto=format&fit=crop&q=80";

function getFallbackImage(query: string): string {
  const lower = query.toLowerCase();
  const match = CURATED_FOOD_IMAGES.find((item) =>
    item.keywords.some((kw) => lower.includes(kw))
  );
  return match?.url || DEFAULT_FOOD_IMAGE;
}

async function fetchWikipediaImage(query: string): Promise<string | null> {
  const cleanTitle = encodeURIComponent(query.trim());
  const endpoints = [
    `https://id.wikipedia.org/api/rest_v1/page/summary/${cleanTitle}`,
    `https://en.wikipedia.org/api/rest_v1/page/summary/${cleanTitle}`,
  ];

  for (const url of endpoints) {
    try {
      const res = await fetch(url, {
        headers: { "User-Agent": "DapurPintar/1.0" },
        next: { revalidate: 86400 },
      });
      if (!res.ok) continue;
      const data = (await res.json()) as {
        originalimage?: { source?: string };
        thumbnail?: { source?: string };
      };
      const img = data.originalimage?.source || data.thumbnail?.source;
      if (img) return img;
    } catch {
      // Try next endpoint
    }
  }
  return null;
}

export async function GET(request: NextRequest) {
  const query = request.nextUrl.searchParams.get("q") || "";
  if (!query.trim()) {
    return Response.json({ imageUrl: DEFAULT_FOOD_IMAGE });
  }

  const wikiImage = await fetchWikipediaImage(query);
  const imageUrl = wikiImage || getFallbackImage(query);

  return Response.json(
    { imageUrl, source: wikiImage ? "wikipedia" : "curated" },
    {
      headers: {
        "Cache-Control": "public, s-maxage=86400, stale-while-revalidate=604800",
      },
    }
  );
}
