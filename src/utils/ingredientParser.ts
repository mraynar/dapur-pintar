/**
 * Smart Ingredient Parsing Utility
 * Parses food ingredients from free-form user input or delimited texts.
 */

const fillerWords = new Set([
  "saya", "punya", "ada", "dan", "dengan", "resep", "masak", "buat", "pantry", "kulkas",
  "makanan", "bahan", "di", "ke", "dari", "yang", "untuk", "bisa", "tolong", "carikan",
  "mau", "ingin", "cari", "temukan", "minta", "halo", "dapur", "pintar", "asisten"
]);

const commonMultiWordIngredients = [
  "bawang putih", "bawang merah", "daun bawang", "daun jeruk", "daun salam", "minyak goreng",
  "saus tiram", "saus sambal", "cabai rawit", "cabai merah", "cabai hijau", "ayam fillet",
  "dada ayam", "paha ayam", "daging sapi", "telur ayam", "telur puyuh", "gula pasir",
  "gula merah", "gula jawa", "kecap manis", "kecap asin", "asam jawa", "garam dapur",
  "lada putih", "bubuk ketumbar", "bubuk kunyit", "tomat merah", "jeruk nipis", "santan kelapa"
];

export async function parseIngredients(input: string): Promise<string[]> {
  const trimmed = input.trim();
  if (!trimmed) return [];

  const lowerInput = trimmed.toLowerCase();
  
  // 1. Perform extremely fast local extraction for common Indonesian multi-word ingredients first
  const foundIngredients: string[] = [];
  let remainingText = lowerInput;

  for (const item of commonMultiWordIngredients) {
    if (remainingText.includes(item)) {
      foundIngredients.push(item);
      // Remove item to prevent double-matching singular words
      remainingText = remainingText.replace(new RegExp(item, 'gi'), " ");
    }
  }

  // 2. Split remaining words by space or common delimiters
  const remainingWords = remainingText
    .split(/[\s,;\n\r\t]+/)
    .map(w => w.trim().replace(/[.,\/#!$%\^&\*;:{}=\-_`~()]/g, ""))
    .filter(w => w.length > 1 && !fillerWords.has(w));

  // Add remaining words as ingredients
  const combined = [...foundIngredients, ...remainingWords];

  // If combined captures at least 2 distinct items, let's return them instantly!
  if (combined.length >= 2) {
    return Array.from(new Set(combined));
  }

  // Fallback to Gemini if only 0 or 1 item was extracted, to handle very complex/unusual inputs
  try {
    const response = await fetch("/api/parse-ingredients", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ text: trimmed }),
    });

    if (response.ok) {
      const data = await response.json();
      if (Array.isArray(data.ingredients)) {
        return data.ingredients;
      }
    }
  } catch (err) {
    console.error("Gemini ingredients parsing failed, fallback to local:", err);
  }

  return Array.from(new Set(combined));
}

