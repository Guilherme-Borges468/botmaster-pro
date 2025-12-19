const Database = require('better-sqlite3');
const path = require('path');
const fs = require('fs');
const logger = require('./logger');

class LeadDatabase {
  constructor() {
    const dbDir = path.join(__dirname, '..', 'data');
    if (!fs.existsSync(dbDir)) {
      fs.mkdirSync(dbDir, { recursive: true });
    }

    const dbPath = path.join(dbDir, 'leads.db');
    this.db = new Database(dbPath);

    this.initTables();
    this.createIndexes();
  }

  initTables() {
    // Create leads table
    this.db.exec(`
      CREATE TABLE IF NOT EXISTS leads (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        correlation_id TEXT UNIQUE NOT NULL,
        phone TEXT NOT NULL,
        response TEXT NOT NULL,
        status TEXT NOT NULL DEFAULT 'neutral',
        timestamp DATETIME DEFAULT CURRENT_TIMESTAMP,
        follow_up_count INTEGER DEFAULT 0,
        last_follow_up DATETIME,
        converted BOOLEAN DEFAULT 0,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP
      )
    `);

    // Create follow_ups table for tracking follow-up messages
    this.db.exec(`
      CREATE TABLE IF NOT EXISTS follow_ups (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        lead_id INTEGER NOT NULL,
        type TEXT NOT NULL, -- 'sms' or 'whatsapp'
        message TEXT NOT NULL,
        sent_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (lead_id) REFERENCES leads (id)
      )
    `);

    // Create analytics table for metrics
    this.db.exec(`
      CREATE TABLE IF NOT EXISTS analytics (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        date DATE NOT NULL,
        total_responses INTEGER DEFAULT 0,
        interested_responses INTEGER DEFAULT 0,
        converted_leads INTEGER DEFAULT 0,
        sms_sent INTEGER DEFAULT 0,
        whatsapp_sent INTEGER DEFAULT 0,
        UNIQUE(date)
      )
    `);

    logger.info('Database tables initialized');
  }

  createIndexes() {
    this.db.exec(`
      CREATE INDEX IF NOT EXISTS idx_leads_correlation_id ON leads (correlation_id);
      CREATE INDEX IF NOT EXISTS idx_leads_phone ON leads (phone);
      CREATE INDEX IF NOT EXISTS idx_leads_status ON leads (status);
      CREATE INDEX IF NOT EXISTS idx_leads_timestamp ON leads (timestamp);
      CREATE INDEX IF NOT EXISTS idx_follow_ups_lead_id ON follow_ups (lead_id);
      CREATE INDEX IF NOT EXISTS idx_analytics_date ON analytics (date);
    `);
  }

  // Lead operations
  saveLead(lead) {
    try {
      const stmt = this.db.prepare(`
        INSERT OR REPLACE INTO leads
        (correlation_id, phone, response, status, timestamp)
        VALUES (?, ?, ?, ?, ?)
      `);

      const result = stmt.run(
        lead.correlation_id,
        lead.phone,
        lead.response,
        lead.status,
        lead.timestamp
      );

      logger.info(`Lead saved: ${lead.correlation_id}`);
      return result.lastInsertRowid;
    } catch (error) {
      logger.error('Error saving lead:', error);
      throw error;
    }
  }

  isLeadProcessed(correlationId) {
    const stmt = this.db.prepare('SELECT id FROM leads WHERE correlation_id = ?');
    const result = stmt.get(correlationId);
    return !!result;
  }

  updateLeadStatus(correlationId, status) {
    const stmt = this.db.prepare(`
      UPDATE leads SET status = ?, last_follow_up = CURRENT_TIMESTAMP
      WHERE correlation_id = ?
    `);
    stmt.run(status, correlationId);
  }

  incrementFollowUpCount(correlationId) {
    const stmt = this.db.prepare(`
      UPDATE leads SET follow_up_count = follow_up_count + 1, last_follow_up = CURRENT_TIMESTAMP
      WHERE correlation_id = ?
    `);
    stmt.run(correlationId);
  }

  markAsConverted(correlationId) {
    const stmt = this.db.prepare(`
      UPDATE leads SET converted = 1, status = 'converted'
      WHERE correlation_id = ?
    `);
    stmt.run(correlationId);
  }

  // Follow-up operations
  saveFollowUp(leadId, type, message) {
    const stmt = this.db.prepare(`
      INSERT INTO follow_ups (lead_id, type, message)
      VALUES (?, ?, ?)
    `);
    stmt.run(leadId, type, message);
  }

  // Analytics operations
  updateAnalytics(date, updates) {
    const stmt = this.db.prepare(`
      INSERT INTO analytics (date, total_responses, interested_responses, converted_leads, sms_sent, whatsapp_sent)
      VALUES (?, ?, ?, ?, ?, ?)
      ON CONFLICT(date) DO UPDATE SET
        total_responses = total_responses + excluded.total_responses,
        interested_responses = interested_responses + excluded.interested_responses,
        converted_leads = converted_leads + excluded.converted_leads,
        sms_sent = sms_sent + excluded.sms_sent,
        whatsapp_sent = whatsapp_sent + excluded.whatsapp_sent
    `);

    stmt.run(
      date,
      updates.total_responses || 0,
      updates.interested_responses || 0,
      updates.converted_leads || 0,
      updates.sms_sent || 0,
      updates.whatsapp_sent || 0
    );
  }

  // Query methods
  getLeads(options = {}) {
    let query = 'SELECT * FROM leads WHERE 1=1';
    const params = [];

    if (options.status) {
      query += ' AND status = ?';
      params.push(options.status);
    }

    if (options.dateFrom) {
      query += ' AND timestamp >= ?';
      params.push(options.dateFrom);
    }

    if (options.dateTo) {
      query += ' AND timestamp <= ?';
      params.push(options.dateTo);
    }

    query += ' ORDER BY timestamp DESC';

    if (options.limit) {
      query += ' LIMIT ?';
      params.push(options.limit);
    }

    const stmt = this.db.prepare(query);
    return stmt.all(...params);
  }

  getAnalytics(dateFrom, dateTo) {
    const stmt = this.db.prepare(`
      SELECT * FROM analytics
      WHERE date BETWEEN ? AND ?
      ORDER BY date DESC
    `);
    return stmt.all(dateFrom, dateTo);
  }

  getStats() {
    const stmt = this.db.prepare(`
      SELECT
        COUNT(*) as total_leads,
        SUM(CASE WHEN status = 'interested' THEN 1 ELSE 0 END) as interested_leads,
        SUM(CASE WHEN converted = 1 THEN 1 ELSE 0 END) as converted_leads,
        AVG(follow_up_count) as avg_follow_ups
      FROM leads
    `);
    return stmt.get();
  }

  close() {
    this.db.close();
  }
}

module.exports = new LeadDatabase();
