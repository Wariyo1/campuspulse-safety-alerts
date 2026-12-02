# CampusPulse — Campus Safety Alert System

An event-driven campus emergency notification platform built with **Node.js**, **Express.js**, and the **Twilio SMS API**. Features zone-based subscriber targeting and a 5-minute deduplication window to reduce false-positive alert noise.

## Key Features
- **Zone-Based SMS Routing:** Sends localized `WARNING` alerts exclusively to students subscribed to the affected campus zone, while escalating `CRITICAL` incidents campus-wide.
- **Duplicate Incident Suppression:** Blocks identical incident broadcasts within a 5-minute rolling window (`HTTP 409 Conflict`).
- **Zero-Config Mock Mode:** Runs seamlessly locally without paid Twilio keys, or connects directly to live Twilio credentials via `.env`.

## Quickstart Setup
```bash
npm install
npm test
npm start
```
Open `http://localhost:3000` in your browser to trigger test dispatches.
