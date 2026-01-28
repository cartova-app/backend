import { betterAuth } from 'better-auth';
import { drizzleAdapter } from 'better-auth/adapters/drizzle';
import { bearer, openAPI, organization } from 'better-auth/plugins';
import env from '../env.js';
import { sendForgotPasswordEmail, sendOrganizationInvitationEmail } from '../services/emails.js';
import { db } from './db.js';

export const auth = betterAuth({
  database: drizzleAdapter(db, {
    provider: 'pg',
    usePlural: true,
    camelCase: true,
  }),

  emailAndPassword: {
    enabled: true,
    sendResetPassword: async ({ user, url }) => {
      await sendForgotPasswordEmail(user.name, user.email, url);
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
