// SMS Notification Service for backup notifications
// Uses demo/stub implementation - integrate with Twilio, AWS SNS, or Africa's Talking

const SMS_CONFIG = {
  provider: process.env.SMS_PROVIDER || 'demo', // 'demo', 'twilio', 'africas-talking', 'aws-sns'
  apiKey: process.env.SMS_API_KEY || '',
  fromNumber: process.env.SMS_FROM_NUMBER || '+254700000000',
};

export class SMSNotificationService {
  static async sendSMS(toNumber, message) {
    const normalizedNumber = normalizePhoneNumber(toNumber);

    if (!normalizedNumber) {
      console.error('Invalid phone number for SMS:', toNumber);
      return { success: false, error: 'Invalid phone number' };
    }

    if (SMS_CONFIG.provider === 'demo') {
      return this.sendDemoSMS(normalizedNumber, message);
    }

    if (SMS_CONFIG.provider === 'twilio') {
      return this.sendTwilioSMS(normalizedNumber, message);
    }

    if (SMS_CONFIG.provider === 'africas-talking') {
      return this.sendAfricasTalkingSMS(normalizedNumber, message);
    }

    if (SMS_CONFIG.provider === 'aws-sns') {
      return this.sendAWSSONSSMS(normalizedNumber, message);
    }

    return { success: false, error: 'Unknown SMS provider' };
  }

  static async sendDemoSMS(toNumber, message) {
    console.log(`📱 SMS to ${toNumber}: ${message}`);
    return {
      success: true,
      messageId: `demo-sms-${Date.now()}`,
      provider: 'demo',
      timestamp: new Date().toISOString(),
    };
  }

  static async sendTwilioSMS(toNumber, message) {
    try {
      const AccountSid = SMS_CONFIG.apiKey.split(':')[0];
      const AuthToken = SMS_CONFIG.apiKey.split(':')[1];

      const response = await fetch(`https://api.twilio.com/2010-04-01/Accounts/${AccountSid}/Messages.json`, {
        method: 'POST',
        headers: {
          'Authorization': `Basic ${Buffer.from(`${AccountSid}:${AuthToken}`).toString('base64')}`,
          'Content-Type': 'application/x-www-form-urlencoded',
        },
        body: new URLSearchParams({
          Body: message,
          From: SMS_CONFIG.fromNumber,
          To: toNumber,
        }),
      });

      const data = await response.json();
      return {
        success: response.ok,
        messageId: data.sid || null,
        provider: 'twilio',
        timestamp: new Date().toISOString(),
      };
    } catch (error) {
      console.error('Twilio SMS error:', error);
      return { success: false, error: error.message };
    }
  }

  static async sendAfricasTalkingSMS(toNumber, message) {
    try {
      const response = await fetch('https://api.sandbox.africastalking.com/version1/messaging', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/x-www-form-urlencoded',
          'Accept': 'application/json',
          'apiKey': SMS_CONFIG.apiKey,
        },
        body: new URLSearchParams({
          username: 'sandbox',
          message,
          recipients: toNumber,
        }),
      });

      const data = await response.json();
      return {
        success: response.ok && data.SMSMessageData?.Recipients?.[0]?.statusCode === 0,
        messageId: data.SMSMessageData?.Recipients?.[0]?.messageId || null,
        provider: 'africas-talking',
        timestamp: new Date().toISOString(),
      };
    } catch (error) {
      console.error('Africa\'s Talking SMS error:', error);
      return { success: false, error: error.message };
    }
  }

  static async sendAWSSONSSMS(toNumber, message) {
    try {
      const AWS = require('aws-sdk');
      const sns = new AWS.SNS({ region: 'us-east-1' });

      const params = {
        Message: message,
        PhoneNumber: toNumber,
        MessageAttributes: {
          'AWS.SNS.SMS.SenderID': {
            DataType: 'String',
            StringValue: 'SeedShare',
          },
        },
      };

      const result = await sns.publish(params).promise();
      return {
        success: true,
        messageId: result.MessageId,
        provider: 'aws-sns',
        timestamp: new Date().toISOString(),
      };
    } catch (error) {
      console.error('AWS SNS SMS error:', error);
      return { success: false, error: error.message };
    }
  }

  static async notifyBookingConfirmed(phoneNumber, bookingReference, amount) {
    const message = `✓ Booking confirmed! Ref: ${bookingReference}. Amount: KES ${amount}. View on SeedShare app.`;
    return this.sendSMS(phoneNumber, message);
  }

  static async notifyBookingApproved(phoneNumber, bookingReference, itemName) {
    const message = `✓ ${itemName} approved! Booking ${bookingReference}. Ready for collection. Reply DETAILS for info.`;
    return this.sendSMS(phoneNumber, message);
  }

  static async notifyPaymentReceived(phoneNumber, bookingReference, amount) {
    const message = `✓ Payment received! Booking ${bookingReference}. Amount: KES ${amount}. Collection ready.`;
    return this.sendSMS(phoneNumber, message);
  }

  static async notifyReturnDueReminder(phoneNumber, itemName, dueDate) {
    const message = `📅 Return reminder: ${itemName} due ${dueDate}. Return on time to avoid penalties. Reply HELP for support.`;
    return this.sendSMS(phoneNumber, message);
  }

  static async notifyLateReturnWarning(phoneNumber, itemName, daysLate, penaltyAmount) {
    const message = `⚠ ${itemName} is ${daysLate} days late! Penalty: KES ${penaltyAmount}. Return now to minimize fees.`;
    return this.sendSMS(phoneNumber, message);
  }

  static async notifyDepositReleased(phoneNumber, amount) {
    const message = `✓ Deposit released! KES ${amount} will be refunded. Check your account within 24 hours.`;
    return this.sendSMS(phoneNumber, message);
  }

  static async notifyMessageReceived(phoneNumber, senderName) {
    const message = `📬 New message from ${senderName}. Open SeedShare app to reply. Reply STOP to disable.`;
    return this.sendSMS(phoneNumber, message);
  }
}

function normalizePhoneNumber(phone) {
  const raw = String(phone || '').trim();
  if (!raw) return '';

  if (!/^\+?[0-9\s()-]+$/.test(raw)) {
    return '';
  }

  const digits = raw.replace(/\D/g, '');
  if (!digits || digits.length < 9) return '';

  if (digits.startsWith('254') && digits.length === 12) {
    return `+${digits}`;
  }

  if (digits.startsWith('0') && digits.length === 10) {
    return `+254${digits.slice(1)}`;
  }

  if (digits.length === 9 && digits.startsWith('7')) {
    return `+254${digits}`;
  }

  return '';
}

export default SMSNotificationService;
