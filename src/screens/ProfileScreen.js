import React, { useMemo, useState } from 'react';
import { ScrollView, Text, TextInput, TouchableOpacity, View } from 'react-native';
import { RemoteImage } from '../components/RemoteImage';
import { appStyles as styles } from '../styles/appStyles';

const defaultListingForm = {
  name: '',
  location: '',
  county: '',
  price: '',
  unit: 'day',
  category: 'tools',
  mode: 'hire',
  quantity: '1',
  description: '',
  image: '',
};

export default function ProfileScreen({
  listings,
  bookings = [],
  transactions = [],
  authUser,
  onOpenAuth,
  onLogout,
  onPayRegistration,
  onRefreshTransactions,
  onRefreshBookings,
  onCreateListing,
  onBookingDecision,
  onBookingPayment,
  onSubmitBookingReview,
  onSendBookingMessage,
  onGetBookingMessages,
  onOpenBookingThread,
  verificationStatus,
  onVerifyUser,
}) {
  const [paymentFeedback, setPaymentFeedback] = useState(null);
  const [paying, setPaying] = useState(false);
  const [refreshingTransactions, setRefreshingTransactions] = useState(false);
  const [refreshingBookings, setRefreshingBookings] = useState(false);
  const [refreshFeedback, setRefreshFeedback] = useState(null);
  const [bookingFeedback, setBookingFeedback] = useState(null);
  const [createListingFeedback, setCreateListingFeedback] = useState(null);
  const [creatingListing, setCreatingListing] = useState(false);
  const [verifyingPhone, setVerifyingPhone] = useState(false);
  const [verifyingEmail, setVerifyingEmail] = useState(false);
  const [verificationEmail, setVerificationEmail] = useState('');
  const [verificationFeedback, setVerificationFeedback] = useState(null);
  const [showCreateListingForm, setShowCreateListingForm] = useState(false);
  const [listingForm, setListingForm] = useState(defaultListingForm);
  const [reviewDrafts, setReviewDrafts] = useState({});
  const [messageDrafts, setMessageDrafts] = useState({});
  const [activeSection, setActiveSection] = useState('account');

  const userRole = authUser?.role || 'seeker';

  const profileName = useMemo(() => {
    if (authUser?.fullName) return authUser.fullName;
    return 'Guest Farmer';
  }, [authUser]);

  const profileSubtitle = useMemo(() => {
    if (authUser?.county) {
      const roleTitle = userRole === 'admin' ? 'Admin' : userRole === 'farmer' ? 'Farmer Owner' : 'Seeker Renter';
      return `${authUser.county} · ${roleTitle}`;
    }
    return 'Sign in to access your full account';
  }, [authUser, userRole]);

  const recentTransactions = useMemo(() => {
    return transactions
      .slice()
      .sort((left, right) => new Date(right.createdAt || 0) - new Date(left.createdAt || 0))
      .slice(0, 4);
  }, [transactions]);

  const ownerListings = useMemo(() => {
    if (!authUser?.fullName) return [];
    return listings.filter((item) => item.owner === authUser.fullName);
  }, [authUser, listings]);

  const incomingBookingRequests = useMemo(() => {
    if (!['farmer', 'admin'].includes(userRole)) return [];
    return bookings
      .slice()
      .sort((left, right) => new Date(right.createdAt || 0) - new Date(left.createdAt || 0))
      .filter((booking) => booking.status === 'pending_owner_approval')
      .slice(0, 5);
  }, [bookings, userRole]);

  const myBookings = useMemo(() => {
    return bookings
      .slice()
      .sort((left, right) => new Date(right.createdAt || 0) - new Date(left.createdAt || 0))
      .slice(0, 5);
  }, [bookings]);

  const reputationBenefits = useMemo(() => {
    if (!Array.isArray(authUser?.reputationBenefits)) return [];
    return authUser.reputationBenefits;
  }, [authUser?.reputationBenefits]);

  const dashboardSections = useMemo(() => {
    const base = [
      { id: 'account', label: 'Account Overview' },
      { id: 'bookings', label: 'Bookings' },
      { id: 'payments', label: 'Payments' },
      { id: 'listings', label: 'Listings' },
    ];
    return base;
  }, []);

  const handlePayRegistration = async () => {
    if (!onPayRegistration) return;
    setPaying(true);
    const result = await onPayRegistration();
    setPaymentFeedback(result);
    setPaying(false);
  };

  const handleRefreshTransactions = async () => {
    if (!onRefreshTransactions) return;
    setRefreshingTransactions(true);
    const result = await onRefreshTransactions();
    setRefreshFeedback(result);
    setRefreshingTransactions(false);
  };

  const handleRefreshBookings = async () => {
    if (!onRefreshBookings) return;
    setRefreshingBookings(true);
    const result = await onRefreshBookings();
    setBookingFeedback(result);
    setRefreshingBookings(false);
  };

  const handleCreateListing = async () => {
    if (!onCreateListing) return;
    setCreatingListing(true);
    const result = await onCreateListing({
      ...listingForm,
      county: listingForm.county || authUser?.county || '',
      price: Number(listingForm.price),
      quantity: Number(listingForm.quantity || 1),
    });
    setCreateListingFeedback(result);
    if (result?.ok) {
      setListingForm(defaultListingForm);
      setShowCreateListingForm(false);
    }
    setCreatingListing(false);
  };

  const verifyPhone = async () => {
    if (!onVerifyUser) return;
    setVerifyingPhone(true);
    const result = await onVerifyUser({ channel: 'phone' });
    setVerificationFeedback(result);
    setVerifyingPhone(false);
  };

  const verifyEmail = async () => {
    if (!onVerifyUser) return;
    if (!String(verificationEmail || '').trim()) {
      setVerificationFeedback({ ok: false, message: 'Enter an email address first.' });
      return;
    }

    setVerifyingEmail(true);
    const result = await onVerifyUser({ channel: 'email', email: verificationEmail.trim() });
    setVerificationFeedback(result);
    setVerifyingEmail(false);
  };

  const handleBookingDecision = async (bookingId, status) => {
    if (!onBookingDecision) return;
    const result = await onBookingDecision({ bookingId, status });
    setBookingFeedback(result);
  };

  const handleBookingPayment = async (bookingId) => {
    if (!onBookingPayment) return;
    const result = await onBookingPayment({ bookingId });
    setBookingFeedback(result);
  };

  const handleSubmitReview = async (bookingId) => {
    if (!onSubmitBookingReview) return;
    const draft = reviewDrafts[bookingId] || { rating: '5', comment: '' };
    const result = await onSubmitBookingReview({
      bookingId,
      rating: Number(draft.rating || 5),
      comment: String(draft.comment || '').trim(),
    });
    setBookingFeedback(result);
    if (result?.ok) {
      setReviewDrafts((previous) => ({ ...previous, [bookingId]: { rating: '5', comment: '' } }));
    }
  };

  const handleSendMessage = async (bookingId) => {
    if (!onSendBookingMessage) return;
    const body = String(messageDrafts[bookingId] || '').trim();
    if (!body) {
      setBookingFeedback({ ok: false, message: 'Enter a message before sending.' });
      return;
    }

    const result = await onSendBookingMessage({ bookingId, body });
    setBookingFeedback(result);
    if (result?.ok) {
      setMessageDrafts((previous) => ({ ...previous, [bookingId]: '' }));
    }
  };

  const updateListingField = (field, value) => {
    setListingForm((previous) => ({ ...previous, [field]: value }));
  };

  const updateReviewDraft = (bookingId, field, value) => {
    setReviewDrafts((previous) => ({
      ...previous,
      [bookingId]: {
        rating: previous[bookingId]?.rating || '5',
        comment: previous[bookingId]?.comment || '',
        [field]: value,
      },
    }));
  };

  return (
    <View style={[styles.screen, { flexDirection: 'row' }]}>
      <View style={{ width: 220, borderRightWidth: 1, borderRightColor: '#d1d5db', backgroundColor: '#f8fafc' }}>
        <View style={{ padding: 16, borderBottomWidth: 1, borderBottomColor: '#d1d5db' }}>
          <Text style={styles.valueText}>Profile Dashboard</Text>
          <Text style={styles.subText}>{authUser?.fullName || 'Guest User'}</Text>
        </View>

        {dashboardSections.map((section) => (
          <TouchableOpacity
            key={section.id}
            onPress={() => setActiveSection(section.id)}
            style={{
              paddingHorizontal: 14,
              paddingVertical: 12,
              backgroundColor: activeSection === section.id ? '#ecfdf5' : 'transparent',
              borderLeftWidth: activeSection === section.id ? 4 : 0,
              borderLeftColor: '#16a34a',
            }}
          >
            <Text style={{ color: activeSection === section.id ? '#166534' : '#334155', fontWeight: '700' }}>{section.label}</Text>
          </TouchableOpacity>
        ))}
      </View>

      <ScrollView style={{ flex: 1 }} contentContainerStyle={styles.screenBottomPad}>
      {activeSection === 'account' ? (
        <>
          <View style={styles.header}>
        <View style={styles.rowGap12}>
          <View style={styles.avatarLarge}><Text style={styles.avatarLargeText}>👩🏾‍🌾</Text></View>
          <View>
            <Text style={styles.headerTitle}>{profileName}</Text>
            <Text style={styles.headerSubtitle}>{profileSubtitle}</Text>
            {authUser?.role === 'admin' ? (
              <View style={styles.adminBadgeProfile}>
                <Text style={styles.adminBadgeProfileText}>🛡 Admin Account</Text>
              </View>
            ) : null}
            <Text style={styles.subText}>
              {authUser ? `★★★★★ ${authUser?.rating ?? 4.8} · ${authUser?.reviews ?? 41} reviews` : 'Log in or create an account to get started'}
            </Text>
          </View>
        </View>
          </View>

          {/* Auth action card */}
          <View style={styles.card}>
        <Text style={styles.valueText}>Account Access</Text>
        {authUser ? (
          <>
            <Text style={styles.subText}>Signed in as <Text style={styles.authSuccess}>{authUser.username}</Text></Text>
            <View style={{ height: 12 }} />
            <TouchableOpacity style={styles.btnOutline} onPress={onLogout}>
              <Text style={styles.btnOutlineText}>Log Out</Text>
            </TouchableOpacity>
          </>
        ) : (
          <>
            <Text style={styles.subText}>You are browsing as a guest. Log in or create an account to book, contribute and more.</Text>
            <View style={{ height: 12 }} />
            <TouchableOpacity style={styles.btnPrimary} onPress={onOpenAuth}>
              <Text style={styles.btnPrimaryText}>Log In / Create Account</Text>
            </TouchableOpacity>
          </>
        )}
          </View>

          {/* Account status */}
          <View style={styles.card}>
        <View style={styles.rowBetween}>
          <View style={styles.flex1}>
            <Text style={styles.valueText}>Account Status</Text>
            <Text style={styles.warnText}>
              {authUser ? (authUser?.registrationPaid ? '✅ Registration paid' : '⚠ Registration fee pending') : '⚠ Not signed in'}
            </Text>
          </View>
          <TouchableOpacity
            style={[styles.payPill, paying || authUser?.registrationPaid ? { opacity: 0.6 } : null]}
            onPress={handlePayRegistration}
            disabled={paying || !!authUser?.registrationPaid}
          >
            <Text style={styles.btnPrimaryText}>
              {authUser?.registrationPaid ? 'Paid' : paying ? 'Processing...' : 'Pay KES 100'}
            </Text>
          </TouchableOpacity>
        </View>
        {paymentFeedback ? (
          <Text style={[styles.authFeedback, paymentFeedback.ok ? styles.authSuccess : styles.authError]}>
            {paymentFeedback.message}
          </Text>
        ) : null}
        <View style={styles.progressTrack}><View style={[styles.progressFill, { width: '93%' }]} /></View>
        <Text style={styles.subText}>After 30 days, a one-time KES 100 registration fee applies</Text>
          </View>

          <View style={styles.card}>
        <Text style={styles.valueText}>Reputation & Benefits</Text>
        <Text style={styles.subText}>Score: {Number(authUser?.reputationScore || 0)} · Tier: {authUser?.reputationLabel || 'Sprout Member'}</Text>
        <Text style={styles.subText}>On-time returns: {Number(authUser?.onTimeReturns || 0)} · Good reviews: {Number(authUser?.goodReviewsReceived || 0)}</Text>
        <Text style={styles.subText}>Priority access: {authUser?.priorityAccess ? '✅ Yes' : '⚠ Not unlocked yet'}</Text>
        <Text style={styles.subText}>Discount: {Number(authUser?.discountPercent || 0)}%</Text>

        {reputationBenefits.length ? (
          <View style={{ marginTop: 8 }}>
            {reputationBenefits.map((benefit) => (
              <Text key={benefit} style={styles.subText}>• {benefit}</Text>
            ))}
          </View>
        ) : (
          <Text style={styles.subText}>• Return tools on time and earn 4-5 star reviews to unlock benefits.</Text>
        )}
          </View>

          <View style={styles.card}>
        <Text style={styles.valueText}>Verification Status</Text>
        <Text style={styles.subText}>Phone: {verificationStatus?.phoneVerified ? '✅ Verified' : '⚠ Not verified'}</Text>
        <Text style={styles.subText}>Email: {verificationStatus?.emailVerified ? '✅ Verified' : '⚠ Not verified'}</Text>
        <Text style={styles.subText}>Level: {verificationStatus?.verificationLevel || 'unverified'}</Text>

        <View style={styles.profileButtonRow}>
          <TouchableOpacity style={[styles.btnOutlineInline, verifyingPhone ? { opacity: 0.7 } : null]} onPress={verifyPhone} disabled={verifyingPhone}>
            <Text style={styles.btnOutlineText}>{verifyingPhone ? 'Verifying...' : 'Verify Phone'}</Text>
          </TouchableOpacity>
        </View>

        <TextInput
          style={styles.profileInput}
          value={verificationEmail}
          onChangeText={setVerificationEmail}
          placeholder='Enter email for verification'
          placeholderTextColor='#6b7280'
          keyboardType='email-address'
          autoCapitalize='none'
        />
        <TouchableOpacity style={[styles.btnOutlineInline, verifyingEmail ? { opacity: 0.7 } : null]} onPress={verifyEmail} disabled={verifyingEmail}>
          <Text style={styles.btnOutlineText}>{verifyingEmail ? 'Verifying...' : 'Verify Email'}</Text>
        </TouchableOpacity>

        {verificationFeedback ? (
          <Text style={[styles.authFeedback, verificationFeedback.ok ? styles.authSuccess : styles.authError]}>
            {verificationFeedback.message}
          </Text>
        ) : null}
          </View>

          <Text style={styles.sectionTitle}>
        {userRole === 'admin' ? 'Admin Dashboard' : userRole === 'farmer' ? 'Farmer Dashboard' : 'Seeker Dashboard'}
          </Text>

          {/* Role specific dashboard summary */}
          <View style={styles.statsRow}>
        {(userRole === 'admin'
          ? [
            { label: 'All Listings', val: String(listings.length) },
            { label: 'Transactions', val: String(transactions.length) },
            { label: 'Active Users', val: '3' },
          ]
          : userRole === 'farmer'
            ? [
              { label: 'My Listings', val: String(ownerListings.length) },
              { label: 'Payments', val: String(transactions.length) },
              { label: 'Rating', val: String(authUser?.rating ?? 4.8) },
            ]
            : [
              { label: 'Available Listings', val: String(listings.filter((item) => item.available).length) },
              { label: 'My Payments', val: String(transactions.length) },
              { label: 'County', val: authUser?.county || 'N/A' },
            ]).map((item) => (
          <View key={item.label} style={styles.statBox}>
            <Text style={styles.statValue}>{item.val}</Text>
            <Text style={styles.statLabel}>{item.label}</Text>
          </View>
        ))}
          </View>

          {userRole === 'admin' ? (
            <View style={styles.card}>
          <Text style={styles.valueText}>Admin Controls</Text>
          <Text style={styles.subText}>Monitor listings, transactions, and account activity across the platform.</Text>
          <Text style={styles.subText}>Use Payment History below for recent platform transactions.</Text>
            </View>
          ) : null}

          {userRole === 'seeker' ? (
            <View style={styles.card}>
          <Text style={styles.valueText}>Seeker Quick Actions</Text>
          <Text style={styles.subText}>Browse listings, book equipment/services, and track your payments.</Text>
          <Text style={styles.subText}>Tip: Use the Browse tab and filter by county for nearby options.</Text>
            </View>
          ) : null}
        </>
      ) : null}

      {activeSection === 'bookings' && ['farmer', 'admin'].includes(userRole) ? (
        <>
          <View style={styles.sectionHeaderRow}>
            <Text style={styles.sectionTitle}>Incoming Booking Requests</Text>
            <TouchableOpacity onPress={handleRefreshBookings} disabled={refreshingBookings}>
              <Text style={styles.sectionLink}>{refreshingBookings ? 'Refreshing...' : 'Refresh ↻'}</Text>
            </TouchableOpacity>
          </View>
          {bookingFeedback ? (
            <Text style={[styles.authFeedback, bookingFeedback.ok ? styles.authSuccess : styles.authError, { marginHorizontal: 16, marginBottom: 8 }]}> 
              {bookingFeedback.message}
            </Text>
          ) : null}
          {incomingBookingRequests.length ? incomingBookingRequests.map((booking) => (
            <View key={booking.id} style={styles.card}>
              <Text style={styles.cardTitle}>{booking.listingName}</Text>
              <Text style={styles.subText}>Ref: {booking.reference} · Days: {booking.days}</Text>
              <Text style={styles.subText}>Amount: KES {booking.total} · Phone: {booking.phone}</Text>
              <View style={styles.profileButtonRow}>
                <TouchableOpacity style={styles.btnPrimaryInline} onPress={() => handleBookingDecision(booking.id, 'approved')}>
                  <Text style={styles.btnPrimaryText}>Approve</Text>
                </TouchableOpacity>
                <TouchableOpacity style={styles.btnOutlineInline} onPress={() => handleBookingDecision(booking.id, 'rejected')}>
                  <Text style={styles.btnOutlineText}>Reject</Text>
                </TouchableOpacity>
              </View>
              <TextInput
                style={styles.profileInput}
                value={messageDrafts[booking.id] || ''}
                onChangeText={(value) => setMessageDrafts((previous) => ({ ...previous, [booking.id]: value }))}
                placeholder='Message seeker about this request'
                placeholderTextColor='#6b7280'
              />
              <TouchableOpacity style={styles.btnOutlineInline} onPress={() => handleSendMessage(booking.id)}>
                <Text style={styles.btnOutlineText}>Send Message</Text>
              </TouchableOpacity>

              <View style={styles.profileButtonRow}>
                <TouchableOpacity style={styles.btnOutlineInline} onPress={() => onOpenBookingThread?.(booking)}>
                  <Text style={styles.btnOutlineText}>View Thread</Text>
                </TouchableOpacity>
              </View>
            </View>
          )) : (
            <View style={styles.card}>
              <Text style={styles.subText}>No pending booking requests right now.</Text>
            </View>
          )}
        </>
      ) : null}

      {activeSection === 'bookings' && userRole === 'seeker' ? (
        <>
          <View style={styles.sectionHeaderRow}>
            <Text style={styles.sectionTitle}>My Booking Requests</Text>
            <TouchableOpacity onPress={handleRefreshBookings} disabled={refreshingBookings}>
              <Text style={styles.sectionLink}>{refreshingBookings ? 'Refreshing...' : 'Refresh ↻'}</Text>
            </TouchableOpacity>
          </View>
          {myBookings.length ? myBookings.map((booking) => (
            <View key={booking.id} style={styles.card}>
              <Text style={styles.cardTitle}>{booking.listingName}</Text>
              <Text style={styles.subText}>Ref: {booking.reference} · KES {booking.total}</Text>
              <Text style={[styles.tag, booking.status === 'approved' ? styles.tagAvail : booking.status === 'rejected' ? styles.tagUnavail : styles.tagSeed]}>
                {booking.status || 'pending_owner_approval'}
              </Text>

              {booking.status === 'approved' ? (
                <View style={styles.profileButtonRow}>
                  <TouchableOpacity
                    style={[styles.btnPrimaryInline, booking.paymentStatus === 'paid' ? { opacity: 0.7 } : null]}
                    onPress={() => handleBookingPayment(booking.id)}
                    disabled={booking.paymentStatus === 'paid'}
                  >
                    <Text style={styles.btnPrimaryText}>{booking.paymentStatus === 'paid' ? 'Payment Confirmed' : 'Confirm Payment'}</Text>
                  </TouchableOpacity>
                </View>
              ) : null}

              {booking.paymentStatus === 'paid' ? (
                <View style={{ marginTop: 10 }}>
                  <TextInput
                    style={styles.profileInput}
                    value={(reviewDrafts[booking.id]?.rating || '5')}
                    onChangeText={(value) => updateReviewDraft(booking.id, 'rating', value)}
                    keyboardType='numeric'
                    placeholder='Rating 1-5'
                    placeholderTextColor='#6b7280'
                  />
                  <TextInput
                    style={[styles.profileInput, styles.profileInputMultiline]}
                    value={(reviewDrafts[booking.id]?.comment || '')}
                    onChangeText={(value) => updateReviewDraft(booking.id, 'comment', value)}
                    placeholder='Share your experience (optional)'
                    placeholderTextColor='#6b7280'
                    multiline
                  />
                  <TouchableOpacity style={styles.btnPrimaryInline} onPress={() => handleSubmitReview(booking.id)}>
                    <Text style={styles.btnPrimaryText}>Submit Review</Text>
                  </TouchableOpacity>
                </View>
              ) : null}

              <TextInput
                style={styles.profileInput}
                value={messageDrafts[booking.id] || ''}
                onChangeText={(value) => setMessageDrafts((previous) => ({ ...previous, [booking.id]: value }))}
                placeholder='Message listing owner'
                placeholderTextColor='#6b7280'
              />
              <TouchableOpacity style={styles.btnOutlineInline} onPress={() => handleSendMessage(booking.id)}>
                <Text style={styles.btnOutlineText}>Send Message</Text>
              </TouchableOpacity>

              <View style={styles.profileButtonRow}>
                <TouchableOpacity style={styles.btnOutlineInline} onPress={() => onOpenBookingThread?.(booking)}>
                  <Text style={styles.btnOutlineText}>View Thread</Text>
                </TouchableOpacity>
              </View>
            </View>
          )) : (
            <View style={styles.card}>
              <Text style={styles.subText}>No booking requests yet.</Text>
            </View>
          )}
        </>
      ) : null}

      {activeSection === 'payments' ? (
        <>
          <View style={styles.sectionHeaderRow}>
        <Text style={styles.sectionTitle}>Payment History</Text>
        <TouchableOpacity onPress={handleRefreshTransactions} disabled={refreshingTransactions}>
          <Text style={styles.sectionLink}>{refreshingTransactions ? 'Refreshing...' : 'Refresh ↻'}</Text>
        </TouchableOpacity>
          </View>
          {refreshFeedback ? (
            <Text style={[styles.authFeedback, refreshFeedback.ok ? styles.authSuccess : styles.authError, { marginHorizontal: 16, marginBottom: 8 }]}> 
              {refreshFeedback.message}
            </Text>
          ) : null}
          {recentTransactions.length ? recentTransactions.map((transaction) => (
            <View key={transaction.id || transaction.reference} style={styles.card}>
          <View style={styles.rowBetween}>
            <View style={styles.flex1}>
              <Text style={styles.cardTitle}>{transaction.type?.replace('_', ' ') || 'transaction'}</Text>
              <Text style={styles.subText}>{transaction.reference || 'N/A'} · {transaction.method || 'mpesa'}</Text>
            </View>
            <View>
              <Text style={styles.valueText}>KES {transaction.amount ?? 0}</Text>
              <Text style={[styles.tag, transaction.status === 'completed' ? styles.tagAvail : styles.tagUnavail]}>
                {transaction.status || 'pending'}
              </Text>
            </View>
          </View>
            </View>
          )) : (
            <View style={styles.card}>
              <Text style={styles.subText}>No transactions yet. Payments will appear here.</Text>
            </View>
          )}
        </>
      ) : null}

      {activeSection === 'listings' ? (
        <>
          <Text style={styles.sectionTitle}>{userRole === 'farmer' ? 'My Listings' : 'Listings Preview'}</Text>
          {(userRole === 'farmer' ? ownerListings : listings).slice(0, 3).map((item) => (
        <View key={item.id} style={styles.card}>
          <View style={styles.rowBetween}>
            <View style={styles.rowGap12}>
              <RemoteImage uri={item.image} style={{ width: 48, height: 48, borderRadius: 10, backgroundColor: '#e5e7eb' }} resizeMode='cover' />
              <View>
                <Text style={styles.cardTitle}>{item.name}</Text>
                <Text style={styles.valueText}>KES {item.price}/{item.unit}</Text>
              </View>
            </View>
            <Text style={[styles.tag, item.available ? styles.tagAvail : styles.tagUnavail]}>
              {item.available ? 'Live' : 'Off'}
            </Text>
          </View>
        </View>
          ))}

          {userRole === 'farmer' && !ownerListings.length ? (
            <View style={styles.card}>
              <Text style={styles.subText}>You have no listings yet. Tap “Add New Listing” to publish your first property/tool.</Text>
            </View>
          ) : null}

          <View style={styles.pad16}>
        <TouchableOpacity
          style={authUser ? styles.btnPrimary : styles.btnOutline}
          onPress={() => {
            if (!authUser) {
              onOpenAuth();
              return;
            }
            setShowCreateListingForm((previous) => !previous);
          }}
        >
          <Text style={authUser ? styles.btnPrimaryText : styles.btnOutlineText}>
            {authUser ? (showCreateListingForm ? 'Close Listing Form' : '+ Add New Listing') : '🔒 Log in to add a listing'}
          </Text>
        </TouchableOpacity>

        {showCreateListingForm && authUser ? (
          <View style={styles.profileFormCard}>
            <Text style={styles.profileFormTitle}>Create Listing</Text>
            <TextInput style={styles.profileInput} value={listingForm.name} onChangeText={(value) => updateListingField('name', value)} placeholder='Listing name' placeholderTextColor='#6b7280' />
            <TextInput style={styles.profileInput} value={listingForm.location} onChangeText={(value) => updateListingField('location', value)} placeholder='Location' placeholderTextColor='#6b7280' />
            <TextInput style={styles.profileInput} value={listingForm.county} onChangeText={(value) => updateListingField('county', value)} placeholder='County (optional)' placeholderTextColor='#6b7280' />
            <TextInput style={styles.profileInput} value={listingForm.price} onChangeText={(value) => updateListingField('price', value)} keyboardType='numeric' placeholder='Price' placeholderTextColor='#6b7280' />
            <TextInput style={styles.profileInput} value={listingForm.unit} onChangeText={(value) => updateListingField('unit', value)} placeholder='Unit (day, kg, bag...)' placeholderTextColor='#6b7280' />
            <TextInput style={styles.profileInput} value={listingForm.category} onChangeText={(value) => updateListingField('category', value)} placeholder='Category (tools, seeds...)' placeholderTextColor='#6b7280' />
            <TextInput style={styles.profileInput} value={listingForm.mode} onChangeText={(value) => updateListingField('mode', value)} placeholder='Mode (hire or buy)' placeholderTextColor='#6b7280' />
            <TextInput style={styles.profileInput} value={listingForm.quantity} onChangeText={(value) => updateListingField('quantity', value)} keyboardType='numeric' placeholder='Quantity' placeholderTextColor='#6b7280' />
            <TextInput style={styles.profileInput} value={listingForm.image} onChangeText={(value) => updateListingField('image', value)} placeholder='Image URL (optional)' placeholderTextColor='#6b7280' />
            <TextInput style={[styles.profileInput, styles.profileInputMultiline]} value={listingForm.description} onChangeText={(value) => updateListingField('description', value)} placeholder='Description (optional)' placeholderTextColor='#6b7280' multiline />
            <TouchableOpacity
              style={[styles.btnPrimary, creatingListing ? { opacity: 0.7 } : null]}
              onPress={handleCreateListing}
              disabled={creatingListing}
            >
              <Text style={styles.btnPrimaryText}>{creatingListing ? 'Creating listing...' : 'Create Listing'}</Text>
            </TouchableOpacity>
          </View>
        ) : null}

        {createListingFeedback ? (
          <Text style={[styles.authFeedback, createListingFeedback.ok ? styles.authSuccess : styles.authError, { marginTop: 8 }]}> 
            {createListingFeedback.message}
          </Text>
        ) : null}
          </View>
        </>
      ) : null}
      </ScrollView>
    </View>
  );
}
