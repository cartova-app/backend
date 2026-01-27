import { eq } from 'drizzle-orm';
import { auth } from '../../src/lib/auth.js';
import { organizations, sessions } from '../../src/models/auth.js';
import { getDatabase } from './database.js';

export interface TestUser {
  user: {
    id: string;
    email: string;
    name: string;
  };
  organization: {
    id: string;
    name: string;
    slug: string;
  };
  membership: {
    id: string;
    role: string;
  };
  session: {
    token: string;
  };
}

export async function createTestUser(
  password: string,
  name: string,
  role: 'admin' | 'owner' | 'member' = 'member',
): Promise<TestUser> {
  const db = getDatabase();

  const randomId = Math.random().toString(36).substring(2, 15) + Math.random().toString(36).substring(2, 15);
  const email = `test-${randomId}@example.com`;

  const { user } = await auth.api.signUpEmail({
    body: {
      email,
      password,
      name,
    },
  });

  const uniqueSlug = `${name.toLowerCase().replace(/\s+/g, '-')}-org-${Date.now()}`;
  const [organization] = await db
    .insert(organizations)
    .values({
      id: crypto.randomUUID(),
      name: `${name}'s Organization`,
      slug: uniqueSlug,
      createdAt: new Date(),
    })
    .returning();

  await auth.api.addMember({
    body: {
      userId: user.id,
      organizationId: organization.id,
      role,
    },
  });

  const signInResponse = await auth.api.signInEmail({
    body: {
      email,
      password,
    },
  });

  if (!signInResponse.token) {
    throw new Error('Failed to create session - no token returned');
  }

  const sessionToken = signInResponse.token;

  const [session] = await db.select().from(sessions).where(eq(sessions.token, sessionToken));

  if (!session) {
    throw new Error('Failed to find session');
  }

  await db.update(sessions).set({ activeOrganizationId: organization.id }).where(eq(sessions.id, session.id));

  const mockHeaders = new Headers();
  mockHeaders.set('Authorization', `Bearer ${sessionToken}`);

  const membership = await auth.api.getActiveMember({ headers: mockHeaders });

  if (!membership) {
    throw new Error('Failed to get membership');
  }

  return {
    user,
    organization,
    membership: {
      id: membership.id,
      role: membership.role,
    },
    session: {
      token: sessionToken,
    },
  };
}

/**
 * Create an authenticated request header
 */
export function createAuthHeader(token: string): { Authorization: string } {
  return {
    Authorization: `Bearer ${token}`,
  };
}
