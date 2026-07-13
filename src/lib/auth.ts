import { drizzleAdapter } from '@better-auth/drizzle-adapter';
import { betterAuth } from 'better-auth';
import { bearer, openAPI, organization } from 'better-auth/plugins';
import env from '../env.js';
import * as schema from '../models/index.js';
import { sendForgotPasswordEmail, sendOrganizationInvitationEmail } from '../services/emails.js';
import { db } from './db.js';

export const auth = betterAuth({
  baseURL: env.BETTER_AUTH_URL,

  database: drizzleAdapter(db, {
    provider: 'pg',
    usePlural: true,
    camelCase: true,
    schema: {
      ...schema,
      user: schema.users,
      session: schema.sessions,
      account: schema.accounts,
      verification: schema.verifications,
      organization: schema.organizations,
      member: schema.members,
      invitation: schema.invitations,
    },
  }),

  emailAndPassword: {
    enabled: true,
    sendResetPassword: async ({ user, url }) => {
      await sendForgotPasswordEmail(user.name, user.email, url);
    },
  },

  socialProviders: {
    google: {
      clientId: env.GOOGLE_CLIENT_ID,
      clientSecret: env.GOOGLE_CLIENT_SECRET,
    },
  },

  trustedOrigins: [env.CLIENT_URL, 'http://localhost:5173'],

  plugins: [
    openAPI(),
    bearer(),
    organization({
      async sendInvitationEmail(data) {
        const inviteLink = `${env.CLIENT_URL}/accept-invitation/${data.id}`;
        await sendOrganizationInvitationEmail({
          email: data.email,
          invitedByUsername: data.inviter.user.name,
          invitedByEmail: data.inviter.user.email,
          teamName: data.organization.name,
          inviteLink,
        });
      },
    }),
  ],
});
