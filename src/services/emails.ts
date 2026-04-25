import type { OrganizationInvitationEmailProps } from '../emails/organizationInvitation.js';
import env from '../env.js';
import { resend } from '../lib/resend.js';

export const sendForgotPasswordEmail = async (username: string, userEmail: string, resetUrl: string) => {
  const { default: ForgotPasswordEmail } = await import('../emails/forgotPassword.js');
  await resend.emails.send({
    from: env.SENDER_EMAIL_ADDRESS,
    to: userEmail,
    subject: 'Reset Your Password',
    react: ForgotPasswordEmail({ username, userEmail, resetUrl }),
  });
};

export const sendOrganizationInvitationEmail = async (data: OrganizationInvitationEmailProps) => {
  const { default: OrganizationInvitationEmail } = await import('../emails/organizationInvitation.js');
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
