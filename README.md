# 四季食光 · Spoken Flow（尚雯婕啃料法英语口语游戏网站）

基于 **尚雯婕语言学习法（啃料四步法 + 十篇法则）** 与 B 站 UP 主 **Amy艾米饭（Blondie in China）** 最新 10 条生活美食 Vlog 打造的英语口语闯关游戏网站。

## 核心特色

- **四季玻璃绘本风自动换肤**：按系统当前月份自动切换 🌸 春 / 🍉 夏 / 🍁 秋 / ❄️ 冬 四套玻璃拟态配色与飘落粒子动效，也支持右上角一键预览切换。
- **完整尚雯婕四步闯关闭环**：
  1. **词块闪卡**：只学高频口语词块与地道语境，配套快测连击；
  2. **盲听拆弹**：支持「词砖拼句」与「硬核键盘盲打」双难度，按 `Tab` 随时重听，精准标出连读弱读盲区；
  3. **情景 RPG**：真实生活对话模拟，选出最地道回应并支持口语跟读加分；
  4. **同速影子挑战**：铜牌（0.85x 全字幕）→ 银牌（1.0x 关键词）→ 金牌（1.0x 尚雯婕盲背同速节拍线），支持录音回放对比与 WPM 测算。
- **B 站原片定位 + 本地原声挂载**：关卡内可随时展开 B 站官方播放器定位原片片段；也支持在本地选择音频文件实现纯本地原声切片盲听（文件不上传）。
- **无限添加新视频（零代码扩容）**：
  - 方式一：在网页右上角「加新视频」使用内置 AI Prompt 将任意字幕转为 JSON 并一键导入，立即可玩；
  - 方式二：把新生成的 `ep11.json` 放入 `src/data/episodes/` 目录，运行 `python scripts/gen_audio.py` 生成澳式语音 MP3（兼容全部手机与微信浏览器），执行 `git push` 即自动上线。
- **流利度验收中心（Fluency Lab）**：内置 **60 秒脱稿即兴挑战（目标 ≥ 100 词）**、**3 秒突发抢答考**、**WPM 仪表盘** 与 **真实世界终极盲测清单**。

## 本地运行

```bash
npm install
npm run dev
```

## 3 步免费部署到 GitHub Pages

1. 在 GitHub 上新建一个公开仓库（例如 `blondie-english-quest`）。
2. 在本项目目录中初始化并推送代码到 `main` 分支：
   ```bash
   git init
   git add .
   git commit -m "feat: initial spoken flow english game"
   git branch -M main
   git remote add origin https://github.com/<你的用户名>/<你的仓库名>.git
   git push -u origin main
   ```
3. 打开 GitHub 仓库页面 → **Settings** → **Pages** → 将 **Build and deployment / Source** 选为 **GitHub Actions**。
4. 等待约 1～2 分钟 Actions 构建完成，即可通过 `https://<你的用户名>.github.io/<你的仓库名>/` 在手机和电脑上随时畅玩！
