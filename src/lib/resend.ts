import { Resend } from 'resend';
import env from '../env.js';

const resendApiKey = env.RESEND_API_KEY;

export const resend = new Resend(resendApiKey);
