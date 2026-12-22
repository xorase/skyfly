// ======================================
// DATA KOTA: Indonesia & Dunia
// [nama, kode IATA, lat, lon]
// ======================================
const CITY_GROUPS = [
  { label: "🇮🇩 Indonesia – Sumatera", country: "Indonesia", cities: [
    ["Banda Aceh","BTJ",5.52,95.42],["Medan","KNO",3.64,98.88],["Padang","PDG",-0.79,100.28],
    ["Pekanbaru","PKU",0.46,101.44],["Batam","BTH",1.12,104.12],["Tanjung Pinang","TNJ",0.92,104.53],
    ["Jambi","DJB",-1.64,103.64],["Palembang","PLM",-2.90,104.70],["Bengkulu","BKS",-3.86,102.34],
    ["Pangkal Pinang","PGK",-2.16,106.14],["Bandar Lampung","TKG",-5.24,105.18]]},
  { label: "🇮🇩 Indonesia – Jawa", country: "Indonesia", cities: [
    ["Jakarta","CGK",-6.13,106.66],["Bandung","BDO",-6.90,107.58],["Semarang","SRG",-6.97,110.37],
    ["Yogyakarta","YIA",-7.90,110.06],["Solo","SOC",-7.52,110.76],["Surabaya","SUB",-7.38,112.79],
    ["Malang","MLG",-7.93,112.71]]},
  { label: "🇮🇩 Indonesia – Bali & Nusa Tenggara", country: "Indonesia", cities: [
    ["Denpasar","DPS",-8.75,115.17],["Lombok","LOP",-8.76,116.28],["Labuan Bajo","LBJ",-8.49,119.89],
    ["Kupang","KOE",-10.17,123.67]]},
  { label: "🇮🇩 Indonesia – Kalimantan", country: "Indonesia", cities: [
    ["Pontianak","PNK",-0.15,109.40],["Palangka Raya","PKY",-2.22,113.94],["Banjarmasin","BDJ",-3.44,114.76],
    ["Balikpapan","BPN",-1.27,116.89],["Samarinda","AAP",-0.37,117.25],["Tarakan","TRK",3.33,117.57]]},
  { label: "🇮🇩 Indonesia – Sulawesi", country: "Indonesia", cities: [
    ["Manado","MDC",1.55,124.93],["Gorontalo","GTO",0.64,122.85],["Palu","PLW",-0.92,119.91],
    ["Makassar","UPG",-5.06,119.55],["Kendari","KDI",-4.08,122.42]]},
  { label: "🇮🇩 Indonesia – Maluku & Papua", country: "Indonesia", cities: [
    ["Ambon","AMQ",-3.71,128.09],["Ternate","TTE",0.83,127.38],["Sorong","SOQ",-0.89,131.29],
    ["Manokwari","MKW",-0.89,134.05],["Biak","BIK",-1.19,136.11],["Timika","TIM",-4.53,136.89],
    ["Jayapura","DJJ",-2.58,140.52],["Merauke","MKQ",-8.52,140.42]]},

  { label: "🌏 Asia Tenggara", country: "Asia Tenggara", cities: [
    ["Singapura","SIN",1.36,103.99],["Kuala Lumpur","KUL",2.75,101.71],["Bangkok","BKK",13.69,100.75],
    ["Phuket","HKT",8.11,98.32],["Hanoi","HAN",21.22,105.81],["Ho Chi Minh City","SGN",10.82,106.66],
    ["Manila","MNL",14.51,121.02],["Bandar Seri Begawan","BWN",4.94,114.93],["Phnom Penh","PNH",11.55,104.84],
    ["Yangon","RGN",16.91,96.13],["Dili","DIL",-8.55,125.52]]},
  { label: "🌏 Asia Timur", country: "Asia Timur", cities: [
    ["Tokyo","HND",35.55,139.78],["Osaka","KIX",34.43,135.24],["Seoul","ICN",37.46,126.44],
    ["Beijing","PEK",40.08,116.58],["Shanghai","PVG",31.14,121.81],["Guangzhou","CAN",23.39,113.30],
    ["Hong Kong","HKG",22.31,113.91],["Makau","MFM",22.15,113.59],["Taipei","TPE",25.08,121.23]]},
  { label: "🌏 Asia Selatan", country: "Asia Selatan", cities: [
    ["New Delhi","DEL",28.56,77.10],["Mumbai","BOM",19.09,72.87],["Colombo","CMB",7.18,79.88],
    ["Kathmandu","KTM",27.70,85.36],["Dhaka","DAC",23.84,90.40],["Malé","MLE",4.19,73.53]]},
  { label: "🕌 Timur Tengah", country: "Timur Tengah", cities: [
    ["Dubai","DXB",25.25,55.37],["Abu Dhabi","AUH",24.43,54.65],["Doha","DOH",25.27,51.61],
    ["Riyadh","RUH",24.96,46.70],["Jeddah","JED",21.68,39.16],["Madinah","MED",24.55,39.70],
    ["Istanbul","IST",41.26,28.74]]},
  { label: "🌍 Afrika", country: "Afrika", cities: [
    ["Kairo","CAI",30.12,31.41],["Casablanca","CMN",33.37,-7.59],["Addis Ababa","ADD",8.98,38.80],
    ["Nairobi","NBO",-1.32,36.93],["Johannesburg","JNB",-26.14,28.25],["Cape Town","CPT",-33.97,18.60]]},
  { label: "🏰 Eropa", country: "Eropa", cities: [
    ["London","LHR",51.47,-0.45],["Paris","CDG",49.01,2.55],["Amsterdam","AMS",52.31,4.76],
    ["Frankfurt","FRA",50.03,8.57],["Zürich","ZRH",47.46,8.55],["Madrid","MAD",40.47,-3.56],
    ["Roma","FCO",41.80,12.25],["Wina","VIE",48.11,16.57],["Athena","ATH",37.94,23.94],
    ["Moskow","SVO",55.97,37.41]]},
  { label: "🦘 Oseania", country: "Oseania", cities: [
    ["Sydney","SYD",-33.94,151.18],["Melbourne","MEL",-37.67,144.84],["Perth","PER",-31.94,115.97],
    ["Brisbane","BNE",-27.38,153.12],["Auckland","AKL",-37.01,174.79]]},
  { label: "🗽 Amerika Utara", country: "Amerika Utara", cities: [
    ["New York","JFK",40.64,-73.78],["Los Angeles","LAX",33.94,-118.41],["San Francisco","SFO",37.62,-122.38],
    ["Chicago","ORD",41.98,-87.90],["Toronto","YYZ",43.68,-79.63],["Vancouver","YVR",49.19,-123.18],
    ["Honolulu","HNL",21.32,-157.92],["Mexico City","MEX",19.44,-99.07]]},
  { label: "🌎 Amerika Selatan", country: "Amerika Selatan", cities: [
    ["São Paulo","GRU",-23.43,-46.47],["Buenos Aires","EZE",-34.82,-58.54],["Santiago","SCL",-33.39,-70.79],
    ["Lima","LIM",-12.02,-77.11],["Bogotá","BOG",4.70,-74.15]]}
];

// Peta nama kota -> info
const CITIES = {};
CITY_GROUPS.forEach(function (g) {
  g.cities.forEach(function (c) {
    CITIES[c[0]] = {
      name: c[0], code: c[1], lat: c[2], lon: c[3],
      region: g.label, domestic: g.country === "Indonesia"
    };
  });
});

// Harga khusus (tetap) dari versi awal untuk 8 kota utama
const LEGACY_PRICES = {
  "Jakarta-Palembang":650000,"Jakarta-Medan":1400000,"Jakarta-Surabaya":950000,"Jakarta-Yogyakarta":800000,
  "Jakarta-Bandung":550000,"Jakarta-Denpasar":1300000,"Jakarta-Makassar":1600000,
  "Palembang-Medan":1100000,"Palembang-Surabaya":1200000,"Palembang-Yogyakarta":1000000,
  "Palembang-Bandung":900000,"Palembang-Denpasar":1400000,"Palembang-Makassar":1500000,
  "Medan-Surabaya":1700000,"Medan-Yogyakarta":1600000,"Medan-Bandung":1500000,
  "Medan-Denpasar":1900000,"Medan-Makassar":2000000,
  "Surabaya-Yogyakarta":500000,"Surabaya-Bandung":850000,"Surabaya-Denpasar":700000,"Surabaya-Makassar":1100000,
  "Yogyakarta-Bandung":650000,"Yogyakarta-Denpasar":900000,"Yogyakarta-Makassar":1300000,
  "Bandung-Denpasar":1200000,"Bandung-Makassar":1600000,"Denpasar-Makassar":1000000
};

// Jarak (km) rumus haversine
function distanceKm(a, b) {
  const R = 6371, rad = Math.PI / 180;
  const dLat = (b.lat - a.lat) * rad, dLon = (b.lon - a.lon) * rad;
  const h = Math.sin(dLat / 2) ** 2 +
    Math.cos(a.lat * rad) * Math.cos(b.lat * rad) * Math.sin(dLon / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(h));
}

// Harga dasar ekonomi per penumpang (Rupiah)
function baseRoutePrice(originName, destName) {
  const a = CITIES[originName], b = CITIES[destName];
  if (!a || !b || a === b) return 0;

  const legacy = LEGACY_PRICES[originName + "-" + destName] || LEGACY_PRICES[destName + "-" + originName];
  if (legacy) return legacy;

  const d = distanceKm(a, b);
  let price;
  if (a.domestic && b.domestic) {
    price = 350000 + d * 620;
  } else {
    price = 1000000 + 700 * Math.min(d, 3000) + 800 * Math.max(0, d - 3000);
  }
  return Math.round(price / 10000) * 10000;
}

// Estimasi durasi terbang
function flightDuration(originName, destName) {
  const a = CITIES[originName], b = CITIES[destName];
  if (!a || !b) return "";
  const hours = distanceKm(a, b) / 800 + 0.6;
  const h = Math.floor(hours), m = Math.round((hours - h) * 60 / 5) * 5;
  return (m === 60 ? h + 1 : h) + "j " + (m === 60 ? 0 : m) + "m";
}


// Judul artikel Wikipedia untuk foto tiap kota (landmark ikonik bila ada).
// Kota yang tidak tercantum memakai nama kotanya sendiri.
const PHOTO_TITLES = {
  "Banda Aceh": "Baiturrahman Grand Mosque",
  "Jambi": "Jambi City",
  "Palembang": "Ampera Bridge",
  "Bengkulu": "Bengkulu (city)",
  "Jakarta": "National Monument (Indonesia)",
  "Semarang": "Lawang Sewu",
  "Yogyakarta": "Prambanan",
  "Solo": "Surakarta",
  "Denpasar": "Bali",
  "Labuan Bajo": "Komodo National Park",
  "Pontianak": "Pontianak, Indonesia",
  "Manado": "Bunaken National Park",
  "Gorontalo": "Gorontalo (city)",
  "Makassar": "Fort Rotterdam",
  "Ambon": "Ambon, Maluku",
  "Sorong": "Raja Ampat Islands",
  "Jayapura": "Lake Sentani",
  "Singapura": "Marina Bay Sands",
  "Kuala Lumpur": "Petronas Towers",
  "Bangkok": "Wat Arun",
  "Phuket": "Phuket Province",
  "Phnom Penh": "Royal Palace, Phnom Penh",
  "Yangon": "Shwedagon Pagoda",
  "Tokyo": "Tokyo Tower",
  "Osaka": "Osaka Castle",
  "Seoul": "Gyeongbokgung",
  "Beijing": "Forbidden City",
  "Shanghai": "The Bund",
  "Guangzhou": "Canton Tower",
  "Hong Kong": "Victoria Harbour",
  "Makau": "Macau",
  "Taipei": "Taipei 101",
  "New Delhi": "India Gate",
  "Mumbai": "Gateway of India",
  "Kathmandu": "Boudhanath",
  "Dubai": "Burj Khalifa",
  "Abu Dhabi": "Sheikh Zayed Grand Mosque",
  "Madinah": "Al-Masjid an-Nabawi",
  "Istanbul": "Hagia Sophia",
  "Kairo": "Cairo",
  "Casablanca": "Hassan II Mosque",
  "Cape Town": "Table Mountain",
  "London": "Tower Bridge",
  "Paris": "Eiffel Tower",
  "Roma": "Colosseum",
  "Wina": "Vienna",
  "Athena": "Parthenon",
  "Moskow": "Saint Basil's Cathedral",
  "Sydney": "Sydney Opera House",
  "Auckland": "Sky Tower, Auckland",
  "New York": "Statue of Liberty",
  "Los Angeles": "Hollywood Sign",
  "San Francisco": "Golden Gate Bridge",
  "Chicago": "Cloud Gate",
  "Toronto": "CN Tower",
  "Honolulu": "Waikiki"
};


// Bandara tiap kota: kode IATA -> judul artikel Wikipedia (sekaligus nama yang ditampilkan)
const AIRPORTS = {
  "BTJ": "Sultan Iskandar Muda International Airport",
  "KNO": "Kualanamu International Airport",
  "PDG": "Minangkabau International Airport",
  "PKU": "Sultan Syarif Kasim II International Airport",
  "BTH": "Hang Nadim International Airport",
  "TNJ": "Raja Haji Fisabilillah International Airport",
  "DJB": "Sultan Thaha Airport",
  "PLM": "Sultan Mahmud Badaruddin II International Airport",
  "BKS": "Fatmawati Soekarno Airport",
  "PGK": "Depati Amir Airport",
  "TKG": "Radin Inten II Airport",
  "CGK": "Soekarno–Hatta International Airport",
  "BDO": "Husein Sastranegara International Airport",
  "SRG": "Jenderal Ahmad Yani International Airport",
  "YIA": "Yogyakarta International Airport",
  "SOC": "Adisumarmo International Airport",
  "SUB": "Juanda International Airport",
  "MLG": "Abdul Rachman Saleh Airport",
  "DPS": "Ngurah Rai International Airport",
  "LOP": "Lombok International Airport",
  "LBJ": "Komodo Airport",
  "KOE": "El Tari Airport",
  "PNK": "Supadio Airport",
  "PKY": "Tjilik Riwut Airport",
  "BDJ": "Syamsudin Noor Airport",
  "BPN": "Sultan Aji Muhammad Sulaiman Sepinggan International Airport",
  "AAP": "Aji Pangeran Tumenggung Pranoto International Airport",
  "TRK": "Juwata International Airport",
  "MDC": "Sam Ratulangi International Airport",
  "GTO": "Jalaluddin Airport",
  "PLW": "Mutiara SIS Al-Jufrie Airport",
  "UPG": "Sultan Hasanuddin International Airport",
  "KDI": "Haluoleo Airport",
  "AMQ": "Pattimura Airport",
  "TTE": "Sultan Babullah Airport",
  "SOQ": "Domine Eduard Osok Airport",
  "MKW": "Rendani Airport",
  "BIK": "Frans Kaisiepo Airport",
  "TIM": "Mozes Kilangin Airport",
  "DJJ": "Sentani Airport",
  "MKQ": "Mopah Airport",
  "SIN": "Singapore Changi Airport",
  "KUL": "Kuala Lumpur International Airport",
  "BKK": "Suvarnabhumi Airport",
  "HKT": "Phuket International Airport",
  "HAN": "Noi Bai International Airport",
  "SGN": "Tan Son Nhat International Airport",
  "MNL": "Ninoy Aquino International Airport",
  "BWN": "Brunei International Airport",
  "PNH": "Phnom Penh International Airport",
  "RGN": "Yangon International Airport",
  "DIL": "Presidente Nicolau Lobato International Airport",
  "HND": "Haneda Airport",
  "KIX": "Kansai International Airport",
  "ICN": "Incheon International Airport",
  "PEK": "Beijing Capital International Airport",
  "PVG": "Shanghai Pudong International Airport",
  "CAN": "Guangzhou Baiyun International Airport",
  "HKG": "Hong Kong International Airport",
  "MFM": "Macau International Airport",
  "TPE": "Taiwan Taoyuan International Airport",
  "DEL": "Indira Gandhi International Airport",
  "BOM": "Chhatrapati Shivaji Maharaj International Airport",
  "CMB": "Bandaranaike International Airport",
  "KTM": "Tribhuvan International Airport",
  "DAC": "Hazrat Shahjalal International Airport",
  "MLE": "Velana International Airport",
  "DXB": "Dubai International Airport",
  "AUH": "Zayed International Airport",
  "DOH": "Hamad International Airport",
  "RUH": "King Khalid International Airport",
  "JED": "King Abdulaziz International Airport",
  "MED": "Prince Mohammad bin Abdulaziz International Airport",
  "IST": "Istanbul Airport",
  "CAI": "Cairo International Airport",
  "CMN": "Mohammed V International Airport",
  "ADD": "Addis Ababa Bole International Airport",
  "NBO": "Jomo Kenyatta International Airport",
  "JNB": "O. R. Tambo International Airport",
  "CPT": "Cape Town International Airport",
  "LHR": "Heathrow Airport",
  "CDG": "Charles de Gaulle Airport",
  "AMS": "Amsterdam Airport Schiphol",
  "FRA": "Frankfurt Airport",
  "ZRH": "Zurich Airport",
  "MAD": "Madrid–Barajas Airport",
  "FCO": "Leonardo da Vinci–Fiumicino Airport",
  "VIE": "Vienna International Airport",
  "ATH": "Athens International Airport",
  "SVO": "Sheremetyevo International Airport",
  "SYD": "Sydney Airport",
  "MEL": "Melbourne Airport",
  "PER": "Perth Airport",
  "BNE": "Brisbane Airport",
  "AKL": "Auckland Airport",
  "JFK": "John F. Kennedy International Airport",
  "LAX": "Los Angeles International Airport",
  "SFO": "San Francisco International Airport",
  "ORD": "O'Hare International Airport",
  "YYZ": "Toronto Pearson International Airport",
  "YVR": "Vancouver International Airport",
  "HNL": "Daniel K. Inouye International Airport",
  "MEX": "Mexico City International Airport",
  "GRU": "São Paulo/Guarulhos–Governor André Franco Montoro International Airport",
  "EZE": "Ministro Pistarini International Airport",
  "SCL": "Comodoro Arturo Merino Benítez International Airport",
  "LIM": "Jorge Chávez International Airport",
  "BOG": "El Dorado International Airport"
};
