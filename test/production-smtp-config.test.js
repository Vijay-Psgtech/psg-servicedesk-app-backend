const assert = require("node:assert/strict");
const { spawnSync } = require("node:child_process");
const path = require("node:path");
const test = require("node:test");

const projectRoot = path.resolve(__dirname, "..");
const slaPolicies = JSON.stringify({
  low: { responseTargetHours: 24, resolutionTargetHours: 120 },
  medium: { responseTargetHours: 8, resolutionTargetHours: 72 },
  high: { responseTargetHours: 4, resolutionTargetHours: 24 },
  critical: { responseTargetHours: 1, resolutionTargetHours: 8 },
});

function loadProductionConfig(allowEmailDisabled) {
  return spawnSync(process.execPath, ["-e", "require('./src/config/env')"], {
    cwd: projectRoot,
    encoding: "utf8",
    env: {
      ...process.env,
      NODE_ENV: "production",
      JWT_SECRET: "production-test-secret-0123456789-abcdefgh",
      MONGODB_URI: "mongodb://127.0.0.1:27017",
      MONGODB_DB: "service_desk_test",
      CORS_ORIGINS: "https://desk.example.test",
      AUTH_PUBLIC_URL: "https://desk.example.test",
      SMTP_URL: "",
      ALLOW_EMAIL_DISABLED_IN_PRODUCTION: allowEmailDisabled ? "true" : "false",
      TICKET_SLA_POLICIES: slaPolicies,
    },
  });
}

test("production config requires SMTP unless staging opt-in is enabled", () => {
  const required = loadProductionConfig(false);
  assert.notEqual(required.status, 0);
  assert.match(required.stderr, /ALLOW_EMAIL_DISABLED_IN_PRODUCTION=true/);

  const staging = loadProductionConfig(true);
  assert.equal(staging.status, 0, staging.stderr);
  assert.match(staging.stderr, /password recovery emails are disabled/);
});
