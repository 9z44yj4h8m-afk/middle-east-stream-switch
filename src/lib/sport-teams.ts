// Arabic display names for well-known clubs (ESPN English name -> Arabic). Unknown names stay as-is.
const AR: Record<string, string> = {
  Abha: "أبها", "Al Ahli": "الأهلي", "Al Diriyah": "الدرعية", "Al Ettifaq": "الاتفاق", "Al Faisaly": "الفيصلي",
  "Al Fateh": "الفتح", "Al Fayha": "الفيحاء", "Al Hazem": "الحزم", "Al Hilal": "الهلال", "Al Ittihad": "الاتحاد",
  "Al Khaleej": "الخليج", "Al Kholood": "الخلود", "Al Nassr": "النصر", "Al Qadsiah": "القادسية", "Al Riyadh": "الرياض",
  "Al Shabab": "الشباب", "Al Taawoun": "التعاون", "Neom SC": "نيوم", Damac: "ضمك", "Al Okhdood": "الأخدود",
  "Al Wehda": "الوحدة", "Al Raed": "الرائد", "Al Orubah": "العروبة", Jeddah: "جدة", "Al Najma": "النجمة",
  "Al Wasl": "الوصل", "Al Ain": "العين", "Shabab Al Ahli": "شباب الأهلي", "Sharjah": "الشارقة", "Al Sadd": "السد",
  "Al Duhail": "الدحيل", "Al Gharafa": "الغرافة", "Al Rayyan": "الريان", "Al Sharjah": "الشارقة",
  "Pakhtakor Tashkent": "باختاكور", "Persepolis": "بيرسبوليس", "Esteghlal": "استقلال",
  "Real Madrid": "ريال مدريد", Barcelona: "برشلونة", "Atlético Madrid": "أتلتيكو مدريد", Arsenal: "آرسنال",
  Liverpool: "ليفربول", "Manchester City": "مانشستر سيتي", "Manchester United": "مانشستر يونايتد", Chelsea: "تشيلسي",
  "Tottenham Hotspur": "توتنهام", "Bayern Munich": "بايرن ميونخ", "Paris Saint-Germain": "باريس سان جيرمان",
  Juventus: "يوفنتوس", "Internazionale": "إنتر ميلان", "AC Milan": "ميلان", "Borussia Dortmund": "دورتموند",
  Newcastle: "نيوكاسل", "Newcastle United": "نيوكاسل", "Aston Villa": "أستون فيلا", "Leeds United": "ليدز يونايتد",
  Brentford: "برينتفورد", Everton: "إيفرتون", "West Ham United": "وست هام", Fulham: "فولهام", Brighton: "برايتون",
  "Brighton & Hove Albion": "برايتون", "Crystal Palace": "كريستال بالاس", Sevilla: "إشبيلية", Valencia: "فالنسيا",
  Villarreal: "فياريال", "Real Betis": "ريال بيتيس", "Athletic Club": "أتلتيك بلباو", "Real Sociedad": "ريال سوسيداد",
  Espanyol: "إسبانيول", Málaga: "ملقا", Lens: "لانس", "Sporting CP": "سبورتينغ لشبونة", Benfica: "بنفيكا", Porto: "بورتو",
};
export const arName = (n?: string) => (n ? (AR[n] ?? n) : "");
