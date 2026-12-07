// Microsoft account sign-in for Minecraft: Java Edition.
//
// The chain is:  Microsoft (device code) -> Xbox Live -> XSTS -> Minecraft services.
// It needs an Azure app ("client ID") that Mojang has approved for Minecraft;
// until it is approved, the Minecraft step answers 403. See README.md.
const { USER_AGENT } = require('./util');

// CloudClient's own Azure app (a public ID, not a secret). Submitted to Mojang for approval.
const CLIENT_ID = 'ee58a462-0e05-4325-ab95-2967a72748d0';

const MS_BASE = 'https://login.microsoftonline.com/consumers/oauth2/v2.0';
const SCOPE = 'XboxLive.signin offline_access';

class AuthError extends Error {
  constructor(message, code) {
    super(message);
    this.code = code;
  }
}

async function postForm(url, data) {
  const res = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded', 'User-Agent': USER_AGENT },
    body: new URLSearchParams(data),
  });
  return { status: res.status, body: await res.json().catch(() => ({})) };
}

async function postJson(url, data) {
  const res = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Accept: 'application/json', 'User-Agent': USER_AGENT },
    body: JSON.stringify(data),
  });
  return { status: res.status, body: await res.json().catch(() => ({})) };
}

/** Step 1a: ask Microsoft for a code the player types in at microsoft.com/link. */
async function startDeviceCode(clientId) {
  const { status, body } = await postForm(`${MS_BASE}/devicecode`, { client_id: clientId, scope: SCOPE });
  if (status !== 200) {
    const desc = String(body.error_description || body.error || status);
    if (/AADSTS70002\b/.test(desc)) {
      throw new AuthError('CloudClient’s Azure app has “Allow public client flows” turned off. Turn it on under Authentication in the Azure portal.', 'PUBLIC_CLIENT_OFF');
    }
    if (/AADSTS700016|AADSTS90002/.test(desc) || body.error === 'unauthorized_client') {
      throw new AuthError('Microsoft doesn’t recognise CloudClient’s app ID. Check that the Azure app allows personal Microsoft accounts and public client flows.', 'BAD_CLIENT_ID');
    }
    throw new AuthError(`Microsoft rejected the sign-in request: ${desc.split(/ Trace ID:|\r?\n/)[0]}`, 'BAD_CLIENT_ID');
  }
  // { device_code, user_code, verification_uri, expires_in, interval, message }
  return body;
}

/** Step 1b: wait until the player finishes signing in. `signal.cancelled` stops it. */
async function pollDeviceCode(clientId, device, signal = {}) {
  let interval = (device.interval || 5) * 1000;
  const deadline = Date.now() + device.expires_in * 1000;
  while (Date.now() < deadline) {
    await new Promise((r) => setTimeout(r, interval));
    if (signal.cancelled) throw new AuthError('Sign-in cancelled.', 'CANCELLED');
    const { status, body } = await postForm(`${MS_BASE}/token`, {
      grant_type: 'urn:ietf:params:oauth:grant-type:device_code',
      client_id: clientId,
      device_code: device.device_code,
    });
    if (status === 200) return body; // { access_token, refresh_token, expires_in }
    if (body.error === 'authorization_pending') continue;
    if (body.error === 'slow_down') {
      interval += 5000;
      continue;
    }
    if (body.error === 'authorization_declined') throw new AuthError('Sign-in was declined.', 'DECLINED');
    if (body.error === 'expired_token') break;
    throw new AuthError(body.error_description || body.error || `Sign-in failed (${status}).`, 'MS_ERROR');
  }
  throw new AuthError('The code expired. Try again.', 'EXPIRED');
}

async function refreshMicrosoft(clientId, refreshToken) {
  const { status, body } = await postForm(`${MS_BASE}/token`, {
    grant_type: 'refresh_token',
    client_id: clientId,
    refresh_token: refreshToken,
    scope: SCOPE,
  });
  if (status !== 200) throw new AuthError('Your Microsoft sign-in expired. Sign in again.', 'REFRESH_FAILED');
  return body;
}

const XSTS_ERRORS = {
  2148916227: 'This Xbox account is banned.',
  2148916233: 'This Microsoft account has no Xbox profile. Sign in once at minecraft.net to create one.',
  2148916235: 'Xbox Live is not available in your country.',
  2148916236: 'This account needs adult verification on xbox.com (South Korea).',
  2148916237: 'This account needs adult verification on xbox.com (South Korea).',
  2148916238: 'This is a child account. An adult must add it to a Microsoft family first.',
};

/** Steps 2–5: turn a Microsoft access token into a Minecraft token and profile. */
async function minecraftFromMicrosoft(msAccessToken) {
  // 2. Xbox Live
  const xbl = await postJson('https://user.auth.xboxlive.com/user/authenticate', {
    Properties: { AuthMethod: 'RPS', SiteName: 'user.auth.xboxlive.com', RpsTicket: `d=${msAccessToken}` },
    RelyingParty: 'http://auth.xboxlive.com',
    TokenType: 'JWT',
  });
  if (xbl.status !== 200) throw new AuthError(`Xbox Live sign-in failed (${xbl.status}).`, 'XBL_ERROR');
  const uhs = xbl.body.DisplayClaims.xui[0].uhs;

  // 3. XSTS token for Minecraft services
  const xsts = await postJson('https://xsts.auth.xboxlive.com/xsts/authorize', {
    Properties: { SandboxId: 'RETAIL', UserTokens: [xbl.body.Token] },
    RelyingParty: 'rp://api.minecraftservices.com/',
    TokenType: 'JWT',
  });
  if (xsts.status !== 200) {
    throw new AuthError(XSTS_ERRORS[xsts.body.XErr] || `Xbox security check failed (${xsts.status}).`, 'XSTS_ERROR');
  }

  // 4. Minecraft token
  const mc = await postJson('https://api.minecraftservices.com/authentication/login_with_xbox', {
    identityToken: `XBL3.0 x=${uhs};${xsts.body.Token}`,
  });
  if (mc.status === 403) {
    throw new AuthError(
      'CloudClient is still waiting for Mojang to approve Microsoft sign-in. Use an offline account for now.',
      'APP_NOT_APPROVED',
    );
  }
  if (mc.status !== 200) throw new AuthError(`Minecraft sign-in failed (${mc.status}).`, 'MC_ERROR');
  const mcToken = mc.body.access_token;

  // 5. Profile (404 = account does not own Minecraft: Java Edition)
  const res = await fetch('https://api.minecraftservices.com/minecraft/profile', {
    headers: { Authorization: `Bearer ${mcToken}`, 'User-Agent': USER_AGENT },
  });
  if (res.status === 404) throw new AuthError('This Microsoft account does not own Minecraft: Java Edition.', 'NO_GAME');
  if (!res.ok) throw new AuthError(`Couldn’t load your Minecraft profile (${res.status}).`, 'PROFILE_ERROR');
  const profile = await res.json();
  const skin = profile.skins?.find((s) => s.state === 'ACTIVE') || profile.skins?.[0];

  return {
    mcToken,
    mcTokenExpiresAt: Date.now() + (mc.body.expires_in || 86400) * 1000,
    uuid: profile.id.replace(/(.{8})(.{4})(.{4})(.{4})(.{12})/, '$1-$2-$3-$4-$5'),
    name: profile.name,
    skinUrl: skin?.url?.replace(/^http:/, 'https:') || null,
    skinModel: skin?.variant === 'SLIM' ? 'slim' : 'classic',
  };
}

module.exports = { CLIENT_ID, AuthError, startDeviceCode, pollDeviceCode, refreshMicrosoft, minecraftFromMicrosoft };
