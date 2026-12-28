import { SITE_CONFIG } from '@/config/site';
import { LocalizedText as T } from '@/components/LocalizedText';
import { Widget } from './Widget';

export const metadata = {
  title: 'Free Electricity Cost Calculator Widget & Custom Hardware Calculators',
  description: 'Embed a free 24/7 power cost calculator in your blog or request a branded calculator with hardware presets for your store.',
  alternates: { canonical: '/custom-calculators' },
};
const inquiry = new URLSearchParams({
  title: 'Custom calculator inquiry',
  body: 'Calculator type (power / displays / other):\nPublic product page (optional):\nInputs and results needed:\nPreferred language:\n\nThis issue is public. Do not include contact details, credentials or confidential data.',
});
export default function Page() {
  return <article className="mx-auto grid max-w-5xl items-start gap-10 py-4 lg:grid-cols-2">
    <div className="space-y-5">
      <p className="font-mono text-xs uppercase tracking-widest text-cyan-300">SpecLane / Widgets</p>
      <h1 className="text-3xl font-bold tracking-tight text-white"><T en="Show readers what a device costs to run" zh="让读者算出设备每天开机要花多少钱" /></h1>
      <p className="leading-relaxed text-slate-300"><T en="Add the free electricity calculator to a review or product page. Readers can change the watts, daily hours and local rate. No API key required." zh="在评测或商品页免费嵌入电费计算器。读者可修改功耗、每天运行时长和当地电价，无需 API 密钥。" /></p>
      <section className="panel space-y-4 p-5">
        <h2 className="text-xl font-semibold text-white"><T en="Need a branded version?" zh="需要品牌定制版？" /></h2>
        <p className="text-sm leading-relaxed text-slate-300"><T en="Request a paid customization for your hardware store or publication. Choose your colors, prefill your products and compare two configurations. Scope and price are agreed before work begins." zh="可为硬件商店或媒体付费定制配色、产品预设和双配置对比。范围与价格在开工前确认。" /></p>
        <a className="inline-block rounded-lg bg-cyan-300 px-4 py-2.5 text-sm font-bold text-slate-950" href={'https://github.com/jifeng9527/speclane/issues/new?' + inquiry.toString()}><T en="Request a quote on GitHub ↗" zh="前往 GitHub 询价 ↗" /></a>
        <p className="text-xs leading-relaxed text-slate-400"><T en="Public GitHub issue · sign-in required. Describe the calculator only. Leave out private details. No payment is taken here." zh="公开的 GitHub Issue，需登录。只写功能需求，不要填写个人信息。此处不收款。" /></p>
      </section>
    </div>
    <Widget embed={SITE_CONFIG.baseUrl.replace(/\/$/, '') + '/widgets/power/'} />
  </article>;
}
