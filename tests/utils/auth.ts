import { auth } from '../../src/lib/auth.js';
import { getPrismaClient } from './database.js';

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

/**
 * Create a test user with organization and membership
 */
export async function createTestUser(
  password: string,
  name: string,
  role: 'admin' | 'owner' | 'member' = 'member',
): Promise<TestUser> {
  const prisma = getPrismaClient();

  // Generate a random email
  const randomId = Math.random().toString(36).substring(2, 15) + Math.random().toString(36).substring(2, 15);
  const email = `test-${randomId}@example.com`;

  const { user } = await auth.api.signUpEmail({
    body: {
      email,
      password,
      name,
    },
  });

  // Create organization with unique slug
  // Note: better-auth doesn't provide createOrganization API, so we use Prisma directly
  const uniqueSlug = `${name.toLowerCase().replace(/\s+/g, '-')}-org-${Date.now()}`;
  const organization = await prisma.organization.create({
    data: {
      name: `${name}'s Organization`,
      slug: uniqueSlug,
    },
  });

  // Add user as member using better-auth API
  await auth.api.addMember({
    body: {
      userId: user.id,
      organizationId: organization.id,
      role,
    },
  });

  // Create session using better-auth API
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

  // Get the session from the database using the token
  // Note: better-auth doesn't provide a direct API to get session by token
  const session = await prisma.session.findUnique({
    where: { token: sessionToken },
  });

  if (!session) {
    throw new Error('Failed to find session');
  }

  // Set active organization in session
  // Note: better-auth organization plugin doesn't provide switchOrganization API for server-side use
  // We need to update the session directly to set the active organization
  await prisma.session.update({
    where: { id: session.id },
    data: { activeOrganizationId: organization.id },
  });

  // Get membership using better-auth API
  // Create mock headers with the session token to get active member
  // This must be called after setting activeOrganizationId in the session
  const mockHeaders = new Headers();
  mockHeaders.set('Authorization', `Bearer ${sessionToken}`);

  const membership = await auth.api.getActiveMember({
    headers: mockHeaders,
  });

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
