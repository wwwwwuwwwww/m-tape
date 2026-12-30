<div align="center">
  <img src="docs/images/logo.jpg" width="128" alt="m-tape logo" style="border-radius: 26px;" />
  <h1>m-tape</h1>
  <p><strong>Minimalist macOS Hi-Fi Cassette, Reel-to-Reel &amp; Concept Turntable Music Player</strong></p>
  <p>极简、高颜值的 macOS 本地与免费在线 Hi-Fi 磁带音乐播放器</p>
  <p>
    <a href="#english">English</a> · <a href="#简体中文">简体中文</a>
  </p>
</div>

<p align="center">
  <img src="docs/images/deck-field-reel.jpg" width="32%" alt="Vintage Field Reel Deck" />
  <img src="docs/images/deck-studio-reel.jpg" width="32%" alt="Classic Silver/Walnut Hi-Fi Reel Deck" />
  <img src="docs/images/deck-sculptural-disc.jpg" width="32%" alt="Space-Gray Concept Turntable" />
</p>

---

<a id="english"></a>

## English

### Features

- **4 Switchable Photorealistic Hardware Decks (synced with Mini Mode)**
  - **Cassette Deck**: 3 studio-rendered shells (*Obsidian Matte*, *Smoked Translucent*, *Braun Warm White*) with 60fps dynamic copper tape coils, rotating hubs, and crisp live label typography
  - **Vintage Field Reel-to-Reel**: Cream & smoked-amber 3-window reels, masking-tape track label, 4-digit mechanical counter, pulsing amber lamp, interactive rotary dial & thumbwheels
  - **Classic Studio Hi-Fi Reel-to-Reel**: Walnut side panels, brushed champagne-silver 3-spoke NAB reels, and **dual live analog stereo VU meter needles** driven by Web Audio API
  - **Space-Gray Concept Turntable**: Anodized space-gray chassis, spinning coral-vermilion platter (maps album cover art at the center when available), glowing amber glass tonearm, and breathing LED dots
- **Full-Format Local Audio Playback**
  - Native lossless streaming: `MP3`, `FLAC`, `WAV`, `M4A / AAC`, `OGG`, `OPUS`, `WebM`
  - Transparent `FFmpeg` decoding for `ALAC`, `APE`, `WMA`, `AIFF`, `WV`, `DSF / DFF`, and more
  - Authoritative `ffprobe` container/duration detection (accurately handles disguised extensions like AAC-in-MP4 renamed to `.mp3`)
- **Real Waveform Scrubber & Visualizers**
  - 260-bar FFmpeg-extracted real amplitude waveform scrubber with hover timestamp preview and **A-B loop**
  - 4 real-time 60fps Web Audio visualizers: **Spectrum / Oscilloscope / Stereo VU / Radial**
  - **10-band Graphic EQ** with 9 presets, playback speed (`0.75x–2x`), crossfade, and session resume
- **Frameless 8-Style Swipeable Lyrics + Free Online Auto-Search**
  - Swipe horizontally (trackpad/mouse drag) or press `L` to cycle **8 lyric styles**: *Fluid Depth, Neon Sweep, Cinema Editorial, Tape Terminal, 3D Perspective, Audio Pulse, Typewriter, Zen Hero*
  - Adjustable font size (`80%–150%`), timing offset (`±0.5s`), local `.lrc` (UTF-8 / UTF-16 / GB18030) & embedded tags
  - Built-in free **LRCLIB** online lyric lookup
- **Zero-Config Free Online Music (No Login Required)**
  - **Free Library**: **Audius** trending & search streaming with one-click download to local library
  - **Public Archives**: **Internet Archive** Classical, Jazz, Vinyl, Live & Ambient collections (MP3 / FLAC)
  - **Podcasts**: **Apple Podcasts** search, RSS subscription, and episode streaming
  - **Global Radio**: **Radio Browser** live stations + custom stream URLs
- **Native macOS Desktop Experience**
  - Frameless **transparent resizable Mini Mode** (optional always-on-top + floating lyrics beneath deck)
  - **macOS Menu Bar** mini controller (`Tray`)
  - **In-app Default File Associations** powered by a bundled Swift helper (`mtape-assoc`) — set default formats in one click
  - Unified Settings Center, collapsible right-edge playlist drawer, Albums / Artists / Folders / Playlists views, Spotlight search (`⌘K`), and inline tag & local cover editor

### Keyboard Shortcuts

| Shortcut | Action |
| :--- | :--- |
| `Space` | Play / Pause |
| `←` / `→` | Seek -5s / +5s (hold `Shift` for 15s) |
| `↑` / `↓` | Volume Up / Down |
| `⌘K` | Quick Search (Songs / Albums / Artists) |
| `⌘⇧M` | Open Mini Floating Mode |
| `⌘,` | Open Settings Center |
| `⌘+` / `⌘-` | Increase / Decrease Lyric Font Size |
| `L` | Cycle 8 Lyric Styles |
| `V` | Cycle Audio Visualizer |
| `Q` | Toggle Right Playlist Drawer |
| `F` / `M` | Favorite Track / Mute |

### Development & Packaging

#### Prerequisites
- macOS (Apple Silicon or Intel)
- Node.js 20+
- [FFmpeg](https://ffmpeg.org/) (`brew install ffmpeg`)

```bash
# Install dependencies
npm install

# Recompile macOS file association helper (optional)
npm run build:assoc

# Run in development mode
npm run dev

# Package standalone macOS .app
npm run package

# Package macOS .dmg installer
npm run package:dmg
```

> **Note**: Prebuilt releases are unsigned. On first launch, macOS may show a Gatekeeper prompt — go to **System Settings → Privacy & Security** and click **Open Anyway**.

---

<a id="简体中文"></a>

## 简体中文

### 核心特色

- **4 款棚拍级写实实体播放器（一键切换，Mini 悬浮窗同步）**
  - **卡式磁带**：哑光黑曜石 / 烟熏半透明 / 博朗暖白 3 套外壳，60fps 真实双卷轴消长与动态高清贴纸
  - **复古手记开盘机**：米白与半透明烟熏双三孔盘、胶带歌名条、4 位机械计数器、可交互旋钮与滚轮
  - **经典银铝开盘机**：胡桃木侧板、拉丝银 3 孔 NAB 大盘、**双暖光模拟 VU 表针（接左右声道实时摆动）**
  - **深空灰概念唱机**：珊瑚橙圆盘旋转（有封面时盘心自动映射封面）、透明琥珀玻璃唱臂、呼吸暖光 LED
- **全格式本地音频解码**
  - 原生零损直出：`MP3`、`FLAC`、`WAV`、`M4A / AAC`、`OGG`、`OPUS`、`WebM`
  - `FFmpeg` 透明解码：`ALAC`、`APE`、`WMA`、`AIFF`、`WV`、`DSF / DFF` 等格式自动解码播放
  - 基于 `ffprobe` 精准识别封装格式与时长（解决伪装后缀 `.mp3` 时长错误问题）
- **真实音频波形与 4 种实时可视化**
  - FFmpeg 提取 260 点全曲真实振幅波形进度条，支持悬停预览与 **A-B 片段循环**
  - 4 种 60fps Web Audio 可视化：**频谱柱 / 示波器 / 双声道 VU 表 / 环形光环**
  - 内置 **10 段图形均衡器（EQ）** 与 9 个预设、倍速播放（`0.75x–2x`）、淡入淡出（Crossfade）、断点续播
- **无框 8 款炫酷歌词 + 在线自动搜词**
  - 支持在歌词区 **左右滑动切换 8 款样式**：流体景深 / 流光逐行 / 电影排版 / 磁带终端 / 空间透视 / 声波律动 / 打字机 / 极简巨幕
  - 可调节字号（`80%–150%`）、时间偏移微调（`±0.5s`）、本地 `.lrc`（UTF-8 / UTF-16 / GB18030 防乱码）与内嵌歌词
  - 内置免费 **LRCLIB** 在线自动搜词
- **零配置免费在线音乐（免登录）**
  - **免费曲库**：Audius 热门与搜索点播，支持一键下载到本地曲库
  - **无损档案**：Internet Archive 公版古典 / 爵士 / 黑胶 / 现场录音
  - **免费播客**：Apple Podcasts 搜索、订阅追更与单集播放
  - **全球电台**：Radio Browser 实时电台与自定义音频流 URL
- **原生 macOS 桌面体验**
  - **无边框透明 Mini 悬浮模式**（可自由缩放、可选始终置顶、下方可选悬浮歌词）
  - **macOS 顶部菜单栏微型控制器**
  - **应用内一键设置默认打开格式**（内置原生 Swift `mtape-assoc` 助手，无需去 Finder 逐个格式修改）
  - **统一设置中心**、可折叠右侧播放列表抽屉、专辑/歌手/文件夹/歌单分类、全局搜索（`⌘K`）、标签与本地封面编辑

### 常用快捷键

| 快捷键 | 功能 |
| :--- | :--- |
| `Space` | 播放 / 暂停 |
| `←` / `→` | 快退 / 快进 5 秒（按住 `Shift` 为 15 秒） |
| `↑` / `↓` | 音量加 / 减 |
| `⌘K` | 全局搜索歌曲 / 专辑 / 歌手 |
| `⌘⇧M` | 进入 Mini 悬浮模式 |
| `⌘,` | 打开设置中心 |
| `⌘+` / `⌘-` | 歌词字号放大 / 缩小 |
| `L` | 循环切换 8 款歌词样式 |
| `V` | 切换实时音频可视化 |
| `Q` | 展开 / 收起右侧播放列表 |
| `F` / `M` | 喜欢当前曲目 / 静音 |

### 本地开发与打包

#### 环境依赖
- macOS（Apple Silicon 或 Intel）
- Node.js 20+
- [FFmpeg](https://ffmpeg.org/)（`brew install ffmpeg`）

```bash
# 安装依赖
npm install

# 如修改了 macOS 文件关联助手，可重新编译：
npm run build:assoc

# 开发模式运行
npm run dev

# 打包为 macOS .app
npm run package

# 打包为 macOS .dmg 安装包
npm run package:dmg
```

> 说明：由于未进行 Apple Developer 代码签名，首次打开未签名安装包时，可在 macOS「系统设置 → 隐私与安全性」中点击「仍要打开」。

---

## License

[MIT](./LICENSE)
