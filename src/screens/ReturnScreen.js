import React, { useState } from 'react';
import { ScrollView, Text, TextInput, TouchableOpacity, View } from 'react-native';
import { appStyles as styles } from '../styles/appStyles';

const API_BASE_URL = 'http://localhost:4000';

export default function ReturnScreen({
  booking,
  authUser,
  authHeaders,
  onReturnProcessed,
  onBack,
}) {
  const [returnedAt, setReturnedAt] = useState('');
  const [latitude, setLatitude] = useState('');
  const [longitude, setLongitude] = useState('');
  const [location, setLocation] = useState('');
  const [isProcessing, setIsProcessing] = useState(false);
  const [error, setError] = useState('');
  const [result, setResult] = useState(null);

  if (!booking) {
    return (
      <View style={styles.pad16}>
        <Text style={styles.subText}>No booking selected.</Text>
      </View>
    );
  }

  const endDate = booking.endDate ? new Date(booking.endDate) : null;
  const today = new Date();
  const isLate = endDate && today > endDate;
  const daysOverdue = endDate ? Math.ceil((today - endDate) / (1000 * 60 * 60 * 24)) : 0;
  const estimatedPenalty = daysOverdue > 0 ? daysOverdue * (booking.total / booking.days * 0.5) : 0;

  const processReturn = async () => {
    if (!returnedAt) {
      setError('Please enter the return date and time.');
      return;
    }

    setError('');
    setIsProcessing(true);

    try {
      const payload = {
        returnedAt: new Date(returnedAt).toISOString(),
      };

      if (latitude && longitude) {
        payload.latitude = Number(latitude);
        payload.longitude = Number(longitude);
        payload.location = location || 'Unknown location';
      }

      const response = await fetch(`${API_BASE_URL}/api/bookings/${booking.id}/return`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', ...(authHeaders || {}) },
        body: JSON.stringify(payload),
      });

      const data = await response.json();
      if (!response.ok) {
        setError(data?.message || 'Could not process return.');
        return;
      }

      setResult(data?.data || null);
      if (onReturnProcessed) {
        onReturnProcessed(data?.data);
      }
    } catch (err) {
      setError('Backend unreachable. Ensure server is running on port 4000.');
    } finally {
      setIsProcessing(false);
    }
  };

  if (result) {
    return (
      <ScrollView style={styles.screen} contentContainerStyle={styles.screenBottomPad}>
        <View style={styles.header}>
          <Text style={styles.eyebrow}>Return Processed</Text>
          <Text style={styles.headerTitle}>{booking.listingName}</Text>
        </View>

        <View style={styles.pad16}>
          <View style={[styles.cardNoMargin, { backgroundColor: '#d4f4dd', borderColor: '#2d5a3d' }]}>
            <Text style={[styles.successIcon, { textAlign: 'center', fontSize: 40 }]}>✓</Text>
            <Text style={[styles.valueText, { color: '#2d5a3d', textAlign: 'center' }]}>Return Recorded</Text>
          </View>

          <View style={styles.cardNoMargin}>
            <View style={styles.rowBetweenLine}>
              <Text style={styles.subText}>Return Date</Text>
              <Text style={styles.valueText}>{new Date(result.returnedAt).toLocaleDateString()}</Text>
            </View>
            <View style={styles.rowBetweenLine}>
              <Text style={styles.subText}>Days Overdue</Text>
              <Text style={[styles.valueText, result.penaltyDays > 0 ? { color: '#b91c1c' } : null]}>
                {result.penaltyDays} days
              </Text>
            </View>
            {result.penaltyDays > 0 ? (
              <>
                <View style={styles.rowBetweenLine}>
                  <Text style={styles.subText}>Late Fee Applied</Text>
                  <Text style={[styles.valueText, { color: '#b91c1c' }]}>KES {result.penaltyAmount.toFixed(2)}</Text>
                </View>
                <View style={styles.divider} />
                <View style={styles.rowBetweenLine}>
                  <Text style={styles.subText}>Net After Penalty</Text>
                  <Text style={styles.valueText}>
                    KES {(result.securityDeposit - result.penaltyAmount).toFixed(2)}
                  </Text>
                </View>
              </>
            ) : (
              <View style={styles.rowBetweenLine}>
                <Text style={styles.subText}>Status</Text>
                <Text style={[styles.valueText, { color: '#16a34a' }]}>On Time ✓</Text>
              </View>
            )}
          </View>

          {result.returnLocation ? (
            <View style={styles.cardNoMargin}>
              <Text style={styles.valueText}>Return Location</Text>
              <Text style={styles.subText}>{result.returnLocation}</Text>
            </View>
          ) : null}

          <TouchableOpacity style={styles.btnPrimary} onPress={onBack}>
            <Text style={styles.btnPrimaryText}>Back to Bookings</Text>
          </TouchableOpacity>
        </View>
      </ScrollView>
    );
  }

  return (
    <ScrollView style={styles.screen} contentContainerStyle={styles.screenBottomPad}>
      <View style={styles.header}>
        <TouchableOpacity onPress={onBack}>
          <Text style={styles.backLink}>← Back</Text>
        </TouchableOpacity>
        <Text style={styles.eyebrow}>Return Item</Text>
        <Text style={styles.headerTitle}>{booking.listingName}</Text>
      </View>

      <View style={styles.pad16}>
        {isLate ? (
          <View style={[styles.cardNoMargin, { backgroundColor: '#fde8e8', borderColor: '#8b3a3a' }]}>
            <Text style={[styles.valueText, { color: '#8b3a3a' }]}>⚠ Late Return Detected</Text>
            <Text style={[styles.subText, { color: '#8b3a3a' }]}>
              Return was due {Math.abs(daysOverdue)} days ago. Late fees will be applied.
            </Text>
            <Text style={[styles.priceBig, { color: '#b91c1c', marginTop: 8 }]}>
              Est. Penalty: KES {estimatedPenalty.toFixed(2)}
            </Text>
          </View>
        ) : null}

        <View style={styles.cardNoMargin}>
          <View style={styles.rowBetweenLine}>
            <Text style={styles.subText}>Expected Return Date</Text>
            <Text style={styles.valueText}>{endDate?.toLocaleDateString() || 'N/A'}</Text>
          </View>
          <View style={styles.rowBetweenLine}>
            <Text style={styles.subText}>Days Hired</Text>
            <Text style={styles.valueText}>{booking.days} days</Text>
          </View>
          <View style={styles.rowBetweenLine}>
            <Text style={styles.subText}>Daily Rate (for penalties)</Text>
            <Text style={styles.valueText}>KES {(booking.total / booking.days * 0.5).toFixed(2)}</Text>
          </View>
        </View>

        <Text style={styles.inputLabel}>Return Date & Time</Text>
        <TextInput
          style={styles.input}
          placeholder='2025-03-19T14:30:00'
          placeholderTextColor='#5a7a57'
          value={returnedAt}
          onChangeText={setReturnedAt}
        />

        <Text style={styles.inputLabel}>Return Latitude (Optional)</Text>
        <TextInput
          style={styles.input}
          placeholder='-1.2921'
          placeholderTextColor='#5a7a57'
          value={latitude}
          onChangeText={setLatitude}
          keyboardType='decimal-pad'
        />

        <Text style={styles.inputLabel}>Return Longitude (Optional)</Text>
        <TextInput
          style={styles.input}
          placeholder='36.8219'
          placeholderTextColor='#5a7a57'
          value={longitude}
          onChangeText={setLongitude}
          keyboardType='decimal-pad'
        />

        <Text style={styles.inputLabel}>Return Location (Optional)</Text>
        <TextInput
          style={styles.input}
          placeholder='e.g. Main warehouse, Plot 5'
          placeholderTextColor='#5a7a57'
          value={location}
          onChangeText={setLocation}
        />

        {error ? <Text style={styles.warnText}>{error}</Text> : null}

        <TouchableOpacity
          style={[styles.btnPrimary, isProcessing && styles.btnDisabled]}
          onPress={processReturn}
          disabled={isProcessing}
        >
          <Text style={styles.btnPrimaryText}>{isProcessing ? 'Processing...' : 'Process Return'}</Text>
        </TouchableOpacity>

        <TouchableOpacity style={styles.btnOutline} onPress={onBack}>
          <Text style={styles.btnOutlineText}>Cancel</Text>
        </TouchableOpacity>
      </View>
    </ScrollView>
  );
}
