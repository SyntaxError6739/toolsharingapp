import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { SafeAreaView, StatusBar, Text, TouchableOpacity, View, useWindowDimensions } from 'react-native';
import AuthScreen from './src/screens/AuthScreen';
import AdminDashboardScreen from './src/screens/AdminDashboardScreen';
import NavBar from './src/components/NavBar';
import BookingScreen from './src/screens/BookingScreen';
import BookingThreadScreen from './src/screens/BookingThreadScreen';
import ChamaScreen from './src/screens/ChamaScreen';
import CommunityLogisticsScreen from './src/screens/CommunityLogisticsScreen';
import ClaimAccountScreen from './src/screens/ClaimAccountScreen';
import HomeScreen from './src/screens/HomeScreen';
import FarmerDashboardScreen from './src/screens/FarmerDashboardScreen';
import KnowledgeHubScreen from './src/screens/KnowledgeHubScreen';
import ToolSeekerDashboardScreen from './src/screens/ToolSeekerDashboardScreen';
import ListingDetailScreen from './src/screens/ListingDetailScreen';
import ListingsScreen from './src/screens/ListingsScreen';
import ProfileScreen from './src/screens/ProfileScreen';
import RegisterScreen from './src/screens/RegisterScreen';
import SmartMatchingScreen from './src/screens/SmartMatchingScreen';
import UssdScreen from './src/screens/UssdScreen';
import { appStyles as styles } from './src/styles/appStyles';
import { chamaGroups as fallbackChamaGroups, listings as fallbackListings, navItems, ussdFlow, videos as fallbackVideos } from './src/data/mockData';

const API_BASE_URL = process.env.EXPO_PUBLIC_API_BASE_URL || 'http://localhost:4000';

function inferModeFromCategory(category) {
  return ['tools', 'irrigation-tools', 'personnel'].includes(category) ? 'hire' : 'buy';
}

function normalizePhone(phone) {
  const raw = String(phone || '').trim();
  if (!raw) return '';

  if (!/^\+?[0-9\s()-]+$/.test(raw)) return '';

  const digits = raw.replace(/\D/g, '');
  if (!digits || digits.length < 9) return '';

  if (digits.startsWith('254') && digits.length === 12) return digits;
  if (digits.startsWith('0') && digits.length === 10) return `254${digits.slice(1)}`;
  if (digits.startsWith('7') && digits.length === 9) return `254${digits}`;

  return '';
}

function getDashboardByRole(role) {
  if (role === 'farmer') return 'farmer-dashboard';
  if (role === 'seeker') return 'seeker-dashboard';
  if (role === 'admin') return 'profile';
  return 'profile';
}

export default function App() {
  const { width } = useWindowDimensions();
  const isMobileHeader = width < 820;

  const [screen, setScreen] = useState('home');
  const [activeFilter, setActiveFilter] = useState('all');
  const [selectedListing, setSelectedListing] = useState(null);
  const [bookingStep, setBookingStep] = useState(1);
  const [days, setDays] = useState(1);
  const [selectedProvince, setSelectedProvince] = useState('');
  const [selectedCounty, setSelectedCounty] = useState('');
  const [ussdStep, setUssdStep] = useState(0);
  const [ussdInput, setUssdInput] = useState('');
  const [authUser, setAuthUser] = useState(null);
  const [listingData, setListingData] = useState(fallbackListings);
  const [chamaData, setChamaData] = useState(fallbackChamaGroups);
  const [transactionsData, setTransactionsData] = useState([]);
  const [bookingsData, setBookingsData] = useState([]);
  const [selectedThreadBooking, setSelectedThreadBooking] = useState(null);
  const [verificationStatus, setVerificationStatus] = useState(null);
  const isAuthScreen = screen === 'login' || screen === 'register' || screen === 'claim';

  const authHeaders = useMemo(() => {
    if (!authUser?.id) return {};
    return { Authorization: `Bearer demo-token-${authUser.id}` };
  }, [authUser?.id]);

  const filteredNavItems = useMemo(() => {
    return navItems.filter((item) => {
      if (item.id === 'admin-dashboard') {
        return authUser?.role === 'admin';
      }

      if (item.id === 'farmer-dashboard') {
        return authUser?.role === 'farmer' || authUser?.role === 'admin';
      }

      if (item.id === 'seeker-dashboard') {
        return authUser?.role === 'seeker' || authUser?.role === 'admin';
      }

      if (item.id === 'mylistings') {
        return false;
      }

      if (item.id === 'login') {
        return !authUser?.id;
      }

      return true;
    });
  }, [authUser?.id, authUser?.role]);

  const fetchTransactions = useCallback(async () => {
    try {
      const response = await fetch(`${API_BASE_URL}/api/transactions`);
      if (!response.ok) {
        return { ok: false, message: 'Failed to load transactions.' };
      }

      const payload = await response.json();
      if (Array.isArray(payload?.data)) {
        setTransactionsData(payload.data);
        return { ok: true, message: `Loaded ${payload.data.length} transactions.` };
      }

      return { ok: false, message: 'No transaction data available.' };
    } catch {
      return { ok: false, message: 'Could not refresh transactions. Check backend server.' };
    }
  }, []);

  const fetchMyBookings = useCallback(async () => {
    if (!authUser?.id) {
      setBookingsData([]);
      return { ok: false, message: 'No signed in user.' };
    }

    try {
      const response = await fetch(`${API_BASE_URL}/api/bookings/mine`, {
        headers: { ...authHeaders },
      });

      if (!response.ok) {
        return { ok: false, message: 'Failed to load booking requests.' };
      }

      const payload = await response.json();
      if (Array.isArray(payload?.data)) {
        setBookingsData(payload.data);
        return { ok: true, message: `Loaded ${payload.data.length} bookings.` };
      }

      setBookingsData([]);
      return { ok: false, message: 'No booking data available.' };
    } catch {
      return { ok: false, message: 'Could not load bookings. Check backend server.' };
    }
  }, [authHeaders, authUser?.id]);

  const fetchVerificationStatus = useCallback(async () => {
    if (!authUser?.id) {
      setVerificationStatus(null);
      return { ok: false, message: 'No signed in user.' };
    }

    try {
      const response = await fetch(`${API_BASE_URL}/api/verification/status`, {
        headers: { ...authHeaders },
      });
      const payload = await response.json();
      if (!response.ok) {
        return { ok: false, message: payload?.message || 'Failed to load verification status.' };
      }

      setVerificationStatus(payload?.data || null);
      return { ok: true, message: 'Verification status loaded.' };
    } catch {
      return { ok: false, message: 'Could not load verification status.' };
    }
  }, [authHeaders, authUser?.id]);

  useEffect(() => {
    const fallbackByName = new Map(fallbackListings.map((entry) => [entry.name, entry]));

    const normalizeListing = (entry) => {
      const fallback = fallbackByName.get(entry.name) || {};
      const category = entry.category || fallback.category || 'tools';
      return {
        ...fallback,
        ...entry,
        category,
        mode: entry.mode || fallback.mode || inferModeFromCategory(category),
        county: entry.county || fallback.county || entry.location || 'Nakuru',
        image: entry.image || fallback.image || 'https://images.unsplash.com/photo-1581578017426-f0b5a6849c59?w=400&q=80',
      };
    };

    const fetchAppData = async () => {
      try {
        const [listingsResponse, chamasResponse] = await Promise.allSettled([
          fetch(`${API_BASE_URL}/api/listings`),
          fetch(`${API_BASE_URL}/api/chamas`),
        ]);

        if (listingsResponse.status === 'fulfilled' && listingsResponse.value.ok) {
          const payload = await listingsResponse.value.json();
          if (Array.isArray(payload?.data) && payload.data.length) {
            setListingData(payload.data.map(normalizeListing));
          }
        }

        if (chamasResponse.status === 'fulfilled' && chamasResponse.value.ok) {
          const payload = await chamasResponse.value.json();
          if (Array.isArray(payload?.data) && payload.data.length) {
            setChamaData(payload.data);
          }
        }

        await fetchTransactions();
      } catch {
        setListingData(fallbackListings);
        setChamaData(fallbackChamaGroups);
        setTransactionsData([]);
      }
    };

    fetchAppData();
  }, [fetchTransactions]);

  useEffect(() => {
    if (!authUser?.id) {
      setBookingsData([]);
      setVerificationStatus(null);
      return;
    }

    fetchMyBookings();
    fetchVerificationStatus();
  }, [authUser?.id, fetchMyBookings, fetchVerificationStatus]);

  const filteredListings = useMemo(() => {
    const base = selectedCounty
      ? listingData.filter((item) => item.county === selectedCounty)
      : listingData;

    if (activeFilter === 'all') return base;
    return base.filter((item) => item.category === activeFilter);
  }, [activeFilter, selectedCounty, listingData]);

  const openBooking = (item) => {
    setSelectedListing(item);
    setDays(1);
    setBookingStep(1);
    setScreen('booking');
  };

  const openListingDetails = (item) => {
    setSelectedListing(item);
    setScreen('listing-detail');
  };

  const openBookingThread = (booking) => {
    setSelectedThreadBooking(booking);
    setScreen('booking-thread');
  };

  const backToHome = () => {
    setBookingStep(1);
    setScreen('home');
  };

  const handleSignIn = async ({ username, password }) => {
    const rawIdentifier = String(username || '').trim();
    const normalizedPhone = normalizePhone(rawIdentifier);
    const normalizedUsername = rawIdentifier.toLowerCase();
    const normalizedPassword = String(password || '').trim();

    if (!rawIdentifier || !normalizedPassword) {
      return { ok: false, message: 'Enter username and password.' };
    }

    try {
      const response = await fetch(`${API_BASE_URL}/api/auth/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ username: normalizedUsername, phone: normalizedPhone || undefined, password: normalizedPassword }),
      });

      const payload = await response.json();
      if (!response.ok) {
        return { ok: false, message: payload?.message || 'Login failed.' };
      }

      const backendUser = payload?.user;
      const user = {
        id: backendUser?.id,
        username: backendUser?.username || normalizedUsername,
        phone: backendUser?.phone || '',
        fullName: backendUser?.fullName || 'User',
        county: backendUser?.county || 'Kenya',
        role: backendUser?.role || 'seeker',
        trialDaysLeft: backendUser?.trialDaysLeft,
        registrationPaid: backendUser?.registrationPaid,
        rating: backendUser?.rating,
        reviews: backendUser?.reviews,
        reputationScore: backendUser?.reputationScore ?? 0,
        onTimeReturns: backendUser?.onTimeReturns ?? 0,
        goodReviewsReceived: backendUser?.goodReviewsReceived ?? 0,
        reputationLevel: backendUser?.reputationLevel || 'sprout',
        reputationLabel: backendUser?.reputationLabel || 'Sprout Member',
        reputationBenefits: Array.isArray(backendUser?.reputationBenefits) ? backendUser.reputationBenefits : [],
        priorityAccess: Boolean(backendUser?.priorityAccess),
        discountPercent: Number(backendUser?.discountPercent || 0),
      };
      setAuthUser(user);
      return { ok: true, message: `Signed in as ${user.fullName}.`, user };
    } catch {
      if (normalizedUsername === 'admin' && normalizedPassword === 'admin123') {
        const user = {
          id: 99,
          username: 'admin',
          phone: '254745362181',
          fullName: 'FarmLink Admin',
          county: 'Nairobi',
          role: 'admin',
          trialDaysLeft: 0,
          registrationPaid: true,
          rating: 5,
          reviews: 999,
          reputationScore: 0,
          onTimeReturns: 0,
          goodReviewsReceived: 0,
          reputationLevel: 'sprout',
          reputationLabel: 'Sprout Member',
          reputationBenefits: [],
          priorityAccess: false,
          discountPercent: 0,
        };
        setAuthUser(user);
        return { ok: true, message: 'Signed in (offline fallback mode).', user };
      }

      if (normalizedUsername === 'farmer1' && normalizedPassword === 'farmer123') {
        const user = {
          id: 1,
          username: 'farmer1',
          phone: '254722000000',
          fullName: 'Grace Wanjiku',
          county: 'Nakuru',
          role: 'farmer',
          trialDaysLeft: 2,
          registrationPaid: false,
          rating: 4.8,
          reviews: 41,
          reputationScore: 0,
          onTimeReturns: 0,
          goodReviewsReceived: 0,
          reputationLevel: 'sprout',
          reputationLabel: 'Sprout Member',
          reputationBenefits: [],
          priorityAccess: false,
          discountPercent: 0,
        };
        setAuthUser(user);
        return { ok: true, message: 'Signed in (offline fallback mode).', user };
      }

      if (normalizedUsername === 'seeker1' && normalizedPassword === 'seeker123') {
        const user = {
          id: 2,
          username: 'seeker1',
          phone: '254700000222',
          fullName: 'David Ochieng',
          county: 'Kisumu',
          role: 'seeker',
          trialDaysLeft: 30,
          registrationPaid: false,
          rating: 4.5,
          reviews: 6,
          reputationScore: 0,
          onTimeReturns: 0,
          goodReviewsReceived: 0,
          reputationLevel: 'sprout',
          reputationLabel: 'Sprout Member',
          reputationBenefits: [],
          priorityAccess: false,
          discountPercent: 0,
        };
        setAuthUser(user);
        return { ok: true, message: 'Signed in (offline fallback mode).', user };
      }

      return { ok: false, message: 'Backend unavailable. Start server at port 4000.' };
    }
  };

  const handleRegister = async ({ fullName, phone, username, password, county, role }, modeLabel) => {
    const normalizedFullName = String(fullName || '').trim();
    const normalizedPhone = normalizePhone(phone);
    const normalizedUsername = String(username || '').trim().toLowerCase();
    const normalizedPassword = String(password || '').trim();
    const normalizedCounty = String(county || '').trim();
    const normalizedRole = ['admin', 'farmer', 'seeker'].includes(role) ? role : 'seeker';

    if (!normalizedFullName || !normalizedPhone || !normalizedUsername || !normalizedPassword) {
      return { ok: false, message: 'Enter full name, phone number, username and password.' };
    }

    try {
      const response = await fetch(`${API_BASE_URL}/api/auth/register`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          fullName: normalizedFullName,
          phone: normalizedPhone,
          username: normalizedUsername,
          password: normalizedPassword,
          county: normalizedCounty || 'Kenya',
          role: normalizedRole,
        }),
      });

      const payload = await response.json();
      if (!response.ok) {
        return { ok: false, message: payload?.message || 'Registration failed.' };
      }

      const backendUser = payload?.user;
      const user = {
        id: backendUser?.id,
        username: backendUser?.username || normalizedUsername,
        phone: backendUser?.phone || normalizedPhone,
        fullName: backendUser?.fullName || normalizedFullName,
        county: backendUser?.county || normalizedCounty || 'Kenya',
        role: backendUser?.role || normalizedRole,
        trialDaysLeft: backendUser?.trialDaysLeft,
        registrationPaid: backendUser?.registrationPaid,
        rating: backendUser?.rating,
        reviews: backendUser?.reviews,
        reputationScore: backendUser?.reputationScore ?? 0,
        onTimeReturns: backendUser?.onTimeReturns ?? 0,
        goodReviewsReceived: backendUser?.goodReviewsReceived ?? 0,
        reputationLevel: backendUser?.reputationLevel || 'sprout',
        reputationLabel: backendUser?.reputationLabel || 'Sprout Member',
        reputationBenefits: Array.isArray(backendUser?.reputationBenefits) ? backendUser.reputationBenefits : [],
        priorityAccess: Boolean(backendUser?.priorityAccess),
        discountPercent: Number(backendUser?.discountPercent || 0),
      };
      setAuthUser(user);
      return { ok: true, message: `${modeLabel} successful. Welcome ${user.fullName}!`, user };
    } catch {
      const user = {
        id: Date.now(),
        username: normalizedUsername,
        phone: normalizedPhone,
        fullName: normalizedFullName,
        county: normalizedCounty || 'Kenya',
        role: normalizedRole,
        trialDaysLeft: 30,
        registrationPaid: false,
        reputationScore: 0,
        onTimeReturns: 0,
        goodReviewsReceived: 0,
        reputationLevel: 'sprout',
        reputationLabel: 'Sprout Member',
        reputationBenefits: [],
        priorityAccess: false,
        discountPercent: 0,
      };
      setAuthUser(user);
      return { ok: true, message: `${modeLabel} successful (offline mode). Welcome ${user.fullName}!`, user };
    }
  };

  const handleRegistrationPayment = async () => {
    if (!authUser?.id) {
      setScreen('login');
      return { ok: false, message: 'Sign in first to pay registration.' };
    }

    try {
      const response = await fetch(`${API_BASE_URL}/api/payments/registration`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ userId: authUser.id }),
      });
      const payload = await response.json();

      if (!response.ok) {
        return { ok: false, message: payload?.message || 'Payment failed.' };
      }

      const updatedUser = payload?.data?.user;
      if (updatedUser) {
        setAuthUser((prev) => ({
          ...prev,
          id: updatedUser.id,
          username: updatedUser.username || prev?.username,
          phone: updatedUser.phone || prev?.phone,
          fullName: updatedUser.fullName || prev?.fullName,
          county: updatedUser.county || prev?.county,
          role: updatedUser.role || prev?.role || 'user',
          trialDaysLeft: updatedUser.trialDaysLeft,
          registrationPaid: updatedUser.registrationPaid,
          rating: updatedUser.rating,
          reviews: updatedUser.reviews,
          reputationScore: updatedUser.reputationScore ?? prev?.reputationScore ?? 0,
          onTimeReturns: updatedUser.onTimeReturns ?? prev?.onTimeReturns ?? 0,
          goodReviewsReceived: updatedUser.goodReviewsReceived ?? prev?.goodReviewsReceived ?? 0,
          reputationLevel: updatedUser.reputationLevel || prev?.reputationLevel || 'sprout',
          reputationLabel: updatedUser.reputationLabel || prev?.reputationLabel || 'Sprout Member',
          reputationBenefits: Array.isArray(updatedUser.reputationBenefits)
            ? updatedUser.reputationBenefits
            : (prev?.reputationBenefits || []),
          priorityAccess: updatedUser.priorityAccess ?? prev?.priorityAccess ?? false,
          discountPercent: Number(updatedUser.discountPercent ?? prev?.discountPercent ?? 0),
        }));
      }

      await fetchTransactions();

      return {
        ok: true,
        message: `Registration payment confirmed (${payload?.data?.reference || 'reference issued'}).`,
      };
    } catch {
      setAuthUser((prev) => (prev ? { ...prev, registrationPaid: true } : prev));
      await fetchTransactions();
      return { ok: true, message: 'Payment marked as completed (offline mode).' };
    }
  };

  const handleLogout = () => {
    setAuthUser(null);
    setBookingsData([]);
    setVerificationStatus(null);
    setScreen('home');
    return { ok: true, message: 'You are now logged out.' };
  };

  const handleVerifyUser = async ({ channel, email }) => {
    if (!authUser?.id) {
      setScreen('login');
      return { ok: false, message: 'Log in first.' };
    }

    try {
      await fetch(`${API_BASE_URL}/api/verification/request`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...authHeaders,
        },
        body: JSON.stringify({ channel }),
      });

      const response = await fetch(`${API_BASE_URL}/api/verification/confirm`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...authHeaders,
        },
        body: JSON.stringify({
          channel,
          code: '123456',
          email,
        }),
      });

      const payload = await response.json();
      if (!response.ok) {
        return { ok: false, message: payload?.message || 'Verification failed.' };
      }

      await fetchVerificationStatus();
      return { ok: true, message: payload?.message || 'Verification successful.' };
    } catch {
      return { ok: false, message: 'Backend unavailable. Could not verify user.' };
    }
  };

  const handleCreateListing = async (payload) => {
    if (!authUser) {
      setScreen('login');
      return { ok: false, message: 'Log in first to create a listing.' };
    }

    if (!['farmer', 'admin'].includes(authUser.role)) {
      return { ok: false, message: 'Only farmers and admins can create listings.' };
    }

    const listingPayload = {
      name: String(payload?.name || '').trim(),
      location: String(payload?.location || '').trim(),
      county: String(payload?.county || authUser.county || 'Kenya').trim(),
      price: Number(payload?.price || 0),
      unit: String(payload?.unit || '').trim(),
      category: String(payload?.category || '').trim(),
      mode: String(payload?.mode || '').trim() || undefined,
      available: payload?.available !== false,
      quantity: Number(payload?.quantity || 1),
      description: String(payload?.description || '').trim(),
      image: String(payload?.image || '').trim() || null,
    };

    if (!listingPayload.name || !listingPayload.location || !listingPayload.unit || !listingPayload.category || listingPayload.price <= 0) {
      return { ok: false, message: 'Provide listing name, location, category, unit and valid price.' };
    }

    try {
      const response = await fetch(`${API_BASE_URL}/api/listings`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...authHeaders,
        },
        body: JSON.stringify(listingPayload),
      });

      const payload = await response.json();
      if (!response.ok) {
        return { ok: false, message: payload?.message || 'Failed to create listing.' };
      }

      const listing = payload?.data;
      if (listing) {
        setListingData((prev) => {
          const exists = prev.some((entry) => entry.id === listing.id);
          if (exists) return prev;
          return [listing, ...prev];
        });
      }

      await fetchMyBookings();
      setScreen('mylistings');
      return { ok: true, message: 'Listing created and published.' };
    } catch {
      return { ok: false, message: 'Backend unavailable. Could not create listing.' };
    }
  };

  const handleBookingDecision = async ({ bookingId, status, decisionNote = '' }) => {
    if (!authUser?.id) {
      setScreen('login');
      return { ok: false, message: 'Log in first.' };
    }

    try {
      const response = await fetch(`${API_BASE_URL}/api/bookings/${bookingId}/status`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          ...authHeaders,
        },
        body: JSON.stringify({ status, decisionNote }),
      });

      const payload = await response.json();
      if (!response.ok) {
        return { ok: false, message: payload?.message || 'Failed to update booking.' };
      }

      await Promise.all([fetchMyBookings(), fetchTransactions()]);
      return { ok: true, message: payload?.message || 'Booking updated.' };
    } catch {
      return { ok: false, message: 'Backend unavailable. Could not update booking.' };
    }
  };

  const handleBookingPayment = async ({ bookingId }) => {
    if (!authUser?.id) {
      setScreen('login');
      return { ok: false, message: 'Log in first.' };
    }

    try {
      const response = await fetch(`${API_BASE_URL}/api/bookings/${bookingId}/pay`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...authHeaders,
        },
      });

      const payload = await response.json();
      if (!response.ok) {
        return { ok: false, message: payload?.message || 'Failed to confirm payment.' };
      }

      await Promise.all([fetchMyBookings(), fetchTransactions()]);
      return { ok: true, message: payload?.message || 'Payment confirmed.' };
    } catch {
      return { ok: false, message: 'Backend unavailable. Could not confirm payment.' };
    }
  };

  const handleSubmitBookingReview = async ({ bookingId, rating, comment }) => {
    if (!authUser?.id) {
      setScreen('login');
      return { ok: false, message: 'Log in first.' };
    }

    try {
      const response = await fetch(`${API_BASE_URL}/api/bookings/${bookingId}/review`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...authHeaders,
        },
        body: JSON.stringify({ rating, comment }),
      });

      const payload = await response.json();
      if (!response.ok) {
        return { ok: false, message: payload?.message || 'Failed to submit review.' };
      }

      await fetchMyBookings();
      return { ok: true, message: payload?.message || 'Review submitted.' };
    } catch {
      return { ok: false, message: 'Backend unavailable. Could not submit review.' };
    }
  };

  const handleSendBookingMessage = async ({ bookingId, body }) => {
    if (!authUser?.id) {
      setScreen('login');
      return { ok: false, message: 'Log in first.' };
    }

    try {
      const response = await fetch(`${API_BASE_URL}/api/bookings/${bookingId}/messages`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...authHeaders,
        },
        body: JSON.stringify({ body }),
      });

      const payload = await response.json();
      if (!response.ok) {
        return { ok: false, message: payload?.message || 'Failed to send message.' };
      }

      return { ok: true, message: payload?.message || 'Message sent.' };
    } catch {
      return { ok: false, message: 'Backend unavailable. Could not send message.' };
    }
  };

  const handleGetBookingMessages = async ({ bookingId }) => {
    if (!authUser?.id) {
      setScreen('login');
      return { ok: false, message: 'Log in first.', data: [] };
    }

    try {
      const response = await fetch(`${API_BASE_URL}/api/bookings/${bookingId}/messages`, {
        headers: {
          ...authHeaders,
        },
      });

      const payload = await response.json();
      if (!response.ok) {
        return { ok: false, message: payload?.message || 'Failed to load thread.', data: [] };
      }

      return {
        ok: true,
        message: `Loaded ${Array.isArray(payload?.data) ? payload.data.length : 0} messages.`,
        data: Array.isArray(payload?.data) ? payload.data : [],
      };
    } catch {
      return { ok: false, message: 'Backend unavailable. Could not load thread.', data: [] };
    }
  };

  const handleClaimAccount = async ({ fullName, phone, username, password }) => {
    const normalizedPhone = normalizePhone(phone);
    const normalizedUsername = String(username || '').trim().toLowerCase();
    const normalizedPassword = String(password || '').trim();
    const normalizedFullName = String(fullName || '').trim();

    if (!normalizedPhone || !normalizedUsername || !normalizedPassword) {
      return { ok: false, message: 'Enter phone number, username and password.' };
    }

    try {
      const response = await fetch(`${API_BASE_URL}/api/auth/claim-account`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          phone: normalizedPhone,
          fullName: normalizedFullName,
          username: normalizedUsername,
          password: normalizedPassword,
        }),
      });

      const payload = await response.json();
      if (!response.ok) {
        return { ok: false, message: payload?.message || 'Could not update credentials.' };
      }

      const backendUser = payload?.user;
      const user = {
        id: backendUser?.id,
        username: backendUser?.username || normalizedUsername,
        phone: backendUser?.phone || normalizedPhone,
        fullName: backendUser?.fullName || normalizedFullName || 'User',
        county: backendUser?.county || 'Kenya',
        role: backendUser?.role || 'seeker',
        trialDaysLeft: backendUser?.trialDaysLeft,
        registrationPaid: backendUser?.registrationPaid,
        rating: backendUser?.rating,
        reviews: backendUser?.reviews,
        reputationScore: backendUser?.reputationScore ?? 0,
        onTimeReturns: backendUser?.onTimeReturns ?? 0,
        goodReviewsReceived: backendUser?.goodReviewsReceived ?? 0,
        reputationLevel: backendUser?.reputationLevel || 'sprout',
        reputationLabel: backendUser?.reputationLabel || 'Sprout Member',
        reputationBenefits: Array.isArray(backendUser?.reputationBenefits) ? backendUser.reputationBenefits : [],
        priorityAccess: Boolean(backendUser?.priorityAccess),
        discountPercent: Number(backendUser?.discountPercent || 0),
      };

      setAuthUser(user);
      setScreen(getDashboardByRole(user?.role));
      return { ok: true, message: payload?.message || 'Credentials updated successfully.', user };
    } catch {
      return { ok: false, message: 'Backend unavailable. Start server at port 4000.' };
    }
  };

  return (
    <SafeAreaView style={styles.container}>
      <StatusBar barStyle='light-content' />

      <View style={styles.phoneFrame}>
        {!isAuthScreen ? (
          <>
            <View style={[styles.topBar, isMobileHeader ? styles.topBarMobile : null]}>
              <View style={styles.topBarBrandWrap}>
                <View style={styles.topLogoCircle}>
                  <Text style={styles.topLogoEmoji}>🌱</Text>
                </View>
                <View>
                  <Text style={styles.topBarBrand}>FarmLink</Text>
                  {!isMobileHeader ? <Text style={styles.topBarSubtitle}>Community Seed & Tool Sharing</Text> : null}
                  {authUser?.role === 'admin' ? (
                    <View style={styles.adminBadgeTop}>
                      <Text style={styles.adminBadgeTopText}>ADMIN MODE</Text>
                    </View>
                  ) : null}
                </View>
              </View>
              <NavBar navItems={filteredNavItems} activeScreen={screen} onChange={setScreen} isMobile={isMobileHeader} />
            </View>

            {authUser?.registrationPaid ? (
              <View style={styles.activeBanner}>
                <Text style={styles.activeBannerText}>✅ Registration Active · Your account is fully unlocked.</Text>
                <TouchableOpacity onPress={() => setScreen('profile')}>
                  <Text style={styles.activeBannerLink}>View profile</Text>
                </TouchableOpacity>
              </View>
            ) : (
              <View style={styles.trialBanner}>
                <Text style={styles.trialBannerText}>
                  <Text style={styles.trialBannerStrong}>Free Trial:</Text> {authUser?.trialDaysLeft ?? 2} days remaining.
                </Text>
                <TouchableOpacity onPress={() => setScreen('profile')}>
                  <Text style={styles.trialBannerLink}>Upgrade now for 100 KES</Text>
                </TouchableOpacity>
              </View>
            )}
          </>
        ) : null}

        {screen === 'home' ? (
          <HomeScreen
            listings={listingData}
            onOpenBooking={openBooking}
            authUser={authUser}
            selectedProvince={selectedProvince}
            selectedCounty={selectedCounty}
            onSelectProvince={(province) => {
              setSelectedProvince(province);
              setSelectedCounty('');
            }}
            onSelectCounty={setSelectedCounty}
            onBrowse={(filter = 'all') => {
              setActiveFilter(filter);
              setScreen('listings');
            }}
          />
        ) : null}

        {screen === 'listings' ? (
          <ListingsScreen
            activeFilter={activeFilter}
            setActiveFilter={setActiveFilter}
            filteredListings={filteredListings}
            onOpenBooking={openBooking}
            onOpenListingDetails={openListingDetails}
            selectedCounty={selectedCounty}
            selectedProvince={selectedProvince}
          />
        ) : null}

        {screen === 'listing-detail' ? (
          <ListingDetailScreen
            listing={selectedListing}
            onBackToListings={() => setScreen('listings')}
            onBookNow={openBooking}
          />
        ) : null}

        {screen === 'booking' ? (
          <BookingScreen
            selectedListing={selectedListing}
            bookingStep={bookingStep}
            setBookingStep={setBookingStep}
            days={days}
            setDays={setDays}
            onBackToListings={() => setScreen('listings')}
            onBackHome={backToHome}
            authUser={authUser}
            authHeaders={authHeaders}
            onAuthRequired={() => setScreen('login')}
          />
        ) : null}

        {screen === 'chama' ? <ChamaScreen chamaGroups={chamaData} authUser={authUser} onAuthRequired={() => setScreen('login')} /> : null}

        {screen === 'profile' ? (
          <ProfileScreen
            listings={listingData}
            bookings={bookingsData}
            transactions={transactionsData}
            authUser={authUser}
            onOpenAuth={() => setScreen('login')}
            onLogout={handleLogout}
            onPayRegistration={handleRegistrationPayment}
            onRefreshTransactions={fetchTransactions}
            onRefreshBookings={fetchMyBookings}
            onCreateListing={handleCreateListing}
            onBookingDecision={handleBookingDecision}
            onBookingPayment={handleBookingPayment}
            onSubmitBookingReview={handleSubmitBookingReview}
            onSendBookingMessage={handleSendBookingMessage}
            onGetBookingMessages={handleGetBookingMessages}
            onOpenBookingThread={openBookingThread}
            verificationStatus={verificationStatus}
            onVerifyUser={handleVerifyUser}
          />
        ) : null}

        {screen === 'booking-thread' ? (
          <BookingThreadScreen
            booking={selectedThreadBooking}
            authUser={authUser}
            onBack={() => setScreen('profile')}
            onGetBookingMessages={handleGetBookingMessages}
            onSendBookingMessage={handleSendBookingMessage}
          />
        ) : null}

        {screen === 'login' ? (
          <AuthScreen
            authUser={authUser}
            onSignIn={handleSignIn}
            onAuthSuccess={(user) => setScreen(getDashboardByRole(user?.role || authUser?.role))}
            onLogout={handleLogout}
            onGoToRegister={() => setScreen('register')}
            onGoToClaim={() => setScreen('claim')}
          />
        ) : null}

        {screen === 'claim' ? (
          <ClaimAccountScreen
            onClaim={handleClaimAccount}
            onGoToLogin={() => setScreen('login')}
          />
        ) : null}

        {screen === 'register' ? (
          <RegisterScreen
            onRegister={(payload) => handleRegister(payload, 'Registration')}
            onAuthSuccess={(user) => setScreen(getDashboardByRole(user?.role || authUser?.role))}
            onGoToLogin={() => setScreen('login')}
          />
        ) : null}

        {screen === 'ussd' ? (
          <UssdScreen
            ussdFlow={ussdFlow}
            ussdStep={ussdStep}
            setUssdStep={setUssdStep}
            ussdInput={ussdInput}
            setUssdInput={setUssdInput}
          />
        ) : null}

        {screen === 'mylistings' ? (
          <FarmerDashboardScreen
            authUser={authUser}
            authHeaders={authHeaders}
            onAuthRequired={() => setScreen('login')}
          />
        ) : null}

        {screen === 'farmer-dashboard' ? (
          <FarmerDashboardScreen
            authUser={authUser}
            authHeaders={authHeaders}
            onAuthRequired={() => setScreen('login')}
          />
        ) : null}

        {screen === 'seeker-dashboard' ? (
          <ToolSeekerDashboardScreen
            authUser={authUser}
            authHeaders={authHeaders}
            onAuthRequired={() => setScreen('login')}
            onOpenBooking={openBooking}
          />
        ) : null}

        {screen === 'loans' ? (
          <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: '#f3f4f6' }}>
            <Text style={{ fontSize: 48, marginBottom: 12 }}>💰</Text>
            <Text style={{ color: '#111827', fontSize: 22, fontWeight: '800', marginBottom: 6 }}>Loans</Text>
            <Text style={{ color: '#6b7280', fontSize: 15, textAlign: 'center', paddingHorizontal: 32 }}>Chama-backed micro-loans coming soon.</Text>
          </View>
        ) : null}

        {screen === 'training' ? (
          <KnowledgeHubScreen videos={fallbackVideos} />
        ) : null}

        {screen === 'logistics' ? (
          <CommunityLogisticsScreen
            authUser={authUser}
            authHeaders={authHeaders}
          />
        ) : null}

        {screen === 'admin-dashboard' ? (
          <AdminDashboardScreen
            authUser={authUser}
            authHeaders={authHeaders}
          />
        ) : null}

        {screen === 'smart-matching' ? <SmartMatchingScreen /> : null}

      </View>
    </SafeAreaView>
  );
}

