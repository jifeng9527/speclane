# Community Launch Notes

> Zero commercial links, zero price cards, zero affiliate parameters.

## 1. r/Thunderbolt / r/macbookpro / r/UsbCHardware

**Suggested title:**
*Client-side CVT-RB v2 + DSC bandwidth calculator for TB4/TB5/USB4 docks (macOS MST, FEC, and 2-display single-cable caps)*

**Notes to include in the post body:**
- State the assumptions upfront: VESA CVT-RB v2 blanking (fixed 8-line `V_SYNC_RND`), 2.4% DP 1.4 FEC overhead when DSC is active (`25.30 Gbps` HBR3 cap), macOS 2-display single-cable cap even on TB5 docks, and conservative 8/10 bpp DSC targets.
- Note that DSC defaults to `Auto` so streams that already fit uncompressed (e.g., 4K@60 on TB4, 4K@240 on TB5 UHBR20) are not artificially compressed.
- Invite corrections on dock controllers (JHL8440 / JHL9480 Barlow Ridge / Alpine Ridge JHL6540) or monitor timings.

## 2. r/homelab / r/HomeServer / r/DataHoarder

**Suggested title:**
*Client-side homelab power & 3-year TCO calculator: continuous 80 PLUS curves, 12V HDD spin-up, OpenZFS 128 GiB slop cap & C-state penalty*

**Notes to include in the post body:**
- Link the `dell-r730-vs-n100-3-year-tco` preset directly and invite commenters to drop their own smart-plug wall readings via the compact share URL.
- Highlight the toggles enthusiasts check first: HDD spindown hours/day, staggered spin-up, separate DAS brick vs ATX PSU, and HBA/10GbE blocking deep C-states (+12W).
- Explicitly mention UPS runtime uses a Peukert approximation (`n=1.15`) + 8W inverter tare loss rather than naive linear Wh/W.

## 3. Show HN

**Suggested title:**
`Show HN: SpecLane – Client-side Thunderbolt/USB4 bandwidth and homelab TCO calculators`
- Keep the comment factual and concise: explain the modeling choices and list the known limitations upfront.
