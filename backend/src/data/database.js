import fs from 'fs';
import path from 'path';
import Database from 'better-sqlite3';
import { fileURLToPath } from 'url';
import { chamaGroups, listings, users } from './store.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const configuredDatabasePath = process.env.DB_PATH;
const databasePath = configuredDatabasePath
  ? path.resolve(configuredDatabasePath)
  : path.resolve(__dirname, '../../data/farmlink.db');
const databaseDir = path.dirname(databasePath);

if (!fs.existsSync(databaseDir)) {
  fs.mkdirSync(databaseDir, { recursive: true });
}

const db = new Database(databasePath);
db.pragma('journal_mode = WAL');

function toBool(value) {
  return Number(value) === 1;
}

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

const REPUTATION_LEVELS = [
  {
    level: 'platinum',
    label: 'Platinum Grower',
    minScore: 500,
    priorityAccess: true,
    discountPercent: 10,
    benefits: ['Priority access to high-demand tools', '10% service-fee discount on bookings'],
  },
  {
    level: 'gold',
    label: 'Gold Grower',
    minScore: 250,
    priorityAccess: true,
    discountPercent: 5,
    benefits: ['Priority access to high-demand tools', '5% service-fee discount on bookings'],
  },
  {
    level: 'silver',
    label: 'Silver Grower',
    minScore: 100,
    priorityAccess: true,
    discountPercent: 0,
    benefits: ['Priority access during peak demand'],
  },
  {
    level: 'sprout',
    label: 'Sprout Member',
    minScore: 0,
    priorityAccess: false,
    discountPercent: 0,
    benefits: ['Build your score with on-time returns and positive reviews'],
  },
];

function resolveReputationTier(score) {
  const normalizedScore = Math.max(0, Number(score || 0));
  return REPUTATION_LEVELS.find((entry) => normalizedScore >= entry.minScore) || REPUTATION_LEVELS[REPUTATION_LEVELS.length - 1];
}

function mapUser(row) {
  if (!row) return null;
  const { password, ...safeRow } = row;
  const reputationScore = Math.max(0, Number(safeRow.reputationScore || 0));
  const tier = resolveReputationTier(reputationScore);

  return {
    ...safeRow,
    registrationPaid: toBool(safeRow.registrationPaid),
    phoneVerified: toBool(safeRow.phoneVerified),
    emailVerified: toBool(safeRow.emailVerified),
    userStatus: safeRow.userStatus || 'active',
    farmSizeAcres: Number(safeRow.farmSizeAcres || 0),
    preferredCategories: safeRow.preferredCategories
      ? String(safeRow.preferredCategories)
        .split(',')
        .map((item) => item.trim())
        .filter(Boolean)
      : [],
    reputationScore,
    onTimeReturns: Math.max(0, Number(safeRow.onTimeReturns || 0)),
    goodReviewsReceived: Math.max(0, Number(safeRow.goodReviewsReceived || 0)),
    reputationLevel: tier.level,
    reputationLabel: tier.label,
    reputationBenefits: tier.benefits,
    priorityAccess: Boolean(tier.priorityAccess),
    discountPercent: Number(tier.discountPercent || 0),
  };
}

function mapListing(row) {
  if (!row) return null;
  return {
    ...row,
    available: toBool(row.available),
    quantity: Number(row.quantity || 0),
  };
}

function mapUsers(rows) {
  return rows.map(mapUser);
}

function mapListings(rows) {
  return rows.map(mapListing);
}

function initializeDatabase() {
  db.exec(`
    CREATE TABLE IF NOT EXISTS users (
      id INTEGER PRIMARY KEY,
      fullName TEXT NOT NULL,
      username TEXT,
      password TEXT,
      phone TEXT NOT NULL UNIQUE,
      county TEXT NOT NULL,
      role TEXT NOT NULL DEFAULT 'seeker',
      trialDaysLeft INTEGER NOT NULL DEFAULT 30,
      registrationPaid INTEGER NOT NULL DEFAULT 0,
      rating REAL NOT NULL DEFAULT 5,
      reviews INTEGER NOT NULL DEFAULT 0,
      reputationScore INTEGER NOT NULL DEFAULT 0,
      onTimeReturns INTEGER NOT NULL DEFAULT 0,
      goodReviewsReceived INTEGER NOT NULL DEFAULT 0
    );

    CREATE TABLE IF NOT EXISTS listings (
      id INTEGER PRIMARY KEY,
      name TEXT NOT NULL,
      owner TEXT NOT NULL,
      location TEXT NOT NULL,
      county TEXT,
      price REAL NOT NULL,
      unit TEXT NOT NULL,
      rating REAL NOT NULL,
      reviews INTEGER NOT NULL,
      category TEXT NOT NULL,
      mode TEXT,
      available INTEGER NOT NULL DEFAULT 1,
      image TEXT,
      latitude REAL,
      longitude REAL
    );

    CREATE TABLE IF NOT EXISTS chama_groups (
      id INTEGER PRIMARY KEY,
      name TEXT NOT NULL,
      members INTEGER NOT NULL,
      savings REAL NOT NULL,
      loans INTEGER NOT NULL,
      myBalance REAL NOT NULL
    );

    CREATE TABLE IF NOT EXISTS bookings (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      reference TEXT NOT NULL UNIQUE,
      listingId INTEGER NOT NULL,
      listingName TEXT NOT NULL,
      owner TEXT NOT NULL,
      days INTEGER NOT NULL,
      subtotal REAL NOT NULL,
      commission REAL NOT NULL,
      total REAL NOT NULL,
      phone TEXT NOT NULL,
      collectionDate TEXT,
      startDate TEXT,
      endDate TEXT,
      status TEXT NOT NULL,
      createdAt TEXT NOT NULL,
      returnDate TEXT,
      returnedAt TEXT,
      returnLocation TEXT,
      penaltyDays INTEGER DEFAULT 0,
      penaltyAmount REAL DEFAULT 0
    );

    CREATE TABLE IF NOT EXISTS transactions (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      reference TEXT NOT NULL,
      type TEXT NOT NULL,
      amount REAL NOT NULL,
      status TEXT NOT NULL,
      method TEXT NOT NULL,
      createdAt TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS reviews (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      bookingId INTEGER NOT NULL UNIQUE,
      listingId INTEGER NOT NULL,
      reviewerUserId INTEGER NOT NULL,
      ownerUserId INTEGER,
      rating REAL NOT NULL,
      comment TEXT NOT NULL,
      createdAt TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS messages (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      bookingId INTEGER NOT NULL,
      senderUserId INTEGER NOT NULL,
      receiverUserId INTEGER,
      body TEXT NOT NULL,
      createdAt TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS disputes (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      bookingId INTEGER,
      listingId INTEGER,
      raisedByUserId INTEGER NOT NULL,
      againstUserId INTEGER,
      category TEXT NOT NULL,
      description TEXT NOT NULL,
      status TEXT NOT NULL DEFAULT 'open',
      resolutionNote TEXT,
      resolvedByUserId INTEGER,
      createdAt TEXT NOT NULL,
      resolvedAt TEXT
    );

    CREATE TABLE IF NOT EXISTS system_settings (
      key TEXT PRIMARY KEY,
      value TEXT NOT NULL,
      updatedAt TEXT NOT NULL
    );
  `);

  const userColumns = db.prepare('PRAGMA table_info(users)').all().map((column) => column.name);
  if (!userColumns.includes('username')) {
    db.exec('ALTER TABLE users ADD COLUMN username TEXT');
  }
  if (!userColumns.includes('password')) {
    db.exec('ALTER TABLE users ADD COLUMN password TEXT');
  }
  if (!userColumns.includes('bio')) {
    db.exec("ALTER TABLE users ADD COLUMN bio TEXT NOT NULL DEFAULT ''");
  }
  if (!userColumns.includes('farmSizeAcres')) {
    db.exec('ALTER TABLE users ADD COLUMN farmSizeAcres REAL NOT NULL DEFAULT 0');
  }
  if (!userColumns.includes('businessName')) {
    db.exec("ALTER TABLE users ADD COLUMN businessName TEXT NOT NULL DEFAULT ''");
  }
  if (!userColumns.includes('preferredCategories')) {
    db.exec("ALTER TABLE users ADD COLUMN preferredCategories TEXT NOT NULL DEFAULT ''");
  }
  if (!userColumns.includes('email')) {
    db.exec("ALTER TABLE users ADD COLUMN email TEXT NOT NULL DEFAULT ''");
  }
  if (!userColumns.includes('phoneVerified')) {
    db.exec('ALTER TABLE users ADD COLUMN phoneVerified INTEGER NOT NULL DEFAULT 0');
  }
  if (!userColumns.includes('emailVerified')) {
    db.exec('ALTER TABLE users ADD COLUMN emailVerified INTEGER NOT NULL DEFAULT 0');
  }
  if (!userColumns.includes('verificationLevel')) {
    db.exec("ALTER TABLE users ADD COLUMN verificationLevel TEXT NOT NULL DEFAULT 'unverified'");
  }
  if (!userColumns.includes('userStatus')) {
    db.exec("ALTER TABLE users ADD COLUMN userStatus TEXT NOT NULL DEFAULT 'active'");
  }
  if (!userColumns.includes('reputationScore')) {
    db.exec('ALTER TABLE users ADD COLUMN reputationScore INTEGER NOT NULL DEFAULT 0');
  }
  if (!userColumns.includes('onTimeReturns')) {
    db.exec('ALTER TABLE users ADD COLUMN onTimeReturns INTEGER NOT NULL DEFAULT 0');
  }
  if (!userColumns.includes('goodReviewsReceived')) {
    db.exec('ALTER TABLE users ADD COLUMN goodReviewsReceived INTEGER NOT NULL DEFAULT 0');
  }
  db.exec('CREATE UNIQUE INDEX IF NOT EXISTS idx_users_username ON users(username)');

  const userCount = db.prepare('SELECT COUNT(*) AS count FROM users').get().count;
  if (userCount === 0) {
    const insertUser = db.prepare(`
      INSERT INTO users (id, fullName, username, password, phone, county, role, trialDaysLeft, registrationPaid, rating, reviews)
      VALUES (@id, @fullName, @username, @password, @phone, @county, @role, @trialDaysLeft, @registrationPaid, @rating, @reviews)
    `);

    const insertUsersTransaction = db.transaction((seedUsers) => {
      seedUsers.forEach((user) => {
        insertUser.run({
          ...user,
          username: user.username || null,
          password: user.password || null,
          registrationPaid: user.registrationPaid ? 1 : 0,
        });
      });
    });

    insertUsersTransaction(users);
  }

  const listingCount = db.prepare('SELECT COUNT(*) AS count FROM listings').get().count;
  const listingColumns = db.prepare('PRAGMA table_info(listings)').all().map((column) => column.name);
  if (!listingColumns.includes('ownerUserId')) {
    db.exec('ALTER TABLE listings ADD COLUMN ownerUserId INTEGER');
  }
  if (!listingColumns.includes('description')) {
    db.exec("ALTER TABLE listings ADD COLUMN description TEXT NOT NULL DEFAULT ''");
  }
  if (!listingColumns.includes('quantity')) {
    db.exec('ALTER TABLE listings ADD COLUMN quantity REAL NOT NULL DEFAULT 0');
  }
  if (!listingColumns.includes('status')) {
    db.exec("ALTER TABLE listings ADD COLUMN status TEXT NOT NULL DEFAULT 'active'");
  }
  if (!listingColumns.includes('latitude')) {
    db.exec('ALTER TABLE listings ADD COLUMN latitude REAL');
  }
  if (!listingColumns.includes('longitude')) {
    db.exec('ALTER TABLE listings ADD COLUMN longitude REAL');
  }
  if (listingCount === 0) {
    const insertListing = db.prepare(`
      INSERT INTO listings (id, name, owner, location, county, price, unit, rating, reviews, category, mode, available, image)
      VALUES (@id, @name, @owner, @location, @county, @price, @unit, @rating, @reviews, @category, @mode, @available, @image)
    `);

    const inferMode = (category) => (['tools', 'irrigation-tools', 'personnel'].includes(category) ? 'hire' : 'buy');

    const insertListingsTransaction = db.transaction((seedListings) => {
      seedListings.forEach((listing) => {
        insertListing.run({
          ...listing,
          county: listing.county || listing.location || 'Unknown',
          mode: listing.mode || inferMode(listing.category),
          available: listing.available ? 1 : 0,
          image: listing.image || null,
        });
      });
    });

    insertListingsTransaction(listings);
  }

  const chamaCount = db.prepare('SELECT COUNT(*) AS count FROM chama_groups').get().count;
  if (chamaCount === 0) {
    const insertChamaGroup = db.prepare(`
      INSERT INTO chama_groups (id, name, members, savings, loans, myBalance)
      VALUES (@id, @name, @members, @savings, @loans, @myBalance)
    `);

    const insertChamaTransaction = db.transaction((seedGroups) => {
      seedGroups.forEach((group) => {
        insertChamaGroup.run(group);
      });
    });

    insertChamaTransaction(chamaGroups);
  }

  db.prepare('UPDATE users SET username = ? WHERE phone = ?').run('admin', '254745362181');
  db.prepare('UPDATE users SET password = ? WHERE phone = ?').run('admin123', '254745362181');
  db.prepare('UPDATE users SET role = ? WHERE phone = ?').run('admin', '254745362181');

  db.prepare('UPDATE users SET username = ? WHERE phone = ?').run('farmer1', '254722000000');
  db.prepare('UPDATE users SET password = ? WHERE phone = ?').run('farmer123', '254722000000');
  db.prepare('UPDATE users SET role = ? WHERE phone = ?').run('farmer', '254722000000');
  db.prepare("UPDATE users SET phoneVerified = 1 WHERE phone IS NOT NULL AND TRIM(phone) != ''").run();
  db.prepare("UPDATE users SET verificationLevel = CASE WHEN phoneVerified = 1 THEN 'phone_verified' ELSE 'unverified' END").run();

  db.prepare(`
    UPDATE users
    SET username = LOWER(REPLACE(fullName, ' ', '_')) || '_' || id
    WHERE username IS NULL OR TRIM(username) = ''
  `).run();

  db.prepare(`
    UPDATE users
    SET password = 'welcome123'
    WHERE password IS NULL OR TRIM(password) = ''
  `).run();

  db.prepare(`
    UPDATE users
    SET role = 'seeker'
    WHERE role IS NULL OR TRIM(role) = '' OR role = 'user'
  `).run();

  db.prepare("UPDATE users SET userStatus = 'active' WHERE userStatus IS NULL OR TRIM(userStatus) = ''").run();
  db.prepare('UPDATE users SET reputationScore = 0 WHERE reputationScore IS NULL OR reputationScore < 0').run();
  db.prepare('UPDATE users SET onTimeReturns = 0 WHERE onTimeReturns IS NULL OR onTimeReturns < 0').run();
  db.prepare('UPDATE users SET goodReviewsReceived = 0 WHERE goodReviewsReceived IS NULL OR goodReviewsReceived < 0').run();

  db.prepare("UPDATE listings SET status = 'active' WHERE status IS NULL OR TRIM(status) = ''").run();

  db.prepare('UPDATE listings SET quantity = 1 WHERE quantity IS NULL OR quantity <= 0').run();

  db.prepare(`
    UPDATE listings
    SET ownerUserId = (
      SELECT id FROM users WHERE users.fullName = listings.owner LIMIT 1
    )
    WHERE ownerUserId IS NULL
  `).run();

  const seekerUser = db.prepare('SELECT id FROM users WHERE username = ?').get('seeker1');
  if (!seekerUser) {
    db.prepare(`
      INSERT INTO users (id, fullName, username, password, phone, county, role, trialDaysLeft, registrationPaid, rating, reviews)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `).run(2, 'David Ochieng', 'seeker1', 'seeker123', '254700000222', 'Kisumu', 'seeker', 30, 0, 4.5, 6);
  }

  const bookingColumns = db.prepare('PRAGMA table_info(bookings)').all().map((column) => column.name);
  if (!bookingColumns.includes('seekerUserId')) {
    db.exec('ALTER TABLE bookings ADD COLUMN seekerUserId INTEGER');
  }
  if (!bookingColumns.includes('ownerUserId')) {
    db.exec('ALTER TABLE bookings ADD COLUMN ownerUserId INTEGER');
  }
  if (!bookingColumns.includes('decisionNote')) {
    db.exec("ALTER TABLE bookings ADD COLUMN decisionNote TEXT NOT NULL DEFAULT ''");
  }
  if (!bookingColumns.includes('approvedAt')) {
    db.exec('ALTER TABLE bookings ADD COLUMN approvedAt TEXT');
  }
  if (!bookingColumns.includes('updatedAt')) {
    db.exec('ALTER TABLE bookings ADD COLUMN updatedAt TEXT');
  }
  if (!bookingColumns.includes('paymentStatus')) {
    db.exec("ALTER TABLE bookings ADD COLUMN paymentStatus TEXT NOT NULL DEFAULT 'unpaid'");
  }
  if (!bookingColumns.includes('paidAt')) {
    db.exec('ALTER TABLE bookings ADD COLUMN paidAt TEXT');
  }
  if (!bookingColumns.includes('securityDeposit')) {
    db.exec('ALTER TABLE bookings ADD COLUMN securityDeposit REAL NOT NULL DEFAULT 0');
  }
  if (!bookingColumns.includes('depositStatus')) {
    db.exec("ALTER TABLE bookings ADD COLUMN depositStatus TEXT NOT NULL DEFAULT 'pending_hold'");
  }
  if (!bookingColumns.includes('agreementAccepted')) {
    db.exec('ALTER TABLE bookings ADD COLUMN agreementAccepted INTEGER NOT NULL DEFAULT 0');
  }
  if (!bookingColumns.includes('agreementAcceptedAt')) {
    db.exec('ALTER TABLE bookings ADD COLUMN agreementAcceptedAt TEXT');
  }
  if (!bookingColumns.includes('agreementVersion')) {
    db.exec("ALTER TABLE bookings ADD COLUMN agreementVersion TEXT NOT NULL DEFAULT 'v1'");
  }
  if (!bookingColumns.includes('agreementText')) {
    db.exec("ALTER TABLE bookings ADD COLUMN agreementText TEXT NOT NULL DEFAULT ''");
  }
  if (!bookingColumns.includes('startDate')) {
    db.exec('ALTER TABLE bookings ADD COLUMN startDate TEXT');
  }
  if (!bookingColumns.includes('endDate')) {
    db.exec('ALTER TABLE bookings ADD COLUMN endDate TEXT');
  }
  if (!bookingColumns.includes('returnDate')) {
    db.exec('ALTER TABLE bookings ADD COLUMN returnDate TEXT');
  }
  if (!bookingColumns.includes('returnedAt')) {
    db.exec('ALTER TABLE bookings ADD COLUMN returnedAt TEXT');
  }
  if (!bookingColumns.includes('returnLocation')) {
    db.exec('ALTER TABLE bookings ADD COLUMN returnLocation TEXT');
  }
  if (!bookingColumns.includes('penaltyDays')) {
    db.exec('ALTER TABLE bookings ADD COLUMN penaltyDays INTEGER DEFAULT 0');
  }
  if (!bookingColumns.includes('penaltyAmount')) {
    db.exec('ALTER TABLE bookings ADD COLUMN penaltyAmount REAL DEFAULT 0');
  }

  db.prepare("UPDATE bookings SET paymentStatus = 'unpaid' WHERE paymentStatus IS NULL OR TRIM(paymentStatus) = ''").run();
  db.prepare("UPDATE bookings SET depositStatus = 'pending_hold' WHERE depositStatus IS NULL OR TRIM(depositStatus) = ''").run();

  db.exec('CREATE INDEX IF NOT EXISTS idx_reviews_listing_id ON reviews(listingId)');
  db.exec('CREATE INDEX IF NOT EXISTS idx_reviews_reviewer_user_id ON reviews(reviewerUserId)');
  db.exec('CREATE INDEX IF NOT EXISTS idx_messages_booking_id ON messages(bookingId)');
  db.exec('CREATE INDEX IF NOT EXISTS idx_messages_sender_user_id ON messages(senderUserId)');

  db.exec('CREATE INDEX IF NOT EXISTS idx_listings_owner_user_id ON listings(ownerUserId)');
  db.exec('CREATE INDEX IF NOT EXISTS idx_listings_category_county ON listings(category, county)');
  db.exec('CREATE INDEX IF NOT EXISTS idx_bookings_seeker_user_id ON bookings(seekerUserId)');
  db.exec('CREATE INDEX IF NOT EXISTS idx_bookings_owner_user_id ON bookings(ownerUserId)');
  db.exec('CREATE INDEX IF NOT EXISTS idx_disputes_status ON disputes(status)');

  const now = new Date().toISOString();
  db.prepare(`
    INSERT OR IGNORE INTO system_settings (key, value, updatedAt)
    VALUES
      ('autoApproveListings', 'false', ?),
      ('maxListingPrice', '1000000', ?),
      ('allowUnverifiedPosting', 'false', ?),
      ('fraudDetectionLevel', 'medium', ?)
  `).run(now, now, now, now);
}

initializeDatabase();

export function getUserById(id) {
  return mapUser(db.prepare('SELECT * FROM users WHERE id = ?').get(id));
}

export function getUserByPhone(phone) {
  const raw = String(phone || '').trim();
  const normalized = normalizePhone(raw);
  if (!raw && !normalized) return null;

  return mapUser(
    db
      .prepare('SELECT * FROM users WHERE phone IN (?, ?)')
      .get(normalized || raw, raw || normalized),
  );
}

export function getUserByUsername(username) {
  return mapUser(db.prepare('SELECT * FROM users WHERE username = ?').get(username));
}

export function getUserByCredentials(username, password) {
  return mapUser(db.prepare('SELECT * FROM users WHERE username = ? AND password = ?').get(username, password));
}

export function getUserByIdentifierAndPassword(identifier, password) {
  const normalizedIdentifier = String(identifier || '').trim().toLowerCase();
  const digitsOnly = String(identifier || '').replace(/\D/g, '');
  const normalizedPhone = normalizePhone(identifier);
  const localPhoneFromIntl = normalizedPhone.startsWith('254') && normalizedPhone.length === 12
    ? `0${normalizedPhone.slice(3)}`
    : normalizedPhone;
  const intlPhoneFromLocal = digitsOnly.startsWith('0') && digitsOnly.length === 10
    ? `254${digitsOnly.slice(1)}`
    : normalizedPhone;

  return mapUser(
    db
      .prepare('SELECT * FROM users WHERE (LOWER(username) = ? OR phone IN (?, ?, ?, ?)) AND password = ?')
      .get(normalizedIdentifier, normalizedIdentifier, normalizedPhone, localPhoneFromIntl, intlPhoneFromLocal, password),
  );
}

export function createUser({ fullName, phone, username, password, county, role }) {
  const safeRole = ['admin', 'farmer', 'seeker'].includes(role) ? role : 'seeker';
  const normalizedUsername = String(username || '').trim().toLowerCase();
  const normalizedPhone = normalizePhone(phone);

  const result = db.prepare(`
    INSERT INTO users (fullName, username, password, phone, county, role, trialDaysLeft, registrationPaid, rating, reviews)
    VALUES (?, ?, ?, ?, ?, ?, 30, 0, 5, 0)
  `).run(fullName, normalizedUsername, password, normalizedPhone, county || 'Unknown', safeRole);

  return getUserById(result.lastInsertRowid);
}

export function updateUserProfile(userId, { county, bio, farmSizeAcres, businessName, preferredCategories }) {
  const existingUser = getUserById(userId);
  if (!existingUser) return null;

  const normalizedPreferredCategories = Array.isArray(preferredCategories)
    ? preferredCategories.map((item) => String(item || '').trim()).filter(Boolean).join(',')
    : String(preferredCategories || '').trim();

  db.prepare(`
    UPDATE users
    SET county = ?,
        bio = ?,
        farmSizeAcres = ?,
        businessName = ?,
        preferredCategories = ?
    WHERE id = ?
  `).run(
    String(county ?? existingUser.county ?? 'Unknown').trim() || 'Unknown',
    String(bio ?? existingUser.bio ?? '').trim(),
    Number(farmSizeAcres ?? existingUser.farmSizeAcres ?? 0),
    String(businessName ?? existingUser.businessName ?? '').trim(),
    normalizedPreferredCategories,
    userId,
  );

  return getUserById(userId);
}

export function markUserVerified(userId, { channel, email }) {
  const user = getUserById(userId);
  if (!user) return null;

  if (channel === 'phone') {
    db.prepare(`
      UPDATE users
      SET phoneVerified = 1,
          verificationLevel = CASE WHEN emailVerified = 1 THEN 'fully_verified' ELSE 'phone_verified' END
      WHERE id = ?
    `).run(userId);
  }

  if (channel === 'email') {
    db.prepare(`
      UPDATE users
      SET email = ?,
          emailVerified = 1,
          verificationLevel = CASE WHEN phoneVerified = 1 THEN 'fully_verified' ELSE 'email_verified' END
      WHERE id = ?
    `).run(String(email || user.email || '').trim(), userId);
  }

  return getUserById(userId);
}

export function getUserVerificationStatus(userId) {
  const user = getUserById(userId);
  if (!user) return null;

  return {
    userId: user.id,
    phoneVerified: Boolean(user.phoneVerified),
    emailVerified: Boolean(user.emailVerified),
    verificationLevel: user.verificationLevel || 'unverified',
    email: user.email || '',
  };
}

export function updateUserCredentialsByPhone({ phone, username, password }) {
  const rawPhone = String(phone || '').trim();
  const normalizedPhone = normalizePhone(rawPhone);
  const normalizedUsername = String(username || '').trim().toLowerCase();
  const normalizedPassword = String(password || '').trim();

  if ((!normalizedPhone && !rawPhone) || !normalizedUsername || !normalizedPassword) {
    return null;
  }

  const user = getUserByPhone(normalizedPhone || rawPhone);
  if (!user) return null;

  db.prepare('UPDATE users SET username = ?, password = ? WHERE id = ?')
    .run(normalizedUsername, normalizedPassword, user.id);

  return getUserById(user.id);
}

export function markUserRegistrationPaid(userId) {
  db.prepare('UPDATE users SET registrationPaid = 1 WHERE id = ?').run(userId);
  return getUserById(userId);
}

export function getListings(category) {
  if (!category || category === 'all') {
    return mapListings(db.prepare('SELECT * FROM listings ORDER BY id ASC').all());
  }
  return mapListings(db.prepare('SELECT * FROM listings WHERE category = ? ORDER BY id ASC').all(category));
}

export function searchListings({
  category,
  county,
  mode,
  q,
  minPrice,
  maxPrice,
  available,
  status = 'active',
}) {
  const filters = [];
  const values = [];

  if (category && category !== 'all') {
    filters.push('category = ?');
    values.push(category);
  }

  if (county) {
    filters.push('county = ?');
    values.push(county);
  }

  if (mode) {
    filters.push('mode = ?');
    values.push(mode);
  }

  if (status) {
    filters.push('status = ?');
    values.push(status);
  }

  if (available !== undefined) {
    filters.push('available = ?');
    values.push(available ? 1 : 0);
  }

  if (Number.isFinite(Number(minPrice)) && Number(minPrice) >= 0) {
    filters.push('price >= ?');
    values.push(Number(minPrice));
  }

  if (Number.isFinite(Number(maxPrice)) && Number(maxPrice) >= 0) {
    filters.push('price <= ?');
    values.push(Number(maxPrice));
  }

  if (q) {
    filters.push('(LOWER(name) LIKE ? OR LOWER(owner) LIKE ? OR LOWER(location) LIKE ? OR LOWER(description) LIKE ?)');
    const pattern = `%${String(q).trim().toLowerCase()}%`;
    values.push(pattern, pattern, pattern, pattern);
  }

  const whereClause = filters.length ? `WHERE ${filters.join(' AND ')}` : '';
  return mapListings(db.prepare(`SELECT * FROM listings ${whereClause} ORDER BY id DESC`).all(...values));
}

export function getListingById(id) {
  return mapListing(db.prepare('SELECT * FROM listings WHERE id = ?').get(id));
}

export function getListingsByOwner(ownerUserId) {
  return mapListings(
    db
      .prepare('SELECT * FROM listings WHERE ownerUserId = ? ORDER BY id DESC')
      .all(ownerUserId),
  );
}

export function updateListingByOwner({ listingId, ownerUserId, role, updates }) {
  const existing = getListingById(listingId);
  if (!existing) return null;

  if (role !== 'admin' && Number(existing.ownerUserId) !== Number(ownerUserId)) {
    return null;
  }

  const next = {
    name: String(updates?.name ?? existing.name).trim(),
    location: String(updates?.location ?? existing.location).trim(),
    county: String(updates?.county ?? existing.county ?? '').trim() || existing.county,
    price: Number(updates?.price ?? existing.price),
    unit: String(updates?.unit ?? existing.unit).trim(),
    category: String(updates?.category ?? existing.category).trim(),
    mode: String(updates?.mode ?? existing.mode).trim() || existing.mode,
    available: updates?.available === undefined ? (existing.available ? 1 : 0) : (updates.available ? 1 : 0),
    image: String(updates?.image ?? existing.image ?? '').trim() || null,
    description: String(updates?.description ?? existing.description ?? '').trim(),
    quantity: Number(updates?.quantity ?? existing.quantity ?? 1),
    status: String(updates?.status ?? existing.status ?? 'active').trim() || 'active',
    latitude: updates?.latitude ?? existing.latitude ?? null,
    longitude: updates?.longitude ?? existing.longitude ?? null,
  };

  db.prepare(`
    UPDATE listings
    SET name = ?, location = ?, county = ?, price = ?, unit = ?, category = ?, mode = ?,
        available = ?, image = ?, description = ?, quantity = ?, status = ?, latitude = ?, longitude = ?
    WHERE id = ?
  `).run(
    next.name,
    next.location,
    next.county,
    next.price,
    next.unit,
    next.category,
    next.mode,
    next.available,
    next.image,
    next.description,
    next.quantity,
    next.status,
    next.latitude,
    next.longitude,
    listingId,
  );

  return getListingById(listingId);
}

export function deleteListingByOwner({ listingId, ownerUserId, role }) {
  const existing = getListingById(listingId);
  if (!existing) return null;

  if (role !== 'admin' && Number(existing.ownerUserId) !== Number(ownerUserId)) {
    return null;
  }

  db.prepare('DELETE FROM listings WHERE id = ?').run(listingId);
  return existing;
}

export function getFarmerEarnings({ ownerUserId }) {
  const summary = db.prepare(`
    SELECT
      COALESCE(SUM(CASE WHEN paymentStatus = 'paid' THEN total ELSE 0 END), 0) AS totalRevenue,
      COALESCE(SUM(CASE WHEN paymentStatus = 'paid' THEN securityDeposit ELSE 0 END), 0) AS totalHeldDeposits,
      COALESCE(COUNT(CASE WHEN paymentStatus = 'paid' THEN 1 END), 0) AS paidBookings,
      COALESCE(COUNT(*), 0) AS totalBookings
    FROM bookings
    WHERE ownerUserId = ?
  `).get(ownerUserId);

  const history = db.prepare(`
    SELECT id, reference, listingName, total, securityDeposit, paymentStatus, depositStatus, status, createdAt, paidAt
    FROM bookings
    WHERE ownerUserId = ?
    ORDER BY datetime(createdAt) DESC, id DESC
  `).all(ownerUserId);

  return {
    summary,
    history,
  };
}

export function getFarmerListingReviews(ownerUserId) {
  return db.prepare(`
    SELECT r.*, l.name AS listingName
    FROM reviews r
    JOIN listings l ON l.id = r.listingId
    WHERE l.ownerUserId = ?
    ORDER BY datetime(r.createdAt) DESC, r.id DESC
  `).all(ownerUserId);
}

export function createListing({
  name,
  owner,
  ownerUserId,
  location,
  county,
  price,
  unit,
  category,
  mode,
  available,
  image,
  description,
  quantity,
  status,
}) {
  const normalizedMode = mode || (['tools', 'irrigation-tools', 'personnel'].includes(category) ? 'hire' : 'buy');
  const listingStatus = status || 'active';

  const result = db.prepare(`
    INSERT INTO listings (
      name, owner, ownerUserId, location, county, price, unit, rating, reviews,
      category, mode, available, image, description, quantity, status
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `).run(
    name,
    owner,
    ownerUserId,
    location,
    county || location || 'Unknown',
    Number(price),
    unit || 'unit',
    5,
    0,
    category || 'tools',
    normalizedMode,
    available ? 1 : 0,
    image || null,
    String(description || '').trim(),
    Number(quantity || 1),
    listingStatus,
  );

  return getListingById(result.lastInsertRowid);
}

export function createBooking(booking) {
  const result = db.prepare(`
    INSERT INTO bookings (
      reference, listingId, listingName, owner, days, subtotal, commission, total, phone,
      collectionDate, status, createdAt, seekerUserId, ownerUserId, decisionNote, approvedAt, updatedAt,
      paymentStatus, paidAt, securityDeposit, depositStatus, agreementAccepted, agreementAcceptedAt,
      agreementVersion, agreementText, startDate, endDate, returnDate, returnedAt, returnLocation,
      penaltyDays, penaltyAmount
    )
    VALUES (
      @reference, @listingId, @listingName, @owner, @days, @subtotal, @commission, @total, @phone,
      @collectionDate, @status, @createdAt, @seekerUserId, @ownerUserId, @decisionNote, @approvedAt, @updatedAt,
      @paymentStatus, @paidAt, @securityDeposit, @depositStatus, @agreementAccepted, @agreementAcceptedAt,
      @agreementVersion, @agreementText, @startDate, @endDate, @returnDate, @returnedAt, @returnLocation,
      @penaltyDays, @penaltyAmount
    )
  `).run(booking);

  return db.prepare('SELECT * FROM bookings WHERE id = ?').get(result.lastInsertRowid);
}

export function getBookings() {
  return db.prepare('SELECT * FROM bookings ORDER BY datetime(createdAt) DESC, id DESC').all();
}

export function getBookingById(bookingId) {
  return db.prepare('SELECT * FROM bookings WHERE id = ?').get(bookingId);
}

export function getBookingsForUser({ userId, role }) {
  if (role === 'admin') {
    return getBookings();
  }

  if (role === 'farmer') {
    return db
      .prepare('SELECT * FROM bookings WHERE ownerUserId = ? ORDER BY datetime(createdAt) DESC, id DESC')
      .all(userId);
  }

  return db
    .prepare('SELECT * FROM bookings WHERE seekerUserId = ? ORDER BY datetime(createdAt) DESC, id DESC')
    .all(userId);
}

export function updateBookingStatus({ bookingId, status, ownerUserId, decisionNote }) {
  const existing = getBookingById(bookingId);
  if (!existing) return null;

  if (Number(existing.ownerUserId) !== Number(ownerUserId)) {
    return null;
  }

  const approvedAt = status === 'approved' ? new Date().toISOString() : null;
  db.prepare(`
    UPDATE bookings
    SET status = ?, decisionNote = ?, approvedAt = ?, updatedAt = ?
    WHERE id = ?
  `).run(
    status,
    String(decisionNote || '').trim(),
    approvedAt,
    new Date().toISOString(),
    bookingId,
  );

  return db.prepare('SELECT * FROM bookings WHERE id = ?').get(bookingId);
}

export function markBookingPaid({ bookingId, payerUserId }) {
  const existing = getBookingById(bookingId);
  if (!existing) return null;

  if (Number(existing.seekerUserId) !== Number(payerUserId)) {
    return null;
  }

  db.prepare(`
    UPDATE bookings
    SET paymentStatus = 'paid', paidAt = ?, depositStatus = 'held', updatedAt = ?
    WHERE id = ?
  `).run(new Date().toISOString(), new Date().toISOString(), bookingId);

  return getBookingById(bookingId);
}

export function updateBookingDepositStatus({ bookingId, status }) {
  const existing = getBookingById(bookingId);
  if (!existing) return null;

  db.prepare(`
    UPDATE bookings
    SET depositStatus = ?, updatedAt = ?
    WHERE id = ?
  `).run(String(status || '').trim(), new Date().toISOString(), bookingId);

  return getBookingById(bookingId);
}

export function checkBookingConflict({ listingId, startDate, endDate, excludeBookingId }) {
  const startISO = new Date(startDate).toISOString().split('T')[0];
  const endISO = new Date(endDate).toISOString().split('T')[0];

  const query = `
    SELECT COUNT(*) as count FROM bookings
    WHERE listingId = ?
      AND status IN ('pending', 'approved', 'confirmed')
      AND startDate <= ? AND endDate >= ?
      ${excludeBookingId ? 'AND id != ?' : ''}
  `;

  const params = excludeBookingId
    ? [listingId, endISO, startISO, excludeBookingId]
    : [listingId, endISO, startISO];

  const result = db.prepare(query).get(...params);
  return result.count > 0;
}

export function getListingAvailability(listingId, startDate, endDate) {
  const startISO = new Date(startDate).toISOString().split('T')[0];
  const endISO = new Date(endDate).toISOString().split('T')[0];

  const bookings = db.prepare(`
    SELECT startDate, endDate FROM bookings
    WHERE listingId = ?
      AND status IN ('pending', 'approved', 'confirmed')
      AND endDate >= ? AND startDate <= ?
    ORDER BY startDate ASC
  `).all(listingId, startISO, endISO);

  return {
    available: bookings.length === 0,
    conflicts: bookings
  };
}

export function processLateReturn({ bookingId, returnedAt, dailyPenaltyRate }) {
  const booking = getBookingById(bookingId);
  if (!booking) return null;

  const endDate = booking.endDate ? new Date(booking.endDate) : null;
  const actualReturn = new Date(returnedAt);
  const isValidEndDate = endDate instanceof Date && !Number.isNaN(endDate.getTime());
  const isValidActualReturn = actualReturn instanceof Date && !Number.isNaN(actualReturn.getTime());
  const overdueMs = isValidEndDate && isValidActualReturn ? (actualReturn.getTime() - endDate.getTime()) : 0;
  const overdueDays = overdueMs > 0 ? Math.ceil(overdueMs / (1000 * 60 * 60 * 24)) : 0;

  let penaltyDays = 0;
  let penaltyAmount = 0;

  if (overdueDays > 0) {
    penaltyDays = overdueDays;
    penaltyAmount = overdueDays * (dailyPenaltyRate || (booking.total / booking.days * 0.5));
  }

  db.prepare(`
    UPDATE bookings
    SET returnedAt = ?,
        returnDate = ?,
        penaltyDays = ?,
        penaltyAmount = ?,
        status = 'returned',
        updatedAt = ?
    WHERE id = ?
  `).run(
    new Date().toISOString(),
    new Date(returnedAt).toISOString(),
    penaltyDays,
    penaltyAmount,
    new Date().toISOString(),
    bookingId
  );

  return getBookingById(bookingId);
}

export function recordReturnLocation({ bookingId, latitude, longitude, location }) {
  const booking = getBookingById(bookingId);
  if (!booking) return null;

  const listing = getListingById(booking.listingId);
  const distanceKm = calculateDistance(latitude, longitude, listing.latitude, listing.longitude);
  const locationMismatch = distanceKm > 1;

  db.prepare(`
    UPDATE bookings
    SET returnLocation = ?,
        updatedAt = ?
    WHERE id = ?
  `).run(
    JSON.stringify({
      latitude,
      longitude,
      address: location,
      distance: distanceKm,
      mismatch: locationMismatch,
      recordedAt: new Date().toISOString()
    }),
    new Date().toISOString(),
    bookingId
  );

  return getBookingById(bookingId);
}

function calculateDistance(lat1, lon1, lat2, lon2) {
  const R = 6371;
  const dLat = (lat2 - lat1) * Math.PI / 180;
  const dLon = (lon2 - lon1) * Math.PI / 180;
  const a = Math.sin(dLat/2) * Math.sin(dLat/2) +
    Math.cos(lat1 * Math.PI / 180) * Math.cos(lat2 * Math.PI / 180) *
    Math.sin(dLon/2) * Math.sin(dLon/2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1-a));
  return R * c;
}

function recomputeListingRating(listingId) {
  const aggregate = db.prepare(`
    SELECT COALESCE(AVG(rating), 0) AS averageRating, COUNT(*) AS reviewCount
    FROM reviews
    WHERE listingId = ?
  `).get(listingId);

  db.prepare(`
    UPDATE listings
    SET rating = ?, reviews = ?
    WHERE id = ?
  `).run(Number(aggregate.averageRating || 0).toFixed(1), Number(aggregate.reviewCount || 0), listingId);
}

export function getReviewByBookingId(bookingId) {
  return db.prepare('SELECT * FROM reviews WHERE bookingId = ?').get(bookingId);
}

export function createListingReview({ bookingId, listingId, reviewerUserId, ownerUserId, rating, comment }) {
  const existing = getReviewByBookingId(bookingId);
  if (existing) return null;

  const result = db.prepare(`
    INSERT INTO reviews (bookingId, listingId, reviewerUserId, ownerUserId, rating, comment, createdAt)
    VALUES (?, ?, ?, ?, ?, ?, ?)
  `).run(
    bookingId,
    listingId,
    reviewerUserId,
    ownerUserId || null,
    Number(rating),
    String(comment || '').trim(),
    new Date().toISOString(),
  );

  recomputeListingRating(listingId);
  return db.prepare('SELECT * FROM reviews WHERE id = ?').get(result.lastInsertRowid);
}

export function getListingReviews(listingId) {
  return db.prepare('SELECT * FROM reviews WHERE listingId = ? ORDER BY datetime(createdAt) DESC, id DESC').all(listingId);
}

export function getReviewsByReviewerUser(reviewerUserId) {
  return db.prepare(`
    SELECT r.*, l.name AS listingName
    FROM reviews r
    JOIN listings l ON l.id = r.listingId
    WHERE r.reviewerUserId = ?
    ORDER BY datetime(r.createdAt) DESC, r.id DESC
  `).all(reviewerUserId);
}

export function awardOnTimeReturnPoints(userId, points = 25) {
  const normalizedUserId = Number(userId);
  const normalizedPoints = Math.max(0, Number(points || 0));
  if (!normalizedUserId || normalizedPoints <= 0) return null;

  const existing = getUserById(normalizedUserId);
  if (!existing) return null;

  db.prepare(`
    UPDATE users
    SET reputationScore = COALESCE(reputationScore, 0) + ?,
        onTimeReturns = COALESCE(onTimeReturns, 0) + 1
    WHERE id = ?
  `).run(normalizedPoints, normalizedUserId);

  return getUserById(normalizedUserId);
}

export function awardGoodReviewPoints(userId, points = 15) {
  const normalizedUserId = Number(userId);
  const normalizedPoints = Math.max(0, Number(points || 0));
  if (!normalizedUserId || normalizedPoints <= 0) return null;

  const existing = getUserById(normalizedUserId);
  if (!existing) return null;

  db.prepare(`
    UPDATE users
    SET reputationScore = COALESCE(reputationScore, 0) + ?,
        goodReviewsReceived = COALESCE(goodReviewsReceived, 0) + 1
    WHERE id = ?
  `).run(normalizedPoints, normalizedUserId);

  return getUserById(normalizedUserId);
}

export function getReputationProfile(userId) {
  const user = getUserById(Number(userId));
  if (!user) return null;

  return {
    userId: user.id,
    fullName: user.fullName,
    score: user.reputationScore,
    level: user.reputationLevel,
    label: user.reputationLabel,
    benefits: user.reputationBenefits,
    priorityAccess: user.priorityAccess,
    discountPercent: user.discountPercent,
    onTimeReturns: user.onTimeReturns,
    goodReviewsReceived: user.goodReviewsReceived,
  };
}

export function createBookingMessage({ bookingId, senderUserId, receiverUserId, body }) {
  const result = db.prepare(`
    INSERT INTO messages (bookingId, senderUserId, receiverUserId, body, createdAt)
    VALUES (?, ?, ?, ?, ?)
  `).run(
    bookingId,
    senderUserId,
    receiverUserId || null,
    String(body || '').trim(),
    new Date().toISOString(),
  );

  return db.prepare('SELECT * FROM messages WHERE id = ?').get(result.lastInsertRowid);
}

export function getBookingMessages(bookingId) {
  return db.prepare('SELECT * FROM messages WHERE bookingId = ? ORDER BY datetime(createdAt) ASC, id ASC').all(bookingId);
}

export function getChamaGroups() {
  return db.prepare('SELECT * FROM chama_groups ORDER BY id ASC').all();
}

export function contributeToChama(chamaId, amount) {
  const current = db.prepare('SELECT * FROM chama_groups WHERE id = ?').get(chamaId);
  if (!current) return null;

  const updatedSavings = Number(current.savings) + Number(amount);
  const updatedBalance = Number(current.myBalance) + Number(amount);

  db.prepare('UPDATE chama_groups SET savings = ?, myBalance = ? WHERE id = ?').run(updatedSavings, updatedBalance, chamaId);
  return db.prepare('SELECT * FROM chama_groups WHERE id = ?').get(chamaId);
}

export function addTransaction(transaction) {
  const result = db.prepare(`
    INSERT INTO transactions (reference, type, amount, status, method, createdAt)
    VALUES (@reference, @type, @amount, @status, @method, @createdAt)
  `).run(transaction);

  return db.prepare('SELECT * FROM transactions WHERE id = ?').get(result.lastInsertRowid);
}

export function getTransactions() {
  return db.prepare('SELECT * FROM transactions ORDER BY datetime(createdAt) DESC, id DESC').all();
}

export function getAdminSummary() {
  const usersCount = db.prepare('SELECT COUNT(*) AS count FROM users').get().count;
  const listingsCount = db.prepare('SELECT COUNT(*) AS count FROM listings').get().count;
  const bookingsCount = db.prepare('SELECT COUNT(*) AS count FROM bookings').get().count;
  const transactionsCount = db.prepare('SELECT COUNT(*) AS count FROM transactions').get().count;
  const totalBookingValue = db.prepare('SELECT COALESCE(SUM(total), 0) AS sum FROM bookings').get().sum;
  const totalTransactionsValue = db.prepare('SELECT COALESCE(SUM(amount), 0) AS sum FROM transactions').get().sum;

  return {
    users: usersCount,
    listings: listingsCount,
    bookings: bookingsCount,
    transactions: transactionsCount,
    totalBookingValue,
    totalTransactionsValue,
  };
}

export function getAdminUsers() {
  return mapUsers(db.prepare('SELECT * FROM users ORDER BY id ASC').all());
}

export function updateUserByAdmin(userId, { role, userStatus }) {
  const existing = getUserById(userId);
  if (!existing) return null;

  const safeRole = role && ['admin', 'farmer', 'seeker'].includes(role) ? role : existing.role;
  const safeStatus = userStatus && ['active', 'suspended', 'removed'].includes(userStatus)
    ? userStatus
    : (existing.userStatus || 'active');

  db.prepare(`
    UPDATE users
    SET role = ?, userStatus = ?
    WHERE id = ?
  `).run(safeRole, safeStatus, userId);

  return getUserById(userId);
}

export function removeUserByAdmin(userId) {
  const existing = getUserById(userId);
  if (!existing) return null;

  db.prepare("UPDATE users SET userStatus = 'removed' WHERE id = ?").run(userId);
  return getUserById(userId);
}

export function getAdminListings() {
  return mapListings(db.prepare('SELECT * FROM listings ORDER BY id DESC').all());
}

export function moderateListingStatus({ listingId, status }) {
  const existing = getListingById(listingId);
  if (!existing) return null;

  const safeStatus = ['active', 'pending', 'rejected', 'suspended'].includes(String(status || '').trim())
    ? String(status).trim()
    : null;

  if (!safeStatus) return null;

  const isAvailable = safeStatus === 'active' ? 1 : 0;
  db.prepare('UPDATE listings SET status = ?, available = ? WHERE id = ?')
    .run(safeStatus, isAvailable, listingId);

  return getListingById(listingId);
}

export function createDispute({ bookingId, listingId, raisedByUserId, againstUserId, category, description }) {
  const result = db.prepare(`
    INSERT INTO disputes (
      bookingId, listingId, raisedByUserId, againstUserId, category, description, status, createdAt
    ) VALUES (?, ?, ?, ?, ?, ?, 'open', ?)
  `).run(
    bookingId || null,
    listingId || null,
    Number(raisedByUserId),
    againstUserId || null,
    String(category || 'general').trim(),
    String(description || '').trim(),
    new Date().toISOString(),
  );

  return db.prepare('SELECT * FROM disputes WHERE id = ?').get(result.lastInsertRowid);
}

export function getDisputes({ status } = {}) {
  if (status) {
    return db
      .prepare('SELECT * FROM disputes WHERE status = ? ORDER BY datetime(createdAt) DESC, id DESC')
      .all(status);
  }

  return db.prepare('SELECT * FROM disputes ORDER BY datetime(createdAt) DESC, id DESC').all();
}

export function resolveDispute({ disputeId, resolvedByUserId, resolutionNote, status = 'resolved' }) {
  const existing = db.prepare('SELECT * FROM disputes WHERE id = ?').get(disputeId);
  if (!existing) return null;

  const finalStatus = ['resolved', 'rejected'].includes(status) ? status : 'resolved';

  db.prepare(`
    UPDATE disputes
    SET status = ?, resolutionNote = ?, resolvedByUserId = ?, resolvedAt = ?
    WHERE id = ?
  `).run(
    finalStatus,
    String(resolutionNote || '').trim(),
    Number(resolvedByUserId),
    new Date().toISOString(),
    disputeId,
  );

  return db.prepare('SELECT * FROM disputes WHERE id = ?').get(disputeId);
}

export function getSystemSettings() {
  const rows = db.prepare('SELECT * FROM system_settings ORDER BY key ASC').all();
  return rows.reduce((acc, row) => {
    acc[row.key] = row.value;
    return acc;
  }, {});
}

export function updateSystemSetting({ key, value }) {
  if (!key) return null;

  db.prepare(`
    INSERT INTO system_settings (key, value, updatedAt)
    VALUES (?, ?, ?)
    ON CONFLICT(key) DO UPDATE SET value = excluded.value, updatedAt = excluded.updatedAt
  `).run(
    String(key).trim(),
    String(value),
    new Date().toISOString(),
  );

  return db.prepare('SELECT * FROM system_settings WHERE key = ?').get(String(key).trim());
}

export function getAdminBookings() {
  return getBookings();
}

export function getAdminTransactions() {
  return getTransactions();
}

export { db };
