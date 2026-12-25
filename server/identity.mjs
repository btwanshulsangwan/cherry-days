import * as client from "openid-client";
import { randomBytes } from "node:crypto";
export const random = () => randomBytes(32).toString("base64url");

export function httpsSetting(value, originOnly = false) {
  const u = new URL(value);
  if (
    u.protocol !== "https:" ||
    u.username ||
    u.password ||
    u.search ||
    u.hash ||
    (originOnly && value !== u.origin)
  )
    throw Error("Expected a clean HTTPS URL");
  return value;
}
export async function provider({ origin, issuer, id, secret }) {
  httpsSetting(origin, true);
  httpsSetting(issuer);
  if (!id || !secret) throw Error("OIDC client settings required");
  const config = await client.discovery(
    new URL(issuer),
    id,
    secret,
    client.ClientSecretPost(secret),
  );
  if (config.serverMetadata().issuer !== issuer)
    throw Error("Unexpected issuer");
  client.enableNonRepudiationChecks(config);
  return {
    async begin() {
      const state = client.randomState(),
        nonce = client.randomNonce(),
        verifier = client.randomPKCECodeVerifier();
      const url = client.buildAuthorizationUrl(config, {
        redirect_uri: origin + "/callback",
        response_type: "code",
        scope: "openid",
        state,
        nonce,
        code_challenge: await client.calculatePKCECodeChallenge(verifier),
        code_challenge_method: "S256",
        prompt: "select_account",
      });
      return { url: url.href, state, nonce, verifier };
    },
    async finish(url, flow) {
      const tokens = await client.authorizationCodeGrant(config, url, {
        expectedState: flow.state,
        expectedNonce: flow.nonce,
        pkceCodeVerifier: flow.verifier,
        idTokenExpected: true,
      });
      const claims = tokens.claims();
      if (
        !claims ||
        claims.iss !== issuer ||
        typeof claims.sub !== "string" ||
        !claims.sub ||
        claims.sub.length > 255
      )
        throw Error("Invalid subject");
      if (
        (claims.azp !== undefined ||
          (Array.isArray(claims.aud) && claims.aud.length > 1)) &&
        claims.azp !== id
      )
        throw Error("Unexpected client");
      return { issuer, subject: claims.sub };
    },
  };
}

// Single-process opaque sessions. Restarting the service signs everyone out.
export function sessions(clock = Date.now) {
  const sessions = new Map(),
    flows = new Map();
  function prune(map) {
    for (const [k, v] of map) if (clock() >= v.expires) map.delete(k);
  }
  function add(map, record) {
    prune(map);
    if (map.size >= 2048) throw Error("Busy");
    const id = random();
    map.set(id, record);
    return id;
  }
  return {
    create(user) {
      return add(sessions, {
        user,
        csrf: random(),
        expires: clock() + 8 * 3600000,
      });
    },
    read(id) {
      const s = sessions.get(id);
      if (s && clock() < s.expires) return s;
      sessions.delete(id);
    },
    remove(id) {
      sessions.delete(id);
    },
    remember(flow) {
      return add(flows, { ...flow, expires: clock() + 300000 });
    },
    consume(id, state) {
      const flow = flows.get(id);
      flows.delete(id);
      if (flow && flow.expires > clock() && flow.state === state) return flow;
    },
  };
}
