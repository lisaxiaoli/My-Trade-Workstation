import { useCallback, useMemo, useState } from 'react';
import {
  formatConvertNumber,
  parseConvertInput,
} from '@/lib/unit-convert';

export interface UseUnitPairResult {
  leftText: string;
  rightText: string;
  parsed: number | null;
  source: 'left' | 'right' | null;
  setLeftText: (raw: string) => void;
  setRightText: (raw: string) => void;
  clear: () => void;
}

export function useUnitPair(
  leftToRight: (value: number) => number,
  rightToLeft: (value: number) => number,
): UseUnitPairResult {
  const [source, setSource] = useState<'left' | 'right' | null>(null);
  const [sourceText, setSourceText] = useState('');

  const parsed = useMemo(
    () => parseConvertInput(sourceText),
    [sourceText],
  );

  const { leftText, rightText } = useMemo((): {
    leftText: string;
    rightText: string;
  } => {
    if (source === null) {
      return { leftText: '', rightText: '' };
    }
    if (source === 'left') {
      return {
        leftText: sourceText,
        rightText:
          parsed === null ? '' : formatConvertNumber(leftToRight(parsed)),
      };
    }
    return {
      leftText:
        parsed === null ? '' : formatConvertNumber(rightToLeft(parsed)),
      rightText: sourceText,
    };
  }, [leftToRight, parsed, rightToLeft, source, sourceText]);

  const setLeftText = useCallback((raw: string): void => {
    setSource('left');
    setSourceText(raw);
  }, []);

  const setRightText = useCallback((raw: string): void => {
    setSource('right');
    setSourceText(raw);
  }, []);

  const clear = useCallback((): void => {
    setSource(null);
    setSourceText('');
  }, []);

  return {
    leftText,
    rightText,
    parsed,
    source,
    setLeftText,
    setRightText,
    clear,
  };
}
