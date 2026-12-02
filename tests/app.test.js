const { describe, it } = require("node:test");
const assert = require("node:assert/strict");
const { createApp } = require("../src/app");

describe("CampusPulse Alert API", () => {
  it("dispatches SMS only to subscribers in the target zone for WARNING alerts", async () => {
    const sentMessages = [];
    const mockTwilio = {
      messages: {
        create: async (msg) => {
          sentMessages.push(msg);
          return { sid: "TEST_SID" };
        },
      },
    };

    const app = createApp(mockTwilio);
    const server = app.listen(0);
    const port = server.address().port;

    const res = await fetch(`http://localhost:${port}/api/incidents`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        zone: "North Campus",
        severity: "WARNING",
        description: "Slippery walkway near dorms",
      }),
    });

    const data = await res.json();
    assert.equal(res.status, 201);
    assert.equal(data.incident.notifiedCount, 2);
    assert.equal(sentMessages.length, 2);
    server.close();
  });

  it("suppresses duplicate incidents within the 5-minute deduplication window", async () => {
    const app = createApp();
    const server = app.listen(0);
    const port = server.address().port;

    const payload = {
      zone: "Main Quad",
      severity: "WARNING",
      description: "Gas leak reported",
    };

    const first = await fetch(`http://localhost:${port}/api/incidents`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
    assert.equal(first.status, 201);

    const second = await fetch(`http://localhost:${port}/api/incidents`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
    assert.equal(second.status, 409);
    server.close();
  });
});
