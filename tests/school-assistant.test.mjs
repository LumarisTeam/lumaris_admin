import assert from "node:assert/strict";
import test from "node:test";
import { assistantMode, assistantPatch, validAssistantEndpoint } from "../src/lib/school-assistant.ts";

const endpoint = "https://example.edu.cn:8443/v1/assistant/chat";
const config = { enabled: false, endpoint, protocol_version: 1 };

test("only public HTTPS URL syntax without credentials, query or fragment is accepted", () => {
  assert.ok(validAssistantEndpoint(endpoint));
  for (const value of [
    "", "/v1/chat", "http://xauat-data-ai:8080/v1/chat", "https:///chat",
    "https://name:pass@example.org/chat", "https://@example.org/chat",
    "https://example.org:/chat", "https://example.org:0", "https://example.org:65536",
    endpoint + "?", endpoint + "#", endpoint + " a", endpoint + "\\a",
  ]) assert.equal(validAssistantEndpoint(value), false, value);
});

test("unchanged settings are omitted and clearing is explicit", () => {
  assert.equal(assistantMode(null), "none");
  assert.equal(assistantPatch("none", ""), undefined);
  assert.equal(assistantPatch(assistantMode(config), endpoint, config), undefined);
  assert.equal(assistantPatch("none", endpoint, config), null);
});

test("creating and toggling preserve the v1 endpoint", () => {
  assert.deepEqual(assistantPatch("disabled", " " + endpoint + " "), config);
  const enabled = assistantPatch("enabled", endpoint, config);
  assert.deepEqual(enabled, { ...config, enabled: true });
  assert.deepEqual(assistantPatch("disabled", endpoint, enabled), config);
});
