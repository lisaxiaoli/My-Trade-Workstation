import type { ReactElement, ReactNode } from 'react';
import { Tooltip } from 'antd';
import type { Holiday } from '@/types/api';
import { getCountryName } from '@/lib/holiday-countries';

const TYPE_LABEL: Record<string, string> = {
  public: '法定公休',
  bank: '银行假',
  school: '学校假',
  optional: '可选节日',
  observance: '纪念日',
};

export function getHolidayTypeLabel(type: string): string {
  return TYPE_LABEL[type] ?? type;
}

interface HolidayHoverContentProps {
  holidays: Holiday[];
  countryCode?: string | null;
}

export function HolidayHoverContent({
  holidays,
  countryCode,
}: HolidayHoverContentProps): ReactElement {
  const countryName = countryCode ? getCountryName(countryCode) : null;

  return (
    <div className="min-w-[160px] max-w-[240px] text-slate-700">
      {countryName ? (
        <div className="mb-1.5 border-b border-slate-200/80 pb-1 text-xs text-slate-500">
          {countryCode} {countryName}
        </div>
      ) : null}
      <ul className="m-0 list-none space-y-1.5 p-0">
        {holidays.map((item) => (
          <li key={item.id} className="leading-snug">
            <div className="text-sm font-medium text-slate-800">{item.name}</div>
            <div className="text-xs text-slate-500">{getHolidayTypeLabel(item.type)}</div>
          </li>
        ))}
      </ul>
    </div>
  );
}

interface HolidayHoverTipProps {
  holidays: Holiday[];
  countryCode?: string | null;
  children: ReactNode;
  className?: string;
}

/** 节日悬停详情：短名扫读，浮层看全称与类型 */
export function HolidayHoverTip({
  holidays,
  countryCode,
  children,
  className,
}: HolidayHoverTipProps): ReactElement {
  if (holidays.length === 0) {
    return <>{children}</>;
  }

  return (
    <Tooltip
      title={<HolidayHoverContent holidays={holidays} countryCode={countryCode} />}
      placement="top"
      mouseEnterDelay={0.15}
      destroyTooltipOnHide
      classNames={{ root: 'holiday-hover-tooltip' }}
      styles={{
        body: {
          backgroundColor: 'rgba(255, 255, 255, 0.7)',
          color: '#334155',
          boxShadow: '0 4px 16px rgba(15, 23, 42, 0.1)',
          border: '1px solid rgba(15, 23, 42, 0.06)',
          backdropFilter: 'blur(6px)',
        },
      }}
    >
      <span className={className ?? 'inline-block max-w-full cursor-default'}>{children}</span>
    </Tooltip>
  );
}
