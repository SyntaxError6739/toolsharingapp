import React, { useEffect, useMemo, useState } from 'react';
import { ScrollView, Text, TextInput, TouchableOpacity, View } from 'react-native';
import { appStyles as styles } from '../styles/appStyles';

const API_BASE_URL = process.env.EXPO_PUBLIC_API_BASE_URL || 'http://localhost:4000';

const sections = [
  { id: 'users', label: 'User Management' },
  { id: 'listings', label: 'Listings Management' },
  { id: 'analytics', label: 'Reports & Analytics' },
  { id: 'disputes', label: 'Disputes & Complaints' },
  { id: 'settings', label: 'System Settings' },
];

export default function AdminDashboardScreen({ authUser, authHeaders }) {
  const [activeSection, setActiveSection] = useState('users');
  const [feedback, setFeedback] = useState('');

  const [users, setUsers] = useState([]);
  const [listings, setListings] = useState([]);
  const [analytics, setAnalytics] = useState(null);
  const [disputes, setDisputes] = useState([]);
  const [settings, setSettings] = useState({});

  const [resolutionDrafts, setResolutionDrafts] = useState({});
  const [settingDrafts, setSettingDrafts] = useState({});

  const isAdmin = authUser?.role === 'admin';

  const loadUsers = async () => {
    try {
      const response = await fetch(`${API_BASE_URL}/api/admin/users`, { headers: { ...(authHeaders || {}) } });
      const payload = await response.json();
      if (response.ok) {
        setUsers(Array.isArray(payload?.data) ? payload.data : []);
      }
    } catch {
      setUsers([]);
    }
  };

  const loadListings = async () => {
    try {
      const response = await fetch(`${API_BASE_URL}/api/admin/listings`, { headers: { ...(authHeaders || {}) } });
      const payload = await response.json();
      if (response.ok) {
        setListings(Array.isArray(payload?.data) ? payload.data : []);
      }
    } catch {
      setListings([]);
    }
  };

  const loadAnalytics = async () => {
    try {
      const response = await fetch(`${API_BASE_URL}/api/admin/analytics`, { headers: { ...(authHeaders || {}) } });
      const payload = await response.json();
      if (response.ok) {
        setAnalytics(payload?.data || null);
      }
    } catch {
      setAnalytics(null);
    }
  };

  const loadDisputes = async () => {
    try {
      const response = await fetch(`${API_BASE_URL}/api/admin/disputes`, { headers: { ...(authHeaders || {}) } });
      const payload = await response.json();
      if (response.ok) {
        setDisputes(Array.isArray(payload?.data) ? payload.data : []);
      }
    } catch {
      setDisputes([]);
    }
  };

  const loadSettings = async () => {
    try {
      const response = await fetch(`${API_BASE_URL}/api/admin/settings`, { headers: { ...(authHeaders || {}) } });
      const payload = await response.json();
      if (response.ok) {
        setSettings(payload?.data || {});
      }
    } catch {
      setSettings({});
    }
  };

  const refreshAll = async () => {
    await Promise.all([loadUsers(), loadListings(), loadAnalytics(), loadDisputes(), loadSettings()]);
  };

  useEffect(() => {
    if (!isAdmin) return;
    refreshAll();
  }, [isAdmin]);

  const updateUser = async (userId, payload) => {
    setFeedback('');
    try {
      const response = await fetch(`${API_BASE_URL}/api/admin/users/${userId}`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          ...(authHeaders || {}),
        },
        body: JSON.stringify(payload),
      });
      const data = await response.json();
      if (!response.ok) {
        setFeedback(data?.message || 'Failed to update user.');
        return;
      }
      setFeedback('User updated successfully.');
      await Promise.all([loadUsers(), loadAnalytics()]);
    } catch {
      setFeedback('Backend unavailable. Could not update user.');
    }
  };

  const removeUser = async (userId) => {
    setFeedback('');
    try {
      const response = await fetch(`${API_BASE_URL}/api/admin/users/${userId}`, {
        method: 'DELETE',
        headers: {
          ...(authHeaders || {}),
        },
      });
      const data = await response.json();
      if (!response.ok) {
        setFeedback(data?.message || 'Failed to remove user.');
        return;
      }
      setFeedback('User marked as removed.');
      await Promise.all([loadUsers(), loadAnalytics()]);
    } catch {
      setFeedback('Backend unavailable. Could not remove user.');
    }
  };

  const moderateListing = async (listingId, status) => {
    setFeedback('');
    try {
      const response = await fetch(`${API_BASE_URL}/api/admin/listings/${listingId}/moderation`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          ...(authHeaders || {}),
        },
        body: JSON.stringify({ status }),
      });
      const data = await response.json();
      if (!response.ok) {
        setFeedback(data?.message || 'Failed to moderate listing.');
        return;
      }
      setFeedback('Listing moderation updated.');
      await Promise.all([loadListings(), loadAnalytics()]);
    } catch {
      setFeedback('Backend unavailable. Could not moderate listing.');
    }
  };

  const resolveDispute = async (disputeId, status) => {
    const note = resolutionDrafts[disputeId] || '';
    setFeedback('');

    try {
      const response = await fetch(`${API_BASE_URL}/api/admin/disputes/${disputeId}/resolve`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          ...(authHeaders || {}),
        },
        body: JSON.stringify({
          status,
          resolutionNote: note,
        }),
      });
      const data = await response.json();
      if (!response.ok) {
        setFeedback(data?.message || 'Failed to resolve dispute.');
        return;
      }
      setFeedback('Dispute updated.');
      await Promise.all([loadDisputes(), loadAnalytics()]);
    } catch {
      setFeedback('Backend unavailable. Could not update dispute.');
    }
  };

  const updateSetting = async (key, value) => {
    setFeedback('');
    try {
      const response = await fetch(`${API_BASE_URL}/api/admin/settings`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          ...(authHeaders || {}),
        },
        body: JSON.stringify({ key, value }),
      });
      const data = await response.json();
      if (!response.ok) {
        setFeedback(data?.message || 'Failed to update setting.');
        return;
      }
      setFeedback('Setting updated.');
      await loadSettings();
    } catch {
      setFeedback('Backend unavailable. Could not update setting.');
    }
  };

  const pendingListings = useMemo(() => listings.filter((entry) => entry.status === 'pending'), [listings]);

  if (!isAdmin) {
    return (
      <View style={styles.pad16}>
        <Text style={styles.valueText}>Admin Dashboard</Text>
        <Text style={styles.subText}>Only admin users can access this dashboard.</Text>
      </View>
    );
  }

  return (
    <View style={[styles.screen, { flexDirection: 'row' }]}>
      <View style={{ width: 220, borderRightWidth: 1, borderRightColor: '#d1d5db', backgroundColor: '#f8fafc' }}>
        <View style={{ padding: 16, borderBottomWidth: 1, borderBottomColor: '#d1d5db' }}>
          <Text style={styles.valueText}>Admin Dashboard</Text>
          <Text style={styles.subText}>Role: {authUser.role}</Text>
        </View>

        {sections.map((section) => (
          <TouchableOpacity
            key={section.id}
            onPress={() => setActiveSection(section.id)}
            style={{
              paddingHorizontal: 14,
              paddingVertical: 12,
              backgroundColor: activeSection === section.id ? '#dbeafe' : 'transparent',
              borderLeftWidth: activeSection === section.id ? 4 : 0,
              borderLeftColor: '#2563eb',
            }}
          >
            <Text style={{ color: activeSection === section.id ? '#1d4ed8' : '#334155', fontWeight: '700' }}>{section.label}</Text>
          </TouchableOpacity>
        ))}
      </View>

      <ScrollView style={{ flex: 1 }} contentContainerStyle={styles.screenBottomPad}>
        <View style={styles.pad16}>
          {feedback ? <Text style={styles.subText}>{feedback}</Text> : null}

          {activeSection === 'users' ? (
            <View style={styles.cardNoMargin}>
              <Text style={styles.valueText}>User Management</Text>
              {users.map((user) => (
                <View key={user.id} style={styles.reviewRow}>
                  <Text style={styles.valueText}>{user.fullName} ({user.role})</Text>
                  <Text style={styles.subText}>@{user.username} · {user.phone}</Text>
                  <Text style={styles.subText}>Status: {user.userStatus || 'active'}</Text>
                  <View style={styles.authRoleRow}>
                    <TouchableOpacity style={styles.authRoleButton} onPress={() => updateUser(user.id, { role: 'farmer' })}>
                      <Text style={styles.authRoleButtonText}>Make Farmer</Text>
                    </TouchableOpacity>
                    <TouchableOpacity style={styles.authRoleButton} onPress={() => updateUser(user.id, { role: 'seeker' })}>
                      <Text style={styles.authRoleButtonText}>Make Seeker</Text>
                    </TouchableOpacity>
                    <TouchableOpacity style={styles.authRoleButton} onPress={() => updateUser(user.id, { userStatus: 'suspended' })}>
                      <Text style={styles.authRoleButtonText}>Suspend</Text>
                    </TouchableOpacity>
                    <TouchableOpacity style={styles.authRoleButton} onPress={() => updateUser(user.id, { userStatus: 'active' })}>
                      <Text style={styles.authRoleButtonText}>Activate</Text>
                    </TouchableOpacity>
                    <TouchableOpacity style={styles.authRoleButton} onPress={() => removeUser(user.id)}>
                      <Text style={styles.authRoleButtonText}>Remove</Text>
                    </TouchableOpacity>
                  </View>
                </View>
              ))}
            </View>
          ) : null}

          {activeSection === 'listings' ? (
            <View style={styles.cardNoMargin}>
              <Text style={styles.valueText}>Listings Management</Text>
              <Text style={styles.subText}>Pending approvals: {pendingListings.length}</Text>
              {listings.map((listing) => (
                <View key={listing.id} style={styles.reviewRow}>
                  <Text style={styles.valueText}>{listing.name}</Text>
                  <Text style={styles.subText}>{listing.owner} · {listing.county}</Text>
                  <Text style={styles.subText}>Status: {listing.status}</Text>
                  <View style={styles.authRoleRow}>
                    <TouchableOpacity style={styles.authRoleButton} onPress={() => moderateListing(listing.id, 'active')}>
                      <Text style={styles.authRoleButtonText}>Approve</Text>
                    </TouchableOpacity>
                    <TouchableOpacity style={styles.authRoleButton} onPress={() => moderateListing(listing.id, 'rejected')}>
                      <Text style={styles.authRoleButtonText}>Reject</Text>
                    </TouchableOpacity>
                    <TouchableOpacity style={styles.authRoleButton} onPress={() => moderateListing(listing.id, 'suspended')}>
                      <Text style={styles.authRoleButtonText}>Suspend</Text>
                    </TouchableOpacity>
                  </View>
                </View>
              ))}
            </View>
          ) : null}

          {activeSection === 'analytics' ? (
            <View style={styles.cardNoMargin}>
              <Text style={styles.valueText}>Reports & Analytics</Text>
              <Text style={styles.subText}>Users: {analytics?.summary?.users ?? 0}</Text>
              <Text style={styles.subText}>Listings: {analytics?.summary?.listings ?? 0}</Text>
              <Text style={styles.subText}>Bookings: {analytics?.summary?.bookings ?? 0}</Text>
              <Text style={styles.subText}>Transactions: {analytics?.summary?.transactions ?? 0}</Text>
              <Text style={styles.subText}>Total Booking Value: KES {analytics?.summary?.totalBookingValue ?? 0}</Text>
              <Text style={styles.subText}>Total Transaction Value: KES {analytics?.summary?.totalTransactionsValue ?? 0}</Text>

              <View style={{ marginTop: 12 }}>
                <Text style={styles.valueText}>Listing Status Breakdown</Text>
                {(analytics?.listingStatusBreakdown || []).map((entry) => (
                  <Text key={entry.status} style={styles.subText}>{entry.status}: {entry.count}</Text>
                ))}
              </View>
            </View>
          ) : null}

          {activeSection === 'disputes' ? (
            <View style={styles.cardNoMargin}>
              <Text style={styles.valueText}>Disputes & Complaints</Text>
              {!disputes.length ? <Text style={styles.subText}>No disputes found.</Text> : null}
              {disputes.map((dispute) => (
                <View key={dispute.id} style={styles.reviewRow}>
                  <Text style={styles.valueText}>Case #{dispute.id} · {dispute.status}</Text>
                  <Text style={styles.subText}>Category: {dispute.category}</Text>
                  <Text style={styles.subText}>{dispute.description}</Text>
                  <TextInput
                    style={styles.input}
                    placeholder='Resolution note'
                    placeholderTextColor='#5a7a57'
                    value={resolutionDrafts[dispute.id] || ''}
                    onChangeText={(value) => setResolutionDrafts((prev) => ({ ...prev, [dispute.id]: value }))}
                  />
                  <View style={styles.authRoleRow}>
                    <TouchableOpacity style={styles.authRoleButton} onPress={() => resolveDispute(dispute.id, 'resolved')}>
                      <Text style={styles.authRoleButtonText}>Resolve</Text>
                    </TouchableOpacity>
                    <TouchableOpacity style={styles.authRoleButton} onPress={() => resolveDispute(dispute.id, 'rejected')}>
                      <Text style={styles.authRoleButtonText}>Reject Claim</Text>
                    </TouchableOpacity>
                  </View>
                </View>
              ))}
            </View>
          ) : null}

          {activeSection === 'settings' ? (
            <View style={styles.cardNoMargin}>
              <Text style={styles.valueText}>System Settings</Text>

              {Object.entries(settings || {}).map(([key, value]) => (
                <View key={key} style={styles.reviewRow}>
                  <Text style={styles.valueText}>{key}</Text>
                  <Text style={styles.subText}>Current: {String(value)}</Text>
                  <TextInput
                    style={styles.input}
                    placeholder={`New value for ${key}`}
                    placeholderTextColor='#5a7a57'
                    value={settingDrafts[key] ?? String(value)}
                    onChangeText={(nextValue) => setSettingDrafts((prev) => ({ ...prev, [key]: nextValue }))}
                  />
                  <View style={styles.authRoleRow}>
                    <TouchableOpacity style={styles.authRoleButton} onPress={() => updateSetting(key, value === 'true' ? 'false' : 'true')}>
                      <Text style={styles.authRoleButtonText}>Toggle</Text>
                    </TouchableOpacity>
                    <TouchableOpacity style={styles.authRoleButton} onPress={() => updateSetting(key, settingDrafts[key] ?? String(value))}>
                      <Text style={styles.authRoleButtonText}>Edit</Text>
                    </TouchableOpacity>
                  </View>
                </View>
              ))}
            </View>
          ) : null}
        </View>
      </ScrollView>
    </View>
  );
}
