const express = require('express');
const cron = require('node-cron');
const fs = require('fs');
const path = require('path');

const { fetchUnreadResponses, sendSms } = require('./lib/smsClient');
const { sendWhatsAppMessage } = require('./lib/whatsappClient');

const app = express();
const LEADS_FILE = path.join(__dirname, 'data', 'leads.json');

// Garante que a pasta data exista
if (!fs.existsSync('./data')) fs.mkdirSync('./data');
if (!fs.existsSync(LEADS_FILE)) fs.writeFileSync(LEADS_FILE, JSON.stringify([]));

const saveLead = (lead) => {
  const leads = JSON.parse(fs.readFileSync(LEADS_FILE));
  leads.push(lead);
  fs.writeFileSync(LEADS_FILE, JSON.stringify(leads, null, 2));
};

const isLeadProcessed = (correlationId) => {
  const leads = JSON.parse(fs.readFileSync(LEADS_FILE));
  return leads.some(l => l.correlation_id === correlationId);
};

// Rota de saúde
app.get('/health', (req, res) => {
  res.json({ status: 'Bot de Captura ativo', time: new Date().toISOString() });
});

// ROTINA PRINCIPAL: verifica respostas a cada 2 minutos
cron.schedule('*/2 * * * *', async () => {
  console.log('🔍 Verificando novas respostas SMS...');
  const responses = await fetchUnreadResponses();

  for (const resp of responses) {
    const { correlation_id, response, from: phone } = resp;

    if (isLeadProcessed(correlation_id)) continue;

    const normalizedResponse = response.toLowerCase().trim();

    if (normalizedResponse.includes('quero') || normalizedResponse.includes('sim')) {
      // Envia oferta via WhatsApp
      await sendWhatsAppMessage(phone, '🚀 Ótimo! Clique aqui para garantir seu acesso com 80% OFF: https://hotmart.com/seu-link-oferta');

      // Agenda follow-up de urgência (20 minutos)
      setTimeout(async () => {
        if (!isLeadProcessed(correlation_id)) {
          await sendSms(phone, '⚠️ ÚLTIMA CHANCE! Sua oferta expira em 10 minutos. Garanta agora: https://hotmart.com/seu-link-oferta');
        }
      }, 20 * 60 * 1000);
    }

    // Salva lead
    saveLead({
      correlation_id,
      phone,
      response,
      status: normalizedResponse.includes('quero') ? 'interested' : 'neutral',
      timestamp: new Date().toISOString()
    });
  }
});

const PORT = process.env.PORT || 8080;
app.listen(PORT, () => {
  console.log(`✅ Bot rodando em http://localhost:${PORT}`);
  console.log('⏰ Verificação automática a cada 2 minutos');
});
=======
// server.js
const express = require('express');
const cron = require('node-cron');
const rateLimit = require('express-rate-limit');

const logger = require('./lib/logger');
const database = require('./lib/database');
const analytics = require('./lib/analytics');
const followUpManager = require('./lib/followup');
const config = require('./lib/config');

const { fetchUnreadResponses, sendSms } = require('./lib/smsClient');
const { sendWhatsAppMessage } = require('./lib/whatsappClient');

const app = express();

// Middleware
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true }));

// Rate limiting
const limiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 100, // limit each IP to 100 requests per windowMs
  message: 'Too many requests from this IP, please try again later.'
});
app.use('/api/', limiter);

// Health check endpoint
app.get('/health', (req, res) => {
  const health = {
    status: 'Bot de Captura ativo',
    time: new Date().toISOString(),
    uptime: process.uptime(),
    version: require('./package.json').version,
    environment: config.server.env,
    database: 'connected', // Could add actual DB health check
    analytics: analytics.getCurrentMetrics()
  };
  res.json(health);
});

// Analytics endpoints
app.get('/api/analytics', async (req, res) => {
  try {
    const days = parseInt(req.query.days) || 7;
    const report = await analytics.generateReport(days);
    res.json(report);
  } catch (error) {
    logger.error('Analytics endpoint error:', error);
    res.status(500).json({ error: 'Failed to generate analytics report' });
  }
});

app.get('/api/analytics/current', (req, res) => {
  res.json(analytics.getCurrentMetrics());
});

app.get('/api/analytics/historical', async (req, res) => {
  try {
    const days = parseInt(req.query.days) || 30;
    const data = await analytics.getHistoricalData(days);
    res.json(data);
  } catch (error) {
    logger.error('Historical analytics error:', error);
    res.status(500).json({ error: 'Failed to fetch historical data' });
  }
});

// Leads endpoints
app.get('/api/leads', (req, res) => {
  try {
    const options = {
      status: req.query.status,
      limit: parseInt(req.query.limit) || 100,
      dateFrom: req.query.from,
      dateTo: req.query.to
    };
    const leads = analytics.getLeads(options);
    res.json(leads);
  } catch (error) {
    logger.error('Leads endpoint error:', error);
    res.status(500).json({ error: 'Failed to fetch leads' });
  }
});

app.get('/api/leads/stats', (req, res) => {
  try {
    const stats = analytics.getLeadStats();
    res.json(stats);
  } catch (error) {
    logger.error('Lead stats error:', error);
    res.status(500).json({ error: 'Failed to fetch lead statistics' });
  }
});

// Manual trigger endpoints (for testing)
app.post('/api/trigger/check-responses', async (req, res) => {
  try {
    await checkAndProcessResponses();
    res.json({ success: true, message: 'Response check completed' });
  } catch (error) {
    logger.error('Manual trigger error:', error);
    res.status(500).json({ error: 'Failed to check responses' });
  }
});

app.post('/api/trigger/send-followups', async (req, res) => {
  try {
    await followUpManager.processPendingFollowUps();
    res.json({ success: true, message: 'Follow-up processing completed' });
  } catch (error) {
    logger.error('Manual follow-up trigger error:', error);
    res.status(500).json({ error: 'Failed to process follow-ups' });
  }
});

// Process SMS responses
async function checkAndProcessResponses() {
  logger.info('🔍 Checking for new SMS responses...');

  try {
    const responses = await fetchUnreadResponses();

    if (responses.length === 0) {
      logger.info('No new responses found');
      return;
    }

    logger.info(`Processing ${responses.length} responses`);

    for (const resp of responses) {
      try {
        await processResponse(resp);
      } catch (error) {
        logger.error(`Error processing response ${resp.correlation_id}:`, error);
        analytics.trackError(error, 'response_processing');
      }
    }
  } catch (error) {
    logger.error('Failed to fetch responses:', error);
    analytics.trackError(error, 'response_fetch');
  }
}

// Process individual response
async function processResponse(resp) {
  const { correlation_id, response, from: phone } = resp;

  // Check if already processed
  if (database.isLeadProcessed(correlation_id)) {
    logger.debug(`Response ${correlation_id} already processed`);
    return;
  }

  const normalizedResponse = response.toLowerCase().trim();
  const isInterested = normalizedResponse.includes('quero') ||
                      normalizedResponse.includes('sim') ||
                      normalizedResponse.includes('yes') ||
                      normalizedResponse.includes('interessado');

  // Track analytics
  analytics.trackResponse(response, isInterested);

  // Save lead to database
  const leadId = database.saveLead({
    correlation_id,
    phone,
    response,
    status: isInterested ? 'interested' : 'neutral',
    timestamp: new Date().toISOString()
  });

  logger.info(`Lead saved: ${correlation_id}, interested: ${isInterested}`);

  // Process interested leads
  if (isInterested) {
    await handleInterestedLead(leadId, phone, correlation_id);
  }
}

// Handle interested leads
async function handleInterestedLead(leadId, phone, correlationId) {
  try {
    // Send initial WhatsApp offer
    const whatsappResult = await sendWhatsAppMessage(
      phone,
      config.messages.initialOffer,
      { correlationId }
    );

    if (whatsappResult.success) {
      database.saveFollowUp(leadId, 'whatsapp', config.messages.initialOffer);
      analytics.trackMessageSent('whatsapp');
      logger.info(`Initial offer sent to ${phone}`);
    }

    // Schedule follow-up sequence
    followUpManager.scheduleFollowUp(correlationId, phone, 'interested');

  } catch (error) {
    logger.error(`Failed to handle interested lead ${correlationId}:`, error);
    analytics.trackError(error, 'interested_lead_handling');
  }
}

// Initialize follow-up manager
followUpManager.start();

// Schedule main response checking job
cron.schedule(config.scheduler.responseCheckInterval, async () => {
  await checkAndProcessResponses();
});

// Schedule follow-up processing job
cron.schedule(config.scheduler.followUpCheckInterval, async () => {
  await followUpManager.processPendingFollowUps();
});

// Schedule daily analytics reset
cron.schedule('0 2 * * *', () => {
  analytics.resetDailyCounters();
  logger.info('Daily analytics counters reset');
});

// Graceful shutdown
process.on('SIGINT', () => {
  logger.info('Received SIGINT, shutting down gracefully...');
  database.close();
  process.exit(0);
});

process.on('SIGTERM', () => {
  logger.info('Received SIGTERM, shutting down gracefully...');
  database.close();
  process.exit(0);
});

// Start server
const PORT = config.server.port;
app.listen(PORT, () => {
  logger.info(`✅ Bot running on http://localhost:${PORT}`);
  logger.info(`⏰ Response check: ${config.scheduler.responseCheckInterval}`);
  logger.info(`📊 Analytics available at /api/analytics`);
  logger.info(`📋 Leads available at /api/leads`);
});
