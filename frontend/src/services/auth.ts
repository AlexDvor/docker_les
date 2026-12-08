import { UserManager, WebStorageStateStore, type User } from 'oidc-client-ts';

const issuer = import.meta.env.VITE_OIDC_ISSUER?.trim();
const clientId = import.meta.env.VITE_OIDC_CLIENT_ID?.trim();
const scopes = import.meta.env.VITE_OIDC_SCOPES?.trim();
const audience = import.meta.env.VITE_OIDC_AUDIENCE?.trim();
const redirectUri = new URL('/', window.location.origin).href;

export const auth = issuer && clientId && scopes ? new UserManager({
  authority: issuer,
  client_id: clientId,
  redirect_uri: redirectUri,
  response_type: 'code',
  scope: `openid ${scopes}`,
  automaticSilentRenew: false,
  loadUserInfo: false,
  stateStore: new WebStorageStateStore({ store: window.sessionStorage }),
  userStore: new WebStorageStateStore({ store: window.sessionStorage }),
  ...(audience ? { extraQueryParams: { audience } } : {}),
}) : null;

let initialSession: Promise<User | null> | undefined;

export function loadSession(manager: UserManager) {
  initialSession ??= (async () => {
    const query = new URLSearchParams(window.location.search);
    if (query.has('code') || query.has('error')) {
      try {
        return await manager.signinRedirectCallback();
      } finally {
        window.history.replaceState(null, '', redirectUri);
      }
    }
    return manager.getUser();
  })();
  return initialSession;
}

export async function getAccessToken() {
  if (!auth) return undefined;
  const user = await auth.getUser();
  if (!user?.access_token || user.expired) {
    throw new Error('Сесія завершилася. Увійдіть знову.');
  }
  return user.access_token;
}
