const axios = require('axios');
require('dotenv').config();

const WHATSAPP_TOKEN = process.env.WHATSAPP_TOKEN;
const WHATSAPP_PHONE_ID = process.env.WHATSAPP_PHONE_ID;

async function sendWhatsAppMessage(to, body) {
  try {
    await axios.post(
      `https://graph.facebook.com/v18.0/${WHATSAPP_PHONE_ID}/messages`,
      {
        messaging_product: "whatsapp",
        to,
        type: "text",
        text: { body }
      },
      {
        headers: {
          Authorization: `Bearer ${WHATSAPP_TOKEN}`,
          "Content-Type": "application/json"
        }
      }
    );
    console.log(`WhatsApp enviado para ${to}`);
  } catch (error) {
    console.error('Erro no WhatsApp:', error.message);
  }
}

module.exports = { sendWhatsAppMessage };
=======
// lib/whatsappClient.js
const axios = require('axios');
const logger = require('./logger');
const analytics = require('./analytics');
const config = require('./config');

const WHATSAPP_TOKEN = config.whatsapp.token;
const WHATSAPP_PHONE_ID = config.whatsapp.phoneId;
const API_VERSION = config.whatsapp.apiVersion;

class WhatsAppClient {
  constructor() {
    this.retryAttempts = config.whatsapp.retryAttempts;
    this.retryDelay = config.whatsapp.retryDelay;
  }

  // Validate phone number
  validatePhone(phone) {
    // WhatsApp requires international format without + prefix for API
    const phoneRegex = /^\d{10,15}$/;
    return phoneRegex.test(phone.replace(/\s+/g, '').replace(/^\+/, ''));
  }

  // Sanitize phone number for WhatsApp API
  sanitizePhone(phone) {
    return phone.replace(/\s+/g, '').replace(/^\+/, ''); // Remove spaces and + prefix
  }

  // Retry mechanism
  async retryOperation(operation, maxAttempts = this.retryAttempts) {
    for (let attempt = 1; attempt <= maxAttempts; attempt++) {
      try {
        return await operation();
      } catch (error) {
        logger.warn(`WhatsApp operation failed (attempt ${attempt}/${maxAttempts}):`, error.message);

        if (attempt === maxAttempts) {
          throw error;
        }

        // Wait before retry
        await new Promise(resolve => setTimeout(resolve, this.retryDelay * attempt));
      }
    }
  }

  async sendWhatsAppMessage(to, body, options = {}) {
    try {
      // Validate and sanitize phone
      if (!this.validatePhone(to)) {
        throw new Error(`Invalid WhatsApp phone number: ${to}`);
      }

      const sanitizedPhone = this.sanitizePhone(to);

      // Validate message length (WhatsApp has limits)
      if (body.length > 4096) {
        logger.warn(`WhatsApp message too long (${body.length} chars), truncating`);
        body = body.substring(0, 4093) + '...';
      }

      const payload = {
        messaging_product: "whatsapp",
        to: sanitizedPhone,
        type: "text",
        text: { body }
      };

      // Add preview_url if URL is detected and option is enabled
      if (options.previewUrl !== false && body.includes('http')) {
        payload.text.preview_url = true;
      }

      const response = await this.retryOperation(async () => {
        return await axios.post(
          `https://graph.facebook.com/${API_VERSION}/${WHATSAPP_PHONE_ID}/messages`,
          payload,
          {
            headers: {
              Authorization: `Bearer ${WHATSAPP_TOKEN}`,
              "Content-Type": "application/json"
            },
            timeout: 15000 // 15 second timeout for WhatsApp
          }
        );
      });

      logger.info(`WhatsApp message sent successfully to ${sanitizedPhone}`);
      analytics.trackMessageSent('whatsapp');

      return {
        success: true,
        messageId: response.data.messages?.[0]?.id,
        correlationId: options.correlationId
      };
    } catch (error) {
      logger.error(`Failed to send WhatsApp message to ${to}:`, error.message);
      analytics.trackError(error, 'whatsapp_send');

      return {
        success: false,
        error: error.message,
        code: error.response?.data?.error?.code
      };
    }
  }

  // Send template message (for business accounts)
  async sendTemplateMessage(to, templateName, language = 'pt_BR', components = []) {
    try {
      if (!this.validatePhone(to)) {
        throw new Error(`Invalid WhatsApp phone number: ${to}`);
      }

      const sanitizedPhone = this.sanitizePhone(to);

      const payload = {
        messaging_product: "whatsapp",
        to: sanitizedPhone,
        type: "template",
        template: {
          name: templateName,
          language: { code: language }
        }
      };

      if (components.length > 0) {
        payload.template.components = components;
      }

      const response = await this.retryOperation(async () => {
        return await axios.post(
          `https://graph.facebook.com/${API_VERSION}/${WHATSAPP_PHONE_ID}/messages`,
          payload,
          {
            headers: {
              Authorization: `Bearer ${WHATSAPP_TOKEN}`,
              "Content-Type": "application/json"
            },
            timeout: 15000
          }
        );
      });

      logger.info(`WhatsApp template message sent to ${sanitizedPhone}`);
      analytics.trackMessageSent('whatsapp');

      return {
        success: true,
        messageId: response.data.messages?.[0]?.id
      };
    } catch (error) {
      logger.error(`Failed to send WhatsApp template to ${to}:`, error.message);
      analytics.trackError(error, 'whatsapp_template');

      return {
        success: false,
        error: error.message
      };
    }
  }

  // Send interactive message (buttons, lists)
  async sendInteractiveMessage(to, interactive) {
    try {
      if (!this.validatePhone(to)) {
        throw new Error(`Invalid WhatsApp phone number: ${to}`);
      }

      const sanitizedPhone = this.sanitizePhone(to);

      const payload = {
        messaging_product: "whatsapp",
        to: sanitizedPhone,
        type: "interactive",
        interactive: interactive
      };

      const response = await this.retryOperation(async () => {
        return await axios.post(
          `https://graph.facebook.com/${API_VERSION}/${WHATSAPP_PHONE_ID}/messages`,
          payload,
          {
            headers: {
              Authorization: `Bearer ${WHATSAPP_TOKEN}`,
              "Content-Type": "application/json"
            },
            timeout: 15000
          }
        );
      });

      logger.info(`WhatsApp interactive message sent to ${sanitizedPhone}`);
      analytics.trackMessageSent('whatsapp');

      return {
        success: true,
        messageId: response.data.messages?.[0]?.id
      };
    } catch (error) {
      logger.error(`Failed to send WhatsApp interactive message to ${to}:`, error.message);
      analytics.trackError(error, 'whatsapp_interactive');

      return {
        success: false,
        error: error.message
      };
    }
  }

  // Get message status
  async getMessageStatus(messageId) {
    try {
      const response = await axios.get(
        `https://graph.facebook.com/${API_VERSION}/${messageId}`,
        {
          headers: {
            Authorization: `Bearer ${WHATSAPP_TOKEN}`
          },
          timeout: 5000
        }
      );

      return response.data;
    } catch (error) {
      logger.error(`Failed to get WhatsApp message status for ${messageId}:`, error.message);
      return null;
    }
  }

  // Send bulk WhatsApp messages
  async sendBulkWhatsApp(recipients, message, options = {}) {
    const results = [];
    for (const phone of recipients) {
      const result = await this.sendWhatsAppMessage(phone, message, options);
      results.push({ phone, ...result });
      // Small delay between sends to avoid rate limiting
      await new Promise(resolve => setTimeout(resolve, 200));
    }
    return results;
  }
}

const whatsappClient = new WhatsAppClient();

module.exports = {
  sendWhatsAppMessage: whatsappClient.sendWhatsAppMessage.bind(whatsappClient),
  sendTemplateMessage: whatsappClient.sendTemplateMessage.bind(whatsappClient),
  sendInteractiveMessage: whatsappClient.sendInteractiveMessage.bind(whatsappClient),
  getMessageStatus: whatsappClient.getMessageStatus.bind(whatsappClient),
  sendBulkWhatsApp: whatsappClient.sendBulkWhatsApp.bind(whatsappClient)
};
