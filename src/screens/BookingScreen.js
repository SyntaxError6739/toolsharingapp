import React, { useMemo, useState } from 'react';
import { ScrollView, Text, TextInput, TouchableOpacity, View } from 'react-native';
import { RemoteImage } from '../components/RemoteImage';
import { appStyles as styles } from '../styles/appStyles';
import { stars } from '../utils/format';

const API_BASE_URL = 'http://localhost:4000';

export default function BookingScreen({
  selectedListing,
  bookingStep,
  setBookingStep,
  days,
  setDays,
  onBackToListings,
  onBackHome,
  authUser,
  onAuthRequired,
}) {
  const [phone, setPhone] = useState('');
  const [collectionDate, setCollectionDate] = useState('');
  const [submitError, setSubmitError] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [confirmedBooking, setConfirmedBooking] = useState(null);

  if (!selectedListing) {
    return (
      <View style={styles.pad16}><Text style={styles.subText}>Select a listing first.</Text></View>
    );
  }

  const total = selectedListing.price * days;
  const commission = Math.round(total * 0.05);
  const grandTotal = total + commission;
  const transactionMode = selectedListing.mode || (selectedListing.category === 'personnel' || selectedListing.category === 'irrigation-tools' || selectedListing.category === 'tools' ? 'hire' : 'buy');
  const actionLabel = transactionMode === 'hire' ? 'Hire' : 'Buy';
  const quantityLabel = transactionMode === 'hire' ? 'Duration (days)' : `Quantity (${selectedListing.unit})`;
  const dateLabel = transactionMode === 'hire' ? 'Collection Date' : 'Delivery Date';

  const confirmationRows = useMemo(() => {
    const responseAmount = confirmedBooking?.total;
    return [
      ['Reference', confirmedBooking?.reference || 'SS-20250312-4821'],
      [transactionMode === 'hire' ? 'Service' : 'Item', confirmedBooking?.listingName || selectedListing.name],
      ['Provider', confirmedBooking?.owner || selectedListing.owner],
      ['Amount', `KES ${responseAmount || grandTotal}`],
      ['Status', confirmedBooking?.status || 'Awaiting Payment'],
    ];
  }, [confirmedBooking, grandTotal, selectedListing.name, selectedListing.owner, transactionMode]);

  const submitBooking = async () => {
    if (!authUser) {
      onAuthRequired();
      return;
    }

    const normalizedPhone = phone.replace(/\s+/g, '');
    if (!normalizedPhone) {
      setSubmitError('Please enter your M-Pesa phone number.');
      return;
    }

    if (!collectionDate) {
      setSubmitError(`Please enter ${dateLabel.toLowerCase()}.`);
      return;
    }

    setSubmitError('');
    setIsSubmitting(true);

    try {
      const response = await fetch(`${API_BASE_URL}/api/bookings`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          listingId: selectedListing.id,
          days,
          phone: normalizedPhone,
          collectionDate,
        }),
      });

      const payload = await response.json();
      if (!response.ok) {
        setSubmitError(payload?.message || 'Could not create booking. Please try again.');
        return;
      }

      setConfirmedBooking(payload?.data || null);
      setBookingStep(3);
    } catch {
      setSubmitError('Backend is unreachable. Ensure server is running on port 4000.');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <ScrollView style={styles.screen} contentContainerStyle={styles.screenBottomPad}>
      <View style={styles.header}>
        <TouchableOpacity onPress={onBackToListings}><Text style={styles.backLink}>← Back</Text></TouchableOpacity>
        <Text style={styles.eyebrow}>{actionLabel} Now</Text>
        <Text style={styles.headerTitle}>{selectedListing.name}</Text>
      </View>

      <View style={styles.stepRow}>
        {[1, 2, 3].map((step) => (
          <View key={step} style={[styles.stepBar, bookingStep >= step ? styles.stepBarActive : null]} />
        ))}
      </View>

      {bookingStep === 1 ? (
        <View style={styles.pad16}>
          <View style={styles.cardNoMargin}>
            <View style={styles.rowGap12}>
              <RemoteImage uri={selectedListing.image} style={styles.itemIconWrap} resizeMode='cover' />
              <View>
                <Text style={styles.priceBig}>KES {selectedListing.price}</Text>
                <Text style={styles.subText}>per {selectedListing.unit}</Text>
                <Text style={styles.subText}>Owner: {selectedListing.owner} · {selectedListing.location}</Text>
                <Text style={styles.subText}>{stars(selectedListing.rating)} {selectedListing.rating} · {selectedListing.reviews} reviews</Text>
              </View>
            </View>
          </View>

          <Text style={styles.inputLabel}>{quantityLabel}</Text>
          <View style={styles.counterRow}>
            <TouchableOpacity style={styles.counterButton} onPress={() => setDays(Math.max(1, days - 1))}><Text style={styles.counterButtonText}>−</Text></TouchableOpacity>
            <Text style={styles.counterValue}>{days}</Text>
            <TouchableOpacity style={styles.counterButton} onPress={() => setDays(days + 1)}><Text style={styles.counterButtonText}>+</Text></TouchableOpacity>
            <View style={styles.totalBlock}>
              <Text style={styles.subText}>Total</Text>
              <Text style={styles.priceBig}>KES {total}</Text>
            </View>
          </View>
          <TouchableOpacity style={styles.btnPrimary} onPress={() => {
            if (!authUser) { onAuthRequired(); return; }
            setBookingStep(2);
          }}><Text style={styles.btnPrimaryText}>{actionLabel} Details →</Text></TouchableOpacity>
        </View>
      ) : null}

      {bookingStep === 2 ? (
        <View style={styles.pad16}>
          <Text style={styles.inputLabel}>Your M-Pesa Number</Text>
          <TextInput
            style={styles.input}
            placeholder='e.g. 0722 000 000'
            placeholderTextColor='#5a7a57'
            value={phone}
            onChangeText={setPhone}
            keyboardType='phone-pad'
          />
          <Text style={styles.inputLabel}>{dateLabel}</Text>
          <TextInput
            style={styles.input}
            placeholder='YYYY-MM-DD'
            placeholderTextColor='#5a7a57'
            value={collectionDate}
            onChangeText={setCollectionDate}
          />

          <View style={styles.cardNoMargin}>
            <View style={styles.rowBetween}><Text style={styles.subText}>{transactionMode === 'hire' ? 'Hiring' : 'Purchase'} ({days} {selectedListing.unit})</Text><Text style={styles.valueText}>KES {total}</Text></View>
            <View style={styles.rowBetween}><Text style={styles.subText}>VBE Commission (5%)</Text><Text style={styles.valueText}>KES {commission}</Text></View>
            <View style={styles.divider} />
            <View style={styles.rowBetween}><Text style={styles.totalLabel}>Total</Text><Text style={styles.totalValue}>KES {grandTotal}</Text></View>
          </View>

          {submitError ? <Text style={styles.warnText}>{submitError}</Text> : null}
          <Text style={styles.mpesaBadge}>🟢 M-Pesa Daraja API · Secure Payment</Text>
          <TouchableOpacity
            style={[styles.btnPrimary, isSubmitting ? { opacity: 0.6 } : null]}
            onPress={submitBooking}
            disabled={isSubmitting}
          >
            <Text style={styles.btnPrimaryText}>{isSubmitting ? 'Processing...' : `Pay & Confirm ${actionLabel} →`}</Text>
          </TouchableOpacity>
          <TouchableOpacity style={styles.btnOutline} onPress={() => setBookingStep(1)}><Text style={styles.btnOutlineText}>← Back</Text></TouchableOpacity>
        </View>
      ) : null}

      {bookingStep === 3 ? (
        <View style={styles.confirmWrap}>
          <Text style={styles.successIcon}>✅</Text>
          <Text style={styles.successTitle}>{transactionMode === 'hire' ? 'Hiring Confirmed!' : 'Purchase Confirmed!'}</Text>
          <Text style={styles.subTextCenter}>{confirmedBooking ? 'Booking created. M-Pesa prompt initiated.' : 'M-Pesa prompt sent to your phone'}</Text>
          <View style={styles.cardNoMargin}>
            {confirmationRows.map(([key, value]) => (
              <View key={key} style={styles.rowBetweenLine}>
                <Text style={styles.subText}>{key}</Text>
                <Text style={styles.valueText}>{value}</Text>
              </View>
            ))}
          </View>
          <TouchableOpacity style={styles.btnPrimary} onPress={onBackHome}>
            <Text style={styles.btnPrimaryText}>Back to Home</Text>
          </TouchableOpacity>
        </View>
      ) : null}
    </ScrollView>
  );
}
