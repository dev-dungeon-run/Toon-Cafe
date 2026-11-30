const session = require("express-session");
const connectPgSimple = require("connect-pg-simple");
const env = require("../config/env");
const pool = require("../config/database");

const PgSessionStore = connectPgSimple(session);
const store = new PgSessionStore({
  pool,
  tableName: "sessions",
  createTableIfMissing: false,
  pruneSessionInterval: 15 * 60
});

const sessionMiddleware = session({
  name: "toon.sid",
  store,
  secret: env.SESSION_SECRET,
  resave: false,
  saveUninitialized: false,
  rolling: true,
  cookie: {
    httpOnly: true,
    secure: env.NODE_ENV === "production",
    sameSite: "lax",
    maxAge: 8 * 60 * 60 * 1000
  }
});

module.exports = { sessionMiddleware, store };
