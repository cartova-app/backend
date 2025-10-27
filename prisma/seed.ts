import { prisma } from '../src/lib/prisma.js';

const org = await prisma.organization.create({
  data: {
    name: 'Cartova',
  },
});

const users = [
  {
    name: 'Seif',
    email: 'seif@cartova.com',
    password: 'password123',
  },
  {
    name: 'Sherbiny',
    email: 'sherbiny@cartova.com',
    password: 'password123',
  },
  {
    name: 'Elgoker',
    email: 'elgoker@cartova.com',
    password: 'password123',
  },
  {
    name: 'Yasser',
    email: 'yasser@cartova.com',
    password: 'password123',
  },
  {
    name: 'Shorouk',
    email: 'shorouk@cartova.com',
    password: 'password123',
  },
  {
    name: 'Shahd',
    email: 'shahd@cartova.com',
    password: 'password123',
  },
  {
    name: 'Enab',
    email: 'enab@cartova.com',
    password: 'password123',
  },
  {
    name: 'Tawfik',
    email: 'tawfik@cartova.com',
    password: 'password123',
  },
  {
    name: 'Fouad',
    email: 'fouad@cartova.com',
    password: 'password123',
  },
  {
    name: 'Fahmy',
    email: 'fahmy@cartova.com',
    password: 'password123',
  },
  {
    name: 'Madda7',
    email: 'madda7@cartova.com',
    password: 'password123',
  },
];

for (const userData of users) {
  await prisma.user.create({
    data: {
      ...userData,
      memberships: {
        create: {
          organizationId: org.id,
          role: 'ADMIN',
        },
      },
    },
  });
}

console.log('Seed completed');
