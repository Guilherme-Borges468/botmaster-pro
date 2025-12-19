const axios = require('axios');
require('dotenv').config();

const API_URL = process.env.SMS_API_URL;
const API_TOKEN = process.env.SMS_API_TOKEN;

async function fetchUnreadResponses() {
  try {
    const response = await axios.get(`${API_URL}/responses`, {
      headers: { Authorization: `Bearer ${API_TOKEN}` },
      params: { 
        read: 'false',
        date: new Date().toISOString().split('T')[0]
      }
    });
    return response.data;
  } catch (error) {
    console.error('Erro na API de SMS:', error.message);
    return [];
  }
}

async function sendSms(phone, message) {
  try {
    await axios.post(`${API_URL}/send`, {
      to: phone,
      message: message,
      correlation_id: `follow_up_${Date.now()}`
    }, {
      headers: { Authorization: `Bearer ${API_TOKEN}` }
    });
    console.log(`SMS enviado para ${phone}`);
  } catch (error) {
    console.error('Erro ao enviar SMS:', error.message);
  }
}

module.exports = { fetchUnreadResponses, sendSms };
=======
// lib/smsClient.js
const axios = require('axios');
const logger = require('./logger');
const analytics = require('./analytics');
const config = require('./config');

const API_URL = config.sms.apiUrl;
const API_TOKEN = config.sms.apiToken;

class SMSClient {
  constructor() {
    this.retryAttempts = config.sms.retryAttempts;
    this.retryDelay = config.sms.retryDelay;
  }

  // Validate phone number
  validatePhone(phone) {
    // Basic validation - adjust regex based on your country's phone format
    const phoneRegex = /^\+?\d{10,15}$/;
    return phoneRegex.test(phone.replace(/\s+/g, ''));
  }

  // Sanitize phone number
  sanitizePhone(phone) {
    return phone.replace(/\s+/g, '').replace(/^0/, ''); // Remove spaces and leading zero
  }

  // Retry mechanism
  async retryOperation(operation, maxAttempts = this.retryAttempts) {
    for (let attempt = 1; attempt <= maxAttempts; attempt++) {
      try {
        return await operation();
      } catch (error) {
        logger.warn(`SMS operation failed (attempt ${attempt}/${maxAttempts}):`, error.message);

        if (attempt === maxAttempts) {
          throw error;
        }

        // Wait before retry
        await new Promise(resolve => setTimeout(resolve, this.retryDelay * attempt));
      }
    }
  }

  async fetchUnreadResponses() {
    try {
      const response = await this.retryOperation(async () => {
        return await axios.get(`${API_URL}/responses`, {
          headers: { Authorization: `Bearer ${API_TOKEN}` },
          params: {
            read: 'false',
            date: new Date().toISOString().split('T')[0]
          },
          timeout: 10000 // 10 second timeout
        });
      });

      logger.info(`Fetched ${response.data.length} unread SMS responses`);
      return response.data;
    } catch (error) {
      logger.error('Failed to fetch SMS responses after retries:', error.message);
      analytics.trackError(error, 'sms_fetch');
      return [];
    }
  }

  async sendSms(phone, message, correlationId = null) {
    try {
      // Validate and sanitize phone
      if (!this.validatePhone(phone)) {
        throw new Error(`Invalid phone number: ${phone}`);
      }

      const sanitizedPhone = this.sanitizePhone(phone);

      // Validate message length
      if (message.length > 160) {
        logger.warn(`SMS message too long (${message.length} chars), truncating`);
        message = message.substring(0, 157) + '...';
      }

      const payload = {
        to: sanitizedPhone,
        message: message,
        correlation_id: correlationId || `sms_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`
      };

      await this.retryOperation(async () => {
        return await axios.post(`${API_URL}/send`, payload, {
          headers: { Authorization: `Bearer ${API_TOKEN}` },
          timeout: 10000
        });
      });

      logger.info(`SMS sent successfully to ${sanitizedPhone}`);
      return { success: true, correlationId: payload.correlation_id };
    } catch (error) {
      logger.error(`Failed to send SMS to ${phone}:`, error.message);
      analytics.trackError(error, 'sms_send');
      return { success: false, error: error.message };
    }
  }

  // Send bulk SMS (if supported by API)
  async sendBulkSms(recipients, message) {
    const results = [];
    for (const phone of recipients) {
      const result = await this.sendSms(phone, message);
      results.push({ phone, ...result });
      // Small delay between sends to avoid rate limiting
      await new Promise(resolve => setTimeout(resolve, 100));
    }
    return results;
  }

  // Get SMS status (if supported by API)
  async getSmsStatus(messageId) {
    try {
      const response = await axios.get(`${API_URL}/status/${messageId}`, {
        headers: { Authorization: `Bearer ${API_TOKEN}` },
        timeout: 5000
      });
      return response.data;
    } catch (error) {
      logger.error(`Failed to get SMS status for ${messageId}:`, error.message);
      return null;
    }
  }
}

const smsClient = new SMSClient();

module.exports = {
  fetchUnreadResponses: smsClient.fetchUnreadResponses.bind(smsClient),
  sendSms: smsClient.sendSms.bind(smsClient),
  sendBulkSms: smsClient.sendBulkSms.bind(smsClient),
  getSmsStatus: smsClient.getSmsStatus.bind(smsClient)
};
