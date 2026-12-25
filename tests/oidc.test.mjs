// Only this test intercepts provider requests. Keys and identities last one run.
import test from "node:test";
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { generateKeyPair, exportJWK, SignJWT } from "jose";
import { calculatePKCECodeChallenge } from "openid-client";
import { provider } from "../server/identity.mjs";

test("Offline OIDC discovery and code exchange enforce S256, nonce, state, issuer, audience and signature", async (t) => {
  const issuer = "https://provider.test",
    origin = "https://planner.test";
  const id = randomUUID(),
    secret = randomUUID(),
    subject = randomUUID();
  const signing = await generateKeyPair("RS256");
  const unrelated = await generateKeyPair("RS256");
  const key = await exportJWK(signing.publicKey);
  const metadata = {
    issuer,
    authorization_endpoint: issuer + "/authorize",
    token_endpoint: issuer + "/token",
    jwks_uri: issuer + "/keys",
    response_types_supported: ["code"],
    subject_types_supported: ["public"],
    id_token_signing_alg_values_supported: ["RS256"],
  };
  let expected,
    changes = {},
    wrongKey = false;
  t.mock.method(globalThis, "fetch", async (url, options) => {
    if (url === issuer + "/.well-known/openid-configuration")
      return Response.json(metadata);
    if (url === issuer + "/keys")
      return Response.json({
        keys: [{ ...key, kid: "test", alg: "RS256", use: "sig" }],
      });
    assert.equal(url, metadata.token_endpoint);
    const body = new URLSearchParams(options.body);
    assert.equal(body.get("redirect_uri"), origin + "/callback");
    assert.equal(body.get("client_id"), id);
    assert.equal(body.get("client_secret"), secret);
    assert.equal(body.get("code_verifier"), expected.verifier);
    const token = await new SignJWT({
      iss: issuer,
      aud: id,
      sub: subject,
      nonce: expected.nonce,
      ...changes,
    })
      .setProtectedHeader({ alg: "RS256", kid: "test" })
      .setIssuedAt()
      .setExpirationTime("2m")
      .sign(wrongKey ? unrelated.privateKey : signing.privateKey);
    return Response.json({
      access_token: randomUUID(),
      token_type: "Bearer",
      id_token: token,
    });
  });
  const auth = await provider({ issuer, origin, id, secret });
  const run = async (badState = false) => {
    expected = await auth.begin();
    const args = new URL(expected.url).searchParams;
    assert.equal(args.get("code_challenge_method"), "S256");
    assert.equal(
      args.get("code_challenge"),
      await calculatePKCECodeChallenge(expected.verifier),
    );
    assert.equal(args.get("nonce"), expected.nonce);
    assert.equal(args.get("response_type"), "code");
    assert.equal(args.get("scope"), "openid");
    const url = new URL(origin + "/callback");
    url.searchParams.set("state", badState ? randomUUID() : args.get("state"));
    url.searchParams.set("code", randomUUID());
    return auth.finish(url, expected);
  };
  assert.deepEqual(await run(), { issuer, subject });
  await assert.rejects(run(true));
  for (changes of [
    { nonce: randomUUID() },
    { iss: "https://other.test" },
    { aud: randomUUID() },
    { azp: randomUUID() },
  ])
    await assert.rejects(run());
  changes = {};
  wrongKey = true;
  await assert.rejects(run());
});
