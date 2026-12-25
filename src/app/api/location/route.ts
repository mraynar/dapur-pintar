import { NextRequest } from 'next/server';

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = request.nextUrl;
    const latStr = searchParams.get('lat');
    const lngStr = searchParams.get('lng');

    const lat = latStr ? parseFloat(latStr) : -6.2088; // Default Jakarta
    const lng = lngStr ? parseFloat(lngStr) : 106.8456;

    // Tentukan wilayah Indonesia berdasarkan koordinat kasar untuk membuat simulasi terasa dinamis & nyata
    let region = "DKI Jakarta";
    let city = "Jakarta Pusat";
    let cookingStyle = "Masakan Betawi yang kaya rempah, gurih, dan sedikit manis (seperti Soto Betawi, Semur Jengkol, dan Kerak Telor).";
    let regionalMarkets = [
      {
        id: "pasar-senen",
        name: "Pasar Senen",
        type: "traditional",
        distance: "1.2 km",
        address: "Jl. Stasiun Senen, Jakarta Pusat",
        specialty: "Sangat lengkap untuk bumbu mentah, sayuran grosir, dan jajanan pasar subuh.",
        priceTier: "Sangat Murah",
        rating: 4.5
      },
      {
        id: "pasar-mayestik",
        name: "Pasar Mayestik",
        type: "traditional",
        distance: "4.5 km",
        address: "Jl. Tebah, Kebayoran Baru, Jakarta Selatan",
        specialty: "Aneka rempah kering premium, seafood segar, dan bahan kue kering.",
        priceTier: "Sedang",
        rating: 4.7
      }
    ];

    let supermarkets = [
      {
        id: "superindo-kemang",
        name: "Super Indo Kemang",
        type: "supermarket",
        distance: "3.1 km",
        address: "Jl. Kemang Raya No. 45, Jakarta Selatan",
        availabilityHint: "Stok daging ayam/sapi higienis, produk organik, dan bumbu instan lengkap.",
        hours: "08:00 - 22:00",
        rating: 4.4
      },
      {
        id: "grandlucky-scbd",
        name: "GrandLucky SCBD",
        type: "supermarket",
        distance: "2.8 km",
        address: "Kawasan Niaga Terpadu Sudirman, Jakarta Selatan",
        availabilityHint: "Bahan impor, sayuran hidroponik, saus pelengkap, dan aneka potong daging premium.",
        hours: "08:00 - 22:00",
        rating: 4.6
      }
    ];

    // Jika koordinat menunjukkan wilayah Jawa Barat (sekitar Bandung: -6.9175, 107.6191)
    if (lat < -6.5 && lat > -7.2 && lng > 107.4 && lng < 107.8) {
      region = "Jawa Barat";
      city = "Bandung";
      cookingStyle = "Masakan Sunda yang cenderung segar, banyak menggunakan lalapan mentah, sambal terasi/goang yang pedas, dan dominan rasa gurih-asin.";
      regionalMarkets = [
        {
          id: "pasar-cihapit",
          name: "Pasar Cihapit",
          type: "traditional",
          distance: "0.8 km",
          address: "Jl. Cihapit, Bandung",
          specialty: "Terkenal bersih, menjual sayur segar pegunungan, oncom khas Bandung, dan kuliner legendaris.",
          priceTier: "Murah - Sedang",
          rating: 4.8
        },
        {
          id: "pasar-baru-bandung",
          name: "Pasar Baru Trade Center",
          type: "traditional",
          distance: "2.4 km",
          address: "Jl. Otto Iskandardinata, Bandung",
          specialty: "Aneka bahan kering, kerupuk mentah, ole-ole kuliner Bandung, dan bumbu basah siap pakai.",
          priceTier: "Sangat Murah",
          rating: 4.3
        }
      ];
      supermarkets = [
        {
          id: "yogya-riau-junction",
          name: "Yogya Riau Junction",
          type: "supermarket",
          distance: "1.2 km",
          address: "Jl. L.L.R.E. Martadinata No. 17, Bandung",
          availabilityHint: "Sangat lengkap untuk buah segar lokal Lembang, sayuran segar, keju, roti kustom, dan daging segar.",
          hours: "08:00 - 21:30",
          rating: 4.8
        }
      ];
    }
    // Jika koordinat menunjukkan wilayah Jawa Tengah/DIY (sekitar Yogyakarta: -7.7956, 110.3695)
    else if (lat < -7.4 && lat > -8.2 && lng > 110.0 && lng < 110.8) {
      region = "DI Yogyakarta";
      city = "Yogyakarta";
      cookingStyle = "Masakan Jawa Gaya Jogja yang cenderung manis dan gurih, menggunakan santan kental, serta dimasak perlahan (seperti Gudeg dan baceman).";
      regionalMarkets = [
        {
          id: "pasar-beringharjo",
          name: "Pasar Beringharjo",
          type: "traditional",
          distance: "0.5 km",
          address: "Jl. Margo Mulyo No. 16, Yogyakarta",
          specialty: "Pusat bumbu gudeg otentik, nangka muda (tewel), tempe/tahu bacem, dan aneka wedangan herbal (wedang uwuh).",
          priceTier: "Sangat Murah",
          rating: 4.7
        },
        {
          id: "pasar-kranggan",
          name: "Pasar Kranggan",
          type: "traditional",
          distance: "1.5 km",
          address: "Jl. Pangeran Diponegoro, Jetis, Yogyakarta",
          specialty: "Bahan jajanan pasar basah, daging segar lokal, parutan kelapa murni, dan sayuran murah meriah.",
          priceTier: "Sangat Murah",
          rating: 4.6
        }
      ];
      supermarkets = [
        {
          id: "superindo-surotokunto",
          name: "Super Indo Kotabaru",
          type: "supermarket",
          distance: "1.9 km",
          address: "Jl. Suroto No. 10, Kotabaru, Yogyakarta",
          availabilityHint: "Stok sembako lengkap, sayur sup siap masak, ayam potong bersih, dan minyak goreng murah.",
          hours: "08:00 - 22:00",
          rating: 4.5
        }
      ];
    }
    // Jika koordinat menunjukkan Jawa Timur (sekitar Surabaya: -7.2575, 112.7521)
    else if (lat < -7.0 && lat > -8.0 && lng > 112.4 && lng < 113.0) {
      region = "Jawa Timur";
      city = "Surabaya";
      cookingStyle = "Masakan Jawa Timuran yang gurih, asin, dan pedas tajam dengan penggunaan petis udang berkualitas (seperti Rujak Cingur, Tahu Tek, dan Rawon).";
      regionalMarkets = [
        {
          id: "pasar-genteng",
          name: "Pasar Genteng Baru",
          type: "traditional",
          distance: "1.1 km",
          address: "Jl. Genteng Besar, Surabaya",
          specialty: "Pusat petis udang udang premium, bumbu pecel Madiun, kerupuk ikan, dan sayuran segar.",
          priceTier: "Murah",
          rating: 4.4
        }
      ];
      supermarkets = [
        {
          id: "hokky-darmo",
          name: "Hokky Supermarket Darmo",
          type: "supermarket",
          distance: "2.3 km",
          address: "Jl. Raya Darmo, Surabaya",
          availabilityHint: "Buah dan sayur kualitas ekspor, daging sapi segar lokal, seafood beku, dan bumbu pelengkap lengkap.",
          hours: "08:00 - 22:00",
          rating: 4.7
        }
      ];
    }

    return Response.json({
      latitude: lat,
      longitude: lng,
      city,
      region,
      cookingStyle,
      traditionalMarkets: regionalMarkets,
      supermarkets: supermarkets
    });
  } catch (error: unknown) {
    console.error("Error in location helper api:", error);
    return Response.json(
      { error: "Gagal mendeteksi lokasi." },
      { status: 500 }
    );
  }
}
