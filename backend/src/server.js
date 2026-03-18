import express from 'express';
import cors from 'cors';
import morgan from 'morgan';
import {
  addTransaction,
  contributeToChama,
  createBooking,
  createUser,
  getAdminBookings,
  getAdminSummary,
  getAdminTransactions,
  getAdminUsers,
  getBookings,
  getChamaGroups,
  getListingById,
  getListings,
  getTransactions,
  getUserById,
  getUserByPhone,
  markUserRegistrationPaid,
} from './data/database.js';
import { makeReference } from './utils/reference.js';

const app = express();
const port = process.env.PORT || 4000;

function extractUserFromAuthHeader(authorizationHeader) {
  if (!authorizationHeader || !authorizationHeader.startsWith('Bearer ')) {
    return null;
  }

  const token = authorizationHeader.slice(7);
  const match = token.match(/^demo-token-(\d+)$/);
  if (!match) {
    return null;
  }

  const userId = Number(match[1]);
  return getUserById(userId);
}

function requireAuth(req, res, next) {
  const user = extractUserFromAuthHeader(req.headers.authorization);
  if (!user) {
    return res.status(401).json({ message: 'Unauthorized. Provide a valid bearer token.' });
  }

  req.authUser = user;
  return next();
}

function requireAdmin(req, res, next) {
  if (req.authUser?.role !== 'admin') {
    return res.status(403).json({ message: 'Forbidden. Admin access required.' });
  }

  return next();
}

app.use(cors());
app.use(express.json());
app.use(morgan('dev'));

app.get('/health', (_, res) => {
  res.json({ ok: true, service: 'seedshare-backend', timestamp: new Date().toISOString() });
});

app.post('/api/auth/register', (req, res) => {
  const { fullName, phone, county } = req.body;
  if (!fullName || !phone) {
    return res.status(400).json({ message: 'fullName and phone are required' });
  }

  if (getUserByPhone(phone)) {
    return res.status(409).json({ message: 'User with this phone already exists' });
  }

  const user = createUser({ fullName, phone, county });
  return res.status(201).json({ user, token: `demo-token-${user.id}` });
});

app.post('/api/auth/login', (req, res) => {
  const { phone } = req.body;
  const user = getUserByPhone(phone);
  if (!user) {
    return res.status(404).json({ message: 'User not found' });
  }
  return res.json({ user, token: `demo-token-${user.id}` });
});

app.get('/api/listings', (req, res) => {
  const { category } = req.query;
  return res.json({ data: getListings(category) });
});

app.get('/api/listings/:id', (req, res) => {
  const listing = getListingById(Number(req.params.id));
  if (!listing) {
    return res.status(404).json({ message: 'Listing not found' });
  }
  return res.json({ data: listing });
});

app.post('/api/bookings', (req, res) => {
  const { listingId, days = 1, phone = '254722000000', collectionDate } = req.body;
  const listing = getListingById(Number(listingId));
  if (!listing) {
    return res.status(404).json({ message: 'Listing not found' });
  }

  const subtotal = listing.price * Number(days);
  const commission = Math.round(subtotal * 0.05);
  const total = subtotal + commission;
  const bookingPayload = {
    reference: makeReference('SS'),
    listingId: listing.id,
    listingName: listing.name,
    owner: listing.owner,
    days: Number(days),
    subtotal,
    commission,
    total,
    phone,
    collectionDate: collectionDate || null,
    status: 'awaiting_payment',
    createdAt: new Date().toISOString(),
  };

  const booking = createBooking(bookingPayload);
  addTransaction({
    reference: booking.reference,
    type: 'booking_fee',
    amount: total,
    status: 'pending',
    method: 'mpesa',
    createdAt: booking.createdAt,
  });

  return res.status(201).json({
    message: 'Booking created. M-Pesa prompt initiated.',
    data: booking,
  });
});

app.get('/api/bookings', (_, res) => {
  res.json({ data: getBookings() });
});

app.get('/api/chamas', (_, res) => {
  res.json({ data: getChamaGroups() });
});

app.post('/api/chamas/:id/contribute', (req, res) => {
  const groupId = Number(req.params.id);
  const group = getChamaGroups().find((item) => item.id === groupId);
  if (!group) {
    return res.status(404).json({ message: 'Chama group not found' });
  }

  const amount = Number(req.body.amount || 0);
  if (amount <= 0) {
    return res.status(400).json({ message: 'amount must be greater than 0' });
  }

  const updatedGroup = contributeToChama(groupId, amount);

  const transaction = addTransaction({
    reference: makeReference('CHAMA'),
    type: 'chama_contribution',
    amount,
    status: 'completed',
    method: 'mpesa',
    createdAt: new Date().toISOString(),
  });

  return res.json({ message: 'Contribution received', data: { group: updatedGroup, transaction } });
});

app.post('/api/loans/request', (req, res) => {
  const { amount = 0 } = req.body;
  const loanAmount = Number(amount);

  if (loanAmount <= 0) {
    return res.status(400).json({ message: 'amount must be greater than 0' });
  }

  const approved = loanAmount <= 5000;
  return res.json({
    data: {
      requestedAmount: loanAmount,
      approved,
      maxEligible: 5000,
      interestPerAnnum: 8,
      maxTermDays: 30,
      message: approved ? 'Loan pre-approved' : 'Requested amount exceeds eligibility',
    },
  });
});

app.post('/api/payments/registration', (req, res) => {
  const { userId = 1 } = req.body;
  const user = getUserById(Number(userId));
  if (!user) {
    return res.status(404).json({ message: 'User not found' });
  }

  const updatedUser = markUserRegistrationPaid(Number(userId));
  const paymentRef = makeReference('REG');
  addTransaction({
    reference: paymentRef,
    type: 'registration_fee',
    amount: 100,
    status: 'completed',
    method: 'mpesa',
    createdAt: new Date().toISOString(),
  });

  return res.json({
    message: 'Registration payment confirmed',
    data: {
      user: updatedUser,
      amount: 100,
      currency: 'KES',
      reference: paymentRef,
    },
  });
});

app.get('/api/ussd/step/:step', (req, res) => {
  const prompts = [
    'Welcome to SeedShare\n1. Browse Listings\n2. My Bookings\n3. Chama\n4. Pay Registration (KES 100)\n0. Exit',
    'Listings\n1. Seeds\n2. Tools\n3. Near Me\n0. Back',
    'Seeds Available:\n1. Maize Seeds - KES 350/kg\n2. Bean Seeds - KES 280/kg\n3. Sunflower - KES 180/kg\n0. Back',
    'Maize Seeds (Grace Wanjiku)\nEldoret | KES 350/kg\n1. Book Now\n2. Call Owner\n0. Back',
    'Booking Confirmed!\nRef: SS-20250312-4821\nM-Pesa prompt sent to\n0722 *** ***\n\nPress 0 to exit',
  ];
  const index = Number(req.params.step);
  const prompt = Number.isNaN(index) ? prompts[0] : prompts[Math.max(0, Math.min(index, prompts.length - 1))];
  return res.json({ data: { step: index, prompt } });
});

app.get('/api/transactions', (_, res) => {
  res.json({ data: getTransactions() });
});

app.get('/api/admin/summary', requireAuth, requireAdmin, (_, res) => {
  res.json({ data: getAdminSummary() });
});

app.get('/api/admin/users', requireAuth, requireAdmin, (_, res) => {
  res.json({ data: getAdminUsers() });
});

app.get('/api/admin/bookings', requireAuth, requireAdmin, (_, res) => {
  res.json({ data: getAdminBookings() });
});

app.get('/api/admin/transactions', requireAuth, requireAdmin, (_, res) => {
  res.json({ data: getAdminTransactions() });
});

app.use((_, res) => {
  res.status(404).json({ message: 'Endpoint not found' });
});

app.listen(port, () => {
  console.log(`SeedShare backend listening on http://localhost:${port}`);
});
