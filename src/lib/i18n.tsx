'use client';

import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import type { DiagnosticItem, ThunderboltEvaluation } from '@/lib/thunderbolt/engine';
import type { SpecChecklistItem } from '@/components/SpecChecklist';

export type Locale = 'en' | 'zh';

const STORAGE_KEY = 'speclane_lang';

interface LocaleContextValue {
  locale: Locale;
  setLocale: (next: Locale) => void;
  toggleLocale: () => void;
}

const LocaleContext = createContext<LocaleContextValue>({
  locale: 'en',
  setLocale: () => {},
  toggleLocale: () => {},
});

export function LocaleProvider({ children }: { children: React.ReactNode }) {
  // Always initialize as 'en' so SSR static HTML matches hydration cleanly.
  const [locale, setLocaleState] = useState<Locale>('en');

  useEffect(() => {
    try {
      const saved = window.localStorage.getItem(STORAGE_KEY);
      if (saved === 'zh') {
        setLocaleState('zh');
      }
    } catch {
      // Ignore storage access errors (private browsing, restricted iframe)
    }
  }, []);

  const setLocale = useCallback((next: Locale) => {
    setLocaleState(next);
    try {
      window.localStorage.setItem(STORAGE_KEY, next);
    } catch {
      // Ignore storage access errors
    }
  }, []);

  const toggleLocale = useCallback(() => {
    setLocaleState((prev) => {
      const next: Locale = prev === 'en' ? 'zh' : 'en';
      try {
        window.localStorage.setItem(STORAGE_KEY, next);
      } catch {
        // Ignore storage access errors
      }
      return next;
    });
  }, []);

  return (
    <LocaleContext.Provider value={{ locale, setLocale, toggleLocale }}>
      {children}
    </LocaleContext.Provider>
  );
}

export function useLocale() {
  return useContext(LocaleContext);
}

export const TB_HOST_NOTES_ZH: Record<string, string> = {
  'mba-m1-m2':
    '芯片硬件限制原生最多只支持 1 台外接显示器（即使合盖模式也是 1 台），除非使用 DisplayLink 软显扩展坞。',
  'mba-m3': '开盖时支持 1 台外接显示器；合盖模式下可驱动 2 台外接显示器（最高 6K + 5K）。',
  'mbp-m3-base':
    '基础版 M3 开盖支持 1 台外接屏，更新至 macOS 14.6+ 后在合盖模式下支持 2 台外接屏。',
  'mac-m4-base': 'M4 基础芯片在保持笔记本自带屏幕开启的同时，原生即可同时驱动 2 台外接显示器。',
  'mbp-m1-m2-m3-pro':
    '通过雷电 4（DP 1.4 HBR3 + DSC，不支持 MST）原生最多支持 2 台外接显示器。',
  'mbp-m4-pro': '支持雷电 5（DP 2.1 UHBR20），但芯片原生仍硬性限制最多 2 台外接显示器。',
  'mbp-m1-max':
    '最多 4 台外接屏（3 台走雷电 4 + 1 台走机身 HDMI 2.0，上限 4K@60Hz）。单根雷电 4 线最多带 2 台屏。',
  'mbp-m2-m3-max':
    '通过雷电 4 与机身 HDMI 2.1（48G FRL，最高 4K@240/8K@60）最多支持 4 台外接屏。macOS 下单根雷电 4 线最多 2 台屏。',
  'mbp-m4-max':
    '整机最多支持 4 台外接屏；但 M4 Max（及更早 Apple Silicon 芯片）单根雷电口仍限制最多 2 台屏（第 3/4 台需直插 Mac 其他接口）。M5 Pro/Max 已解锁单 TB5 口 3–4 台。',
  'mbp-m5-pro':
    '整机最多 3 台外接屏，且通过兼容的雷电 5 扩展坞或菊花链，单根 TB5 口即可带动最多 3 台（Apple 官方支持 149461）。注：macOS 依然不支持 DisplayPort MST。',
  'mbp-m5-max':
    '整机最多 4 台外接屏，且通过兼容的雷电 5 Hub 或菊花链，单根 TB5 口即可带动最多 4 台（Apple 官方支持 149461）。大多数单芯片 Barlow Ridge 扩展坞仅提供 3 条隧道；第 4 台需用 4 隧道 Hub/菊花链或直插第二口。macOS 依然不支持 DP MST。',
  'mac-mini-m4':
    '后置雷电 4 + 机身 HDMI 2.1 合计最多 3 台外接屏（单根雷电 4 扩展坞线缆最多 2 台）。',
  'mac-mini-m4-pro':
    '后置雷电 5 + 机身 HDMI 2.1 合计最多 3 台 6K@60Hz 显示器。M4 系列及更早芯片单根 TB5 线最多 2 台（M5 Pro/Max 已解锁单口 3–4 台）。',
  'win-tb4-usb4':
    '同时支持雷电隧道与 DisplayPort MST 菊花链（实际最大外接屏数取决于核显/独显管线，通常为 3–4 台）。',
  'win-tb5':
    '支持 TB5 80/120 Gbps 非对称带宽增强、DP 2.1 UHBR20，Windows 下单根 TB5 线可带动最多 3–4 台外接屏。',
  'win-dp14-alt':
    '非雷电 USB-C 口，走 DP 1.4 Alt Mode + MST。若扩展坞带 USB 3.0，会占用 4 条高速通道中的 2 条，视频带宽直接减半到 12.96 Gbps。',
};

export const TB_DOCK_NOTES_ZH: Record<string, string> = {
  'tb4-dock':
    '在 40 Gbps 总线上承载 2 条独立 DP 1.4 HBR3 隧道（扣除约 5.5G 协议开销后，视频与 PCIe/USB 共享约 34.5G 可用带宽）。',
  'tb4-dock-hbr2':
    '老款 TB3 主控，单隧道仅支持 DP 1.2 HBR2（17.28 Gbps）且不支持 DSC 透传（如早期 CalDigit TS3 Plus）。注：Titan Ridge (JHL7440) 支持 DP 1.4 HBR3。双 4K@60Hz 够用，高刷 4K 会爆。',
  'tb5-dock':
    '单根 TB5 线最多提供 3 条独立显示隧道：Windows TB5 与 Apple M5 Pro / M5 Max 均可跑满 3 屏；M4 及更早 Apple Silicon 芯片单口仍限制最多 2 屏。',
  'tb5-daisy-chain':
    '用于模拟多屏雷电 5 Hub 或菊花链拓扑，单根 TB5 线最多承载 4 条独立显示流（适合 Apple M5 Max 或 Windows TB5）。',
  'tb4-dock-nodsc': '用于模拟显示器 OSD、转接线或扩展坞固件禁用了 DSC 的 TB4 链路场景。',
  'usbc-mst-4lane':
    '4 条高速通道全部分配给 DP 1.4 HBR3 视频。Windows 下配 MST 很好用，但接 macOS 会强制镜像成相同画面。',
  'usbc-mst-2lane':
    '入门扩展坞常见陷阱：2 条通道分给 USB 3.0，视频只剩 2 条通道（12.96 Gbps），不开 DSC 连单台 4K@60 8-bit 都勉强。',
  'direct-ports':
    '每台显示器直插主机独立接口，绕开单线扩展坞瓶颈。实际单口上限取决于主机 DP/雷电规格或机身 HDMI 2.1。',
};

export const TB_DOCK_DATA_LABEL_ZH: Record<string, string> = {
  'tb4-dock': '与 2.5G 网口 + USB 10G 共享 34.5G 可用总线',
  'tb4-dock-hbr2': '千兆网口 + USB 3.1 (5–10G)',
  'tb5-dock': '对称 80G / 带宽增强 120G 下行 + 40G 上行',
  'tb5-daisy-chain': '对称 80G / 带宽增强 120G 下行 + 40G 上行（最多 4 隧道）',
  'tb4-dock-nodsc': '共享 34.5G 可用总线',
  'usbc-mst-4lane': '仅剩 USB 2.0 (480 Mbps)',
  'usbc-mst-2lane': '2 条专用通道给 USB 3.0 (5G) + 千兆网口',
  'direct-ports': '独立主机接口（含机身自带 HDMI 2.1）',
};

export const TB_ASSUMPTIONS_ZH: string[] = [
  '像素时钟按 VESA CVT-RB v2 标准计算（固定 8 行 V_SYNC_RND、460 µs 最小 VBI、1 kHz 步进）。实际显示器若使用 CVT-RB v1、CTA-861 或自定义 EDID 时序，可能会有 1–4% 的偏差。',
  'DSC 默认设为“自动”，仅当单屏超出单隧道上限或总带宽超出扩展坞可用预算时才开启。真实 VESA DSC 1.2a 按 1/16 bpp 步进协商（常见 8–12 bpp），本工具保守按 8 bpp（8-bit）/ 10 bpp（10-bit）估算。',
  'DP 1.4 HBR3 只要启用 DSC，就会扣除约 2.4% 的 FEC 校验开销（25.92 → 25.30 Gbps）。DP 2.1 UHBR20（77.37 Gbps）已包含 128b/132b 编码与 FEC 开销。',
  '单线外接屏上限同时取决于扩展坞主控和主机芯片：M1–M4 系列 Apple Silicon 单雷电口最多 2 台外接屏，而 M5 Pro 单 TB5 口最多支持 3 台、M5 Max 最多支持 4 台（Apple 官方支持 149461）。macOS 不支持 DisplayPort MST 是独立限制，依然存在。',
];

export const TB_FORMULA_NOTE_ZH =
  '像素时钟遵循 VESA CVT-RB v2（水平消隐 80 px、最小 VBI 460 µs、固定 8 行 V_SYNC_RND、1 kHz 步进）。原始比特率 = 像素时钟 × 3 × 色深 × 色度采样系数。仅当超出单隧道或扩展坞总预算时，按需触发 DSC 压缩。';

export function localizeTbDiagnostic(
  diag: DiagnosticItem,
  result: ThunderboltEvaluation,
  locale: Locale
): { title: string; detail: string } {
  if (locale !== 'zh') return { title: diag.title, detail: diag.detail };

  const code = diag.code;
  const count = result.displays.length;

  if (code === 'HOST_DISPLAY_LIMIT') {
    const clamshellHint = diag.detail.includes('Clamshell Mode')
      ? ' 合上笔记本盖子（开启合盖模式）可在此芯片上解锁第 2 台原生外接屏。'
      : '';
    return {
      title: `超出主机外接屏上限（当前 ${count} 台 > 上限 ${result.maxAllowedDisplays} 台）`,
      detail: `${result.host.name} 在当前开/合盖状态下原生最多支持 ${result.maxAllowedDisplays} 台外接显示器。${clamshellHint}`,
    };
  }

  if (code === 'HOST_DISPLAY_OK') {
    const isClamshell = diag.detail.includes('clamshell mode');
    return {
      title: `主机外接屏数量达标（${count} / ${result.maxAllowedDisplays} 台）`,
      detail: `${result.host.name}${isClamshell ? '在合盖模式下' : ''}原生支持连接这 ${count} 台外接显示器。`,
    };
  }

  if (code === 'MACOS_MST_MIRROR') {
    return {
      title: 'macOS 不支持 DisplayPort MST（多屏会变成镜像复制）',
      detail:
        '在 macOS 上用普通 MST USB-C 扩展坞接 2 台以上显示器时，两块屏幕只会显示相同画面，无法扩展桌面。请换用真正的雷电 4/5 扩展坞（独立 DP 隧道）或分别直插主机不同接口。',
    };
  }

  if (code === 'TB5_FALLBACK_TB4') {
    return {
      title: '雷电 5 扩展坞将回落至 40 Gbps TB4/USB4 速率运行',
      detail: `${result.host.name} 的接口为 ${result.host.protocolLabel}，因此扩展坞只能按双向 40 Gbps 协商（共享视频可用预算约 34.5 Gbps，单隧道按 HBR3 计算）。`,
    };
  }

  if (code === 'DOCK_TUNNEL_LIMIT') {
    const isChipLimited = result.host.maxDisplaysPerPort < result.dock.maxTunnels;
    const detail = isChipLimited
      ? `${result.host.name} 芯片单口最多只支持 ${result.host.maxDisplaysPerPort} 台外接显示器${
          result.host.os === 'macos' && result.dock.protocol === 'tb5'
            ? '（Apple M5 Pro/Max 已解锁单 TB5 口 3–4 台）'
            : ''
        }。请将多出的显示器直接插到主机其他接口。`
      : `${result.dock.shortName} 单根线缆最多提供 ${result.dock.maxTunnels} 条独立显示隧道。${
          result.host.maxDisplaysPerPort > result.dock.maxTunnels
            ? '请改用 TB5 Hub / 菊花链拓扑（最多 4 隧道）或将第 4 台显示器插到主机其他接口。'
            : '请将多出的显示器直接插到主机其他接口。'
        }`;
    return {
      title: `超出单线 DisplayPort 独立隧道上限（当前 ${count} 台 > 上限 ${result.maxDockTunnels} 台）`,
      detail,
    };
  }

  if (code.startsWith('TUNNEL_OVERFLOW_')) {
    const id = code.slice('TUNNEL_OVERFLOW_'.length);
    const d = result.displays.find((item) => item.id === id);
    if (d) {
      return {
        title: `${d.label} 超出单隧道带宽上限（${d.effectiveGbps} > ${d.singleTunnelLimitGbps} Gbps）`,
        detail: d.dscCapableChain
          ? `即使开启 DSC 压缩，所需带宽仍超过 ${d.singleTunnelLimitGbps} Gbps 隧道上限。请降低刷新率或色深。`
          : `未压缩原始带宽 ${d.timing.rawGbps} Gbps 已超过 ${d.singleTunnelLimitGbps} Gbps 链路上限。请在主机/扩展坞/显示器全链路启用 DSC，或降低刷新率 / 改用 8-bit / 4:2:2。`,
      };
    }
  }

  if (code.startsWith('DSC_REQUIRED_')) {
    const id = code.slice('DSC_REQUIRED_'.length);
    const d = result.displays.find((item) => item.id === id);
    if (d) {
      return {
        title: `${d.label} 需要开启 DSC 压缩（原始 ${d.timing.rawGbps}G → 压缩后约 ${d.effectiveGbps}G）`,
        detail: `原始速率超出 ${d.singleTunnelLimitGbps} Gbps 单链路容量${d.fecApplied ? '（已扣除约 2.4% DP 1.4 FEC 校验开销）' : ''}。请确认显示器 OSD 菜单里已开启 DSC，并避免使用被动 HDMI 2.0 转接线。`,
      };
    }
  }

  if (code === 'TOTAL_VIDEO_OVERFLOW') {
    return {
      title: `总视频带宽超出扩展坞可用预算（${result.totalEffectiveVideoGbps} > ${result.usableVideoGbps} Gbps）`,
      detail: `扣除约 ${result.protocolOverheadGbps} Gbps 协议开销后，${result.dock.shortName} 可持续提供约 ${result.usableVideoGbps} Gbps 视频带宽。超出后会出现强制降到 60Hz、色度降为 4:2:2 或副屏黑屏。`,
    };
  }

  if (code === 'TB5_BOOST_ACTIVE') {
    return {
      title: '已触发雷电 5 带宽增强模式（120 Gbps 下行 / 40 Gbps 上行）',
      detail: `当前实际视频带宽（${result.totalEffectiveVideoGbps} Gbps）超过了 40 Gbps 对称视频阈值，自动切换为 120 Gbps 非对称下行分配（可用视频预算约 108 Gbps）。`,
    };
  }

  if (code === 'USB2_ONLY_HUB') {
    return {
      title: '4 通道 DP Alt Mode 会将扩展坞 USB 降速到 480 Mbps（USB 2.0）',
      detail: '4 条高速通道已全部用于传输视频信号，此扩展坞上的移动固态硬盘和有线网口会被限制在 USB 2.0 速率。',
    };
  }

  if (code === 'LOW_DATA_HEADROOM') {
    return {
      title: `USB / 网口剩余数据带宽吃紧（仅剩 ${result.remainingDataGbps} Gbps）`,
      detail: `扣除协议开销与显示器占用后，共享总线上仅剩 ${result.remainingDataGbps} Gbps。同时使用 10 Gbps NVMe 硬盘盒或 2.5G/10G 网口时可能出现降速。`,
    };
  }

  if (code === 'HDMI20_CAVEAT') {
    return {
      title: '线材提醒：避免使用 HDMI 2.0 接口或转接头（单流 > 14.4 Gbps）',
      detail:
        '高于 4K@60Hz 8-bit 的视频流已超过 HDMI 2.0（14.4 Gbps 有效载荷）上限。请改用原生 DisplayPort 1.4/2.1、USB-C DP Alt Mode，或主动式 DP 转 HDMI 2.1（48G FRL）转接器。',
    };
  }

  return { title: diag.title, detail: diag.detail };
}

export function localizeTbSpecChecklist(
  items: SpecChecklistItem[],
  locale: Locale
): SpecChecklistItem[] {
  if (locale !== 'zh') return items;

  return items.map((item) => {
    if (item.id === 'req-tb5-dock') {
      return {
        ...item,
        category: '扩展坞主控',
        requirement: '雷电 5（Intel Barlow Ridge）· 80/120G · DP 2.1 UHBR20',
        why: '当单线总视频带宽 > 34.5 Gbps 或需要无压缩高刷 4K/5K/6K 输出时必须选用。',
        examples: '参考型号：CalDigit TS5 / TS5 Plus、OWC Thunderbolt 5 Hub、Anker Prime TB5 Dock',
      };
    }
    if (item.id === 'req-tb4-dock') {
      return {
        ...item,
        category: '扩展坞主控',
        requirement: '真·雷电 4（Intel JHL8440 / Goshen Ridge）· 双路 DP 1.4 支持 DSC',
        why: 'macOS 不识别 MST；必须依赖真雷电主控在单根线缆内拆分出两条独立的 DisplayPort 隧道。',
        examples: '参考型号：CalDigit TS4、OWC Thunderbolt Dock、Dell WD22TB4（雷电口）、HP Thunderbolt G4',
      };
    }
    if (item.id === 'req-dp14-dock') {
      return {
        ...item,
        category: '扩展坞 / Hub 规格',
        requirement: 'DP 1.4 HBR3（25.92G）并支持 DSC 1.2a 透传',
        why: '避免买到老款 DP 1.2 HBR2（17.28G）或 2 通道 USB-C Hub（12.96G），否则会被锁死在 30Hz/60Hz。',
        examples: '参考型号：TB4 扩展坞（CalDigit TS4、Plugable TBT4-UDZ）或 Windows 4 通道 MST Hub',
      };
    }
    if (item.id === 'req-cable') {
      const isTb5 = item.requirement.includes('Thunderbolt 5');
      return {
        ...item,
        category: '主机连接线',
        requirement: isTb5
          ? 'Intel 认证雷电 5 线缆（80G/120G，≤1.0m 被动线）'
          : 'Intel 认证雷电 4 / USB4 40Gbps 线缆（≤0.8m 被动或 2m 主动线）',
        why: '未认证的 10G/20G 普通 USB-C 线会悄悄降级到 HBR2 速率，或直接导致 DSC 握手失败。',
        examples: '参考品牌：Cable Matters、Apple Thunderbolt Pro、Anker、Plugable 认证线',
      };
    }
    if (item.id === 'req-dsc-osd') {
      return {
        ...item,
        category: '显示器 OSD 与视频线',
        requirement: '确认显示器菜单已开启 DSC，并使用 DP 1.4 / HDMI 2.1 线缆',
        why: '不少 4K 144Hz 显示器出厂默认在 OSD 里关闭了 DSC 或停留在 DP 1.2 模式。',
        examples: '检查路径：OSD 菜单 → 输入源 → DisplayPort 版本：1.4（DSC 开）',
      };
    }
    return item;
  });
}

export const HL_ASSUMPTIONS_ZH: string[] = [
  '“基础待机功耗”仅包含裸 CPU、主板、芯片组与机箱风扇；内存条（约 2.5W/根）、NVMe SSD（约 1.2W/块）、机械盘及额外 PCIe 卡会单独累加，避免重复计算。',
  '电源转换效率采用按 80 PLUS 认证点对齐的分段线性连续曲线（如 Titanium 10%=90%、20%=92%、50%=94%）。不同具体型号以及 115V/230V 市电电压下会有 1–3 个百分点的差异。',
  'OpenZFS slop 预留空间按 spa_slop_shift=5 计算（3.125%，限制在 128 MiB 至 128 GiB 之间）。非 ZFS 模式（RAID 1、RAID 5/SHR、Unraid）不扣除 ZFS slop。RAIDZ 校验对齐损耗受 ashift/recordsize 影响，此处未计入。',
  'UPS 续航按健康铅酸蓄电池（VRLA）计算，含 Peukert 放电指数（n=1.15）、88% 逆变效率与 8W 空载损耗；老化电池的实际续航会明显缩短。',
  '实际墙面功耗受 BIOS C-states、ASPM、风扇策略和环境温度影响很大。插座测得的是整机交流功耗，请与墙面功耗估算值对比，勿填入基础直流功耗。',
];

export const HL_FORMULA_NOTE_ZH =
  '模型包含连续 80 PLUS 电源效率曲线、外接硬盘柜独立电源适配器效率（84%）、+12V/+5V 机械盘冷启动峰值、错峰启动对比、OpenZFS spa_slop_shift=5（上限 128 GiB），以及 Peukert VRLA UPS 续航公式（n=1.15 + 8W 逆变损耗）。';

export function localizeHomelabWarning(warning: string, locale: Locale): string {
  if (locale !== 'zh') return warning;

  const lowLoadMatch = warning.match(
    /^Low-load PSU penalty:\s*([\d.]+)%\s*load drops\s*([A-Z]+)\s*efficiency to\s*(\d+)%,\s*losing\s*~?([\d.]+)W as heat\.$/i
  );
  if (lowLoadMatch) {
    const [, pct, tier, eff, loss] = lowLoadMatch;
    return `低负载电源效率损耗：待机负载仅 ${pct}%，${tier} 电源效率跌至 ${eff}%，额外白白发热浪费约 ${loss}W。`;
  }

  const marginMatch = warning.match(
    /^PSU margin low:\s*([\d.]+)W peak requires\s*≥(\d+)W\s*\(1\.20× margin\)\s*vs\s*(\d+)W installed\.$/i
  );
  if (marginMatch) {
    const [, peak, rec, installed] = marginMatch;
    return `电源余量不足：启动和满载取较高值 ${peak}W 按 1.20 倍安全余量建议至少 ${rec}W 电源，当前仅配置 ${installed}W（按 50W 档位向上取整）。`;
  }

  const hddSpinMatch = warning.match(
    /^(\d+)\s*HDDs spinning simultaneously pull\s*~?([\d.]+)W on \+12V\. Enable staggered spin-up in HBA\/BIOS\.$/i
  );
  if (hddSpinMatch) {
    const [, count, watts] = hddSpinMatch;
    return `${count} 块机械盘同时启转时，+12V 瞬时功耗约达 ${watts}W。建议在 HBA 卡或 BIOS 中开启错峰启动（Staggered Spin-Up）。`;
  }

  const upsMatch = warning.match(
    /^UPS overload risk:\s*AC peak\s*\(([\d.]+)W\)\s*exceeds\s*(.+?)\s*\((\d+)W max\)\.$/i
  );
  if (upsMatch) {
    const [, peak, upsName, maxW] = upsMatch;
    return `UPS 过载风险：交流侧峰值（${peak}W）已超过 ${upsName} 的最大带载上限（${maxW}W）。`;
  }

  return warning;
}

export function localizeHomelabSpecChecklist(
  items: SpecChecklistItem[],
  locale: Locale
): SpecChecklistItem[] {
  if (locale !== 'zh') return items;

  return items.map((item) => {
    if (item.id === 'hl-measure') {
      return {
        ...item,
        category: '实测校验',
        requirement: '升级硬件前，先用计量插座实测整机墙面待机功耗',
        why: 'BIOS ASPM 设置、C-state 被阻断以及 HBA 卡固件不同，往往能让待机功耗相差 15–30W。',
        examples: '参考工具：Kill A Watt、Shelly Plus Plug、米家/TP-Link Tapo P110 计量插座',
      };
    }
    if (item.id === 'hl-psu') {
      return {
        ...item,
        category: '电源选型',
        requirement: '按冷启动与持续满载较高值的 1.20 倍选型并关注 +12V 出力（切勿盲目买超大瓦数）',
        why: '每块 3.5 寸机械盘启转瞬间约需 +12V 20W 与 +5V 4W，但平时长期低于 10% 负载会拉低转换效率。',
        examples: '参考配置：4–8 盘位选 550–650W 80+ 金牌 ATX，或在 HBA/BIOS 中开启错峰启动',
      };
    }
    if (item.id === 'hl-ups') {
      return {
        ...item,
        category: 'UPS 兼容性',
        requirement: '主动式 PFC 电源建议配纯正弦波 UPS，并接 USB/NUT 自动关机',
        why: '模拟正弦波（阶梯波）UPS 在断电切换瞬间，高负载下可能触发部分高效能电源保护断电。',
        examples: '参考型号：CyberPower CP1500PFCLCD、APC Smart-UPS SMT/BR 系列 + Network UPS Tools (NUT)',
      };
    }
    return item;
  });
}
