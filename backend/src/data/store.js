export const users = [
  {
    id: 99,
    fullName: 'FarmLink Admin',
    username: 'admin',
    password: 'admin123',
    phone: '254745362181',
    county: 'Nairobi',
    role: 'admin',
    trialDaysLeft: 0,
    registrationPaid: true,
    rating: 5,
    reviews: 999,
  },
  {
    id: 1,
    fullName: 'Grace Wanjiku',
    username: 'farmer1',
    password: 'farmer123',
    phone: '254722000000',
    county: 'Nakuru',
    role: 'farmer',
    trialDaysLeft: 2,
    registrationPaid: false,
    rating: 4.8,
    reviews: 41,
  },
  {
    id: 2,
    fullName: 'David Ochieng',
    username: 'seeker1',
    password: 'seeker123',
    phone: '254700000222',
    county: 'Kisumu',
    role: 'seeker',
    trialDaysLeft: 30,
    registrationPaid: false,
    rating: 4.5,
    reviews: 6,
  },
];

export const listings = [
  { id: 1, name: 'Hand Tractor (2-wheel)', owner: 'James Mwangi', location: 'Nakuru', price: 500, unit: 'day', rating: 4.8, reviews: 23, category: 'tools', available: true },
  { id: 2, name: 'Certified Maize Seeds (10kg)', owner: 'Grace Wanjiku', location: 'Eldoret', price: 350, unit: 'kg', rating: 4.6, reviews: 41, category: 'seeds', available: true },
  { id: 3, name: 'Sprayer Pump (20L)', owner: 'Peter Otieno', location: 'Kisumu', price: 200, unit: 'day', rating: 4.5, reviews: 17, category: 'tools', available: false },
  { id: 4, name: 'Certified Bean Seeds (5kg)', owner: 'Mary Chebet', location: 'Bomet', price: 280, unit: 'kg', rating: 4.9, reviews: 35, category: 'seeds', available: true },
  { id: 5, name: 'Irrigation Pump Set', owner: 'David Kamau', location: 'Thika', price: 800, unit: 'day', rating: 4.7, reviews: 12, category: 'tools', available: true },
  { id: 6, name: 'Sunflower Seeds (2kg)', owner: 'Rose Achieng', location: 'Siaya', price: 180, unit: 'kg', rating: 4.4, reviews: 28, category: 'seeds', available: true },
];

export const chamaGroups = [
  { id: 1, name: 'Nakuru Farmers Chama', members: 24, savings: 48200, loans: 3, myBalance: 2400 },
  { id: 2, name: 'Rift Valley Seeds Circle', members: 18, savings: 31500, loans: 1, myBalance: 1800 },
];

export const bookings = [];
export const transactions = [];
