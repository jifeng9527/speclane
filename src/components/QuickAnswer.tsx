'use client';

import type { ThunderboltEvaluation } from '@/lib/thunderbolt/engine';
import type { compareHomelabRigs } from '@/lib/homelab/engine';
import { localizeTbDiagnostic, useLocale } from '@/lib/i18n';

function Answer({ title, detail }: { title: string; detail: string }) {
  return <section data-answer className="rounded-xl border border-cyan-400/25 bg-cyan-400/5 px-5 py-4">
    <h2 className="break-words text-lg font-semibold text-cyan-100">{title}</h2>
    <p className="mt-1 text-sm leading-relaxed text-slate-300">{detail}</p>
  </section>;
}

export function DisplayAnswer({ result: r }: { result: ThunderboltEvaluation }) {
  const { locale } = useLocale();
  const zh = locale === 'zh';
  const issue = r.diagnostics.find(d => d.severity === r.status && r.status !== 'pass');
  const advice = issue && localizeTbDiagnostic(issue, r, locale);
  const dsc = r.displays.some(d => d.dscActive);
  const title = issue?.code === 'MACOS_MST_MIRROR'
    ? (zh ? '这款 MST 集线器在 Mac 上会镜像显示。请改用独立视频输出。' : 'This MST hub mirrors both screens on Mac. Use independent outputs.')
    : advice?.title ?? (zh ? '预计带宽足够，请核对显示器和扩展坞规格' : 'Fits the modeled limits. Check the dock and monitor specs.');
  const budget = r.dock.isDirectMultiPort ? '' : ' / ' + r.usableVideoGbps;
  return <Answer title={title} detail={[
    (zh ? '预计视频占用 ' : 'Estimated video demand: ') + r.totalEffectiveVideoGbps + budget + ' Gbps' + (dsc ? (zh ? '（含 DSC 压缩）' : ' with DSC') : '') + '.',
    advice?.detail ?? (zh ? '请核对每个接口的刷新率及 DSC 支持。' : 'Verify refresh rate and DSC support on each output before buying.')
  ].join(' ')} />;
}

export function CostAnswer({ cmp, currency, rate, compare = true }: {
  cmp: ReturnType<typeof compareHomelabRigs>; currency: string; rate: number; compare?: boolean;
}) {
  const zh = useLocale().locale === 'zh';
  const money = (v: number) => currency + v.toFixed(2);
  const rigs = compare ? [cmp.rigA, cmp.rigB] : [cmp.rigA];
  const title = !compare ? (zh ? '三年总成本 ' : 'Three-year estimate: ') + money(cmp.rigA.threeYearTco)
    : cmp.cheaperRigPsuUnsafe ? (zh ? '低成本方案的电源余量不足，调整电源后再比较' : 'The lower-cost build misses the PSU margin. Resize it before comparing.')
    : cmp.cheaper3Year === 'tie' ? (zh ? '两套方案三年成本相近' : 'Similar three-year costs')
    : (cmp.cheaper3Year === 'A' ? cmp.rigA : cmp.rigB).label +
      (zh ? ' 三年预计节省 ' : ' saves an estimated ') + money(cmp.threeYearSavings) + (zh ? '' : ' over three years');
  const detail = rigs.map(r => r.label + ' · ' + r.avgWallW + ' W · ' + money(r.threeYearTco)).join(' / ')
    + ' @ ' + currency + rate + '/kWh.'
    + (compare && cmp.capacityMismatchWarning ? (zh ? ' 可用容量有差异。' : ' Usable capacities differ.') : '')
    + (rigs.some(r => !r.psuAdequate) ? (zh ? ' 请核对电源余量。' : ' Check PSU headroom.') : '');
  return <Answer title={title} detail={detail} />;
}
