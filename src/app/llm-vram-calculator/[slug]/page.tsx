import Link from 'next/link';
import { notFound } from 'next/navigation';
import { Calculator } from '../Calculator';
import { LocalizedText as T } from '@/components/LocalizedText';
import { estimate, models, setup } from '@/lib/vram';

type Props = { params: Promise<{slug:string}> };
export const generateStaticParams = () => models.map(({slug}) => ({slug}));
export async function generateMetadata({params}:Props) {
  const {slug} = await params;
  const m = models.find(v => v.slug === slug);
  if (!m) notFound();
  return {
    title: m.name + ' VRAM Requirements · Q4 vs FP16',
    description: 'Estimate '+m.name+' memory for local inference. Check '+m.gpu+' GiB with 8K vs 32K context and compare quantization levels.',
    alternates: { canonical: '/llm-vram-calculator/'+slug },
  };
}
export default async function Page({params}:Props) {
  const {slug} = await params;
  if (!models.some(m => m.slug === slug)) notFound();
  const s = setup(slug);
  const a = estimate(s);
  const b = estimate({...s,ctx:'32768'});
  const fp = estimate({...s,bits:'16'});
  const x = a.total.toFixed(2), y = b.total.toFixed(2), z = fp.total.toFixed(2);
  return <article className="space-y-5">
    <Link className="text-sm text-violet-300" href="/llm-vram-calculator">← <T en="LLM VRAM Calculator" zh="显存计算器" /></Link>
    <h1 className="break-words text-2xl font-bold text-white sm:text-3xl">{a.model.name} <T en="VRAM requirements" zh="显存需求" /></h1>
    <p className="max-w-4xl leading-relaxed text-slate-300"><T
      en={`Reference case · One session with FP16 KV and 1.5 GiB reserved. Q4 needs about ${x} GiB at 8K and ${y} GiB at 32K. At 8K, FP16 weights instead bring the total to ${z} GiB.`}
      zh={`基准示例 · 单路推理，FP16 缓存，预留 1.5 GiB。Q4 在 8K 时约需 ${x} GiB，32K 时约需 ${y} GiB。若改用 FP16 权重，8K 时共需 ${z} GiB。`} /></p>
    <Calculator key={slug} slug={slug} />
  </article>;
}
