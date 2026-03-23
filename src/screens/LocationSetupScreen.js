import React, { useState } from 'react';
import { ScrollView, Text, TextInput, TouchableOpacity, View } from 'react-native';
import { appStyles as styles } from '../styles/appStyles';

const API_BASE_URL = 'http://localhost:4000';

export default function LocationSetupScreen({
  listing,
  authUser,
  authHeaders,
  onLocationSet,
  onBack,
}) {
  const [latitude, setLatitude] = useState(listing?.latitude ? String(listing.latitude) : '');
  const [longitude, setLongitude] = useState(listing?.longitude ? String(listing.longitude) : '');
  const [isSaving, setIsSaving] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState(false);

  if (!listing) {
    return (
      <View style={styles.pad16}>
        <Text style={styles.subText}>No listing selected.</Text>
      </View>
    );
  }

  const setLocation = async () => {
    if (!latitude || !longitude) {
      setError('Please enter both latitude and longitude.');
      return;
    }

    const lat = Number(latitude);
    const lon = Number(longitude);

    if (isNaN(lat) || isNaN(lon)) {
      setError('Latitude and longitude must be valid numbers.');
      return;
    }

    if (lat < -90 || lat > 90) {
      setError('Latitude must be between -90 and 90.');
      return;
    }

    if (lon < -180 || lon > 180) {
      setError('Longitude must be between -180 and 180.');
      return;
    }

    setError('');
    setIsSaving(true);

    try {
      const response = await fetch(`${API_BASE_URL}/api/listings/${listing.id}/set-location`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', ...(authHeaders || {}) },
        body: JSON.stringify({
          latitude: lat,
          longitude: lon,
        }),
      });

      const data = await response.json();
      if (!response.ok) {
        setError(data?.message || 'Could not set location.');
        return;
      }

      setSuccess(true);
      if (onLocationSet) {
        onLocationSet(data?.data);
      }

      setTimeout(() => {
        if (onBack) onBack();
      }, 1500);
    } catch (err) {
      setError('Backend unreachable. Ensure server is running on port 4000.');
    } finally {
      setIsSaving(false);
    }
  };

  if (success) {
    return (
      <View style={[styles.screen, styles.centerContent]}>
        <View style={styles.pad16}>
          <Text style={styles.successIcon}>📍</Text>
          <Text style={styles.successTitle}>Location Set!</Text>
          <Text style={styles.subTextCenter}>
            Coordinates saved for {listing.name}. Renters can now track return locations against this point.
          </Text>
          <TouchableOpacity style={styles.btnPrimary} onPress={onBack}>
            <Text style={styles.btnPrimaryText}>Back to Listings</Text>
          </TouchableOpacity>
        </View>
      </View>
    );
  }

  return (
    <ScrollView style={styles.screen} contentContainerStyle={styles.screenBottomPad}>
      <View style={styles.header}>
        <TouchableOpacity onPress={onBack}>
          <Text style={styles.backLink}>← Back</Text>
        </TouchableOpacity>
        <Text style={styles.eyebrow}>Set Pickup Location</Text>
        <Text style={styles.headerTitle}>{listing.name}</Text>
      </View>

      <View style={styles.pad16}>
        <View style={styles.cardNoMargin}>
          <Text style={styles.valueText}>Current Location</Text>
          <Text style={styles.subText}>{listing.location || 'Not specified'}</Text>
          <Text style={styles.subText}>
            {listing.latitude && listing.longitude
              ? `Coordinates: ${Number(listing.latitude).toFixed(4)}, ${Number(listing.longitude).toFixed(4)}`
              : 'No GPS coordinates set yet'}
          </Text>
        </View>

        <Text style={styles.inputLabel}>Latitude</Text>
        <TextInput
          style={styles.input}
          placeholder='-1.2921 (Nairobi example)'
          placeholderTextColor='#5a7a57'
          value={latitude}
          onChangeText={setLatitude}
          keyboardType='decimal-pad'
        />

        <Text style={styles.inputLabel}>Longitude</Text>
        <TextInput
          style={styles.input}
          placeholder='36.8219 (Nairobi example)'
          placeholderTextColor='#5a7a57'
          value={longitude}
          onChangeText={setLongitude}
          keyboardType='decimal-pad'
        />

        <View style={[styles.cardNoMargin, { backgroundColor: '#eff6ff', borderColor: '#0369a1' }]}>
          <Text style={[styles.valueText, { color: '#0369a1' }]}>💡 How to get coordinates</Text>
          <Text style={[styles.subText, { color: '#0369a1', marginTop: 8 }]}>
            • Use Google Maps and right-click to copy coordinates
          </Text>
          <Text style={[styles.subText, { color: '#0369a1' }]}>
            • Use GPS on your phone to get current location
          </Text>
          <Text style={[styles.subText, { color: '#0369a1' }]}>
            • Coordinates help track return locations (within 1km match is ok)
          </Text>
        </View>

        {error ? <Text style={styles.warnText}>{error}</Text> : null}

        <TouchableOpacity
          style={[styles.btnPrimary, isSaving && styles.btnDisabled]}
          onPress={setLocation}
          disabled={isSaving}
        >
          <Text style={styles.btnPrimaryText}>{isSaving ? 'Saving...' : 'Save Location'}</Text>
        </TouchableOpacity>

        <TouchableOpacity style={styles.btnOutline} onPress={onBack}>
          <Text style={styles.btnOutlineText}>Cancel</Text>
        </TouchableOpacity>
      </View>
    </ScrollView>
  );
}
