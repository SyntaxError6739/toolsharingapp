import React from 'react';
import { Text, TouchableOpacity, View } from 'react-native';
import { appStyles as styles } from '../styles/appStyles';

// Minimal text, icon-heavy components for low literacy users

export function SimpleButton({ icon, label, onPress, style, filled = true }) {
  return (
    <TouchableOpacity
      style={[
        filled ? styles.btnPrimary : styles.btnOutline,
        style,
        { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8 }
      ]}
      onPress={onPress}
    >
      <Text style={{ fontSize: 20 }}>{icon}</Text>
      {label ? <Text style={filled ? styles.btnPrimaryText : styles.btnOutlineText}>{label}</Text> : null}
    </TouchableOpacity>
  );
}

export function SimpleBadge({ icon, text, color = '#16a34a' }) {
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, paddingHorizontal: 12, paddingVertical: 6, borderRadius: 20, backgroundColor: color + '20', borderColor: color, borderWidth: 1 }}>
      <Text style={{ fontSize: 16 }}>{icon}</Text>
      <Text style={{ fontSize: 12, color, fontWeight: '600' }}>{text}</Text>
    </View>
  );
}

export function SimpleStatusCard({ icon, status, subtext, color = '#16a34a' }) {
  return (
    <View style={[styles.cardNoMargin, { backgroundColor: color + '15', borderColor: color }]}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
        <Text style={{ fontSize: 32 }}>{icon}</Text>
        <View>
          <Text style={[styles.valueText, { color }]}>{status}</Text>
          {subtext ? <Text style={[styles.subText, { color }]}>{subtext}</Text> : null}
        </View>
      </View>
    </View>
  );
}

export function SimpleListItem({ icon, title, value, onPress, rightIcon = '→' }) {
  return (
    <TouchableOpacity
      onPress={onPress}
      style={[
        styles.cardNoMargin,
        { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingVertical: 12 }
      ]}
    >
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12, flex: 1 }}>
        <Text style={{ fontSize: 24 }}>{icon}</Text>
        <View style={{ flex: 1 }}>
          <Text style={styles.subText}>{title}</Text>
          <Text style={styles.valueText}>{value}</Text>
        </View>
      </View>
      {rightIcon ? <Text style={{ fontSize: 18 }}>{rightIcon}</Text> : null}
    </TouchableOpacity>
  );
}

export function SimpleCounter({ icon, label, value, onMinus, onPlus }) {
  return (
    <View style={{ gap: 8 }}>
      {label ? (
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
          <Text style={{ fontSize: 20 }}>{icon}</Text>
          <Text style={styles.inputLabel}>{label}</Text>
        </View>
      ) : null}
      <View style={styles.counterRow}>
        <TouchableOpacity style={styles.counterButton} onPress={onMinus}>
          <Text style={styles.counterButtonText}>−</Text>
        </TouchableOpacity>
        <Text style={styles.counterValue}>{value}</Text>
        <TouchableOpacity style={styles.counterButton} onPress={onPlus}>
          <Text style={styles.counterButtonText}>+</Text>
        </TouchableOpacity>
      </View>
    </View>
  );
}

export function SimpleInfoBox({ icon, title, description }) {
  return (
    <View style={[styles.cardNoMargin, { backgroundColor: '#eff6ff', borderColor: '#0369a1' }]}>
      <View style={{ flexDirection: 'row', gap: 12, alignItems: 'flex-start' }}>
        <Text style={{ fontSize: 28, marginTop: 2 }}>{icon}</Text>
        <View style={{ flex: 1 }}>
          {title ? <Text style={[styles.valueText, { color: '#0369a1' }]}>{title}</Text> : null}
          {description ? <Text style={[styles.subText, { color: '#0369a1', marginTop: 4 }]}>{description}</Text> : null}
        </View>
      </View>
    </View>
  );
}

export function SimpleRating({ onRate, currentRating = 0 }) {
  return (
    <View style={{ flexDirection: 'row', gap: 12, justifyContent: 'center', paddingVertical: 16 }}>
      {[1, 2, 3, 4, 5].map((star) => (
        <TouchableOpacity key={star} onPress={() => onRate(star)}>
          <Text style={{ fontSize: 40 }}>
            {star <= currentRating ? '⭐' : '☆'}
          </Text>
        </TouchableOpacity>
      ))}
    </View>
  );
}

export function SimplePriceDisplay({ amount, currency = 'KES', size = 'medium' }) {
  const sizeMap = {
    small: { priceSize: 16, unitSize: 12 },
    medium: { priceSize: 24, unitSize: 14 },
    large: { priceSize: 36, unitSize: 16 }
  };

  const sizes = sizeMap[size] || sizeMap.medium;

  return (
    <View>
      <Text style={{ fontSize: sizes.priceSize, fontWeight: '700', color: '#16a34a' }}>
        {currency} {amount.toLocaleString()}
      </Text>
      <Text style={{ fontSize: sizes.unitSize, color: '#666' }}>{currency}</Text>
    </View>
  );
}

export function SimpleProgressBar({ current, total, color = '#16a34a' }) {
  const percentage = (current / total) * 100;
  return (
    <View style={{ height: 8, backgroundColor: '#e5e7eb', borderRadius: 4, overflow: 'hidden' }}>
      <View
        style={{
          height: '100%',
          backgroundColor: color,
          width: `${percentage}%`,
        }}
      />
    </View>
  );
}
