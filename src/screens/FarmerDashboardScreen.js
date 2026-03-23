import React, { useEffect, useMemo, useState } from 'react';
import { ScrollView, Text, TextInput, TouchableOpacity, View } from 'react-native';
import { appStyles as styles } from '../styles/appStyles';

const API_BASE_URL = process.env.EXPO_PUBLIC_API_BASE_URL || 'http://localhost:4000';

const sections = [
  { id: 'listings', label: 'My Listings' },
  { id: 'requests', label: 'Requests Received' },
  { id: 'calendar', label: 'Booking Calendar' },
  { id: 'earnings', label: 'Earnings' },
  { id: 'messages', label: 'Messages' },
  { id: 'reviews', label: 'Reviews' },
];

export default function FarmerDashboardScreen({ authUser, authHeaders, onAuthRequired }) {
  const [activeSection, setActiveSection] = useState('listings');
  const [feedback, setFeedback] = useState('');

  const [listings, setListings] = useState([]);
  const [bookings, setBookings] = useState([]);
  const [earnings, setEarnings] = useState(null);
  const [messages, setMessages] = useState([]);
  const [reviews, setReviews] = useState([]);

  const [editingListingId, setEditingListingId] = useState(null);
  const [listingDrafts, setListingDrafts] = useState({});
  const [messageDrafts, setMessageDrafts] = useState({});

  const canAccess = authUser?.role === 'farmer' || authUser?.role === 'admin';

  const loadListings = async () => {
    try {
      const response = await fetch(`${API_BASE_URL}/api/listings/mine`, {
        headers: { ...(authHeaders || {}) },
      });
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

  const loadEarnings = async () => {
    try {
      const response = await fetch(`${API_BASE_URL}/api/farmer/earnings`, {
        headers: { ...(authHeaders || {}) },
      });
      const payload = await response.json();
      if (response.ok) {
        setEarnings(payload?.data || null);
      }
    } catch {
      setEarnings(null);
    }
  };

  const loadMessages = async () => {
    try {
      const response = await fetch(`${API_BASE_URL}/api/farmer/messages`, {
        headers: { ...(authHeaders || {}) },
      });
      const payload = await response.json();
      if (response.ok) {
        setMessages(Array.isArray(payload?.data) ? payload.data : []);
      }
    } catch {
      setMessages([]);
    }
  };

  const loadReviews = async () => {
    try {
      const response = await fetch(`${API_BASE_URL}/api/farmer/reviews`, {
        headers: { ...(authHeaders || {}) },
      });
      const payload = await response.json();
      if (response.ok) {
        setReviews(Array.isArray(payload?.data) ? payload.data : []);
      }
    } catch {
      setReviews([]);
    }
  };

  const refreshAll = async () => {
    await Promise.all([loadListings(), loadBookings(), loadEarnings(), loadMessages(), loadReviews()]);
  };

  useEffect(() => {
    if (!authUser?.id) return;
    if (!canAccess) return;
    refreshAll();
  }, [authUser?.id, canAccess]);

  const pendingRequests = useMemo(() => {
    return bookings.filter((booking) => booking.status === 'pending_owner_approval');
  }, [bookings]);

  const calendarEntries = useMemo(() => {
    return bookings
      .filter((booking) => booking.startDate || booking.endDate || booking.collectionDate)
      .sort((left, right) => new Date(left.startDate || left.collectionDate || 0) - new Date(right.startDate || right.collectionDate || 0));
  }, [bookings]);

  const openEdit = (listing) => {
    setEditingListingId(listing.id);
    setListingDrafts((previous) => ({
      ...previous,
      [listing.id]: {
        name: listing.name,
        price: String(listing.price),
        quantity: String(listing.quantity || 1),
        available: listing.available,
      },
    }));
  };

  const cancelEdit = () => {
    setEditingListingId(null);
  };

  const saveListing = async (listingId) => {
    const draft = listingDrafts[listingId];
    if (!draft) return;

    setFeedback('');
    try {
      const response = await fetch(`${API_BASE_URL}/api/listings/${listingId}`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          ...(authHeaders || {}),
        },
        body: JSON.stringify({
          name: draft.name,
          price: Number(draft.price || 0),
          quantity: Number(draft.quantity || 1),
          available: Boolean(draft.available),
        }),
      });

      const payload = await response.json();
      if (!response.ok) {
        setFeedback(payload?.message || 'Failed to update listing.');
        return;
      }

      setFeedback('Listing updated.');
      setEditingListingId(null);
      await Promise.all([loadListings(), loadEarnings()]);
    } catch {
      setFeedback('Backend unavailable. Could not update listing.');
    }
  };

  const removeListing = async (listingId) => {
    setFeedback('');
    try {
      const response = await fetch(`${API_BASE_URL}/api/listings/${listingId}`, {
        method: 'DELETE',
        headers: {
          ...(authHeaders || {}),
        },
      });
      const payload = await response.json();
      if (!response.ok) {
        setFeedback(payload?.message || 'Failed to delete listing.');
        return;
      }

      setFeedback('Listing deleted.');
      await Promise.all([loadListings(), loadEarnings()]);
    } catch {
      setFeedback('Backend unavailable. Could not delete listing.');
    }
  };

  const decideRequest = async (bookingId, status) => {
    setFeedback('');
    try {
      const response = await fetch(`${API_BASE_URL}/api/bookings/${bookingId}/status`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          ...(authHeaders || {}),
        },
        body: JSON.stringify({ status }),
      });

      const payload = await response.json();
      if (!response.ok) {
        setFeedback(payload?.message || 'Failed to update request.');
        return;
      }

      setFeedback(`Request ${status}.`);
      await Promise.all([loadBookings(), loadEarnings()]);
    } catch {
      setFeedback('Backend unavailable. Could not update request.');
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
      setMessageDrafts((previous) => ({ ...previous, [bookingId]: '' }));
      await loadMessages();
    } catch {
      setFeedback('Backend unavailable. Could not send message.');
    }
  };

  if (!authUser?.id) {
    return (
      <View style={styles.pad16}>
        <Text style={styles.valueText}>Farmer Dashboard</Text>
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
        <Text style={styles.valueText}>Farmer Dashboard</Text>
        <Text style={styles.subText}>Only farmers can access this area.</Text>
      </View>
    );
  }

  return (
    <View style={[styles.screen, { flexDirection: 'row' }]}>
      <View style={{ width: 220, borderRightWidth: 1, borderRightColor: '#d1d5db', backgroundColor: '#f8fafc' }}>
        <View style={{ padding: 16, borderBottomWidth: 1, borderBottomColor: '#d1d5db' }}>
          <Text style={styles.valueText}>Farmer Dashboard</Text>
          <Text style={styles.subText}>{authUser.fullName}</Text>
        </View>

        {sections.map((section) => (
          <TouchableOpacity
            key={section.id}
            onPress={() => setActiveSection(section.id)}
            style={{
              paddingHorizontal: 14,
              paddingVertical: 12,
              backgroundColor: activeSection === section.id ? '#dcfce7' : 'transparent',
              borderLeftWidth: activeSection === section.id ? 4 : 0,
              borderLeftColor: '#16a34a',
            }}
          >
            <Text style={{ color: activeSection === section.id ? '#166534' : '#334155', fontWeight: '700' }}>{section.label}</Text>
          </TouchableOpacity>
        ))}
      </View>

      <ScrollView style={{ flex: 1 }} contentContainerStyle={styles.screenBottomPad}>
        <View style={styles.pad16}>
          {feedback ? <Text style={styles.subText}>{feedback}</Text> : null}

          {activeSection === 'listings' ? (
            <View style={styles.cardNoMargin}>
              <Text style={styles.valueText}>My Listings</Text>
              {!listings.length ? <Text style={styles.subText}>No listings yet.</Text> : null}

              {listings.map((listing) => {
                const draft = listingDrafts[listing.id] || {};
                const isEditing = editingListingId === listing.id;

                return (
                  <View key={listing.id} style={styles.reviewRow}>
                    <Text style={styles.valueText}>{listing.name}</Text>
                    <Text style={styles.subText}>Status: {listing.status} · {listing.available ? 'Available' : 'Unavailable'}</Text>

                    {isEditing ? (
                      <>
                        <TextInput
                          style={styles.input}
                          value={draft.name}
                          onChangeText={(value) => setListingDrafts((prev) => ({
                            ...prev,
                            [listing.id]: { ...prev[listing.id], name: value },
                          }))}
                          placeholder='Listing name'
                          placeholderTextColor='#5a7a57'
                        />
                        <TextInput
                          style={styles.input}
                          value={draft.price}
                          onChangeText={(value) => setListingDrafts((prev) => ({
                            ...prev,
                            [listing.id]: { ...prev[listing.id], price: value },
                          }))}
                          keyboardType='numeric'
                          placeholder='Price'
                          placeholderTextColor='#5a7a57'
                        />
                        <TextInput
                          style={styles.input}
                          value={draft.quantity}
                          onChangeText={(value) => setListingDrafts((prev) => ({
                            ...prev,
                            [listing.id]: { ...prev[listing.id], quantity: value },
                          }))}
                          keyboardType='numeric'
                          placeholder='Quantity'
                          placeholderTextColor='#5a7a57'
                        />

                        <View style={styles.authRoleRow}>
                          <TouchableOpacity
                            style={[styles.authRoleButton, draft.available ? styles.authRoleButtonActive : null]}
                            onPress={() => setListingDrafts((prev) => ({
                              ...prev,
                              [listing.id]: { ...prev[listing.id], available: true },
                            }))}
                          >
                            <Text style={[styles.authRoleButtonText, draft.available ? styles.authRoleButtonTextActive : null]}>Available</Text>
                          </TouchableOpacity>
                          <TouchableOpacity
                            style={[styles.authRoleButton, draft.available === false ? styles.authRoleButtonActive : null]}
                            onPress={() => setListingDrafts((prev) => ({
                              ...prev,
                              [listing.id]: { ...prev[listing.id], available: false },
                            }))}
                          >
                            <Text style={[styles.authRoleButtonText, draft.available === false ? styles.authRoleButtonTextActive : null]}>Unavailable</Text>
                          </TouchableOpacity>
                        </View>

                        <View style={styles.authRoleRow}>
                          <TouchableOpacity style={styles.authRoleButton} onPress={() => saveListing(listing.id)}>
                            <Text style={styles.authRoleButtonText}>Save</Text>
                          </TouchableOpacity>
                          <TouchableOpacity style={styles.authRoleButton} onPress={cancelEdit}>
                            <Text style={styles.authRoleButtonText}>Cancel</Text>
                          </TouchableOpacity>
                        </View>
                      </>
                    ) : (
                      <>
                        <Text style={styles.subText}>KES {listing.price} / {listing.unit} · Qty {listing.quantity}</Text>
                        <View style={styles.authRoleRow}>
                          <TouchableOpacity style={styles.authRoleButton} onPress={() => openEdit(listing)}>
                            <Text style={styles.authRoleButtonText}>Edit</Text>
                          </TouchableOpacity>
                          <TouchableOpacity style={styles.authRoleButton} onPress={() => removeListing(listing.id)}>
                            <Text style={styles.authRoleButtonText}>Delete</Text>
                          </TouchableOpacity>
                        </View>
                      </>
                    )}
                  </View>
                );
              })}
            </View>
          ) : null}

          {activeSection === 'requests' ? (
            <View style={styles.cardNoMargin}>
              <Text style={styles.valueText}>Requests Received</Text>
              {!pendingRequests.length ? <Text style={styles.subText}>No pending requests.</Text> : null}

              {pendingRequests.map((request) => (
                <View key={request.id} style={styles.reviewRow}>
                  <Text style={styles.valueText}>{request.listingName}</Text>
                  <Text style={styles.subText}>Ref: {request.reference}</Text>
                  <Text style={styles.subText}>Total: KES {request.total} · Days: {request.days}</Text>
                  <Text style={styles.subText}>Collection: {request.collectionDate || request.startDate || 'Not set'}</Text>
                  <View style={styles.authRoleRow}>
                    <TouchableOpacity style={styles.authRoleButton} onPress={() => decideRequest(request.id, 'approved')}>
                      <Text style={styles.authRoleButtonText}>Approve</Text>
                    </TouchableOpacity>
                    <TouchableOpacity style={styles.authRoleButton} onPress={() => decideRequest(request.id, 'rejected')}>
                      <Text style={styles.authRoleButtonText}>Reject</Text>
                    </TouchableOpacity>
                  </View>
                </View>
              ))}
            </View>
          ) : null}

          {activeSection === 'calendar' ? (
            <View style={styles.cardNoMargin}>
              <Text style={styles.valueText}>Booking Calendar</Text>
              {!calendarEntries.length ? <Text style={styles.subText}>No calendar entries.</Text> : null}

              {calendarEntries.map((entry) => (
                <View key={entry.id} style={styles.reviewRow}>
                  <Text style={styles.valueText}>{entry.listingName}</Text>
                  <Text style={styles.subText}>{entry.startDate || entry.collectionDate || 'N/A'} → {entry.endDate || 'N/A'}</Text>
                  <Text style={styles.subText}>Status: {entry.status}</Text>
                </View>
              ))}
            </View>
          ) : null}

          {activeSection === 'earnings' ? (
            <View style={styles.cardNoMargin}>
              <Text style={styles.valueText}>Earnings</Text>
              <Text style={styles.subText}>Total Revenue: KES {Number(earnings?.summary?.totalRevenue || 0).toFixed(2)}</Text>
              <Text style={styles.subText}>Held Deposits: KES {Number(earnings?.summary?.totalHeldDeposits || 0).toFixed(2)}</Text>
              <Text style={styles.subText}>Paid Bookings: {earnings?.summary?.paidBookings || 0}</Text>
              <Text style={styles.subText}>Total Bookings: {earnings?.summary?.totalBookings || 0}</Text>

              <View style={{ marginTop: 12 }}>
                <Text style={styles.valueText}>History</Text>
                {(earnings?.history || []).slice(0, 12).map((item) => (
                  <View key={item.id} style={styles.reviewRow}>
                    <Text style={styles.valueText}>{item.listingName}</Text>
                    <Text style={styles.subText}>Ref: {item.reference}</Text>
                    <Text style={styles.subText}>KES {item.total} · Payment: {item.paymentStatus}</Text>
                  </View>
                ))}
              </View>
            </View>
          ) : null}

          {activeSection === 'messages' ? (
            <View style={styles.cardNoMargin}>
              <Text style={styles.valueText}>Messages</Text>
              {!bookings.length ? <Text style={styles.subText}>No conversations yet.</Text> : null}

              {bookings.slice(0, 10).map((booking) => (
                <View key={booking.id} style={styles.reviewRow}>
                  <Text style={styles.valueText}>{booking.listingName}</Text>
                  <Text style={styles.subText}>Booking Ref: {booking.reference}</Text>

                  <TextInput
                    style={[styles.profileInput, styles.profileInputMultiline]}
                    value={messageDrafts[booking.id] || ''}
                    onChangeText={(value) => setMessageDrafts((prev) => ({ ...prev, [booking.id]: value }))}
                    placeholder='Write message to seeker...'
                    placeholderTextColor='#6b7280'
                    multiline
                  />

                  <TouchableOpacity style={styles.authRoleButton} onPress={() => sendMessage(booking.id)}>
                    <Text style={styles.authRoleButtonText}>Send Message</Text>
                  </TouchableOpacity>
                </View>
              ))}

              <View style={{ marginTop: 12 }}>
                <Text style={styles.valueText}>Recent Messages</Text>
                {!messages.length ? <Text style={styles.subText}>No recent messages.</Text> : null}
                {messages.slice(0, 12).map((item) => (
                  <View key={item.id} style={styles.reviewRow}>
                    <Text style={styles.subText}>{item.listingName} · {item.bookingReference}</Text>
                    <Text style={styles.subText}>{item.body}</Text>
                  </View>
                ))}
              </View>
            </View>
          ) : null}

          {activeSection === 'reviews' ? (
            <View style={styles.cardNoMargin}>
              <Text style={styles.valueText}>Reviews</Text>
              {!reviews.length ? <Text style={styles.subText}>No reviews yet.</Text> : null}

              {reviews.map((review) => (
                <View key={review.id} style={styles.reviewRow}>
                  <Text style={styles.valueText}>{review.listingName}</Text>
                  <Text style={styles.subText}>Rating: ⭐ {Number(review.rating || 0).toFixed(1)}</Text>
                  <Text style={styles.subText}>{review.comment || 'No comment.'}</Text>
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
