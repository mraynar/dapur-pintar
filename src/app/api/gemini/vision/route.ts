import { GoogleGenAI, Type } from '@google/genai';

const apiKey = process.env.GEMINI_API_KEY || process.env.GOOGLE_API_KEY;

const visionSchema = {
  type: Type.OBJECT,
  description: "Skema keluaran deteksi bahan makanan dari gambar.",
  properties: {
    ingredients: {
      type: Type.ARRAY,
      description: "Daftar bahan makanan mentah yang terdeteksi dalam bahasa Indonesia.",
      items: {
        type: Type.STRING,
      },
    },
  },
  required: ["ingredients"],
};

export async function POST(request: Request) {
  try {
    if (!apiKey) {
      return Response.json(
        { error: "GEMINI_API_KEY atau GOOGLE_API_KEY belum dikonfigurasi di server." },
        { status: 500 }
      );
    }

    let body;
    try {
      body = await request.json();
    } catch {
      return Response.json(
        { error: "Format request body tidak valid. Harus berupa JSON." },
        { status: 400 }
      );
    }

    const { image, mimeType = "image/jpeg" } = body;

    if (!image || typeof image !== "string") {
      return Response.json(
        { error: "Parameter 'image' (base64 string) wajib dikirimkan." },
        { status: 400 }
      );
    }

    // Bersihkan header data URL jika ada (misal: "data:image/png;base64,")
    const base64Data = image.replace(/^data:image\/\w+;base64,/, "");

    const ai = new GoogleGenAI({ apiKey });

    const response = await ai.models.generateContent({
      model: "gemini-3.8-flash",
      contents: [
        {
          inlineData: {
            data: base64Data,
            mimeType: mimeType,
          },
        },
        "Identifikasi semua bahan makanan mentah, bumbu, sayuran, daging, atau bahan kuliner lain yang terlihat pada foto ini. Berikan hasilnya dalam bahasa Indonesia dalam daftar yang ringkas.",
      ],
      config: {
        systemInstruction: "Anda adalah modul pengenalan bahan makanan dari AI DapurPintar. Tugas Anda hanya mendeteksi bahan makanan mentah dari gambar dan mengeluarkan daftarnya secara akurat. Hindari mendeteksi piring atau sendok sebagai bahan makanan.",
        responseMimeType: "application/json",
        responseSchema: visionSchema,
      },
    });

    const responseText = response.text;
    if (!responseText) {
      return Response.json(
        { error: "Gagal mendeteksi bahan makanan dari gambar." },
        { status: 500 }
      );
    }

    const result = JSON.parse(responseText);
    return Response.json(result);
  } catch (error: unknown) {
    console.error("Error in /api/gemini/vision:", error);
    const details = error instanceof Error ? error.message : String(error);
    return Response.json(
      { error: "Terjadi kesalahan internal server saat menganalisis gambar.", details },
      { status: 500 }
    );
  }
}
