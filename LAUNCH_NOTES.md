# Community Launch Notes

> Zero commercial links, zero affiliate parameters, zero price cards. Every link points to the live Cloudflare Pages deployment (`https://speclane.pages.dev`).

## 1. r/Thunderbolt / r/macbookpro / r/UsbCHardware

**Link:** `https://speclane.pages.dev/thunderbolt-bandwidth`

**Title:**
`Client-side CVT-RB v2 + DSC bandwidth calculator for TB4/TB5/USB4 docks (macOS MST, FEC, and 2-display single-cable caps)`

**Body (ready to paste):**
```text
I put together a small browser-only bandwidth estimator for multi-monitor Thunderbolt 4/5 and USB4 dock setups:

https://speclane.pages.dev/thunderbolt-bandwidth

What it models:
- VESA CVT-RB v2 pixel clocks (fixed 8-line V_SYNC_RND, 460 µs min VBI, 1 kHz step).
- DP 1.4 HBR3 FEC overhead (~2.4%, 25.92 → 25.30 Gbps) whenever DSC is active, and DP 2.1 UHBR20 (77.37 Gbps) on TB5 chains.
- On-demand DSC (defaults to Auto, so streams that already fit uncompressed like 4K@60 on TB4 or 4K@240 on TB5 UHBR20 are not compressed unnecessarily). Conservative 8 bpp (8-bit) / 10 bpp (10-bit) targets, plus a manual toggle for whether the monitor supports DSC 1.2a.
- macOS quirks: MST mirroring trap on USB-C hubs, Apple Silicon clamshell display caps (M3 Air / base M3 MBP), and the 2-display single-cable cap that still applies on macOS even with TB5 docks.
- Expandable formula trace and compact base64url share links (?s=...) so exact configs survive copy-paste in threads.

Known limitations:
- Real monitors using CVT-RB v1, CTA-861, or custom EDID blanking can differ by 1–4%.
- Real DSC 1.2a negotiates in 1/16 bpp steps (typically 8–12 bpp) depending on firmware.
- It doesn't model every dock firmware quirk or DisplayLink USB-software displays.

No backend, no accounts, no analytics cookies, and no affiliate links. If anyone spots inaccuracies in dock controllers (JHL8440, JHL9480 Barlow Ridge, Alpine Ridge JHL6540/6340) or specific host HDMI specs, please let me know and I'll fix them.
```

---

## 2. r/homelab / r/HomeServer / r/DataHoarder

**Link:** `https://speclane.pages.dev/homelab-power-tco/dell-r730-vs-n100-3-year-tco`

**Title:**
`Client-side homelab power & 3-year TCO calculator: continuous 80 PLUS curves, 12V HDD spin-up, OpenZFS 128 GiB slop cap & C-state penalty`

**Body (ready to paste):**
```text
I built a static browser-only calculator to compare 3-year total cost (upfront hardware + electricity) between used rack servers, DIY NAS builds, and low-idle mini-PCs:

https://speclane.pages.dev/homelab-power-tco/dell-r730-vs-n100-3-year-tco

Modeling choices that usually get skipped in quick spreadsheets:
- Base idle watts cover bare CPU/board/fans only; RAM DIMMs (~2.5W idle), NVMe SSDs (~1.2W), HDDs, and PCIe cards are added separately to avoid double counting.
- Continuous piecewise-linear 80 PLUS efficiency curves (so a 750W Gold PSU idling at 5% load takes the real low-load penalty instead of a flat 90%).
- Separate external DAS brick toggle (84% brick efficiency) vs single internal ATX PSU.
- HDD spindown hours/day, HBA/10GbE C-state block penalty (+12W), and staggered vs simultaneous cold spin-up peak (+12V/+5V rail).
- OpenZFS slop reserve (spa_slop_shift=5, 3.125% clamped to 128 MiB–128 GiB), with zero ZFS slop deducted for RAID 1/5/SHR/Unraid.
- Peukert-adjusted VRLA UPS runtime (n=1.15, 88% inverter eff, 8W tare) instead of naive Wh/W.

Known limitations:
- Specific PSU models vary 1–3 percentage points between 115V and 230V mains.
- RAIDZ parity padding varies by ashift/recordsize and is excluded here.
- Actual wall draw depends heavily on BIOS ASPM, C-states, and fan curves — override Base Idle with your smart-plug reading for an exact payback curve.

Everything runs client-side with zero backend, zero accounts, zero analytics cookies, and zero affiliate links. If you share a build link using your own Kill A Watt / Shelly readings, I'd love to compare notes on preset defaults.
```

---

## 3. Show HN

**Submit URL:** `https://news.ycombinator.com/submit`  
**URL:** `https://speclane.pages.dev/`  
**Title:** `Show HN: SpecLane – Thunderbolt/USB4 bandwidth and homelab TCO calculators`

**First comment (ready to paste):**
```text
Hi HN, I built SpecLane, two static client-side hardware calculators with documented formulas and no backend, no accounts, no analytics cookies, and no affiliate links:

1. Thunderbolt 4/5 & USB4 multi-monitor bandwidth:
   https://speclane.pages.dev/thunderbolt-bandwidth
   Uses VESA CVT-RB v2 pixel clocks (fixed 8-line V_SYNC_RND, 460 µs min VBI), ~2.4% DP 1.4 FEC overhead whenever DSC is active (25.30 Gbps HBR3 cap), on-demand DSC (conservative 8/10 bpp), and per-chip Apple Silicon / macOS display rules (2 external displays per port on M1–M4, up to 3 per TB5 port on M5 Pro, up to 4 per TB5 port on M5 Max via a 4-tunnel hub/daisy chain, plus macOS no-MST-extend mirroring traps and clamshell limits).

2. Homelab / NAS power, 12V spin-up peak, and 3-year TCO:
   https://speclane.pages.dev/homelab-power-tco
   Uses piecewise-linear 80 PLUS efficiency curves, separate DAS brick modeling (84%), HDD spindown hours/day, optional +12W C-state block penalty, OpenZFS spa_slop_shift=5 (capped at 128 GiB), and Peukert-adjusted VRLA UPS runtime (n=1.15 + 8W inverter tare).

Every result includes an expandable line-by-line calculation trace and syncs into a compact base64url ?s= query parameter for sharing exact builds. Known limitations (EDID/CTA-861 blanking differences, PSU 115V/230V variance, RAIDZ padding, aging UPS cells) are listed directly under each calculator.

Happy to take corrections on controller specs, timing math, or default rig idle numbers.
```

---

## 4. Pre-Launch Checklist (Show HN + Indexing + Analytics)

- **Verified live endpoints (`HTTP 200` on 2026-12-26):**
  - `https://speclane.pages.dev/` (already indexed in Google)
  - `https://speclane.pages.dev/thunderbolt-bandwidth`
  - `https://speclane.pages.dev/homelab-power-tco`
  - `https://speclane.pages.dev/sitemap.xml` (30 URLs, `application/xml`)
  - `https://speclane.pages.dev/og-card.png` (`image/png`)
  - New high-intent presets: `macbook-pro-m5-pro-triple-4k-144hz-tb5`, `macbook-pro-m5-max-quad-display-tb5`, `usbc-dock-dual-1440p-144hz-2lane-dsc`
- **Show HN timing:** Submit on Tue–Thu morning US Eastern (`8:00–10:00 AM ET` ≈ `21:00–23:00` Beijing time; avoid weekends and holidays) and post the first comment immediately after submitting.
- **Bing Webmaster Tools:** Sign in at `https://www.bing.com/webmasters/` and use 1-click import from Google Search Console to cover Bing, DuckDuckGo, and ChatGPT Search.
- **Cloudflare Web Analytics (cookieless):** Choose **one** option only (never both, to avoid double counting):
  - Option A (easiest): Cloudflare Dashboard → Workers & Pages → `speclane` → **Metrics / Web Analytics → Enable**.
  - Option B (manual env var): Set `NEXT_PUBLIC_CF_WEB_ANALYTICS_TOKEN` in Cloudflare Pages build environment variables; `src/app/layout.tsx` injects the deferred beacon only when set.
