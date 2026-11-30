import type { ReactElement, ReactNode } from 'react';
import { Tooltip } from 'antd';
import type { Holiday } from '@/types/api';
import { getCountryName, getHolidayTypeLabel } from '@/lib/holiday-countries';

interface HolidayHoverContentProps {
  holidays: Holiday[];
  countryCode?: string | null;
}

function HolidayHoverContent({
  holidays,
  countryCode,
}: HolidayHoverContentProps): ReactElement {
  const countryName = countryCode ? getCountryName(countryCode) : null;

  return (
    <div className="min-w-[160px] max-w-[240px] text-[#1d1d1f]">
      {countryName ? (
        <div className="mb-1.5 border-b border-black/8 pb-1 text-[11px] font-normal text-[#86868b]">
          {countryCode} {countryName}
        </div>
      ) : null}
      <ul className="m-0 list-none space-y-1.5 p-0">
        {holidays.map((item) => (
          <li key={item.id} className="leading-snug">
            <div className="text-[13px] font-medium text-[#1d1d1f]">{item.name}</div>
            <div className="text-[11px] font-normal text-[#86868b]">{getHolidayTypeLabel(item.type)}</div>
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
          backgroundColor: 'rgba(255, 255, 255, 0.92)',
          color: '#1d1d1f',
          boxShadow: '0 8px 24px rgba(0, 0, 0, 0.08)',
          border: '0.5px solid rgba(0, 0, 0, 0.08)',
          borderRadius: 8,
          backdropFilter: 'blur(16px)',
        },
      }}
    >
      <span className={className ?? 'inline-block max-w-full cursor-default'}>{children}</span>
    </Tooltip>
  );
}
