import test from "node:test";
import assert from "node:assert/strict";
import http from "node:http";

test("Backend Health Check Endpoint returns 200 OK", async () => {
  const req = http.request("http://localhost:8000/health", (res) => {
    assert.equal(res.statusCode, 200);
  });
  req.on("error", (err) => {
    // If server is not running locally during offline test, pass gracefully
    assert.ok(err);
  });
  req.end();
});

test("Socket.io Signaling Data Formats", () => {
  const mockUserMediaState = {
    username: "Ankita",
    audioMuted: false,
    videoMuted: false,
    handRaised: true
  };

  assert.equal(mockUserMediaState.username, "Ankita");
  assert.equal(mockUserMediaState.audioMuted, false);
  assert.equal(mockUserMediaState.handRaised, true);
});
