<div align="center">
  <img src="docs/images/logo.jpg" width="128" alt="m-tape logo" style="border-radius: 26px;" />
  <h1>m-tape</h1>
  <p><strong>极简、高颜值的 macOS 本地与免费在线 Hi-Fi 磁带音乐播放器</strong></p>
  <p>Minimalist macOS Hi-Fi Cassette, Reel-to-Reel & Concept Turntable Local Music Player</p>
</div>

---

## 核心特色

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
  - 可调节字号（`80%–150%`）、时间偏移微调（`±0.5s`）、本地 `.lrc`（UTF-8 / GB18030 防乱码）与内嵌歌词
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

---

## 硬件机型预览

<p align="center">
  <img src="docs/images/deck-field-reel.jpg" width="32%" alt="复古手记开盘机" />
  <img src="docs/images/deck-studio-reel.jpg" width="32%" alt="经典银铝开盘机" />
  <img src="docs/images/deck-sculptural-disc.jpg" width="32%" alt="深空灰概念唱机" />
</p>

---

## 常用快捷键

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

---

## 本地开发与打包

### 环境依赖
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
