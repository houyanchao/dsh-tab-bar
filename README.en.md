<div align="center">

<img src="./docs/tab-mark-blue-white.png" alt="Tab plugin logo" width="96" height="96">

# dsh-tab-bar

**Session tabs for [DeepSeek Harness](https://deepseek-harness.github.io/deepseek-harness/)**

Switch conversations · Create a new session · Close a tab

[![DSH Plugin](https://img.shields.io/badge/DeepSeek%20Harness-plugin-6128FF)](https://deepseek-harness.github.io/deepseek-harness/)
[![License: GPL-3.0](https://img.shields.io/badge/License-GPL--3.0-blue.svg)](./LICENSE)
[![PRs Welcome](https://img.shields.io/badge/PRs-welcome-brightgreen.svg)](https://github.com/houyanchao/dsh-tab-bar/pulls)
[![GitHub stars](https://img.shields.io/github/stars/houyanchao/dsh-tab-bar?style=social)](https://github.com/houyanchao/dsh-tab-bar)

[简体中文](./README.md) | **English**

</div>

## 📖 What is dsh-tab-bar?

While a long reply is being generated, click **+** at the top of the conversation to ask a separate question. Click the original tab to check on the reply. Conversations you open from the sidebar join the same tab strip, so you can switch between topics in one window.

![In the full DSH window, switch between sessions in the tab workspace, create a session with the plus button, and switch to a session in the timeline workspace.](./docs/session-tabs-demo.gif)

Both theme screenshots show version 0.1.7. [Light mode](./docs/session-tabs.png) · [Dark mode](./docs/session-tabs-dark.png)

## ✨ Features

- **Manage a workspace** — On DSH versions with a shared workspace menu, right-click the group name or focus it and press Shift+F10. The sidebar menu offers the actions available for that workspace, including renaming it, revealing its folder, archiving its sessions, and deleting it.

- **Switch conversations** — Click a conversation in the DSH sidebar to open it in a tab. If its tab is already open, DSH selects it. Click any tab to return to that conversation.
- **Pin sessions** — On DSH versions that support pins, right-click a tab to pin or unpin the session. The sidebar and tab bar share the same pins. Open pinned tabs lead their workspace and survive bulk closes. Closing one tab keeps its sidebar pin. Pinning a session in the sidebar does not open a tab. Dragging tabs changes only the tab order.
- **Reopen tabs from the empty page** — After closing all tabs, reopen a conversation or restore the most recent batch with at least two tabs still available. Closing individual tabs afterward keeps that batch available. This window keeps up to 20 closed conversation tabs in memory until you reload.
- **Compact conversation header** — Views such as Chat and Trajectory sit on the left, with the mode label and existing tools on the right. They share one row when space allows. The active tab shows the session name. The header no longer repeats it, and the session context menu moves to the tab. Child sessions retain their native breadcrumbs.
- **Group by workspace** — Each group starts with a colored workspace label. A matching line runs beneath the tabs and outlines the active tab. Click the label to collapse the group and see its tab count. The active tab stays visible. A marker on the count summarizes hidden tabs in priority order, starting with pending requests, followed by errors, running tasks and unread results. Click again to expand the group. Tabs without a workspace appear at the end of the strip.
- **Workspace colors** — Each new group takes the first color available in the current window. The palette starts with green, violet, orange, cyan, rose, and blue. Closing the last tab in a group frees its color. Other groups keep their colors even if they change position. Light and dark themes each have 20 colors. A new group shares a color only when all 20 are in use. When you reload the plugin, restored groups get colors in tab strip order.
- **Browse workspace conversations** — Hover over the workspace name, or focus it and press ↓, to see recent conversations first. Each row shows any pending request, running task or subagent, error or unread result reported for that conversation. Select a conversation to open it, or choose **+ New conversation** to create one in that workspace. Press Esc to dismiss the list.
- **See session status** — Tabs, workspace groups and the task center use the same status indicators as the DSH sidebar. While a session or any of its subagents is running, the tab shows the host’s loading animation. When it needs an answer, an approval, or a plan review, the tab shows an amber dot. A completed run in another tab shows a green unread dot, or a red one if the run failed. Opening the tab clears the unread indicator. On hosts with shared read state, marking the session read in the sidebar also clears it. Every tab always shows **×**, even in a crowded strip.
- **Task center** — Click the checklist on the right of the tab bar to see requests, unread errors, running tasks and other unread results across open tabs, including collapsed groups. The orange badge counts only sessions waiting for approval, an answer or a plan review. Select a row to open the conversation and respond there.
- **Mark as read** — Hover over or focus an unread item and click **✓** without leaving the current conversation or closing the task center. **Mark all as read** appears when **Other unread** has multiple items and you can mark all of them. Mark errors individually. Shared read status updates the DSH sidebar. Local reminders clear only in the plugin.
- **Request notifications** — When a background chat needs your input, the badge pulses twice and a notification appears for 10 seconds. Hover or focus to pause the timer. A single request opens its chat. Multiple requests share a notification that opens the task center. Dismissing a notification or viewing the chat leaves the request on the badge until it’s resolved.
- **Create a session** — Each click on **+** at the end of the strip opens a separate new conversation, even when the current one is still blank. Its tab joins the workspace DSH selects for the new conversation. If no workspace is selected, the tab appears with the ungrouped conversations at the end of the strip.
- **Arrange tabs** — Drag a tab horizontally within its group and its neighbors slide aside. Release to place it or press `Esc` to cancel. Hold a tab near the edge of a crowded strip to scroll further. With a tab focused, use the arrow keys to move focus, press Enter or Space to open the focused conversation, and press `Ctrl` + Left or Right to move the tab. Scroll through a crowded strip with the mouse wheel or trackpad.
- **Fork and return** — Forking from a message or the tab menu opens a tab beside the original, or at the start of the unpinned section if the original is pinned. Hover over the fork or focus its tab and press ↓ to see its source. Choose **Return to original conversation** there or in the tab menu to switch back, reopening the original tab if needed. The plugin saves only the two session IDs locally for each link. The action is hidden when the source is unknown, archived or deleted.
- **Close a tab** — Click **×**, middle-click the tab, or press `Delete` while the tab has focus. Closing the active tab selects a neighboring one if any remain. You can reopen a saved conversation from the sidebar. Right-click a tab to open the same session menu as the sidebar, with rename, mark read, fork, copy id, and archive. The two commands to close tabs to the right also apply to unpinned tabs in collapsed groups. If the active tab is among them, the tab you right-clicked becomes active. Closing a tab sends no stop or archive command to DSH.

## 📦 Installation

### Method 1 · Install from the DSH client

In [DeepSeek Harness](https://www.deepseek.com/harness/), open **Plugins → Add plugin**, enter `dsh-tab-bar`, and click **Install**.

![The Plugins page and Add plugin button in the DeepSeek Harness client](./docs/install-client.png)

### Method 2 · Install from the command line

```bash
dsh plugin --profile web add dsh-tab-bar
```

Both methods install the latest version published on npm.

## 📄 License

This project is licensed under [GPL-3.0-or-later](./LICENSE).
