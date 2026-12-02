const express = require("express");
const path = require("path");
const twilio = require("twilio");

function createApp(smsClient = null) {
  const app = express();
  app.use(express.json());
  app.use(express.static(path.join(__dirname, "../public")));

  const subscribers = [
    { id: 1, name: "Alex Student", phone: "+15085550101", zone: "North Campus" },
    { id: 2, name: "Priya Patel", phone: "+15085550102", zone: "Main Quad" },
    { id: 3, name: "Marcus Lee", phone: "+15085550103", zone: "North Campus" },
  ];
  const recentAlerts = [];
  const DEDUPE_WINDOW_MS = 5 * 60 * 1000;

  const client =
    smsClient ||
    (process.env.TWILIO_ACCOUNT_SID && process.env.TWILIO_AUTH_TOKEN
      ? twilio(process.env.TWILIO_ACCOUNT_SID, process.env.TWILIO_AUTH_TOKEN)
      : {
          messages: {
            create: async ({ to, body }) => ({ sid: `MOCK_SID_${Date.now()}`, to, body, status: "queued" }),
          },
        });

  app.get("/api/health", (req, res) => {
    res.json({ status: "ok", subscribers: subscribers.length });
  });

  app.post("/api/subscribers", (req, res) => {
    const { name, phone, zone } = req.body;
    if (!name || !phone || !zone) {
      return res.status(400).json({ error: "name, phone, and zone are required" });
    }
    const entry = { id: subscribers.length + 1, name, phone, zone };
    subscribers.push(entry);
    return res.status(201).json(entry);
  });

  app.post("/api/incidents", async (req, res) => {
    const { zone, severity, description } = req.body;
    if (!zone || !severity || !description) {
      return res.status(400).json({ error: "zone, severity, and description are required" });
    }

    const now = Date.now();
    const isDuplicate = recentAlerts.some(
      (a) =>
        a.zone.toLowerCase() === zone.toLowerCase() &&
        a.description.toLowerCase() === description.toLowerCase() &&
        now - a.timestamp < DEDUPE_WINDOW_MS
    );

    if (isDuplicate) {
      return res.status(409).json({
        status: "suppressed",
        reason: "Duplicate incident reported within 5-minute window",
      });
    }

    const targets = subscribers.filter(
      (s) => s.zone.toLowerCase() === zone.toLowerCase() || severity === "CRITICAL"
    );

    const messageBody = `[CampusPulse ${severity}] Zone: ${zone} - ${description}`;
    const dispatches = await Promise.all(
      targets.map((sub) =>
        client.messages.create({
          body: messageBody,
          from: process.env.TWILIO_PHONE_NUMBER || "+15085550199",
          to: sub.phone,
        })
      )
    );

    const record = {
      id: recentAlerts.length + 1,
      zone,
      severity,
      description,
      timestamp: now,
      notifiedCount: dispatches.length,
    };
    recentAlerts.push(record);

    return res.status(201).json({ status: "dispatched", incident: record });
  });

  app.get("/api/incidents", (req, res) => {
    res.json(recentAlerts);
  });

  return app;
}

module.exports = { createApp };
