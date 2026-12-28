export const models = [
  ['Qwen/Qwen3-4B', 4, 36, 6],
  ['Qwen/Qwen3-8B', 8.2, 36, 8],
  ['Qwen/Qwen3-14B', 14.8, 40, 12],
  ['Qwen/Qwen3-32B', 32.8, 64, 24],
  ['deepseek-ai/DeepSeek-R1-Distill-Llama-8B', 8, 32, 8],
  ['deepseek-ai/DeepSeek-R1-Distill-Qwen-14B', 14, 48, 12],
  ['deepseek-ai/DeepSeek-R1-Distill-Qwen-32B', 32, 64, 24],
  ['deepseek-ai/DeepSeek-R1-Distill-Llama-70B', 70, 80, 48],
].map(([repo, params, layers, gpu]) => {
  const name = String(repo).split('/')[1];
  return { name, slug: name.toLowerCase(), params: Number(params), layers: Number(layers),
    gpu: Number(gpu), source: 'https://huggingface.co/' + repo + '/blob/main/config.json' };
});

export const choices = {
  model: models.map(m => m.slug),
  gpu: [4,6,8,10,12,16,20,24,32,40,48,64,80,96,128,192].map(String),
  bits: ['4.8','5.7','6.6','8.5','16'],
  ctx: [1024,2048,4096,8192,16384,32768,65536,131072].map(String),
  kv: ['2','1'], streams: ['1','2','4','8'], reserve: ['0.5','1','1.5','2','3','4','6','8'],
};
export type Key = keyof typeof choices;
export type Setup = Record<Key,string>;
export function setup(slug: string, search = ''): Setup {
  const m = models.find(m => m.slug === slug) ?? models[1];
  const s: Setup = { model:m.slug, gpu:String(m.gpu), bits:'4.8', ctx:'8192', kv:'2', streams:'1', reserve:'1.5' };
  const query = new URLSearchParams(search);
  for (const key of Object.keys(s) as Key[]) {
    const value = query.get(key);
    if (value && choices[key].includes(value)) s[key] = value;
  }
  return s;
}
export function estimate(s: Setup) {
  const model = models.find(m => m.slug === s.model)!;
  const weights = model.params * 1e9 * Number(s.bits) / 8 / 2**30;
  // All presets have 8 KV heads and a 128-dimensional head. Full attention.
  const perToken = 2 * model.layers * 8 * 128 * Number(s.kv) * Number(s.streams) / 2**30;
  const cache = perToken * Number(s.ctx);
  const reserve = Number(s.reserve);
  const total = weights + cache + reserve;
  const free = Number(s.gpu) - total;
  const max = Math.max(0, Math.floor((Number(s.gpu) - weights - reserve) / perToken));
  const tier = choices.gpu.find(g => Number(g) >= total);
  return { model, weights, cache, reserve, total, free, max, tier };
}
