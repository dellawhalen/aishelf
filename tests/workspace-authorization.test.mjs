import assert from "node:assert/strict";
import test from "node:test";
import {
  getRequestedBrandId,
  hasAuthSessionCookie,
  isDevelopmentAuthBypassEnabled,
  isAllowedGithubAccount,
  isPublicDemoEnabled,
  isWorkspaceUserAllowed,
} from "../.test-tmp/workspace-authorization.js";

test("the test authentication bypass is limited to development", () => {
  assert.equal(isDevelopmentAuthBypassEnabled("development", "1"), true);
  assert.equal(isDevelopmentAuthBypassEnabled("production", "1"), false);
  assert.equal(isDevelopmentAuthBypassEnabled("development", "true"), false);
});

test("public demo access requires the explicit enable flag", () => {
  assert.equal(isPublicDemoEnabled("1"), true);
  assert.equal(isPublicDemoEnabled("true"), false);
  assert.equal(isPublicDemoEnabled(undefined), false);
});

test("public demo requests are fixed to the demo brand", () => {
  assert.equal(getRequestedBrandId("local-brand", true, "named-collective-demo", "local-brand"), "named-collective-demo");
  assert.equal(getRequestedBrandId("local-brand", false, "named-collective-demo", "local-brand"), "local-brand");
  assert.equal(getRequestedBrandId(null, false, "named-collective-demo", "local-brand"), "local-brand");
});

test("public demo distinguishes Auth.js session cookies from anonymous visitors", () => {
  assert.equal(hasAuthSessionCookie(null), false);
  assert.equal(hasAuthSessionCookie("theme=light"), false);
  assert.equal(hasAuthSessionCookie("authjs.session-token=token"), true);
  assert.equal(hasAuthSessionCookie("__Secure-authjs.session-token.0=token"), true);
});

test("workspace access requires an authenticated user and configured allowlist", () => {
  assert.equal(isWorkspaceUserAllowed(null, "user_123"), false);
  assert.equal(isWorkspaceUserAllowed("user_123", ""), false);
  assert.equal(isWorkspaceUserAllowed("user_123", " ,  "), false);
  assert.equal(isWorkspaceUserAllowed("user_123", undefined), false);
});

test("workspace access matches only exact IDs from the comma-separated allowlist", () => {
  assert.equal(isWorkspaceUserAllowed("12345", " 12345, 67890 "), true);
  assert.equal(isWorkspaceUserAllowed("1234", "12345"), false);
});

test("GitHub sign-in is restricted to allowlisted numeric account IDs", () => {
  assert.equal(isAllowedGithubAccount("github", "12345", "12345,67890"), true);
  assert.equal(isAllowedGithubAccount("github", "1234", "12345"), false);
  assert.equal(isAllowedGithubAccount("github", "collaborator", "collaborator"), false);
  assert.equal(isAllowedGithubAccount("google", "12345", "12345"), false);
  assert.equal(isAllowedGithubAccount("github", "12345", ""), false);
});
