import { auth } from '../src/lib/auth.js';
import { prisma } from '../src/lib/prisma.js';

const { user: root } = await auth.api.signUpEmail({
  body: {
    email: 'root@cartova.dev',
    password: 'password123',
    name: 'Root',
  },
});

const org = await prisma.organization.create({
  data: {
    name: 'Cartova',
    slug: 'cartova',
  },
});

await auth.api.addMember({
  body: {
    userId: root.id,
    organizationId: org.id,
    role: 'admin',
  },
});

if (!org) {
  throw new Error('Failed to create organization');
}

const users = [
  {
    name: 'Seif',
    email: 'seif@cartova.dev',
    password: 'password123',
  },
  {
    name: 'Sherbiny',
    email: 'sherbiny@cartova.dev',
    password: 'password123',
  },
  {
    name: 'Elgoker',
    email: 'elgoker@cartova.dev',
    password: 'password123',
  },
  {
    name: 'Yasser',
    email: 'yasser@cartova.dev',
    password: 'password123',
  },
  {
    name: 'Shorouk',
    email: 'shorouk@cartova.dev',
    password: 'password123',
  },
  {
    name: 'Shahd',
    email: 'shahd@cartova.dev',
    password: 'password123',
  },
  {
    name: 'Enab',
    email: 'enab@cartova.dev',
    password: 'password123',
  },
  {
    name: 'Tawfik',
    email: 'tawfik@cartova.dev',
    password: 'password123',
  },
  {
    name: 'Fouad',
    email: 'fouad@cartova.dev',
    password: 'password123',
  },
  {
    name: 'Fahmy',
    email: 'fahmy@cartova.dev',
    password: 'password123',
  },
  {
    name: 'Madda7',
    email: 'madda7@cartova.dev',
    password: 'password123',
  },
];

for (const userData of users) {
  const { user } = await auth.api.signUpEmail({
    body: {
      email: userData.email,
      password: userData.password,
      name: userData.name,
    },
  });

  if (!user) {
    throw new Error('Failed to create user');
  }

  await auth.api.addMember({
    body: {
      userId: user.id,
      organizationId: org.id,
      role: 'admin',
    },
  });
}

console.log('Seed devpleted');
