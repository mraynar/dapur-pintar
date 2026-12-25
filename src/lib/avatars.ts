// Daftar avatar koki/memasak khas Indonesia yang digambar dengan SVG minimalis modern.
export interface AvatarItem {
  id: string;
  name: string;
  role: string;
  svg: string;
}

export const AVATAR_LIST: AvatarItem[] = [
  {
    id: "chef-budi",
    name: "Koki Budi",
    role: "Spesialis Masakan Sunda & Jawa",
    svg: `<svg viewBox="0 0 100 100" fill="none" xmlns="http://www.w3.org/2000/svg" className="w-full h-full">
      <circle cx="50" cy="50" r="48" fill="#FFF4E6" stroke="#FFB86B" strokeWidth="3"/>
      <circle cx="50" cy="55" r="22" fill="#E0A96D"/>
      <path d="M50 33C63 33 65 24 50 10C35 24 37 33 50 33Z" fill="#FFFFFF" stroke="#1F2937" strokeWidth="2" strokeLinecap="round"/>
      <circle cx="43" cy="52" r="3" fill="#1F2937"/>
      <circle cx="57" cy="52" r="3" fill="#1F2937"/>
      <path d="M42 62C45 65 55 65 58 62" stroke="#1F2937" strokeWidth="2" strokeLinecap="round"/>
      <rect x="35" y="72" width="30" height="25" rx="5" fill="#6BCB77"/>
      <path d="M40 76H60" stroke="#FFFFFF" strokeWidth="2" strokeLinecap="round"/>
    </svg>`
  },
  {
    id: "mbak-sari",
    name: "Mbak Sari",
    role: "Ahli Bumbu Tradisional & Sambal",
    svg: `<svg viewBox="0 0 100 100" fill="none" xmlns="http://www.w3.org/2000/svg" className="w-full h-full">
      <circle cx="50" cy="50" r="48" fill="#EBFEEA" stroke="#6BCB77" strokeWidth="3"/>
      <circle cx="50" cy="55" r="22" fill="#F4C7AB"/>
      <!-- Sanggul Rambut / Hijab Style -->
      <path d="M28 55C28 35 72 35 72 55C72 65 28 65 28 55Z" fill="#1F2937"/>
      <circle cx="50" cy="55" r="20" fill="#F4C7AB"/>
      <circle cx="43" cy="52" r="2.5" fill="#1F2937"/>
      <circle cx="57" cy="52" r="2.5" fill="#1F2937"/>
      <path d="M44 61C46 64 54 64 56 61" stroke="#1F2937" strokeWidth="2" strokeLinecap="round"/>
      <path d="M30 75C30 75 35 98 50 98C65 98 70 75 70 75Z" fill="#FFC6D9"/>
      <circle cx="50" cy="84" r="3" fill="#FFFDF8"/>
    </svg>`
  },
  {
    id: "anak-kos-roni",
    name: "Roni Kosan",
    role: "Raja Masak Praktis & Murah",
    svg: `<svg viewBox="0 0 100 100" fill="none" xmlns="http://www.w3.org/2000/svg" className="w-full h-full">
      <circle cx="50" cy="50" r="48" fill="#E8F4FF" stroke="#A7D8FF" strokeWidth="3"/>
      <circle cx="50" cy="55" r="22" fill="#E0A96D"/>
      <!-- Rambut Keren Roni -->
      <path d="M30 45C33 35 48 30 50 32C52 30 67 35 70 45C72 50 28 50 30 45Z" fill="#1F2937"/>
      <circle cx="42" cy="52" r="3" fill="#1F2937"/>
      <circle cx="58" cy="52" r="3" fill="#1F2937"/>
      <!-- Kacamata -->
      <circle cx="42" cy="52" r="7" stroke="#1F2937" strokeWidth="1.5"/>
      <circle cx="58" cy="52" r="7" stroke="#1F2937" strokeWidth="1.5"/>
      <line x1="49" y1="52" x2="51" y2="52" stroke="#1F2937" strokeWidth="2"/>
      <path d="M45 64C48 66 52 66 55 64" stroke="#1F2937" strokeWidth="2" strokeLinecap="round"/>
      <rect x="33" y="74" width="34" height="24" rx="4" fill="#FFB86B"/>
      <!-- Celemek bergambar sendok -->
      <path d="M50 78V88M48 80H52" stroke="#FFFFFF" strokeWidth="1.5" strokeLinecap="round"/>
    </svg>`
  },
  {
    id: "tante-lestari",
    name: "Tante Lestari",
    role: "Spesialis Kue & Jajanan Pasar",
    svg: `<svg viewBox="0 0 100 100" fill="none" xmlns="http://www.w3.org/2000/svg" className="w-full h-full">
      <circle cx="50" cy="50" r="48" fill="#FCE7F3" stroke="#FFC6D9" strokeWidth="3"/>
      <circle cx="50" cy="55" r="22" fill="#E8B48F"/>
      <!-- Rambut Cepol -->
      <circle cx="50" cy="30" r="10" fill="#2E2528"/>
      <path d="M30 52C30 40 70 40 70 52V58H30V52Z" fill="#2E2528"/>
      <circle cx="50" cy="55" r="20" fill="#E8B48F"/>
      <circle cx="43" cy="52" r="2.5" fill="#1F2937"/>
      <circle cx="57" cy="52" r="2.5" fill="#1F2937"/>
      <path d="M43 62C45 65 55 65 57 62" stroke="#1F2937" strokeWidth="2" strokeLinecap="round"/>
      <path d="M30 74C30 74 32 98 50 98C68 98 70 74 70 74Z" fill="#A7D8FF"/>
      <!-- Kalung Mutiara -->
      <circle cx="40" cy="74" r="2" fill="#FFFDF8"/>
      <circle cx="45" cy="76" r="2" fill="#FFFDF8"/>
      <circle cx="50" cy="77" r="2" fill="#FFFDF8"/>
      <circle cx="55" cy="76" r="2" fill="#FFFDF8"/>
      <circle cx="60" cy="74" r="2" fill="#FFFDF8"/>
    </svg>`
  },
  {
    id: "mas-dika",
    name: "Mas Dika",
    role: "Spesialis Grill & Bakaran Nusantara",
    svg: `<svg viewBox="0 0 100 100" fill="none" xmlns="http://www.w3.org/2000/svg" className="w-full h-full">
      <circle cx="50" cy="50" r="48" fill="#FEF3C7" stroke="#FFD6A5" strokeWidth="3"/>
      <circle cx="50" cy="55" r="22" fill="#D29A74"/>
      <!-- Rambut Belah Samping -->
      <path d="M30 46C30 36 60 30 70 38C70 38 70 48 50 48C30 48 30 46 30 46Z" fill="#111827"/>
      <circle cx="43" cy="52" r="3" fill="#1F2937"/>
      <circle cx="57" cy="52" r="3" fill="#1F2937"/>
      <!-- Kumis Tipis -->
      <path d="M44 58C46 57 49 57 50 58C51 57 54 57 56 58" stroke="#111827" strokeWidth="2" strokeLinecap="round"/>
      <path d="M45 64C48 66 52 66 55 64" stroke="#1F2937" strokeWidth="1.5" strokeLinecap="round"/>
      <rect x="32" y="74" width="36" height="24" rx="4" fill="#374151"/>
      <!-- Logo Api -->
      <path d="M50 78C53 82 53 84 50 87C47 84 47 82 50 78Z" fill="#FFB86B"/>
    </svg>`
  },
  {
    id: "koki-cilik-fia",
    name: "Koki Fia",
    role: "Spesialis Minuman & Dessert Segar",
    svg: `<svg viewBox="0 0 100 100" fill="none" xmlns="http://www.w3.org/2000/svg" className="w-full h-full">
      <circle cx="50" cy="50" r="48" fill="#FFF0F5" stroke="#FFC6D9" strokeWidth="3"/>
      <circle cx="50" cy="55" r="21" fill="#E8B48F"/>
      <!-- Rambut Kuncir Dua -->
      <circle cx="28" cy="42" r="8" fill="#F59E0B"/>
      <circle cx="72" cy="42" r="8" fill="#F59E0B"/>
      <path d="M31 46C31 35 69 35 69 46V54H31V46Z" fill="#F59E0B"/>
      <circle cx="50" cy="55" r="19" fill="#E8B48F"/>
      <circle cx="43" cy="51" r="2.5" fill="#1F2937"/>
      <circle cx="57" cy="51" r="2.5" fill="#1F2937"/>
      <path d="M44 59C46 62 54 62 56 59" stroke="#1F2937" strokeWidth="2" strokeLinecap="round"/>
      <path d="M32 75C32 75 36 98 50 98C64 98 68 75 68 75Z" fill="#6BCB77"/>
    </svg>`
  }
];
