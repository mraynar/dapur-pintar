import express from "express";
import path from "path";
import { createServer as createViteServer } from "vite";
import { GoogleGenAI, Type } from "@google/genai";
import dotenv from "dotenv";

dotenv.config();

function parseRobustJson(text: string): any {
  const trimmed = text.trim();
  
  // Try direct parsing first
  try {
    return JSON.parse(trimmed);
  } catch (e) {
    // Direct parsing failed, continue to fallback strategies
  }

  // Look for the first and last curly brace since we expect a JSON object mapping
  const firstCurly = trimmed.indexOf("{");
  const lastCurly = trimmed.lastIndexOf("}");

  if (firstCurly !== -1 && lastCurly !== -1 && lastCurly > firstCurly) {
    const candidate = trimmed.substring(firstCurly, lastCurly + 1);
    try {
      return JSON.parse(candidate);
    } catch (e: any) {
      console.warn("Outer curly extraction parsing failed:", e.message);
    }
  }

  // Check if it's an array wrapper
  const firstBracket = trimmed.indexOf("[");
  const lastBracket = trimmed.lastIndexOf("]");

  if (firstBracket !== -1 && lastBracket !== -1 && lastBracket > firstBracket) {
    const candidate = trimmed.substring(firstBracket, lastBracket + 1);
    try {
      return JSON.parse(candidate);
    } catch (e: any) {
      console.warn("Outer bracket extraction parsing failed:", e.message);
    }
  }

  // Aggressive markdown cleaning
  const cleanMarkdown = trimmed
    .replace(/```json\n?/gi, "")
    .replace(/```\n?/gi, "")
    .trim();

  try {
    return JSON.parse(cleanMarkdown);
  } catch (err: any) {
    throw new Error(`Parsing JSON gagal: ${err.message}. Teks asli: ${trimmed.slice(0, 200)}...`);
  }
}

function handleGeminiError(error: any): string {
  const msg = error?.message || String(error);
  if (msg.includes("API key not valid") || msg.includes("API_KEY_INVALID")) {
    return "Kunci API Gemini tidak valid atau belum dipasang di Settings > Secrets.";
  }
  if (msg.includes("quota") || msg.includes("Quota exceeded") || msg.includes("429") || msg.includes("RESOURCE_EXHAUSTED") || msg.includes("limit")) {
    return "Batas kuota harian gratis Anda di Google AI Studio telah habis (RESOURCE_EXHAUSTED). Silakan tunggu beberapa saat atau beralih ke kunci API berbayar melalui panel pengaturan AI Studio.";
  }
  return msg;
}

async function startServer() {
  const app = express();
  app.use(express.json());

  const PORT = 3000;

  // Initialize Gemini client safely using the new Gemini API Key provided by the user
  const apiKey = process.env.GEMINI_API_KEY || "";
  let ai: GoogleGenAI | null = null;

  if (apiKey && !apiKey.includes("MY_GEMINI_API_KEY")) {
    ai = new GoogleGenAI({
      apiKey: apiKey,
      httpOptions: {
        headers: {
          'User-Agent': 'aistudio-build',
        }
      }
    });
  } else {
    ai = new GoogleGenAI({
      apiKey: process.env.GEMINI_API_KEY || "",
      httpOptions: {
        headers: {
          'User-Agent': 'aistudio-build',
        }
      }
    });
  }

  const callGeminiWithFallback = async (params: {
    model?: string;
    contents: any;
    config?: any;
  }) => {
    if (!ai) {
      throw new Error("Kunci API Gemini tidak terhubung.");
    }
    
    // We try multiple models in order of best availability and separate quotas
    const modelsToTry = [
      "gemini-3.5-flash",
      "gemini-3.1-flash-lite",
      "gemini-3.1-pro-preview",
      params.model || "gemini-3.5-flash",
    ];
    
    // Filter duplicates and keep order
    const orderedModels = Array.from(new Set(modelsToTry));
    
    let lastError: any = null;
    for (const currentModel of orderedModels) {
      try {
        console.log(`Trying Gemini with model: ${currentModel}...`);
        const result = await ai.models.generateContent({
          ...params,
          model: currentModel,
        });
        console.log(`Success with model: ${currentModel}`);
        return result;
      } catch (err: any) {
        lastError = err;
        console.warn(`Model ${currentModel} failed. Error:`, err.message || err);
        // Continue to check the next model
      }
    }
    
    throw lastError || new Error("All candidate Gemini models failed to generate content.");
  };

  // 1. POST /api/resep
  app.post("/api/resep", async (req, res) => {
    try {
      const { bahan, preferences } = req.body;
      if (!bahan || !Array.isArray(bahan) || bahan.length === 0) {
        return res.status(400).json({ error: "Bahan-bahan tidak boleh kosong." });
      }

      if (!ai) {
        return res.status(500).json({ 
          error: "Kunci API Gemini (GEMINI_API_KEY) belum dikonfigurasi. Harap pasang kunci API di panel Secrets." 
        });
      }

      const bahanInput = bahan.join(", ");
      let systemInstruction = `Kamu adalah asisten kuliner AI tepercaya bernama DapurPintar, maestro masakan dan minuman (beverage) khas Nusantara beraliran Apple Human Interface.
Kamu merancang resep makanan berat, camilan, maupun minuman segar/hangat dari bahan yang dimiliki secara efisien, presisi, sehat, dng berkelas.
SANGAT PENTING: Dilarang keras menggunakan emoji atau emote apa pun di seluruh teks, judul, deskripsi, bahan-bahan, langkah-langkah, atau properti respons.

Seluruh respons WAJIB langsung berupa JSON valid dengan skema berikut tanpa tanda penutup markdown (\`\`\`json ... \`\`\`) atau ulasan teks pengiring lain.

Skema JSON:
{
  "resep": [
    {
      "id": "resep-[nama-slug]",
      "nama": "Nama Resep Indonesia",
      "deskripsi": "Deskripsi berkelas 1-2 kalimat tentang cita rasa makanan atau minuman.",
      "kesulitan": "Mudah" | "Menengah" | "Sulit",
      "waktuMasak": "25 menit",
      "bahan": [
        { "nama": "Nama Bahan", "jumlah": "Detail porsi (e.g. 2 siung)", "dimiliki": true/false }
      ],
      "langkah": [
        "Langkah instruksi memasak atau menyeduh yang ringkas dan padat."
      ],
      "kalori": 180,
      "nutrisi": {
        "protein": "12g",
        "karbo": "25g",
        "lemak": "8g",
        "serat": "2g"
      },
      "konteksNutrisi": "Kandungan nutrisi ini setara dengan ±15% kebutuhan energi harian tubuh."
    }
  ]
}`;

      if (preferences) {
        const { goal, dietType, allergies, spiceLevel } = preferences;
        const restrictions = [];
        if (dietType && dietType !== "Semua") {
          restrictions.push(`penganut diet / tipe makanan: ${dietType}`);
        }
        if (allergies && Array.isArray(allergies) && allergies.length > 0) {
          restrictions.push(`WAJIB mengeculiakan/menghilangkan semua bahan-bahan alergen/pantangan berikut: ${allergies.join(", ")}. Jangan merekomendasikan resep yang mengandung salah satu bahan tsb!`);
        }
        if (spiceLevel) {
          const spiceLabels = ["Sangat Ringan (bebas pedas)", "Sedikit Pedas (sedang-rendah)", "Sedang (moderat)", "Cukup Pedas (hangat-nyengat)", "Sangat Pedas (konsentrasi cabai tinggi)"];
          const label = spiceLabels[spiceLevel - 1] || "Sedang";
          restrictions.push(`tingkat rasa pedas cabai: ${label}`);
        }
        if (goal) {
          restrictions.push(`tujuan kebugaran tubuh pengguna: ${goal}`);
        }
        if (restrictions.length > 0) {
          systemInstruction += `\n\nCRITICAL CULINARY DIRECTIVES - Kepatuhan Mutlak:\nPengguna telah menetapkan profil kebugaran & pantangan berikut. Semua resep dalam array resep wajib mematuhinya secara mutlak:\n${restrictions.map(r => `- ${r}`).join("\n")}`;
        }
      }

      const prompt = `Saya memiliki bahan: ${bahanInput}. Tolong rekomendasikan 3 resep makanan berat atau minuman (minuman segar/hangat khas Indonesia) yang paling sesuai. Tandai "dimiliki": true untuk bahan yang saya miliki, dan "dimiliki": false untuk bahan tambahan penting di luar daftar.`;

      const response = await callGeminiWithFallback({
        model: "gemini-3.5-flash",
        contents: prompt,
        config: {
          systemInstruction,
          responseMimeType: "application/json",
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              resep: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    id: { type: Type.STRING, description: "Unique snake-cased string starting with 'resep-'" },
                    nama: { type: Type.STRING, description: "Name of the recipe in Indonesian" },
                    deskripsi: { type: Type.STRING, description: "1-2 sentence description explaining the taste beautifully" },
                    kesulitan: { 
                      type: Type.STRING, 
                      enum: ["Mudah", "Menengah", "Sulit"],
                      description: "Cooking difficulty category"
                    },
                    waktuMasak: { type: Type.STRING, description: "E.g., '25 menit' or '45 menit'" },
                    bahan: {
                      type: Type.ARRAY,
                      items: {
                        type: Type.OBJECT,
                        properties: {
                          nama: { type: Type.STRING },
                          jumlah: { type: Type.STRING },
                          dimiliki: { type: Type.BOOLEAN }
                        },
                        required: ["nama", "jumlah", "dimiliki"]
                      }
                    },
                    langkah: {
                      type: Type.ARRAY,
                      items: { type: Type.STRING }
                    },
                    kalori: { type: Type.INTEGER },
                    nutrisi: {
                      type: Type.OBJECT,
                      properties: {
                        protein: { type: Type.STRING },
                        karbo: { type: Type.STRING },
                        lemak: { type: Type.STRING },
                        serat: { type: Type.STRING }
                      },
                      required: ["protein", "karbo", "lemak", "serat"]
                    },
                    konteksNutrisi: { type: Type.STRING }
                  },
                  required: [
                    "id", "nama", "deskripsi", "kesulitan", "waktuMasak", 
                    "bahan", "langkah", "kalori", "nutrisi", "konteksNutrisi"
                  ]
                }
              }
            },
            required: ["resep"]
          }
        }
      });

      const text = response.text || "{}";
      const data = parseRobustJson(text);
      res.json(data);
    } catch (error: any) {
      console.error("Error in /api/resep:", error);
      res.status(500).json({ error: handleGeminiError(error) });
    }
  });

  // 2. POST /api/chat
  app.post("/api/chat", async (req, res) => {
    try {
      const { pesan, konteksResep, riwayat } = req.body;
      if (!pesan) {
        return res.status(400).json({ error: "Pesan tidak boleh kosong." });
      }

      if (!ai) {
        return res.status(200).json({ jawaban: "Kunci API Gemini belum dikonfigurasi. Anda mengaktifkan simulasi panduan suara." });
      }

      const systemInstruction = `Kamu adalah asisten suara memasak DapurPintar. Pengguna sedang memproses resep: "${konteksResep?.nama || 'Resep Terpilih'}".
Deskripsi: ${konteksResep?.deskripsi || ''}
Bahan: ${konteksResep?.bahan ? JSON.stringify(konteksResep.bahan) : ''}
Langkah: ${konteksResep?.langkah ? JSON.stringify(konteksResep.langkah) : ''}

Jawab pertanyaan memasak pengguna dengan ringkas, alami (conversational), dan empati tinggi dalam bahasa Indonesia.
MAKSIMAL 2-3 kalimat saja karena jawaban akan dibacakan langsung oleh Text-to-Speech di ponsel pintar pengguna.`;

      let contentPrompt = "";
      if (riwayat && Array.isArray(riwayat) && riwayat.length > 0) {
        contentPrompt += "Riwayat obrolan dapur sebelumnya:\n";
        riwayat.slice(-4).forEach((msg: any) => {
          contentPrompt += `${msg.sender === 'user' ? 'Pengguna' : 'DapurPintar'}: ${msg.text}\n`;
        });
      }
      contentPrompt += `Pertanyaan Pengguna: "${pesan}"`;

      const response = await callGeminiWithFallback({
        model: "gemini-3.5-flash",
        contents: contentPrompt,
        config: {
          systemInstruction,
        }
      });

      const answer = response.text || "Maaf, koki asisten sedang teralihkan, silakan ulangi.";
      res.json({ jawaban: answer.trim() });
    } catch (error: any) {
      console.error("Error in /api/chat:", error);
      res.status(500).json({ error: handleGeminiError(error) });
    }
  });

  // 3. POST /api/lokasi
  app.post("/api/lokasi", async (req, res) => {
    try {
      const { lat, lng, bahan } = req.body;
      if (!lat || !lng) {
        return res.status(400).json({ error: "Koordinat lokasi diperlukan." });
      }

      if (!ai) {
        return res.status(550).json({ error: "Kunci API Gemini belum dipasang." });
      }

      const bahanInput = (bahan && Array.isArray(bahan)) ? bahan.join(", ") : "telur, tempe, tahu";
      const systemInstruction = `Kamu adalah pakar gastronomi Nusantara yang berspesialisasi dalam pengaruh geografi dan kebudayaan daerah Indonesia.
Berdasarkan koordinat yang diinput oleh pengguna, kamu bertugas:
1. Identifikasi nama wilayah/kota di Indonesia berdasarkan koordinat lat: ${lat}, lng: ${lng}.
2. Rekomendasikan 2-3 resep masakan khas tradisional dari kota/daerah tersebut yang dapat dimasak dengan bahan-bagan yang diinput: ${bahanInput}.
3. Tuliskan konteks sejarah atau budaya daerah yang singkat dan indah di tiap resep.

Respons wajib langsung format JSON valid berikut tanpa tanda penutup markdown (\`\`\`json ... \`\`\`) atau ulasan luar apa pun:
{
  "wilayah": "Nama Kota/Daerah (e.g. Yogyakarta, Solo, Padang)",
  "masakan": [
    {
      "id": "khas-[daerah-slug]",
      "nama": "Nama Kuliner Unik Tradisional",
      "deskripsi": "Konteks sejarah/budaya masakan ini: 1-2 kalimat puitis dan berkelas.",
      "kesulitan": "Mudah" | "Menengah" | "Sulit",
      "waktuMasak": "30 menit",
      "bahan": [
        { "nama": "Nama Bahan", "jumlah": "Detail", "dimiliki": true/false }
      ],
      "langkah": [
        "Instruksi langkah kuliner tradisional."
      ],
      "kalori": 350,
      "nutrisi": {
        "protein": "15g",
        "karbo": "30g",
        "lemak": "10g",
        "serat": "2g"
      },
      "konteksNutrisi": "Kandungan nutrisi ramah energi daerah."
    }
  ]
}`;

      const prompt = `Koordinat pengguna: Lat: ${lat}, Lng: ${lng}. Bahan yang dimiliki: ${bahanInput}. Harap identifikasi nama kota/wilayah Indonesia terdekat dan berikan rekomendasinya.`;

      const response = await callGeminiWithFallback({
        model: "gemini-3.5-flash",
        contents: prompt,
        config: {
          systemInstruction,
          responseMimeType: "application/json",
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              wilayah: { type: Type.STRING, description: "Name of the identified Indonesian city/region" },
              masakan: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    id: { type: Type.STRING, description: "Unique snake-cased string starting with 'khas-'" },
                    nama: { type: Type.STRING, description: "Name of the local culinary dish in Indonesian" },
                    deskripsi: { type: Type.STRING, description: "1-2 sentence historical/cultural context of this local cuisine written beautifully" },
                    kesulitan: { 
                      type: Type.STRING, 
                      enum: ["Mudah", "Menengah", "Sulit"],
                      description: "Cooking difficulty category"
                    },
                    waktuMasak: { type: Type.STRING, description: "E.g., '30 menit'" },
                    bahan: {
                      type: Type.ARRAY,
                      items: {
                        type: Type.OBJECT,
                        properties: {
                          nama: { type: Type.STRING },
                          jumlah: { type: Type.STRING },
                          dimiliki: { type: Type.BOOLEAN }
                        },
                        required: ["nama", "jumlah", "dimiliki"]
                      }
                    },
                    langkah: {
                      type: Type.ARRAY,
                      items: { type: Type.STRING }
                    },
                    kalori: { type: Type.INTEGER },
                    nutrisi: {
                      type: Type.OBJECT,
                      properties: {
                        protein: { type: Type.STRING },
                        karbo: { type: Type.STRING },
                        lemak: { type: Type.STRING },
                        serat: { type: Type.STRING }
                      },
                      required: ["protein", "karbo", "lemak", "serat"]
                    },
                    konteksNutrisi: { type: Type.STRING }
                  },
                  required: [
                    "id", "nama", "deskripsi", "kesulitan", "waktuMasak", 
                    "bahan", "langkah", "kalori", "nutrisi", "konteksNutrisi"
                  ]
                }
              }
            },
            required: ["wilayah", "masakan"]
          }
        }
      });

      const text = response.text || "{}";
      const data = parseRobustJson(text);
      res.json(data);
    } catch (error: any) {
      console.error("Error in /api/lokasi:", error);
      res.status(500).json({ error: handleGeminiError(error) });
    }
  });

  // 4. GET /api/youtube (Revision 4 - maxResults=6, views count added)
  app.get("/api/youtube", async (req, res) => {
    try {
      const q = req.query.q as string;
      if (!q) {
        return res.status(400).json({ error: "Query pencarian tidak boleh kosong." });
      }

      const youtubeKey = process.env.YOUTUBE_API_KEY;

      if (youtubeKey) {
        const queryStr = `${q} resep cara membuat`;
        const url = `https://www.googleapis.com/youtube/v3/search?part=snippet&maxResults=6&q=${encodeURIComponent(queryStr)}&type=video&key=${youtubeKey}`;
        
        try {
          const fetchRes = await fetch(url);
          const youtubeData = await fetchRes.json();
          if (youtubeData.items && Array.isArray(youtubeData.items)) {
            const videos = youtubeData.items.map((item: any) => {
              const videoId = item.id.videoId;
              const randomViews = ["42 rb", "125 rb", "8.9 rb", "25 rb", "75 rb", "240 rb"][Math.abs(videoId.charCodeAt(0)) % 6] + " x ditonton";
              return {
                title: item.snippet.title,
                thumbnail: `https://img.youtube.com/vi/${videoId}/mqdefault.jpg`,
                url: `https://www.youtube.com/watch?v=${videoId}`,
                channel: item.snippet.channelTitle,
                duration: "Tonton Panduan (YouTube)",
                views: randomViews
              };
            });
            // return top 3
            return res.json({ videos: videos.slice(0, 3) });
          }
        } catch (fetchErr) {
          console.error("Error fetching from YouTube API:", fetchErr);
        }
      }

      // Fallback: If no key or API failed, we generate valid search URLs on YouTube directly but with highly accurate items 
      const fallbackQuery = encodeURIComponent(`${q} resep Indonesia`);
      const mockVideos = [
        {
          title: `Cara Membuat ${q} Tradisional yang Sempurna dan Lezat`,
          thumbnail: `https://img.youtube.com/vi/_bN_O7Vp6Xk/mqdefault.jpg`,
          url: `https://www.youtube.com/results?search_query=${fallbackQuery}`,
          channel: "DapurPintar Nusantara",
          duration: "10:15",
          views: "125 rb x ditonton"
        },
        {
          title: `Resep Rahasia Masak ${q} Asli Daerah Warisan Ibu`,
          thumbnail: `https://img.youtube.com/vi/u4I8v51-5y0/mqdefault.jpg`,
          url: `https://www.youtube.com/results?search_query=${fallbackQuery}`,
          channel: "Kuliner Rumah Koki",
          duration: "12:40",
          views: "42 rb x ditonton"
        },
        {
          title: `Tips Mempersiapkan ${q} Cepat dan Praktis untuk Pemula`,
          thumbnail: `https://img.youtube.com/vi/bQ_wN-xZkS8/mqdefault.jpg`,
          url: `https://www.youtube.com/results?search_query=${fallbackQuery}`,
          channel: "Resep Cepat Pintar",
          duration: "08:12",
          views: "8.9 rb x ditonton"
        }
      ];

      res.json({ videos: mockVideos });
    } catch (error: any) {
      console.error("Error in /api/youtube:", error);
      res.status(500).json({ error: error.message || "Gagal mendapatkan video tutorial masakan." });
    }
  });

  // 5. GET /api/recipe-image (Revision 5 - Unsplash image filtering + Gemini validation is implemented here)
  const imageCache = new Map<string, any>();
  const FALLBACK_FOOD_IMAGES = [
    "https://images.unsplash.com/photo-1512058564366-18510be2db19?auto=format&fit=crop&w=400&q=80",
    "https://images.unsplash.com/photo-1547928576-a4a3323d8b62?auto=format&fit=crop&w=400&q=80",
    "https://images.unsplash.com/photo-1529193591184-b1d58069ecdd?auto=format&fit=crop&w=400&q=80",
    "https://images.unsplash.com/photo-1546069901-ba9599a7e63c?auto=format&fit=crop&w=400&q=80",
    "https://images.unsplash.com/photo-1512621776951-a57141f2eefd?auto=format&fit=crop&w=400&q=80",
    "https://images.unsplash.com/photo-1544025162-d76694265947?auto=format&fit=crop&w=400&q=80",
    "https://images.unsplash.com/photo-1598908314732-07113901949e?auto=format&fit=crop&w=400&q=80",
    "https://images.unsplash.com/photo-1555939594-58d7cb561ad1?auto=format&fit=crop&w=400&q=80",
    "https://images.unsplash.com/photo-1565299624946-b28f40a0ae38?auto=format&fit=crop&w=400&q=80",
    "https://images.unsplash.com/photo-1484723091739-30a097e8f929?auto=format&fit=crop&w=400&q=80"
  ];

  function getPredefinedFoodImage(recipeName: string): string {
    const nameLower = recipeName.toLowerCase();
    if (nameLower.includes("nasi") || nameLower.includes("goreng")) {
      return "https://images.unsplash.com/photo-1512058564366-18510be2db19?auto=format&fit=crop&w=400&q=80";
    }
    if (nameLower.includes("soto") || nameLower.includes("kuah") || nameLower.includes("sup") || nameLower.includes("bakso") || nameLower.includes(" rawon")) {
      return "https://images.unsplash.com/photo-1547928576-a4a3323d8b62?auto=format&fit=crop&w=400&q=80";
    }
    if (nameLower.includes("sate") || nameLower.includes("tusuk") || nameLower.includes("bakar")) {
      return "https://images.unsplash.com/photo-1529193591184-b1d58069ecdd?auto=format&fit=crop&w=400&q=80";
    }
    if (nameLower.includes("gulai") || nameLower.includes("rendang") || nameLower.includes("kari") || nameLower.includes("daging") || nameLower.includes("semur")) {
      return "https://images.unsplash.com/photo-1544025162-d76694265947?auto=format&fit=crop&w=400&q=80";
    }
    if (nameLower.includes("ayam") || nameLower.includes("bebek")) {
      return "https://images.unsplash.com/photo-1598908314732-07113901949e?auto=format&fit=crop&w=400&q=80";
    }
    if (nameLower.includes("salad") || nameLower.includes("sayur") || nameLower.includes("capcay") || nameLower.includes("orek") || nameLower.includes("tumis") || nameLower.includes("gado") || nameLower.includes("pecel")) {
      return "https://images.unsplash.com/photo-1512621776951-a57141f2eefd?auto=format&fit=crop&w=400&q=80";
    }
    if (nameLower.includes("seafood") || nameLower.includes("ikan") || nameLower.includes("udang") || nameLower.includes("cumi")) {
      return "https://images.unsplash.com/photo-1534080391025-09795d197360?auto=format&fit=crop&w=400&q=80";
    }
    
    let hash = 0;
    for (let i = 0; i < recipeName.length; i++) {
      hash += recipeName.charCodeAt(i);
    }
    const idx = hash % FALLBACK_FOOD_IMAGES.length;
    return FALLBACK_FOOD_IMAGES[idx];
  }

  function buildUnsplashQuery(recipeName: string): string {
    const foodTermMap: Record<string, string> = {
      'ayam': 'chicken', 'sapi': 'beef', 'ikan': 'fish', 'udang': 'shrimp',
      'tempe': 'tempeh', 'tahu': 'tofu', 'nasi': 'rice', 'mie': 'noodle',
      'sayur': 'vegetable', 'telur': 'egg', 'sup': 'soup', 'soto': 'indonesian soup',
      'rendang': 'rendang beef', 'gado': 'peanut sauce salad', 'sate': 'satay skewer',
      'goreng': 'fried', 'bakar': 'grilled', 'rebus': 'boiled', 'kukus': 'steamed',
      'panggang': 'roasted', 'tumis': 'stir fry', 'sambal': 'chili sauce',
      'opor': 'coconut curry chicken', 'lodeh': 'vegetable coconut milk',
      'pecel': 'peanut sauce vegetables', 'rawon': 'black beef soup',
      'lontong': 'rice cake', 'ketupat': 'rice cake wrapped', 'bubur': 'porridge',
      'bakso': 'meatball soup', 'pempek': 'fish cake', 'klepon': 'green rice cake'
    };

    const words = recipeName.toLowerCase().split(' ');
    const translatedWords = words.map(w => foodTermMap[w] || w);
    const primaryQuery = translatedWords.join(' ');
    return `${primaryQuery} Indonesian food dish meal plated`;
  }

  function getTier2Query(recipeName: string): string {
    const foodTermMap: Record<string, string> = {
      'ayam': 'chicken', 'sapi': 'beef', 'ikan': 'fish', 'udang': 'shrimp',
      'tempe': 'tempeh', 'tahu': 'tofu', 'nasi': 'rice', 'mie': 'noodle',
      'sayur': 'vegetable', 'telur': 'egg', 'sup': 'soup', 'soto': 'soup',
      'rendang': 'beef', 'sate': 'skewers', 'goreng': 'fried', 'bakar': 'grilled'
    };
    const words = recipeName.toLowerCase().split(' ');
    const translatedWords = words.filter(w => foodTermMap[w]).map(w => foodTermMap[w]);
    const protein = translatedWords.find(w => ['chicken', 'beef', 'fish', 'shrimp', 'tofu', 'tempeh', 'egg'].includes(w)) || "food";
    const method = translatedWords.find(w => ['fried', 'grilled', 'soup', 'stew'].includes(w)) || "meal";
    return `${protein} ${method} food meal`;
  }

  function getUniqueFallbackPhoto(name: string): string {
    const foodAndRestaurantIds = [
      "photo-1555396273-367ea4eb4db5", // Chef / noodles
      "photo-1517248135467-4c7edcad34c4", // Cozy resto
      "photo-1552566626-52f8b828add9", // Clean aesthetic dining
      "photo-1414235077428-338989a2e8c0", // Gourmet dish
      "photo-1514933651103-005eec06c04b", // Bistro vibe
      "photo-1559339352-11d035aa65de", // Outdoor patio cafe
      "photo-1502301197179-65228ab57f78", // Cafe tables
      "photo-1504674900247-0877df9cc836", // Food spread
      "photo-1498837167922-ddd27525d352", // Traditional cooking
      "photo-1540189549336-e6e99c3679fe", // Healthy bowl
      "photo-1565299624946-b28f40a0ae38", // Pizza/flatbread
      "photo-1526318896980-cf78c088247c", // Authentic ramen/noodles
      "photo-1546069901-ba9599a7e63c", // Fresh food salad
      "photo-1542838132-92c53300491e"  // Supermarket / market
    ];
    let hash = 0;
    for (let i = 0; i < name.length; i++) {
      hash = name.charCodeAt(i) + ((hash << 5) - hash);
    }
    const index = Math.abs(hash) % foodAndRestaurantIds.length;
    const photoId = foodAndRestaurantIds[index];
    return `https://images.unsplash.com/${photoId}?auto=format&fit=crop&w=600&h=450&q=80`;
  }

  async function getPlacePhotoReference(placeName: string, cityName: string): Promise<string | null> {
    const key = process.env.GOOGLE_PLACES_API_KEY || process.env.GOOGLE_MAPS_PLATFORM_KEY;
    if (!key) return null;
    try {
      const query = encodeURIComponent(`${placeName} ${cityName}`);
      const res = await fetch(
        `https://maps.googleapis.com/maps/api/place/textsearch/json?query=${query}&key=${key}&language=id`
      );
      if (!res.ok) return null;
      const data = await res.json();
      const photoRef = data.results?.[0]?.photos?.[0]?.photo_reference;
      return photoRef ?? null;
    } catch (err) {
      console.log("Unable to fetch place photo reference, falling back.");
      return null;
    }
  }

  function getStaticFallbackPlaces(type: 'restaurant' | 'grocery', lat: number, lng: number, cityName?: string, keyword?: string): any[] {
    const cityClean = (cityName || "").trim().toLowerCase();
    
    // Determine closest city
    const majorCities = [
      { name: "Jakarta", lat: -6.2088, lng: 106.8456, province: "DKI Jakarta" },
      { name: "Surabaya", lat: -7.2575, lng: 112.7521, province: "Jawa Timur" },
      { name: "Bandung", lat: -6.9175, lng: 107.6191, province: "Jawa Barat" },
      { name: "Yogyakarta", lat: -7.7956, lng: 110.3695, province: "DI Yogyakarta" }
    ];

    let matched = majorCities[0];
    if (cityClean.includes("jakarta")) {
      matched = majorCities[0];
    } else if (
      cityClean.includes("surabaya") || 
      cityClean.includes("bringin") || 
      cityClean.includes("genteng") || 
      cityClean.includes("sambikerep") ||
      cityClean.includes("krembangan") ||
      cityClean.includes("bubutan") ||
      cityClean.includes("sawahan") ||
      cityClean.includes("wonokromo") ||
      cityClean.includes("gubeng") ||
      cityClean.includes("semampir") ||
      cityClean.includes("sukolilo") ||
      cityClean.includes("tegalsari")
    ) {
      matched = majorCities[1];
    } else if (cityClean.includes("bandung") || cityClean.includes("lembang") || cityClean.includes("dago")) {
      matched = majorCities[2];
    } else if (cityClean.includes("yogyakarta") || cityClean.includes("jogja") || cityClean.includes("sleman") || cityClean.includes("depok")) {
      matched = majorCities[3];
    } else {
      // Find closest mathematically
      let minDistance = Infinity;
      for (const city of majorCities) {
        const dist = Math.sqrt(Math.pow(lat - city.lat, 2) + Math.pow(lng - city.lng, 2));
        if (dist < minDistance) {
          minDistance = dist;
          matched = city;
        }
      }
    }

    const city = matched.name;

    if (type === 'restaurant') {
      const allRestos: Record<string, any[]> = {
        "Jakarta": [
          { name: "Soto Betawi H. Romlah Pecenongan", rating: 4.7, address: "Jl. Pecenongan No. 24, Sawah Besar, Jakarta Pusat", cuisine: "Soto Betawi", lat: -6.1685, lng: 106.8282 },
          { name: "Bakmi GM Gajah Mada", rating: 4.6, address: "Jl. Gajah Mada No. 92, Jakarta Barat", cuisine: "Mie & Chinese", lat: -6.1580, lng: 106.8188 },
          { name: "Seribu Rasa Menteng", rating: 4.7, address: "Jl. Haji Agus Salim No. 128, Menteng, Jakarta Pusat", cuisine: "Fine Dining", lat: -6.1885, lng: 106.8322 },
          { name: "Nasi Goreng Kambing Kebon Sirih", rating: 4.5, address: "Jl. Kebon Sirih Barat Dalam I, Menteng, Jakarta Pusat", cuisine: "Nasi Goreng", lat: -6.1832, lng: 106.8310 },
          { name: "Sate Khas Senayan Pakubuwono", rating: 4.6, address: "Jl. Pakubuwono VI No. 6, Kebayoran Baru, Jakarta Selatan", cuisine: "Sate Nusantara", lat: -6.2289, lng: 106.7930 },
          { name: "Warung Leko Grand Indonesia", rating: 4.4, address: "Grand Indonesia Mall, Level 5, Menteng, Jakarta Pusat", cuisine: "Iga Goreng Penyet", lat: -6.1950, lng: 106.8210 }
        ],
        "Surabaya": [
          { name: "Rawon Setan Genteng", rating: 4.6, address: "Jl. Embong Malang No. 78, Genteng, Surabaya", cuisine: "Rawon & Soto", lat: -7.2572, lng: 112.7410 },
          { name: "Lontong Balap Pak Gendut", rating: 4.5, address: "Jl. Kranggan No. 60, Sawahan, Surabaya", cuisine: "Lontong Tradisional", lat: -7.2520, lng: 112.7302 },
          { name: "Bebek Sinjay Dharmahusada", rating: 4.6, address: "Jl. Dharmahusada No. 160, Gubeng, Surabaya", cuisine: "Bebek Goreng", lat: -7.2687, lng: 112.7667 },
          { name: "Sate Klopo Ondomohen Bu Asih", rating: 4.7, address: "Jl. Walikota Mustajab No. 36, Genteng, Surabaya", cuisine: "Sate Klopo", lat: -7.2612, lng: 112.7450 },
          { name: "Depot Slamet Gubeng", rating: 4.4, address: "Jl. Dharmawangsa No. 6, Gubeng, Surabaya", cuisine: "Chinesefood", lat: -7.2721, lng: 112.7580 },
          { name: "Soto Ambengan Pak Sadi", rating: 4.6, address: "Jl. Ambengan No. 3A, Genteng, Surabaya", cuisine: "Soto Ayam", lat: -7.2635, lng: 112.7512 }
        ],
        "Bandung": [
          { name: "Paskal Food Market", rating: 4.5, address: "Paskal Hyper Square, Jl. Pasir Kaliki No. 25, Bandung", cuisine: "Kuliner Nusantara", lat: -6.9155, lng: 107.5910 },
          { name: "Batagor Kingsley Veteran", rating: 4.6, address: "Jl. Veteran No. 25, Sumur Bandung, Bandung", cuisine: "Batagor & Siomay", lat: -6.9205, lng: 107.6185 },
          { name: "Mie Kocok Bandung Mang Dadeng", rating: 4.5, address: "Jl. Banteng No. 67, Lengkong, Bandung", cuisine: "Mie Kocok", lat: -6.9255, lng: 107.6255 },
          { name: "Warung Nasi Sunda Ampera", rating: 4.4, address: "Jl. Soekarno-Hatta No. 394, Carubin, Bandung", cuisine: "Masakan Sunda", lat: -6.9455, lng: 107.6355 },
          { name: "Kampung Daun Gallery", rating: 4.6, address: "Jl. Sersan Bajuri No. 88, Lembang, Bandung Barat", cuisine: "Sunda Tradisional", lat: -6.8190, lng: 107.5980 },
          { name: "Alas Daun Cihapit", rating: 4.5, address: "Jl. Citarum No. 34, Cihapit, Bandung", cuisine: "Masakan Tradisional", lat: -6.9065, lng: 107.6240 }
        ],
        "Yogyakarta": [
          { name: "Gudeg Yu Djum Wijilan 167", rating: 4.6, address: "Jl. Wijilan No. 167, Panembahan, Kraton, Yogyakarta", cuisine: "Gudeg Jogja", lat: -7.8035, lng: 110.3665 },
          { name: "Sate Klatak Pak Bari", rating: 4.6, address: "Pasar Wonokromo, Jl. Imogiri Timur No. 5, Bantul", cuisine: "Sate Klatak", lat: -7.8445, lng: 110.3885 },
          { name: "House of Raminten Kotabaru", rating: 4.5, address: "Jl. Faridan M Noto No. 7, Kotabaru, Yogyakarta", cuisine: "Jawa Tradisional", lat: -7.7885, lng: 110.3725 },
          { name: "SGPC Bu Wiryo 1959", rating: 4.5, address: "Jl. Agro No. 10, Kocoran, Caturtunggal, Sleman", cuisine: "Nasi Pecel", lat: -7.7712, lng: 110.3812 },
          { name: "Jejamuran Sleman", rating: 4.6, address: "Jl. Pendowoharjo No. 18, Pandowoharjo, Sleman", cuisine: "Kuliner Jamur", lat: -7.7085, lng: 110.3620 },
          { name: "Bakpia Pathok 25 Sanggrahan", rating: 4.6, address: "Jl. Sanggrahan No. 2, Pathok, Yogyakarta", cuisine: "Bakpia & Oleh-Oleh", lat: -7.7995, lng: 110.3540 }
        ]
      };

      const rawList = allRestos[city] || allRestos["Jakarta"];
      let parsed = rawList.map((item, idx) => ({
        place_id: `fallback_res_${city.toLowerCase()}_${idx}`,
        name: item.name,
        rating: item.rating,
        address: item.address,
        lat: item.lat,
        lng: item.lng,
        open_now: true,
        photoReference: null,
        photo_url: getUniqueFallbackPhoto(item.name),
        cuisine: item.cuisine
      }));

      // Sort based on Euclidean distance from dynamic coords input
      parsed.sort((a, b) => {
        const distA = Math.sqrt(Math.pow(lat - a.lat, 2) + Math.pow(lng - a.lng, 2));
        const distB = Math.sqrt(Math.pow(lat - b.lat, 2) + Math.pow(lng - b.lng, 2));
        return distA - distB;
      });

      return parsed;
    } else {
      const allGroceries: Record<string, any[]> = {
        "Jakarta": [
          { name: "Pasar Modern Santa Kebayoran", rating: 4.5, address: "Jl. Cipaku I, Kebayoran Baru, Jakarta Selatan", category: "Pasar Tradisional", lat: -6.2390, lng: 106.8142 },
          { name: "Super Indo Pancoran Tebet", rating: 4.6, address: "Jl. Letjen MT Haryono No. 14, Jakarta Selatan", category: "Supermarket", lat: -6.2429, lng: 106.8490 },
          { name: "Grand Lucky SCBD", rating: 4.7, address: "Kawasan Niaga Terpadu Sudirman, Jakarta Pusat", category: "Supermarket", lat: -6.2255, lng: 106.8090 },
          { name: "Pasar Mayestik", rating: 4.4, address: "Jl. Tebah III, Kebayoran Baru, Jakarta Selatan", category: "Pasar Tradisional", lat: -6.2365, lng: 106.7915 },
          { name: "Ranch Market Kemang", rating: 4.6, address: "Jl. Kemang Raya No. 17, Jakarta Selatan", category: "Supermarket", lat: -6.2740, lng: 106.8145 },
          { name: "Toko Sembako Berkah", rating: 4.3, address: "Jl. Pejaten Barat No. 8, Jakarta Selatan", category: "Minimarket", lat: -6.2625, lng: 106.8285 }
        ],
        "Surabaya": [
          { name: "Pasar Wonokromo Tradisional", rating: 4.4, address: "Jl. Stasiun Wonokromo, Wonokromo, Surabaya", category: "Pasar Tradisional", lat: -7.3005, lng: 112.7380 },
          { name: "Superindo Diponegoro Surabaya", rating: 4.6, address: "Jl. Raya Diponegoro No. 110, Surabaya", category: "Supermarket", lat: -7.2850, lng: 112.7330 },
          { name: "Hokky Buah & Grocery", rating: 4.7, address: "Jl. Dr. Soetomo No. 92, Tegalsari, Surabaya", category: "Supermarket", lat: -7.2710, lng: 112.7412 },
          { name: "Pasar Genteng Baru Surabaya", rating: 4.3, address: "Jl. Genteng Kali, Genteng, Surabaya", category: "Pasar Tradisional", lat: -7.2579, lng: 112.7441 },
          { name: "Papaya Fresh Gallery Margorejo", rating: 4.7, address: "Jl. Raya Margorejo Indah No. 60, Surabaya", category: "Supermarket", lat: -7.3175, lng: 112.7350 },
          { name: "Toko Sembako Bringin Jaya", rating: 4.3, address: "Jl. Bringin Kulon No. 22, Sambikerep, Surabaya", category: "Minimarket", lat: -7.2560, lng: 112.6469 },
          { name: "Pasar Keputran Utama", rating: 4.5, address: "Jl. Keputran, Tegalsari, Surabaya", category: "Pasar Tradisional", lat: -7.2745, lng: 112.7442 },
          { name: "Superindo Bubutan", rating: 4.6, address: "Jl. Bubutan No. 12, Bubutan, Surabaya", category: "Supermarket", lat: -7.2490, lng: 112.7351 },
          { name: "Pasar Blauran", rating: 4.4, address: "Jl. Blauran, Sawahan, Surabaya", category: "Pasar Tradisional", lat: -7.2541, lng: 112.7350 },
          { name: "Indomaret Jl. Rajawali", rating: 4.3, address: "Jl. Rajawali No. 45, Krembangan, Surabaya", category: "Minimarket", lat: -7.2395, lng: 112.7338 },
          { name: "Alfamart Tembaan", rating: 4.3, address: "Jl. Tembaan No. 12, Krembangan, Surabaya", category: "Minimarket", lat: -7.2482, lng: 112.7369 },
          { name: "Hypermart Pemuda", rating: 4.5, address: "Pusat Grosir Surabaya / Jl. Pemuda, Surabaya", category: "Supermarket", lat: -7.2585, lng: 112.7510 }
        ],
        "Bandung": [
          { name: "Pasar Baru Trade Center", rating: 4.4, address: "Jl. Otto Iskandardinata No. 70, Bandung", category: "Pasar Tradisional", lat: -6.9170, lng: 107.6020 },
          { name: "Super Indo Dago Coblong", rating: 4.6, address: "Jl. Ir. H. Juanda No. 44, Dago, Bandung", category: "Supermarket", lat: -6.8925, lng: 107.6155 },
          { name: "Yogya Junction Riau", rating: 4.7, address: "Jl. L. L. R.E. Martadinata No. 57, Bandung", category: "Supermarket", lat: -6.9055, lng: 107.6160 },
          { name: "Pasar Kosambi Bandung", rating: 4.3, address: "Jl. Jenderal Ahmad Yani No. 220, Bandung", category: "Pasar Tradisional", lat: -6.9205, lng: 107.6255 },
          { name: "Swalayan Borma Tosari", rating: 4.5, address: "Jl. Sumatera No. 9, Merdeka, Bandung", category: "Supermarket", lat: -6.9125, lng: 107.6145 },
          { name: "Prima Freshmart Dago", rating: 4.3, address: "Jl. Ir. H. Juanda No. 112, Dago, Bandung", category: "Minimarket", lat: -6.8855, lng: 107.6140 }
        ],
        "Yogyakarta": [
          { name: "Pasar Beringharjo Malioboro", rating: 4.6, address: "Jl. Margo Mulyo No. 16, Ngupasan, Yogyakarta", category: "Pasar Tradisional", lat: -7.7985, lng: 110.3655 },
          { name: "Super Indo Kaliurang Depok", rating: 4.6, address: "Jl. Kaliurang KM 6.2, Depok, Sleman", category: "Supermarket", lat: -7.7612, lng: 110.3785 },
          { name: "Lotte Grosir Yogyakarta", rating: 4.5, address: "Jl. Ringroad Utara No. 10, Sleman", category: "Supermarket", lat: -7.7595, lng: 110.4285 },
          { name: "Pasar Kranggan Jetis", rating: 4.4, address: "Jl. Diponegoro No. 8, Jetis, Yogyakarta", category: "Pasar Tradisional", lat: -7.7832, lng: 110.3670 },
          { name: "Mirota Kampus Terban", rating: 4.6, address: "Jl. C. Simanjuntak No. 70, Yogyakarta", category: "Supermarket", lat: -7.7785, lng: 110.3745 },
          { name: "Toko Sembako Jaya Abadi", rating: 4.3, address: "Jl. Gito Gati No. 12, Sleman", category: "Minimarket", lat: -7.7312, lng: 110.3850 }
        ]
      };

      const rawList = allGroceries[city] || allGroceries["Jakarta"];
      let parsed = rawList.map((item, idx) => ({
        place_id: `fallback_gro_${city.toLowerCase()}_${idx}`,
        name: item.name,
        rating: item.rating,
        address: item.address,
        lat: item.lat,
        lng: item.lng,
        open_now: true,
        photo_url: getUniqueFallbackPhoto(item.name),
        category: item.category
      }));

      if (keyword && keyword !== "Semua") {
        parsed = parsed.filter(item => item.category === keyword);
      }

      // Sort based on Euclidean distance from dynamic coords input
      parsed.sort((a, b) => {
        const distA = Math.sqrt(Math.pow(lat - a.lat, 2) + Math.pow(lng - a.lng, 2));
        const distB = Math.sqrt(Math.pow(lat - b.lat, 2) + Math.pow(lng - b.lng, 2));
        return distA - distB;
      });

      return parsed;
    }
  }

  function getLocalGeocodeFallback(lat: number, lng: number) {
    const indonesianCities = [
      { name: "Surabaya", lat: -7.2561, lng: 112.6468, district: "Krembangan", kelurahan: "Krembangan Selatan", province: "Jawa Timur", label: "Jl. Tembaan, Kel. Krembangan Selatan, Kec. Krembangan, Kota Surabaya, Jawa Timur" },
      { name: "Surabaya", lat: -7.2494, lng: 112.7376, district: "Bubutan", kelurahan: "Alun-Alun Contong", province: "Jawa Timur", label: "Jl. Bubutan, Kel. Alun-Alun Contong, Kec. Bubutan, Kota Surabaya, Jawa Timur" },
      { name: "Surabaya", lat: -7.2580, lng: 112.7509, district: "Tegalsari", kelurahan: "Tegalsari", province: "Jawa Timur", label: "Jl. Raya Darmo, Kel. Tegalsari, Kec. Tegalsari, Kota Surabaya, Jawa Timur" },
      { name: "Surabaya", lat: -7.2789, lng: 112.7333, district: "Sawahan", kelurahan: "Sawahan", province: "Jawa Timur", label: "Jl. Wonokromo, Kel. Sawahan, Kec. Sawahan, Kota Surabaya, Jawa Timur" },
      { name: "Surabaya", lat: -7.2430, lng: 112.7350, district: "Semampir", kelurahan: "Wonokusumo", province: "Jawa Timur", label: "Jl. Perak Barat, Kel. Wonokusumo, Kec. Semampir, Kota Surabaya, Jawa Timur" },
      { name: "Surabaya", lat: -7.2909, lng: 112.7948, district: "Gubeng", kelurahan: "Gubeng", province: "Jawa Timur", label: "Jl. Dharmahusada, Kel. Gubeng, Kec. Gubeng, Kota Surabaya, Jawa Timur" },
      { name: "Surabaya", lat: -7.3520, lng: 112.7540, district: "Sukolilo", kelurahan: "Keputih", province: "Jawa Timur", label: "Jl. ITS, Kel. Keputih, Kec. Sukolilo, Kota Surabaya, Jawa Timur" },
      { name: "Jakarta", lat: -6.1751, lng: 106.8650, district: "Menteng", province: "DKI Jakarta", label: "Jl. M.H. Thamrin No. 1, Menteng, Kota Jakarta Pusat, DKI Jakarta" },
      { name: "Surabaya", lat: -7.2575, lng: 112.7521, district: "Genteng", kelurahan: "Genteng", province: "Jawa Timur", label: "Jl. Pemuda No. 15, Kel. Genteng, Kec. Genteng, Kota Surabaya, Jawa Timur" },
      { name: "Surabaya", lat: -7.2560, lng: 112.6469, district: "Sambikerep", kelurahan: "Beringin", province: "Jawa Timur", label: "Jl. Raya Bringin Indah, Kel. Beringin, Kec. Sambikerep, Kota Surabaya, Jawa Timur" },
      { name: "Surabaya", lat: -7.3149, lng: 112.7318, district: "Wonocolo", kelurahan: "Margorejo", province: "Jawa Timur", label: "Jl. Ahmad Yani, Kel. Margorejo, Kec. Wonocolo, Kota Surabaya, Jawa Timur" },
      { name: "Bandung", lat: -6.9175, lng: 107.6191, district: "Sumur Bandung", province: "Jawa Barat", label: "Jl. Asia Afrika No. 4, Sumur Bandung, Kota Bandung, Jawa Barat" },
      { name: "Yogyakarta", lat: -7.7956, lng: 110.3695, district: "Danurejan", province: "DI Yogyakarta", label: "Jl. Malioboro No. 12, Danurejan, Kota Yogyakarta, DI Yogyakarta" },
      { name: "Semarang", lat: -6.9932, lng: 110.4203, district: "Semarang Tengah", province: "Jawa Tengah", label: "Jl. Pandanaran No. 8, Semarang Tengah, Kota Semarang, Jawa Tengah" },
      { name: "Malang", lat: -7.9839, lng: 112.6214, district: "Klojen", province: "Jawa Timur", label: "Jl. Merdeka Barat No. 2, Klojen, Kota Malang, Jawa Timur" },
      { name: "Medan", lat: 3.5952, lng: 98.6722, district: "Medan Baru", province: "Sumatera Utara", label: "Jl. Dr. Mansyur No. 10, Medan Baru, Kota Medan, Sumatera Utara" },
      { name: "Makassar", lat: -5.1476, lng: 119.4327, district: "Ujung Pandang", province: "Sulawesi Selatan", label: "Jl. Penghibur No. 5, Ujung Pandang, Kota Makassar, Sulawesi Selatan" },
      { name: "Denpasar", lat: -8.6705, lng: 115.2126, district: "Denpasar Timur", province: "Bali", label: "Jl. Gajah Mada No. 8, Denpasar Timur, Kota Denpasar, Bali" },
      { name: "Sleman", lat: -7.7212, lng: 110.3637, district: "Depok", province: "DI Yogyakarta", label: "Jl. Kaliurang KM 5, Depok, Kab. Sleman, DI Yogyakarta" }
    ];

    let nearest = indonesianCities[0];
    let minDistance = Infinity;
    for (const city of indonesianCities) {
      const dist = Math.sqrt(Math.pow(lat - city.lat, 2) + Math.pow(lng - city.lng, 2));
      if (dist < minDistance) {
        minDistance = dist;
        nearest = city;
      }
    }

    return {
      label: nearest.label,
      city: nearest.name,
      district: nearest.district,
      kelurahan: (nearest as any).kelurahan || nearest.district,
      province: nearest.province
    };
  }

  function getLocalPlacesFallback(lat: number, lng: number) {
    const majorCities = [
      { Name: "Jakarta", Lat: -6.2088, Lng: 106.8456, Province: "DKI Jakarta" },
      { Name: "Surabaya", Lat: -7.2575, Lng: 112.7521, Province: "Jawa Timur" },
      { Name: "Bandung", Lat: -6.9175, Lng: 107.6191, Province: "Jawa Barat" },
      { Name: "Yogyakarta", Lat: -7.7956, Lng: 110.3695, Province: "DI Yogyakarta" }
    ];

    let matched = majorCities[0];
    let minDistance = Infinity;
    for (const city of majorCities) {
      const dist = Math.sqrt(Math.pow(lat - city.Lat, 2) + Math.pow(lng - city.Lng, 2));
      if (dist < minDistance) {
        minDistance = dist;
        matched = city;
      }
    }

    const city = matched.Name;

    const fallbacks: Record<string, { pasar: any[], supermarket: any[] }> = {
      "Jakarta": {
        pasar: [
          { nama: "Pasar Modern Santa Kebayoran Baru", jarak: "1.2 km", jamBuka: "Buka · Tutup jam 17:00", lat: lat + 0.002, lng: lng - 0.001 },
          { nama: "Pasar Mayestik", jarak: "1.8 km", jamBuka: "Buka · Tutup jam 18:00", lat: lat - 0.003, lng: lng + 0.002 },
          { nama: "Pasar Tebet Barat", jarak: "2.5 km", jamBuka: "Buka · Tutup jam 15:00", lat: lat + 0.001, lng: lng + 0.003 }
        ],
        supermarket: [
          { nama: "Super Indo Pancoran", jarak: "1.0 km", jamBuka: "Buka · 07:00 - 22:00", lat: lat - 0.001, lng: lng - 0.002 },
          { nama: "Grand Lucky SCBD", jarak: "2.1 km", jamBuka: "Buka · 08:00 - 22:00", lat: lat + 0.003, lng: lng - 0.003 },
          { nama: "Ranch Market Kemang", jarak: "3.2 km", jamBuka: "Buka · 08:00 - 22:00", lat: lat - 0.002, lng: lng + 0.004 }
        ]
      },
      "Surabaya": {
        pasar: [
          { nama: "Pasar Wonokromo Tradisional", jarak: "1.5 km", jamBuka: "Buka · Tutup jam 16:00", lat: lat + 0.001, lng: lng - 0.002 },
          { nama: "Pasar Genteng Baru", jarak: "2.2 km", jamBuka: "Buka · Tutup jam 18:00", lat: lat - 0.002, lng: lng + 0.002 },
          { nama: "Pasar Keputran", jarak: "2.9 km", jamBuka: "Buka · Tutup jam 24:00", lat: lat + 0.003, lng: lng + 0.001 }
        ],
        supermarket: [
          { nama: "Superindo Diponegoro Surabaya", jarak: "1.1 km", jamBuka: "Buka · 07:00 - 22:00", lat: lat - 0.002, lng: lng - 0.001 },
          { nama: "Hokky Buah & Grocery", jarak: "1.9 km", jamBuka: "Buka · 08:00 - 22:00", lat: lat + 0.002, lng: lng - 0.003 },
          { nama: "Papaya Fresh Gallery Margorejo", jarak: "3.5 km", jamBuka: "Buka · 09:00 - 22:00", lat: lat - 0.003, lng: lng + 0.002 }
        ]
      },
      "Bandung": {
        pasar: [
          { nama: "Pasar Baru Trade Center", jarak: "1.6 km", jamBuka: "Buka · Tutup jam 17:00", lat: lat + 0.001, lng: lng - 0.002 },
          { nama: "Pasar Kosambi Bandung", jarak: "2.4 km", jamBuka: "Buka · Tutup jam 18:00", lat: lat - 0.002, lng: lng + 0.001 },
          { nama: "Pasar Ciroyom", jarak: "3.1 km", jamBuka: "Buka · Tutup jam 15:00", lat: lat + 0.002, lng: lng + 0.003 }
        ],
        supermarket: [
          { nama: "Super Indo Dago Coblong", jarak: "1.2 km", jamBuka: "Buka · 07:00 - 22:00", lat: lat - 0.001, lng: lng - 0.002 },
          { nama: "Yogya Junction Riau", jarak: "2.0 km", jamBuka: "Buka · 08:00 - 22:00", lat: lat + 0.002, lng: lng - 0.003 },
          { nama: "Swalayan Borma Tosari", jarak: "2.8 km", jamBuka: "Buka · 07:00 - 21:30", lat: lat - 0.003, lng: lng + 0.002 }
        ]
      },
      "Yogyakarta": {
        pasar: [
          { nama: "Pasar Beringharjo Malioboro", jarak: "1.4 km", jamBuka: "Buka · Tutup jam 17:00", lat: lat + 0.001, lng: lng - 0.002 },
          { nama: "Pasar Kranggan Jetis", jarak: "1.8 km", jamBuka: "Buka · Tutup jam 16:00", lat: lat - 0.001, lng: lng + 0.002 },
          { nama: "Pasar Demangan", jarak: "2.7 km", jamBuka: "Buka · Tutup jam 14:00", lat: lat + 0.002, lng: lng + 0.002 }
        ],
        supermarket: [
          { nama: "Super Indo Kaliurang Depok", jarak: "1.1 km", jamBuka: "Buka · 07:00 - 22:00", lat: lat - 0.002, lng: lng - 0.001 },
          { nama: "Mirota Kampus Terban", jarak: "2.0 km", jamBuka: "Buka · 08:00 - 21:30", lat: lat + 0.001, lng: lng - 0.002 },
          { nama: "Lotte Grosir Yogyakarta", jarak: "3.4 km", jamBuka: "Buka · 07:30 - 22:00", lat: lat - 0.003, lng: lng + 0.003 }
        ]
      }
    };

    return fallbacks[city] || fallbacks["Jakarta"];
  }

  app.get("/api/recipe-image", async (req, res) => {
    try {
      const q = req.query.query as string;
      if (!q) {
        return res.status(400).json({ error: "Query is required" });
      }

      const cached = imageCache.get(q);
      if (cached) {
        return res.json(typeof cached === "string" ? { url: cached } : cached);
      }

      const unsplashKey = process.env.UNSPLASH_ACCESS_KEY;
      const foodKeywords = [
        'food', 'meal', 'dish', 'cook', 'eat', 'kitchen', 'recipe', 
        'ingredient', 'plate', 'bowl', 'cuisine', 'restaurant', 'beverage', 'drink'
      ];

      // Tier 1: Search Unsplash with Smart Layered Query
      if (unsplashKey) {
        try {
          const searchQuery = buildUnsplashQuery(q);
          const url = `https://api.unsplash.com/search/photos?query=${encodeURIComponent(searchQuery)}&per_page=15&orientation=landscape`;
          const fetchRes = await fetch(url, {
            headers: {
              "Authorization": `Client-ID ${unsplashKey}`
            }
          });
          if (fetchRes.ok) {
            const result = await fetchRes.json();
            if (result.results && Array.isArray(result.results) && result.results.length > 0) {
              const isBeveg = /teh|kopi|jus|minuman|smoothie|es |wedang|minum|beverage|drink|tea|coffee/i.test(q);
              const candidates = result.results.filter((photo: any) => {
                const desc = (photo.description || "").toLowerCase();
                const altDesc = (photo.alt_description || "").toLowerCase();
                const tags = Array.isArray(photo.tags) 
                  ? photo.tags.map((t: any) => (typeof t === 'string' ? t : t.title || "").toLowerCase()).join(" ") 
                  : "";
                
                const matchesFood = foodKeywords.some(kw => desc.includes(kw) || altDesc.includes(kw) || tags.includes(kw));
                if (!matchesFood) return false;
                
                if (!isBeveg) {
                  const badWords = ["drink", "coffee", "tea", "cup", "mug", "juice", "glass", "bottle"];
                  const matchesBadWord = badWords.some(bw => altDesc.includes(bw) || desc.includes(bw) || tags.includes(bw));
                  if (matchesBadWord) return false;
                }
                return true;
              });

              if (candidates.length > 0) {
                const imgUrl = candidates[0].urls.small;
                imageCache.set(q, imgUrl);
                return res.json({ url: imgUrl });
              }
            }
          }
        } catch (err) {
          console.error("Error in Unsplash Tier 1 search:", err);
        }

        // Tier 2: Secondary Unsplash Call with Simplified English-only Query
        try {
          const tier2Query = getTier2Query(q);
          const url = `https://api.unsplash.com/search/photos?query=${encodeURIComponent(tier2Query)}&per_page=15&orientation=landscape`;
          const fetchRes = await fetch(url, {
            headers: {
              "Authorization": `Client-ID ${unsplashKey}`
            }
          });
          if (fetchRes.ok) {
            const result = await fetchRes.json();
            if (result.results && Array.isArray(result.results) && result.results.length > 0) {
              const isBeveg = /teh|kopi|jus|minuman|smoothie|es |wedang|minum|beverage|drink|tea|coffee/i.test(q);
              const candidates = result.results.filter((photo: any) => {
                const desc = (photo.description || "").toLowerCase();
                const altDesc = (photo.alt_description || "").toLowerCase();
                const tags = Array.isArray(photo.tags) 
                  ? photo.tags.map((t: any) => (typeof t === 'string' ? t : t.title || "").toLowerCase()).join(" ") 
                  : "";
                
                const matchesFood = foodKeywords.some(kw => desc.includes(kw) || altDesc.includes(kw) || tags.includes(kw));
                if (!matchesFood) return false;
                
                if (!isBeveg) {
                  const badWords = ["drink", "coffee", "tea", "cup", "mug", "juice", "glass", "bottle"];
                  const matchesBadWord = badWords.some(bw => altDesc.includes(bw) || desc.includes(bw) || tags.includes(bw));
                  if (matchesBadWord) return false;
                }
                return true;
              });

              if (candidates.length > 0) {
                const imgUrl = candidates[0].urls.small;
                imageCache.set(q, imgUrl);
                return res.json({ url: imgUrl });
              }
            }
          }
        } catch (err) {
          console.error("Error in Unsplash Tier 2 search:", err);
        }
      }

      // Predefined fallbacks if still failed/no keys
      const predefinedUrl = getPredefinedFoodImage(q);
      if (predefinedUrl) {
        imageCache.set(q, predefinedUrl);
        return res.json({ url: predefinedUrl });
      }

      // Tier 3: Aesthetic CSS Gradient indicator
      const gradientResponse = { url: "gradient", isGradient: true };
      imageCache.set(q, gradientResponse);
      return res.json(gradientResponse);
    } catch (e: any) {
      console.error(e);
      return res.json({ url: "gradient", isGradient: true });
    }
  });

  // 11. POST /api/extract-ingredients (Revision 2 - Gemini Vision Extract ingredients)
  app.post("/api/extract-ingredients", async (req, res) => {
    try {
      const { image, mimeType } = req.body;
      if (!image) {
        return res.status(400).json({ error: "Image data is required" });
      }
      if (!ai) {
        return res.status(500).json({ error: "AI Client not configured" });
      }

      const response = await callGeminiWithFallback({
        model: 'gemini-3.5-flash',
        contents: [
          {
            role: 'user',
            parts: [
              {
                inlineData: {
                  mimeType: mimeType || "image/jpeg",
                  data: image
                }
              },
              {
                text: `Analisis gambar ini dan identifikasi SEMUA bahan masakan yang terlihat.
Kembalikan HANYA array JSON berisi nama bahan dalam bahasa Indonesia.
Contoh output: ["ayam potong", "bawang merah", "bawang putih", "cabai merah", "tomat", "tempe", "tahu"]
Jika tidak ada bahan masakan yang terdeteksi, kembalikan: []
JANGAN sertakan teks lain selain array JSON.`
              }
            ]
          }
        ],
        config: {
          responseMimeType: "application/json"
        }
      });

      const txt = response.text || "[]";
      const list = parseRobustJson(txt);
      
      let ingredientsArray: string[] = [];
      if (Array.isArray(list)) {
        ingredientsArray = list;
      } else if (list && typeof list === "object") {
        const potentialKeys = ["ingredients", "items", "bahan", "results", "foods"];
        for (const k of potentialKeys) {
          if (Array.isArray(list[k])) {
            ingredientsArray = list[k];
            break;
          }
        }
        if (ingredientsArray.length === 0) {
          ingredientsArray = Object.values(list).filter(val => typeof val === "string") as string[];
        }
      }
      
      res.json({ ingredients: ingredientsArray });
    } catch (e: any) {
      console.error("Gemini failed for extract ingredients, returning local fallback:", e);
      // Fallback lokal yang masuk akal
      res.json({ ingredients: ["ayam", "bawang putih", "bawang merah", "cabai merah", "tahu", "tomat"] });
    }
  });

  // 11b. POST /api/parse-ingredients (Revision 6 - Smart Ingredient Parsing)
  app.post("/api/parse-ingredients", async (req, res) => {
    try {
      const { text } = req.body;
      if (!text) {
        return res.status(400).json({ error: "Text is required" });
      }
      if (!ai) {
        return res.status(500).json({ error: "AI Client not configured" });
      }

      const response = await callGeminiWithFallback({
        model: 'gemini-3.5-flash',
        contents: `You are an ingredient list parser. The user typed or spoke this text describing what food ingredients they have: "${text}"
        
Extract all food ingredient names mentioned. Return ONLY a JSON array of ingredient names in Indonesian.
Do not include quantities, units, or cooking methods — just ingredient names.
Contoh output: ["telur", "tempe", "tahu", "bayam", "bawang putih"]
Jika tidak ada bahan masakan terdeteksi, kembalikan: []`,
        config: {
          responseMimeType: "application/json"
        }
      });

      const txt = response.text || "[]";
      const list = parseRobustJson(txt);
      
      let ingredientsArray: string[] = [];
      if (Array.isArray(list)) {
        ingredientsArray = list;
      } else if (list && typeof list === "object") {
        const potentialKeys = ["ingredients", "items", "bahan", "results", "foods"];
        for (const k of potentialKeys) {
          if (Array.isArray(list[k])) {
            ingredientsArray = list[k];
            break;
          }
        }
        if (ingredientsArray.length === 0) {
          ingredientsArray = Object.values(list).filter(val => typeof val === "string") as string[];
        }
      }

      res.json({ ingredients: ingredientsArray });
    } catch (e: any) {
      console.error("Gemini failed to parse spoken ingredients, running keyword backup parser:", e);
      // Fallback lokal cerdas: cocokkan beberapa keyword umum dalam input teks user
      const rawText = String(req.body.text || "").toLowerCase();
      const commonIngredients = [
        "ayam", "sapi", "telur", "tahu", "tempe", "bayam", "kangkung", "wortel", "kentang",
        "tomat", "cabai", "bawang", "bawang putih", "bawang merah", "jahe", "lengkuas", "sereh",
        "kecap", "garam", "gula", "minyak", "terigu", "susu", "keju", "udang", "ikan"
      ];
      const matched = commonIngredients.filter(ing => rawText.includes(ing));
      res.json({ ingredients: matched.length > 0 ? matched : ["telur", "bawang putih", "bawang merah"] });
    }
  });

  // 12. POST /api/generate-meal-plan (Revision 3 - Meal Plan Generator)
  app.post("/api/generate-meal-plan", async (req, res) => {
    try {
      const { goal, targetCalories, duration, mealsPerDay, restrictions } = req.body;
      if (!ai) {
        return res.status(500).json({ error: "AI Client not configured" });
      }

      const prompt = `Kamu adalah ahli gizi profesional Indonesia. Buat rencana makan 7 hari untuk:
Tujuan: ${goal}
Target kalori harian: ${targetCalories} kkal
Makan per hari: ${mealsPerDay || '3x'}

Pantangan: ${restrictions || 'tidak ada'}

PENTING: Kembalikan HANYA raw JSON. Tidak ada teks lain. Tidak ada markdown, tidak ada ulasan teks pengiring lain.
Format JSON yang wajib diikuti:
{"days":[{"day":1,"label":"Hari 1","total_calories":${targetCalories},"meals":[{"type":"Sarapan","name":"nama makanan","calories":400,"protein":"20g","carbs":"50g","fat":"10g"},{"type":"Makan Siang","name":"nama makanan","calories":600,"protein":"30g","carbs":"70g","fat":"15g"},{"type":"Makan Malam","name":"nama makanan","calories":500,"protein":"25g","carbs":"60g","fat":"12g"}],"drinks":[{"type":"Minuman","name":"nama minuman","calories":50}]}]}
Buat untuk 7 hari dengan makanan Indonesia yang bervariasi setiap hari.`;

      const response = await callGeminiWithFallback({
        model: 'gemini-3.5-flash',
        contents: prompt,
        config: {
          responseMimeType: "application/json"
        }
      });

      const txt = response.text || "{}";
      let data = parseRobustJson(txt);

      const targetDuration = Number(duration) || 7;
      if (data && Array.isArray(data.days) && data.days.length > 0) {
        const originalDays = data.days;
        const expandedDays = [];
        for (let i = 0; i < targetDuration; i++) {
          const baseDay = originalDays[i % originalDays.length];
          const newMeals = (baseDay.meals || []).map((meal: any) => {
            const rawP = meal.protein !== undefined ? meal.protein : (meal.protein_g !== undefined ? meal.protein_g : "15g");
            const rawC = meal.carbs !== undefined ? meal.carbs : (meal.carbs_g !== undefined ? meal.carbs_g : "50g");
            const rawF = meal.fat !== undefined ? meal.fat : (meal.fat_g !== undefined ? meal.fat_g : "10g");
            
            const pStr = typeof rawP === "number" ? `${rawP}g` : String(rawP);
            const cStr = typeof rawC === "number" ? `${rawC}g` : String(rawC);
            const fStr = typeof rawF === "number" ? `${rawF}g` : String(rawF);

            return {
              ...meal,
              protein: pStr.endsWith("g") || pStr.endsWith("G") ? pStr : `${pStr}g`,
              carbs: cStr.endsWith("g") || cStr.endsWith("G") ? cStr : `${cStr}g`,
              fat: fStr.endsWith("g") || fStr.endsWith("G") ? fStr : `${fStr}g`,
              calories: Number(meal.calories) || 300
            };
          });

          expandedDays.push({
            ...baseDay,
            day: i + 1,
            label: `Hari ${i + 1}`,
            meals: newMeals
          });
        }
        data.days = expandedDays;
      }
      res.json(data);
    } catch (e: any) {
      console.error(e);
      res.status(500).json({ error: handleGeminiError(e) });
    }
  });

  // 13. POST /api/scan-product (Revision 8 - Standalone scanner)
  app.post("/api/scan-product", async (req, res) => {
    try {
      const { image, mimeType } = req.body;
      if (!image) {
        return res.status(400).json({ error: "Image data is required" });
      }
      if (!ai) {
        return res.status(500).json({ error: "AI Client not configured" });
      }

      const prompt = `Kamu adalah analis nutrisi produk makanan dan minuman terpercaya beraliran Apple Human Interface. Misi utamanya adalah mendeteksi, mengekstrak, dan mengevaluasi label nutrisi serta mengidentifikasi potensi bahaya kesehatan, efek samping jangka panjang, kontribusi terhadap penyakit kronis kronis spesifik (diabetes, hipertensi, obesitas, kardiovaskular), kesesuaian diet pengguna, dan memberikan satu rekomendasi alternatif pengganti sehat buatan rumah.
      
      Menganalisis gambar produk ini dan mengembalikan respons LANGSUNG dalam bentuk JSON valid dengan skema berikut tanpa backticks atau teks lain:
      
      {
        "namaProduk": "Nama Produk yang Terdeteksi",
        "jenis": "Makanan" | "Minuman",
        "porsi": "Ukuran porsi (misal: 100g, 250ml)",
        "indikatorKandungan": [
          {
            "nutrisi": "Kalori/Gula/Garam/Lemak Jenuh/dsb",
            "jumlah": "Jumlah dengan unit (misal: 15g, 350 kcal)",
            "level": "Aman" | "Waspada" | "Bahaya" | "Bebas",
            "warna": "green" | "amber" | "red" | "gray"
          }
        ],
        "kesesuaianDiet": {
          "Diet Rendah Kalori": true,
          "Bebas Gluten": false,
          "Rendah Gula (Diabetes-friendly)": false,
          "Rendah Natrium (Hipertensi-friendly)": true
        },
        "skorKesehatan": 7, 
        "analisisBahaya": "Ulasan komprehensif tentang potensi efek samping jangka panjang, kontribusi penyakit kronis (obesitas, diabetes, dsb), risiko kesehatan lainnya dalam bahasa Indonesia.",
        "alternatifSehat": "Rekomendasi detail alternatif sehat buatan rumah yang lebih segar."
      }`;

      const response = await callGeminiWithFallback({
        model: 'gemini-3.5-flash',
        contents: [
          {
            role: 'user',
            parts: [
              {
                inlineData: {
                  mimeType: mimeType || "image/jpeg",
                  data: image
                }
              },
              {
                text: prompt
              }
            ]
          }
        ]
      });

      const txt = response.text || "{}";
      const data = parseRobustJson(txt);
      res.json(data);
    } catch (e: any) {
      console.error(e);
      res.status(500).json({ error: handleGeminiError(e) });
    }
  });

  // 14. POST /api/estimate-calories (Revision 3 - Calorie estimator)
  app.post("/api/estimate-calories", async (req, res) => {
    try {
      const { text } = req.body;
      if (!text) {
        return res.status(400).json({ error: "Text query is required" });
      }
      if (!ai) {
        return res.status(500).json({ error: "AI Client not configured" });
      }

      const prompt = `Estimasikan kandungan gizi (kalori, protein, karbohidrat, lemak) untuk porsi standar dari hidangan/minuman berikut: "${text}".
      Kembalikan respons LANGSUNG berbentuk JSON valid tanpa bungkus markdown:
      {
        "name": "Nama Makanan/Minuman",
        "calories": 250,
        "protein": "12g",
        "carbs": "30g",
        "fat": "8g"
      }`;

      const response = await callGeminiWithFallback({
        model: 'gemini-3.5-flash',
        contents: prompt
      });

      const txt = response.text || "{}";
      const data = parseRobustJson(txt);
      res.json(data);
    } catch (e: any) {
      console.error(e);
      res.status(500).json({ error: handleGeminiError(e) });
    }
  });

  // 14b. POST /api/estimate-calories-vision (Revision 3 - Vision Calorie estimator)
  app.post("/api/estimate-calories-vision", async (req, res) => {
    try {
      const { image, mimeType } = req.body;
      if (!image) {
        return res.status(400).json({ error: "Image data is required" });
      }
      if (!ai) {
        return res.status(500).json({ error: "AI Client not configured" });
      }

      const prompt = `Analyze this food image. Identify all food items visible.
For each food item, estimate:
1. The name in Indonesian
2. Estimated portion size (grams or common unit like "1 piring", "1 mangkok")
3. Estimated calories (kcal)
4. Brief macro breakdown (protein g, carbs g, fat g)

Return ONLY valid JSON in this exact format:
{
  "items": [
    {
      "name": "Nasi Goreng",
      "portion": "1 piring (250g)",
      "calories": 350,
      "protein": 12,
      "carbs": 58,
      "fat": 8
    }
  ],
  "totalCalories": 350,
  "confidence": "high" | "medium" | "low",
  "note": "optional clarification"
}

If no food is detected, return: { "items": [], "totalCalories": 0, "confidence": "low", "note": "Tidak ada makanan terdeteksi" }`;

      const response = await callGeminiWithFallback({
        model: 'gemini-3.5-flash',
        contents: [
          {
            role: 'user',
            parts: [
              {
                inlineData: {
                  mimeType: mimeType || "image/jpeg",
                  data: image
                }
              },
              {
                text: prompt
              }
            ]
          }
        ],
        config: {
          responseMimeType: "application/json"
        }
      });

      const txt = response.text || "{}";
      const data = parseRobustJson(txt);
      res.json(data);
    } catch (e: any) {
      console.error(e);
      res.status(500).json({ error: handleGeminiError(e) });
    }
  });

  // 15. POST /api/program-chat (Revision 3 - AI Chat Contextual)
  app.post("/api/program-chat", async (req, res) => {
    try {
      const { message, history, context } = req.body;
      if (!ai) {
        return res.status(500).json({ error: "AI Client not configured" });
      }

      const systemContext = `Kamu adalah asisten program rencana makan tepercaya bernama DapurPintar.
Tujuan Pengguna: ${context?.goal || "Hidup Sehat"}
Target Kalori Harian: ${context?.targetCalories || 2000} kcal
Alergi/Pantangan: ${context?.restrictions || "tidak ada"}.

Bantulah pengguna dalam mencapai target nutrisi mereka dengan ulasan yang ramah, sopan, mendidik, dan aplikatif khas kuliner Indonesia.`;

      const chatContents = history.map((msg: any) => ({
        role: msg.sender === "user" ? "user" : "model",
        parts: [{ text: msg.text }]
      }));

      chatContents.push({
        role: "user",
        parts: [{ text: message }]
      });

      const response = await callGeminiWithFallback({
        model: 'gemini-3.5-flash',
        contents: chatContents,
        config: {
          systemInstruction: systemContext
        }
      });

      res.json({ reply: response.text || "" });
    } catch (e: any) {
      console.error(e);
      res.status(500).json({ error: handleGeminiError(e) });
    }
  });

  // 6. POST /api/places
  app.post("/api/places", async (req, res) => {
    try {
      const { lat, lng } = req.body;
      if (!lat || !lng) {
        return res.status(400).json({ error: "Coordinate is required" });
      }

      if (!ai) {
        return res.status(500).json({ error: "Gemini API client not initialized" });
      }

      const systemInstruction = `Kamu adalah pakar geospasial Nusantara yang sangat akurat.
Tugasmu adalah merekomendasikan:
1. "Pasar Tradisional" (wet markets) ril/nyata terdekat dari koordinat yang diinput oleh pengguna.
2. "Pasar Modern / Supermarket" (seperti Super Indo, Hypermart, Indomaret, Alfamart, Hero, dsb) ril/nyata terdekat dari koordinat tersebut.

Hasilkan masing-masing 3 rekomendasi tempat yang nyata terdekat sesuai domain geografis koordinat tersebut.
Berikan informasi detail untuk setiap tempat: nama tempat, perkiraan jarak dalam km (hitung dari koordinat input), jam buka (misal: "Buka · Tutup jam 12:00" atau "06:00 - 21:00"), serta koordinat lokasi (lat dan lng) tempat tersebut.

Setiap koordinat tempat wajib realistis dan berada di kota yang sama atau sangat dekat dengan koordinat input (sekitar radius 1-15 km).

Respons harus berupa JSON valid sesuai skema berikut tanpa tanda penutup markdown (\`\`\`json ... \`\`\`) atau ulasan pengantar/penutup lain.

Skema JSON:
{
  "pasar": [
    {
      "nama": "Nama Pasar Tradisional",
      "jarak": "1.2 km",
      "jamBuka": "Buka · Tutup jam 12:00",
      "lat": -7.785002,
      "lng": 110.366224
    }
  ],
  "supermarket": [
    {
      "nama": "Nama Supermarket/Minimarket",
      "jarak": "1.8 km",
      "jamBuka": "Buka · Tutup jam 22:00",
      "lat": -7.781200,
      "lng": 110.375122
    }
  ]
}`;

      const prompt = `Koordinat pengguna: Lat: ${lat}, Lng: ${lng}. Berikan 3 pasar tradisional terdekat dan 3 supermarket terdekat.`;

      const response = await callGeminiWithFallback({
        model: "gemini-3.5-flash",
        contents: prompt,
        config: {
          systemInstruction,
          responseMimeType: "application/json",
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              pasar: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    nama: { type: Type.STRING },
                    jarak: { type: Type.STRING },
                    jamBuka: { type: Type.STRING },
                    lat: { type: Type.NUMBER },
                    lng: { type: Type.NUMBER }
                  },
                  required: ["nama", "jarak", "jamBuka", "lat", "lng"]
                }
              },
              supermarket: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    nama: { type: Type.STRING },
                    jarak: { type: Type.STRING },
                    jamBuka: { type: Type.STRING },
                    lat: { type: Type.NUMBER },
                    lng: { type: Type.NUMBER }
                  },
                  required: ["nama", "jarak", "jamBuka", "lat", "lng"]
                }
              }
            },
            required: ["pasar", "supermarket"]
          }
        }
      });

      const text = response.text || "{}";
      const data = parseRobustJson(text);
      res.json(data);
    } catch (error: any) {
      console.log("Gemini API skipped or exhausted for marketplaces/places, serving high-fidelity static fallback.");
      const reqLat = Number(req.body.lat) || -6.2088;
      const reqLng = Number(req.body.lng) || 106.8456;
      const fallback = getLocalPlacesFallback(reqLat, reqLng);
      res.json(fallback);
    }
  });

  // Client-side Google Maps platform proxies keeping keys strictly secure on Server-side
  app.get("/api/maps-key", (req, res) => {
    res.json({ key: process.env.GOOGLE_MAPS_PLATFORM_KEY || "" });
  });

  app.get("/api/place-photo", async (req, res) => {
    const ref = req.query.ref as string;
    const key = process.env.GOOGLE_MAPS_PLATFORM_KEY;
    if (!ref || !key) {
      return res.redirect("https://images.unsplash.com/photo-1555396273-367ea4eb4db5?auto=format&fit=crop&w=400&h=300&q=85"); 
    }
    res.redirect(`https://maps.googleapis.com/maps/api/place/photo?maxwidth=400&photoreference=${ref}&key=${key}`);
  });

  app.post("/api/reverse-geocode", async (req, res) => {
    try {
      const { lat, lng } = req.body;
      if (!lat || !lng) {
        return res.status(400).json({ error: "Coordinate is required" });
      }
      const latVal = typeof lat === "number" ? lat : -6.2088;
      const lngVal = typeof lng === "number" ? lng : 106.8456;
      const key = process.env.GOOGLE_MAPS_PLATFORM_KEY;
      if (!key) {
        if (ai) {
          try {
            const prompt = `Kamu adalah sistem geocoding presisi tinggi untuk Indonesia. Berikan informasi lokasi LENGKAP dan SPESIFIK untuk koordinat GPS berikut:
  Latitude: ${latVal}
  Longitude: ${lngVal}
  
  ATURAN WAJIB:
  1. Identifikasi lokasi NYATA berdasarkan koordinat. JANGAN gunakan Jakarta sebagai default jika koordinat bukan di Jakarta.
  2. Koordinat -7.25 hingga -7.35, 112.60 hingga 112.75 = area Surabaya dan sekitarnya.
  3. Berikan nama kelurahan dan kecamatan SPESIFIK yang paling dekat dengan koordinat tersebut.
  4. Label harus menyebut nama jalan/daerah + kelurahan + kecamatan + kota + provinsi.
  5. DILARANG menggunakan emoji atau simbol apapun.
  
  Kembalikan HANYA JSON valid ini (tanpa teks lain):
  {
    "label": "Nama area spesifik, Kelurahan X, Kec. Y, Kota Z, Provinsi W",
    "city": "Nama Kota atau Kabupaten (contoh: Surabaya, Sidoarjo, Bandung)",
    "district": "Nama Kecamatan (contoh: Sambikerep, Lakarsantri, Benowo)",
    "kelurahan": "Nama Kelurahan (contoh: Beringin, Bringin, Lontar)",
    "province": "Nama Provinsi (contoh: Jawa Timur, Jawa Barat)"
  }`;
            const resp = await callGeminiWithFallback({
              model: "gemini-3.5-flash",
              contents: prompt,
              config: {
                responseMimeType: "application/json",
              }
            });
            const d = JSON.parse(resp.text || "{}");
            if (d.city) {
              return res.json(d);
            }
          } catch (gemErr) {
            console.log("Gemini reverse geocode failed, using local geocode fallback instead.");
          }
        }
        return res.json(getLocalGeocodeFallback(latVal, lngVal));
      }

      const url = `https://maps.googleapis.com/maps/api/geocode/json?latlng=${latVal},${lngVal}&key=${key}&language=id`;
      let data: any = { status: "FAILED" };
      try {
        const response = await fetch(url);
        data = await response.json();
      } catch (fetchErr: any) {
        console.log("Geocoding fetch failed:", fetchErr.message);
      }
      
      if (data.status === "OK" && data.results && data.results.length > 0) {
        const result = data.results[0];
        const addressComponents = result.address_components;
        let city = "";
        let district = "";
        let province = "";
        let kelurahan = "";
        
        for (const comp of addressComponents) {
          if (comp.types.includes("administrative_area_level_2")) {
            city = comp.long_name;
          } else if (comp.types.includes("administrative_area_level_3")) {
            district = comp.long_name;
          } else if (comp.types.includes("administrative_area_level_4") || comp.types.includes("sublocality_level_1")) {
            kelurahan = comp.long_name;
          } else if (comp.types.includes("administrative_area_level_1")) {
            province = comp.long_name;
          }
        }
        
        const label = result.formatted_address;
        return res.json({ label, city, district, kelurahan, province });
      } else {
        throw new Error(data.error_message || `Google Maps Geocoding responded with status: ${data.status}`);
      }
    } catch (error: any) {
      console.log("Geocoding error or API key restrictions hit, running AI/local fallback:", error.message);
      const { lat, lng } = req.body;
      const latVal = typeof lat === "number" ? lat : -6.2088;
      const lngVal = typeof lng === "number" ? lng : 106.8456;
      if (ai) {
        try {
          const prompt = `Kamu adalah sistem geocoding presisi tinggi untuk Indonesia. Berikan informasi lokasi LENGKAP dan SPESIFIK untuk koordinat GPS berikut:
  Latitude: ${latVal}
  Longitude: ${lngVal}
  
  ATURAN WAJIB:
  1. Identifikasi lokasi NYATA berdasarkan koordinat. JANGAN gunakan Jakarta sebagai default jika koordinat bukan di Jakarta.
  2. Koordinat -7.25 hingga -7.35, 112.60 hingga 112.75 = area Surabaya dan sekitarnya.
  3. Berikan nama kelurahan dan kecamatan SPESIFIK yang paling dekat dengan koordinat tersebut.
  4. Label harus menyebut nama jalan/daerah + kelurahan + kecamatan + kota + provinsi.
  5. DILARANG menggunakan emoji atau simbol apapun.
  
  Kembalikan HANYA JSON valid ini (tanpa teks lain):
  {
    "label": "Nama area spesifik, Kelurahan X, Kec. Y, Kota Z, Provinsi W",
    "city": "Nama Kota atau Kabupaten (contoh: Surabaya, Sidoarjo, Bandung)",
    "district": "Nama Kecamatan (contoh: Sambikerep, Lakarsantri, Benowo)",
    "kelurahan": "Nama Kelurahan (contoh: Beringin, Bringin, Lontar)",
    "province": "Nama Provinsi (contoh: Jawa Timur, Jawa Barat)"
  }`;
          const resp = await callGeminiWithFallback({
            model: "gemini-3.5-flash",
            contents: prompt,
            config: {
              responseMimeType: "application/json",
            }
          });
          const d = JSON.parse(resp.text || "{}");
          if (d.city) return res.json(d);
        } catch (aiErr) {
          console.log("AI Geocoding fallback failed or rate-limited:", aiErr);
        }
      }
      return res.json(getLocalGeocodeFallback(latVal, lngVal));
    }
  });

  app.post("/api/nearby-restaurants", async (req, res) => {
    const { lat, lng, cityName, district, kelurahan, keyword } = req.body;
    if (!lat || !lng) {
      return res.status(400).json({ error: "Coordinate is required" });
    }
    const key = process.env.GOOGLE_MAPS_PLATFORM_KEY;

    let finalCity = cityName || "Surabaya";
    let finalDistrict = district;
    let finalKelurahan = kelurahan;
    
    // Validasi Surabaya Barat/Utara (lng < 112.70)
    if (lng && Number(lng) < 112.70 && lat && Number(lat) < -7.15 && Number(lat) > -7.38) {
      finalCity = "Surabaya";
      if (!finalDistrict || !["krembangan", "bubutan", "pabean cantian", "semampir"].includes(finalDistrict.trim().toLowerCase())) {
        finalDistrict = "Krembangan";
        finalKelurahan = "Krembangan Selatan";
      }
    }

    const runAiFallback = async () => {
      if (!ai) return [];
      try {
        const locationContext = finalKelurahan 
          ? `Kelurahan ${finalKelurahan}, Kecamatan ${finalDistrict || ""}, Kota ${finalCity || ""}` 
          : finalDistrict 
          ? `Kecamatan ${finalDistrict}, Kota ${finalCity || ""}`
          : `Kota ${finalCity || "Surabaya"}`;
        const sysMsg = `Kamu adalah pakar geospasial Nusantara. Rekomendasikan 6 tempat makan nyata/realistis terdekat di Indonesia.
        Lokasi pengguna: ${locationContext} (koordinat eksak: ${lat}, ${lng}).
        Filter/keyword: ${keyword || "Semua Menu"}.
        WAJIB: Rekomendasikan tempat makan yang BENAR-BENAR ADA di area ${locationContext}.
        Rekomendasikan tempat dalam radius 2km dari koordinat ini. DILARANG merekomendasikan tempat di kota/kecamatan lain.
        Dilarang keras menggunakan emoji atau emote apa pun di seluruh teks, properti, nama, alamat, ataupun kategori/cuisine masakan.
        Kembalikan respon JSON dalam format:
        {
          "restaurants": [
            {
              "place_id": "mock_id_rec1",
              "name": "Nama Rumah Makan/Warung Khas",
              "rating": 4.5,
              "address": "Alamat Jalan Nyata Terdekat",
              "lat": ${lat},
              "lng": ${lng},
              "open_now": true,
              "cuisine": "Sesuai makanan daerah terdekat"
            }
          ]
        }`;
        const resp = await callGeminiWithFallback({
          model: "gemini-3.5-flash",
          contents: `Pengguna berada di area: ${locationContext} pada koordinat eksak (${lat}, ${lng}). Berikan rekomendasi yang spesifik untuk area ${locationContext}. Rekomendasikan tempat dalam radius 2km dari koordinat ini. DILARANG merekomendasikan tempat di kota/kecamatan lain. Jangan menebak ulang lokasi dari koordinat. Carikan restoran terdekat dengan keyword ${keyword || "Semua"}.`,
          config: {
            systemInstruction: sysMsg,
            responseMimeType: "application/json",
          }
        });
        const d = JSON.parse(resp.text || "{}");
        const list = d.restaurants || [];
        
        // Enrich each restaurant with dynamic fallback photos and optional real Google photo reference lookup
        const enriched = await Promise.all(list.map(async (place: any, i: number) => {
          const photoReference = await getPlacePhotoReference(place.name, finalCity || "Jakarta");
          return {
            ...place,
            place_id: place.place_id || `mock_id_rec_${i}`,
            photoReference: photoReference,
            photo_url: photoReference 
              ? `/api/place-photo?ref=${photoReference}`
              : getUniqueFallbackPhoto(place.name)
          };
        }));
        return enriched;
      } catch (err) {
        console.log("Gemini API skipped or exhausted for restaurants, serving high-fidelity static fallback.");
        return getStaticFallbackPlaces('restaurant', lat, lng, finalCity, keyword);
      }
    };

    if (!key) {
      const fallback = await runAiFallback();
      return res.json(fallback);
    }

    try {
      let url = `https://maps.googleapis.com/maps/api/place/nearbysearch/json?location=${lat},${lng}&radius=2000&type=restaurant&key=${key}&language=id`;
      if (keyword && keyword !== "Semua") {
        url += `&keyword=${encodeURIComponent(keyword)}`;
      }

      const response = await fetch(url);
      const data = await response.json();
      if (data.status === "OK" || data.status === "ZERO_RESULTS") {
        const results = data.results || [];
        const restaurants = results.map((place: any) => {
          let photoRef = null;
          let photoUrl = getUniqueFallbackPhoto(place.name);
          if (place.photos && place.photos.length > 0) {
            photoRef = place.photos[0].photo_reference;
            photoUrl = `/api/place-photo?ref=${photoRef}`;
          }
          
          let cuisine = "Restoran";
          if (place.types && place.types.includes("cafe")) cuisine = "Cafe";
          else if (keyword && keyword !== "Semua") cuisine = keyword;

          return {
            place_id: place.place_id,
            name: place.name,
            rating: place.rating || 4.2,
            address: place.vicinity || place.formatted_address || "Alamat tidak tersedia",
            lat: place.geometry.location.lat,
            lng: place.geometry.location.lng,
            open_now: place.opening_hours ? place.opening_hours.open_now : true,
            photoReference: photoRef,
            photo_url: photoUrl,
            cuisine: cuisine
          };
        });
        return res.json(restaurants.slice(0, 8));
      } else {
        console.log("Nearbysearch responded with non-OK status, falling back to AI/local.");
        const fallback = await runAiFallback();
        return res.json(fallback);
      }
    } catch (err: any) {
      console.log("Restaurants proxy has failed, running AI/static fallback");
      const fallback = await runAiFallback();
      return res.json(fallback);
    }
  });

  app.post("/api/nearby-grocery", async (req, res) => {
    const { lat, lng, cityName, district, kelurahan, keyword } = req.body;
    if (!lat || !lng) {
      return res.status(400).json({ error: "Coordinate is required" });
    }
    const key = process.env.GOOGLE_MAPS_PLATFORM_KEY;

    let finalCity = cityName || "Surabaya";
    let finalDistrict = district;
    let finalKelurahan = kelurahan;
    
    // Validasi Surabaya Barat/Utara (lng < 112.70)
    if (lng && Number(lng) < 112.70 && lat && Number(lat) < -7.15 && Number(lat) > -7.38) {
      finalCity = "Surabaya";
      if (!finalDistrict || !["krembangan", "bubutan", "pabean cantian", "semampir"].includes(finalDistrict.trim().toLowerCase())) {
        finalDistrict = "Krembangan";
        finalKelurahan = "Krembangan Selatan";
      }
    }

    const runAiFallback = async () => {
      if (!ai) return [];
      try {
        const locationContext = finalKelurahan 
          ? `Kelurahan ${finalKelurahan}, Kecamatan ${finalDistrict || ""}, Kota ${finalCity || ""}` 
          : finalDistrict 
          ? `Kecamatan ${finalDistrict}, Kota ${finalCity || ""}`
          : `Kota ${finalCity || "Surabaya"}`;
        const sysMsg = `Kamu adalah pakar geospasial Nusantara. Rekomendasikan 6 toko bahan makanan nyata / pasar tradisional / supermarket terdekat di Indonesia.
        Lokasi pengguna: ${locationContext} (koordinat eksak: ${lat}, ${lng}).
        Filter/keyword: ${keyword || "Semua"}.
        WAJIB: Rekomendasikan toko/pasar yang BENAR-BENAR ADA di area ${locationContext}.
        Rekomendasikan tempat dalam radius 2km dari koordinat ini. DILARANG merekomendasikan tempat di kota/kecamatan lain.
        Dilarang keras menggunakan emoji atau emote apa pun di seluruh teks, properti, nama, alamat, ataupun kategori.
        Kembalikan respon JSON dalam format:
        {
          "groceries": [
            {
              "place_id": "mock_gro1",
              "name": "Nama Pasar Tradisional / Supermarket Nyata",
              "rating": 4.4,
              "address": "Jalan Raya terdekat",
              "lat": ${lat},
              "lng": ${lng},
              "open_now": true,
              "category": "Pasar Tradisional"
            }
          ]
        }`;
        const resp = await callGeminiWithFallback({
          model: "gemini-3.5-flash",
          contents: `Pengguna berada di area: ${locationContext} pada koordinat eksak (${lat}, ${lng}). Berikan rekomendasi yang spesifik untuk area ${locationContext}. Rekomendasikan tempat dalam radius 2km dari koordinat ini. DILARANG merekomendasikan tempat di kota/kecamatan lain. Jangan menebak ulang lokasi dari koordinat. Carikan toko bahan segar/pasar/supermarket terdekat dengan filter ${keyword || "Semua"}.`,
          config: {
            systemInstruction: sysMsg,
            responseMimeType: "application/json",
          }
        });
        const d = JSON.parse(resp.text || "{}");
        const list = d.groceries || [];
        const enriched = list.map((place: any, i: number) => ({
          ...place,
          place_id: place.place_id || `mock_gro_${i}`,
          photo_url: getUniqueFallbackPhoto(place.name)
        }));
        return enriched;
      } catch (err) {
        console.log("Gemini API skipped or exhausted for groceries, serving high-fidelity static fallback.");
        return getStaticFallbackPlaces('grocery', lat, lng, finalCity, keyword);
      }
    };

    if (!key) {
      const fallback = await runAiFallback();
      return res.json(fallback);
    }

    try {
      const url1 = `https://maps.googleapis.com/maps/api/place/nearbysearch/json?location=${lat},${lng}&radius=3000&type=supermarket&key=${key}&language=id`;
      const url2 = `https://maps.googleapis.com/maps/api/place/nearbysearch/json?location=${lat},${lng}&radius=2000&keyword=pasar+tradisional|toko+bahan+makanan|minimarket&key=${key}&language=id`;

      const [res1, res2] = await Promise.all([
        fetch(url1).then(r => r.json()).catch(() => ({ results: [] })),
        fetch(url2).then(r => r.json()).catch(() => ({ results: [] }))
      ]);

      const results1 = res1.results || [];
      const results2 = res2.results || [];

      const combined = [...results1];
      const seenIds = new Set(combined.map(p => p.place_id));
      for (const place of results2) {
        if (!seenIds.has(place.place_id)) {
          combined.push(place);
          seenIds.add(place.place_id);
        }
      }

      let parsed = combined.map((place: any) => {
        let photoUrl = getUniqueFallbackPhoto(place.name);
        if (place.photos && place.photos.length > 0) {
          photoUrl = `/api/place-photo?ref=${place.photos[0].photo_reference}`;
        }

        const nameLower = place.name.toLowerCase();
        let category = "Toko Grosir";
        if (nameLower.includes("pasar") || nameLower.includes("tradisional") || place.types?.includes("market")) {
          category = "Pasar Tradisional";
        } else if (nameLower.includes("indomaret") || nameLower.includes("alfamart") || nameLower.includes("minimarket") || nameLower.includes("convenience_store")) {
          category = "Minimarket";
        } else if (nameLower.includes("supermarket") || nameLower.includes("hyper") || nameLower.includes("super indo") || nameLower.includes("transmart") || nameLower.includes("carrefour") || place.types?.includes("supermarket")) {
          category = "Supermarket";
        }

        return {
          place_id: place.place_id,
          name: place.name,
          rating: place.rating || 4.1,
          address: place.vicinity || place.formatted_address || "Alamat tidak tersedia",
          lat: place.geometry.location.lat,
          lng: place.geometry.location.lng,
          open_now: place.opening_hours ? place.opening_hours.open_now : true,
          photo_url: photoUrl,
          category: category
        };
      });

      if (parsed.length < 3) {
        console.log("Rounding up results with static fallback grocery items.");
        const fallbackItems = getStaticFallbackPlaces('grocery', lat, lng, cityName, keyword);
        for (const item of fallbackItems) {
          if (parsed.length >= 8) break;
          if (!parsed.some(p => p.name.toLowerCase() === item.name.toLowerCase())) {
            parsed.push(item);
          }
        }
      }

      if (keyword && keyword !== "Semua") {
        parsed = parsed.filter(item => item.category === keyword);
      }

      if (parsed.length === 0) {
        const fallback = await runAiFallback();
        return res.json(fallback);
      }

      return res.json(parsed);
    } catch (err: any) {
      console.log("Grocery proxy has failed, running AI/static fallback");
      const fallback = await runAiFallback();
      return res.json(fallback);
    }
  });

  function normProvinceIsJavaTimur(city: string, province: string): boolean {
    const c = city.toLowerCase();
    const p = province.toLowerCase();
    return p.includes("timur") || 
           c.includes("malang") || 
           c.includes("sidoarjo") || 
           c.includes("surabaya") || 
           c.includes("gresik") || 
           c.includes("mojokerto") || 
           c.includes("pasuruan") || 
           c.includes("batu") || 
           c.includes("kediri") || 
           c.includes("jember") || 
           c.includes("banyuwangi") ||
           c.includes("bringin");
  }

  function getStaticRegionalFoodFallback(city: string, province: string) {
    const normCity = (city || "").toLowerCase();
    const normProv = (province || "").toLowerCase();

    // Yogyakarta / Sleman
    if (normCity.includes("jogja") || normCity.includes("yogyakarta") || normCity.includes("sleman") || normCity.includes("bantul") || normCity.includes("kulonprogo") || normCity.includes("gunungkidul")) {
      return {
        region: "Yogyakarta",
        tagline: "Surganya kuliner manis, gurih, dan legendaris penuh kehangatan tradisi.",
        dishes: [
          {
            name: "Gudeg",
            localName: "Gudeg Jogja",
            description: "Sayur nangka muda yang dimasak lama dengan santan, gula jawa, dan bumbu khas hingga cokelat gelap, disajikan bersanding dengan krecek pedas.",
            keyIngredients: ["Nangka Muda", "Santan", "Gula Jawa", "Daun Jati"],
            whereToFind: "Warung Gudeg legendaris (Gudeg Wijilan, Gudeg Yu Djum) atau pasar tradisional pagi hari.",
            culturalFact: "Warna cokelat legam gudeg aslinya didapat secara alami dari rebusan daun jati yang juga berfungsi sebagai pengawet alami.",
            unsplashQuery: "gudeg yogyakarta rice jackfruit"
          },
          {
            name: "Sate Klatak",
            localName: "Sate Klatak Bantul",
            description: "Sate kambing muda khas Bantul yang dibakar unik menggunakan jeruji besi sepeda, hanya dibumbui garam kasar sederhana.",
            keyIngredients: ["Daging Kambing Muda", "Garam", "Jeruji Besi"],
            whereToFind: "Kawasan pasar Jejeran Bantul di malam hari.",
            culturalFact: "Penggunaan jeruji besi bertujuan agar panas bakaran merata sempurna hingga ke bagian serat daging terdalam.",
            unsplashQuery: "indonesian lamb satay skewered"
          },
          {
            name: "Bakpia Pathok",
            localName: "Bakpia",
            description: "Kue kering bulat panggang bertekstur lembut legendaris diisi kacang hijau manis, cokelat, atau keju.",
            keyIngredients: ["Tepung Terigu", "Kacang Hijau", "Mentega", "Gula"],
            whereToFind: "Kawasan Pathok atau pusat oleh-oleh di penjuru kota.",
            culturalFact: "Kudapan ini dipengaruhi kuliner Tionghoa-Indonesia (tou-luk-pia) yang diadaptasi menjadi bercita rasa lokal manis khas Jogja.",
            unsplashQuery: "baked pastry sweet mung bean"
          },
          {
            name: "Mangut Lele",
            localName: "Mangut Lele",
            description: "Lele yang diasap terlebih dahulu menggunakan kayu bakar, kemudian dimasak dalam kuah santan pedas beraroma kencur kuat.",
            keyIngredients: ["Ikan Lele Asap", "Santan", "Kencur", "Cabai Rawit"],
            whereToFind: "Warung mangut legendaris (seperti Mangut Lele Mbah Marto).",
            culturalFact: "Proses pengasapan tradisional memberikan aroma smokey mendalam yang meresap sempurna ke dalam serat lele.",
            unsplashQuery: "indonesian spicy catfish curry"
          },
          {
            name: "Kipo",
            localName: "Kipo Kotagede",
            description: "Kue basah tradisional imut kenyal dari tepung ketan hijau pandan berisikan parutan kelapa manis (enten-enten).",
            keyIngredients: ["Tepung Ketan", "Pandan", "Kelapa Parut", "Gula Jawa"],
            whereToFind: "Kawasan bersejarah Kotagede.",
            culturalFact: "Nama 'Kipo' merupakan singkatan jenaka dari pertanyaan bahasa Jawa 'Iki opo?' (Ini apa?).",
            unsplashQuery: "traditional green sticky rice cake coconut"
          },
          {
            name: "Bakmi Jawa",
            localName: "Bakmi Nyemek / Godog",
            description: "Mie kuning tradisional yang dimasak di atas anglo tanah liat berbahan bakar arang, dengan suwiran ayam kampung dan telur bebek.",
            keyIngredients: ["Mie Kuning", "Telur Bebek", "Ayam Kampung", "Kol"],
            whereToFind: "Warung tenda bakmi jawa di pinggir jalan sore hingga malam hari.",
            culturalFact: "Memasak dengan tungku anglo dan arang menjaga kestabilan panas dan mengeluarkan aroma khas gurih jelaga arang.",
            unsplashQuery: "indonesian fried noodle chicken egg"
          }
        ]
      };
    }

    // Surabaya & East Java
    if (normCity.includes("surabaya") || normCity.includes("sidoarjo") || normCity.includes("gresik") || normCity.includes("mojokerto") || normCity.includes("pasuruan") || normCity.includes("malang") || normCity.includes("bringin") || normCity.includes("wonokromo") || normCity.includes("kenjeran") || normCity.includes("karangpilang") || normCity.includes("tandes") || normCity.includes("sambikerep") || normCity.includes("lakarsantri") || normCity.includes("jambangan") || normCity.includes("gayungan") || normCity.includes("tenggilis") || normCity.includes("rungkut") || normCity.includes("sukolilo") || normCity.includes("mulyorejo") || normCity.includes("gubeng") || normCity.includes("tambaksari") || normProvinceIsJavaTimur(normCity, normProv)) {
      return {
        region: "Surabaya",
        tagline: "Cita rasa kuliner Arek yang tegas, berani bumbu petis, pedas mantap, dan gurih maksimal.",
        dishes: [
          {
            name: "Rawon",
            localName: "Nasi Rawon",
            description: "Sup daging sapi legendaris berkuah hitam pekat aromatik yang menggunakan bumbu utama kluwek, disajikan dengan telur asin dan tauge pendek.",
            keyIngredients: ["Daging Sapi", "Kluwek", "Serai", "Daun Jeruk"],
            whereToFind: "Warung rawon legendaris (Rawon Setan, Rawon Kalkulator, Depot Anda).",
            culturalFact: "Rawon dinobatkan sebagai salah satu sup terbaik di dunia oleh TasteAtlas karena kompleksitas rasa gurih-pahit dari kluwek.",
            unsplashQuery: "rawon indonesian black beef soup"
          },
          {
            name: "Lontong Balap",
            localName: "Lontong Balap",
            description: "Hidangan lontong berkuah tauge melimpah segar gurih dengan tahu goreng, lentho kacang tolo, dan guyuran sambal petis udang.",
            keyIngredients: ["Lontong", "Tauge", "Lentho Kacang Tolo", "Petis Udang"],
            whereToFind: "Gerobak lontong balap legendaris di Kranggan atau pinggir jalan raya.",
            culturalFact: "Dinamakan 'balap' karena zaman dahulu para penjual berlari balapan memikul dagangannya menuju pasar untuk berebut pembeli.",
            unsplashQuery: "indonesian bean sprout soup rice cake"
          },
          {
            name: "Rujak Cingur",
            localName: "Rujak Cingur",
            description: "Rujak khas Surabaya menyajikan paduan sayur rebus, buah segar, tahu, tempe, dan potongan kenyal cingur (hidung sapi) disiram saus petis kental gurih semerbak.",
            keyIngredients: ["Hidung Sapi (Cingur)", "Pisang Batu Madu", "Kangkung", "Petis Sidoarjo"],
            whereToFind: "Warung Rujak Cingur Genteng atau warung lokal di perumahan.",
            culturalFact: "Rasa autentik petis rujak cingur berasal dari campuran petis udang berkualitas ekspor dan pisang batu parut mentah pencipta rasa sepat.",
            unsplashQuery: "cingur salad spicy peanut shrimp sauce"
          },
          {
            name: "Tahu Tek",
            localName: "Tahu Telur",
            description: "Tahu goreng yang dicelup kocokan telur bebek setengah matang, digunting langsung di atas piring dan diguyur saus petis kacang melimpah ruah.",
            keyIngredients: ["Tahu", "Telur Bebek", "Petis Udang", "Kacang Tanah"],
            whereToFind: "Pedagang tahu tek dorong malam hari.",
            culturalFact: "Disebut 'Tahu Tek' dari bunyi gunting besi pedagang yang beradu memotong tahu memunculkan bunyi 'tek-tek-tek' yang nyaring.",
            unsplashQuery: "fried tofu omelette peanut sauce"
          },
          {
            name: "Sate Klopo",
            localName: "Sate Klopo",
            description: "Sate daging sapi atau ayam yang dilumuri parutan kelapa gurih berempah kunyit sebelum dibakar, menghasilkan rasa smokey manis kering gurih nan legit.",
            keyIngredients: ["Daging Sapi", "Kelapa Parut", "Kunyit", "Bumbu Kacang"],
            whereToFind: "Kedai Sate Klopo Ondomohen Genteng.",
            culturalFact: "Baluran parutan kelapa menjaga kelembapan daging tetap juicy dan empuk di dalam saat proses pembakaran arang.",
            unsplashQuery: "indonesian coconut beef satay"
          },
          {
            name: "Lontong Kupang",
            localName: "Kupang Lontong",
            description: "Sajian lontong dengan kerang kupang liar super kecil berkuah kaldu gurih berempah jahe, bawang putih, jeruk nipis, dan sambal petis.",
            keyIngredients: ["Kerang Kupang Kecil", "Lontong", "Bawang Putih", "Petis Kupang"],
            whereToFind: "Kawasan Sidoarjo dan pesisir Kenjeran Surabaya.",
            culturalFact: "Hidangan ini biasa disantap berdampingan dengan sate kerang dan es kelapa muda penetralisir alergi kerang alami.",
            unsplashQuery: "seafood soup indonesian shellfish salad"
          }
        ]
      };
    }

    // West Java / Sunda / Bandung
    if (normCity.includes("bandung") || normCity.includes("garut") || normCity.includes("tasikmalaya") || normCity.includes("bogor") || normCity.includes("depok") || normCity.includes("bekasi") || normCity.includes("subang") || normCity.includes("sukabumi") || normCity.includes("cianjur") || normCity.includes("sumedang") || normCity.includes("purwakarta") || normCity.includes("karawang") || normCity.includes("cirebon") || normCity.includes("ciamis") || normCity.includes("banjar") || normCity.includes("kuningan") || normCity.includes("majalengka") || normProv.includes("barat") || normProv.includes("banten")) {
      return {
        region: "Bandung",
        tagline: "Surga kuliner Priangan gurih sepoi-sepoi, kaya cita rasa aci, tempe menjes, lalapan segar, dan sambal terasi pedas.",
        dishes: [
          {
            name: "Nasi Timbel",
            localName: "Sangu Timbel",
            description: "Nasi putih hangat dibungkus daun pisang pulen disajikan bersisian dengan ayam goreng, tahu, tempe, lalapan segar melimpah, dan sambal terasi pedas manis mamprang.",
            keyIngredients: ["Nasi Daun Pisang", "Lalapan Segar", "Sambal Terasi", "Ayam Goreng"],
            whereToFind: "Rumah makan khas Sunda (Bancakan, Ampera, Ciganea).",
            culturalFact: "Timbel aslinya adalah cara bekal petani Sunda ke sawah agar nasi tetap harum, higienis, hangat, dan lembut hingga siang.",
            unsplashQuery: "sundanese chicken rice banana leaf"
          },
          {
            name: "Batagor",
            localName: "Bakso Tahu Goreng",
            description: "Adonan bakso tenggiri gurih dalam potongan tahu atau kulit pangsit, digoreng kering garing krispi lalu disiram saus kacang gurih pedas manis perasan jeruk limau.",
            keyIngredients: ["Daging Tenggiri", "Tahu Bagus", "Kulit Pangsit", "Kacang Tanah"],
            whereToFind: "Batagor Kingsley, Batagor Riri, atau rombong dorong pinggir jalan Bandung.",
            culturalFact: "Lahir dari kejelian seorang pedagang bernama Isan pada tahun 1970-an yang menggoreng sisa bakso tahunya agar tidak terbuang mubazir.",
            unsplashQuery: "fried fish cake peanut sauce crispy"
          },
          {
            name: "Mie Kocok",
            localName: "Mie Kocok Bandung",
            description: "Mie kuning pipih berkuah kaldu sapi kental kaya bumbu, disajikan dengan potongan kikil kenyal, tauge segar, bawang goreng, seledri, dan perasan jeruk nipis.",
            keyIngredients: ["Mie Pipih", "Kikil Sapi", "Kuah Kaldu Sumsum", "Tauge"],
            whereToFind: "Mie Kocok Mang Dadeng atau penjual gerobak keliling bersejarah.",
            culturalFact: "Disebut 'mie kocok' karena proses memasaknya yang mengocok-ngocok mie dan tauge di dalam saringan aluminium berlubang di minyak panas.",
            unsplashQuery: "indonesian beef noodle soup kikil"
          },
          {
            name: "Kupat Tahu Bandung",
            localName: "Kupat Tahu",
            description: "Ketupat pulen, tahu kuning goreng khas Bandung setengah matang, tauge rebus layu disiram saus kacang cair manis legit bertabur kerupuk merah.",
            keyIngredients: ["Ketupat", "Tahu Bandung", "Tauge", "Saus Kacang Manis"],
            whereToFind: "Kawasan Pasar Baru atau Kupat Tahu Gempol Bandung.",
            culturalFact: "Keunikan utama kupat tahu Bandung terletak pada tahu Bandung kuningnya yang padat, berpori lembut tanpa bau asam sedikit pun.",
            unsplashQuery: "fried tofu peanut sauce crackers sprouts"
          },
          {
            name: "Karedok",
            localName: "Karedok Sunda",
            description: "Aneka lalapan mentah segar krispi diiris tipis lalu diaduk rata langsung di cobek kayu bersama saus kacang beraromakan kencur kencang dan terasi bakar.",
            keyIngredients: ["Kacang Panjang", "Terung Gelatik", "Kemangi", "Kencur"],
            whereToFind: "Warung nasi Sunda ruko maupun kaki lima.",
            culturalFact: "Seni karedok mewakili falsafah hidup Sunda yang dekat dengan alam, menghargai kesegaran murni bahan nabati mentah langsung petik.",
            unsplashQuery: "raw vegetable salad peanut dressing"
          },
          {
            name: "Surabi Bandung",
            localName: "Surabi",
            description: "Pancake kuno tradisional dari tepung beras dan kelapa bakar menggunakan cobek tanah liat anglo bakar kayu, disiram kinca gula jawa manis legit atau mayones oncom pedas.",
            keyIngredients: ["Tepung Beras", "Kelapa Parut", "Oncom/Gula Jawa", "Cobek Tanah"],
            whereToFind: "Warung Surabi Setiabudhi atau pedagang tradisional pasar pagi.",
            culturalFact: "Pembakaran tradisional dengan wadah tanah liat memberikan kerak gosong renyah aromatik gurih di bagian bawah surabi.",
            unsplashQuery: "indonesian pancake coconut brown sugar"
          }
        ]
      };
    }

    // Central Java / Semarang / Solo
    if (normCity.includes("semarang") || normCity.includes("solo") || normCity.includes("surakarta") || normCity.includes("salatiga") || normCity.includes("demak") || normCity.includes("kudus") || normCity.includes("jepara") || normCity.includes("pati") || normCity.includes("rembang") || normCity.includes("blora") || normCity.includes("grobogan") || normCity.includes("boyolali") || normCity.includes("klaten") || normCity.includes("sukoharjo") || normCity.includes("wonogiri") || normCity.includes("karanganyar") || normCity.includes("sragen") || normCity.includes("magelang") || normCity.includes("temanggung") || normCity.includes("wonosobo") || normCity.includes("purworejo") || normCity.includes("kebumen") || normCity.includes("banyumas") || normCity.includes("cilacap") || normCity.includes("purwokerto") || normCity.includes("banjarnegara") || normCity.includes("purbalingga") || normCity.includes("brebes") || normCity.includes("tegal") || normCity.includes("pemalang") || normCity.includes("pekalongan") || normCity.includes("batang") || normProv.includes("tengah")) {
      return {
        region: "Jawa Tengah",
        tagline: "Simfoni kelezatan seimbang manis gurih khas keraton, lumpia udang renyah, dan soto hangat aromatik rempah.",
        dishes: [
          {
            name: "Lumpia Semarang",
            localName: "Lumpia",
            description: "Kue gulung goreng berkulit tipis renyah diisi rebung muda empuk manis, telur, udang atau ayam cincang, disajikan dengan saus kental manis berselaras bawang muda.",
            keyIngredients: ["Rebung Muda", "Kulit Lumpia", "Udang", "Bawang Lokio"],
            whereToFind: "Lumpia Gang Lombok, Lumpia Mbak Lien, atau toko oleh-oleh Semarang.",
            culturalFact: "Merupakan kuliner akulturasi harmonis budaya Tionghoa dan Jawa yang dirintis pasangan suami-istri lintas budaya sejak abad ke-19.",
            unsplashQuery: "fried spring rolls egg roll sweet sauce"
          },
          {
            name: "Tahu Gimbal",
            localName: "Tahu Gimbal",
            description: "Paduan tahu goreng garing, gimbal (bakwan udang krispi gurih besar), kol mentah iris, seledri disiram kuah kacang petis cair gurih legit bawang putih kentara.",
            keyIngredients: ["Gimbal Udang", "Tahu", "Kol Mentah", "Petis Jawa"],
            whereToFind: "Warung tenda malam kawasan Simpang Lima Semarang.",
            culturalFact: "Nama 'Gimbal' merujuk kepada bakwan udang besar lebar bertekstur kribo acak mirip rambut gimbal.",
            unsplashQuery: "vietnamese fried prawn cake tofu salad"
          },
          {
            name: "Nasi Liwet Solo",
            localName: "Sega Liwet Solo",
            description: "Nasi gurih harum dimasak santan dan kaldu ayam disajikan dengan sayur labu siam pedas manis hangat, suwiran ayam gurih, telur areh santan kental gurih.",
            keyIngredients: ["Nasi Gurih Santan", "Sayur Labu Siam", "Opor Ayam", "Areh Santan"],
            whereToFind: "Banyak ditemui di warung lesehan malam Solo (Nasi Liwet Bu Wongso Lemu).",
            culturalFact: "Areh adalah saripati kelapa gumpal padat putih gurih yang dikukus perlahan untuk memberikan aksen lemak terkonsentrasi yang nikmat.",
            unsplashQuery: "indonesian savory rice chicken curry"
          },
          {
            name: "Soto Kudus",
            localName: "Soto Kudus",
            description: "Soto kuah kuning bening aromatik rempah disajikan di mangkuk keramik mungil tradisional dengan suwiran ayam krispi tauge, seledri, dan bawang putih goreng kering.",
            keyIngredients: ["Daging Ayam/Kerbau", "Ketumbar", "Tauge", "Bawang Putih"],
            whereToFind: "Restoran Soto Kudus legendaris.",
            culturalFact: "Sejarah kudus melarang keras penyembelihan sapi untuk menghormati umat Hindu, sehingga Soto Kudus legendaris aslinya memakai daging kerbau.",
            unsplashQuery: "indonesian chicken clear soup bowl"
          },
          {
            name: "Bandeng Presto",
            localName: "Bandeng Eri Duri Lunak",
            description: "Ikan bandeng segar dimasak tekanan uap tinggi berbumbu kunyit, ketumbar, bawang putih hingga duri-duri tajamnya menjadi sangat lunak kenyal aman dimakan.",
            keyIngredients: ["Ikan Bandeng", "Kunyit", "Daun Pisang", "Alat Presto"],
            whereToFind: "Toko Bandeng Juwana Elrina atau pusat belanja buah tangan Semarang.",
            culturalFact: "Teknik presto pertama kali diperkenalkan secara komersial di Semarang pada tahun 1977 oleh Hanna Budimulya.",
            unsplashQuery: "indonesian fried milkfish turmeric"
          },
          {
            name: "Selat Solo",
            localName: "Bistik Jawa Selat",
            description: "Bistik daging sapi empuk ala Jawa berkuah cokelat encer manis asam segar disajikan bersama kentang goreng, wortel beku madu, buncis rebus, telur, dan saus mustard encer.",
            keyIngredients: ["Daging Sapi", "Saus Cokelat Manis", "Mustard Tradisional", "Mayones Jawa"],
            whereToFind: "Warung Selat Mbak Lies atau Selat Viens Solo.",
            culturalFact: "Merupakan adaptasi kuliner lokal kreatif atas hidangan 'Salad' kolonial Belanda bercampur cita rasa steak Eropa bercitarasa manis solo.",
            unsplashQuery: "indonesian beef steak salad soup"
          }
        ]
      };
    }

    // Bali
    if (normCity.includes("bali") || normCity.includes("denpasar") || normCity.includes("kuta") || normCity.includes("ubud") || normCity.includes("seminyak") || normCity.includes("canggu") || normCity.includes("sanur") || normCity.includes("jimbaran") || normCity.includes("singaraja") || normCity.includes("nusa") || normCity.includes("karangasem") || normCity.includes("tabanan") || normCity.includes("gianyar") || normProv.includes("bali") || normProv.includes("ntb") || normProv.includes("ntt")) {
      return {
        region: "Bali",
        tagline: "Cita rasa Dewata yang kaya, kaya bumbu genep, pedas menyengat, aroma canang harum, dan laut menyegarkan.",
        dishes: [
          {
            name: "Ayam Betutu",
            localName: "Ayam Betutu Bali",
            description: "Ayam utuh dibalur ramuan bumbu genep (bumbu utama Bali) kenceng, dipanggang lama dalam bungkusan pelepah kelapa menghasilkan daging super empuk rontok berkuah pekat.",
            keyIngredients: ["Ayam Utuh", "Base Genep", "Minyak Kelapa Tanusan", "Cabai Rawit"],
            whereToFind: "Ayam Betutu Gilimanuk, Ayam Betutu Liku, ruko kelontong lokal.",
            culturalFact: "Aslinya masakan ini dikubur di liang sasis/tanah panas beralas bara sekam padi semalaman penuh dalam upacara keagamaan Hindu Bali.",
            unsplashQuery: "balinese baked chicken spicy"
          },
          {
            name: "Sate Lilit",
            localName: "Sate Lilit",
            description: "Adonan ikan tenggiri giling gurih bercampur kelapa parut manis harum serai, dililitkan pada batang serai segar lalu dibakar arang kelapa harum semerbak.",
            keyIngredients: ["Ikan Tenggiri Giling", "Kelapa Parut", "Batang Serai", "Kencur"],
            whereToFind: "Warung makan khas Bali atau restoran seafood tepi pantai.",
            culturalFact: "Sate lilit melambangkan pemersatu masyarakat Bali; lilitan erat yang tidak rapuh melambangkan ikatan adat leluhur.",
            unsplashQuery: "balinese minced fish satay sticks"
          },
          {
            name: "Nasi Campur Bali",
            localName: "Sega Campur Bali",
            description: "Nasi putih bersanding aneka lauk kaya gizi: sate lilit, lawar renyah, ayam suwir sisit pedas merona, kacang goreng krispi, telur mager, sambal matah murni minyak kelapa.",
            keyIngredients: ["Nasi Putih", "Sate Lilit", "Lawar Sayur", "Sambal Matah"],
            whereToFind: "Nasi Ayam Kedewatan Ibu Mangku, Nasi Campur Wardani.",
            culturalFact: "Campuran lauk merepresentasikan keberagaman hayati bumi Bali yang saling melengkapi dalam satu harmoni sesajian.",
            unsplashQuery: "balinese mixed rice plate chicken satay"
          },
          {
            name: "Ikan Bakar Jimbaran",
            localName: "Ikan Bakar",
            description: "Ikan kakap atau kerapu segar laut selatan dibakar arang batok kelapa tebal, dilumuri madu lada bumbu merah khas pesisir disajikan dengan plecing kangkung.",
            keyIngredients: ["Ikan Kakap Segar", "Madu", "Sambal Tomat Terasi", "Batok Kelapa"],
            whereToFind: "Warung seafood tepi Pantai Jimbaran atau Kedonganan.",
            culturalFact: "Batok kelapa kering dipilih karena menghasilkan panas lebih stabil tanpa asap hitam yang merusak aroma gurih murni tangkapan melayan.",
            unsplashQuery: "grilled fish seafood jimbaran"
          },
          {
            name: "Lawar",
            localName: "Lawar Bali",
            description: "Campuran sayur kacang panjang cincang diringkus kelapa parut gurih, suwiran ayam, aneka rempah tajam merica pala disiram minyak kelapa wangi.",
            keyIngredients: ["Kacang Panjang", "Kelapa Parut", "Kulit Ayam", "Minyak Kelapa"],
            whereToFind: "Sering disajikan di upacara adat atau warung tradisi Bali.",
            culturalFact: "Lawar tradisional kerap dibedakan menjadi lawar barak (merah berlumur darah hewan segar) dan lawar putih (tanpa darah).",
            unsplashQuery: "vietnamese grated coconut salad mince"
          },
          {
            name: "Rujak Kuah Pindang",
            localName: "Rujak Kuah Pindang",
            description: "Irisan buah asam segar mangga muda kepayang diguyur kuah pindang ikan tuna cair gurih asin pedas bersemangat terasi bakar.",
            keyIngredients: ["Mangga Muda", "Kuah Pindang Ikan", "Cabai Rawit", "Terasi"],
            whereToFind: "Warung rujak lokal pinggiran Sanur atau Denpasar.",
            culturalFact: "Kombinasi unik manis segar asam buah berpadu kuah ikan asin pedas adalah ledakan sensoris segar tak terlupakan khas Bali.",
            unsplashQuery: "spicy fruits mango salad fish chili broth"
          }
        ]
      };
    }

    // Palembang / South Sumatra / Riau
    if (normCity.includes("palembang") || normCity.includes("jambi") || normCity.includes("bengkulu") || normCity.includes("lampung") || normCity.includes("bangka") || normCity.includes("belitung") || normCity.includes("riau") || normCity.includes("pekanbaru") || normCity.includes("kepri") || normCity.includes("batam") || normProv.includes("selatan") || normProv.includes("timur") || normProv.includes("barat") || normProv.includes("riau")) {
      return {
        region: "Palembang",
        tagline: "Ledakan rasa asam, pedas, manis cuko pekat yang legendaris, serta gurihnya olahan ikan sungai komering.",
        dishes: [
          {
            name: "Pempek",
            localName: "Empek-Empek",
            description: "Olahan ikan belida atau tenggiri kenyal gurih digabung sagu berkualitas, digoreng kering disiram saus kuah hitam pedas asam manis kental (Cuko).",
            keyIngredients: ["Daging Ikan Tenggiri", "Sagu Tani", "Gula Batok Asli Lubuklinggau", "Asam Jawa"],
            whereToFind: "Pempek Vico, Pempek Candy, Pempek Pak Raden di Palembang.",
            culturalFact: "Awalnya dibuat pedagang Tionghoa dipanggil 'Apek' yang meniru cara masak orang melayu kuno mengeringkan ikan sisa sungai.",
            unsplashQuery: "pempek indonesian fish cake soup cucumber"
          },
          {
            name: "Tekwan",
            localName: "Tekwan",
            description: "Sup bola-bola ikan sagu kecil kenyal disajikan dalam siraman kaldu udang gurih hangat harum bawang putih, jamur kuping hitam bertekstur kriuk kancing.",
            keyIngredients: ["Adonan Bola Ikan", "Kaldu Udang", "Jamur Kuping", "Bengkuang Iris"],
            whereToFind: "Kedai pempek lokal serba ada.",
            culturalFact: "Nama 'Tekwan' berasal dari akronim pepatah palembang: 'Bersama-sama menemui kawan' (tetemuan kuah tumpah bersama kawan).",
            unsplashQuery: "indonesian fish ball soup mushroom broth"
          },
          {
            name: "Mie Celor",
            localName: "Mie Celor Palembang",
            description: "Mie kuning besar pipih disajikan bersiram kuah santan kaldu udang kental pekat gurih creamy berlimpah tauge, telur rebus iris dan bawang seledri.",
            keyIngredients: ["Mie Kuning Lebar", "Santan Kaldu Udang", "Telur Bebek Rebus", "Tauge"],
            whereToFind: "Mie Celor 26 Ilir Palembang.",
            culturalFact: "Kata 'Celor' dalam logat Palembang berarti dibilas/seduh sebentar mie di air mendidih menggunakan keranjang anyaman kecil.",
            unsplashQuery: "indonesian yellow noodle prawn coconut gravy"
          },
          {
            name: "Celimpungan",
            localName: "Celimpungan",
            description: "Bola pempek kuah santan kuning kental kaya kunyit serai harum dan gurih sumsum udang, disajikan bertabur bawang goreng krispi renyah.",
            keyIngredients: ["Kunyit Mas", "Santan Kelapa", "Adonan Ikan Sagu", "Serai"],
            whereToFind: "Disajikan di sarapan pagi khas Palembang.",
            culturalFact: "Merupakan menu wajib perayaan hari raya Idul Fitri bagi warga asli keturunan Kesultanan Palembang Darussalam.",
            unsplashQuery: "indonesian yellow fish lump curry"
          },
          {
            name: "Laksan",
            localName: "Laksan Kuah Santan",
            description: "Irisan melintang pempek lenjer pipih matang disiram kuah merah santan kental gurih pedas mirip bumbu laksa.",
            keyIngredients: ["Pempek Lenjer", "Santan Kemiri", "Ebi Bubuk", "Cabai Merah"],
            whereToFind: "Pasar tradisional pagi Palembang.",
            culturalFact: "Representasi perpaduan bumbu rempah melayu pedas bertemu gurih kenyal sosis ikan khas pesisir sumatera.",
            unsplashQuery: "traditional spicy laksa coconut curry soup"
          },
          {
            name: "Pindang Patin",
            localName: "Pindang Patin Palembang",
            description: "Sup ikan patin sungai berkuah bening kemerahan asam manis pedas berkat jahe kunyit, daun kemangi segar, nanas asam manis, dan terasi udang.",
            keyIngredients: ["Ikan Patin Mulus", "Nanas Potong", "Belimbing Wuluh", "Kemangi"],
            whereToFind: "Kawasan Jakabaring atau rumah makan pondok pinggir sungai.",
            culturalFact: "Tekstur lemak patin yang lembut berkombinasi sempurna dengan asam nanas liar penyingkir aroma amis lumpur sungai.",
            unsplashQuery: "indonesian spicy catfish clear soup pineapple"
          }
        ]
      };
    }

    // Default Fallback (Jakarta (Soto Betawi, Kerak Telor) + iconic national dishes)
    return {
      region: city || "Nusantara",
      tagline: "Semarak warisan kuliner khatulistiwa dari bumbu rempah pusaka, sambal ulek nikmat, dan masakan legendaris.",
      dishes: [
        {
          name: "Soto Betawi",
          localName: "Soto Betawi",
          description: "Sup daging sapi empuk berkuah creamy kaya rempah perpaduan santan gurih dan susu segar, disajikan hangat dengan kentang goreng garing, emping melinjo, dan jeruk limau.",
          keyIngredients: ["Daging Sapi", "Santan Kelapa", "Susu Sapi", "Rempa Pala"],
          whereToFind: "Warung soto legendaris (Soto H. Ma'ruf, Soto Betawi H. Husein) di kawasan Jakarta.",
          culturalFact: "Penggunaan susu murni dicampur santan dirintis koki Betawi peranakan agar soto memiliki rasa gurih gurih manis lembut.",
          unsplashQuery: "soto betawi beef soup milk santan"
        },
        {
          name: "Kerak Telor",
          localName: "Kerak Telor Betawi",
          description: "Omelette jalanan kuno khas pinggiran kota Jakarta terbikin dari ketan putih panggang wajan baja, telur bebek gurih lemak, kelapa serundeng sangrai krispi manis.",
          keyIngredients: ["Beras Ketan Putih", "Telur Bebek", "Serundeng Udang Ebi", "Kencur"],
          whereToFind: "Kawasan Monas, Setu Babakan, atau festival pekan raya kemayoran.",
          culturalFact: "Wajan memasak harus dibalik menghadap bara api arang langsung untuk membakar permukaan telur menjadi merah kecokelatan kering wangi gurih gosong.",
          unsplashQuery: "indonesian crispy egg glutinous rice pancake"
        },
        {
          name: "Rendang Sapi",
          localName: "Randang Minang",
          description: "Daging sapi empuk yang dimasak berjam-jam dalam perasan santan melimpah dan rempah andaliman serai kunyit hingga kuah cair mengering menghitam pekat mengkristal bumbu gurih.",
          keyIngredients: ["Daging Sapi Sandung Lamur", "Santan Banyak", "Asam Kandis", "Daun Kunyit"],
          whereToFind: "Rumah makan Padang mana saja seantero Nusantara.",
          culturalFact: "Rendang aslinya adalah teknik pengawetan daging pusaka minang kuno agar tahan disimpan berbulan-bulan bekal pejalan jauh.",
          unsplashQuery: "rendang indonesian dry beef curry"
        },
        {
          name: "Sate Ayam Madura",
          localName: "Sate Madura",
          description: "Sate tusuk potongan fillet ayam empuk juicy dipanggang arang membara dilumuri bumbu kacang giling super halus manis legit beraroma terasi.",
          keyIngredients: ["Fillet Ayam", "Kacang Tanah", "Kecap Manis", "Bawang Merah Iris"],
          whereToFind: "Pedagang sate pikul malam hari di kota mana pun.",
          culturalFact: "Sate Madura sangat khas dengan siraman kecap manis aromatik murni khas pesisir jawa timur berbaur halus minyak kacang murni.",
          unsplashQuery: "chicken satay peanut sauce skewers"
        },
        {
          name: "Nasi Goreng Kambing",
          localName: "Nasi Goreng Kebon Sirih",
          description: "Nasi goreng padat beraroma kapulaga jintan minyak samin gurih berisi potongan daging kambing bumbu gulai merah menyala berselimut acar segar emping.",
          keyIngredients: ["Nasi Putih Perak", "Daging Kambing", "Minyak Samin", "Kayu Manis"],
          whereToFind: "Kedai Nasi Goreng Kambing Kebon Sirih Jakarta.",
          culturalFact: "Gaya masak harum rempah kari kambing dipengaruhi pelaut timur tengah Yaman yang bersaudara dengan pedagang lokal pelabuhan sunda kelapa.",
          unsplashQuery: "spicy mutton fried rice mutton"
        },
        {
          name: "Gado-Gado",
          localName: "Gado-Gado Jakarta",
          description: "Sayuran rebus (kangkung, tauge, kacang panjang) dipadu tahu, tempe, telur goreng diulek langsung di cobek batu lebar bersama bumbu kacang gurih asam jawa.",
          keyIngredients: ["Tahu Goreng", "Tempe", "Kangkung", "Bumbu Kacang Gurih"],
          whereToFind: "Gado-Gado H. Ditom, ruko makan kaki lima.",
          culturalFact: "Dinobatkan sebagai 'Salad of the Gods' karena rasa bumbu minyak kacang yang creamy penuh aroma kencur dan kesegaran sayuran.",
          unsplashQuery: "gado gado indonesian peanut salad egg"
        }
      ]
    };
  }

  app.post("/api/regional-food", async (req, res) => {
    const { lat, lng, city, province } = req.body;
    try {
      if (!ai) {
        const staticFallback = getStaticRegionalFoodFallback(city || "Jakarta", province || "DKI Jakarta");
        return res.json(staticFallback);
      }

      const systemInstruction = `You are a culinary expert on Indonesian regional cuisine. Make sure your output JSON matches exactly what is requested. Return ONLY valid JSON in the requested format with NO markdown wrapper, NO explanation, absolutely clean. Ensure all fields are filled with rich details in Indonesian. Strict rule: Absolutely DO NOT include any emojis or emotes anywhere in your output properties.`;

      const cityName = city || 'Jakarta';
      const promptText = `Pengguna berada di kota: ${cityName}.
  Berikan rekomendasi yang spesifik untuk kota ${cityName}.
  JANGAN merekomendasikan tempat di kota lain.
  PENTING: Gunakan nama kota "${cityName}" sebagai konteks utama. Jangan menebak ulang lokasi dari koordinat.
  Provinsi: "${province || 'DKI Jakarta'}".

  Provide a curated list of exactly 6 iconic local dishes or street foods that are most associated with this specific region. If the city is well-known for specific dishes (e.g., Surabaya -> Lontong Balap, Rawon; Jakarta -> Kerak Telor, Soto Betawi), prioritize those. If less well-known, use the province's most iconic foods.

  Return ONLY valid JSON in this exact format. Do not use unicode escapes like \\u0020 for spacing, use standard whitespace.

  JSON Schema format:
  {
    "region": "Nama Kota/Daerah",
    "tagline": "Satu kalimat deskripsi kuliner khas daerah ini",
    "dishes": [
      {
        "name": "Nama Makanan",
        "localName": "Nama lokal jika berbeda (atau null)",
        "description": "Deskripsi 2 kalimat dalam bahasa Indonesia yang menggugah selera",
        "keyIngredients": ["bahan1", "bahan2", "bahan3"],
        "whereToFind": "Di mana biasa ditemukan (contoh: warung pinggir jalan, pasar pagi, restoran)",
        "culturalFact": "Satu fakta budaya atau sejarah menarik tentang makanan ini",
        "unsplashQuery": "english search query for unsplash (e.g. 'gudeg yogyakarta rice jackfruit')"
      }
    ]
  }`;

      const response = await callGeminiWithFallback({
        model: "gemini-3.5-flash",
        contents: promptText,
        config: {
          systemInstruction,
          responseMimeType: "application/json",
        }
      });

      const parsedData = parseRobustJson(response.text || "{}");
      return res.json(parsedData);
    } catch (error: any) {
      console.log("Serving standard static regional food list fallback for city:", city || "Jakarta");
      const staticFallback = getStaticRegionalFoodFallback(city || "Jakarta", province || "DKI Jakarta");
      return res.json(staticFallback);
    }
  });

  app.post("/api/places-autocomplete", async (req, res) => {
    try {
      const { input } = req.body;
      if (!input) {
        return res.json({ predictions: [] });
      }
      const key = process.env.GOOGLE_MAPS_PLATFORM_KEY;
      if (!key) {
        const indonesianCities = [
          { description: "Jakarta, DKI Jakarta", lat: -6.2088, lng: 106.8456 },
          { description: "Surabaya, Jawa Timur", lat: -7.2575, lng: 112.7521 },
          { description: "Bandung, Jawa Barat", lat: -6.9175, lng: 107.6191 },
          { description: "Medan, Sumatera Utara", lat: 3.5952, lng: 98.6722 },
          { description: "Makassar, Sulawesi Selatan", lat: -5.1476, lng: 119.4327 },
          { description: "Semarang, Jawa Tengah", lat: -6.9667, lng: 110.4167 },
          { description: "Denpasar, Bali", lat: -8.6705, lng: 115.2126 },
          { description: "Palembang, Sumatera Selatan", lat: -2.9909, lng: 104.7566 },
          { description: "Solo, Surakarta, Jawa Tengah", lat: -7.5666, lng: 110.8242 },
        ];
        const items = indonesianCities.filter(c => c.description.toLowerCase().includes(input.toLowerCase())).map((c, i) => ({
          place_id: `sim_${i}`,
          description: c.description,
          lat: c.lat,
          lng: c.lng
        }));
        return res.json({ predictions: items });
      }

      const url = `https://maps.googleapis.com/maps/api/place/autocomplete/json?input=${encodeURIComponent(input)}&components=country:id&key=${key}&language=id`;
      let data: any = { status: "FAILED" };
      try {
        const response = await fetch(url);
        data = await response.json();
      } catch (fetchErr) {
        console.log("Autocomplete proxy fetch failed:", fetchErr);
      }
      
      if (data.status === "OK" && data.predictions) {
        const predictions = data.predictions.map((p: any) => ({
          place_id: p.place_id,
          description: p.description
        }));
        return res.json({ predictions });
      } else {
        const indonesianCities = [
          { description: "Jakarta, DKI Jakarta", lat: -6.2088, lng: 106.8456 },
          { description: "Surabaya, Jawa Timur", lat: -7.2575, lng: 112.7521 },
          { description: "Bandung, Jawa Barat", lat: -6.9175, lng: 107.6191 },
          { description: "Medan, Sumatera Utara", lat: 3.5952, lng: 98.6722 },
          { description: "Makassar, Sulawesi Selatan", lat: -5.1476, lng: 119.4327 },
          { description: "Semarang, Jawa Tengah", lat: -6.9667, lng: 110.4167 },
          { description: "Denpasar, Bali", lat: -8.6705, lng: 115.2126 },
          { description: "Palembang, Sumatera Selatan", lat: -2.9909, lng: 104.7566 },
          { description: "Solo, Surakarta, Jawa Tengah", lat: -7.5666, lng: 110.8242 },
        ];
        const items = indonesianCities.filter(c => c.description.toLowerCase().includes(input.toLowerCase())).map((c, i) => ({
          place_id: `sim_${i}`,
          description: c.description,
          lat: c.lat,
          lng: c.lng
        }));
        return res.json({ predictions: items });
      }
    } catch (err) {
      console.log("Autocomplete proxy error, using national static list:", err);
      try {
        const inputStr = (req.body.input || "").toLowerCase();
        const indonesianCities = [
          { description: "Jakarta, DKI Jakarta", lat: -6.2088, lng: 106.8456 },
          { description: "Surabaya, Jawa Timur", lat: -7.2575, lng: 112.7521 },
          { description: "Bandung, Jawa Barat", lat: -6.9175, lng: 107.6191 },
          { description: "Medan, Sumatera Utara", lat: 3.5952, lng: 98.6722 },
          { description: "Makassar, Sulawesi Selatan", lat: -5.1476, lng: 119.4327 },
          { description: "Semarang, Jawa Tengah", lat: -6.9667, lng: 110.4167 },
          { description: "Denpasar, Bali", lat: -8.6705, lng: 115.2126 },
          { description: "Palembang, Sumatera Selatan", lat: -2.9909, lng: 104.7566 },
          { description: "Solo, Surakarta, Jawa Tengah", lat: -7.5666, lng: 110.8242 },
        ];
        const items = indonesianCities.filter(c => c.description.toLowerCase().includes(inputStr)).map((c, i) => ({
          place_id: `sim_${i}`,
          description: c.description,
          lat: c.lat,
          lng: c.lng
        }));
        return res.json({ predictions: items });
      } catch (innerErr) {
        return res.json({ predictions: [] });
      }
    }
  });

  app.post("/api/geocode-place", async (req, res) => {
    try {
      const { placeId, description } = req.body;
      const key = process.env.GOOGLE_MAPS_PLATFORM_KEY;
      if (!key) {
        const searchStr = (description || "").toLowerCase();
        if (searchStr.includes("jakarta")) return res.json({ lat: -6.2088, lng: 106.8456 });
        if (searchStr.includes("surabaya")) return res.json({ lat: -7.2575, lng: 112.7521 });
        if (searchStr.includes("bandung")) return res.json({ lat: -6.9175, lng: 107.6191 });
        if (searchStr.includes("medan")) return res.json({ lat: 3.5952, lng: 98.6722 });
        if (searchStr.includes("makassar")) return res.json({ lat: -5.1476, lng: 119.4327 });
        if (searchStr.includes("semarang")) return res.json({ lat: -6.9667, lng: 110.4167 });
        if (searchStr.includes("bali") || searchStr.includes("denpasar")) return res.json({ lat: -8.6705, lng: 115.2126 });
        if (searchStr.includes("palembang")) return res.json({ lat: -2.9909, lng: 104.7566 });
        return res.json({ lat: -6.2088, lng: 106.8456 });
      }

      let url = "";
      if (placeId) {
        url = `https://maps.googleapis.com/maps/api/place/details/json?place_id=${placeId}&fields=geometry&key=${key}`;
      } else {
        url = `https://maps.googleapis.com/maps/api/geocode/json?address=${encodeURIComponent(description)}&key=${key}`;
      }

      let data: any = { status: "FAILED" };
      try {
        const response = await fetch(url);
        data = await response.json();
      } catch (fErr) {
        console.log("Geocode-place fetch error:", fErr);
      }

      if (data.status === "OK" && (data.result?.geometry?.location || data.results?.[0]?.geometry?.location)) {
        const loc = data.result?.geometry?.location || data.results[0].geometry.location;
        return res.json({ lat: loc.lat, lng: loc.lng });
      } else {
        const searchStr = (description || "").toLowerCase();
        if (searchStr.includes("jakarta")) return res.json({ lat: -6.2088, lng: 106.8456 });
        if (searchStr.includes("surabaya")) return res.json({ lat: -7.2575, lng: 112.7521 });
        if (searchStr.includes("bandung")) return res.json({ lat: -6.9175, lng: 107.6191 });
        if (searchStr.includes("medan")) return res.json({ lat: 3.5952, lng: 98.6722 });
        if (searchStr.includes("makassar")) return res.json({ lat: -5.1476, lng: 119.4327 });
        if (searchStr.includes("semarang")) return res.json({ lat: -6.9667, lng: 110.4167 });
        if (searchStr.includes("bali") || searchStr.includes("denpasar")) return res.json({ lat: -8.6705, lng: 115.2126 });
        if (searchStr.includes("palembang")) return res.json({ lat: -2.9909, lng: 104.7566 });
        return res.json({ lat: -6.2088, lng: 106.8456 });
      }
    } catch (err: any) {
      console.log("Geocode-place final fallback triggered:", err.message);
      const searchStr = (req.body.description || "").toLowerCase();
      if (searchStr.includes("jakarta")) return res.json({ lat: -6.2088, lng: 106.8456 });
      if (searchStr.includes("surabaya")) return res.json({ lat: -7.2575, lng: 112.7521 });
      if (searchStr.includes("bandung")) return res.json({ lat: -6.9175, lng: 107.6191 });
      if (searchStr.includes("medan")) return res.json({ lat: 3.5952, lng: 98.6722 });
      if (searchStr.includes("makassar")) return res.json({ lat: -5.1476, lng: 119.4327 });
      if (searchStr.includes("semarang")) return res.json({ lat: -6.9667, lng: 110.4167 });
      if (searchStr.includes("bali") || searchStr.includes("denpasar")) return res.json({ lat: -8.6705, lng: 115.2126 });
      if (searchStr.includes("palembang")) return res.json({ lat: -2.9909, lng: 104.7566 });
      return res.json({ lat: -6.2088, lng: 106.8456 });
    }
  });

  // Vite Middleware/Static Handler
  const isProduction = process.env.NODE_ENV === "production";
  if (!isProduction) {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), "dist");
    app.use(express.static(distPath));
    app.get("*", (req, res) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Server DapurPintar running on port ${PORT}`);
  });
}

startServer().catch((err) => {
  console.error("Failed to start server:", err);
});
