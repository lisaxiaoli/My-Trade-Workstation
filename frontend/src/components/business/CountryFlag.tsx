import type { CSSProperties, ReactElement } from 'react';
import * as Flags from 'country-flag-icons/react/3x2';
import { hasFlag } from 'country-flag-icons';

interface CountryFlagProps {
  code: string;
  className?: string;
  title?: string;
}

const FLAG_STYLE: CSSProperties = {
  width: '1.15em',
  height: 'auto',
  borderRadius: 2,
  boxShadow: '0 0 0 1px rgba(15, 23, 42, 0.08)',
  flexShrink: 0,
};

/** ISO 国家码 → SVG 国旗（3:2） */
export function CountryFlag({
  code,
  className,
  title,
}: CountryFlagProps): ReactElement | null {
  const countryCode = code.trim().toUpperCase();
  if (!hasFlag(countryCode)) {
    return null;
  }

  const FlagComponent = Flags[countryCode as keyof typeof Flags];
  if (!FlagComponent) {
    return null;
  }

  return (
    <FlagComponent
      title={title ?? countryCode}
      className={className}
      style={FLAG_STYLE}
    />
  );
}
