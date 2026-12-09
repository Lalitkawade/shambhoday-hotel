import type { MenuCategory, MenuItem } from '../types/pos';

export const HOTEL_INFO = {
  nameEn: 'HOTEL SHAMBHODAY',
  nameMr: 'हॉटेल शंभोदय',
  taglineMr: 'नावाला आणि चवीला फक्त एकच नाव, हॉटेल शंभोदय!',
  addressMr: 'एच. पी. पेट्रोल पंपाशेजारी, नारायणपूर, ता. पुरंदर, जि. पुणे',
  addressEn: 'Near H. P. Petrol Pump, Narayanpur, Tal. Purandar, Dist. Pune',
  phones: ['9922554825', '9657120516'],
  pureVeg: true,
};

export const MENU_CATEGORIES: MenuCategory[] = [
  {
    id: 'breakfast',
    sectionEn: 'BREAKFAST & STARTERS',
    sectionMr: 'नाश्ता व स्टार्टर्स',
    titleEn: 'Breakfast',
    titleMr: 'नाश्ता',
  },
  {
    id: 'beverages',
    sectionEn: 'BREAKFAST & STARTERS',
    sectionMr: 'नाश्ता व स्टार्टर्स',
    titleEn: 'Beverages & Sweets',
    titleMr: 'पेय व गोड',
  },
  {
    id: 'starters',
    sectionEn: 'BREAKFAST & STARTERS',
    sectionMr: 'नाश्ता व स्टार्टर्स',
    titleEn: 'Starters',
    titleMr: 'स्टार्टर्स',
  },
  {
    id: 'paneer_special',
    sectionEn: 'MAIN COURSE',
    sectionMr: 'मुख्य जेवण',
    titleEn: 'Paneer Special',
    titleMr: 'पनीर विशेष',
  },
  {
    id: 'veg_special',
    sectionEn: 'MAIN COURSE',
    sectionMr: 'मुख्य जेवण',
    titleEn: 'Vegetable Special',
    titleMr: 'भाजी विशेष',
  },
  {
    id: 'breads',
    sectionEn: 'MAIN COURSE',
    sectionMr: 'मुख्य जेवण',
    titleEn: 'Indian Breads',
    titleMr: 'रोटी',
  },
  {
    id: 'maha_specials',
    sectionEn: 'MAHARASHTRA SPECIALS & RICE',
    sectionMr: 'महाराष्ट्र स्पेशल व भात',
    titleEn: 'Maha. Specials',
    titleMr: 'महाराष्ट्र स्पेशल',
  },
  {
    id: 'punjabi_thalis',
    sectionEn: 'MAHARASHTRA SPECIALS & RICE',
    sectionMr: 'महाराष्ट्र स्पेशल व भात',
    titleEn: 'Punjabi Thalis',
    titleMr: 'पंजाबी थाळी',
  },
  {
    id: 'rice_biryani',
    sectionEn: 'MAHARASHTRA SPECIALS & RICE',
    sectionMr: 'महाराष्ट्र स्पेशल व भात',
    titleEn: 'Rice & Biryani',
    titleMr: 'भात व बिर्याणी',
  },
];

export const MENU_ITEMS: MenuItem[] = [
  // 1. BREAKFAST
  { id: 'bf-misal-pav', categoryId: 'breakfast', categoryEn: 'Breakfast', categoryMr: 'नाश्ता', nameMr: 'मिसळ पाव', nameEn: 'Misal Pav', price: 90 },
  { id: 'bf-special-misal-pav', categoryId: 'breakfast', categoryEn: 'Breakfast', categoryMr: 'नाश्ता', nameMr: 'स्पेशल मिसळ पाव', nameEn: 'Special Misal Pav', price: 130 },
  { id: 'bf-pohe', categoryId: 'breakfast', categoryEn: 'Breakfast', categoryMr: 'नाश्ता', nameMr: 'पोहे', nameEn: 'Pohe', price: 35 },
  { id: 'bf-upama', categoryId: 'breakfast', categoryEn: 'Breakfast', categoryMr: 'नाश्ता', nameMr: 'उपमा', nameEn: 'Upama', price: 35 },
  { id: 'bf-kanda-bhaji', categoryId: 'breakfast', categoryEn: 'Breakfast', categoryMr: 'नाश्ता', nameMr: 'कांदा भजी', nameEn: 'Kanda Bhaji', price: 50 },
  { id: 'bf-masala-maggi', categoryId: 'breakfast', categoryEn: 'Breakfast', categoryMr: 'नाश्ता', nameMr: 'मसाला मॅगी', nameEn: 'Masala Maggi', price: 50 },
  { id: 'bf-cheese-maggi', categoryId: 'breakfast', categoryEn: 'Breakfast', categoryMr: 'नाश्ता', nameMr: 'चीज मॅगी', nameEn: 'Cheese Maggi', price: 60 },

  // 2. BEVERAGES & SWEETS
  { id: 'bev-tea', categoryId: 'beverages', categoryEn: 'Beverages & Sweets', categoryMr: 'पेय व गोड', nameMr: 'चहा', nameEn: 'Tea', price: 20 },
  { id: 'bev-coffee', categoryId: 'beverages', categoryEn: 'Beverages & Sweets', categoryMr: 'पेय व गोड', nameMr: 'कॉफी', nameEn: 'Coffee', price: 25 },
  { id: 'bev-masala-chaas', categoryId: 'beverages', categoryEn: 'Beverages & Sweets', categoryMr: 'पेय व गोड', nameMr: 'मसाला ताक', nameEn: 'Masala Chaas', price: 20 },
  { id: 'bev-cold-drink', categoryId: 'beverages', categoryEn: 'Beverages & Sweets', categoryMr: 'पेय व गोड', nameMr: 'कोल्ड ड्रिंक', nameEn: 'Cold drink', price: 20, isMrp: true },
  { id: 'bev-solkadhi', categoryId: 'beverages', categoryEn: 'Beverages & Sweets', categoryMr: 'पेय व गोड', nameMr: 'सोलकढी', nameEn: 'Solkadhi', price: 40 },
  { id: 'bev-gulab-jamun', categoryId: 'beverages', categoryEn: 'Beverages & Sweets', categoryMr: 'पेय व गोड', nameMr: 'गुलाब जामुन', nameEn: 'Gulab Jamun', price: 15 },

  // 3. STARTERS
  { id: 'st-masala-papad', categoryId: 'starters', categoryEn: 'Starters', categoryMr: 'स्टार्टर्स', nameMr: 'मसाला पापड', nameEn: 'Masala Papad', price: 35 },
  { id: 'st-roasted-papad', categoryId: 'starters', categoryEn: 'Starters', categoryMr: 'स्टार्टर्स', nameMr: 'भाजलेला पापड', nameEn: 'Roasted Papad', price: 20 },
  { id: 'st-paneer-pakoda', categoryId: 'starters', categoryEn: 'Starters', categoryMr: 'स्टार्टर्स', nameMr: 'पनीर पकोडा', nameEn: 'Paneer Pakoda', price: 160 },
  { id: 'st-paneer-chilli', categoryId: 'starters', categoryEn: 'Starters', categoryMr: 'स्टार्टर्स', nameMr: 'पनीर चिली', nameEn: 'Paneer Chilli', price: 220 },
  { id: 'st-tandoori-paneer-tikka', categoryId: 'starters', categoryEn: 'Starters', categoryMr: 'स्टार्टर्स', nameMr: 'तंदूरी पनीर टिक्का', nameEn: 'Tandoori Paneer Tikka', price: 200 },
  { id: 'st-paneer-crispy', categoryId: 'starters', categoryEn: 'Starters', categoryMr: 'स्टार्टर्स', nameMr: 'पनीर क्रिस्पी', nameEn: 'Paneer Crispy', price: 220 },
  { id: 'st-veg-crispy', categoryId: 'starters', categoryEn: 'Starters', categoryMr: 'स्टार्टर्स', nameMr: 'व्हेज क्रिस्पी', nameEn: 'Veg Crispy', price: 190 },
  { id: 'st-honey-chilli-potato', categoryId: 'starters', categoryEn: 'Starters', categoryMr: 'स्टार्टर्स', nameMr: 'हनी चिली पोटॅटो', nameEn: 'Honey Chilli Potato', price: 200 },

  // 4. PANEER SPECIAL
  { id: 'pn-paneer-masala', categoryId: 'paneer_special', categoryEn: 'Paneer Special', categoryMr: 'पनीर विशेष', nameMr: 'पनीर मसाला', nameEn: 'Paneer Masala', price: 200 },
  { id: 'pn-paneer-butter-masala', categoryId: 'paneer_special', categoryEn: 'Paneer Special', categoryMr: 'पनीर विशेष', nameMr: 'पनीर बटर मसाला', nameEn: 'Paneer Butter Masala', price: 210 },
  { id: 'pn-paneer-tikka-masala', categoryId: 'paneer_special', categoryEn: 'Paneer Special', categoryMr: 'पनीर विशेष', nameMr: 'पनीर टिक्का मसाला', nameEn: 'Paneer Tikka Masala', price: 230 },
  { id: 'pn-paneer-kolhapuri', categoryId: 'paneer_special', categoryEn: 'Paneer Special', categoryMr: 'पनीर विशेष', nameMr: 'पनीर कोल्हापुरी', nameEn: 'Paneer Kolhapuri', price: 210, isSpicy: true },
  { id: 'pn-paneer-angara', categoryId: 'paneer_special', categoryEn: 'Paneer Special', categoryMr: 'पनीर विशेष', nameMr: 'पनीर अंगारा', nameEn: 'Paneer Angara', price: 250 },
  { id: 'pn-paneer-patiala', categoryId: 'paneer_special', categoryEn: 'Paneer Special', categoryMr: 'पनीर विशेष', nameMr: 'पनीर पटियाला', nameEn: 'Paneer Patiala', price: 270, isChefSpecial: true },
  { id: 'pn-matar-paneer', categoryId: 'paneer_special', categoryEn: 'Paneer Special', categoryMr: 'पनीर विशेष', nameMr: 'मटर पनीर', nameEn: 'Matar Paneer', price: 190 },
  { id: 'pn-kaju-paneer', categoryId: 'paneer_special', categoryEn: 'Paneer Special', categoryMr: 'पनीर विशेष', nameMr: 'काजू पनीर', nameEn: 'Kaju Paneer', price: 220 },
  { id: 'pn-paneer-handi', categoryId: 'paneer_special', categoryEn: 'Paneer Special', categoryMr: 'पनीर विशेष', nameMr: 'पनीर हांडी', nameEn: 'Paneer Handi', price: 270 },

  // 5. VEGETABLE SPECIAL
  { id: 'vg-sev-bhaji', categoryId: 'veg_special', categoryEn: 'Vegetable Special', categoryMr: 'भाजी विशेष', nameMr: 'शेव भाजी', nameEn: 'Sev Bhaji', price: 150, isChefSpecial: true },
  { id: 'vg-green-peas-masala', categoryId: 'veg_special', categoryEn: 'Vegetable Special', categoryMr: 'भाजी विशेष', nameMr: 'ग्रीन पीस मसाला', nameEn: 'Green Peas Masala', price: 170 },
  { id: 'vg-baingan-masala', categoryId: 'veg_special', categoryEn: 'Vegetable Special', categoryMr: 'भाजी विशेष', nameMr: 'बैंगन मसाला', nameEn: 'Baingan Masala', price: 170 },
  { id: 'vg-veg-kolhapuri', categoryId: 'veg_special', categoryEn: 'Vegetable Special', categoryMr: 'भाजी विशेष', nameMr: 'व्हेज कोल्हापुरी', nameEn: 'Veg Kolhapuri', price: 190, isSpicy: true },
  { id: 'vg-veg-kofta', categoryId: 'veg_special', categoryEn: 'Vegetable Special', categoryMr: 'भाजी विशेष', nameMr: 'व्हेज कोफ्ता', nameEn: 'Veg Kofta', price: 190 },
  { id: 'vg-veg-maratha', categoryId: 'veg_special', categoryEn: 'Vegetable Special', categoryMr: 'भाजी विशेष', nameMr: 'व्हेज मराठा', nameEn: 'Veg Maratha', price: 190 },
  { id: 'vg-mix-veg', categoryId: 'veg_special', categoryEn: 'Vegetable Special', categoryMr: 'भाजी विशेष', nameMr: 'मिक्स व्हेज', nameEn: 'Mix Veg', price: 180 },
  { id: 'vg-kaju-masala', categoryId: 'veg_special', categoryEn: 'Vegetable Special', categoryMr: 'भाजी विशेष', nameMr: 'काजू मसाला', nameEn: 'Kaju Masala', price: 250 },
  { id: 'vg-dal-fry', categoryId: 'veg_special', categoryEn: 'Vegetable Special', categoryMr: 'भाजी विशेष', nameMr: 'डाळ फ्राय', nameEn: 'Dal Fry', price: 140 },
  { id: 'vg-dal-tadka', categoryId: 'veg_special', categoryEn: 'Vegetable Special', categoryMr: 'भाजी विशेष', nameMr: 'डाळ तडका', nameEn: 'Dal Tadka', price: 150 },

  // 6. INDIAN BREADS
  { id: 'br-roti', categoryId: 'breads', categoryEn: 'Indian Breads', categoryMr: 'रोटी', nameMr: 'रोटी', nameEn: 'Roti', price: 20 },
  { id: 'br-butter-roti', categoryId: 'breads', categoryEn: 'Indian Breads', categoryMr: 'रोटी', nameMr: 'बटर रोटी', nameEn: 'Butter Roti', price: 25 },
  { id: 'br-wheat-roti', categoryId: 'breads', categoryEn: 'Indian Breads', categoryMr: 'रोटी', nameMr: 'गव्हाची रोटी', nameEn: 'Wheat Roti', price: 25 },
  { id: 'br-chapati', categoryId: 'breads', categoryEn: 'Indian Breads', categoryMr: 'रोटी', nameMr: 'चपाती', nameEn: 'Chapati', price: 20 },
  { id: 'br-bhakari', categoryId: 'breads', categoryEn: 'Indian Breads', categoryMr: 'रोटी', nameMr: 'भाकरी', nameEn: 'Bhakari', price: 30 },
  { id: 'br-naan', categoryId: 'breads', categoryEn: 'Indian Breads', categoryMr: 'रोटी', nameMr: 'नान', nameEn: 'Naan', price: 40 },
  { id: 'br-butter-naan', categoryId: 'breads', categoryEn: 'Indian Breads', categoryMr: 'रोटी', nameMr: 'बटर नान', nameEn: 'Butter Naan', price: 50 },
  { id: 'br-cheese-naan', categoryId: 'breads', categoryEn: 'Indian Breads', categoryMr: 'रोटी', nameMr: 'चीज नान', nameEn: 'Cheese Naan', price: 70 },
  { id: 'br-garlic-naan', categoryId: 'breads', categoryEn: 'Indian Breads', categoryMr: 'रोटी', nameMr: 'गार्लिक नान', nameEn: 'Garlic Naan', price: 60 },
  { id: 'br-b-garlic-naan', categoryId: 'breads', categoryEn: 'Indian Breads', categoryMr: 'रोटी', nameMr: 'ब गार्लिक नान', nameEn: 'B. Garlic Naan', price: 70 },

  // 7. MAHARASHTRA SPECIALS
  { id: 'mh-pithla-bhakri-thali', categoryId: 'maha_specials', categoryEn: 'Maha. Specials', categoryMr: 'महाराष्ट्र स्पेशल', nameMr: 'पिठलं भाकरी थाळी', nameEn: 'Pithla Bhakri Thali', price: 180 },
  { id: 'mh-vanga-bharit-thali', categoryId: 'maha_specials', categoryEn: 'Maha. Specials', categoryMr: 'महाराष्ट्र स्पेशल', nameMr: 'वांग्याचं भरीत थाळी', nameEn: 'Vanga Bharit Thali', price: 190 },
  { id: 'mh-pithla', categoryId: 'maha_specials', categoryEn: 'Maha. Specials', categoryMr: 'महाराष्ट्र स्पेशल', nameMr: 'पिठलं', nameEn: 'Pithla', price: 150 },
  { id: 'mh-vanga-bharit', categoryId: 'maha_specials', categoryEn: 'Maha. Specials', categoryMr: 'महाराष्ट्र स्पेशल', nameMr: 'वांग्याचं भरीत', nameEn: 'Vanga Bharit', price: 170 },
  { id: 'mh-akha-masoor', categoryId: 'maha_specials', categoryEn: 'Maha. Specials', categoryMr: 'महाराष्ट्र स्पेशल', nameMr: 'अख्खा मसूर', nameEn: 'Akha Masoor', price: 170 },
  { id: 'mh-malida', categoryId: 'maha_specials', categoryEn: 'Maha. Specials', categoryMr: 'महाराष्ट्र स्पेशल', nameMr: 'मलिदा', nameEn: 'Malida', price: 90 },
  { id: 'mh-puran-poli', categoryId: 'maha_specials', categoryEn: 'Maha. Specials', categoryMr: 'महाराष्ट्र स्पेशल', nameMr: 'पुरणपोळी', nameEn: 'Puran Poli', price: 70 },

  // 8. PUNJABI THALIS
  { id: 'pj-special-thali', categoryId: 'punjabi_thalis', categoryEn: 'Punjabi Thalis', categoryMr: 'पंजाबी थाळी', nameMr: 'स्पेशल थाळी', nameEn: 'Special Thali', price: 250 },
  { id: 'pj-regular-thali', categoryId: 'punjabi_thalis', categoryEn: 'Punjabi Thalis', categoryMr: 'पंजाबी थाळी', nameMr: 'रेग्युलर थाळी', nameEn: 'Regular Thali', price: 180 },

  // 9. RICE & BIRYANI
  { id: 'rc-veg-biryani', categoryId: 'rice_biryani', categoryEn: 'Rice & Biryani', categoryMr: 'भात व बिर्याणी', nameMr: 'व्हेज बिर्याणी', nameEn: 'Veg Biryani', price: 190 },
  { id: 'rc-veg-pulao', categoryId: 'rice_biryani', categoryEn: 'Rice & Biryani', categoryMr: 'भात व बिर्याणी', nameMr: 'व्हेज पुलाव', nameEn: 'Veg Pulao', price: 180 },
  { id: 'rc-dal-khichadi', categoryId: 'rice_biryani', categoryEn: 'Rice & Biryani', categoryMr: 'भात व बिर्याणी', nameMr: 'डाळ खिचडी', nameEn: 'Dal Khichadi', price: 180 },
  { id: 'rc-jeera-rice', categoryId: 'rice_biryani', categoryEn: 'Rice & Biryani', categoryMr: 'भात व बिर्याणी', nameMr: 'जिरा राईस', nameEn: 'Jeera Rice', halfPrice: 60, fullPrice: 100 },
  { id: 'rc-steamed-rice', categoryId: 'rice_biryani', categoryEn: 'Rice & Biryani', categoryMr: 'भात व बिर्याणी', nameMr: 'स्टीम राईस', nameEn: 'Steamed Rice', halfPrice: 50, fullPrice: 90 },
  { id: 'rc-veg-fried-rice', categoryId: 'rice_biryani', categoryEn: 'Rice & Biryani', categoryMr: 'भात व बिर्याणी', nameMr: 'व्हेज फ्राईड राईस', nameEn: 'Veg Fried Rice', halfPrice: 100, fullPrice: 180 },
  { id: 'rc-schezwan-fried-rice', categoryId: 'rice_biryani', categoryEn: 'Rice & Biryani', categoryMr: 'भात व बिर्याणी', nameMr: 'शेजवान फ्राईड राईस', nameEn: 'Schezwan Fried Rice', halfPrice: 100, fullPrice: 180 },
];
