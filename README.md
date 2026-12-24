<div align="center">

<!-- <img src="./docs/deepseek-harness-tab-bar-banner-v2.png" alt="DeepSeek Harness 会话标签栏插件，鲸鱼娘展示可点击切换的会话标签页"> -->
<img src="./docs/tab-mark-blue-white.png" alt="会话标签栏 Logo" width="96" height="96">

像浏览器一样，每个会话一个标签页，高效切换。

[![DSH Plugin](https://img.shields.io/badge/DeepSeek%20Harness-plugin-6128FF)](https://deepseek-harness.github.io/deepseek-harness/)
[![License: GPL-3.0](https://img.shields.io/badge/License-GPL--3.0-blue.svg)](./LICENSE)
[![PRs Welcome](https://img.shields.io/badge/PRs-welcome-brightgreen.svg)](https://github.com/houyanchao/dsh-tab-bar/pulls)
[![GitHub stars](https://img.shields.io/github/stars/houyanchao/dsh-tab-bar?style=social)](https://github.com/houyanchao/dsh-tab-bar)

**简体中文** | [English](./README.en.md)

</div>

## 📖 关于 dsh-tab-bar 插件

给 DSH 加一个会话标签栏。一个窗口里打开多个会话，点顶部标签就能来回切换会话。标签按工作区自动分组，点组名即可收起。哪些会话正在回复、哪些回复还没看，直接看标签就知道。

![在 DSH 的完整页面里切换 tab 项目的会话，点击加号新建会话，再切换到 timeline 项目的会话。](./docs/session-tabs-demo.gif)

## ✨ 功能特性

- **新建与切换会话** — 从侧栏打开已有会话，或点标签栏末尾的「＋」新建会话。点击标签即可切换。
- **按工作区分组** — 通过组名背景色和标签下方的彩线区分工作区。点击组名可展开或收起，收起后显示标签总数，当前会话的标签仍可见。数字旁的标记只提示隐藏标签的状态，按待处理、出错、运行中、未读的顺序优先显示。
- **工作区配色** — 新组从色板中选用当前窗口里第一个空闲的颜色，前六种依次是绿色、紫色、橙色、青色、玫瑰粉和蓝色。关闭组内最后一个标签会释放该组的颜色，其他组即使调整顺序也保留原色。浅色和深色主题各有 20 种颜色，全部用完后新组才会与其他组共用颜色。重新加载插件后，恢复的工作区按标签栏顺序重新分配颜色。
- **右键管理工作区** — 在支持工作区右键菜单的 DSH 版本中，右键组名即可打开侧栏同款菜单。可以重命名工作区、在 Finder 中显示目录、归档所有会话或删除工作区。可用操作与侧栏一致。
- **预览工作区会话** — 鼠标悬停在组名上，或聚焦组名后按 ↓，即可按最近更新时间浏览会话。列表会显示等待审批、等待回答、计划待审、运行中、子任务运行中、出错或未读等状态。点击历史会话可重新打开标签，点击面板内的「＋ 新建会话」可直接在该工作区新建。按 Esc 可关闭面板。
- **查看回复状态** — 标签、工作区和任务中心使用与 DSH 侧边栏一致的状态标记。会话或子智能体运行时，标签显示宿主的加载动画。会话等待回答、等待审批或计划待审时，优先显示橙点。后台会话完成后显示绿色未读点，出错时显示红色未读点。打开对应会话会清除未读提示。
- **任务中心** — 点击标签栏右侧的清单图标，查看当前窗口已打开会话中的待处理请求、未读错误、运行中任务和其他未读结果，包括折叠工作区里的会话。橙色数字只统计等待审批、回答或计划审核的会话。点击一项即可跳转，审批和回答仍在原会话中完成。
- **待处理提醒** — 后台会话需要审批、回答或审核计划时，任务中心角标会扩散两次，并显示 10 秒轻提示。悬停或聚焦时暂停计时。单条提醒可直接打开会话，多条提醒合并后可打开任务中心。收起提醒或查看会话后，角标仍会保留，直到请求处理完毕。
- **排列与关闭标签** — 在同组内拖动标签可调整顺序。点击「×」可关闭标签，关闭当前标签会切到相邻会话，关闭最后一个标签会收起标签栏。
- **右键管理会话** — 可批量关闭右侧全部标签或同组标签。支持会话菜单的 DSH 版本还可直接分叉，新会话会在原标签右侧打开并自动选中。
- **紧凑会话头部** — 会话标题显示在标签上，「对话」「轨迹」等视图和工具在空间足够时共用一行。

## 📦 安装

### 方式 1 · 从 DSH 客户端安装

打开 [DeepSeek Harness](https://www.deepseek.com/harness/) 的「插件」→「添加插件」，输入 `dsh-tab-bar`，点击「安装」。

![DeepSeek Harness 的「添加插件」入口和包名输入框](./docs/install-client.png)

### 方式 2 · 命令行安装

```bash
dsh plugin --profile web add dsh-tab-bar
```

以上两种方式都会从 npm 安装最新发布版。

## 📄 许可证

本项目基于 [GPL-3.0-or-later](./LICENSE) 协议开源。
