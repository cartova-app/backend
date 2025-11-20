import ForgotPasswordEmail from '../emails/forgotPassword.js';
import type { OrganizationInvitationEmailProps } from '../emails/organizationInvitation.js';
import OrganizationInvitationEmail from '../emails/organizationInvitation.js';
import env from '../env.js';
import { resend } from '../lib/resend.js';

export const sendForgotPasswordEmail = async (username: string, userEmail: string, resetUrl: string) => {
  await resend.emails.send({
    from: env.SENDER_EMAIL_ADDRESS,
    to: userEmail,
    subject: 'Reset Your Password',
    react: ForgotPasswordEmail({ username, userEmail, resetUrl }),
  });
};

export const sendOrganizationInvitationEmail = async (data: OrganizationInvitationEmailProps) => {
  await resend.emails.send({
    from: env.SENDER_EMAIL_ADDRESS,
    to: data.email,
    subject: "You've been invited to join our organization",
    react: OrganizationInvitationEmail({
      email: data.email,
      invitedByEmail: data.invitedByEmail,
      invitedByUsername: data.invitedByUsername,
      inviteLink: data.inviteLink,
      teamName: data.teamName,
    }),
  });
};
