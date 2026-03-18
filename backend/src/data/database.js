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

function mapUser(row) {
  if (!row) return null;
  return {
    ...row,
    registrationPaid: toBool(row.registrationPaid),
  };
}

function mapListing(row) {
  if (!row) return null;
  return {
    ...row,
    available: toBool(row.available),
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
      phone TEXT NOT NULL UNIQUE,
      county TEXT NOT NULL,
      role TEXT NOT NULL DEFAULT 'user',
      trialDaysLeft INTEGER NOT NULL DEFAULT 30,
      registrationPaid INTEGER NOT NULL DEFAULT 0,
      rating REAL NOT NULL DEFAULT 5,
      reviews INTEGER NOT NULL DEFAULT 0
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
      image TEXT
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
      status TEXT NOT NULL,
      createdAt TEXT NOT NULL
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
  `);

  const userCount = db.prepare('SELECT COUNT(*) AS count FROM users').get().count;
  if (userCount === 0) {
    const insertUser = db.prepare(`
      INSERT INTO users (id, fullName, phone, county, role, trialDaysLeft, registrationPaid, rating, reviews)
      VALUES (@id, @fullName, @phone, @county, @role, @trialDaysLeft, @registrationPaid, @rating, @reviews)
    `);

    const insertUsersTransaction = db.transaction((seedUsers) => {
      seedUsers.forEach((user) => {
        insertUser.run({
          ...user,
          registrationPaid: user.registrationPaid ? 1 : 0,
        });
      });
    });

    insertUsersTransaction(users);
  }

  const listingCount = db.prepare('SELECT COUNT(*) AS count FROM listings').get().count;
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
}

initializeDatabase();

export function getUserById(id) {
  return mapUser(db.prepare('SELECT * FROM users WHERE id = ?').get(id));
}

export function getUserByPhone(phone) {
  return mapUser(db.prepare('SELECT * FROM users WHERE phone = ?').get(phone));
}

export function createUser({ fullName, phone, county }) {
  const result = db.prepare(`
    INSERT INTO users (fullName, phone, county, role, trialDaysLeft, registrationPaid, rating, reviews)
    VALUES (?, ?, ?, 'user', 30, 0, 5, 0)
  `).run(fullName, phone, county || 'Unknown');

  return getUserById(result.lastInsertRowid);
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

export function getListingById(id) {
  return mapListing(db.prepare('SELECT * FROM listings WHERE id = ?').get(id));
}

export function createBooking(booking) {
  const result = db.prepare(`
    INSERT INTO bookings (reference, listingId, listingName, owner, days, subtotal, commission, total, phone, collectionDate, status, createdAt)
    VALUES (@reference, @listingId, @listingName, @owner, @days, @subtotal, @commission, @total, @phone, @collectionDate, @status, @createdAt)
  `).run(booking);

  return db.prepare('SELECT * FROM bookings WHERE id = ?').get(result.lastInsertRowid);
}

export function getBookings() {
  return db.prepare('SELECT * FROM bookings ORDER BY datetime(createdAt) DESC, id DESC').all();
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

export function getAdminBookings() {
  return getBookings();
}

export function getAdminTransactions() {
  return getTransactions();
}
