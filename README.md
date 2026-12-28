# SpecLane — Hardware Engineering Calculators

- **[LLM VRAM Calculator](https://speclane.pages.dev/llm-vram-calculator)** · [Qwen3 8B](https://speclane.pages.dev/llm-vram-calculator/qwen3-8b) · [DeepSeek R1 Distill 32B](https://speclane.pages.dev/llm-vram-calculator/deepseek-r1-distill-qwen-32b)
- **Local AI hardware** · [RTX 3060](https://speclane.pages.dev/ai-hardware/rtx-3060-12gb) · [4060 Ti vs 4090](https://speclane.pages.dev/ai-hardware/rtx-4060-ti-16gb-vs-4090-24gb) · [RTX 5090](https://speclane.pages.dev/ai-hardware/rtx-5090-32gb) · [16/24/32 GB](https://speclane.pages.dev/ai-hardware/16gb-vs-24gb-vs-32gb) · [Mac mini](https://speclane.pages.dev/ai-hardware/mac-mini-local-llm)
- **Live App:** https://speclane.pages.dev
- **Thunderbolt / USB4 Bandwidth Calculator:** https://speclane.pages.dev/thunderbolt-bandwidth
- **Homelab Power & 3-Year TCO Calculator:** https://speclane.pages.dev/homelab-power-tco

Static Next.js 15 client-side calculators for three hardware sizing problems.

1. **Thunderbolt 4/5 & USB4 Multi-Monitor Bandwidth Calculator** (`/thunderbolt-bandwidth`)
   - VESA CVT-RB v2 pixel clock (fixed 8-line `V_SYNC_RND`, `460 µs` min VBI, 1 kHz step)
   - DisplayPort link payloads: HBR2 (`17.28 Gbps`), HBR3 (`25.92 Gbps` raw / `25.30 Gbps` after ~2.4% FEC with DSC), UHBR20 (`77.37 Gbps`)
   - On-demand DSC negotiation (`auto` / `force` / `off` — does not artificially compress streams that already fit)
   - Per-chip Apple Silicon single-port display caps (2 on M1–M4, 3 on M5 Pro TB5, 4 on M5 Max TB5 via a 4-tunnel hub/daisy chain), macOS no-MST-extend mirroring traps, and Apple Silicon clamshell limits
   - Thunderbolt 5 asymmetric Bandwidth Boost (`120 Gbps tx / 40 Gbps rx` when effective video exceeds `40 Gbps`)

2. **Homelab & NAS Power, 12V Spin-Up & 3-Year TCO Calculator** (`/homelab-power-tco`)
   - Continuous piecewise-linear 80 PLUS PSU efficiency curves (Bronze through Titanium + external brick/PicoPSU)
   - Separate power-brick modeling for Mini-PC + external DAS vs unified ATX/server PSUs
   - `+12V` mechanical HDD cold spin-up surge (`~20W` on `+12V` + `~4W` on `+5V` per concurrently spinning drive), optional staggered spin-up, HDD spindown hours/day, and PCIe/HBA C-state block penalty (`+12W`)
   - OpenZFS `spa_slop_shift=5` reserve (`3.125%` clamped between `128 MiB` and `128 GiB`) and decimal TB → binary TiB conversion; non-ZFS RAID modes omit ZFS slop
   - Peukert-adjusted VRLA UPS runtime estimate (`n = 1.15` + inverter tare loss) and AC-side spin-up overload detection
   - 36-month Config A vs Config B cumulative TCO crossover chart with automatic regional FX scaling

3. **Local LLM inference memory** (`/llm-vram-calculator`)
   - Compare 14 presets including Qwen4, Muse Glimmer, Qwen3.6 and DeepSeek R1 Distill with Q4 through FP16 weights. Account for KV precision, parallel sessions and runtime reserve.
   - Example: Qwen3 8B at 4.8 bits per weight with FP16 KV and a 1.5 GiB reserve uses an estimated 7.21 GiB at 8K and 10.58 GiB at 32K. Use the share button to reproduce your settings. Estimates exclude training, offload and multi-GPU sharding.

## Development & Verification

```bash
pnpm install
pnpm test        # Vitest physics & preset consistency suite
pnpm typecheck   # Strict TypeScript check
pnpm build       # Static export to ./out/
```

## Deployment

Static output is written to `./out/` (`output: 'export'`). Works with Cloudflare Pages (`pnpm build` → `out`), Vercel, or GitHub Pages.

```bash
NEXT_PUBLIC_SITE_URL=https://yourdomain.example
# Optional cookieless Cloudflare Web Analytics beacon token.
# Omit this if you enable automatic Web Analytics in the Cloudflare Pages dashboard.
NEXT_PUBLIC_CF_WEB_ANALYTICS_TOKEN=
```

## Known Modeling Limitations

- **Display timings**: Uses VESA CVT-RB v2. Real monitors may use custom EDID blanking intervals (CVT-RB v1, CTA-861, or custom timings) that vary by 1–4%.
- **DSC compression**: Real VESA DSC 1.2a negotiates in 1/16 bpp steps (commonly 8–12 bpp depending on GPU driver and panel). This tool uses conservative 8 bpp (8-bit) / 10 bpp (10-bit) targets.
- **Homelab power**: Wall idle varies heavily by motherboard BIOS, ASPM support, fan curves, and ambient temperature. Measure with a smart plug (Kill A Watt / Shelly / Tapo) and override base idle watts for exact personal numbers.
- **PSU & UPS curves**: Efficiency curves reflect representative 230V/115V switching supply envelopes; specific models may vary by 1–3 percentage points. UPS runtime is a Peukert approximation for healthy VRLA batteries.

## License

MIT — see [LICENSE](LICENSE).
