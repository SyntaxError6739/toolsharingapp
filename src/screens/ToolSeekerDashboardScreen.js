import React, { useEffect, useMemo, useState } from 'react';
import { ScrollView, Text, TextInput, TouchableOpacity, View } from 'react-native';
import { appStyles as styles } from '../styles/appStyles';

const API_BASE_URL = process.env.EXPO_PUBLIC_API_BASE_URL || 'http://localhost:4000';

const sections = [
  { id: 'browse', label: 'Browse Tools/Seeds' },
  { id: 'requests', label: 'My Requests' },
  { id: 'history', label: 'Booking History' },
  { id: 'messages', label: 'Messages' },
  { id: 'reviews', label: 'Reviews Given' },
];

export default function ToolSeekerDashboardScreen({ authUser, authHeaders, onAuthRequired, onOpenBooking }) {
  const [activeSection, setActiveSection] = useState('browse');
  const [feedback, setFeedback] = useState('');

  const [listings, setListings] = useState([]);
  const [bookings, setBookings] = useState([]);
  const [reviewsGiven, setReviewsGiven] = useState([]);

  const [searchQuery, setSearchQuery] = useState('');
  const [category, setCategory] = useState('all');

  const [messageDrafts, setMessageDrafts] = useState({});
  const [reviewDrafts, setReviewDrafts] = useState({});

  const canAccess = authUser?.role === 'seeker' || authUser?.role === 'admin';

  const loadListings = async () => {
    try {
      const params = new URLSearchParams();
      if (category && category !== 'all') params.set('category', category);
      if (searchQuery.trim()) params.set('q', searchQuery.trim());

      const response = await fetch(`${API_BASE_URL}/api/listings?${params.toString()}`);
      const payload = await response.json();
      if (response.ok) {
        setListings(Array.isArray(payload?.data) ? payload.data : []);
      }
    } catch {
      setListings([]);
    }
  };

  const loadBookings = async () => {
    try {
      const response = await fetch(`${API_BASE_URL}/api/bookings/mine`, {
        headers: { ...(authHeaders || {}) },
      });
      const payload = await response.json();
      if (response.ok) {
        setBookings(Array.isArray(payload?.data) ? payload.data : []);
      }
    } catch {
      setBookings([]);
    }
  };

  const loadReviewsGiven = async () => {
    try {
      const response = await fetch(`${API_BASE_URL}/api/seeker/reviews`, {
        headers: { ...(authHeaders || {}) },
      });
      const payload = await response.json();
      if (response.ok) {
        setReviewsGiven(Array.isArray(payload?.data) ? payload.data : []);
      }
    } catch {
      setReviewsGiven([]);
    }
  };

  const refreshAll = async () => {
    await Promise.all([loadListings(), loadBookings(), loadReviewsGiven()]);
  };

  useEffect(() => {
    if (!authUser?.id || !canAccess) return;
    refreshAll();
  }, [authUser?.id, canAccess]);

  useEffect(() => {
    if (!authUser?.id || !canAccess) return;
    loadListings();
  }, [searchQuery, category]);

  const myRequests = useMemo(() => {
    return bookings.filter((entry) => ['pending_owner_approval', 'approved', 'rejected'].includes(entry.status));
  }, [bookings]);

  const bookingHistory = useMemo(() => {
    return bookings
      .filter((entry) => ['returned', 'approved', 'rejected', 'pending_owner_approval'].includes(entry.status))
      .sort((a, b) => new Date(b.createdAt || 0) - new Date(a.createdAt || 0));
  }, [bookings]);

  const payBooking = async (bookingId) => {
    setFeedback('');
    try {
      const response = await fetch(`${API_BASE_URL}/api/bookings/${bookingId}/pay`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...(authHeaders || {}),
        },
      });
      const payload = await response.json();
      if (!response.ok) {
        setFeedback(payload?.message || 'Payment failed.');
        return;
      }

      setFeedback('Payment confirmed.');
      await loadBookings();
    } catch {
      setFeedback('Backend unavailable. Could not make payment.');
    }
  };

  const sendMessage = async (bookingId) => {
    const body = String(messageDrafts[bookingId] || '').trim();
    if (!body) {
      setFeedback('Enter a message first.');
      return;
    }

    setFeedback('');
    try {
      const response = await fetch(`${API_BASE_URL}/api/bookings/${bookingId}/messages`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...(authHeaders || {}),
        },
        body: JSON.stringify({ body }),
      });
      const payload = await response.json();
      if (!response.ok) {
        setFeedback(payload?.message || 'Failed to send message.');
        return;
      }

      setFeedback('Message sent.');
      setMessageDrafts((prev) => ({ ...prev, [bookingId]: '' }));
    } catch {
      setFeedback('Backend unavailable. Could not send message.');
    }
  };

  const submitReview = async (bookingId) => {
    const draft = reviewDrafts[bookingId] || { rating: '5', comment: '' };
    const rating = Number(draft.rating || 5);
    const comment = String(draft.comment || '').trim();

    setFeedback('');
    try {
      const response = await fetch(`${API_BASE_URL}/api/bookings/${bookingId}/review`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...(authHeaders || {}),
        },
        body: JSON.stringify({ rating, comment }),
      });
      const payload = await response.json();
      if (!response.ok) {
        setFeedback(payload?.message || 'Failed to submit review.');
        return;
      }

      setFeedback('Review submitted.');
      setReviewDrafts((prev) => ({ ...prev, [bookingId]: { rating: '5', comment: '' } }));
      await Promise.all([loadBookings(), loadReviewsGiven()]);
    } catch {
      setFeedback('Backend unavailable. Could not submit review.');
    }
  };

  if (!authUser?.id) {
    return (
      <View style={styles.pad16}>
        <Text style={styles.valueText}>Tool Seeker Dashboard</Text>
        <Text style={styles.subText}>Please sign in to continue.</Text>
        <TouchableOpacity style={styles.btnPrimary} onPress={onAuthRequired}>
          <Text style={styles.btnPrimaryText}>Go to Login</Text>
        </TouchableOpacity>
      </View>
    );
  }

  if (!canAccess) {
    return (
      <View style={styles.pad16}>
        <Text style={styles.valueText}>Tool Seeker Dashboard</Text>
        <Text style={styles.subText}>Only tool seekers can access this area.</Text>
      </View>
    );
  }

  return (
    <View style={[styles.screen, { flexDirection: 'row' }]}>
      <View style={{ width: 220, borderRightWidth: 1, borderRightColor: '#d1d5db', backgroundColor: '#f8fafc' }}>
        <View style={{ padding: 16, borderBottomWidth: 1, borderBottomColor: '#d1d5db' }}>
          <Text style={styles.valueText}>Tool Seeker</Text>
          <Text style={styles.subText}>{authUser.fullName}</Text>
        </View>

        {sections.map((section) => (
          <TouchableOpacity
            key={section.id}
            onPress={() => setActiveSection(section.id)}
            style={{
              paddingHorizontal: 14,
              paddingVertical: 12,
              backgroundColor: activeSection === section.id ? '#e0f2fe' : 'transparent',
              borderLeftWidth: activeSection === section.id ? 4 : 0,
              borderLeftColor: '#0284c7',
            }}
          >
            <Text style={{ color: activeSection === section.id ? '#0369a1' : '#334155', fontWeight: '700' }}>{section.label}</Text>
          </TouchableOpacity>
        ))}
      </View>

      <ScrollView style={{ flex: 1 }} contentContainerStyle={styles.screenBottomPad}>
        <View style={styles.pad16}>
          {feedback ? <Text style={styles.subText}>{feedback}</Text> : null}

          {activeSection === 'browse' ? (
            <View style={styles.cardNoMargin}>
              <Text style={styles.valueText}>Browse Tools/Seeds</Text>
              <TextInput
                style={styles.input}
                value={searchQuery}
                onChangeText={setSearchQuery}
                placeholder='Search tools or seeds...'
                placeholderTextColor='#5a7a57'
              />

              <View style={styles.authRoleRow}>
                {['all', 'tools', 'seeds'].map((option) => (
                  <TouchableOpacity
                    key={option}
                    style={[styles.authRoleButton, category === option ? styles.authRoleButtonActive : null]}
                    onPress={() => setCategory(option)}
                  >
                    <Text style={[styles.authRoleButtonText, category === option ? styles.authRoleButtonTextActive : null]}>{option}</Text>
                  </TouchableOpacity>
                ))}
              </View>

              {!listings.length ? <Text style={styles.subText}>No listings found.</Text> : null}
              {listings.slice(0, 20).map((listing) => (
                <View key={listing.id} style={styles.reviewRow}>
                  <Text style={styles.valueText}>{listing.name}</Text>
                  <Text style={styles.subText}>{listing.category} · {listing.location}</Text>
                  <Text style={styles.subText}>KES {listing.price} / {listing.unit} · {listing.available ? 'Available' : 'Unavailable'}</Text>
                  {listing.available ? (
                    <TouchableOpacity
                      style={styles.authRoleButton}
                      onPress={() => {
                        if (typeof onOpenBooking === 'function') {
                          onOpenBooking(listing);
                        }
                      }}
                    >
                      <Text style={styles.authRoleButtonText}>Book Now</Text>
                    </TouchableOpacity>
                  ) : null}
                </View>
              ))}
            </View>
          ) : null}

          {activeSection === 'requests' ? (
            <View style={styles.cardNoMargin}>
              <Text style={styles.valueText}>My Requests</Text>
              {!myRequests.length ? <Text style={styles.subText}>No requests yet.</Text> : null}

              {myRequests.map((request) => (
                <View key={request.id} style={styles.reviewRow}>
                  <Text style={styles.valueText}>{request.listingName}</Text>
                  <Text style={styles.subText}>Ref: {request.reference}</Text>
                  <Text style={styles.subText}>Status: {request.status}</Text>
                  <Text style={styles.subText}>Total: KES {request.total}</Text>

                  {request.status === 'approved' && request.paymentStatus !== 'paid' ? (
                    <TouchableOpacity style={styles.authRoleButton} onPress={() => payBooking(request.id)}>
                      <Text style={styles.authRoleButtonText}>Pay Now</Text>
                    </TouchableOpacity>
                  ) : null}
                </View>
              ))}
            </View>
          ) : null}

          {activeSection === 'history' ? (
            <View style={styles.cardNoMargin}>
              <Text style={styles.valueText}>Booking History</Text>
              {!bookingHistory.length ? <Text style={styles.subText}>No booking history.</Text> : null}

              {bookingHistory.map((item) => (
                <View key={item.id} style={styles.reviewRow}>
                  <Text style={styles.valueText}>{item.listingName}</Text>
                  <Text style={styles.subText}>Ref: {item.reference} · Status: {item.status}</Text>
                  <Text style={styles.subText}>Payment: {item.paymentStatus || 'unpaid'}</Text>

                  <TextInput
                    style={styles.input}
                    value={reviewDrafts[item.id]?.rating || '5'}
                    onChangeText={(value) => setReviewDrafts((prev) => ({
                      ...prev,
                      [item.id]: {
                        rating: value,
                        comment: prev[item.id]?.comment || '',
                      },
                    }))}
                    keyboardType='numeric'
                    placeholder='Rating (1-5)'
                    placeholderTextColor='#5a7a57'
                  />
                  <TextInput
                    style={[styles.profileInput, styles.profileInputMultiline]}
                    value={reviewDrafts[item.id]?.comment || ''}
                    onChangeText={(value) => setReviewDrafts((prev) => ({
                      ...prev,
                      [item.id]: {
                        rating: prev[item.id]?.rating || '5',
                        comment: value,
                      },
                    }))}
                    placeholder='Write review...'
                    placeholderTextColor='#6b7280'
                    multiline
                  />

                  <TouchableOpacity style={styles.authRoleButton} onPress={() => submitReview(item.id)}>
                    <Text style={styles.authRoleButtonText}>Leave Review</Text>
                  </TouchableOpacity>
                </View>
              ))}
            </View>
          ) : null}

          {activeSection === 'messages' ? (
            <View style={styles.cardNoMargin}>
              <Text style={styles.valueText}>Messages</Text>
              {!bookings.length ? <Text style={styles.subText}>No conversations yet.</Text> : null}

              {bookings.slice(0, 12).map((booking) => (
                <View key={booking.id} style={styles.reviewRow}>
                  <Text style={styles.valueText}>{booking.listingName}</Text>
                  <Text style={styles.subText}>Ref: {booking.reference}</Text>

                  <TextInput
                    style={[styles.profileInput, styles.profileInputMultiline]}
                    value={messageDrafts[booking.id] || ''}
                    onChangeText={(value) => setMessageDrafts((prev) => ({ ...prev, [booking.id]: value }))}
                    placeholder='Type message to owner...'
                    placeholderTextColor='#6b7280'
                    multiline
                  />

                  <TouchableOpacity style={styles.authRoleButton} onPress={() => sendMessage(booking.id)}>
                    <Text style={styles.authRoleButtonText}>Send Message</Text>
                  </TouchableOpacity>
                </View>
              ))}
            </View>
          ) : null}

          {activeSection === 'reviews' ? (
            <View style={styles.cardNoMargin}>
              <Text style={styles.valueText}>Reviews Given</Text>
              {!reviewsGiven.length ? <Text style={styles.subText}>No reviews submitted yet.</Text> : null}

              {reviewsGiven.map((review) => (
                <View key={review.id} style={styles.reviewRow}>
                  <Text style={styles.valueText}>{review.listingName}</Text>
                  <Text style={styles.subText}>⭐ {Number(review.rating || 0).toFixed(1)}</Text>
                  <Text style={styles.subText}>{review.comment}</Text>
                  <Text style={styles.subText}>{new Date(review.createdAt).toLocaleDateString()}</Text>
                </View>
              ))}
            </View>
          ) : null}
        </View>
      </ScrollView>
    </View>
  );
}
