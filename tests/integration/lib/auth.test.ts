import '../setup.js';
import { describe, expect, it } from 'vitest';
import env from '../../../src/env.js';
import { auth } from '../../../src/lib/auth.js';

describe('social authentication', () => {
  it.each(['google'] as const)('registers %s with the expected callback URL', async (provider) => {
    const result = await auth.api.signInSocial({
      body: {
        provider,
        callbackURL: `${env.CLIENT_URL}/dashboard`,
        errorCallbackURL: `${env.CLIENT_URL}/login`,
        disableRedirect: true,
      },
    });

    expect(result.url).toBeDefined();

    const authorizationURL = new URL(result.url!);

    expect(result.redirect).toBe(false);
    expect(authorizationURL.searchParams.get('redirect_uri')).toBe(
      `${env.BETTER_AUTH_URL}/api/auth/callback/${provider}`,
    );
  });
});
