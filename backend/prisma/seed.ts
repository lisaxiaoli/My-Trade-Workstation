import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

const DEFAULT_CHECKLIST_TAGS: Array<{ name: string; sort: number }> = [
  { name: '报价单自查', sort: 1 },
  { name: '商务邮件自查', sort: 2 },
  { name: 'PI自查', sort: 3 },
  { name: 'PPT制作自查', sort: 4 },
];

/** 提示词分类默认马卡龙色 */
const DEFAULT_PROMPT_TEMPLATE_TAGS: Array<{
  name: string;
  sort: number;
  color: string;
}> = [
  { name: '询盘回复', sort: 1, color: '#A8D8EA' },
  { name: '开发信', sort: 2, color: '#B8E0D2' },
  { name: '报价分析', sort: 3, color: '#FFCCB6' },
  { name: '合规审查', sort: 4, color: '#D4C1EC' },
];

async function ensureChecklistTags(): Promise<void> {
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

async function ensurePromptTemplateTags(): Promise<void> {
  for (const item of DEFAULT_PROMPT_TEMPLATE_TAGS) {
    const existing = await prisma.tag.findFirst({
      where: { name: item.name, type: 'prompt-template' },
    });

    if (existing) {
      if (existing.color !== item.color) {
        await prisma.tag.update({
          where: { id: existing.id },
          data: { color: item.color, sort: item.sort },
        });
      }
      continue;
    }

    await prisma.tag.create({
      data: {
        name: item.name,
        type: 'prompt-template',
        color: item.color,
        sort: item.sort,
      },
    });
  }
}

async function main(): Promise<void> {
  await ensureChecklistTags();
  await ensurePromptTemplateTags();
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
