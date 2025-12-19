const database = require('./database');
const logger = require('./logger');

class Analytics {
  constructor() {
    this.metrics = {
      totalResponses: 0,
      interestedResponses: 0,
      convertedLeads: 0,
      smsSent: 0,
      whatsappSent: 0,
      errors: 0,
      startTime: new Date(),
    };
  }

  // Track response metrics
  trackResponse(response, isInterested) {
    this.metrics.totalResponses++;
    if (isInterested) {
      this.metrics.interestedResponses++;
    }

    // Update daily analytics in database
    const today = new Date().toISOString().split('T')[0];
    database.updateAnalytics(today, {
      total_responses: 1,
      interested_responses: isInterested ? 1 : 0,
    });

    logger.info(`Response tracked: total=${this.metrics.totalResponses}, interested=${this.metrics.interestedResponses}`);
  }

  // Track message sending
  trackMessageSent(type) {
    if (type === 'sms') {
      this.metrics.smsSent++;
    } else if (type === 'whatsapp') {
      this.metrics.whatsappSent++;
    }

    // Update daily analytics
    const today = new Date().toISOString().split('T')[0];
    const updates = {};
    updates[`${type}_sent`] = 1;
    database.updateAnalytics(today, updates);

    logger.info(`${type.toUpperCase()} sent: total=${this.metrics[`${type}Sent`]}`);
  }

  // Track conversion
  trackConversion(correlationId) {
    this.metrics.convertedLeads++;
    database.markAsConverted(correlationId);

    // Update daily analytics
    const today = new Date().toISOString().split('T')[0];
    database.updateAnalytics(today, { converted_leads: 1 });

    logger.info(`Conversion tracked: total=${this.metrics.convertedLeads}`);
  }

  // Track errors
  trackError(error, context = '') {
    this.metrics.errors++;
    logger.error(`Error tracked (${context}):`, error.message);
  }

  // Get current metrics
  getCurrentMetrics() {
    const uptime = Math.floor((new Date() - this.metrics.startTime) / 1000); // seconds
    return {
      ...this.metrics,
      uptime,
      conversionRate: this.metrics.totalResponses > 0 ?
        ((this.metrics.convertedLeads / this.metrics.totalResponses) * 100).toFixed(2) : 0,
      interestRate: this.metrics.totalResponses > 0 ?
        ((this.metrics.interestedResponses / this.metrics.totalResponses) * 100).toFixed(2) : 0,
    };
  }

  // Get historical data
  async getHistoricalData(days = 30) {
    const endDate = new Date();
    const startDate = new Date();
    startDate.setDate(startDate.getDate() - days);

    const startStr = startDate.toISOString().split('T')[0];
    const endStr = endDate.toISOString().split('T')[0];

    return database.getAnalytics(startStr, endStr);
  }

  // Get lead statistics
  getLeadStats() {
    return database.getStats();
  }

  // Get leads with filtering
  getLeads(options = {}) {
    return database.getLeads(options);
  }

  // Generate report
  async generateReport(days = 7) {
    const historical = await this.getHistoricalData(days);
    const current = this.getCurrentMetrics();
    const leadStats = this.getLeadStats();

    return {
      period: `${days} days`,
      currentMetrics: current,
      historicalData: historical,
      leadStats,
      summary: {
        totalLeads: leadStats.total_leads || 0,
        conversionRate: current.conversionRate + '%',
        interestRate: current.interestRate + '%',
        avgFollowUps: leadStats.avg_follow_ups || 0,
      }
    };
  }

  // Reset daily counters (call this daily)
  resetDailyCounters() {
    const yesterday = new Date();
    yesterday.setDate(yesterday.getDate() - 1);
    // Keep historical data, just reset in-memory counters for new day
    this.metrics.totalResponses = 0;
    this.metrics.interestedResponses = 0;
    this.metrics.convertedLeads = 0;
    this.metrics.smsSent = 0;
    this.metrics.whatsappSent = 0;
    this.metrics.errors = 0;
    this.metrics.startTime = new Date();

    logger.info('Daily counters reset');
  }
}

module.exports = new Analytics();
