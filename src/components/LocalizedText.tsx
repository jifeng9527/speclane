'use client';

import { useLocale } from '@/lib/i18n';

interface LocalizedTextProps {
  en: string;
  zh: string;
}

export function LocalizedText({ en, zh }: LocalizedTextProps) {
  const { locale } = useLocale();
  return <>{locale === 'zh' ? zh : en}</>;
}

export function ChinesePresetNote() {
  const { locale } = useLocale();
  if (locale !== 'zh') return null;
  return (
    <p className="rounded-lg border border-cyan-500/20 bg-cyan-500/5 px-3 py-1.5 text-xs text-cyan-200/90">
      提示：上方交互式计算器、选项与诊断结果已切换为中文；下方预设场景的工程笔记保留英文原文。
    </p>
  );
}
