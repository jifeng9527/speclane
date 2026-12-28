import { guides } from '@/lib/guides';
import Link from 'next/link';
import { Calculator } from './Calculator';
import { LocalizedText as T } from '@/components/LocalizedText';

export const metadata = {
  title: 'LLM VRAM Calculator for Qwen4, Muse & DeepSeek',
  description: 'Estimate local AI GPU memory for Q4, Q5, Q6, Q8 and FP16 inference. Compare model weights, KV cache, parallel sessions and context lengths.',
  alternates: { canonical: '/llm-vram-calculator' },
};
export default function Page() {
  return <article className="space-y-6">
    <h1 className="text-3xl font-bold text-white"><T en="LLM VRAM Calculator" zh="AI 大模型显存计算器" /></h1>
    <p className="text-slate-300"><T en="Will a local model fit on your GPU? Compare Qwen4, Muse Glimmer and DeepSeek at different context lengths." zh="现有显卡能跑多大的模型？比较 Qwen4、Muse Glimmer 和 DeepSeek在不同上下文长度下的显存需求。" /></p>
    <nav className="flex flex-wrap gap-2">{guides.map(g=><Link key={g.slug} className="rounded-lg border border-violet-400/30 bg-violet-400/5 px-3 py-2 text-xs text-violet-200 hover:border-violet-400" href={'/ai-hardware/'+g.slug}>{g.title} →</Link>)}</nav>
    <Calculator slug="qwen3.5-9b" />
  </article>;
}
