export const listings = [
  { id: 1, name: 'Hand Tractor (2-wheel)', owner: 'James Mwangi', location: 'Nakuru', county: 'Nakuru', price: 500, unit: 'day', rating: 4.8, reviews: 23, category: 'tools', mode: 'hire', available: true, image: 'https://images.pexels.com/photos/2132250/pexels-photo-2132250.jpeg?auto=compress&cs=tinysrgb&w=800' },
  { id: 2, name: 'Certified Maize Seeds (10kg)', owner: 'Grace Wanjiku', location: 'Eldoret', county: 'Uasin Gishu', price: 350, unit: 'kg', rating: 4.6, reviews: 41, category: 'seeds', mode: 'buy', available: true, image: 'https://images.unsplash.com/photo-1546470427-e212b9b0a68b?auto=format&fit=crop&w=900&q=80' },
  { id: 3, name: 'Sprayer Pump (20L)', owner: 'Peter Otieno', location: 'Kisumu', county: 'Kisumu', price: 200, unit: 'day', rating: 4.5, reviews: 17, category: 'tools', mode: 'hire', available: false, image: 'https://images.pexels.com/photos/2252584/pexels-photo-2252584.jpeg?auto=compress&cs=tinysrgb&w=800' },
  { id: 4, name: 'Certified Bean Seeds (5kg)', owner: 'Mary Chebet', location: 'Bomet', county: 'Bomet', price: 280, unit: 'kg', rating: 4.9, reviews: 35, category: 'seeds', mode: 'buy', available: true, image: 'https://images.unsplash.com/photo-1518977676601-b53f82aba655?auto=format&fit=crop&w=900&q=80' },
  { id: 5, name: 'Irrigation Pump Set', owner: 'David Kamau', location: 'Thika', county: 'Kiambu', price: 800, unit: 'day', rating: 4.7, reviews: 12, category: 'irrigation-tools', mode: 'hire', available: true, image: 'https://images.pexels.com/photos/1459495/pexels-photo-1459495.jpeg?auto=compress&cs=tinysrgb&w=800' },
  { id: 6, name: 'Sunflower Seeds (2kg)', owner: 'Rose Achieng', location: 'Siaya', county: 'Siaya', price: 180, unit: 'kg', rating: 4.4, reviews: 28, category: 'seeds', mode: 'buy', available: true, image: 'https://images.unsplash.com/photo-1597848212624-a19eb35e2651?auto=format&fit=crop&w=900&q=80' },
  { id: 7, name: 'NPK Fertilizer (50kg)', owner: 'AgroMart Depot', location: 'Nakuru', county: 'Nakuru', price: 4200, unit: 'bag', rating: 4.8, reviews: 52, category: 'fertilizers', mode: 'buy', available: true, image: 'https://cdn.pixabay.com/photo/2018/05/08/08/44/fertilizer-3382587_1280.jpg' },
  { id: 8, name: 'DAP Fertilizer (50kg)', owner: 'GreenGrow Supplies', location: 'Eldoret', county: 'Uasin Gishu', price: 4600, unit: 'bag', rating: 4.7, reviews: 37, category: 'fertilizers', mode: 'buy', available: true, image: 'https://images.unsplash.com/photo-1500937386664-56d1dfef3854?auto=format&fit=crop&w=900&q=80' },
  { id: 9, name: 'Dairy Meal Animal Feed (70kg)', owner: 'Rift Feeds Ltd', location: 'Naivasha', county: 'Nakuru', price: 3600, unit: 'bag', rating: 4.9, reviews: 61, category: 'feeds', mode: 'buy', available: true, image: 'https://images.pexels.com/photos/422218/pexels-photo-422218.jpeg?auto=compress&cs=tinysrgb&w=800' },
  { id: 10, name: 'Layer Mash Animal Feed (50kg)', owner: 'Kuku Feeds Hub', location: 'Kisumu', county: 'Kisumu', price: 2900, unit: 'bag', rating: 4.6, reviews: 44, category: 'feeds', mode: 'buy', available: true, image: 'https://images.unsplash.com/photo-1548550023-2bdb3c5beed7?auto=format&fit=crop&w=900&q=80' },
  { id: 11, name: 'Selective Herbicide (1L)', owner: 'CropShield Agrovet', location: 'Thika', county: 'Kiambu', price: 950, unit: 'bottle', rating: 4.5, reviews: 29, category: 'pesticides', mode: 'buy', available: true, image: 'https://cdn.pixabay.com/photo/2016/11/29/04/17/spray-1867469_1280.jpg' },
  { id: 12, name: 'Insecticide Spray (500ml)', owner: 'FarmCare Agrovet', location: 'Bomet', county: 'Bomet', price: 620, unit: 'bottle', rating: 4.4, reviews: 22, category: 'pesticides', mode: 'buy', available: true, image: 'https://images.pexels.com/photos/4503273/pexels-photo-4503273.jpeg?auto=compress&cs=tinysrgb&w=800' },
  { id: 13, name: 'Drip Irrigation Installer', owner: 'Eng. Kelvin Njoroge', location: 'Nakuru', county: 'Nakuru', price: 2500, unit: 'day', rating: 4.9, reviews: 18, category: 'personnel', mode: 'hire', available: true, image: 'https://images.unsplash.com/photo-1592982537447-7440770cbfc9?auto=format&fit=crop&w=900&q=80' },
  { id: 14, name: 'Combine Harvester Operator', owner: 'Sarah Wambui', location: 'Eldoret', county: 'Uasin Gishu', price: 3000, unit: 'day', rating: 4.8, reviews: 15, category: 'personnel', mode: 'hire', available: true, image: 'https://images.pexels.com/photos/1112080/pexels-photo-1112080.jpeg?auto=compress&cs=tinysrgb&w=800' },
];

export const chamaGroups = [
  { id: 1, name: 'Nakuru Farmers Chama', members: 24, savings: 48200, loans: 3, myBalance: 2400 },
  { id: 2, name: 'Rift Valley Seeds Circle', members: 18, savings: 31500, loans: 1, myBalance: 1800 },
];

export const videos = [
  { id: 1, title: 'Soil Preparation for Maize', duration: '12:34', views: 1240, thumb: '🌱' },
  { id: 2, title: 'M-Pesa Payment Guide', duration: '5:20', views: 890, thumb: '📱' },
  { id: 3, title: 'Seed Storage Best Practices', duration: '8:45', views: 2100, thumb: '🌾' },
];

export const ussdFlow = [
  'Welcome to SeedShare\n1. Browse Listings\n2. My Bookings\n3. Chama\n4. Pay Registration (KES 100)\n0. Exit',
  'Listings\n1. Seeds\n2. Tools\n3. Near Me\n0. Back',
  'Seeds Available:\n1. Maize Seeds - KES 350/kg\n2. Bean Seeds - KES 280/kg\n3. Sunflower - KES 180/kg\n0. Back',
  'Maize Seeds (Grace Wanjiku)\nEldoret | KES 350/kg\n1. Book Now\n2. Call Owner\n0. Back',
  'Booking Confirmed!\nRef: SS-20250312-4821\nM-Pesa prompt sent to\n0722 *** ***\n\nPress 0 to exit',
];

export const navItems = [
  { id: 'home', icon: '⌂', label: 'Home' },
  { id: 'listings', icon: '⌕', label: 'Browse' },
  { id: 'seeker-dashboard', icon: '🧭', label: 'Seeker' },
  { id: 'farmer-dashboard', icon: '🌾', label: 'Farmer' },
  { id: 'smart-matching', icon: '◎', label: 'Smart Match' },
  { id: 'logistics', icon: '🚚', label: 'Logistics' },
  { id: 'admin-dashboard', icon: '🛡', label: 'Admin' },
  { id: 'mylistings', icon: '☰', label: 'My Listings' },
  { id: 'booking', icon: '⬚', label: 'Bookings' },
  { id: 'chama', icon: '⚉', label: 'Chamas' },
  { id: 'loans', icon: '＄', label: 'Loans' },
  { id: 'training', icon: '▷', label: 'Training' },
  { id: 'login', icon: '⇥', label: 'Login' },
];
