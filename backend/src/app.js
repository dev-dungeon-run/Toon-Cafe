const express = require("express");
const helmet = require("helmet");
const path = require("node:path");
const env = require("./config/env");
const { csrfProtection } = require("./middleware/csrf");
const { errorHandler, notFoundHandler } = require("./middleware/error-handler");

const repositoryRoot = path.resolve(__dirname, "../..");
const app = express();

app.disable("x-powered-by");
if (env.TRUST_PROXY > 0) app.set("trust proxy", env.TRUST_PROXY);

app.use(helmet({
  contentSecurityPolicy: {
    directives: {
      defaultSrc: ["'self'"],
      baseUri: ["'self'"],
      connectSrc: ["'self'"],
      fontSrc: ["'self'", "https://fonts.gstatic.com"],
      formAction: ["'self'"],
      frameAncestors: ["'none'"],
      imgSrc: ["'self'", "data:"],
      objectSrc: ["'none'"],
      scriptSrc: ["'self'"],
      styleSrc: ["'self'", "https://fonts.googleapis.com"]
    }
  },
  hsts: env.NODE_ENV === "production" ? { maxAge: 31536000, includeSubDomains: true } : false
}));
app.use(express.json({ limit: "32kb", strict: true }));
app.use(express.urlencoded({ extended: false, limit: "16kb" }));
app.use(require("./security/session").sessionMiddleware);

app.use("/api", csrfProtection);
app.use("/api/health", require("./routes/health-routes"));
app.use("/api/auth", require("./routes/auth-routes"));
app.use("/api/programs", require("./routes/program-routes"));
app.use("/api/schedules", require("./routes/schedule-routes"));
app.use("/api/favorites", require("./routes/favorite-routes"));
app.use("/api/admin/programs", require("./routes/admin-program-routes"));
app.use("/api/admin/schedules", require("./routes/admin-schedule-routes"));
app.use("/api/admin/users", require("./routes/admin-user-routes"));

app.get("/", (req, res) => res.sendFile(path.join(repositoryRoot, "index.html")));
app.get("/data/showTimes.js", (req, res) => res.sendFile(path.join(repositoryRoot, "data", "showTimes.js")));
app.use("/frontend", express.static(path.join(repositoryRoot, "frontend"), { index: false }));
app.use("/styles", express.static(path.join(repositoryRoot, "styles"), { index: false }));
app.use("/scripts", express.static(path.join(repositoryRoot, "scripts"), { index: false }));
app.use("/images", (req, res, next) => {
  if (!/\.(?:avif|gif|jpe?g|png|svg|webp)$/i.test(req.path)) {
    res.status(404).end();
    return;
  }
  next();
}, express.static(path.join(repositoryRoot, "images"), { index: false, dotfiles: "deny" }));

app.use(notFoundHandler);
app.use(errorHandler);

module.exports = app;
