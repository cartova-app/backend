# React Email + Resend

> Building beautiful transactional emails with React components.

## Overview

Cartova uses [React Email](https://react.email) for building email templates and [Resend](https://resend.com) for sending them. This combination allows us to create maintainable, beautiful emails using familiar React patterns.

## Why React Email?

### Philosophy: Emails as Components

Traditional email development is painful:

| Traditional Approach | React Email |
|---------------------|-------------|
| Inline styles everywhere | Component-based styling |
| Table-based layouts | Semantic components |
| No reusability | Composable components |
| Hard to preview | Built-in preview server |
| Cross-client issues | Handled automatically |

### Benefits

1. **Developer Experience**: Use React, TypeScript, and modern tooling
2. **Maintainability**: Components, not copy-paste HTML
3. **Cross-Client Compatibility**: Renders correctly in Gmail, Outlook, Apple Mail
4. **Type Safety**: Props are typed, errors caught at compile time
5. **Preview During Development**: See emails before sending

## Implementation in Cartova

### Email Templates

#### Forgot Password Email

```tsx
// src/emails/forgotPassword.tsx
import {
  Body,
  Button,
  Container,
  Head,
  Heading,
  Html,
  Preview,
  Section,
  Tailwind,
  Text,
} from '@react-email/components';
import * as React from 'react';

interface ForgotPasswordEmailProps {
  username: string;
  userEmail: string;
  resetUrl: string;
}

const ForgotPasswordEmail = (props: ForgotPasswordEmailProps) => {
  const { username, userEmail, resetUrl } = props;

  return (
    <Html lang="en" dir="ltr">
      <Tailwind>
        <Head />
        <Preview>Reset your password - Action required</Preview>
        <Body className="bg-gray-100 font-sans py-[40px]">
          <Container className="bg-white rounded-[8px] shadow-sm max-w-[580px] mx-auto p-[40px]">
            
            {/* Header */}
            <Section className="text-center mb-[32px]">
              <Heading className="text-[28px] font-bold text-gray-900 m-0 mb-[8px]">
                Reset Your Password
              </Heading>
              <Text className="text-[16px] text-gray-600 m-0">
                We received a request to reset your password
              </Text>
            </Section>

            {/* Main Content */}
            <Section className="mb-[32px]">
              <Text className="text-[16px] text-gray-700 leading-[24px] mb-[16px]">
                Hi {username},
              </Text>
              <Text className="text-[16px] text-gray-700 leading-[24px] mb-[16px]">
                Someone requested a password reset for your account 
                associated with <strong>{userEmail}</strong>.
              </Text>
              <Text className="text-[16px] text-gray-700 leading-[24px] mb-[24px]">
                If this was you, click the button below. If you didn't 
                make this request, you can safely ignore this email.
              </Text>
            </Section>

            {/* Reset Button */}
            <Section className="text-center mb-[32px]">
              <Button
                href={resetUrl}
                className="bg-blue-600 text-white px-[32px] py-[16px] rounded-[8px] text-[16px] font-semibold no-underline"
              >
                Reset Password
              </Button>
            </Section>

            {/* Security Notice */}
            <Section className="bg-gray-50 rounded-[8px] p-[24px] mb-[32px]">
              <Text className="text-[14px] text-gray-600 m-0 mb-[12px]">
                <strong>Security Notice:</strong>
              </Text>
              <Text className="text-[14px] text-gray-600 m-0 mb-[8px]">
                • This link will expire in 1 hour
              </Text>
              <Text className="text-[14px] text-gray-600 m-0 mb-[8px]">
                • If you didn't request this, contact support
              </Text>
              <Text className="text-[14px] text-gray-600 m-0">
                • Never share this link with anyone
              </Text>
            </Section>

            {/* Alternative Link */}
            <Section className="mb-[32px]">
              <Text className="text-[14px] text-gray-600 mb-[8px]">
                If the button doesn't work, copy this link:
              </Text>
              <Text className="text-[14px] text-blue-600 break-all">
                {resetUrl}
              </Text>
            </Section>

            {/* Footer */}
            <Section className="border-t border-gray-200 pt-[24px]">
              <Text className="text-[12px] text-gray-500 m-0">
                This email was sent to {userEmail}
              </Text>
              <Text className="text-[12px] text-gray-500 m-0">
                © 2024 Cartova. All rights reserved.
              </Text>
            </Section>
          </Container>
        </Body>
      </Tailwind>
    </Html>
  );
};

export default ForgotPasswordEmail;
```

#### Organization Invitation Email

```tsx
// src/emails/organizationInvitation.tsx
import {
  Body,
  Button,
  Container,
  Head,
  Heading,
  Html,
  Preview,
  Section,
  Tailwind,
  Text,
} from '@react-email/components';
import * as React from 'react';

interface OrganizationInvitationEmailProps {
  email: string;
  invitedByUsername: string;
  invitedByEmail: string;
  teamName: string;
  inviteLink: string;
}

const OrganizationInvitationEmail = (props: OrganizationInvitationEmailProps) => {
  const { email, invitedByUsername, invitedByEmail, teamName, inviteLink } = props;

  return (
    <Html lang="en" dir="ltr">
      <Tailwind>
        <Head />
        <Preview>You've been invited to join {teamName}</Preview>
        <Body className="bg-gray-100 font-sans py-[40px]">
          <Container className="bg-white rounded-[8px] shadow-sm max-w-[580px] mx-auto p-[40px]">
            
            <Section className="text-center mb-[32px]">
              <Heading className="text-[28px] font-bold text-gray-900 m-0">
                You're Invited! 🎉
              </Heading>
            </Section>

            <Section className="mb-[32px]">
              <Text className="text-[16px] text-gray-700 leading-[24px]">
                <strong>{invitedByUsername}</strong> ({invitedByEmail}) has 
                invited you to join <strong>{teamName}</strong> on Cartova.
              </Text>
            </Section>

            <Section className="text-center mb-[32px]">
              <Button
                href={inviteLink}
                className="bg-blue-600 text-white px-[32px] py-[16px] rounded-[8px] text-[16px] font-semibold no-underline"
              >
                Accept Invitation
              </Button>
            </Section>

            <Section className="border-t border-gray-200 pt-[24px]">
              <Text className="text-[12px] text-gray-500 m-0">
                This invitation was sent to {email}
              </Text>
            </Section>
          </Container>
        </Body>
      </Tailwind>
    </Html>
  );
};

export default OrganizationInvitationEmail;
```

### Email Service

```typescript
// src/services/emails.ts
import { render } from '@react-email/components';
import { resend } from '../lib/resend';
import env from '../env';
import ForgotPasswordEmail from '../emails/forgotPassword';
import OrganizationInvitationEmail from '../emails/organizationInvitation';

export async function sendForgotPasswordEmail(
  username: string,
  userEmail: string,
  resetUrl: string
) {
  const html = await render(
    ForgotPasswordEmail({ username, userEmail, resetUrl })
  );

  await resend.emails.send({
    from: env.SENDER_EMAIL_ADDRESS,
    to: userEmail,
    subject: 'Reset Your Password',
    html,
  });
}

export async function sendOrganizationInvitationEmail(data: {
  email: string;
  invitedByUsername: string;
  invitedByEmail: string;
  teamName: string;
  inviteLink: string;
}) {
  const html = await render(OrganizationInvitationEmail(data));

  await resend.emails.send({
    from: env.SENDER_EMAIL_ADDRESS,
    to: data.email,
    subject: `You've been invited to join ${data.teamName}`,
    html,
  });
}
```

### Resend Client Setup

```typescript
// src/lib/resend.ts
import { Resend } from 'resend';
import env from '../env';

export const resend = new Resend(env.RESEND_API_KEY);
```

## Why Resend?

### Philosophy: Developer-First Email API

Resend is built specifically for developers:

| Feature | Description |
|---------|-------------|
| **Simple API** | Just `resend.emails.send()` |
| **React Email Integration** | Created by the same team |
| **TypeScript SDK** | Full type safety |
| **Deliverability** | High inbox placement rates |
| **Dashboard** | Email analytics and debugging |
| **Batch Sending** | Send multiple emails in one call |

### Configuration

```typescript
// src/env.ts
RESEND_API_KEY: z.string().startsWith('re_').length(36),
SENDER_EMAIL_ADDRESS: z.email().endsWith('@cartova.dev'),
```

**Requirements:**
- Valid Resend API key (starts with `re_`)
- Verified sender domain on Resend dashboard

## React Email Components

### Available Components

| Component | Purpose |
|-----------|---------|
| `<Html>` | Root element |
| `<Head>` | Meta tags, fonts |
| `<Preview>` | Inbox preview text |
| `<Body>` | Email body container |
| `<Container>` | Centered content wrapper |
| `<Section>` | Content section |
| `<Row>` / `<Column>` | Layout grid |
| `<Button>` | CTA buttons |
| `<Link>` | Hyperlinks |
| `<Text>` | Paragraphs |
| `<Heading>` | Headers (h1-h6) |
| `<Img>` | Images |
| `<Hr>` | Horizontal rule |
| `<Tailwind>` | Tailwind CSS support |

### Tailwind in Emails

React Email supports Tailwind out of the box:

```tsx
<Tailwind>
  <Button className="bg-blue-600 text-white px-[32px] py-[16px] rounded-[8px]">
    Click Me
  </Button>
</Tailwind>
```

**Note:** Use bracket notation for values (`[32px]`) since email clients don't support calc() or rem units.

## Integration with Better Auth

Emails integrate seamlessly with Better Auth:

```typescript
// src/lib/auth.ts
emailAndPassword: {
  enabled: true,
  sendResetPassword: async ({ user, url }) => {
    await sendForgotPasswordEmail(user.name, user.email, url);
  },
},

plugins: [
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
```

## Best Practices

### 1. Use Preview Text

```tsx
<Preview>Reset your password - Action required</Preview>
```

This shows in the inbox preview, improving open rates.

### 2. Always Provide Fallback Links

```tsx
<Text className="text-[14px] text-gray-600">
  If the button doesn't work, copy this link:
</Text>
<Text className="text-[14px] text-blue-600 break-all">
  {resetUrl}
</Text>
```

### 3. Include Unsubscribe Options

For marketing emails, always include:

```tsx
<Section className="text-center">
  <Link href={unsubscribeUrl} className="text-[12px] text-gray-500">
    Unsubscribe from these emails
  </Link>
</Section>
```

### 4. Test Across Clients

Preview emails in multiple clients:
- Gmail (web and app)
- Outlook (web and desktop)
- Apple Mail
- Yahoo Mail

### 5. Keep Emails Focused

- One primary CTA per email
- Clear, concise copy
- Mobile-responsive design

## Development Workflow

### Preview Emails Locally

```bash
# Install React Email CLI (optional)
npx create-email@latest

# Start preview server
npx email dev

# Access at http://localhost:3000
```

### Render to HTML

```typescript
import { render } from '@react-email/components';

const html = await render(ForgotPasswordEmail({ ... }));
console.log(html); // Full HTML string
```

## Resources

- [React Email Documentation](https://react.email)
- [React Email Components](https://react.email/docs/components/html)
- [Resend Documentation](https://resend.com/docs)
- [Resend Node.js SDK](https://resend.com/docs/sdks/node)

---

*Continue to [Implementation Details](../implementation/project-structure.md) for codebase organization.*
