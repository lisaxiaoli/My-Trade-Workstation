import { useMemo, useState, type ReactElement } from 'react';
import { Button, Popconfirm, Typography } from 'antd';
import {
  DeleteOutlined,
  DownOutlined,
  EditOutlined,
  MinusCircleOutlined,
  StarFilled,
  StarOutlined,
  UpOutlined,
} from '@ant-design/icons';
import type { ChecklistGroup } from '@/hooks/use-checklist';
import type { Checklist, ChecklistCheckPoint } from '@/types/api';

const PREVIEW_POINT_LIMIT = 8;

const ACCENT_BY_TAG: Record<string, string> = {
  blue: '#3b82f6',
  green: '#22c55e',
  orange: '#f97316',
  purple: '#a855f7',
  cyan: '#06b6d4',
  magenta: '#ec4899',
  gold: '#eab308',
  lime: '#84cc16',
};

const STAR_COLOR = '#eab308';

interface VisiblePoint {
  index: number;
  point: ChecklistCheckPoint;
}

interface VisibleField {
  item: Checklist;
  points: VisiblePoint[];
}

interface ChecklistModuleCardProps {
  group: ChecklistGroup;
  tagColor: string;
  onEdit: (group: ChecklistGroup) => void;
  onDeleteModule: (moduleName: string, tagId: string) => void;
  onDeleteField: (id: string) => void;
  onDeleteCheckPoint: (id: string, index: number) => void;
  onToggleImportant: (id: string, index: number) => void;
}

function buildVisibleFields(
  items: Checklist[],
  expanded: boolean,
): { fields: VisibleField[]; totalPoints: number } {
  const totalPoints = items.reduce((sum, item) => sum + item.checkPoints.length, 0);

  if (expanded || totalPoints <= PREVIEW_POINT_LIMIT) {
    return {
      totalPoints,
      fields: items.map((item) => ({
        item,
        points: item.checkPoints.map((point, index) => ({ index, point })),
      })),
    };
  }

  let remaining = PREVIEW_POINT_LIMIT;
  const fields: VisibleField[] = [];

  for (const item of items) {
    if (remaining <= 0) {
      break;
    }
    const take = Math.min(item.checkPoints.length, remaining);
    fields.push({
      item,
      points: item.checkPoints.slice(0, take).map((point, index) => ({ index, point })),
    });
    remaining -= take;
  }

  return { fields, totalPoints };
}

export function ChecklistModuleCard({
  group,
  tagColor,
  onEdit,
  onDeleteModule,
  onDeleteField,
  onDeleteCheckPoint,
  onToggleImportant,
}: ChecklistModuleCardProps): ReactElement {
  const [expanded, setExpanded] = useState(false);

  const { fields, totalPoints } = useMemo(
    () => buildVisibleFields(group.items, expanded),
    [group.items, expanded],
  );

  const canToggle = totalPoints > PREVIEW_POINT_LIMIT;
  const accent = ACCENT_BY_TAG[tagColor] ?? '#3b82f6';
  const fieldCount = group.items.length;

  return (
    <article
      className={`checklist-flashcard group relative flex h-full flex-col overflow-hidden rounded-2xl border border-slate-200/90 bg-white transition-all duration-300 ease-out hover:-translate-y-1 ${
        expanded ? 'checklist-flashcard--expanded' : ''
      }`}
      style={{ ['--card-accent' as string]: accent }}
    >
      <div
        className="h-1.5 w-full shrink-0"
        style={{ background: `linear-gradient(90deg, ${accent}, ${accent}99)` }}
      />

      <header className="flex items-start justify-between gap-3 border-b border-slate-100 px-5 pb-3 pt-4">
        <div className="min-w-0 flex-1">
          <Typography.Title
            level={5}
            className="!mb-1 !truncate !text-[17px] !leading-snug !text-slate-800"
            title={group.moduleName}
          >
            {group.moduleName}
          </Typography.Title>
          <div className="flex flex-wrap items-center gap-2">
            <span
              className="inline-flex items-center rounded-md px-2 py-0.5 text-xs font-medium"
              style={{
                color: accent,
                backgroundColor: `${accent}18`,
              }}
            >
              {group.tag.name}
            </span>
            <span className="text-xs text-slate-400">
              {fieldCount} 个字段 · {totalPoints} 条要点
            </span>
          </div>
        </div>

        <div className="flex shrink-0 items-center gap-0.5 opacity-70 transition-opacity group-hover:opacity-100">
          <Button
            type="text"
            size="small"
            icon={<EditOutlined />}
            onClick={() => onEdit(group)}
            aria-label="编辑"
          />
          <Popconfirm
            title="删除整个模块？"
            description="将删除该模块下的全部字段与检查要点"
            okText="删除"
            cancelText="取消"
            okButtonProps={{ danger: true }}
            onConfirm={() => void onDeleteModule(group.moduleName, group.tagId)}
          >
            <Button type="text" danger size="small" icon={<DeleteOutlined />} aria-label="删除" />
          </Popconfirm>
        </div>
      </header>

      <div
        className={`flex flex-1 flex-col gap-3.5 px-5 py-4 ${
          expanded ? '' : 'min-h-[280px]'
        }`}
      >
        {fields.map(({ item, points }) => (
          <section key={item.id} className="flex flex-col gap-2">
            <div className="flex items-center justify-between gap-2">
              <div className="flex min-w-0 items-center gap-2">
                <span
                  className="h-2 w-2 shrink-0 rounded-full"
                  style={{ backgroundColor: accent }}
                />
                <Typography.Text
                  strong
                  className="!truncate !text-[13px] !text-slate-700"
                  title={item.fieldName}
                >
                  {item.fieldName}
                </Typography.Text>
              </div>
              <Popconfirm
                title="删除该字段？"
                description="将删除字段及其全部检查要点"
                okText="删除"
                cancelText="取消"
                okButtonProps={{ danger: true }}
                onConfirm={() => void onDeleteField(item.id)}
              >
                <Button
                  type="text"
                  danger
                  size="small"
                  className="opacity-0 transition-opacity group-hover:opacity-100"
                  icon={<DeleteOutlined />}
                />
              </Popconfirm>
            </div>
            <ul className="m-0 list-none space-y-1.5 p-0 pl-4">
              {points.map(({ index, point }) => (
                <li
                  key={`${item.id}-${index}`}
                  className={`group/point flex items-start gap-2 rounded-md px-1.5 py-1 text-[13px] leading-relaxed transition-colors ${
                    point.important
                      ? 'text-slate-700'
                      : 'text-slate-600 hover:bg-slate-50'
                  }`}
                  style={
                    point.important
                      ? { backgroundColor: `${accent}14` }
                      : undefined
                  }
                >
                  <button
                    type="button"
                    className={`relative mt-0.5 flex h-4 w-4 shrink-0 items-center justify-center rounded transition-colors ${
                      point.important
                        ? 'text-amber-500 hover:bg-amber-50'
                        : 'text-slate-300 hover:bg-slate-100 hover:text-amber-400'
                    }`}
                    style={point.important ? { color: STAR_COLOR } : undefined}
                    title={point.important ? '取消重要' : '标为重要'}
                    aria-label={point.important ? '取消重要' : '标为重要'}
                    onClick={() => onToggleImportant(item.id, index)}
                  >
                    {point.important ? (
                      <StarFilled className="text-[12px]" />
                    ) : (
                      <>
                        <span className="absolute left-1/2 top-1/2 h-1 w-1 -translate-x-1/2 -translate-y-1/2 rounded-full bg-slate-300 transition-opacity group-hover/point:opacity-0" />
                        <StarOutlined className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 text-[12px] opacity-0 transition-opacity group-hover/point:opacity-100" />
                      </>
                    )}
                  </button>
                  <span className="flex-1 break-words">{point.text}</span>
                  <Popconfirm
                    title="删除该检查要点？"
                    description={
                      item.checkPoints.length === 1
                        ? '这是最后一条要点，删除后字段也会被移除'
                        : undefined
                    }
                    okText="删除"
                    cancelText="取消"
                    okButtonProps={{ danger: true }}
                    onConfirm={() => void onDeleteCheckPoint(item.id, index)}
                  >
                    <Button
                      type="text"
                      danger
                      size="small"
                      className="opacity-0 transition-opacity group-hover/point:opacity-100"
                      icon={<MinusCircleOutlined />}
                      aria-label="删除要点"
                    />
                  </Popconfirm>
                </li>
              ))}
            </ul>
          </section>
        ))}
      </div>

      {canToggle ? (
        <footer className="mt-auto border-t border-slate-100 px-5 py-2.5">
          <button
            type="button"
            className="flex w-full items-center justify-center gap-1.5 rounded-lg py-1.5 text-sm text-slate-500 transition-colors hover:bg-slate-50 hover:text-slate-700"
            onClick={() => setExpanded((prev) => !prev)}
          >
            {expanded ? <UpOutlined /> : <DownOutlined />}
            <span>
              {expanded
                ? '收起卡片'
                : `展开全部（还有 ${totalPoints - PREVIEW_POINT_LIMIT} 条）`}
            </span>
          </button>
        </footer>
      ) : (
        <div className="mt-auto h-3" />
      )}
    </article>
  );
}
