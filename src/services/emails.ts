import ForgotPasswordEmail from '../emails/forgotPassword.js';
import { resend } from '../lib/resend.js';

export const sendForgotPasswordEmail = async (username: string, userEmail: string, resetUrl: string) => {
  await resend.emails.send({
    from: 'no-reply@cartova.dev',
    to: userEmail,
    subject: 'Reset Your Password',
    react: ForgotPasswordEmail({ username, userEmail, resetUrl }),
  });
};
