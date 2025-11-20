import { type BetterAuthPlugin, betterAuth } from 'better-auth';
import { prismaAdapter } from 'better-auth/adapters/prisma';
import { bearer, openAPI, organization } from 'better-auth/plugins';
import env from '../env.js';
import { sendForgotPasswordEmail, sendOrganizationInvitationEmail } from '../services/emails.js';
import { prisma } from './prisma.js';

export const auth = betterAuth({
  database: prismaAdapter(prisma, {
    provider: 'postgresql',
  }),

  emailAndPassword: {
    enabled: true,
    sendResetPassword: async ({ user, url, token }, request) => {
      await sendForgotPasswordEmail(user.name, user.email, url);
    },
  },

  plugins: [
    openAPI(),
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
    bearer() as BetterAuthPlugin,
  ],
});
