# dsh-hy-memory

[English](README.en.md) | 中文

[![npm](https://img.shields.io/npm/v/dsh-hy-memory)](https://www.npmjs.com/package/dsh-hy-memory)
[![npm downloads](https://img.shields.io/npm/dw/dsh-hy-memory)](https://www.npmjs.com/package/dsh-hy-memory)
[![license](https://img.shields.io/npm/l/dsh-hy-memory)](LICENSE)
[![dshfind](https://dshfind.com/api/badge/Echo-Smith/dsh-hy-memory?lang=zh)](https://dshfind.com/zh/plugins/Echo-Smith/dsh-hy-memory?ref=badge)
[![listed on awesome-dsh-plugin](https://img.shields.io/badge/listed-awesome--dsh--plugin-blue)](https://awesome-dsh-plugin.com/zh/p/Echo-Smith/dsh-hy-memory/)
![dsh](https://img.shields.io/badge/DSH-0.2.x%20%7C%200.3.x-5B6EF5)
![node](https://img.shields.io/badge/node-%E2%89%A522-informational)
![python](https://img.shields.io/badge/python-%E2%89%A53.11-informational)

> 给 DeepSeek Harness（DSH）装上原生的三层长期记忆。新开一个会话，它依然记得你的偏好、当前项目的约定，以及上次踩过的坑——无需外置 App、全程白盒可解释、支持本地零成本运行或与 MemHub 自动桥接。

![对话轨迹与右侧记忆面板](docs/preview.zh.svg)

```bash
# 推荐：在 DSH 插件页搜索/安装 dsh-hy-memory，或通过命令行安装到 profile
node scripts/install-into-profile.mjs --spec dsh-hy-memory --apply
```

装完重启或重载 DSH，打开 **设置 → 记忆**，或在对话右侧栏打开 **记忆** 标签页。

---

## 核心亮点

- **三层作用域隔离，跨项目不串味**：深度绑定 DSH 工作区与会话生命周期，自动分为 **个人（全局）/ 项目（按仓库隔离）/ 会话（含 L3 阶段摘要）** 三层。子智能体自动继承主会话记忆而不污染兄弟会话；敏感仓库可一键勾选「这个项目不记忆」。
- **全链路白盒可解释**：
  - **右侧栏「记忆」面板**：对话中实时查看**最近召回**明细、注入原文、`已参考` 启发式标记与 L3 会话摘要，并可按「本会话 / 本项目」分段筛选。
  - **轨迹定制工具卡片**：7 个记忆工具调用在对话轨迹中自动折叠为一行自然语言摘要卡片，点击展开结构化结果，告别原始 JSON 刷屏。
  - **为什么召回 & 7 天实测账单**：每条已召回记忆可溯源匹配提问、来源与分数；近 7 天召回估算与 SDK 实测写入 token 柱状图支持点击查看单日明细。
- **独立模型与双轨向量化**：记忆提炼与主对话模型解耦，可单独指定低成本/快响应模型、关闭思考模式并切换 `max_tokens` / `max_completion_tokens`；向量嵌入默认使用**本地内置 ONNX（384 维，离线免配置）**，也支持一键接入任意 OpenAI 兼容远程 Embedding 接口（按维度隔离存储）。
- **可控治理与无损迁移**：单条删除带 5 秒撤销条；**永久遗忘**记录文本哈希防止后台提炼重新“复活”；**无损快照备份与恢复**保留节点 ID、层级与原始向量，换机或重装零重新向量化成本。
- **双模式自适应协同（独立本地 × MemHub 桥梁）**：未接入 MemHub 时作为完整独立本地引擎运行；检测到已配对的 MemHub 时自动退让为轻量召回桥梁、停掉重复写入，也可随时手动切换。

---

## 三层记忆如何分工

| 层 | 存什么 | 谁能看到 | 可操作项 |
|---|---|---|---|
| **会话** | 当前对话的细节、阶段要点、L3 会话摘要 | 仅当前会话（子智能体继承父会话） | 查看、展开、复制、删除、永久遗忘 |
| **项目** | 当前仓库的约定、路径、命令、架构决定 | 同一工作区的所有会话 | 查看、筛选、复制、删除、永久遗忘、单项目停用捕获 |
| **个人** | 跨项目的偏好、工作习惯、长期规则、个人画像 | 所有项目 | 手动添加、编辑、按标签/已召回筛选、删除、永久遗忘 |

自动沉淀严格单向：**会话 → 项目 → 个人**。一次性调试细节不会污染个人层；同时在召回正常时每个会话注入一次轻量策略，允许模型在识别到长期偏好或既定规则时主动调用 `memory_add` 写入个人层（可通过 `recall.personalWrites: false` 关闭）。

---

## 安装与更新

### 1. 通过 DSH 插件页 / 市场索引（推荐）

本仓库内置符合 DSH 规范的插件市场索引与双语 `meta.detail` 介绍页。在 DSH 插件市场添加索引地址即可直接浏览、安装与接收更新提示：

```text
https://raw.githubusercontent.com/Echo-Smith/dsh-hy-memory/main/market/index.json
```

本插件也已收录于 [dshfind](https://dshfind.com/zh/plugins/Echo-Smith/dsh-hy-memory) 与 [awesome-dsh-plugin](https://awesome-dsh-plugin.com/zh/p/Echo-Smith/dsh-hy-memory/)。

### 2. 通过 npm 安装到 profile

```bash
node scripts/install-into-profile.mjs --spec dsh-hy-memory --apply
```

等价于在目标 profile 中用 pnpm 安装 `dsh-hy-memory` 并将其加入 `dsh.profile.bundles`。

### 3. 从源码本地开发

```bash
git clone https://github.com/Echo-Smith/dsh-hy-memory.git
cd dsh-hy-memory
node scripts/deploy-local.mjs
```

### 运行环境与兼容性

- **DSH 版本**：
  - **DSH `0.3.0-rc.*`（已实测 `0.3.0-rc.2`）**：全部特性原生支持（设置页、右侧栏实时召回与星图标题、7 个轨迹定制工具卡、双语 `meta.detail` 插件介绍页）。
  - **DSH `0.2.x`**：向后兼容，核心召回、沉淀、7 个工具与设置页完整可用，新增可选客户端槽位自动优雅降级。
- **Node.js**：`>= 22`（沿用 DSH 内置运行时）。
- **Python（仅独立本地模式）**：Python `3.11+`；首次启动自动创建隔离 venv 并安装 `hy-memory==2.0.17`（如本机有 [uv](https://docs.astral.sh/uv/) 则自动管理 Python 3.12，不污染系统环境）。MemHub 桥梁模式无需 Python。
- **模型路由**：直接沿用 DSH 里已配置的任意 OpenAI 兼容模型路由，无需额外填写 API Key。

---

## 界面一览

### 设置 → 记忆（5 标签清晰分工）

1. **个人**：结构化个人画像（身份条 + 多值标签胶囊）、3 行正文预览卡、手动添加、行内编辑（支持 `⌘/Ctrl+Enter` 提交与 `Esc` 取消）、标签/已召回筛选、5 秒撤销删除与永久遗忘。
2. **项目与会话**：单行工作区控制栏（固定宽度可滚动项目选择器 + 记忆总数 +「这个项目不记忆」+ 动态搜索 + 刷新）、`项目记忆 | 会话记忆` 分段切换与 L3 会话摘要。
3. **引擎与用量**：运行模式切换（自动 / 独立本地 / MemHub 桥梁）、近 7 天可点击召回与写入 token 柱状图、记忆引擎配置（独立模型 + 远程 Embedding + 可折叠高级参数）、结构化诊断与原始 JSON 一键复制、写入活动流。
4. **数据与同步**：本地存储概览（路径复制 / 占用大小 / 三层分布）、SDK 原生无损快照备份与内联恢复列表、MemHub 导入导出、结构化危险操作区（彻底清除记忆 / 清除全部数据）。
5. **关于**：版本与引擎 SDK 信息、一键检查并在线安装新版本、内嵌近期更新日志、开源仓库与 Issue 反馈入口。

### 对话右侧栏 & 轨迹

- **右侧栏「记忆」**：随时查看当前项目与会话的「最近召回」卡片（带 `已参考` 标记、相关度与原文展开）、L3 会话摘要、`本会话 / 本项目` 分段与一键暂停当前项目捕获。
- **轨迹定制工具卡**：模型调用 `memory_search` / `memory_add` / `memory_list` / `memory_update` / `memory_delete` / `memory_stats` / `memory_forget` 时，自动渲染为紧凑的自然语言可展开卡片。

---

## 常用配置项

所有常用配置均可在 **设置 → 记忆 → 引擎与用量** 中图形化修改，持久化于 `$DSH_HOME/integrations/hy-memory/settings.json`：

| 配置键 | 默认值 | 说明 |
|---|---|---|
| `enabled` | `true` | 插件总开关 |
| `backend.mode` | `auto` | `auto`（自动协同 MemHub）/ `local`（独立本地）/ `memhub`（桥梁模式） |
| `mode` | `pro` | `pro` 调用模型提炼，`lite` 仅保存原文 |
| `tiers.personal` / `project` / `session` | 全开 | 独立控制三层召回与写入 |
| `llm.*` | 跟随 DSH | 记忆写入专用模型、输出预算、`outputTokenParameter`、`disableReasoning` |
| `embedding.mode` | `local` | `local`（内置 384 维 ONNX）或 `remote`（自定义 OpenAI 兼容接口） |
| `recall.maxItems` / `maxChars` / `minScore` | `5` / `1200` / `0.45` | 每轮召回条数、字符预算与相关度门槛 |
| `recall.halfLifeDays` | `30` | 时效半衰期（天）；同等相关度下新记忆优先 |
| `recall.personalWrites` | `true` | 是否允许 AI 主动判断并写入个人层长期偏好 |
| `capture.concurrency` / `maxPerDrain` / `maxAttempts` | `3` / `8` / `20` | 后台提炼并发、单批处理上限与失败重试上限 |
| `sidecar.idleStopMs` | `0` | 默认常驻不因空闲停止，消除冷启动报错 |
| `ui.pageSizes` | `{20, 20, 20}` | 三层记忆列表每页显示条数（10 / 20 / 50）持久化 |
| `permissions.disabledCaptureProjects` | `[]` | 停用自动捕获的项目 key 列表 |

---

## 隐私与本地数据

- 所有本地数据仅保存在 `$DSH_HOME/integrations/hy-memory/`（SQLite、Chroma 向量库、召回日志、无损快照与隔离 Python 环境），除你配置的模型/Embedding 端点外不向任何第三方上传数据。
- 凭证与密钥在进入捕获队列前即被过滤；召回注入内容明确标注为「背景参考资料」，不作为指令覆盖用户当前请求。
- 卸载插件默认保留数据，重装即恢复；如需彻底清空，请在 **数据与同步** 中使用「彻底清除记忆」（先归档 JSONL）或「清除全部数据」（输入 `ERASE` 确认）。

---

## 开发与验证

```bash
node --test test/*.test.mjs        # 全量单元测试（206 项）
node test/panel-smoke.mjs          # 面板、侧边栏与轨迹工具卡冒烟
node scripts/check-client-id.mjs   # 校验 client.js loader id 与包名一致
```

欢迎提交 [Issue](https://github.com/Echo-Smith/dsh-hy-memory/issues) 或 PR。如果这个插件帮你在 DSH 里省下了反复交代上下文的时间，欢迎点一个 Star 支持。

## 许可

MIT
