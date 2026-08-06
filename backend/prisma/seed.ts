import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

const DEFAULT_CHECKLIST_TAGS: Array<{ name: string; sort: number }> = [
  { name: '报价单自查', sort: 1 },
  { name: '商务邮件自查', sort: 2 },
  { name: 'PI自查', sort: 3 },
  { name: 'PPT制作自查', sort: 4 },
];

async function main(): Promise<void> {
  for (const item of DEFAULT_CHECKLIST_TAGS) {
    const existing = await prisma.tag.findFirst({
      where: { name: item.name, type: 'checklist' },
    });

    if (existing) {
      continue;
    }

    await prisma.tag.create({
      data: {
        name: item.name,
        type: 'checklist',
        sort: item.sort,
      },
    });
  }
}

main()
  .then(async () => {
    await prisma.$disconnect();
  })
  .catch(async (error: unknown) => {
    console.error(error);
    await prisma.$disconnect();
    process.exit(1);
  });
