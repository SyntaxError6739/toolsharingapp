import AsyncStorage from '@react-native-async-storage/async-storage';

const STORAGE_KEYS = {
  LISTINGS: 'offline_listings',
  BOOKINGS: 'offline_bookings',
  MESSAGES: 'offline_messages',
  PENDING_ACTIONS: 'pending_actions',
  SYNC_QUEUE: 'sync_queue',
  LAST_SYNC: 'last_sync',
};

export class OfflineManager {
  static async saveListing(listing) {
    try {
      const listings = await AsyncStorage.getItem(STORAGE_KEYS.LISTINGS);
      const data = listings ? JSON.parse(listings) : {};
      data[listing.id] = listing;
      await AsyncStorage.setItem(STORAGE_KEYS.LISTINGS, JSON.stringify(data));
      return true;
    } catch (error) {
      console.error('Error saving listing offline:', error);
      return false;
    }
  }

  static async getListings() {
    try {
      const listings = await AsyncStorage.getItem(STORAGE_KEYS.LISTINGS);
      return listings ? JSON.parse(listings) : {};
    } catch (error) {
      console.error('Error getting listings offline:', error);
      return {};
    }
  }

  static async clearListings() {
    try {
      await AsyncStorage.removeItem(STORAGE_KEYS.LISTINGS);
      return true;
    } catch (error) {
      console.error('Error clearing listings:', error);
      return false;
    }
  }

  static async queueBooking(booking) {
    try {
      const queue = await AsyncStorage.getItem(STORAGE_KEYS.SYNC_QUEUE);
      const data = queue ? JSON.parse(queue) : [];
      data.push({
        type: 'booking',
        action: 'create',
        data: booking,
        timestamp: new Date().toISOString(),
      });
      await AsyncStorage.setItem(STORAGE_KEYS.SYNC_QUEUE, JSON.stringify(data));
      return true;
    } catch (error) {
      console.error('Error queuing booking:', error);
      return false;
    }
  }

  static async queueMessage(message) {
    try {
      const queue = await AsyncStorage.getItem(STORAGE_KEYS.SYNC_QUEUE);
      const data = queue ? JSON.parse(queue) : [];
      data.push({
        type: 'message',
        action: 'create',
        data: message,
        timestamp: new Date().toISOString(),
      });
      await AsyncStorage.setItem(STORAGE_KEYS.SYNC_QUEUE, JSON.stringify(data));
      return true;
    } catch (error) {
      console.error('Error queuing message:', error);
      return false;
    }
  }

  static async getSyncQueue() {
    try {
      const queue = await AsyncStorage.getItem(STORAGE_KEYS.SYNC_QUEUE);
      return queue ? JSON.parse(queue) : [];
    } catch (error) {
      console.error('Error getting sync queue:', error);
      return [];
    }
  }

  static async clearSyncQueue() {
    try {
      await AsyncStorage.removeItem(STORAGE_KEYS.SYNC_QUEUE);
      return true;
    } catch (error) {
      console.error('Error clearing sync queue:', error);
      return false;
    }
  }

  static async removeFromQueue(index) {
    try {
      const queue = await AsyncStorage.getItem(STORAGE_KEYS.SYNC_QUEUE);
      const data = queue ? JSON.parse(queue) : [];
      data.splice(index, 1);
      await AsyncStorage.setItem(STORAGE_KEYS.SYNC_QUEUE, JSON.stringify(data));
      return true;
    } catch (error) {
      console.error('Error removing from queue:', error);
      return false;
    }
  }

  static async setLastSync(timestamp) {
    try {
      await AsyncStorage.setItem(STORAGE_KEYS.LAST_SYNC, timestamp.toISOString());
      return true;
    } catch (error) {
      console.error('Error setting last sync:', error);
      return false;
    }
  }

  static async getLastSync() {
    try {
      const timestamp = await AsyncStorage.getItem(STORAGE_KEYS.LAST_SYNC);
      return timestamp ? new Date(timestamp) : null;
    } catch (error) {
      console.error('Error getting last sync:', error);
      return null;
    }
  }

  static async saveLocalBooking(booking) {
    try {
      const bookings = await AsyncStorage.getItem(STORAGE_KEYS.BOOKINGS);
      const data = bookings ? JSON.parse(bookings) : {};
      data[booking.reference || booking.id] = booking;
      await AsyncStorage.setItem(STORAGE_KEYS.BOOKINGS, JSON.stringify(data));
      return true;
    } catch (error) {
      console.error('Error saving booking locally:', error);
      return false;
    }
  }

  static async getLocalBookings() {
    try {
      const bookings = await AsyncStorage.getItem(STORAGE_KEYS.BOOKINGS);
      return bookings ? JSON.parse(bookings) : {};
    } catch (error) {
      console.error('Error getting local bookings:', error);
      return {};
    }
  }

  static async clearAllOfflineData() {
    try {
      await AsyncStorage.multiRemove([
        STORAGE_KEYS.LISTINGS,
        STORAGE_KEYS.BOOKINGS,
        STORAGE_KEYS.MESSAGES,
        STORAGE_KEYS.PENDING_ACTIONS,
        STORAGE_KEYS.SYNC_QUEUE,
      ]);
      return true;
    } catch (error) {
      console.error('Error clearing offline data:', error);
      return false;
    }
  }
}

export default OfflineManager;
