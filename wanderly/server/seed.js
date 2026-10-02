/* Run with: npm run seed   (wipes and refills the database with demo data) */
require('dotenv').config();
const mongoose = require('mongoose');
const connectDB = require('./config/db');
const User = require('./models/User');
const Destination = require('./models/Destination');
const Review = require('./models/Review');
const Booking = require('./models/Booking');
const Itinerary = require('./models/Itinerary');
const { analyze } = require('./utils/sentiment');

const D = (name, country, region, category, tagline, description, highlights, tags, bestSeason, pricePerDay, suggestedDays, featured = false, lat, lng) =>
  ({ name, country, region, category, tagline, description, highlights, tags, bestSeason, pricePerDay, suggestedDays, featured, lat, lng });

const destinations = [
  D('Goa', 'India', 'Konkan Coast', 'beach', 'Sun, sand and Portuguese-era charm', 'Palm-lined beaches, lively night markets and quiet fishing villages sit side by side. Old Goa adds baroque churches and heritage cafes to the mix.', ['Palolem and Agonda beaches', 'Old Goa churches', 'Fontainhas Latin Quarter', 'Dudhsagar Falls day trip'], ['beach', 'nightlife', 'seafood', 'relax', 'water sports', 'cafes'], 'November to February', 4200, 4, true, 15.4909, 73.8278),
  D('Jaipur', 'India', 'Rajasthan', 'heritage', 'The Pink City of palaces and bazaars', 'Forts, palaces and colourful bazaars make Jaipur the anchor of Rajasthan travel. Craft shopping and royal cuisine round out the visit.', ['Amber Fort at sunrise', 'City Palace and Hawa Mahal', 'Johari Bazaar shopping', 'Chokhi Dhani cultural dinner'], ['heritage', 'history', 'palaces', 'culture', 'shopping', 'food'], 'October to March', 3800, 3, true, 26.9124, 75.7873),
  D('Manali', 'India', 'Himachal Pradesh', 'mountain', 'Snow peaks, pine valleys and river rafting', 'A Himalayan hill station with apple orchards, cafes and easy access to snow points. Great for families, couples and first-time mountain travellers.', ['Solang Valley activities', 'Hadimba Temple', 'Old Manali cafes', 'Rohtang Pass snow views'], ['mountain', 'snow', 'trekking', 'couples', 'family', 'adventure'], 'March to June, December to January', 3600, 4, true, 32.2432, 77.1892),
  D('Kerala Backwaters', 'India', 'Alleppey and Kumarakom', 'wellness', 'Houseboats, Ayurveda and slow green mornings', 'Drift through palm-fringed canals on a houseboat, unwind with Ayurvedic massages and eat fresh karimeen fry in village kitchens.', ['Alleppey houseboat stay', 'Ayurvedic spa session', 'Kumarakom bird sanctuary', 'Village canoe tour'], ['wellness', 'ayurveda', 'nature', 'relax', 'houseboat', 'honeymoon', 'peaceful'], 'September to March', 5200, 4, true, 9.4981, 76.3388),
  D('Ladakh', 'India', 'Leh and Nubra', 'adventure', 'High passes, monasteries and electric blue lakes', 'A high-altitude desert of monasteries, mountain passes and the unreal blue of Pangong Lake. Ideal for road trips and motorbike journeys.', ['Pangong Tso lake', 'Nubra Valley dunes and camels', 'Thiksey Monastery', 'Khardung La road trip'], ['adventure', 'road trip', 'motorbike', 'mountain', 'monastery', 'photography', 'trekking'], 'May to September', 5800, 6, true, 34.1526, 77.5771),
  D('Varanasi', 'India', 'Uttar Pradesh', 'heritage', 'The spiritual heart of India on the Ganga', 'One of the oldest living cities. Dawn boat rides, evening aarti on the ghats and winding lanes full of silk, sweets and temples.', ['Ganga aarti at Dashashwamedh Ghat', 'Sunrise boat ride', 'Sarnath', 'Kashi Vishwanath corridor'], ['spiritual', 'heritage', 'culture', 'history', 'temples', 'photography', 'food'], 'October to March', 2800, 3, false, 25.3176, 82.9739),
  D('Andaman Islands', 'India', 'Havelock and Neil', 'beach', 'Crystal water, coral reefs and white sand', 'Turquoise lagoons and some of the best diving and snorkelling in the country. Radhanagar beach regularly ranks among Asia\'s finest.', ['Radhanagar Beach', 'Scuba diving at Havelock', 'Neil Island sunsets', 'Ross Island ruins'], ['beach', 'diving', 'snorkelling', 'honeymoon', 'islands', 'water sports', 'relax'], 'October to May', 6500, 5, true, 11.7401, 92.6586),
  D('Rishikesh', 'India', 'Uttarakhand', 'adventure', 'Yoga capital with white-water rapids', 'Where the Ganga leaves the Himalayas: rafting, bungee jumping and sunrise yoga share the same riverbanks.', ['White-water rafting', 'Yoga and meditation retreat', 'Laxman Jhula and Beatles Ashram', 'Triveni Ghat aarti'], ['adventure', 'yoga', 'wellness', 'rafting', 'spiritual', 'backpackers', 'river'], 'September to November, February to May', 3000, 3, false, 30.0869, 78.2676),
  D('Udaipur', 'India', 'Rajasthan', 'heritage', 'City of lakes and romantic palaces', 'Shimmering lakes surround marble palaces and rooftop restaurants. Considered one of the most romantic cities in the country.', ['City Palace complex', 'Lake Pichola boat ride', 'Rooftop dinners', 'Sajjangarh sunset'], ['heritage', 'romantic', 'lakes', 'palaces', 'honeymoon', 'culture', 'couples'], 'September to March', 4500, 3, false, 24.5854, 73.7125),
  D('Darjeeling', 'India', 'West Bengal', 'mountain', 'Tea gardens and a sunrise over Kanchenjunga', 'A colonial hill station with toy-train rides, tea estates and early-morning views of the third highest peak in the world.', ['Tiger Hill sunrise', 'Darjeeling Himalayan Railway', 'Happy Valley tea estate', 'Batasia Loop'], ['mountain', 'tea', 'train', 'nature', 'peaceful', 'photography', 'family'], 'March to May, October to November', 3200, 4, false, 27.036, 88.2627),
  D('Jim Corbett', 'India', 'Uttarakhand', 'wildlife', 'Tiger country along the Ramganga', 'India\'s oldest national park offers jeep safaris through sal forests and grasslands, with real chances to see tigers, elephants and rich birdlife.', ['Dhikala jeep safari', 'Corbett Falls', 'Garjia temple', 'Birdwatching at Sitabani'], ['wildlife', 'safari', 'tiger', 'nature', 'birdwatching', 'family', 'forest'], 'November to June', 4800, 3, false, 29.5300, 78.7747),
  D('Bali', 'Indonesia', 'Ubud and Seminyak', 'wellness', 'Rice terraces, temples and surf beaches', 'A blend of lush rice paddies, sea temples and a thriving wellness scene. Choose between Ubud for culture and Canggu for surf and cafes.', ['Tegallalang rice terraces', 'Uluwatu temple sunset', 'Ubud monkey forest', 'Surf lessons at Canggu'], ['wellness', 'beach', 'yoga', 'surf', 'temples', 'honeymoon', 'international', 'cafes'], 'April to October', 9500, 6, true, -8.4095, 115.1889),
  D('Kyoto', 'Japan', 'Kansai', 'heritage', 'Temples, tea houses and cherry blossoms', 'Japan\'s old capital keeps its geisha districts, wooden machiya streets and over a thousand temples. Spring and autumn colours are unforgettable.', ['Fushimi Inari gates', 'Arashiyama bamboo grove', 'Kinkaku-ji', 'Gion evening walk'], ['heritage', 'culture', 'temples', 'international', 'photography', 'food', 'history'], 'March to May, October to November', 14000, 5, false, 35.0116, 135.7681),
  D('Santorini', 'Greece', 'Cyclades', 'beach', 'Whitewashed cliffs above a volcanic caldera', 'Blue-domed churches, sunset terraces and black-sand beaches. A classic honeymoon island with excellent local wine.', ['Oia sunset', 'Caldera boat tour', 'Red Beach and Perissa', 'Wine tasting at Santo'], ['beach', 'romantic', 'honeymoon', 'international', 'islands', 'wine', 'couples', 'luxury'], 'April to October', 16000, 5, false, 36.3932, 25.4615),
];

const reviewPool = [
  ['Absolutely stunning, we loved every minute and the people were so friendly.', 5],
  ['Beautiful place and totally worth it. Would recommend to anyone.', 5],
  ['Great experience overall, but it was crowded and a bit overpriced in peak season.', 4],
  ['Nice and peaceful. Food was delicious and the stay was comfortable.', 4],
  ['Decent trip. Not as magical as expected and some spots were dirty.', 3],
  ['Disappointing. Too touristy, noisy and not worth the money.', 2],
];

(async () => {
  await connectDB();
  await Promise.all([User.deleteMany(), Destination.deleteMany(), Review.deleteMany(), Booking.deleteMany(), Itinerary.deleteMany()]);

  const admin = await User.create({ name: 'Admin', email: 'admin@wanderly.com', password: 'admin123', role: 'admin' });
  const demo = await User.create({ name: 'Demo Traveller', email: 'demo@wanderly.com', password: 'demo123', interests: ['beach', 'honeymoon', 'food'] });
  const extra = await User.create([
    { name: 'Aarav Mehta', email: 'aarav@example.com', password: 'pass123', interests: ['adventure', 'mountain'] },
    { name: 'Sneha Iyer', email: 'sneha@example.com', password: 'pass123', interests: ['heritage', 'culture'] },
    { name: 'Rohan Das', email: 'rohan@example.com', password: 'pass123', interests: ['wildlife', 'photography'] },
  ]);
  const users = [demo, ...extra];

  const created = await Destination.insertMany(destinations);

  // Reviews with automatic sentiment + rating aggregation
  let i = 0;
  for (const dest of created) {
    const n = 2 + (i % 3);
    let sum = 0;
    for (let k = 0; k < n; k++) {
      const [comment, rating] = reviewPool[(i + k * 2) % reviewPool.length];
      sum += rating;
      await Review.create({ user: users[k % users.length]._id, destination: dest._id, rating, comment, sentiment: analyze(comment) });
    }
    await Destination.findByIdAndUpdate(dest._id, { rating: Number((sum / n).toFixed(1)), reviewCount: n });
    i++;
  }

  // Some bookings for the admin dashboard
  const future = (d) => new Date(Date.now() + d * 86400000);
  for (let b = 0; b < 12; b++) {
    const dest = created[(b * 5) % created.length];
    const nights = 2 + (b % 4);
    const travelers = 1 + (b % 3);
    await Booking.create({ user: users[b % users.length]._id, destination: dest._id, startDate: future(10 + b * 7), nights, travelers, totalPrice: dest.pricePerDay * nights * travelers, status: b % 6 === 5 ? 'cancelled' : 'confirmed' });
  }

  console.log(`Seeded ${created.length} destinations, ${users.length + 1} users.`);
  console.log('Admin login: admin@wanderly.com / admin123');
  console.log('User login:  demo@wanderly.com / demo123');
  await mongoose.disconnect();
})().catch((e) => { console.error(e); process.exit(1); });
