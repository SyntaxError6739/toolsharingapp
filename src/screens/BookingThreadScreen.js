import React, { useEffect, useState } from 'react';
import { ScrollView, Text, TextInput, TouchableOpacity, View } from 'react-native';
import { appStyles as styles } from '../styles/appStyles';

export default function BookingThreadScreen({ booking, authUser, onBack, onGetBookingMessages, onSendBookingMessage }) {
  const [messages, setMessages] = useState([]);
  const [loading, setLoading] = useState(false);
  const [feedback, setFeedback] = useState(null);
  const [draft, setDraft] = useState('');

  const loadThread = async () => {
    if (!booking?.id || !onGetBookingMessages) return;
    setLoading(true);
    const result = await onGetBookingMessages({ bookingId: booking.id });
    setFeedback(result);
    if (result?.ok) {
      setMessages(Array.isArray(result.data) ? result.data : []);
    }
    setLoading(false);
  };

  useEffect(() => {
    loadThread();
  }, [booking?.id]);

  const sendMessage = async () => {
    const body = String(draft || '').trim();
    if (!body) {
      setFeedback({ ok: false, message: 'Enter a message before sending.' });
      return;
    }

    if (!onSendBookingMessage || !booking?.id) return;
    const result = await onSendBookingMessage({ bookingId: booking.id, body });
    setFeedback(result);
    if (result?.ok) {
      setDraft('');
      await loadThread();
    }
  };

  if (!booking) {
    return (
      <View style={styles.pad16}>
        <Text style={styles.subText}>Booking thread unavailable.</Text>
        <TouchableOpacity style={styles.btnOutline} onPress={onBack}>
          <Text style={styles.btnOutlineText}>Back</Text>
        </TouchableOpacity>
      </View>
    );
  }

  return (
    <ScrollView style={styles.screen} contentContainerStyle={styles.screenBottomPad}>
      <View style={styles.header}>
        <TouchableOpacity onPress={onBack}><Text style={styles.backLink}>← Back</Text></TouchableOpacity>
        <Text style={styles.eyebrow}>Booking Thread</Text>
        <Text style={styles.headerTitle}>{booking.listingName}</Text>
        <Text style={styles.headerSubtitle}>Ref: {booking.reference}</Text>
      </View>

      <View style={styles.cardNoMargin}>
        <View style={styles.rowBetween}>
          <Text style={styles.subText}>Status</Text>
          <Text style={[styles.tag, booking.status === 'approved' ? styles.tagAvail : booking.status === 'rejected' ? styles.tagUnavail : styles.tagSeed]}>
            {booking.status}
          </Text>
        </View>
        <Text style={styles.subText}>Amount: KES {booking.total}</Text>
      </View>

      <View style={styles.cardNoMargin}>
        <View style={styles.rowBetween}>
          <Text style={styles.valueText}>Conversation</Text>
          <TouchableOpacity onPress={loadThread} disabled={loading}>
            <Text style={styles.sectionLink}>{loading ? 'Refreshing...' : 'Refresh ↻'}</Text>
          </TouchableOpacity>
        </View>

        {feedback ? (
          <Text style={[styles.authFeedback, feedback.ok ? styles.authSuccess : styles.authError]}>
            {feedback.message}
          </Text>
        ) : null}

        {!messages.length ? <Text style={styles.subText}>No messages yet.</Text> : null}

        {messages.length ? (
          <View style={styles.threadWrap}>
            {messages.map((message) => {
              const mine = Number(message.senderUserId) === Number(authUser?.id);
              return (
                <View key={message.id} style={[styles.threadBubble, mine ? styles.threadBubbleMine : styles.threadBubbleOther]}>
                  <Text style={mine ? styles.threadBubbleTextMine : styles.threadBubbleTextOther}>{message.body}</Text>
                  <Text style={styles.threadMeta}>{new Date(message.createdAt).toLocaleString()}</Text>
                </View>
              );
            })}
          </View>
        ) : null}
      </View>

      <View style={styles.pad16}>
        <TextInput
          style={[styles.profileInput, styles.profileInputMultiline]}
          value={draft}
          onChangeText={setDraft}
          placeholder='Type your message...'
          placeholderTextColor='#6b7280'
          multiline
        />
        <TouchableOpacity style={styles.btnPrimary} onPress={sendMessage}>
          <Text style={styles.btnPrimaryText}>Send Message</Text>
        </TouchableOpacity>
      </View>
    </ScrollView>
  );
}
