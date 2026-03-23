import express from 'express';
import cors from 'cors';
import morgan from 'morgan';
import {
  addTransaction,
  createBookingMessage,
  createListingReview,
  contributeToChama,
  createListing,
  createBooking,
  createUser,
  getAdminBookings,
  getAdminSummary,
  getAdminTransactions,
  getAdminUsers,
  getAdminListings,
  moderateListingStatus,
  updateUserByAdmin,
  removeUserByAdmin,
  createDispute,
  getDisputes,
  resolveDispute,
  getSystemSettings,
  updateSystemSetting,
  getBookingById,
  getBookingMessages,
  getBookingsForUser,
  getBookings,
  getChamaGroups,
  getListingById,
  getFarmerEarnings,
  getFarmerListingReviews,
  getListingReviews,
  getListingsByOwner,
  getListings,
  getReviewByBookingId,
  getReviewsByReviewerUser,
  searchListings,
  getTransactions,
  getUserById,
  getUserVerificationStatus,
  getUserByPhone,
  getUserByCredentials,
  getUserByIdentifierAndPassword,
  getUserByUsername,
  markBookingPaid,
  markUserVerified,
  markUserRegistrationPaid,
  updateBookingDepositStatus,
  updateBookingStatus,
  updateUserProfile,
  updateUserCredentialsByPhone,
  checkBookingConflict,
  getListingAvailability,
  processLateReturn,
  recordReturnLocation,
  awardOnTimeReturnPoints,
  awardGoodReviewPoints,
  getReputationProfile,
  updateListingByOwner,
  deleteListingByOwner,
  db,
} from './data/database.js';
import { makeReference } from './utils/reference.js';
import { SMSNotificationService } from './services/SMSNotificationService.js';
import { SmartMatchingService } from './services/SmartMatchingService.js';
import { LocationMatchingEngine } from './services/LocationMatchingEngine.js';
import { SeasonalSeedRecommender } from './services/SeasonalSeedRecommender.js';
import { DemandPredictionEngine } from './services/DemandPredictionEngine.js';
import { CommunityLogisticsService } from './services/CommunityLogisticsService.js';

const app = express();
const port = process.env.PORT || 4000;

function normalizePhone(phone) {
  const raw = String(phone || '').trim();
  if (!raw) return '';

  if (!/^\+?[0-9\s()-]+$/.test(raw)) {
    return '';
  }

  const digits = raw.replace(/\D/g, '');
  if (!digits || digits.length < 9) return '';

  if (digits.startsWith('254') && digits.length === 12) {
    return digits;
  }

  if (digits.startsWith('0') && digits.length === 10) {
    return `254${digits.slice(1)}`;
  }

  if (digits.length === 9 && digits.startsWith('7')) {
    return `254${digits}`;
  }

  return '';
}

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

  if (['suspended', 'removed'].includes(String(user.userStatus || 'active'))) {
    return res.status(403).json({ message: 'Account is restricted. Contact admin support.' });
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

function requireOneOfRoles(roles) {
  return (req, res, next) => {
    if (!roles.includes(req.authUser?.role)) {
      return res.status(403).json({ message: `Forbidden. Requires one of: ${roles.join(', ')}` });
    }
    return next();
  };
}

function parseOptionalBoolean(input) {
  if (input === undefined) return undefined;
  if (typeof input === 'boolean') return input;
  const normalized = String(input).trim().toLowerCase();
  if (['1', 'true', 'yes'].includes(normalized)) return true;
  if (['0', 'false', 'no'].includes(normalized)) return false;
  return undefined;
}

function canAccessBooking(booking, authUser) {
  if (!booking || !authUser) return false;
  if (authUser.role === 'admin') return true;

  const userId = Number(authUser.id);
  return Number(booking.seekerUserId) === userId || Number(booking.ownerUserId) === userId;
}

function buildBorrowingAgreementText({ listing, days, total, securityDeposit, collectionDate }) {
  return [
    'BORROWING AGREEMENT (v1)',
    `Listing: ${listing.name}`,
    `Owner: ${listing.owner}`,
    `Duration: ${days} day(s)`,
    `Collection Date: ${collectionDate || 'Not provided'}`,
    `Total Amount: KES ${total}`,
    `Security Deposit: KES ${securityDeposit}`,
    'Borrower agrees to return the item in received condition, excluding normal wear.',
    'Any proven damage, theft, or non-return may result in deposit deduction.',
    'Late returns may incur penalties according to platform policy.',
  ].join('\n');
}

app.use(cors());
app.use(express.json());
app.use(morgan('dev'));

app.get('/health', (_, res) => {
  res.json({ ok: true, service: 'seedshare-backend', timestamp: new Date().toISOString() });
});

app.post('/api/auth/register', (req, res) => {
  const { fullName, phone, username, password, county, role } = req.body;
  const normalizedUsername = String(username || '').trim().toLowerCase();
  const normalizedPhone = normalizePhone(phone);

  if (!fullName || !normalizedPhone || !normalizedUsername || !password) {
    return res.status(400).json({ message: 'fullName, phone, username and password are required' });
  }

  if (getUserByUsername(normalizedUsername)) {
    return res.status(409).json({ message: 'Username already exists' });
  }

  try {
    const user = createUser({ fullName, phone: normalizedPhone, username: normalizedUsername, password, county, role });
    return res.status(201).json({ user, token: `demo-token-${user.id}` });
  } catch (error) {
    if (String(error?.message || '').includes('UNIQUE constraint failed: users.phone')) {
      return res.status(409).json({ message: 'Phone number already exists' });
    }
    return res.status(500).json({ message: 'Failed to register user' });
  }
});

app.post('/api/auth/login', (req, res) => {
  const { username, password, phone } = req.body;
  const identifier = String(username || phone || '').trim();
  const normalizedPhone = normalizePhone(identifier);
  if (!identifier || !password) {
    return res.status(400).json({ message: 'username/phone and password are required' });
  }

  const normalizedIdentifier = normalizedPhone || identifier.toLowerCase();
  const user = getUserByIdentifierAndPassword(normalizedIdentifier, password)
    || getUserByCredentials(normalizedIdentifier, password);

  if (!user) {
    return res.status(401).json({ message: 'Invalid username or password' });
  }
  return res.json({ user, token: `demo-token-${user.id}` });
});

app.post('/api/auth/claim-account', (req, res) => {
  const { phone, fullName, username, password } = req.body;
  const rawPhone = String(phone || '').trim();
  const normalizedPhone = normalizePhone(phone);
  const normalizedUsername = String(username || '').trim().toLowerCase();
  const normalizedPassword = String(password || '').trim();
  const normalizedFullName = String(fullName || '').trim().toLowerCase();

  if ((!normalizedPhone && !rawPhone) || !normalizedUsername || !normalizedPassword) {
    return res.status(400).json({ message: 'phone, username and password are required' });
  }

  const existingUser = getUserByPhone(normalizedPhone || rawPhone);
  if (!existingUser) {
    return res.status(404).json({ message: 'Account not found for this phone number' });
  }

  if (normalizedFullName && String(existingUser.fullName || '').trim().toLowerCase() !== normalizedFullName) {
    return res.status(400).json({ message: 'Full name does not match this account' });
  }

  const usernameOwner = getUserByUsername(normalizedUsername);
  if (usernameOwner && usernameOwner.id !== existingUser.id) {
    return res.status(409).json({ message: 'Username already exists' });
  }

  const updatedUser = updateUserCredentialsByPhone({
    phone: normalizedPhone || rawPhone,
    username: normalizedUsername,
    password: normalizedPassword,
  });

  if (!updatedUser) {
    return res.status(500).json({ message: 'Could not update credentials' });
  }

  return res.json({
    message: 'Credentials updated successfully. You can now log in with your own credentials.',
    user: updatedUser,
    token: `demo-token-${updatedUser.id}`,
  });
});

app.get('/api/verification/status', requireAuth, (req, res) => {
  const status = getUserVerificationStatus(req.authUser.id);
  if (!status) {
    return res.status(404).json({ message: 'User not found' });
  }

  return res.json({ data: status });
});

app.post('/api/verification/request', requireAuth, (req, res) => {
  const channel = String(req.body?.channel || 'phone').trim().toLowerCase();
  if (!['phone', 'email'].includes(channel)) {
    return res.status(400).json({ message: 'channel must be phone or email' });
  }

  return res.json({
    message: `Verification code sent to ${channel}.`,
    data: {
      channel,
      demoCode: '123456',
    },
  });
});

app.post('/api/verification/confirm', requireAuth, (req, res) => {
  const channel = String(req.body?.channel || '').trim().toLowerCase();
  const code = String(req.body?.code || '').trim();
  const email = String(req.body?.email || '').trim();

  if (!['phone', 'email'].includes(channel)) {
    return res.status(400).json({ message: 'channel must be phone or email' });
  }

  if (code !== '123456') {
    return res.status(400).json({ message: 'Invalid verification code' });
  }

  if (channel === 'email' && !email) {
    return res.status(400).json({ message: 'email is required for email verification' });
  }

  const updatedUser = markUserVerified(req.authUser.id, { channel, email });
  if (!updatedUser) {
    return res.status(404).json({ message: 'User not found' });
  }

  return res.json({ message: `${channel} verification successful`, data: updatedUser });
});

app.get('/api/listings', (req, res) => {
  const {
    category,
    county,
    mode,
    q,
    minPrice,
    maxPrice,
    available,
    status,
  } = req.query;

  if (county || mode || q || minPrice !== undefined || maxPrice !== undefined || available !== undefined || status) {
    const data = searchListings({
      category,
      county,
      mode,
      q,
      minPrice,
      maxPrice,
      available: parseOptionalBoolean(available),
      status: status || 'active',
    });
    return res.json({ data });
  }

  return res.json({
    data: searchListings({
      category,
      status: 'active',
    }),
  });
});

app.post('/api/listings', requireAuth, requireOneOfRoles(['farmer', 'admin']), (req, res) => {
  const {
    name,
    location,
    county,
    price,
    unit,
    category,
    mode,
    available = true,
    image,
    description,
    quantity,
    status,
  } = req.body;

  if (!name || !location || !price || !unit || !category) {
    return res.status(400).json({ message: 'name, location, price, unit and category are required' });
  }

  const listing = createListing({
    name: String(name).trim(),
    owner: req.authUser.fullName,
    ownerUserId: req.authUser.id,
    location: String(location).trim(),
    county: String(county || req.authUser.county || '').trim(),
    price: Number(price),
    unit: String(unit).trim(),
    category: String(category).trim(),
    mode: mode ? String(mode).trim() : undefined,
    available: parseOptionalBoolean(available) ?? true,
    image: image ? String(image).trim() : null,
    description: description ? String(description).trim() : '',
    quantity: Number(quantity || 1),
    status: status
      ? String(status).trim()
      : (req.authUser.role === 'admin' ? 'active' : 'pending'),
  });

  return res.status(201).json({
    message: req.authUser.role === 'admin' ? 'Listing created' : 'Listing submitted for admin approval',
    data: listing,
  });
});

app.get('/api/listings/mine', requireAuth, requireOneOfRoles(['farmer', 'admin']), (req, res) => {
  if (req.authUser.role === 'admin') {
    return res.json({ data: getListings() });
  }

  return res.json({ data: getListingsByOwner(req.authUser.id) });
});

app.get('/api/listings/:id', (req, res) => {
  const listing = getListingById(Number(req.params.id));
  if (!listing) {
    return res.status(404).json({ message: 'Listing not found' });
  }
  return res.json({ data: listing });
});

app.patch('/api/listings/:id', requireAuth, requireOneOfRoles(['farmer', 'admin']), (req, res) => {
  const listingId = Number(req.params.id);
  if (!listingId) {
    return res.status(400).json({ message: 'Valid listing id is required.' });
  }

  const updated = updateListingByOwner({
    listingId,
    ownerUserId: req.authUser.id,
    role: req.authUser.role,
    updates: req.body || {},
  });

  if (!updated) {
    return res.status(404).json({ message: 'Listing not found or forbidden.' });
  }

  return res.json({ message: 'Listing updated', data: updated });
});

app.delete('/api/listings/:id', requireAuth, requireOneOfRoles(['farmer', 'admin']), (req, res) => {
  const listingId = Number(req.params.id);
  if (!listingId) {
    return res.status(400).json({ message: 'Valid listing id is required.' });
  }

  const deleted = deleteListingByOwner({
    listingId,
    ownerUserId: req.authUser.id,
    role: req.authUser.role,
  });

  if (!deleted) {
    return res.status(404).json({ message: 'Listing not found or forbidden.' });
  }

  return res.json({ message: 'Listing deleted', data: deleted });
});

app.post('/api/bookings', (req, res) => {
  const {
    listingId,
    days = 1,
    phone = '254722000000',
    collectionDate,
    startDate,
    endDate,
    agreementAccepted,
  } = req.body;
  const listing = getListingById(Number(listingId));
  if (!listing) {
    return res.status(404).json({ message: 'Listing not found' });
  }

  if (!agreementAccepted) {
    return res.status(400).json({ message: 'You must accept the borrowing agreement to continue.' });
  }

  let finalStartDate = startDate;
  let finalEndDate = endDate;

  if (startDate && !endDate) {
    const start = new Date(startDate);
    const end = new Date(start.getTime() + Number(days) * 24 * 60 * 60 * 1000);
    finalEndDate = end.toISOString().split('T')[0];
  }

  if (startDate && finalEndDate) {
    const hasConflict = checkBookingConflict({
      listingId: Number(listingId),
      startDate: finalStartDate,
      endDate: finalEndDate
    });

    if (hasConflict) {
      return res.status(409).json({ message: 'This item is already booked for the selected dates. Please choose different dates.' });
    }
  }

  const subtotal = listing.price * Number(days);
  const commission = Math.round(subtotal * 0.05);
  const total = subtotal + commission;
  const securityDeposit = Math.max(100, Math.round(total * 0.2));
  const agreementVersion = 'v1';
  const agreementText = buildBorrowingAgreementText({
    listing,
    days: Number(days),
    total,
    securityDeposit,
    collectionDate,
  });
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
    collectionDate: collectionDate || finalStartDate || null,
    startDate: finalStartDate || null,
    endDate: finalEndDate || null,
    returnDate: null,
    returnedAt: null,
    returnLocation: null,
    penaltyDays: 0,
    penaltyAmount: 0,
    status: 'pending_owner_approval',
    createdAt: new Date().toISOString(),
    seekerUserId: req.body.userId ? Number(req.body.userId) : null,
    ownerUserId: listing.ownerUserId || null,
    decisionNote: '',
    approvedAt: null,
    updatedAt: new Date().toISOString(),
    paymentStatus: 'unpaid',
    paidAt: null,
    securityDeposit,
    depositStatus: 'pending_hold',
    agreementAccepted: 1,
    agreementAcceptedAt: new Date().toISOString(),
    agreementVersion,
    agreementText,
  };

  const booking = createBooking(bookingPayload);
  return res.status(201).json({
    message: 'Booking request created. Awaiting owner approval.',
    data: booking,
  });
});

app.get('/api/bookings/:id/agreement', requireAuth, (req, res) => {
  const bookingId = Number(req.params.id);
  const booking = getBookingById(bookingId);
  if (!booking) {
    return res.status(404).json({ message: 'Booking not found' });
  }

  if (booking.status === 'returned') {
    return res.status(409).json({ message: 'Return already processed for this booking.' });
  }

  const normalizedReturnedAt = new Date(returnedAt);
  if (Number.isNaN(normalizedReturnedAt.getTime())) {
    return res.status(400).json({ message: 'returnedAt must be a valid ISO date.' });
  }

  if (!canAccessBooking(booking, req.authUser)) {
    return res.status(403).json({ message: 'Forbidden. You are not part of this booking.' });
  }

  return res.json({
    data: {
      bookingId: booking.id,
      agreementVersion: booking.agreementVersion,
      agreementAccepted: Boolean(Number(booking.agreementAccepted || 0)),
      agreementAcceptedAt: booking.agreementAcceptedAt,
      agreementText: booking.agreementText,
      securityDeposit: Number(booking.securityDeposit || 0),
      depositStatus: booking.depositStatus,
    },
  });
});

app.get('/api/bookings/mine', requireAuth, (req, res) => {
  const data = getBookingsForUser({ userId: req.authUser.id, role: req.authUser.role });
  return res.json({ data });
});

app.patch('/api/bookings/:id/status', requireAuth, requireOneOfRoles(['farmer', 'admin']), (req, res) => {
  const bookingId = Number(req.params.id);
  const normalizedStatus = String(req.body.status || '').trim().toLowerCase();
  const decisionNote = String(req.body.decisionNote || '').trim();

  if (!['approved', 'rejected'].includes(normalizedStatus)) {
    return res.status(400).json({ message: 'status must be approved or rejected' });
  }

  const current = getBookings().find((item) => Number(item.id) === bookingId);
  if (!current) {
    return res.status(404).json({ message: 'Booking not found' });
  }

  if (req.authUser.role !== 'admin' && Number(current.ownerUserId) !== Number(req.authUser.id)) {
    return res.status(403).json({ message: 'Forbidden. You can only decide your own listing bookings.' });
  }

  const updated = updateBookingStatus({
    bookingId,
    status: normalizedStatus,
    ownerUserId: req.authUser.role === 'admin' ? current.ownerUserId : req.authUser.id,
    decisionNote,
  });

  if (!updated) {
    return res.status(400).json({ message: 'Could not update booking status' });
  }

  if (normalizedStatus === 'approved') {
    addTransaction({
      reference: updated.reference,
      type: 'booking_fee',
      amount: Number(updated.total || 0),
      status: 'pending',
      method: 'mpesa',
      createdAt: new Date().toISOString(),
    });
  }

  return res.json({ message: `Booking ${normalizedStatus}`, data: updated });
});

app.post('/api/bookings/:id/pay', requireAuth, requireOneOfRoles(['seeker', 'admin']), (req, res) => {
  const bookingId = Number(req.params.id);
  const booking = getBookingById(bookingId);

  if (!booking) {
    return res.status(404).json({ message: 'Booking not found' });
  }

  if (req.authUser.role !== 'admin' && Number(booking.seekerUserId) !== Number(req.authUser.id)) {
    return res.status(403).json({ message: 'Forbidden. You can only pay your own booking.' });
  }

  if (booking.status !== 'approved') {
    return res.status(400).json({ message: 'Booking must be approved before payment.' });
  }

  const updated = markBookingPaid({ bookingId, payerUserId: req.authUser.role === 'admin' ? booking.seekerUserId : req.authUser.id });
  if (!updated) {
    return res.status(400).json({ message: 'Could not mark booking as paid.' });
  }

  addTransaction({
    reference: updated.reference,
    type: 'booking_payment',
    amount: Number(updated.total || 0),
    status: 'completed',
    method: 'mpesa',
    createdAt: new Date().toISOString(),
  });

  return res.json({ message: 'Payment confirmed', data: updated });
});

app.post('/api/bookings/:id/deposit/release', requireAuth, requireOneOfRoles(['farmer', 'admin']), (req, res) => {
  const bookingId = Number(req.params.id);
  const booking = getBookingById(bookingId);

  if (!booking) {
    return res.status(404).json({ message: 'Booking not found' });
  }

  if (req.authUser.role !== 'admin' && Number(booking.ownerUserId) !== Number(req.authUser.id)) {
    return res.status(403).json({ message: 'Forbidden. You can only release deposit for your own booking.' });
  }

  if (booking.paymentStatus !== 'paid') {
    return res.status(400).json({ message: 'Deposit can be released only after booking payment.' });
  }

  const updated = updateBookingDepositStatus({ bookingId, status: 'released' });
  if (!updated) {
    return res.status(400).json({ message: 'Could not release deposit.' });
  }

  addTransaction({
    reference: updated.reference,
    type: 'deposit_release',
    amount: Number(updated.securityDeposit || 0),
    status: 'completed',
    method: 'wallet',
    createdAt: new Date().toISOString(),
  });

  return res.json({ message: 'Security deposit released', data: updated });
});

app.get('/api/bookings/:id/messages', requireAuth, (req, res) => {
  const bookingId = Number(req.params.id);
  const booking = getBookingById(bookingId);
  if (!booking) {
    return res.status(404).json({ message: 'Booking not found' });
  }

  if (!canAccessBooking(booking, req.authUser)) {
    return res.status(403).json({ message: 'Forbidden. You are not part of this booking thread.' });
  }

  return res.json({ data: getBookingMessages(bookingId) });
});

app.post('/api/bookings/:id/messages', requireAuth, (req, res) => {
  const bookingId = Number(req.params.id);
  const booking = getBookingById(bookingId);
  if (!booking) {
    return res.status(404).json({ message: 'Booking not found' });
  }

  if (!canAccessBooking(booking, req.authUser)) {
    return res.status(403).json({ message: 'Forbidden. You are not part of this booking thread.' });
  }

  const body = String(req.body?.body || '').trim();
  if (!body) {
    return res.status(400).json({ message: 'Message body is required' });
  }

  const senderUserId = Number(req.authUser.id);
  const receiverUserId = Number(req.body?.receiverUserId)
    || (senderUserId === Number(booking.seekerUserId) ? Number(booking.ownerUserId) : Number(booking.seekerUserId));

  const message = createBookingMessage({
    bookingId,
    senderUserId,
    receiverUserId,
    body,
  });

  return res.status(201).json({ message: 'Message sent', data: message });
});

app.get('/api/listings/:id/reviews', (req, res) => {
  const listing = getListingById(Number(req.params.id));
  if (!listing) {
    return res.status(404).json({ message: 'Listing not found' });
  }

  return res.json({ data: getListingReviews(Number(req.params.id)) });
});

app.post('/api/bookings/:id/review', requireAuth, requireOneOfRoles(['seeker', 'admin']), (req, res) => {
  const bookingId = Number(req.params.id);
  const booking = getBookingById(bookingId);

  if (!booking) {
    return res.status(404).json({ message: 'Booking not found' });
  }

  if (req.authUser.role !== 'admin' && Number(booking.seekerUserId) !== Number(req.authUser.id)) {
    return res.status(403).json({ message: 'Forbidden. You can only review your own booking.' });
  }

  if (booking.paymentStatus !== 'paid') {
    return res.status(400).json({ message: 'Booking must be paid before review.' });
  }

  if (getReviewByBookingId(bookingId)) {
    return res.status(409).json({ message: 'Review already submitted for this booking.' });
  }

  const rating = Number(req.body?.rating || 0);
  const comment = String(req.body?.comment || '').trim();
  if (!Number.isFinite(rating) || rating < 1 || rating > 5) {
    return res.status(400).json({ message: 'rating must be between 1 and 5' });
  }

  const review = createListingReview({
    bookingId,
    listingId: Number(booking.listingId),
    reviewerUserId: req.authUser.role === 'admin' ? Number(booking.seekerUserId) : Number(req.authUser.id),
    ownerUserId: booking.ownerUserId ? Number(booking.ownerUserId) : null,
    rating,
    comment,
  });

  if (!review) {
    return res.status(400).json({ message: 'Could not submit review.' });
  }

  let reputationAward = null;
  if (rating >= 4 && booking.ownerUserId) {
    const updatedOwner = awardGoodReviewPoints(Number(booking.ownerUserId), 15);
    if (updatedOwner) {
      reputationAward = {
        reason: 'good_review_received',
        points: 15,
        recipientUserId: updatedOwner.id,
        score: updatedOwner.reputationScore,
        level: updatedOwner.reputationLevel,
        benefits: updatedOwner.reputationBenefits,
      };
    }
  }

  return res.status(201).json({ message: 'Review submitted', data: review, gamification: reputationAward });
});

app.get('/api/bookings', (_, res) => {
  res.json({ data: getBookings() });
});

app.get('/api/farmer/earnings', requireAuth, requireOneOfRoles(['farmer', 'admin']), (req, res) => {
  const ownerUserId = req.authUser.role === 'admin'
    ? Number(req.query.userId || req.authUser.id)
    : Number(req.authUser.id);

  const earnings = getFarmerEarnings({ ownerUserId });
  return res.json({ data: earnings });
});

app.get('/api/farmer/messages', requireAuth, requireOneOfRoles(['farmer', 'admin']), (req, res) => {
  const ownerUserId = req.authUser.role === 'admin'
    ? Number(req.query.userId || req.authUser.id)
    : Number(req.authUser.id);

  const rows = db.prepare(`
    SELECT m.*, b.reference AS bookingReference, b.listingName, b.ownerUserId
    FROM messages m
    JOIN bookings b ON b.id = m.bookingId
    WHERE b.ownerUserId = ?
    ORDER BY datetime(m.createdAt) DESC, m.id DESC
  `).all(ownerUserId);

  return res.json({ data: rows });
});

app.get('/api/farmer/reviews', requireAuth, requireOneOfRoles(['farmer', 'admin']), (req, res) => {
  const ownerUserId = req.authUser.role === 'admin'
    ? Number(req.query.userId || req.authUser.id)
    : Number(req.authUser.id);

  const reviews = getFarmerListingReviews(ownerUserId);
  return res.json({ data: reviews });
});

app.get('/api/seeker/reviews', requireAuth, requireOneOfRoles(['seeker', 'admin']), (req, res) => {
  const reviewerUserId = req.authUser.role === 'admin'
    ? Number(req.query.userId || req.authUser.id)
    : Number(req.authUser.id);

  const reviews = getReviewsByReviewerUser(reviewerUserId);
  return res.json({ data: reviews });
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

app.get('/api/profile/me', requireAuth, (req, res) => {
  return res.json({ data: req.authUser });
});

app.get('/api/reputation/me', requireAuth, (req, res) => {
  const profile = getReputationProfile(req.authUser.id);
  if (!profile) {
    return res.status(404).json({ message: 'User not found' });
  }

  return res.json({ data: profile });
});

app.patch('/api/profile/me', requireAuth, (req, res) => {
  const {
    county,
    bio,
    farmSizeAcres,
    businessName,
    preferredCategories,
  } = req.body;

  const updated = updateUserProfile(req.authUser.id, {
    county,
    bio,
    farmSizeAcres,
    businessName,
    preferredCategories,
  });

  if (!updated) {
    return res.status(404).json({ message: 'User not found' });
  }

  return res.json({ message: 'Profile updated', data: updated });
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

app.patch('/api/admin/users/:id', requireAuth, requireAdmin, (req, res) => {
  const userId = Number(req.params.id);
  const { role, userStatus } = req.body || {};

  if (!userId) {
    return res.status(400).json({ message: 'Valid user id is required.' });
  }

  const updated = updateUserByAdmin(userId, { role, userStatus });
  if (!updated) {
    return res.status(404).json({ message: 'User not found.' });
  }

  return res.json({ message: 'User updated', data: updated });
});

app.delete('/api/admin/users/:id', requireAuth, requireAdmin, (req, res) => {
  const userId = Number(req.params.id);
  if (!userId) {
    return res.status(400).json({ message: 'Valid user id is required.' });
  }

  const removed = removeUserByAdmin(userId);
  if (!removed) {
    return res.status(404).json({ message: 'User not found.' });
  }

  return res.json({ message: 'User marked as removed', data: removed });
});

app.get('/api/admin/listings', requireAuth, requireAdmin, (_, res) => {
  res.json({ data: getAdminListings() });
});

app.patch('/api/admin/listings/:id/moderation', requireAuth, requireAdmin, (req, res) => {
  const listingId = Number(req.params.id);
  const { status } = req.body || {};

  if (!listingId || !status) {
    return res.status(400).json({ message: 'listingId and status are required.' });
  }

  const updated = moderateListingStatus({ listingId, status });
  if (!updated) {
    return res.status(404).json({ message: 'Listing not found or invalid status.' });
  }

  return res.json({ message: 'Listing moderation updated', data: updated });
});

app.get('/api/admin/bookings', requireAuth, requireAdmin, (_, res) => {
  res.json({ data: getAdminBookings() });
});

app.get('/api/admin/transactions', requireAuth, requireAdmin, (_, res) => {
  res.json({ data: getAdminTransactions() });
});

app.get('/api/admin/analytics', requireAuth, requireAdmin, (_, res) => {
  const summary = getAdminSummary();
  const listingStatusBreakdown = db.prepare(`
    SELECT status, COUNT(*) AS count
    FROM listings
    GROUP BY status
    ORDER BY count DESC
  `).all();
  const userRoleBreakdown = db.prepare(`
    SELECT role, COUNT(*) AS count
    FROM users
    GROUP BY role
    ORDER BY count DESC
  `).all();
  const userStatusBreakdown = db.prepare(`
    SELECT userStatus, COUNT(*) AS count
    FROM users
    GROUP BY userStatus
    ORDER BY count DESC
  `).all();

  return res.json({
    data: {
      summary,
      listingStatusBreakdown,
      userRoleBreakdown,
      userStatusBreakdown,
    },
  });
});

app.post('/api/disputes', requireAuth, (req, res) => {
  const {
    bookingId,
    listingId,
    againstUserId,
    category,
    description,
  } = req.body || {};

  if (!description) {
    return res.status(400).json({ message: 'description is required.' });
  }

  const dispute = createDispute({
    bookingId,
    listingId,
    raisedByUserId: req.authUser.id,
    againstUserId,
    category,
    description,
  });

  return res.status(201).json({ message: 'Dispute submitted', data: dispute });
});

app.get('/api/admin/disputes', requireAuth, requireAdmin, (req, res) => {
  const { status } = req.query;
  const disputes = getDisputes({ status });
  return res.json({ data: disputes });
});

app.patch('/api/admin/disputes/:id/resolve', requireAuth, requireAdmin, (req, res) => {
  const disputeId = Number(req.params.id);
  const { resolutionNote, status = 'resolved' } = req.body || {};

  if (!disputeId) {
    return res.status(400).json({ message: 'Valid dispute id is required.' });
  }

  const updated = resolveDispute({
    disputeId,
    resolvedByUserId: req.authUser.id,
    resolutionNote,
    status,
  });

  if (!updated) {
    return res.status(404).json({ message: 'Dispute not found.' });
  }

  return res.json({ message: 'Dispute updated', data: updated });
});

app.get('/api/admin/settings', requireAuth, requireAdmin, (_, res) => {
  return res.json({ data: getSystemSettings() });
});

app.patch('/api/admin/settings', requireAuth, requireAdmin, (req, res) => {
  const { key, value } = req.body || {};
  if (!key) {
    return res.status(400).json({ message: 'key is required.' });
  }

  const updated = updateSystemSetting({ key, value });
  return res.json({ message: 'Setting updated', data: updated });
});

app.get('/api/listings/:id/availability', (req, res) => {
  const listingId = Number(req.params.id);
  const { startDate, endDate } = req.query;

  if (!startDate || !endDate) {
    return res.status(400).json({ message: 'startDate and endDate query params are required' });
  }

  const listing = getListingById(listingId);
  if (!listing) {
    return res.status(404).json({ message: 'Listing not found' });
  }

  const availability = getListingAvailability(listingId, startDate, endDate);
  return res.json({ data: availability });
});

app.post('/api/bookings/:id/check-conflict', (req, res) => {
  const bookingId = Number(req.params.id);
  const { startDate, endDate } = req.body;

  if (!startDate || !endDate) {
    return res.status(400).json({ message: 'startDate and endDate are required' });
  }

  const booking = getBookingById(bookingId);
  if (!booking) {
    return res.status(404).json({ message: 'Booking not found' });
  }

  const hasConflict = checkBookingConflict({
    listingId: booking.listingId,
    startDate,
    endDate,
    excludeBookingId: bookingId
  });

  return res.json({ data: { hasConflict, bookingId } });
});

app.post('/api/bookings/:id/return', requireAuth, (req, res) => {
  const bookingId = Number(req.params.id);
  const { latitude, longitude, location, returnedAt } = req.body;

  if (!returnedAt) {
    return res.status(400).json({ message: 'returnedAt is required' });
  }

  const booking = getBookingById(bookingId);
  if (!booking) {
    return res.status(404).json({ message: 'Booking not found' });
  }

  if (req.authUser.role !== 'admin' && Number(booking.seekerUserId) !== Number(req.authUser.id)) {
    return res.status(403).json({ message: 'Forbidden. Only the seeker can return this booking.' });
  }

  let updated = booking;

  if (latitude && longitude) {
    updated = recordReturnLocation({ bookingId, latitude, longitude, location });
  }

  const dailyPenaltyRate = Number(booking.total || 0) / Number(booking.days || 1) * 0.5;
  updated = processLateReturn({ bookingId, returnedAt: normalizedReturnedAt.toISOString(), dailyPenaltyRate });

  let reputationAward = null;
  if (Number(updated?.penaltyDays || 0) === 0) {
    const updatedSeeker = awardOnTimeReturnPoints(Number(booking.seekerUserId), 25);
    if (updatedSeeker) {
      reputationAward = {
        reason: 'on_time_return',
        points: 25,
        recipientUserId: updatedSeeker.id,
        score: updatedSeeker.reputationScore,
        level: updatedSeeker.reputationLevel,
        benefits: updatedSeeker.reputationBenefits,
      };
    }
  }

  return res.json({
    message: 'Return processed',
    data: updated,
    gamification: reputationAward,
    penalties: {
      days: updated.penaltyDays,
      amount: updated.penaltyAmount,
      appliedIfLate: updated.penaltyDays > 0
    }
  });
});

app.post('/api/listings/:id/set-location', requireAuth, requireOneOfRoles(['farmer', 'admin']), (req, res) => {
  const listingId = Number(req.params.id);
  const { latitude, longitude } = req.body;

  if (!latitude || !longitude) {
    return res.status(400).json({ message: 'latitude and longitude are required' });
  }

  const listing = getListingById(listingId);
  if (!listing) {
    return res.status(404).json({ message: 'Listing not found' });
  }

  if (req.authUser.role !== 'admin' && Number(listing.ownerUserId) !== Number(req.authUser.id)) {
    return res.status(403).json({ message: 'Forbidden. You can only set location for your own listings.' });
  }

  db.prepare(`
    UPDATE listings
    SET latitude = ?, longitude = ?
    WHERE id = ?
  `).run(latitude, longitude, listingId);

  const updated = getListingById(listingId);
  return res.json({ message: 'Location updated', data: updated });
});

app.post('/api/notifications/sms/send', requireAuth, requireOneOfRoles(['admin']), (req, res) => {
  const { phoneNumber, message } = req.body;

  if (!phoneNumber || !message) {
    return res.status(400).json({ message: 'phoneNumber and message are required' });
  }

  const normalizedPhone = normalizePhone(phoneNumber);
  if (!normalizedPhone) {
    return res.status(400).json({ message: 'Invalid phone number' });
  }

  SMSNotificationService.sendSMS(normalizedPhone, String(message).trim()).then((result) => {
    res.json({
      message: result.success ? 'SMS sent successfully' : 'SMS failed to send',
      data: result,
    });
  }).catch((error) => {
    res.status(500).json({ message: 'SMS service error', error: error.message });
  });
});

app.post('/api/notifications/booking-confirmed', requireAuth, (req, res) => {
  const booking = getBookingById(Number(req.body?.bookingId));
  if (!booking) {
    return res.status(404).json({ message: 'Booking not found' });
  }

  SMSNotificationService.notifyBookingConfirmed(
    booking.phone,
    booking.reference,
    booking.total
  ).then((result) => {
    res.json({
      message: result.success ? 'Notification sent' : 'Notification failed',
      data: result,
    });
  }).catch((error) => {
    res.status(500).json({ message: 'Notification service error', error: error.message });
  });
});

app.post('/api/notifications/booking-approved', requireAuth, (req, res) => {
  const booking = getBookingById(Number(req.body?.bookingId));
  if (!booking) {
    return res.status(404).json({ message: 'Booking not found' });
  }

  SMSNotificationService.notifyBookingApproved(
    booking.phone,
    booking.reference,
    booking.listingName
  ).then((result) => {
    res.json({
      message: result.success ? 'Notification sent' : 'Notification failed',
      data: result,
    });
  }).catch((error) => {
    res.status(500).json({ message: 'Notification service error', error: error.message });
  });
});

app.post('/api/notifications/return-due', requireAuth, (req, res) => {
  const booking = getBookingById(Number(req.body?.bookingId));
  if (!booking) {
    return res.status(404).json({ message: 'Booking not found' });
  }

  const endDate = new Date(booking.endDate);
  SMSNotificationService.notifyReturnDueReminder(
    booking.phone,
    booking.listingName,
    endDate.toLocaleDateString()
  ).then((result) => {
    res.json({
      message: result.success ? 'Reminder sent' : 'Reminder failed',
      data: result,
    });
  }).catch((error) => {
    res.status(500).json({ message: 'Notification service error', error: error.message });
  });
});

app.post('/api/notifications/late-warning', requireAuth, (req, res) => {
  const booking = getBookingById(Number(req.body?.bookingId));
  if (!booking) {
    return res.status(404).json({ message: 'Booking not found' });
  }

  SMSNotificationService.notifyLateReturnWarning(
    booking.phone,
    booking.listingName,
    booking.penaltyDays || 0,
    booking.penaltyAmount || 0
  ).then((result) => {
    res.json({
      message: result.success ? 'Warning sent' : 'Warning failed',
      data: result,
    });
  }).catch((error) => {
    res.status(500).json({ message: 'Notification service error', error: error.message });
  });
});

app.post('/api/notifications/deposit-released', requireAuth, (req, res) => {
  const booking = getBookingById(Number(req.body?.bookingId));
  if (!booking) {
    return res.status(404).json({ message: 'Booking not found' });
  }

  SMSNotificationService.notifyDepositReleased(
    booking.phone,
    booking.securityDeposit
  ).then((result) => {
    res.json({
      message: result.success ? 'Notification sent' : 'Notification failed',
      data: result,
    });
  }).catch((error) => {
    res.status(500).json({ message: 'Notification service error', error: error.message });
  });
});

// ==================== SMART MATCHING ENDPOINTS ====================

// Get nearby tools based on location
app.get('/api/tools/nearby', requireAuth, async (req, res) => {
  try {
    const { latitude, longitude, radiusKm = 5, toolType = null } = req.query;
    const userId = req.userId;

    if (!latitude || !longitude) {
      return res.status(400).json({ message: 'Latitude and longitude required' });
    }

    const nearbyTools = await SmartMatchingService.getNearbyTools({
      userId,
      latitude: parseFloat(latitude),
      longitude: parseFloat(longitude),
      radiusKm: parseInt(radiusKm),
      toolType,
    });

    res.json({
      success: true,
      count: nearbyTools.length,
      tools: nearbyTools,
      timestamp: new Date().toISOString(),
    });
  } catch (error) {
    console.error('Error fetching nearby tools:', error);
    res.status(500).json({ message: 'Failed to get nearby tools', error: error.message });
  }
});

// Get seasonal seed recommendations
app.get('/api/seeds/recommend', requireAuth, async (req, res) => {
  try {
    const { latitude, longitude, season = 'long-rains', cropType = 'general', soilType = 'loamy' } = req.query;

    if (!latitude || !longitude) {
      return res.status(400).json({ message: 'Latitude and longitude required' });
    }

    const recommendations = await SmartMatchingService.getSeasonalSeedRecommendations({
      latitude: parseFloat(latitude),
      longitude: parseFloat(longitude),
      season,
      cropType,
      soilType,
    });

    res.json({
      success: true,
      recommendations,
      timestamp: new Date().toISOString(),
    });
  } catch (error) {
    console.error('Error getting seed recommendations:', error);
    res.status(500).json({ message: 'Failed to get recommendations', error: error.message });
  }
});

// Predict demand trends
app.get('/api/demand/trends', requireAuth, async (req, res) => {
  try {
    const { region = 'Central Kenya', toolType = 'tractor', timeframe = '30-days' } = req.query;

    const trends = await SmartMatchingService.predictDemandTrends({
      region,
      toolType,
      timeframe,
    });

    res.json({
      success: true,
      trends,
      timestamp: new Date().toISOString(),
    });
  } catch (error) {
    console.error('Error predicting demand:', error);
    res.status(500).json({ message: 'Failed to predict demand', error: error.message });
  }
});

// Get comprehensive smart matching (all-in-one)
app.get('/api/matches/smart', requireAuth, async (req, res) => {
  try {
    const { latitude, longitude, season = 'long-rains', cropType = 'general', radiusKm = 5 } = req.query;
    const userId = req.userId;

    if (!latitude || !longitude) {
      return res.status(400).json({ message: 'Latitude and longitude required' });
    }

    const matching = await SmartMatchingService.getSmartMatching({
      userId,
      latitude: parseFloat(latitude),
      longitude: parseFloat(longitude),
      season,
      cropType,
      radiusKm: parseInt(radiusKm),
    });

    res.json({
      success: true,
      matching,
      timestamp: new Date().toISOString(),
    });
  } catch (error) {
    console.error('Error getting smart matching:', error);
    res.status(500).json({ message: 'Failed to get smart matching', error: error.message });
  }
});

// Get location-based climate zone and recommendations
app.get('/api/location/climate-zone', requireAuth, (req, res) => {
  try {
    const { latitude, longitude } = req.query;

    if (!latitude || !longitude) {
      return res.status(400).json({ message: 'Latitude and longitude required' });
    }

    const zone = LocationMatchingEngine.getClimateZone(
      parseFloat(latitude),
      parseFloat(longitude)
    );

    const seedRecommendations = SeasonalSeedRecommender.getClimateZoneRecommendations(zone);

    res.json({
      success: true,
      climateZone: zone.name,
      zone,
      seedRecommendations,
    });
  } catch (error) {
    console.error('Error getting climate zone:', error);
    res.status(500).json({ message: 'Failed to get climate zone', error: error.message });
  }
});

// Get crop rotation plan for the year
app.get('/api/crops/rotation-plan', requireAuth, (req, res) => {
  try {
    const { startingSeason = 'long-rains' } = req.query;

    const rotationPlan = SeasonalSeedRecommender.getCropRotationPlan(startingSeason);

    res.json({
      success: true,
      rotationPlan,
      timestamp: new Date().toISOString(),
    });
  } catch (error) {
    console.error('Error getting rotation plan:', error);
    res.status(500).json({ message: 'Failed to get rotation plan', error: error.message });
  }
});

// Get market insights for a specific tool/seed
app.get('/api/market/insights/:category/:itemType', requireAuth, (req, res) => {
  try {
    const { category, itemType } = req.params;

    if (!['tools', 'seeds'].includes(category)) {
      return res.status(400).json({ message: 'Category must be "tools" or "seeds"' });
    }

    const insights = DemandPredictionEngine.getMarketInsights(category, itemType);

    res.json({
      success: true,
      insights,
      timestamp: new Date().toISOString(),
    });
  } catch (error) {
    console.error('Error getting market insights:', error);
    res.status(500).json({ message: 'Failed to get insights', error: error.message });
  }
});

// Get tool profitability analysis
app.post('/api/tools/profitability-analysis', requireAuth, (req, res) => {
  try {
    const { toolType, toolCost, dailyRate } = req.body;

    if (!toolType || !toolCost || !dailyRate) {
      return res.status(400).json({ message: 'Tool type, cost, and daily rate required' });
    }

    const analysis = DemandPredictionEngine.predictToolUtilization(
      toolType,
      toolCost,
      dailyRate
    );

    res.json({
      success: true,
      analysis,
      timestamp: new Date().toISOString(),
    });
  } catch (error) {
    console.error('Error analyzing tool profitability:', error);
    res.status(500).json({ message: 'Failed to analyze profitability', error: error.message });
  }
});

// Get 30-day demand forecast for an item
app.get('/api/demand/forecast-30/:category/:itemType', requireAuth, (req, res) => {
  try {
    const { category, itemType } = req.params;

    const forecast = DemandPredictionEngine.predict30DayDemand(category, itemType);

    res.json({
      success: true,
      forecast,
      timeframe: '30-days',
      timestamp: new Date().toISOString(),
    });
  } catch (error) {
    console.error('Error getting 30-day forecast:', error);
    res.status(500).json({ message: 'Failed to get forecast', error: error.message });
  }
});

// Get 90-day demand forecast for an item
app.get('/api/demand/forecast-90/:category/:itemType', requireAuth, (req, res) => {
  try {
    const { category, itemType } = req.params;

    const forecast = DemandPredictionEngine.predict90DayDemand(category, itemType);

    res.json({
      success: true,
      forecast,
      timeframe: '90-days',
      timestamp: new Date().toISOString(),
    });
  } catch (error) {
    console.error('Error getting 90-day forecast:', error);
    res.status(500).json({ message: 'Failed to get forecast', error: error.message });
  }
});

// Get regional demand analysis
app.get('/api/demand/regional/:region/:itemType', requireAuth, (req, res) => {
  try {
    const { region, itemType } = req.params;

    const regionalDemand = DemandPredictionEngine.getRegionalDemand(region, itemType);

    res.json({
      success: true,
      regionalDemand,
      timestamp: new Date().toISOString(),
    });
  } catch (error) {
    console.error('Error getting regional demand:', error);
    res.status(500).json({ message: 'Failed to get regional demand', error: error.message });
  }
});

// ==================== COMMUNITY LOGISTICS NETWORK ====================

// Nearby riders/farmers available for tool transport
app.get('/api/logistics/providers/nearby', requireAuth, (req, res) => {
  try {
    const {
      latitude,
      longitude,
      radiusKm = 20,
      role = null,
    } = req.query;

    if (!latitude || !longitude) {
      return res.status(400).json({ message: 'Latitude and longitude are required.' });
    }

    const providers = CommunityLogisticsService.getNearbyProviders({
      latitude: Number(latitude),
      longitude: Number(longitude),
      radiusKm: Number(radiusKm),
      role,
    });

    return res.json({
      success: true,
      count: providers.length,
      providers,
      timestamp: new Date().toISOString(),
    });
  } catch (error) {
    return res.status(500).json({ message: 'Failed to load nearby providers.', error: error.message });
  }
});

// Create a delivery request (Uber-for-tools)
app.post('/api/logistics/requests', requireAuth, (req, res) => {
  try {
    const {
      listingId,
      toolName,
      weightKg,
      pickup,
      dropoff,
      notes,
      preferredRole,
    } = req.body || {};

    if (!pickup?.latitude || !pickup?.longitude || !dropoff?.latitude || !dropoff?.longitude) {
      return res.status(400).json({ message: 'pickup and dropoff coordinates are required.' });
    }

    if (!toolName) {
      return res.status(400).json({ message: 'toolName is required.' });
    }

    const request = CommunityLogisticsService.createDeliveryRequest({
      requesterUser: req.authUser,
      listingId,
      toolName,
      weightKg,
      pickup,
      dropoff,
      notes,
      preferredRole,
    });

    return res.status(201).json({
      success: true,
      message: request.assignedProvider ? 'Delivery partner matched.' : 'Request submitted and awaiting match.',
      data: request,
    });
  } catch (error) {
    return res.status(500).json({ message: 'Failed to create delivery request.', error: error.message });
  }
});

// Get my delivery requests (requester or assigned provider)
app.get('/api/logistics/requests/mine', requireAuth, (req, res) => {
  try {
    const requests = CommunityLogisticsService.getRequestsForUser(req.authUser);
    return res.json({
      success: true,
      count: requests.length,
      data: requests,
      timestamp: new Date().toISOString(),
    });
  } catch (error) {
    return res.status(500).json({ message: 'Failed to load delivery requests.', error: error.message });
  }
});

// Update delivery request status
app.patch('/api/logistics/requests/:id/status', requireAuth, (req, res) => {
  try {
    const requestId = Number(req.params.id);
    const { status } = req.body || {};

    if (!status) {
      return res.status(400).json({ message: 'status is required.' });
    }

    const updated = CommunityLogisticsService.updateRequestStatus({
      requestId,
      status,
      actorUser: req.authUser,
    });

    if (!updated) {
      return res.status(404).json({ message: 'Delivery request not found.' });
    }

    return res.json({ success: true, data: updated });
  } catch (error) {
    if (String(error.message).toLowerCase().includes('forbidden')) {
      return res.status(403).json({ message: 'You are not allowed to update this request.' });
    }
    if (String(error.message).toLowerCase().includes('invalid logistics status')) {
      return res.status(400).json({ message: 'Invalid status. Use: matched, accepted, in-transit, delivered, cancelled.' });
    }
    return res.status(500).json({ message: 'Failed to update request status.', error: error.message });
  }
});

// Community logistics network overview
app.get('/api/logistics/network/summary', requireAuth, (req, res) => {
  try {
    const summary = CommunityLogisticsService.getNetworkSummary();
    return res.json({ success: true, data: summary, timestamp: new Date().toISOString() });
  } catch (error) {
    return res.status(500).json({ message: 'Failed to load network summary.', error: error.message });
  }
});

app.use((_, res) => {
  res.status(404).json({ message: 'Endpoint not found' });
});

app.listen(port, () => {
  console.log(`SeedShare backend listening on http://localhost:${port}`);
});
