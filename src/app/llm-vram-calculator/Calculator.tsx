'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { SITE_CONFIG } from '@/config/site';
import { amazonLink } from '@/lib/amazon';
import { choices, estimate, Key, models, setup } from '@/lib/vram';
import { useLocale } from '@/lib/i18n';
import { CopyShareButton } from '@/components/CopyShareButton';

export function Calculator({ slug }: { slug: string }) {
  const [s, set] = useState(() => setup(slug));
  useEffect(() => { set(setup(slug, location.search)); }, [slug]);
  const zh = useLocale().locale === 'zh';
  const t = (en: string, cn: string) => zh ? cn : en;
  const r = estimate(s);
  const fmt = (v: number) => v.toFixed(2);
  const offer = SITE_CONFIG.enableAffiliateLinks && r.free < 0
    ? amazonLink(process.env.NEXT_PUBLIC_AMAZON_US_GPUS, r.tier) : null;
  const rows = [
    [t('Model weights','模型权重'),r.weights,'bg-violet-400'],
    [t('KV + state','缓存与状态'),r.cache,'bg-cyan-400'],
    [t('Runtime reserve','运行预留'),r.reserve,'bg-amber-300'],
  ] as const;
  const fields: Record<Key,string> = {
    model:t('Model','模型'), gpu:t('Available VRAM · GiB','可用显存 · GiB'),
    bits:t('Weight format','权重量化'), ctx:t('Tokens per session','每路上下文长度'),
    kv:t('KV precision','缓存精度'), streams:t('Parallel sessions','并发会话'),
    reserve:t('Runtime reserve · GiB','运行预留 · GiB'),
  };
  function label(k: Key, v: string) {
    if (k === 'model') return models.find(m => m.slug === v)!.name;
    if (k === 'bits') return ['Q4 · ~4.8 bpw','Q5 · ~5.7 bpw','Q6 · ~6.6 bpw','Q8 · ~8.5 bpw','FP16 / BF16'][choices.bits.indexOf(v)];
    if (k === 'kv') return v === '2' ? 'FP16 / BF16' : '8-bit';
    return v;
  }
  const contexts = choices.ctx.slice(1,6);
  return <div className="space-y-6">
    <div className="grid gap-5 lg:grid-cols-[0.9fr_1.1fr]">
      <section className="panel grid min-w-0 grid-cols-2 gap-4 p-5">
        {(Object.keys(fields) as Key[]).map(k => <label key={k} className={k === 'model' ? 'col-span-2' : 'min-w-0'}>
          <span className="label-ctrl">{fields[k]}</span>
          <select id={'ai-'+k} className="input-ctrl" value={s[k]} onChange={e => set({...s,[k]:e.target.value})}>
            {choices[k].map(v => <option key={v} value={v}>{label(k,v)}</option>)}
          </select>
        </label>)}
      </section>
      <section className="panel min-w-0 space-y-5 p-5 sm:p-6" aria-live="polite">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <span className="font-mono text-xs uppercase tracking-widest text-violet-300">{t('Estimated VRAM','预计显存')}</span>
          <CopyShareButton queryParams={s} basePath="/llm-vram-calculator" />
        </div>
        <div className="flex flex-wrap items-baseline gap-2">
          <strong id="ai-total" className="metric-val text-4xl text-white">{fmt(r.total)}</strong>
          <span className="text-slate-400">/ {s.gpu} GiB</span>
          <span className={r.free < 0 ? 'text-rose-300' : r.free < 1 ? 'text-amber-300' : 'text-emerald-300'}>
            {fmt(Math.abs(r.free))} GiB {r.free < 0 ? t('short','缺口') : t('left','剩余')}
          </span>
        </div>
        <div className="flex h-3 overflow-hidden rounded-full bg-slate-800">{rows.map(([k,v,c]) =>
          <div key={k} className={c} style={{width:100*v/Math.max(+s.gpu,r.total)+'%'}} />)}</div>
        <div className="space-y-2">{rows.map(([k,v,c]) => <div className="flex items-center gap-2 text-sm" key={k}>
          <span className={'h-2 w-2 rounded-full '+c}/>{k}<span className="metric-val ml-auto">{fmt(v)} GiB</span></div>)}</div>
        <p className="rounded-lg bg-slate-950/70 p-3 text-sm leading-relaxed text-slate-200">
          {r.free >= 1 ? t('Fits the estimate. Test your existing GPU before upgrading.', '估算可容纳。先用现有显卡实测，再决定是否升级。')
            : r.free >= 0 ? t('Tight fit. Allow more room for temporary allocations.', '余量较小，建议为临时分配多留显存。')
            : r.max >= 1024 ? t('Try a shorter context first.', '先尝试缩短上下文。') : t('Try a smaller model or lower weight precision.', '建议换小模型或降低权重精度。')}
          {' '}{t('Memory-only limit per session','单路显存理论上限')} ≈ {r.max.toLocaleString('en-US')} tokens.
          {' '}{t('First listed tier that fits','满足估算的最低候选档位')} {r.tier ?? '>192'} GiB.
        </p>
        {offer && <aside className="space-y-2 rounded-lg border border-slate-700 p-3 text-sm">
          <p>As an Amazon Associate I earn from qualifying purchases.</p>
          <a href={offer} rel="sponsored nofollow noopener" target="_blank" className="font-semibold text-cyan-300 underline">
            {t('View a GPU on Amazon', '在亚马逊查看显卡')} · {r.tier} GiB ({t('paid link', '返佣链接')}) ↗
          </a>
          <p className="text-xs text-slate-400">{t('Verify usable memory, power and case clearance before buying.', '购买前请核对可用显存、电源和机箱空间。')}</p>
        </aside>}
        {s.model === 'qwen4-35b-a3b' && <p className="text-xs text-amber-300">{t('Full package estimate: 35B + 20B n-gram + 2B MTP. Sparse KV approximated as dense on 10 layers. Index buffers, mixed precision and offload change actual usage.', '按完整 35B + 20B 词组嵌入 + 2B MTP 估算。10 层稀疏注意力按稠密缓存近似。索引、混合精度和卸载会影响实际占用。')}</p>}
        {+s.ctx > 32768 && <p className="text-xs text-amber-300">{t('Check long-context support. Original Qwen3 needs scaling beyond 32K.', '请核实长上下文支持。初代 Qwen3 超过 32K 需扩展配置。')}</p>}
      </section>
    </div>
    <section className="panel p-5">
      <h2 className="mb-3 font-semibold text-white">{t('Context length vs. VRAM','上下文长度与显存')} · {r.model.name}</h2>
      <div className="grid grid-cols-2 gap-2 sm:grid-cols-5">{contexts.map(ctx => {
        const a = estimate({...s,ctx});
        return <button key={ctx} aria-pressed={ctx===s.ctx} onClick={() => set({...s,ctx})}
          className={'rounded-lg border bg-slate-950/60 p-3 text-left '+(ctx===s.ctx?'border-violet-400':'border-slate-800')}>
          <span className="text-xs text-slate-400">{+ctx/1024}K tokens</span>
          <span className={'metric-val block '+(a.free<0?'text-rose-300':'text-emerald-300')}>{fmt(a.total)} GiB</span>
        </button>;
      })}</div>
      <p className="mt-4 text-xs leading-relaxed text-slate-400">{t('Weights','权重')} ≈ {r.model.params}B × {s.bits} bits ÷ 8.
        {' '}KV ≈ 2 × {r.globalLayers} {t('layers','层')} × {r.model.heads} KV heads × {r.model.dim} × {s.ctx} tokens × {s.streams} × {s.kv} bytes.
        {r.windowLayers > 0 && t(' Plus 39 local layers capped at 2,048 tokens each.', ' 另加 39 层局部缓存，每层上限 2048 个 token。')}
        {r.state > 0 && t(' Plus estimated FP32 recurrent state (GiB): ', ' 另计 FP32 循环状态估算（GiB）：')}{r.state > 0 && r.state.toFixed(3)}
        {' '}1 GiB = 2³⁰ bytes. <a className="text-cyan-300 underline" href={r.model.source}>{t('Model configuration','模型配置')}</a></p>
    </section>
    <p className="text-sm leading-relaxed text-slate-400">{t('Single GPU, full model in memory. Include prompt and output in each context. Parameter counts and quantized bits per weight are approximate. The reserve is editable. Runtime workspace, cache metadata and driver usage vary. The memory limit does not extend the model context window. Excludes training and CPU offload.', '按单卡完整加载推理估算。每路长度包含输入和生成内容。参数量及量化位宽为近似值，预留可调，运行工作区、缓存元数据和驱动占用因环境而异。显存理论上限不能扩展模型窗口。不含训练和 CPU 卸载。')}</p>
    <section className="grid gap-3 sm:grid-cols-2">{models.map(m => <Link className="panel break-words p-4 text-sm hover:border-violet-400" key={m.slug} href={'/llm-vram-calculator/'+m.slug}>
      {m.name}<span className="block pt-1 text-xs text-violet-300">{t('Q4 at 8K','Q4，8K 上下文')} · {fmt(estimate(setup(m.slug)).total)} GiB →</span>
    </Link>)}</section>
    <Link className="inline-block text-sm text-cyan-300" href="/custom-calculators">{t('Need a branded model picker for your store? Request a quote →','需要为商店定制模型选型工具？咨询报价 →')}</Link>
  </div>;
}
