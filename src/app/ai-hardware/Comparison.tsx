'use client';
import { useState } from 'react';
import { GpuOffers } from '@/components/GpuOffers';
import Link from 'next/link';
import { useLocale } from '@/lib/i18n';
import { guides } from '@/lib/guides';
import { choices, setup, estimate, models } from '@/lib/vram';

export function Comparison({slug}:{slug:string}) {
  const g = guides.find(g => g.slug === slug)!;
  const mac = slug.startsWith('mac-');
  const [ctx,context] = useState('8192');
  const [bits,format] = useState('4.8');
  const [os,allow] = useState(mac ? 6 : 0);
  const zh = useLocale().locale === 'zh';
  const t = (a:string,b:string) => zh ? b : a;
  const rows = models.map(m=>estimate({...setup(m.slug),ctx,bits})).sort((a,b)=>a.total-b.total);
  const focus = rows.find(r=>r.model.slug===g.focus)!;
  return <div className="space-y-5">
    <p className="max-w-4xl text-sm leading-relaxed text-slate-300">{zh?g.zh:g.en}</p>
    <section className="panel space-y-4 p-4 sm:p-6">
      <div className="flex flex-wrap gap-4">
        <label className="text-xs text-slate-300">{t('Context','上下文')}
          <select className="input-ctrl mt-1" value={ctx} onChange={e=>context(e.target.value)}>{choices.ctx.slice(0,6).map(v=><option key={v} value={v}>{+v/1024}K</option>)}</select></label>
        <label className="text-xs text-slate-300">{t('Weights','权重')}
          <select className="input-ctrl mt-1" value={bits} onChange={e=>format(e.target.value)}>{choices.bits.map((v,i)=><option key={v} value={v}>{['Q4','Q5','Q6','Q8','FP16'][i]}</option>)}</select></label>
        {mac && <label className="text-xs text-slate-300">{t('macOS + apps · GiB','系统与应用 · GiB')}
          <select className="input-ctrl mt-1" value={os} onChange={e=>allow(+e.target.value)}>{[4,6,8,10,12,16].map(v=><option key={v}>{v}</option>)}</select></label>}
      </div>
      <h2 className="break-words text-lg font-semibold text-violet-200">{focus.model.name} · {focus.total.toFixed(2)} GiB {mac && (' + '+os+' GiB '+t('system','系统'))}</h2>
      <div className="grid grid-cols-2 gap-2 sm:flex sm:flex-wrap" aria-live="polite">{g.sizes.map(n=>{
        const gap = n-os-focus.total;
        return <div key={n} className="rounded-lg bg-slate-950 px-4 py-3 sm:flex-1"><strong>{n} GB</strong>
          <div className={'mt-1 font-mono text-sm '+(gap<0?'text-rose-300':gap<1?'text-amber-300':'text-emerald-300')}>{Math.abs(gap).toFixed(2)} GiB {gap<0?t('short','不足'):t('free','剩余')}</div></div>;
      })}</div>
      <p className="text-xs leading-relaxed text-slate-400">{t('Estimated memory only. One session, FP16 KV, 1.5 GiB runtime reserve. The table shows the smallest listed size that fits. Less than 1 GiB free is tight. No speed claims.','仅估算内存。单路、FP16 缓存、预留 1.5 GiB。表中列出本页能容纳模型的最小档位。剩余不足 1 GiB 时需谨慎。未估算速度。')}</p>
      <table className="w-full table-fixed text-left text-xs sm:text-sm">
        <thead className="text-slate-400"><tr><th className="w-1/2 py-2">{t('Model','模型')}</th><th>GiB</th><th>{t('First fit','最低档位')}</th></tr></thead>
        <tbody>{rows.map(r=>{
          const tier = g.sizes.find(n=>n-os>=r.total);
          const query = new URLSearchParams({model:r.model.slug,ctx,bits,gpu:String(tier??g.sizes[g.sizes.length-1])});
          return <tr key={r.model.slug} className="border-t border-slate-800">
            <td className="break-words py-3 pr-2 text-cyan-300"><Link href={mac?'/llm-vram-calculator/'+r.model.slug:'/llm-vram-calculator?'+query}>{r.model.name} ↗</Link></td>
            <td className="font-mono">{r.total.toFixed(2)}</td><td className={!tier?'text-rose-300':tier-os-r.total<1?'text-amber-300':'text-emerald-300'}>{tier?tier+' GB':t('Over','超出')}</td></tr>;
        })}</tbody>
      </table>
      <p className="text-xs text-slate-400">{t('Qwen4 assumes all 57B parameters resident with an approximate sparse cache. Muse assumes a 2,048-token local window. Mixed precision and CPU offload can change the result.','Qwen4 按完整 57B 驻留及近似稀疏缓存估算。Muse 局部窗口按 2048 计算。混合精度和 CPU 卸载可能改变结果。')}</p>
    </section>
    {!mac && <GpuOffers sizes={g.sizes} />}
  </div>;
}
