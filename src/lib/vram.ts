export const models = [
  ['Qwen/Qwen3-4B', 4, 36, 6],
  ['Qwen/Qwen3-8B', 8.2, 36, 8],
  ['Qwen/Qwen3-14B', 14.8, 40, 12],
  ['Qwen/Qwen3-32B', 32.8, 64, 24],
  ['deepseek-ai/DeepSeek-R1-Distill-Llama-8B', 8, 32, 8],
  ['deepseek-ai/DeepSeek-R1-Distill-Qwen-14B', 14, 48, 12],
  ['deepseek-ai/DeepSeek-R1-Distill-Qwen-32B', 32, 64, 24],
  ['deepseek-ai/DeepSeek-R1-Distill-Llama-70B', 70, 80, 48],
  // Total resident parameters, decoder layers, example capacity, KV heads, head width, recurrent value heads.
  ['Qwen/Qwen4-35B-A3B', 57, 40, 48, 2, 256, 32],
  ['meta-models/Muse-Glimmer-1.5-30B', 29.6, 52, 24, 2, 128, 0],
  ['Qwen/Qwen3.6-35B-A3B', 35, 40, 24, 2, 256, 32],
  ['Qwen/Qwen3.6-27B', 27, 64, 24, 4, 256, 48],
  ['Qwen/Qwen3.5-9B', 9, 32, 8, 4, 256, 32],
  ['Qwen/Qwen3.5-4B', 4, 32, 6, 4, 256, 32],
].map(([repo, params, layers, gpu, heads = 8, dim = 128, recurrent = 0]) => {
  const name = String(repo).split('/')[1];
  return { name, slug: name.toLowerCase(), params: Number(params), layers: Number(layers),
    heads: Number(heads), dim: Number(dim), recurrent: Number(recurrent),
    windowed: name.startsWith("Muse"), gpu: Number(gpu), source: 'https://huggingface.co/' + repo + '/blob/main/config.json' };
});

export const choices = {
  model: [...models.slice(8), ...models.slice(0,8)].map(m => m.slug),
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
  const parallel = +s.streams;
  const globalLayers = model.recurrent || model.windowed ? model.layers / 4 : model.layers;
  const localLayers = model.layers - globalLayers;
  const perLayer = 2 * model.heads * model.dim * +s.kv * parallel / 2**30;
  // Approximate FP32 delta state. Small convolution buffers use runtime reserve.
  const state = localLayers * model.recurrent * 128 * 128 * 4 * parallel / 2**30;
  const windowLayers = model.windowed ? localLayers : 0;
  const cacheAt = (tokens: number) => state + perLayer *
    (globalLayers * tokens + windowLayers * Math.min(tokens, 2048));
  const cache = cacheAt(+s.ctx);
  const reserve = +s.reserve;
  const total = weights + cache + reserve;
  const free = +s.gpu - total;
  const budget = +s.gpu - weights - reserve;
  const max = Math.max(0, Math.floor(budget <= cacheAt(2048)
    ? (budget - state) / (perLayer * (globalLayers + windowLayers))
    : 2048 + (budget - cacheAt(2048)) / (perLayer * globalLayers)));
  const tier = choices.gpu.find(g => Number(g) >= total);
  return { model, weights, cache, reserve, total, free, max, tier, globalLayers, windowLayers, state };
}
