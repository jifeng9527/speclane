import { Calculator } from './Calculator';
import { LocalizedText as T } from '@/components/LocalizedText';

export const metadata = {
  title: 'LLM VRAM Calculator for Qwen3 & DeepSeek R1 Distill',
  description: 'Estimate local AI GPU memory for Q4, Q5, Q6, Q8 and FP16 inference. Compare model weights, KV cache, parallel sessions and context lengths.',
  alternates: { canonical: '/llm-vram-calculator' },
};
export default function Page() {
  return <article className="space-y-6">
    <h1 className="text-3xl font-bold text-white"><T en="LLM VRAM Calculator" zh="AI 大模型显存计算器" /></h1>
    <p className="text-slate-300"><T en="Will a local model fit on your GPU? Compare Qwen3 and DeepSeek R1 Distill at different context lengths." zh="现有显卡能跑多大的模型？比较 Qwen3 和 DeepSeek R1 蒸馏模型在不同上下文长度下的显存需求。" /></p>
    <Calculator slug="qwen3-8b" />
  </article>;
}
