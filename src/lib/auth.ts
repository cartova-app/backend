import { type BetterAuthPlugin, betterAuth } from 'better-auth';
import { prismaAdapter } from 'better-auth/adapters/prisma';
import { bearer, openAPI, organization } from 'better-auth/plugins';
import { sendForgotPasswordEmail } from '../services/emails.js';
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

  plugins: [openAPI(), organization(), bearer() as BetterAuthPlugin],
});
