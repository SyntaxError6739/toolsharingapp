import React, { useEffect, useMemo, useState } from 'react';
import { ScrollView, Text, TextInput, TouchableOpacity, View } from 'react-native';
import { appStyles as styles } from '../styles/appStyles';

const API_BASE_URL = process.env.EXPO_PUBLIC_API_BASE_URL || 'http://localhost:4000';

const initialCoordinates = {
  latitude: '-0.3031',
  longitude: '36.0800',
};

export default function CommunityLogisticsScreen({ authUser, authHeaders }) {
  const [latitude, setLatitude] = useState(initialCoordinates.latitude);
  const [longitude, setLongitude] = useState(initialCoordinates.longitude);
  const [radiusKm, setRadiusKm] = useState('20');
  const [toolName, setToolName] = useState('Hand Tractor');
  const [weightKg, setWeightKg] = useState('180');
  const [dropoffLatitude, setDropoffLatitude] = useState('-0.2750');
  const [dropoffLongitude, setDropoffLongitude] = useState('36.1200');
  const [preferredRole, setPreferredRole] = useState('');
  const [notes, setNotes] = useState('Handle carefully. Delivery before evening preferred.');

  const [loadingProviders, setLoadingProviders] = useState(false);
  const [submittingRequest, setSubmittingRequest] = useState(false);
  const [updatingRequestId, setUpdatingRequestId] = useState(null);
  const [providers, setProviders] = useState([]);
  const [myRequests, setMyRequests] = useState([]);
  const [summary, setSummary] = useState(null);
  const [feedback, setFeedback] = useState('');

  const canSubmit = useMemo(() => {
    return toolName && latitude && longitude && dropoffLatitude && dropoffLongitude;
  }, [toolName, latitude, longitude, dropoffLatitude, dropoffLongitude]);

  const loadProviders = async () => {
    setLoadingProviders(true);
    setFeedback('');

    try {
      const params = new URLSearchParams({
        latitude,
        longitude,
        radiusKm,
      });

      if (preferredRole) {
        params.set('role', preferredRole);
      }

      const response = await fetch(`${API_BASE_URL}/api/logistics/providers/nearby?${params.toString()}`, {
        headers: {
          ...(authHeaders || {}),
        },
      });

      const payload = await response.json();
      if (!response.ok) {
        setFeedback(payload?.message || 'Failed to load providers.');
        return;
      }

      setProviders(Array.isArray(payload?.providers) ? payload.providers : []);
    } catch {
      setFeedback('Backend unavailable. Could not load nearby providers.');
    } finally {
      setLoadingProviders(false);
    }
  };

  const loadMyRequests = async () => {
    try {
      const response = await fetch(`${API_BASE_URL}/api/logistics/requests/mine`, {
        headers: {
          ...(authHeaders || {}),
        },
      });

      const payload = await response.json();
      if (response.ok) {
        setMyRequests(Array.isArray(payload?.data) ? payload.data : []);
      }
    } catch {
      setMyRequests([]);
    }
  };

  const loadSummary = async () => {
    try {
      const response = await fetch(`${API_BASE_URL}/api/logistics/network/summary`, {
        headers: {
          ...(authHeaders || {}),
        },
      });

      const payload = await response.json();
      if (response.ok) {
        setSummary(payload?.data || null);
      }
    } catch {
      setSummary(null);
    }
  };

  useEffect(() => {
    if (!authUser?.id) return;
    loadProviders();
    loadMyRequests();
    loadSummary();
  }, [authUser?.id]);

  const createRequest = async () => {
    if (!canSubmit) {
      setFeedback('Please complete pickup, dropoff and tool details.');
      return;
    }

    setSubmittingRequest(true);
    setFeedback('');

    try {
      const response = await fetch(`${API_BASE_URL}/api/logistics/requests`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...(authHeaders || {}),
        },
        body: JSON.stringify({
          toolName,
          weightKg: Number(weightKg || 0),
          preferredRole: preferredRole || undefined,
          notes,
          pickup: {
            latitude: Number(latitude),
            longitude: Number(longitude),
          },
          dropoff: {
            latitude: Number(dropoffLatitude),
            longitude: Number(dropoffLongitude),
          },
        }),
      });

      const payload = await response.json();
      if (!response.ok) {
        setFeedback(payload?.message || 'Could not create delivery request.');
        return;
      }

      setFeedback(payload?.message || 'Delivery request created.');
      await Promise.all([loadMyRequests(), loadSummary(), loadProviders()]);
    } catch {
      setFeedback('Backend unavailable. Could not create request.');
    } finally {
      setSubmittingRequest(false);
    }
  };

  const updateRequestStatus = async (requestId, status) => {
    setUpdatingRequestId(requestId);
    setFeedback('');

    try {
      const response = await fetch(`${API_BASE_URL}/api/logistics/requests/${requestId}/status`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          ...(authHeaders || {}),
        },
        body: JSON.stringify({ status }),
      });

      const payload = await response.json();
      if (!response.ok) {
        setFeedback(payload?.message || 'Failed to update request status.');
        return;
      }

      setFeedback(`Request updated to ${status}.`);
      await Promise.all([loadMyRequests(), loadSummary()]);
    } catch {
      setFeedback('Backend unavailable. Could not update status.');
    } finally {
      setUpdatingRequestId(null);
    }
  };

  const getAvailableActions = (request) => {
    const isAdmin = authUser?.role === 'admin';
    const isRequester = Number(request.requesterUserId) === Number(authUser?.id);
    const isAssignedProvider = Number(request.assignedProvider?.userId) === Number(authUser?.id);

    const byStatus = {
      matched: {
        requester: ['cancelled'],
        provider: ['accepted'],
      },
      accepted: {
        requester: ['cancelled'],
        provider: ['in-transit'],
      },
      'in-transit': {
        requester: ['cancelled'],
        provider: ['delivered'],
      },
      delivered: {
        requester: [],
        provider: [],
      },
      cancelled: {
        requester: [],
        provider: [],
      },
    };

    const map = byStatus[request.status] || { requester: [], provider: [] };
    if (isAdmin) {
      return Array.from(new Set([...map.requester, ...map.provider]));
    }

    if (isRequester) {
      return map.requester;
    }

    if (isAssignedProvider) {
      return map.provider;
    }

    return [];
  };

  if (!authUser?.id) {
    return (
      <View style={styles.pad16}>
        <Text style={styles.valueText}>Community Logistics</Text>
        <Text style={styles.subText}>Sign in to request delivery from riders or nearby farmers.</Text>
      </View>
    );
  }

  return (
    <ScrollView style={styles.screen} contentContainerStyle={styles.screenBottomPad}>
      <View style={styles.header}>
        <Text style={styles.eyebrow}>Community Logistics Network</Text>
        <Text style={styles.headerTitle}>Uber for Farm Tools</Text>
        <Text style={styles.headerSubtitle}>Riders + farmers delivering tools locally</Text>
      </View>

      <View style={styles.pad16}>
        {summary ? (
          <View style={styles.cardNoMargin}>
            <Text style={styles.valueText}>Network Snapshot</Text>
            <Text style={styles.subText}>Active Providers: {summary.activeProviders} / {summary.totalProviders}</Text>
            <Text style={styles.subText}>Total Requests: {summary.totalRequests}</Text>
            <Text style={styles.subText}>Completed Deliveries: {summary.completedDeliveries}</Text>
            <Text style={styles.subText}>Average Base Fee: KES {summary.avgBaseFeeKes}</Text>
          </View>
        ) : null}

        <View style={styles.cardNoMargin}>
          <View style={styles.rowBetween}>
            <Text style={styles.valueText}>Nearby Delivery Partners</Text>
            <TouchableOpacity onPress={loadProviders} disabled={loadingProviders}>
              <Text style={styles.sectionLink}>{loadingProviders ? 'Refreshing...' : 'Refresh ↻'}</Text>
            </TouchableOpacity>
          </View>

          <Text style={styles.inputLabel}>Pickup Latitude</Text>
          <TextInput style={styles.input} value={latitude} onChangeText={setLatitude} placeholder='-0.3031' placeholderTextColor='#5a7a57' />

          <Text style={styles.inputLabel}>Pickup Longitude</Text>
          <TextInput style={styles.input} value={longitude} onChangeText={setLongitude} placeholder='36.0800' placeholderTextColor='#5a7a57' />

          <Text style={styles.inputLabel}>Search Radius (km)</Text>
          <TextInput style={styles.input} value={radiusKm} onChangeText={setRadiusKm} keyboardType='numeric' placeholder='20' placeholderTextColor='#5a7a57' />

          <Text style={styles.inputLabel}>Preferred Partner Type</Text>
          <View style={styles.authRoleRow}>
            <TouchableOpacity
              style={[styles.authRoleButton, !preferredRole ? styles.authRoleButtonActive : null]}
              onPress={() => setPreferredRole('')}
            >
              <Text style={[styles.authRoleButtonText, !preferredRole ? styles.authRoleButtonTextActive : null]}>Any</Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={[styles.authRoleButton, preferredRole === 'rider' ? styles.authRoleButtonActive : null]}
              onPress={() => setPreferredRole('rider')}
            >
              <Text style={[styles.authRoleButtonText, preferredRole === 'rider' ? styles.authRoleButtonTextActive : null]}>Rider</Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={[styles.authRoleButton, preferredRole === 'farmer' ? styles.authRoleButtonActive : null]}
              onPress={() => setPreferredRole('farmer')}
            >
              <Text style={[styles.authRoleButtonText, preferredRole === 'farmer' ? styles.authRoleButtonTextActive : null]}>Farmer</Text>
            </TouchableOpacity>
          </View>

          {providers.length ? providers.map((provider) => (
            <View key={provider.id} style={styles.reviewRow}>
              <Text style={styles.valueText}>{provider.name} · {provider.role}</Text>
              <Text style={styles.subText}>{provider.vehicleType} · Capacity {provider.capacityKg}kg</Text>
              <Text style={styles.subText}>⭐ {provider.rating} · {provider.distanceKm} km · ETA {provider.estimatedPickupMinutes} min</Text>
              <Text style={styles.subText}>Est. Fee: KES {provider.estimatedPriceKes}</Text>
            </View>
          )) : <Text style={styles.subText}>No providers in this radius yet.</Text>}
        </View>

        <View style={styles.cardNoMargin}>
          <Text style={styles.valueText}>Request Delivery</Text>

          <Text style={styles.inputLabel}>Tool / Item Name</Text>
          <TextInput style={styles.input} value={toolName} onChangeText={setToolName} placeholder='Hand Tractor' placeholderTextColor='#5a7a57' />

          <Text style={styles.inputLabel}>Estimated Weight (kg)</Text>
          <TextInput style={styles.input} value={weightKg} onChangeText={setWeightKg} keyboardType='numeric' placeholder='180' placeholderTextColor='#5a7a57' />

          <Text style={styles.inputLabel}>Dropoff Latitude</Text>
          <TextInput style={styles.input} value={dropoffLatitude} onChangeText={setDropoffLatitude} placeholder='-0.2750' placeholderTextColor='#5a7a57' />

          <Text style={styles.inputLabel}>Dropoff Longitude</Text>
          <TextInput style={styles.input} value={dropoffLongitude} onChangeText={setDropoffLongitude} placeholder='36.1200' placeholderTextColor='#5a7a57' />

          <Text style={styles.inputLabel}>Notes</Text>
          <TextInput
            style={[styles.profileInput, styles.profileInputMultiline]}
            value={notes}
            onChangeText={setNotes}
            placeholder='Any handling notes...'
            placeholderTextColor='#6b7280'
            multiline
          />

          {feedback ? <Text style={styles.subText}>{feedback}</Text> : null}

          <TouchableOpacity
            style={[styles.btnPrimary, submittingRequest ? styles.btnDisabled : null]}
            onPress={createRequest}
            disabled={submittingRequest}
          >
            <Text style={styles.btnPrimaryText}>{submittingRequest ? 'Requesting...' : 'Request Transport Match'}</Text>
          </TouchableOpacity>
        </View>

        <View style={styles.cardNoMargin}>
          <Text style={styles.valueText}>My Delivery Requests</Text>
          {!myRequests.length ? <Text style={styles.subText}>No requests yet.</Text> : null}
          {myRequests.map((request) => (
            <View key={request.id} style={styles.reviewRow}>
              <Text style={styles.valueText}>{request.toolName} · {request.status}</Text>
              <Text style={styles.subText}>Ref: {request.reference}</Text>
              <Text style={styles.subText}>Distance: {request.distanceKm} km · Est. KES {request.estimatedPriceKes}</Text>
              <Text style={styles.subText}>
                {request.assignedProvider
                  ? `Matched with ${request.assignedProvider.name} (${request.assignedProvider.vehicleType})`
                  : 'Awaiting matching partner'}
              </Text>

              {getAvailableActions(request).length ? (
                <View style={[styles.authRoleRow, { marginTop: 10 }]}> 
                  {getAvailableActions(request).map((statusAction) => (
                    <TouchableOpacity
                      key={`${request.id}-${statusAction}`}
                      style={[
                        styles.authRoleButton,
                        statusAction === 'cancelled' ? null : styles.authRoleButtonActive,
                        updatingRequestId === request.id ? styles.btnDisabled : null,
                      ]}
                      onPress={() => updateRequestStatus(request.id, statusAction)}
                      disabled={updatingRequestId === request.id}
                    >
                      <Text
                        style={[
                          styles.authRoleButtonText,
                          statusAction === 'cancelled' ? null : styles.authRoleButtonTextActive,
                        ]}
                      >
                        {updatingRequestId === request.id ? 'Updating...' : statusAction}
                      </Text>
                    </TouchableOpacity>
                  ))}
                </View>
              ) : null}
            </View>
          ))}
        </View>
      </View>
    </ScrollView>
  );
}
