// DEMO DATA ONLY – these garages, prices, ratings and reviewer names are invented for the MVP prototype.
// Any similarity to real businesses or people is unintended.
const SERVICES = [
  { id: 'oil', name: 'Oil change & filter', icon: '🛢️' },
  { id: 'service', name: 'Full service (major)', icon: '🔧' },
  { id: 'brakes', name: 'Brake pads (front)', icon: '🛑' },
  { id: 'ac', name: 'A/C repair & gas refill', icon: '❄️' },
  { id: 'battery', name: 'Battery replacement', icon: '🔋' },
  { id: 'tyres', name: 'Tyres (set of 4, fitting)', icon: '🛞' },
  { id: 'diagnosis', name: 'Engine check / diagnosis', icon: '🩺' },
];

// Longer list of makes and a car type: added after user testing (tester T01 asked for "more type of cars")
const MAKES = ['Audi', 'BMW', 'Cadillac', 'Changan', 'Chery', 'Chevrolet', 'Dodge', 'Ford', 'GAC', 'Geely', 'Genesis', 'GMC', 'Haval', 'Honda', 'Hyundai', 'Infiniti', 'Isuzu', 'Jeep', 'Jetour', 'Kia', 'Land Rover', 'Lexus', 'Mazda', 'Mercedes-Benz', 'MG', 'Mitsubishi', 'Nissan', 'Peugeot', 'Porsche', 'Renault', 'Subaru', 'Suzuki', 'Toyota', 'Volkswagen', 'Volvo', 'Other'];
const CAR_TYPES = ['Saloon (sedan)', 'Hatchback', 'SUV or 4x4', 'Pickup', 'Coupe or sports car', 'Van or minibus', 'Hybrid', 'Electric', 'Other'];
const AREAS = ['Manama', 'Muharraq', 'Riffa', 'Isa Town', 'Sitra', 'Hamad Town', 'Salmabad', 'Tubli'];

// price = estimated price in BHD, days = estimated time (hours if < 1 day shown as hrs)
const GARAGES = [
  {
    id: 'g1', name: 'Palm Grove Auto Care', area: 'Tubli', rating: 4.7, reviews: 128, verified: true, featured: true,
    specialties: ['Toyota', 'Lexus', 'Nissan', 'Infiniti', 'Mazda', 'Subaru', 'Suzuki'], since: 2011, open: 'Sat–Thu 7:00–19:00', waitDays: 1,
    about: 'Family-run workshop specialising in Japanese cars, with factory-trained mechanics and a 3-month warranty on all work.',
    warranty: '3 months', prices: { oil: [12, 1], service: [45, 4], brakes: [28, 2], ac: [35, 3], battery: [32, 0.5], tyres: [120, 1.5], diagnosis: [8, 1] },
    reviewList: [
      ['Hussain A.', 5, 'Clear price before starting and finished on time.'],
      ['Sara M.', 5, 'Very honest, they told me I did not need new brakes yet.'],
      ['Ali K.', 4, 'Good work but busy on weekends.'],
    ],
  },
  {
    id: 'g2', name: 'Pearl Speed Garage', area: 'Salmabad', rating: 4.4, reviews: 86, verified: true, featured: false,
    specialties: ['Hyundai', 'Kia', 'Mitsubishi', 'Genesis', 'MG', 'Geely', 'Changan', 'Chery', 'GAC', 'Haval', 'Jetour'], since: 2016, open: 'Sat–Thu 8:00–20:00', waitDays: 0,
    about: 'Fast service for Korean, Japanese and Chinese cars. Same-day appointments for most jobs.',
    warranty: '1 month', prices: { oil: [10, 0.75], service: [38, 3], brakes: [24, 1.5], ac: [30, 2.5], battery: [29, 0.5], tyres: [105, 1], diagnosis: [6, 0.75] },
    reviewList: [
      ['Fatima H.', 5, 'Same-day appointment and a fair price.'],
      ['Yusuf R.', 4, 'Quick, but the waiting area is small.'],
      ['Mohamed S.', 4, 'Good value for oil change.'],
    ],
  },
  {
    id: 'g3', name: 'Euro Precision Workshop', area: 'Sitra', rating: 4.8, reviews: 64, verified: true, featured: false,
    specialties: ['BMW', 'Mercedes-Benz', 'Audi', 'Volkswagen', 'Porsche', 'Land Rover', 'Volvo', 'Peugeot', 'Renault'], since: 2009, open: 'Sun–Thu 7:30–17:30', waitDays: 3,
    about: 'Independent specialist for European cars with dealer-level diagnostic equipment.',
    warranty: '6 months', prices: { oil: [25, 1], service: [95, 5], brakes: [55, 2.5], ac: [60, 3], battery: [65, 0.5], tyres: [220, 1.5], diagnosis: [15, 1] },
    reviewList: [
      ['Ahmed J.', 5, 'Much cheaper than the dealer with the same quality.'],
      ['Noor B.', 5, 'Explained every part they changed.'],
      ['Khalid T.', 4, 'Excellent work, but you need to book days ahead.'],
    ],
  },
  {
    id: 'g4', name: 'Desert Star Auto Repair', area: 'Hamad Town', rating: 4.1, reviews: 152, verified: false, featured: false,
    specialties: ['Ford', 'Chevrolet', 'GMC', 'Toyota', 'Cadillac', 'Dodge', 'Jeep', 'Isuzu'], since: 2005, open: 'Sat–Thu 7:00–21:00', waitDays: 1,
    about: 'Large workshop for American cars and 4x4s, with long opening hours.',
    warranty: '1 month', prices: { oil: [11, 1], service: [42, 4], brakes: [26, 2], ac: [32, 3], battery: [30, 0.5], tyres: [115, 1.5], diagnosis: [7, 1] },
    reviewList: [
      ['Jassim A.', 4, 'Open late, which helps after work.'],
      ['Reem D.', 4, 'Good price on tyres.'],
      ['Hasan M.', 3, 'Took a day longer than promised.'],
    ],
  },
  {
    id: 'g5', name: 'QuickLane Car Centre', area: 'Riffa', rating: 4.5, reviews: 97, verified: true, featured: true,
    specialties: ['Honda', 'Toyota', 'Nissan', 'Hyundai'], since: 2018, open: 'Daily 8:00–20:00', waitDays: 0,
    about: 'Modern quick-service centre for oil, tyres, batteries and A/C. Pick-up and drop-off available.',
    warranty: '2 months', prices: { oil: [13, 0.5], service: [48, 3], brakes: [27, 1.5], ac: [33, 2], battery: [31, 0.5], tyres: [118, 1], diagnosis: [9, 0.5] },
    reviewList: [
      ['Zainab A.', 5, 'Fast and clean. They picked up my car from home.'],
      ['Omar F.', 4, 'Slightly expensive but very quick.'],
      ['Layla S.', 5, 'Friendly staff and clear invoice.'],
    ],
  },
];
