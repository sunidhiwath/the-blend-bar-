'use strict';

const session = require('express-session');
const { getDb } = require('./database');

class SQLiteSessionStore extends session.Store {
  constructor(options = {}) {
    super();
    this.ttlMs = options.ttlMs || 7 * 24 * 60 * 60 * 1000; // 7 days
    this.cleanupTimer = setInterval(() => this.cleanup(), 15 * 60 * 1000);
    if (typeof this.cleanupTimer.unref === 'function') {
      this.cleanupTimer.unref();
    }
  }

  get(sid, callback) {
    try {
      const db = getDb();
      const row = db.prepare('SELECT sess, expired FROM sessions WHERE sid = ?').get(sid);
      if (!row) return callback(null, null);
      if (row.expired < Date.now()) {
        db.prepare('DELETE FROM sessions WHERE sid = ?').run(sid);
        return callback(null, null);
      }
      return callback(null, JSON.parse(row.sess));
    } catch (err) {
      return callback(err);
    }
  }

  set(sid, sessData, callback) {
    try {
      const db = getDb();
      const maxAge = sessData && sessData.cookie && sessData.cookie.maxAge
        ? sessData.cookie.maxAge
        : this.ttlMs;
      const expired = Date.now() + maxAge;
      const serialized = JSON.stringify(sessData);
      db.prepare(`
        INSERT INTO sessions (sid, sess, expired)
        VALUES (?, ?, ?)
        ON CONFLICT(sid) DO UPDATE SET sess = excluded.sess, expired = excluded.expired
      `).run(sid, serialized, expired);
      if (callback) callback(null);
    } catch (err) {
      if (callback) callback(err);
    }
  }

  destroy(sid, callback) {
    try {
      const db = getDb();
      db.prepare('DELETE FROM sessions WHERE sid = ?').run(sid);
      if (callback) callback(null);
    } catch (err) {
      if (callback) callback(err);
    }
  }

  touch(sid, sessData, callback) {
    try {
      const db = getDb();
      const maxAge = sessData && sessData.cookie && sessData.cookie.maxAge
        ? sessData.cookie.maxAge
        : this.ttlMs;
      const expired = Date.now() + maxAge;
      db.prepare('UPDATE sessions SET expired = ? WHERE sid = ?').run(expired, sid);
      if (callback) callback(null);
    } catch (err) {
      if (callback) callback(err);
    }
  }

  cleanup() {
    try {
      const db = getDb();
      db.prepare('DELETE FROM sessions WHERE expired < ?').run(Date.now());
    } catch {
      // Ignore cleanup errors during shutdown
    }
  }
}

module.exports = SQLiteSessionStore;
