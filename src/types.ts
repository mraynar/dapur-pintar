export interface Recipe {
  id: string;
  nama: string;
  deskripsi: string;
  kesulitan: 'Mudah' | 'Menengah' | 'Sulit';
  waktuMasak: string;
  bahan: {
    nama: string;
    jumlah: string;
    dimiliki: boolean;
  }[];
  langkah: string[];
  kalori: number;
  nutrisi: {
    protein: string;
    karbo: string;
    lemak: string;
    serat: string;
  };
  konteksNutrisi: string;
}

export interface ChatMessage {
  id: string;
  sender: 'user' | 'ai';
  text: string;
}
