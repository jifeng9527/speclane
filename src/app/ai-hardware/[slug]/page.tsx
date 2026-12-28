import Link from 'next/link';
import { notFound } from 'next/navigation';
import { guides } from '@/lib/guides';
import { Comparison } from '../Comparison';
import { LocalizedText as T } from '@/components/LocalizedText';
type Props = {params:Promise<{slug:string}>};
export const generateStaticParams = () => guides.map(({slug})=>({slug}));
export async function generateMetadata({params}:Props) {
  const {slug}=await params;
  const g=guides.find(g=>g.slug===slug);
  if (!g) notFound();
  return {title:g.title+' for local LLMs',description:g.en,alternates:{canonical:'/ai-hardware/'+slug}};
}
export default async function Guide({params}:Props) {
  const {slug}=await params;
  const g=guides.find(g=>g.slug===slug);
  if (!g) notFound();
  return <article className="mx-auto max-w-4xl space-y-5">
    <Link href="/llm-vram-calculator" className="text-sm text-violet-300">← <T en="LLM VRAM Calculator" zh="显存计算器"/></Link>
    <h1 className="text-3xl font-bold">{g.title} <T en="for local LLMs" zh="本地大模型选型"/></h1>
    <Comparison key={slug} slug={slug}/>
    <div className="flex flex-wrap gap-4 text-xs text-cyan-300">{guides.filter(v=>v.slug!==slug).map(v=><Link key={v.slug} href={'/ai-hardware/'+v.slug}>{v.title} →</Link>)}</div>
    <div className="flex flex-wrap gap-3 text-xs text-slate-400"><T en="Hardware specifications" zh="硬件规格"/>
      {slug.startsWith('mac-')?<a href="https://support.apple.com/en-us/121555">Apple ↗</a>:
      ['30-series/rtx-3060-3060ti','40-series/rtx-4060-4060ti','40-series/rtx-4090','50-series/rtx-5090'].map((p,i)=><a key={p} href={'https://www.nvidia.com/en-us/geforce/graphics-cards/'+p+'/'}>RTX {['3060','4060 Ti','4090','5090'][i]} ↗</a>)}
    </div>
  </article>;
}
