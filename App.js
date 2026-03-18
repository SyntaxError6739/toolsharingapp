import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { SafeAreaView, StatusBar, Text, TouchableOpacity, View, useWindowDimensions } from 'react-native';
import AuthModal from './src/components/AuthModal';
import NavBar from './src/components/NavBar';
import BookingScreen from './src/screens/BookingScreen';
import ChamaScreen from './src/screens/ChamaScreen';
import HomeScreen from './src/screens/HomeScreen';
import ListingsScreen from './src/screens/ListingsScreen';
import ProfileScreen from './src/screens/ProfileScreen';
import UssdScreen from './src/screens/UssdScreen';
import { appStyles as styles } from './src/styles/appStyles';
import { chamaGroups as fallbackChamaGroups, listings as fallbackListings, navItems, ussdFlow, videos } from './src/data/mockData';

const API_BASE_URL = process.env.EXPO_PUBLIC_API_BASE_URL || 'http://localhost:4000';

function inferModeFromCategory(category) {
  return ['tools', 'irrigation-tools', 'personnel'].includes(category) ? 'hire' : 'buy';
}

function normalizePhoneNumber(input) {
  const digits = String(input || '').replace(/\D/g, '');
  if (digits.startsWith('254')) return digits;
  if (digits.startsWith('0') && digits.length === 10) return `254${digits.slice(1)}`;
  if (digits.length === 9) return `254${digits}`;
  return digits;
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
  const [showAuthModal, setShowAuthModal] = useState(false);
  const [listingData, setListingData] = useState(fallbackListings);
  const [chamaData, setChamaData] = useState(fallbackChamaGroups);
  const [transactionsData, setTransactionsData] = useState([]);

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

  const backToHome = () => {
    setBookingStep(1);
    setScreen('home');
  };

  const handleSignIn = async ({ phone }) => {
    const normalizedPhone = normalizePhoneNumber(phone);

    if (!normalizedPhone) {
      return { ok: false, message: 'Enter your phone number.' };
    }

    try {
      const response = await fetch(`${API_BASE_URL}/api/auth/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ phone: normalizedPhone }),
      });

      const payload = await response.json();
      if (!response.ok) {
        return { ok: false, message: payload?.message || 'Login failed.' };
      }

      const backendUser = payload?.user;
      const user = {
        id: backendUser?.id,
        username: backendUser?.phone || normalizedPhone,
        phone: backendUser?.phone || normalizedPhone,
        fullName: backendUser?.fullName || 'Farmer',
        county: backendUser?.county || 'Kenya',
        role: backendUser?.role || 'user',
        trialDaysLeft: backendUser?.trialDaysLeft,
        registrationPaid: backendUser?.registrationPaid,
        rating: backendUser?.rating,
        reviews: backendUser?.reviews,
      };
      setAuthUser(user);
      return { ok: true, message: `Signed in as ${user.fullName}.` };
    } catch {
      if (normalizedPhone === '254722000000') {
        const user = {
          id: 1,
          username: '254722000000',
          phone: '254722000000',
          fullName: 'Grace Wanjiku',
          county: 'Nakuru',
          role: 'user',
          trialDaysLeft: 2,
          registrationPaid: false,
          rating: 4.8,
          reviews: 41,
        };
        setAuthUser(user);
        return { ok: true, message: 'Signed in (offline fallback mode).' };
      }
      return { ok: false, message: 'Backend unavailable. Start server at port 4000.' };
    }
  };

  const handleRegister = async ({ fullName, phone, county }, modeLabel) => {
    const normalizedFullName = String(fullName || '').trim();
    const normalizedPhone = normalizePhoneNumber(phone);
    const normalizedCounty = String(county || '').trim();

    if (!normalizedFullName || !normalizedPhone) {
      return { ok: false, message: 'Enter full name and phone number.' };
    }

    try {
      const response = await fetch(`${API_BASE_URL}/api/auth/register`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          fullName: normalizedFullName,
          phone: normalizedPhone,
          county: normalizedCounty || 'Kenya',
        }),
      });

      const payload = await response.json();
      if (!response.ok) {
        return { ok: false, message: payload?.message || 'Registration failed.' };
      }

      const backendUser = payload?.user;
      const user = {
        id: backendUser?.id,
        username: backendUser?.phone || normalizedPhone,
        phone: backendUser?.phone || normalizedPhone,
        fullName: backendUser?.fullName || normalizedFullName,
        county: backendUser?.county || normalizedCounty || 'Kenya',
        role: backendUser?.role || 'user',
        trialDaysLeft: backendUser?.trialDaysLeft,
        registrationPaid: backendUser?.registrationPaid,
        rating: backendUser?.rating,
        reviews: backendUser?.reviews,
      };
      setAuthUser(user);
      return { ok: true, message: `${modeLabel} successful. Welcome ${user.fullName}!` };
    } catch {
      const user = {
        id: Date.now(),
        username: normalizedPhone,
        phone: normalizedPhone,
        fullName: normalizedFullName,
        county: normalizedCounty || 'Kenya',
        role: 'user',
        trialDaysLeft: 30,
        registrationPaid: false,
      };
      setAuthUser(user);
      return { ok: true, message: `${modeLabel} successful (offline mode). Welcome ${user.fullName}!` };
    }
  };

  const handleRegistrationPayment = async () => {
    if (!authUser?.id) {
      setShowAuthModal(true);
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
          username: updatedUser.phone || prev?.username,
          phone: updatedUser.phone || prev?.phone,
          fullName: updatedUser.fullName || prev?.fullName,
          county: updatedUser.county || prev?.county,
          role: updatedUser.role || prev?.role || 'user',
          trialDaysLeft: updatedUser.trialDaysLeft,
          registrationPaid: updatedUser.registrationPaid,
          rating: updatedUser.rating,
          reviews: updatedUser.reviews,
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
    setScreen('home');
    return { ok: true, message: 'You are now logged out.' };
  };

  const requireAuth = (action) => {
    if (!authUser) {
      setShowAuthModal(true);
      return false;
    }
    if (action) action();
    return true;
  };

  return (
    <SafeAreaView style={styles.container}>
      <StatusBar barStyle='light-content' />

      <AuthModal
        visible={showAuthModal}
        onClose={() => setShowAuthModal(false)}
        onSignIn={async (payload) => {
          const result = await handleSignIn(payload);
          if (result?.ok) setShowAuthModal(false);
          return result;
        }}
        onCreateAccount={async (payload) => {
          const result = await handleRegister(payload, 'Create account');
          if (result?.ok) setShowAuthModal(false);
          return result;
        }}
      />

      <View style={styles.phoneFrame}>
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
          <NavBar navItems={navItems} activeScreen={screen} onChange={setScreen} isMobile={isMobileHeader} />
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
            selectedCounty={selectedCounty}
            selectedProvince={selectedProvince}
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
            onAuthRequired={() => setShowAuthModal(true)}
          />
        ) : null}

        {screen === 'chama' ? <ChamaScreen chamaGroups={chamaData} authUser={authUser} onAuthRequired={() => setShowAuthModal(true)} /> : null}

        {screen === 'profile' ? (
          <ProfileScreen
            listings={listingData}
            transactions={transactionsData}
            authUser={authUser}
            onOpenAuth={() => setShowAuthModal(true)}
            onLogout={handleLogout}
            onPayRegistration={handleRegistrationPayment}
            onRefreshTransactions={fetchTransactions}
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
          <ProfileScreen
            listings={listingData}
            transactions={transactionsData}
            authUser={authUser}
            onOpenAuth={() => setShowAuthModal(true)}
            onLogout={handleLogout}
            onPayRegistration={handleRegistrationPayment}
            onRefreshTransactions={fetchTransactions}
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
          <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: '#f3f4f6' }}>
            <Text style={{ fontSize: 48, marginBottom: 12 }}>▶</Text>
            <Text style={{ color: '#111827', fontSize: 22, fontWeight: '800', marginBottom: 6 }}>Training</Text>
            <Text style={{ color: '#6b7280', fontSize: 15, textAlign: 'center', paddingHorizontal: 32 }}>Video tutorials and farming guides coming soon.</Text>
          </View>
        ) : null}

      </View>
    </SafeAreaView>
  );
}

