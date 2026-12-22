window.__ModuleLoader__.load({
  id: "dsh-hy-memory",
  factory: (require) => {
    var module = { exports: {} };
    var exports = module.exports;
var __create = Object.create;
var __defProp = Object.defineProperty;
var __getOwnPropDesc = Object.getOwnPropertyDescriptor;
var __getOwnPropNames = Object.getOwnPropertyNames;
var __getProtoOf = Object.getPrototypeOf;
var __hasOwnProp = Object.prototype.hasOwnProperty;
var __export = (target, all) => {
  for (var name in all)
    __defProp(target, name, { get: all[name], enumerable: true });
};
var __copyProps = (to, from, except, desc) => {
  if (from && typeof from === "object" || typeof from === "function") {
    for (let key of __getOwnPropNames(from))
      if (!__hasOwnProp.call(to, key) && key !== except)
        __defProp(to, key, { get: () => from[key], enumerable: !(desc = __getOwnPropDesc(from, key)) || desc.enumerable });
  }
  return to;
};
var __toESM = (mod, isNodeMode, target) => (target = mod != null ? __create(__getProtoOf(mod)) : {}, __copyProps(
  // If the importer is in node compatibility mode or this is not an ESM
  // file that has been converted to a CommonJS file using a Babel-
  // compatible transform (i.e. "__esModule" has not been set), then set
  // "default" to the CommonJS "module.exports" for node compatibility.
  isNodeMode || !mod || !mod.__esModule ? __defProp(target, "default", { value: mod, enumerable: true }) : target,
  mod
));
var __toCommonJS = (mod) => __copyProps(__defProp({}, "__esModule", { value: true }), mod);

// client-src/index.js
var index_exports = {};
__export(index_exports, {
  apply: () => apply,
  inject: () => inject
});
module.exports = __toCommonJS(index_exports);
var React4 = __toESM(require("react"), 1);

// client-src/api.js
var BASE = "/api/hy-memory";
var PanelApiError = class extends Error {
  constructor(verb, message, status = 0, code = "") {
    super(message);
    this.name = "PanelApiError";
    this.verb = verb;
    this.status = status;
    this.code = code;
  }
};
async function request(verb, payload) {
  const path = `${BASE}/${verb}`;
  let response;
  try {
    response = await fetch(path, {
      method: "POST",
      credentials: "include",
      headers: { "content-type": "application/json" },
      body: JSON.stringify(payload ?? {})
    });
  } catch (cause) {
    throw new PanelApiError(verb, `network request failed: ${cause?.message ?? String(cause)}`);
  }
  let text = "";
  try {
    text = await response.text();
  } catch {
    text = "";
  }
  let body = null;
  if (text !== "") {
    try {
      body = JSON.parse(text);
    } catch {
      body = null;
    }
  }
  const errorCode = typeof body?.error?.code === "string" ? body.error.code : "";
  if (!response.ok) {
    throw new PanelApiError(
      verb,
      body?.error?.message ?? (text !== "" ? text : `HTTP ${response.status}`),
      response.status,
      errorCode
    );
  }
  if (body !== null && body.ok === false) {
    throw new PanelApiError(verb, body?.error?.message ?? "request was rejected", response.status, errorCode);
  }
  return body !== null && typeof body === "object" && "data" in body ? body.data : body;
}
var statusPromise = null;
function loadStatus() {
  if (statusPromise === null) {
    statusPromise = request("status").catch((error) => {
      statusPromise = null;
      throw error;
    });
  }
  return statusPromise;
}
function readStatus() {
  statusPromise = request("status").catch((error) => {
    statusPromise = null;
    throw error;
  });
  return statusPromise;
}
var settingsPromise = null;
function loadSettings() {
  if (settingsPromise === null) {
    settingsPromise = request("settings/get").then((data) => data?.settings ?? data ?? {}).catch((error) => {
      settingsPromise = null;
      throw error;
    });
  }
  return settingsPromise;
}
function readSettings() {
  settingsPromise = request("settings/get").then((data) => data?.settings ?? data ?? {}).catch((error) => {
    settingsPromise = null;
    throw error;
  });
  return settingsPromise;
}
var sessionPanelEnabled = null;
var sessionPanelPromise = null;
function getSessionPanelEnabled() {
  if (sessionPanelEnabled !== null) return Promise.resolve(sessionPanelEnabled);
  if (sessionPanelPromise === null) {
    sessionPanelPromise = loadSettings().then((settings) => {
      sessionPanelEnabled = settings?.ui?.sessionPanel !== false;
      return sessionPanelEnabled;
    }).catch(() => {
      sessionPanelEnabled = true;
      return true;
    });
  }
  return sessionPanelPromise;
}
var api = {
  loadStatus,
  readStatus,
  list: (params) => request("list", params),
  update: (payload) => request("update", payload),
  delete: (payload) => request("delete", payload),
  // Forget: delete the memory AND record its text so promotion cannot bring it back.
  forget: (id) => request("forget", { id }),
  // Purge: archive every memory to JSONL then delete it. The host refuses
  // anything but the literal confirmation string.
  purge: (confirm) => request("purge", { confirm }),
  history: (id) => request("history", { id }),
  stats: () => request("stats", {}),
  profile: () => request("profile", {}),
  metrics: (minutes) => request("metrics", typeof minutes === "number" ? { minutes } : {}),
  recentActivity: (limit) => request("activity/recent", typeof limit === "number" ? { limit } : {}),
  // Removes everything the plugin stored, including the venv.
  erase: (bytes) => request("erase", { confirm: "ERASE", acknowledgeBytes: bytes }),
  dataUsage: () => request("dataUsage", {}),
  // Recall explanation: why (if ever) the host injected this memory.
  explain: (id) => request("explain", { id }),
  // Which memories appear in the recall log at all, and the text injected at one
  // recall timestamp (used by the activity feed).
  explained: () => request("explained"),
  injected: (at) => request("injected", { at }),
  // Duplicate cleanup: scan groups, then merge one group per call.
  duplicates: (tier) => request("duplicates", typeof tier === "string" && tier !== "" ? { tier } : {}),
  merge: (payload) => request("merge", payload),
  search: (payload) => request("search", payload),
  activity: (since) => request("activity", since === void 0 ? {} : { since }),
  start: () => request("start"),
  getSettings: () => request("settings/get"),
  loadSettings,
  readSettings,
  setSettings: (patch) => request("settings/set", { patch }),
  // Workspace and session pickers: `projects` lists the projects the plugin
  // already knows, `sessions` the sessions that hold session-tier memories in
  // one project. Both are read-only views (docs/CONTRACT.md panel routes).
  projects: () => request("projects"),
  // Update check: the host compares the installed version with GitHub releases.
  // Without force the host answers from its 12 h cache; force always refetches.
  updateCheck: (force) => request("update/check", typeof force === "boolean" ? { force } : {}),
  updateInstall: (version) => request("update/install", { version }),
  sessions: (projectKey) => request("sessions", typeof projectKey === "string" && projectKey !== "" ? { projectKey } : {}),
  // MemHub link (docs/CONTRACT.md addendum). Import/pull always target the
  // personal tier on the host; the panel only chooses the source.
  memhubExport: () => request("memhub/export"),
  memhubPull: () => request("memhub/pull"),
  memhubImport: (path) => request("memhub/import", typeof path === "string" && path !== "" ? { path } : {}),
  // SDK-native lossless snapshot backup & restore (hy-memory >= 2.0.16).
  snapshotList: () => request("snapshot/list", {}),
  snapshotExport: (opts) => request("snapshot/export", opts ?? {}),
  snapshotImport: (payload) => request("snapshot/import", payload ?? {})
};

// locale/zh.json
var zh_default = {
  meta: {
    title: "记忆",
    description: "Hy-Memory 双层认知记忆：个人、项目、会话三层记忆，自动召回与沉淀，并在设置中管理与查看。"
  },
  "nav.label": "记忆",
  "section.title": "记忆管理",
  "section.subtitle": "查看与整理个人、项目、会话三层记忆。召回与沉淀由 Hy-Memory 自动完成。",
  "tabs.label": "记忆层级",
  "tabs.personal": "个人",
  "tabs.project": "项目",
  "tabs.session": "会话",
  "counts.item": "{label} {n}",
  "counts.total": "共 {n} 条",
  "search.placeholder": "搜索记忆文件…",
  "common.close": "关闭",
  "common.retry": "重试",
  "common.refresh": "刷新",
  "common.loading": "正在加载…",
  "common.details": "详细信息",
  "common.hideDetails": "收起详情",
  "banner.notReady.title": "Hy-Memory 侧车尚未就绪",
  "banner.notReady.body": "侧车状态：{state}。记忆的召回与沉淀在启动后恢复。",
  "banner.upgrading.title": "正在升级 Hy-Memory 引擎 SDK",
  "banner.upgrading.body": "正在就地更新到 hy-memory {target}，完成后会自动恢复记忆服务。",
  "banner.lastError": "最近错误：{message}",
  "banner.error": "无法读取记忆状态：{message}",
  "banner.start": "启动侧车",
  "banner.starting": "正在启动…",
  "diag.title": "诊断",
  "diag.sidecar": "侧车",
  "diag.model": "模型",
  "diag.embedding": "向量化",
  "diag.mode": "模式",
  "diag.scene": "场景",
  "diag.project": "当前项目",
  "diag.session": "当前会话",
  "diag.dataDir": "数据目录",
  "diag.dataSize": "数据大小",
  "diag.ready": "就绪",
  "diag.notReady": "未就绪",
  "diag.unknown": "未知",
  "diag.local": "本地",
  "diag.remote": "远程",
  "memhub.title": "MemHub 连接",
  "memhub.state": "检测状态",
  "memhub.detected": "已检测到 MemHub",
  "memhub.path": "记忆库位置",
  "memhub.size": "记忆库大小",
  "memhub.explain": "MemHub 是独立产品；导入只会把记忆复制到个人层，不会修改 MemHub 的记忆库。",
  "memhub.export": "导出到 JSON",
  "memhub.exporting": "正在导出…",
  "memhub.pull": "从 MemHub 拉取",
  "memhub.pulling": "正在拉取…",
  "memhub.import": "从文件导入",
  "memhub.importing": "正在导入…",
  "memhub.importPath": "JSON 文件绝对路径",
  "memhub.importPathPlaceholder": "/Users/you/Downloads/hy-memory.json",
  "memhub.importConfirm": "导入",
  "memhub.importCancel": "取消",
  "memhub.pathRequired": "请填写 JSON 文件的绝对路径。",
  "memhub.result.export": "已导出 {count} 条到 {path}",
  "memhub.result.import": "已导入 {imported} 条，跳过 {skipped} 条，失败 {failed} 条",
  "memhub.result.pull": "已从 MemHub 导入 {imported} 条，跳过 {skipped} 条，失败 {failed} 条",
  "memhub.result.path": "文件：{path}",
  "memhub.error.memhub_locked": "MemHub 正在运行并锁定了它的记忆库。请先退出 MemHub 后再试；本次没有做任何修改。",
  "memhub.error.embedding_mismatch": "记忆的向量维度与当前向量化设置不一致，导入已停止。请检查向量化设置后重试。",
  "memhub.error.not_found": "找不到该文件或 MemHub 记忆库，请检查路径后重试。",
  "memhub.error.import_missing": "找不到该 JSON 文件，请检查路径后重试。",
  "memhub.error.memhub_not_detected": "没有找到 MemHub 的记忆库；请先安装并运行一次 MemHub。",
  "memhub.error.generic": "操作失败：{message}",
  "state.ready": "就绪",
  "state.starting": "启动中",
  "state.installing": "安装环境中",
  "state.upgrading": "升级引擎 SDK 中",
  "state.stopped": "已停止",
  "state.error": "错误",
  "state.unknown": "未知",
  "empty.personal": "还没有个人记忆。你在对话中的偏好与事实会自动沉淀到这里。",
  "empty.project": "这个项目还没有记忆。项目相关的决定会沉淀到这里。",
  "empty.session": "当前会话还没有记忆。本轮对话的要点会沉淀到这里。",
  "empty.search": "没有匹配「{query}」的记忆。",
  "empty.hint": "侧栏的「记忆」面板可随时查看当前会话与项目记忆。",
  "list.error": "无法加载记忆：{message}",
  "list.fallback": "搜索服务不可用，已改为本地筛选。",
  "row.noContent": "（无内容）",
  "row.edit": "编辑",
  "row.save": "保存",
  "row.cancel": "取消",
  "row.delete": "删除",
  "row.saving": "保存中…",
  "row.saved": "已保存",
  "row.updatedAt": "更新于 {time}",
  "row.layer": "层级",
  "row.status": "状态",
  "row.project": "项目",
  "row.session": "会话",
  "row.ungrouped": "未分组",
  "row.confirmDelete.title": "删除这条记忆？",
  "row.confirmDelete.body": "这条{tier}记忆将被永久删除，无法恢复。",
  "row.confirmDelete.confirm": "删除",
  "row.confirmDelete.cancel": "取消",
  "row.deleteFailed": "删除失败：{message}",
  "row.saveFailed": "保存失败：{message}",
  "row.emptyContent": "内容不能为空。",
  "activity.title": "写入活动",
  "activity.hint": "每 3 秒刷新一次。",
  "activity.empty": "暂无活动记录。",
  "activity.error": "活动读取失败：{message}",
  "activity.kind.recall": "召回",
  "activity.kind.capture": "沉淀",
  "activity.kind.promote": "晋升",
  "activity.kind.delete": "删除",
  "activity.kind.update": "更新",
  "activity.kind.error": "错误",
  "activity.kind.sidecar": "侧车",
  "activity.tier.personal": "个人",
  "activity.tier.project": "项目",
  "activity.tier.session": "会话",
  "session.tabTitle": "记忆",
  "session.tabDesc": "当前会话与项目的记忆",
  "session.title": "会话记忆",
  "session.projectTitle": "项目记忆",
  "session.empty": "当前会话还没有记忆。",
  "session.emptyProject": "项目还没有记忆。",
  "session.noSession": "没有活动会话。",
  "session.error": "无法加载会话记忆：{message}",
  "time.now": "刚刚",
  "time.minutes": "{n} 分钟前",
  "time.hours": "{n} 小时前",
  "time.days": "{n} 天前",
  "time.months": "{n} 个月前",
  "time.years": "{n} 年前",
  "errorBoundary.title": "记忆面板出错了",
  "errorBoundary.body": "错误已被隔离，设置的其他部分不受影响。",
  "errorBoundary.retry": "重试",
  "master.label": "记忆功能",
  "master.error": "无法切换记忆功能：{message}",
  "project.workspace": "工作区",
  "project.select": "切换工作区",
  "project.empty": "还没有其他工作区。",
  "project.none": "未选择项目",
  "count.memories": "{n} 条记忆",
  "count.items": "{n} 条",
  "files.title": "文件",
  "files.refresh": "刷新文件列表",
  "row.actions": "记忆操作",
  "row.copy": "复制内容",
  "row.copied": "已复制",
  "row.copyFailed": "复制失败",
  "row.untitled": "无标题记忆",
  "session.picker": "会话",
  "session.select": "切换会话",
  "session.emptyPicker": "这个项目还没有会话记忆。",
  "tabs.workspace": "项目与会话",
  "session.all": "全部会话",
  "project.memories": "项目记忆",
  "empty.sessions": "这个项目还没有会话记忆。",
  "session.memories": "会话记忆",
  "pager.total": "共 {n} 条",
  "pager.page": "第 {page} / {pages} 页",
  "pager.prev": "上一页",
  "pager.next": "下一页",
  "pager.size": "每页",
  "memhub.missing": "未检测到 MemHub，安装后可在此同步。",
  "update.repo": "GitHub 仓库",
  "update.check": "检查更新",
  "update.checking": "检查中…",
  "update.latest": "已是最新 · 本地 v{current} / 线上 v{latest}",
  "update.behind": "线上 v{latest} 可用（本地 v{current}）",
  "update.open": "查看",
  "update.failed": "检查更新失败，请稍后再试",
  "diag.memoryTokens": "记忆占用 · 本轮约 {round} tok，累计 {total} tok",
  "update.newVersion": "新版本 v{version}",
  "update.manualHint": "安装需手动进行",
  "row.forget": "永久遗忘",
  "row.confirmForget.title": "永久遗忘这条记忆？",
  "row.confirmForget.body": "这条记忆会从存储中永久删除，并记住它的内容：之后的晋升不会再把它带回来。",
  "row.confirmForget.confirm": "永久遗忘",
  "row.forgetFailed": "遗忘失败：{message}",
  "dupes.action": "整理重复项",
  "dupes.scanning": "扫描中…",
  "dupes.none": "没有重复项",
  "dupes.confirm.title": "整理重复项？",
  "dupes.confirm.body": "将移除 {rows} 条重复记忆（共 {groups} 组），每组保留最新的一条。",
  "dupes.confirm.confirm": "整理",
  "dupes.merging": "正在整理…",
  "dupes.done": "已移除 {n} 条重复记忆",
  "dupes.failed": "操作失败：{message}",
  "row.why": "为什么召回",
  "why.title": "为什么召回",
  "why.query": "匹配的请求",
  "why.tier": "层级",
  "why.score": "相关度",
  "why.rank": "排名",
  "why.at": "时间",
  "why.source": "来源",
  "why.source.semantic": "语义",
  "why.source.lexical": "关键词",
  "why.source.both": "语义 + 关键词",
  "why.never": "这条记忆还没有被召回过",
  "why.failed": "无法读取召回记录：{message}",
  "injected.open": "查看注入文本",
  "injected.title": "这次召回的文本",
  "injected.missing": "这次召回的文本已不在记录里",
  "capture.disabled": "这个项目不记忆",
  "capture.disabledHint": "只停止这个项目之后的新捕获，不会删除已有记忆。",
  "capture.failed": "保存失败：{message}",
  "purge.action": "彻底清除",
  "purge.title": "彻底清除全部记忆？",
  "purge.body": "将归档并删除全部 {n} 条记忆，此操作不可撤销。",
  "purge.hint": "输入 PURGE 以确认",
  "purge.confirm": "全部清除",
  "purge.busy": "正在清除…",
  "purge.done": "已清除 {n} 条并归档",
  "purge.failed": "清除被拒绝：{message}",
  "memhub.paired": "已与 MemHub 配对，同步在 MemHub 面板里开启。",
  "memhub.pairedBroker": "已与 MemHub 配对，本机 broker 运行中，同步在 MemHub 面板里开启。",
  "row.expand": "展开记忆内容",
  "diag.pending": "待写入 {n} 条",
  "diag.pendingHint": "抓取队列积压；数值持续增长说明写入跟不上。",
  "engine.title": "记忆引擎",
  "engine.model": "模型",
  "engine.modelAuto": "跟随 DSH 默认模型（当前 {model}）",
  "engine.maxTokens": "最大 tokens",
  "engine.timeoutMs": "超时（毫秒）",
  "engine.halfLife": "召回半衰期（天）",
  "engine.concurrency": "并发写入",
  "engine.maxPerDrain": "每轮最多处理",
  "engine.disableReasoning": "关闭模型思考模式",
  "engine.save": "保存",
  "engine.saving": "保存中…",
  "engine.saved": "已保存，下一轮生效",
  "engine.failed": "保存失败：{message}",
  "engine.hint": "思考模式会吃掉输出预算，导致写入返回空文本。",
  "engine.maxAttempts": "失败重试上限",
  "engine.modelHint": "「跟随 DSH 默认模型」使用 DSH 当前路由；指定模型则固定用它处理记忆写入。",
  "engine.summaryFollow": "跟随 DSH 默认 · {model}",
  "engine.summaryPinned": "指定模型 · {model}",
  "engine.currentOption": "当前配置 · {provider}/{model}",
  "update.localOnly": "本地 v{current}",
  "update.install": "更新到 v{version}",
  "update.installing": "安装中…",
  "update.installed": "v{version} 已安装，重启 DSH 后生效",
  "update.installFailed": "安装失败",
  "project.loading": "载入中…",
  "usage.title": "用量",
  "usage.modelLine": "记忆引擎使用模型：{model}",
  "usage.recalls": "召回次数",
  "usage.recallsHint": "累计注入",
  "usage.items": "注入条目",
  "usage.itemsHint": "累计",
  "usage.tokens": "注入 tokens",
  "usage.tokensHint": "估算",
  "usage.lexical": "字面兜底",
  "usage.lexicalHint": "语义不足时的次数",
  "usage.modelFailing": "模型连续失败 {count} 次（{code}），建议在「记忆引擎」里换一个模型",
  "usage.modelFailing.outputTruncated": "模型连续失败 {count} 次（{code}）：输出达到 token 上限被截断，建议在「记忆引擎」调大「最大 tokens」或开启「关闭模型思考模式」",
  "usage.modelFailing.emptyResponse": "模型连续失败 {count} 次（{code}）：模型返回空文本（常见于思考模式耗尽输出预算），建议开启「关闭模型思考模式」或换模型",
  "usage.modelFailing.embeddingFailed": "模型连续失败 {count} 次（{code}）：向量嵌入调用失败，请检查嵌入配置或网络后重试",
  "usage.modelFailing.reconcileFailed": "模型连续失败 {count} 次（{code}）：记忆整理返回格式异常，建议在「记忆引擎」换用指令遵循更稳定的模型",
  "usage.modelFailing.llmUnavailable": "模型连续失败 {count} 次（{code}）：模型接口暂不可达，请检查网关或 API Key 配置",
  "usage.modelFailing.llmError": "模型连续失败 {count} 次（{code}）：模型请求失败（常见为上游过载/限流或参数不兼容），可在「记忆引擎」换模型或稍后重试",
  "usage.modelFailing.detail": "详情：{detail}",
  "usage.intro": "记忆引擎在本进程里的调用量与注入开销。模型在下方「记忆引擎」里选择。",
  "engine.modelEmpty": "这个 profile 没有可用的模型",
  "erase.action": "清除全部数据",
  "erase.title": "删除所有记忆数据？",
  "erase.body": "这会删除这个插件保存的一切：三层记忆、向量库、日志、设置，以及它的 Python 环境。DSH 与你的会话不受影响，但这个插件会回到刚安装的状态。删除后无法撤销。",
  "erase.measuring": "正在统计占用…",
  "erase.usage": "将删除 {size}，位置：{path}",
  "erase.hint": "输入 ERASE 确认",
  "erase.confirm": "永久删除",
  "erase.busy": "删除中…",
  "usage.writes": "写入次数",
  "usage.writesHint": "累计",
  "usage.writeTokens": "写入 tokens",
  "usage.writeTokensHint": "SDK 实测",
  "usage.promptTokens": "输入 tokens",
  "usage.promptHint": "提炼提示词",
  "usage.completionTokens": "输出 tokens",
  "usage.completionHint": "提炼结果",
  "usage.daysRecalls": "近 7 天召回 tokens",
  "usage.daysWrites": "近 7 天写入 tokens",
  "tabs.engine": "引擎与用量",
  "diag.engineTotal": "引擎记忆总数",
  "diag.engineScene": "引擎 · {scene}",
  "diag.engineRequests": "引擎请求（近 1 小时）",
  "diag.engineRequestValue": "完成 {done} · 失败 {failed} · 进行中 {active}",
  "diag.engineLatency": "平均处理耗时",
  "activity.sourcePlugin": "面板事件",
  "activity.sourceEngine": "引擎事件",
  "narrative.title": "本次会话摘要",
  "narrative.empty": "会话结束后，引擎会把这段工作写成一段摘要。",
  "profile.title": "个人画像",
  "profile.field.name": "称呼",
  "profile.field.age": "年龄",
  "profile.field.location": "所在地",
  "profile.field.occupation": "职业",
  "profile.field.employer": "公司",
  "profile.field.role": "角色",
  "profile.field.languages": "语言",
  "profile.field.frameworks": "框架",
  "profile.field.tools": "工具",
  "profile.field.platforms": "平台",
  "profile.field.projects": "项目",
  "profile.field.conventions": "约定",
  "profile.field.preferences": "偏好",
  "why.usage": "是否被使用",
  "why.usage.likely_used": "回复里出现了这条记忆的内容",
  "why.usage.no_overlap": "回复里没看到这条记忆的内容",
  "why.usage.unknown": "无法判断（记忆太短）",
  "diag.maintenance": "上次整理",
  "diag.maintenanceValue": "{time} · 合并 {n} 条重复",
  "diag.sdkVersion": "引擎 SDK 版本",
  "diag.sdkBehind": "当前运行引擎 SDK v{current}（目标 v{target}），可重试升级。",
  "diag.sdkUpgradeFailed": "引擎 SDK 升级到 v{target} 失败（当前已回退继续运行 v{current}）：{error}",
  "diag.sdkRetryUpgrade": "重试升级",
  "engine.outputTokenParam": "输出上限参数",
  "engine.outputTokenHint": "默认使用 max_tokens；仅当所选模型或网关报错不接受 max_tokens（如部分 OpenAI 推理模型）时切换为 max_completion_tokens。",
  "snapshot.export": "无损备份",
  "snapshot.exporting": "备份中…",
  "snapshot.exported": "已无损备份 {n} 条记忆（{size}）至 {path}",
  "snapshot.copyPath": "复制路径",
  "snapshot.import": "从备份恢复",
  "snapshot.importTitle": "从无损备份恢复记忆",
  "snapshot.importBody": "保留原始 ID、层级、画像与向量，跳过重复嵌入，用于本机迁移或回滚（跨应用纯文本同步请用下方 MemHub）。默认要求当前记忆库为空以防误覆盖。",
  "snapshot.recentLabel": "最近备份（点击选择）",
  "snapshot.recentEmpty": "snapshots 目录下还没有备份文件，可先点击「无损备份」或手动填入路径。",
  "snapshot.itemSummary": "{n} 条 · {size}",
  "snapshot.pathLabel": "备份文件路径",
  "snapshot.pathPlaceholder": "~/.dsh/integrations/hy-memory/snapshots/hy-memory-snapshot-….json",
  "snapshot.allowNonEmpty": "允许向非空记忆库合并写入",
  "snapshot.importConfirm": "开始恢复",
  "snapshot.importing": "恢复中…",
  "snapshot.imported": "已恢复 {n} 条记忆（重嵌 {reEmbedded} 条）",
  "snapshot.pathRequired": "请填写备份文件路径",
  "snapshot.error.notEmpty": "当前记忆库非空：请先清除或勾选「允许向非空记忆库合并写入」",
  "snapshot.error.missing": "找不到该备份文件，请检查路径",
  "snapshot.error.embeddingMismatch": "备份向量维度与当前嵌入模型不一致",
  "snapshot.error.userMismatch": "备份所属用户与当前配置不一致"
};

// locale/en.json
var en_default = {
  meta: {
    title: "Memory",
    description: "Hy-Memory dual-system cognitive memory with personal, project and session tiers, automatic recall and capture, managed in Settings."
  },
  "nav.label": "Memory",
  "section.title": "Memory management",
  "section.subtitle": "Review and tidy personal, project and session memories. Hy-Memory recalls and captures them automatically.",
  "tabs.label": "Memory tiers",
  "tabs.personal": "Personal",
  "tabs.project": "Project",
  "tabs.session": "Session",
  "counts.item": "{label} {n}",
  "counts.total": "{n} total",
  "search.placeholder": "Search memory files…",
  "common.close": "Close",
  "common.retry": "Retry",
  "common.refresh": "Refresh",
  "common.loading": "Loading…",
  "common.details": "Details",
  "common.hideDetails": "Hide details",
  "banner.notReady.title": "Hy-Memory sidecar is not ready",
  "banner.notReady.body": "Sidecar state: {state}. Recall and capture resume after it starts.",
  "banner.upgrading.title": "Upgrading Hy-Memory engine SDK",
  "banner.upgrading.body": "Updating in place to hy-memory {target}; memory resumes automatically once done.",
  "banner.lastError": "Last error: {message}",
  "banner.error": "Could not read memory status: {message}",
  "banner.start": "Start sidecar",
  "banner.starting": "Starting…",
  "diag.title": "Diagnostics",
  "diag.sidecar": "Sidecar",
  "diag.model": "Model",
  "diag.embedding": "Embedding",
  "diag.mode": "Mode",
  "diag.scene": "Scene",
  "diag.project": "Current project",
  "diag.session": "Current session",
  "diag.dataDir": "Data directory",
  "diag.dataSize": "Data size",
  "diag.ready": "Ready",
  "diag.notReady": "Not ready",
  "diag.unknown": "Unknown",
  "diag.local": "Local",
  "diag.remote": "Remote",
  "memhub.title": "MemHub link",
  "memhub.state": "Detection",
  "memhub.detected": "MemHub detected",
  "memhub.path": "Store location",
  "memhub.size": "Store size",
  "memhub.explain": "MemHub is a separate product; importing only copies memories into the personal tier and never changes MemHub's store.",
  "memhub.export": "Export to JSON",
  "memhub.exporting": "Exporting…",
  "memhub.pull": "Pull from MemHub",
  "memhub.pulling": "Pulling…",
  "memhub.import": "Import from file",
  "memhub.importing": "Importing…",
  "memhub.importPath": "Absolute path to the JSON file",
  "memhub.importPathPlaceholder": "/Users/you/Downloads/hy-memory.json",
  "memhub.importConfirm": "Import",
  "memhub.importCancel": "Cancel",
  "memhub.pathRequired": "Enter the absolute path to a JSON file.",
  "memhub.result.export": "Exported {count} memories to {path}",
  "memhub.result.import": "Imported {imported}, skipped {skipped}, failed {failed}",
  "memhub.result.pull": "Pulled {imported} memories from MemHub, skipped {skipped}, failed {failed}",
  "memhub.result.path": "File: {path}",
  "memhub.error.memhub_locked": "MemHub is running and holds its memory store locked. Quit MemHub and try again; nothing was changed.",
  "memhub.error.embedding_mismatch": "The memories' embedding dimensions do not match the current embedding settings, so the import stopped. Check the embedding settings and retry.",
  "memhub.error.not_found": "That file or the MemHub memory store was not found. Check the path and try again.",
  "memhub.error.import_missing": "That JSON file was not found. Check the path and try again.",
  "memhub.error.memhub_not_detected": "No MemHub memory store was found. Install and run MemHub once first.",
  "memhub.error.generic": "The action failed: {message}",
  "state.ready": "Ready",
  "state.starting": "Starting",
  "state.installing": "Installing environment",
  "state.upgrading": "Upgrading engine SDK",
  "state.stopped": "Stopped",
  "state.error": "Error",
  "state.unknown": "Unknown",
  "empty.personal": "No personal memories yet. Preferences and facts from your conversations settle here.",
  "empty.project": "No project memories yet. Decisions about this project settle here.",
  "empty.session": "No memories in this session yet. Key points from this conversation settle here.",
  "empty.search": "No memories match “{query}”.",
  "empty.hint": "The Memory tab in the right sidebar shows the current session and project memories.",
  "list.error": "Could not load memories: {message}",
  "list.fallback": "Search is unavailable; showing a local filter instead.",
  "row.noContent": "(empty)",
  "row.edit": "Edit",
  "row.save": "Save",
  "row.cancel": "Cancel",
  "row.delete": "Delete",
  "row.saving": "Saving…",
  "row.saved": "Saved",
  "row.updatedAt": "Updated {time}",
  "row.layer": "Layer",
  "row.status": "Status",
  "row.project": "Project",
  "row.session": "Session",
  "row.ungrouped": "Ungrouped",
  "row.confirmDelete.title": "Delete this memory?",
  "row.confirmDelete.body": "This {tier} memory will be permanently deleted and cannot be restored.",
  "row.confirmDelete.confirm": "Delete",
  "row.confirmDelete.cancel": "Cancel",
  "row.deleteFailed": "Delete failed: {message}",
  "row.saveFailed": "Save failed: {message}",
  "row.emptyContent": "Content cannot be empty.",
  "activity.title": "Write activity",
  "activity.hint": "Refreshes every 3 seconds.",
  "activity.empty": "No activity yet.",
  "activity.error": "Could not read activity: {message}",
  "activity.kind.recall": "Recall",
  "activity.kind.capture": "Capture",
  "activity.kind.promote": "Promote",
  "activity.kind.delete": "Delete",
  "activity.kind.update": "Update",
  "activity.kind.error": "Error",
  "activity.kind.sidecar": "Sidecar",
  "activity.tier.personal": "Personal",
  "activity.tier.project": "Project",
  "activity.tier.session": "Session",
  "session.tabTitle": "Memory",
  "session.tabDesc": "Current session and project memories",
  "session.title": "Session memory",
  "session.projectTitle": "Project memory",
  "session.empty": "No memories in this session yet.",
  "session.emptyProject": "No project memories yet.",
  "session.noSession": "No active session.",
  "session.error": "Could not load session memories: {message}",
  "time.now": "just now",
  "time.minutes": "{n}m ago",
  "time.hours": "{n}h ago",
  "time.days": "{n}d ago",
  "time.months": "{n}mo ago",
  "time.years": "{n}y ago",
  "errorBoundary.title": "The memory panel hit an error",
  "errorBoundary.body": "The error is contained; the rest of Settings keeps working.",
  "errorBoundary.retry": "Retry",
  "master.label": "Memory",
  "master.error": "Could not switch memory: {message}",
  "project.workspace": "Workspaces",
  "project.select": "Switch workspace",
  "project.empty": "No workspaces yet.",
  "project.none": "No project selected",
  "count.memories": "{n} memories",
  "count.items": "{n} items",
  "files.title": "Files",
  "files.refresh": "Refresh files",
  "row.actions": "Memory actions",
  "row.copy": "Copy content",
  "row.copied": "Copied",
  "row.copyFailed": "Copy failed",
  "row.untitled": "Untitled memory",
  "session.picker": "Sessions",
  "session.select": "Switch session",
  "session.emptyPicker": "No session memories in this project yet.",
  "tabs.workspace": "Project & sessions",
  "session.all": "All sessions",
  "project.memories": "Project memories",
  "empty.sessions": "No session memories in this project yet.",
  "session.memories": "Session memories",
  "pager.total": "{n} total",
  "pager.page": "Page {page} of {pages}",
  "pager.prev": "Previous page",
  "pager.next": "Next page",
  "pager.size": "Per page",
  "memhub.missing": "MemHub is not installed. Install it to sync memories here.",
  "update.repo": "GitHub repository",
  "update.check": "Check for updates",
  "update.checking": "Checking…",
  "update.latest": "Up to date · local v{current} / published v{latest}",
  "update.behind": "Published v{latest} available (local v{current})",
  "update.open": "View",
  "update.failed": "Update check failed, try again later",
  "diag.memoryTokens": "Memory footprint · about {round} tok this round, {total} tok total",
  "update.newVersion": "v{version} available",
  "update.manualHint": "Install manually",
  "row.forget": "Forget permanently",
  "row.confirmForget.title": "Forget this memory permanently?",
  "row.confirmForget.body": "The memory is deleted from the store and its text is remembered, so promotion will not bring it back.",
  "row.confirmForget.confirm": "Forget permanently",
  "row.forgetFailed": "Forget failed: {message}",
  "dupes.action": "Clean up duplicates",
  "dupes.scanning": "Scanning…",
  "dupes.none": "No duplicates",
  "dupes.confirm.title": "Clean up duplicates?",
  "dupes.confirm.body": "This removes {rows} duplicate memories across {groups} groups, keeping the newest one in each group.",
  "dupes.confirm.confirm": "Clean up",
  "dupes.merging": "Cleaning up…",
  "dupes.done": "Removed {n} duplicate memories",
  "dupes.failed": "Action failed: {message}",
  "row.why": "Why recalled",
  "why.title": "Why was this recalled",
  "why.query": "Matched request",
  "why.tier": "Tier",
  "why.score": "Score",
  "why.rank": "Rank",
  "why.at": "When",
  "why.source": "Source",
  "why.source.semantic": "Semantic",
  "why.source.lexical": "Keyword",
  "why.source.both": "Semantic + keyword",
  "why.never": "This memory has not been recalled yet",
  "why.failed": "Could not read the recall record: {message}",
  "injected.open": "View injected text",
  "injected.title": "Text injected by this recall",
  "injected.missing": "This recall’s text is no longer in the log",
  "capture.disabled": "Don’t remember this project",
  "capture.disabledHint": "Stops new captures for this project only; existing memories are kept.",
  "capture.failed": "Could not save: {message}",
  "purge.action": "Purge everything",
  "purge.title": "Purge every memory?",
  "purge.body": "This archives and deletes all {n} memories. It cannot be undone.",
  "purge.hint": "Type PURGE to confirm",
  "purge.confirm": "Purge all",
  "purge.busy": "Purging…",
  "purge.done": "Purged {n} memories and archived them",
  "purge.failed": "Purge refused: {message}",
  "memhub.paired": "Paired with MemHub; turn sync on in the MemHub panel.",
  "memhub.pairedBroker": "Paired with MemHub, local broker running; turn sync on in the MemHub panel.",
  "row.expand": "Expand memory content",
  "diag.pending": "{n} pending writes",
  "diag.pendingHint": "Capture backlog; a growing number means writes cannot keep up.",
  "engine.title": "Memory engine",
  "engine.model": "Model",
  "engine.modelAuto": "Follow the DSH default (currently {model})",
  "engine.maxTokens": "Max tokens",
  "engine.timeoutMs": "Timeout (ms)",
  "engine.halfLife": "Recall half-life (days)",
  "engine.concurrency": "Concurrent writes",
  "engine.maxPerDrain": "Per-drain cap",
  "engine.disableReasoning": "Disable the model's thinking mode",
  "engine.save": "Save",
  "engine.saving": "Saving…",
  "engine.saved": "Saved; applies next round",
  "engine.failed": "Could not save: {message}",
  "engine.hint": "Thinking spends the output budget and the write comes back empty.",
  "engine.maxAttempts": "Retry limit per job",
  "engine.modelHint": "Following the DSH default uses whatever route DSH currently selects; a pinned model is always used for memory writes.",
  "engine.summaryFollow": "Following DSH default · {model}",
  "engine.summaryPinned": "Pinned model · {model}",
  "engine.currentOption": "Current setting · {provider}/{model}",
  "update.localOnly": "Local v{current}",
  "update.install": "Update to v{version}",
  "update.installing": "Installing…",
  "update.installed": "v{version} installed — restart DSH to apply",
  "update.installFailed": "Install failed",
  "project.loading": "Loading…",
  "usage.title": "Usage",
  "usage.modelLine": "Memory engine model: {model}",
  "usage.recalls": "Recalls",
  "usage.recallsHint": "total injections",
  "usage.items": "Items injected",
  "usage.itemsHint": "cumulative",
  "usage.tokens": "Injected tokens",
  "usage.tokensHint": "estimated",
  "usage.lexical": "Lexical fallback",
  "usage.lexicalHint": "when semantic recall came up short",
  "usage.modelFailing": "The model failed {count} times in a row ({code}); switch it under Memory engine",
  "usage.modelFailing.outputTruncated": "Model failed {count} times in a row ({code}): output hit the token cap — raise Max tokens or disable thinking under Memory engine",
  "usage.modelFailing.emptyResponse": "Model failed {count} times in a row ({code}): empty reply (often thinking spending the whole budget) — disable thinking or pick another model",
  "usage.modelFailing.embeddingFailed": "Model failed {count} times in a row ({code}): embedding request failed — check embedding settings or network",
  "usage.modelFailing.reconcileFailed": "Model failed {count} times in a row ({code}): malformed reconcile output — try a stronger instruction-following model",
  "usage.modelFailing.llmUnavailable": "Model failed {count} times in a row ({code}): model endpoint unreachable — check gateway and API key",
  "usage.modelFailing.llmError": "Model failed {count} times in a row ({code}): upstream model request failed (often provider overload, rate limit, or unsupported params) — switch model under Memory engine or retry later",
  "usage.modelFailing.detail": "Detail: {detail}",
  "usage.intro": "What the memory engine did in this process and what it injected. The model is chosen under Memory engine below.",
  "engine.modelEmpty": "This profile offers no models",
  "erase.action": "Erase all data",
  "erase.title": "Delete all memory data?",
  "erase.body": "This removes everything the plugin stored: all three tiers, the vector store, logs, settings, and its Python environment. DSH and your conversations are unaffected, but the plugin returns to a freshly installed state. This cannot be undone.",
  "erase.measuring": "Measuring disk usage…",
  "erase.usage": "Will delete {size} at {path}",
  "erase.hint": "Type ERASE to confirm",
  "erase.confirm": "Erase permanently",
  "erase.busy": "Erasing…",
  "usage.writes": "Writes",
  "usage.writesHint": "cumulative",
  "usage.writeTokens": "Write tokens",
  "usage.writeTokensHint": "measured by the SDK",
  "usage.promptTokens": "Input tokens",
  "usage.promptHint": "extraction prompt",
  "usage.completionTokens": "Output tokens",
  "usage.completionHint": "extraction result",
  "usage.daysRecalls": "Recall tokens, last 7 days",
  "usage.daysWrites": "Write tokens, last 7 days",
  "tabs.engine": "Engine",
  "diag.engineTotal": "Memories in the engine",
  "diag.engineScene": "Engine · {scene}",
  "diag.engineRequests": "Engine requests (last hour)",
  "diag.engineRequestValue": "{done} done · {failed} failed · {active} active",
  "diag.engineLatency": "Average handling time",
  "activity.sourcePlugin": "Panel events",
  "activity.sourceEngine": "Engine events",
  "narrative.title": "Session summary",
  "narrative.empty": "When a session ends, the engine writes a short summary of it.",
  "profile.title": "Profile",
  "profile.field.name": "Name",
  "profile.field.age": "Age",
  "profile.field.location": "Location",
  "profile.field.occupation": "Occupation",
  "profile.field.employer": "Employer",
  "profile.field.role": "Role",
  "profile.field.languages": "Languages",
  "profile.field.frameworks": "Frameworks",
  "profile.field.tools": "Tools",
  "profile.field.platforms": "Platforms",
  "profile.field.projects": "Projects",
  "profile.field.conventions": "Conventions",
  "profile.field.preferences": "Preferences",
  "why.usage": "Used in the reply",
  "why.usage.likely_used": "the reply reused this memory",
  "why.usage.no_overlap": "no overlap found in the reply",
  "why.usage.unknown": "not judgeable (memory too short)",
  "diag.maintenance": "Last clean-up",
  "diag.maintenanceValue": "{time} · merged {n} duplicates",
  "diag.sdkVersion": "Engine SDK version",
  "diag.sdkBehind": "Running engine SDK v{current} (target v{target}). You can retry the upgrade.",
  "diag.sdkUpgradeFailed": "Engine SDK upgrade to v{target} failed (still running on v{current}): {error}",
  "diag.sdkRetryUpgrade": "Retry upgrade",
  "engine.outputTokenParam": "Output token parameter",
  "engine.outputTokenHint": "Defaults to max_tokens; switch to max_completion_tokens only when the selected model or gateway rejects max_tokens (e.g. some OpenAI reasoning models).",
  "snapshot.export": "Lossless backup",
  "snapshot.exporting": "Backing up…",
  "snapshot.exported": "Backed up {n} memories ({size}) to {path}",
  "snapshot.copyPath": "Copy path",
  "snapshot.import": "Restore backup",
  "snapshot.importTitle": "Restore memories from lossless backup",
  "snapshot.importBody": "Preserves original IDs, layers, profile and vectors without re-embedding, for local migration or rollback (use MemHub below for plain-text cross-app sync). Requires an empty store by default to prevent accidental overwrites.",
  "snapshot.recentLabel": "Recent backups (click to select)",
  "snapshot.recentEmpty": "No backups in snapshots/ yet — run Lossless backup first or enter a path manually.",
  "snapshot.itemSummary": "{n} memories · {size}",
  "snapshot.pathLabel": "Backup file path",
  "snapshot.pathPlaceholder": "~/.dsh/integrations/hy-memory/snapshots/hy-memory-snapshot-….json",
  "snapshot.allowNonEmpty": "Allow merging into a non-empty store",
  "snapshot.importConfirm": "Restore",
  "snapshot.importing": "Restoring…",
  "snapshot.imported": "Restored {n} memories ({reEmbedded} re-embedded)",
  "snapshot.pathRequired": "Please enter a backup file path",
  "snapshot.error.notEmpty": "Store is not empty: purge first or enable merging into a non-empty store",
  "snapshot.error.missing": "Backup file not found; check the path",
  "snapshot.error.embeddingMismatch": "Backup embedding dimensions do not match the active embedder",
  "snapshot.error.userMismatch": "Backup user_id does not match the current user"
};

// client-src/locale.js
var NS = "hy-memory";
function strings(catalog) {
  const out = {};
  for (const [key, value] of Object.entries(catalog ?? {})) {
    if (typeof value === "string") out[key] = value;
  }
  return out;
}
var dictionaries = {
  zh: strings(zh_default),
  en: strings(en_default)
};

// client-src/nav.js
function hideForeignNavIcons(doc, attr) {
  if (!doc || typeof doc.querySelectorAll !== "function") return [];
  const hidden = [];
  for (const label of doc.querySelectorAll(".hm-navLabel")) {
    const row = typeof label.closest === "function" ? label.closest('button, a, [role="menuitem"], li') : null;
    if (!row || typeof row.querySelectorAll !== "function") continue;
    for (const svg of row.querySelectorAll("svg")) {
      if (typeof svg.closest === "function" && svg.closest(".hm-navGlyph") !== null) continue;
      let slot = svg;
      while (slot.parentElement && slot.parentElement !== row) slot = slot.parentElement;
      if (typeof slot.querySelector === "function" && slot.querySelector(".hm-navGlyph") !== null) continue;
      if (typeof slot.getAttribute === "function" && slot.getAttribute(attr) === "1") continue;
      if (typeof slot.setAttribute === "function") slot.setAttribute(attr, "1");
      if (slot.style !== void 0) slot.style.display = "none";
      hidden.push(slot);
    }
  }
  return hidden;
}

// client-src/panel.js
var React2 = __toESM(require("react"), 1);

// client-src/ui.js
var React = __toESM(require("react"), 1);
var h = React.createElement;
var seed = (() => {
  try {
    return typeof require === "function" ? require("@deepseek-ai/dsh-client-ui-primitives") : null;
  } catch {
    return null;
  }
})();
function pick(name, fallback) {
  const candidate = seed?.[name];
  return typeof candidate === "function" ? candidate : fallback;
}
function FallbackButton({ variant = "ghost", size = "md", icon, children, className, type, ...rest }) {
  return h("button", {
    ...rest,
    type: type ?? "button",
    className: `hm-btn hm-btn-${variant} hm-btn-${size}${className ? ` ${className}` : ""}`
  }, icon != null ? h("span", { className: "hm-btnIcon", "aria-hidden": "true" }, icon) : null, children);
}
function FallbackInput({ icon, className, ...rest }) {
  return h(
    "span",
    { className: `hm-inputWrap${className ? ` ${className}` : ""}` },
    icon != null ? h("span", { className: "hm-inputIcon", "aria-hidden": "true" }, icon) : null,
    h("input", { ...rest, className: "hm-input" })
  );
}
function FallbackTag({ tone = "outline", className, children }) {
  return h("span", { className: `hm-tag${className ? ` ${className}` : ""}`, "data-tone": tone }, children);
}
function FallbackStateDot({ state, className }) {
  return h("span", { className: `hm-dot${className ? ` ${className}` : ""}`, "data-state": state, "aria-hidden": "true" });
}
function FallbackSegmentedTabs({ items = [], value, onChange, label, className }) {
  return h(
    "div",
    { role: "tablist", "aria-label": label, className: `hm-tabs${className ? ` ${className}` : ""}` },
    items.map((item) => h("button", {
      key: item.value,
      type: "button",
      role: "tab",
      id: item.id,
      "aria-selected": item.value === value ? "true" : "false",
      "aria-controls": item.panelId,
      tabIndex: item.value === value ? 0 : -1,
      className: "hm-tab",
      onClick: () => {
        onChange(item.value);
      }
    }, item.label))
  );
}
function FallbackDisclosureRow({ icon, title, open, expandable, onToggle, headerAccessory, children }) {
  return h(
    "div",
    { className: "hm-disclosure" },
    h(
      "div",
      { className: "hm-disclosureHead" },
      h(
        "button",
        {
          type: "button",
          className: "hm-disclosureToggle",
          "aria-expanded": open ? "true" : "false",
          disabled: !expandable,
          onClick: () => {
            onToggle();
          }
        },
        icon != null ? h("span", { className: "hm-disclosureIcon", "aria-hidden": "true" }, icon) : null,
        h("span", { className: "hm-disclosureTitle" }, title),
        h("span", { className: "hm-disclosureChevron", "aria-hidden": "true" }, open ? "▾" : "▸")
      ),
      headerAccessory
    ),
    open ? h("div", { className: "hm-disclosureBody" }, children) : null
  );
}
function FallbackModal({ open, onClose, title, closeLabel, description, children, footer }) {
  React.useEffect(() => {
    if (!open) return void 0;
    const onKeyDown = (event) => {
      if (event.key === "Escape") onClose();
    };
    if (typeof document !== "undefined") document.addEventListener("keydown", onKeyDown);
    return () => {
      if (typeof document !== "undefined") document.removeEventListener("keydown", onKeyDown);
    };
  }, [open, onClose]);
  if (!open) return null;
  return h(
    "div",
    { className: "hm-modalRoot", role: "presentation" },
    h("div", { className: "hm-modalMask", "aria-hidden": "true", onClick: onClose }),
    h(
      "div",
      { className: "hm-modalDialog", role: "dialog", "aria-modal": "true", "aria-label": title },
      h(
        "div",
        { className: "hm-modalHeader" },
        h("h2", { className: "hm-modalTitle" }, title),
        h("button", { type: "button", className: "hm-modalClose", "aria-label": closeLabel, onClick: onClose }, "×")
      ),
      description != null ? h("p", { className: "hm-modalDescription" }, description) : null,
      h("div", { className: "hm-modalBody" }, children),
      footer != null ? h("div", { className: "hm-modalFooter" }, footer) : null
    )
  );
}
function FallbackTooltip({ label, children }) {
  if (typeof label !== "string" || label === "") return children;
  return h("span", { className: "hm-tip", title: label }, children);
}
var ICON_PATHS = {
  brain: [
    "M12 4.6C11.2 3.2 9.5 2.5 8 3.1 6.5 3.7 5.7 5.3 6.1 6.8 4.7 7.3 3.8 8.7 4 10.2c.1.8.5 1.5 1.1 2-1 .8-1.3 2.3-.6 3.4.5.8 1.4 1.3 2.3 1.3.4 1.7 2 2.9 3.7 2.7 1.1-.1 2-.7 2.5-1.6",
    "M12 4.6c.8-1.4 2.5-2.1 4-1.5 1.5.6 2.3 2.2 1.9 3.7 1.4.5 2.3 1.9 2.1 3.4-.1.8-.5 1.5-1.1 2 1 .8 1.3 2.3.6 3.4-.5.8-1.4 1.3-2.3 1.3-.4 1.7-2 2.9-3.7 2.7-1.1-.1-2-.7-2.5-1.6",
    "M12 4.6v15.2",
    "M9.6 7.4c.9.2 1.6.9 1.8 1.8M7.9 11.1c.8.1 1.5.6 1.9 1.3M9.3 15.2c.8 0 1.5.4 2 1",
    "M14.4 7.4c-.9.2-1.6.9-1.8 1.8M16.1 11.1c-.8.1-1.5.6-1.9 1.3M14.7 15.2c-.8 0-1.5.4-2 1"
  ],
  folder: ["M22 19a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h5l2 3h9a2 2 0 0 1 2 2z"],
  file: ["M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z", "M14 2v6h6", "M16 13H8M16 17H8M10 9H8"],
  chevronDown: ["m6 9 6 6 6-6"],
  chevronLeft: ["m15 18-6-6 6-6"],
  chevronRight: ["m9 18 6-6-6-6"],
  check: ["M20 6 9 17l-5-5"],
  search: ["M11 19a8 8 0 1 0 0-16 8 8 0 0 0 0 16Z", "M21 21l-4.35-4.35"],
  refresh: ["M23 4v6h-6", "M20.49 15a9 9 0 1 1-2.12-9.36L23 10"],
  hash: ["M4 9h16M4 15h16M10 3 8 21M16 3l-2 18"]
};
function GitHubMark(props) {
  const size = typeof props.size === "number" ? props.size : 16;
  return h("svg", {
    className: props.className,
    viewBox: "0 0 16 16",
    width: size,
    height: size,
    fill: "currentColor",
    "aria-hidden": "true",
    focusable: "false"
  }, h("path", {
    d: "M8 0C3.58 0 0 3.58 0 8c0 3.54 2.29 6.53 5.47 7.59.4.07.55-.17.55-.38 0-.19-.01-.82-.01-1.49-2.01.37-2.53-.49-2.69-.94-.09-.23-.48-.94-.82-1.13-.28-.15-.68-.52-.01-.53.63-.01 1.08.58 1.23.82.72 1.21 1.87.87 2.33.66.07-.52.28-.87.51-1.07-1.78-.2-3.64-.89-3.64-3.95 0-.87.31-1.59.82-2.15-.08-.2-.36-1.02.08-2.12 0 0 .67-.21 2.2.82.64-.18 1.32-.27 2-.27.68 0 1.36.09 2 .27 1.53-1.04 2.2-.82 2.2-.82.44 1.1.16 1.92.08 2.12.51.56.82 1.27.82 2.15 0 3.07-1.87 3.75-3.65 3.95.29.25.54.73.54 1.48 0 1.07-.01 1.93-.01 2.2 0 .21.15.46.55.38A8.013 8.013 0 0 0 16 8c0-4.42-3.58-8-8-8z"
  }));
}
function Icon(props) {
  const name = props.name;
  const size = typeof props.size === "number" ? props.size : 16;
  const strokeWidth = typeof props.strokeWidth === "number" ? props.strokeWidth : 1.6;
  const paths = ICON_PATHS[name] ?? [];
  return h("svg", {
    className: props.className,
    style: props.style,
    viewBox: "0 0 24 24",
    width: size,
    height: size,
    fill: "none",
    stroke: "currentColor",
    strokeWidth,
    strokeLinecap: "round",
    strokeLinejoin: "round",
    "aria-hidden": "true",
    focusable: "false"
  }, paths.map((d, index) => h("path", { key: index, d })));
}
function FallbackSwitch(props) {
  const checked = props.checked === true;
  return h("button", {
    type: "button",
    role: "switch",
    "aria-checked": checked ? "true" : "false",
    "aria-label": props.label,
    title: props.title,
    disabled: props.disabled === true,
    className: "hm-switch",
    onClick: () => {
      if (props.disabled === true) return;
      if (typeof props.onChange === "function") props.onChange(!checked);
    }
  }, h(
    "span",
    { className: "hm-switchTrack", "data-on": checked ? "true" : "false" },
    h("span", { className: "hm-switchThumb" })
  ));
}
function fallbackRelativeTime(at, now) {
  const MINUTE = 6e4;
  const HOUR = 36e5;
  const DAY = 864e5;
  const diff = Math.max(0, now - at);
  if (diff < MINUTE) return { unit: "now", n: 0 };
  if (diff < HOUR) return { unit: "minutes", n: Math.floor(diff / MINUTE) };
  if (diff < DAY) return { unit: "hours", n: Math.floor(diff / HOUR) };
  if (diff < 30 * DAY) return { unit: "days", n: Math.floor(diff / DAY) };
  if (diff < 365 * DAY) return { unit: "months", n: Math.floor(diff / (30 * DAY)) };
  return { unit: "years", n: Math.floor(diff / (365 * DAY)) };
}
var ui = {
  Button: pick("Button", FallbackButton),
  Input: pick("Input", FallbackInput),
  Tag: pick("Tag", FallbackTag),
  StateDot: pick("StateDot", FallbackStateDot),
  SegmentedTabs: pick("SegmentedTabs", FallbackSegmentedTabs),
  DisclosureRow: pick("DisclosureRow", FallbackDisclosureRow),
  Modal: pick("Modal", FallbackModal),
  Tooltip: pick("Tooltip", FallbackTooltip),
  Switch: pick("Switch", FallbackSwitch),
  relativeTime: pick("relativeTime", fallbackRelativeTime),
  primitives: seed !== null
};
function useLocaleSubscription(props) {
  const subscribe = typeof props?.subscribeLocale === "function" ? props.subscribeLocale : emptySubscribe;
  const snapshot = typeof props?.localeSnapshot === "function" ? props.localeSnapshot : emptySnapshot;
  React.useSyncExternalStore(subscribe, snapshot, snapshot);
}
function emptySubscribe() {
  return () => {
  };
}
function emptySnapshot() {
  return "";
}
var PanelErrorBoundary = class extends React.Component {
  constructor(props) {
    super(props);
    this.state = { failed: false };
    this.reset = this.reset.bind(this);
  }
  static getDerivedStateFromError() {
    return { failed: true };
  }
  componentDidCatch(error) {
    console.error("hy-memory: panel render failed", error);
  }
  reset() {
    this.setState({ failed: false });
  }
  render() {
    if (!this.state.failed) return this.props.children;
    const t = typeof this.props.t === "function" ? this.props.t : null;
    const text = (key, fallback) => {
      try {
        const value = t?.(key);
        return typeof value === "string" && value !== key ? value : fallback;
      } catch {
        return fallback;
      }
    };
    return h(
      "section",
      { className: "hm-panel", role: "alert" },
      panelStyles(),
      h("h2", { className: "hm-h2" }, text("errorBoundary.title", "The memory panel hit an error")),
      h("p", { className: "hm-muted" }, text("errorBoundary.body", "The error is contained; the rest of Settings keeps working.")),
      h(
        "div",
        { className: "hm-row" },
        h("button", {
          type: "button",
          className: "hm-btn hm-btn-outline hm-btn-sm",
          onClick: this.reset
        }, text("errorBoundary.retry", "Retry"))
      )
    );
  }
};
function panelStyles() {
  return h("style", { key: "hy-memory-styles" }, PANEL_CSS);
}
function errorMessage(error) {
  if (error == null) return "unknown error";
  if (typeof error === "string") return error;
  if (typeof error.message === "string" && error.message !== "") return error.message;
  return String(error);
}
function asArray(value) {
  return Array.isArray(value) ? value : [];
}
function asNumber(value, fallback = 0) {
  return typeof value === "number" && Number.isFinite(value) ? value : fallback;
}
function normalizeItem(item) {
  const source = item !== null && typeof item === "object" ? item : {};
  return {
    id: typeof source.id === "string" ? source.id : String(source.id ?? ""),
    content: typeof source.content === "string" ? source.content : "",
    tier: typeof source.tier === "string" ? source.tier : "",
    layer: typeof source.layer === "string" ? source.layer : "",
    status: typeof source.status === "string" ? source.status : "",
    tags: Array.isArray(source.tags) ? source.tags.filter((tag) => typeof tag === "string") : [],
    createdAt: source.createdAt ?? null,
    updatedAt: source.updatedAt ?? null,
    score: typeof source.score === "number" ? source.score : void 0,
    projectKey: typeof source.projectKey === "string" ? source.projectKey : "",
    sessionId: typeof source.sessionId === "string" ? source.sessionId : ""
  };
}
function shortId(value, length = 8) {
  const text = typeof value === "string" ? value : "";
  if (text.length <= length) return text;
  return text.slice(0, length);
}
function stateLabel(t, state) {
  if (typeof state !== "string" || state === "") return t("state.unknown");
  const key = `state.${state}`;
  const value = t(key);
  return value === key ? state : value;
}
function dotState(state) {
  switch (state) {
    case "ready":
    case "done":
    case "ok":
    case "success":
      return "done";
    case "starting":
    case "running":
    case "pending":
      return "ongoing";
    case "error":
    case "failed":
      return "error";
    case "warning":
      return "warning";
    default:
      return "idle";
  }
}
function memoryTitle(content, fallback) {
  const text = typeof content === "string" ? content.replace(/\s+/g, " ").trim() : "";
  if (text === "") return fallback;
  const sentence = text.match(/^[^。！？.!?]*[。！？.!?]?/)?.[0]?.trim() ?? text;
  const base = sentence === "" ? text : sentence;
  return base.length > 40 ? base.slice(0, 40) : base;
}
async function copyToClipboard(content) {
  const text = typeof content === "string" ? content : "";
  try {
    if (typeof navigator !== "undefined" && navigator?.clipboard?.writeText !== void 0) {
      await navigator.clipboard.writeText(text);
      return true;
    }
  } catch {
    return false;
  }
  return false;
}
function timeText(t, at, now = Date.now()) {
  const value = typeof at === "number" ? at : Date.parse(typeof at === "string" ? at : "");
  if (!Number.isFinite(value)) return "";
  const relative = ui.relativeTime(value, now);
  return t(`time.${relative.unit}`, { n: relative.n });
}
function formatBytes(size) {
  if (typeof size !== "number" || !Number.isFinite(size) || size < 0) return "";
  if (size < 1024) return `${size} B`;
  const units = ["KB", "MB", "GB", "TB"];
  let value = size / 1024;
  let index = 0;
  while (value >= 1024 && index < units.length - 1) {
    value /= 1024;
    index += 1;
  }
  return `${value.toFixed(value >= 10 ? 0 : 1)} ${units[index]}`;
}
function dataDirSize(status) {
  const candidates = [
    status?.dataDirSize,
    status?.dataDir?.size,
    status?.storage?.dataDirSize,
    status?.storage?.size,
    status?.dataDirBytes
  ];
  for (const candidate of candidates) {
    if (typeof candidate === "number" && Number.isFinite(candidate) && candidate >= 0) return formatBytes(candidate);
    if (typeof candidate === "string" && candidate !== "") return candidate;
  }
  return "";
}
function dataDirPath(status) {
  const candidates = [status?.dataDir, status?.dataDirPath, status?.storage?.dataDir, status?.storage?.dir];
  for (const candidate of candidates) if (typeof candidate === "string" && candidate !== "") return candidate;
  return "";
}
var PANEL_CSS = `
.hm-panel { display:flex; flex-direction:column; gap:16px; color:var(--dsw-alias-label-primary); font-size:13px; line-height:1.5; }
.hm-panel * { box-sizing:border-box; }
.hm-header { display:flex; align-items:center; justify-content:space-between; gap:16px; flex-wrap:wrap; }
.hm-headerSwitch { display:flex; align-items:center; gap:8px; flex:none; }
.hm-title { margin:0; font-size:17px; font-weight:600; color:var(--dsw-alias-label-primary); }
.hm-h2 { margin:0; font-size:14px; font-weight:600; color:var(--dsw-alias-label-primary); }
.hm-header { container-type:inline-size; }
.hm-subtitle {
  margin:4px 0 0;
  font-size:12px;
  color:var(--dsw-alias-label-secondary);
  white-space:nowrap;
  overflow:hidden;
  text-overflow:ellipsis;
}
/* Narrow settings panels fold the description onto two lines instead of clipping. */
@container (max-width: 480px) {
  .hm-subtitle { white-space:normal; overflow:visible; text-overflow:clip; }
}
.hm-headerActions { display:flex; align-items:center; gap:8px; flex-wrap:wrap; }
.hm-counts { display:flex; align-items:center; gap:6px; flex-wrap:wrap; color:var(--dsw-alias-label-secondary); font-size:12px; }
.hm-card { border:1px solid var(--dsw-alias-border-l1); background:var(--dsw-alias-settings-card-fill, var(--dsw-alias-bg-layer-1)); border-radius:10px; padding:12px 14px; display:flex; flex-direction:column; gap:10px; }
.hm-cardMissing { border-style:dashed; border-color:var(--dsw-alias-border-l2); }
.hm-cardHead { display:flex; align-items:center; justify-content:space-between; gap:10px; }
.hm-memhubActions { display:flex; align-items:center; gap:8px; flex-wrap:wrap; }
.hm-memhubImport { display:flex; align-items:flex-end; gap:8px; flex-wrap:wrap; }
.hm-memhubImportField { display:flex; flex-direction:column; gap:4px; flex:1 1 260px; min-width:200px; }
.hm-memhubResult { display:flex; flex-direction:column; gap:4px; border-top:1px dashed var(--dsw-alias-border-l1); padding-top:8px; }
.hm-grid { display:grid; grid-template-columns:repeat(auto-fit, minmax(170px, 1fr)); gap:10px 18px; margin:0; }
.hm-field { display:flex; flex-direction:column; gap:2px; min-width:0; }
.hm-fieldLabel { font-size:11px; color:var(--dsw-alias-label-tertiary); }
.hm-fieldValue { display:flex; align-items:center; gap:6px; color:var(--dsw-alias-label-primary); font-size:12px; overflow-wrap:anywhere; }
.hm-mono { font-family:var(--dsw-font-mono, ui-monospace, SFMono-Regular, Menlo, monospace); font-size:11px; color:var(--dsw-alias-label-secondary); }
.hm-pre { margin:0; padding:10px; border-radius:8px; border:1px solid var(--dsw-alias-border-l1); background:var(--dsw-alias-markdown-code-block, var(--dsw-alias-bg-layer-2)); color:var(--dsw-alias-label-secondary); font-family:var(--dsw-font-mono, ui-monospace, monospace); font-size:11px; max-height:260px; overflow:auto; white-space:pre-wrap; overflow-wrap:anywhere; }
.hm-banner { border:1px solid var(--dsw-alias-state-warn-primary); background:var(--dsw-alias-bg-layer-1); border-radius:10px; padding:12px 14px; display:flex; flex-direction:column; gap:8px; }
.hm-bannerText { display:flex; flex-direction:column; gap:2px; }
.hm-bannerText strong { font-size:13px; }
.hm-bannerText p { margin:0; font-size:12px; color:var(--dsw-alias-label-secondary); overflow-wrap:anywhere; }
.hm-bannerActions { display:flex; gap:8px; flex-wrap:wrap; }
.hm-headerMain { display:flex; align-items:flex-start; gap:10px; min-width:0; }
.hm-switch { appearance:none; border:0; background:transparent; padding:0; cursor:pointer; display:inline-flex; align-items:center; }
.hm-switchTrack { position:relative; display:inline-block; width:34px; height:20px; border-radius:999px; background:var(--dsw-alias-border-l2); transition:background-color .12s ease; }
.hm-switchTrack[data-on="true"] { background:var(--dsw-alias-state-business-primary); }
.hm-switchThumb { position:absolute; top:2px; left:2px; width:16px; height:16px; border-radius:50%; background:var(--dsw-alias-switch-thumb); transition:transform .12s ease; }
.hm-switchTrack[data-on="true"] .hm-switchThumb { transform:translateX(14px); }
.hm-switch:focus-visible .hm-switchTrack { outline:1px solid var(--dsw-focus-ring-color, var(--dsw-alias-state-business-primary)); outline-offset:2px; }
.hm-switch:disabled { opacity:.5; cursor:default; }
.hm-projectBar { display:flex; align-items:center; gap:10px; flex-wrap:wrap; }
.hm-picker { position:relative; display:inline-flex; }
.hm-pill { appearance:none; display:inline-flex; align-items:center; gap:6px; max-width:260px; height:28px; padding:0 10px; border:1px solid var(--dsw-alias-border-l2); border-radius:999px; background:var(--dsw-alias-bg-layer-2); color:var(--dsw-alias-label-primary); font:inherit; font-size:12px; cursor:pointer; }
.hm-pill:hover { background:var(--dsw-alias-interactive-bg-hover); }
.hm-pillLabel { min-width:0; overflow:hidden; text-overflow:ellipsis; white-space:nowrap; }
.hm-pillChevron { display:inline-flex; flex:none; color:var(--dsw-alias-label-tertiary); }
.hm-tabsRow { display:flex; align-items:center; gap:10px; flex-wrap:wrap; }
.hm-projectBar .hm-searchField { min-width:160px; }
.hm-pager { display:flex; align-items:center; justify-content:space-between; gap:10px; flex-wrap:wrap; padding-top:2px; color:var(--dsw-alias-label-tertiary); font-size:11px; }
.hm-pagerNav { display:flex; align-items:center; gap:6px; }
.hm-pageButton { appearance:none; width:24px; height:24px; padding:0; border:1px solid var(--dsw-alias-border-l2); border-radius:999px; background:var(--dsw-alias-bg-layer-2); color:var(--dsw-alias-label-secondary); display:inline-flex; align-items:center; justify-content:center; cursor:pointer; }
.hm-pageButton:hover:not(:disabled) { background:var(--dsw-alias-interactive-bg-hover); color:var(--dsw-alias-label-primary); }
.hm-pageButton:disabled { opacity:.45; cursor:default; }
.hm-pagerStatus { min-width:56px; text-align:center; font-size:11px; color:var(--dsw-alias-label-secondary); }
.hm-pagerSize { display:inline-flex; align-items:center; gap:6px; font-size:11px; color:var(--dsw-alias-label-tertiary); }
.hm-footer { display:flex; align-items:center; justify-content:space-between; gap:10px; flex-wrap:wrap; padding-top:2px; }
.hm-footerLink { display:inline-flex; align-items:center; justify-content:center; width:26px; height:26px; flex:none; border:1px solid var(--dsw-alias-border-l2); border-radius:999px; background:var(--dsw-alias-bg-layer-2); color:var(--dsw-alias-label-secondary); text-decoration:none; }
.hm-footerLink:hover { background:var(--dsw-alias-interactive-bg-hover); color:var(--dsw-alias-label-primary); }
.hm-footerLeft { display:flex; align-items:center; gap:8px; flex-wrap:wrap; min-width:0; }
.hm-updateNotice { display:inline-flex; align-items:center; gap:6px; flex-wrap:wrap; min-width:0; }
.hm-updatePill { display:inline-flex; align-items:center; padding:2px 8px; border:1px solid var(--dsw-alias-border-l2); border-radius:999px; background:var(--dsw-alias-bg-layer-2); color:var(--dsw-alias-link); font-size:11px; text-decoration:none; }
.hm-updatePill:hover { background:var(--dsw-alias-interactive-bg-hover); }
.hm-updateHint { font-size:11px; color:var(--dsw-alias-label-tertiary); }
.hm-footerRight { display:flex; align-items:center; gap:8px; flex-wrap:wrap; margin-left:auto; }
.hm-footerResult { font-size:11px; color:var(--dsw-alias-label-secondary); }
.hm-footerResult a { color:var(--dsw-alias-link); text-decoration:none; }
.hm-footerResult a:hover { text-decoration:underline; }
.hm-pending { color:var(--dsw-alias-state-warning-primary, #b7791f); }
.hm-engine { margin-top:6px; }
.hm-engineSummary { cursor:pointer; font-size:12px; color:var(--dsw-alias-label-secondary); }
.hm-engineGrid { display:grid; grid-template-columns:repeat(2, minmax(0, 1fr)); gap:8px 12px; margin:8px 0; }
/* Usage cells mirror the reference dashboard: label above, big number, small hint. */
.hm-usageGrid { display:grid; grid-template-columns:repeat(auto-fit, minmax(120px, 1fr)); gap:8px; margin:10px 0 2px; }
.hm-usageCell { display:flex; flex-direction:column; gap:2px; padding:10px 12px; border-radius:10px; background:var(--hm-surface-2, rgba(127,127,127,0.08)); }
.hm-usageLabel { font-size:12px; opacity:0.72; }
.hm-usageValue { font-size:20px; font-weight:600; line-height:1.2; font-variant-numeric:tabular-nums; }
.hm-usageHint { font-size:11px; opacity:0.55; }
/* Seven-day bars: fixed height so a quiet day still occupies its slot. */
.hm-daysGrid { display:grid; grid-template-columns:repeat(2, minmax(0, 1fr)); gap:12px; margin-top:12px; }
.hm-days { display:flex; flex-direction:column; gap:6px; }
.hm-daysHead { font-size:12px; opacity:0.72; }
.hm-daysBars { display:flex; align-items:flex-end; gap:4px; height:56px; padding:4px 0; border-bottom:1px solid var(--hm-border-1, rgba(127,127,127,0.18)); }
.hm-daysBar { flex:1 1 0; display:flex; flex-direction:column; justify-content:flex-end; align-items:center; height:100%; gap:2px; min-width:0; }
.hm-daysFill { display:block; width:100%; max-width:18px; border-radius:3px 3px 0 0; background:var(--hm-accent, #6b8afd); opacity:0.85; }
.hm-daysLabel { font-size:10px; opacity:0.5; white-space:nowrap; }
.hm-contextLine { margin:0; font-size:11px; color:var(--dsw-alias-label-tertiary); }
.hm-countLine { margin:0; font-size:11px; color:var(--dsw-alias-label-secondary); }
.hm-fileHead { display:flex; align-items:center; gap:10px; width:100%; min-width:0; }
.hm-fileMain { display:flex; align-items:center; gap:10px; flex:1 1 0; min-width:0; overflow:hidden; cursor:pointer; }
.hm-fileActions { flex:none; align-self:flex-start; }
.hm-fileMain:focus-visible { outline:2px solid var(--dsw-alias-brand-primary); outline-offset:2px; border-radius:8px; }
.hm-fileBody { margin:8px 0 0 42px; font-size:12px; line-height:1.55; color:var(--dsw-alias-label-secondary); white-space:pre-wrap; overflow-wrap:anywhere; }
.hm-file-open { align-items:flex-start; flex-wrap:wrap; }
.hm-dupeRow { display:flex; align-items:center; gap:8px; flex-wrap:wrap; padding-top:2px; }
.hm-dangerAction,
.hm-dangerAction:hover { color:var(--dsw-alias-state-error-primary) !important; border-color:var(--dsw-alias-state-error-primary) !important; }
.hm-dupeHint { font-size:11px; color:var(--dsw-alias-label-secondary); }
.hm-snapshotList { display:flex; flex-direction:column; gap:6px; max-height:180px; overflow:auto; }
.hm-snapshotOption { appearance:none; width:100%; text-align:left; display:flex; flex-direction:column; gap:2px; padding:8px 10px; border-radius:8px; border:1px solid var(--dsw-alias-border-l2); background:var(--dsw-alias-bg-layer-2); color:var(--dsw-alias-label-primary); font:inherit; font-size:12px; cursor:pointer; }
.hm-snapshotOption:hover { background:var(--dsw-alias-interactive-bg-hover); }
.hm-snapshotOption[data-selected="true"] { border-color:var(--dsw-alias-brand-primary); background:var(--dsw-alias-interactive-bg-hover); }
.hm-snapshotMeta { font-size:11px; color:var(--dsw-alias-label-secondary); display:flex; gap:8px; flex-wrap:wrap; }
.hm-upgradeNotice { display:flex; align-items:center; justify-content:space-between; gap:8px; flex-wrap:wrap; padding:8px 10px; border-radius:8px; border:1px solid var(--dsw-alias-state-warn-primary); background:var(--dsw-alias-bg-layer-2); font-size:12px; color:var(--dsw-alias-label-secondary); }
.hm-inlineAction { display:inline-flex; align-items:center; gap:6px; flex-wrap:wrap; }
.hm-captureToggle { display:inline-flex; align-items:center; gap:6px; font-size:11px; color:var(--dsw-alias-label-secondary); cursor:pointer; }
.hm-captureCheck { width:13px; height:13px; margin:0; accent-color:var(--dsw-alias-brand-primary); cursor:pointer; }
.hm-captureCheck:disabled { cursor:not-allowed; opacity:0.5; }
.hm-purgeField { align-items:center; }
.hm-purgeField .hm-inputWrap { flex:1 1 auto; }
.hm-select { appearance:none; border:1px solid var(--dsw-alias-border-l2); border-radius:var(--dsw-radius-sm, 7px); background:var(--dsw-alias-bg-layer-2); color:var(--dsw-alias-label-primary); font:inherit; font-size:11px; padding:2px 6px; cursor:pointer; }
.hm-select:focus { outline:none; border-color:var(--dsw-alias-brand-primary); }
.hm-pillIcon { display:inline-flex; flex:none; color:var(--dsw-alias-label-tertiary); }
.hm-divider { width:1px; height:16px; flex:none; background:var(--dsw-alias-border-l2); }
.hm-projectCount { font-size:12px; color:var(--dsw-alias-label-secondary); white-space:nowrap; }
.hm-menuCard { position:absolute; z-index:20; top:calc(100% + 6px); left:0; min-width:210px; max-height:280px; overflow:auto; padding:6px; border:1px solid var(--dsw-alias-border-l2); border-radius:var(--dsw-radius-md, 10px); background:var(--dsw-alias-bg-layer-3); box-shadow:0 12px 32px var(--dsw-alias-bg-mask-drop); display:flex; flex-direction:column; gap:2px; }
.hm-menuTitle { padding:4px 8px 6px; font-size:11px; color:var(--dsw-alias-label-tertiary); }
.hm-menuItem { appearance:none; width:100%; border:0; background:transparent; color:var(--dsw-alias-label-primary); font:inherit; font-size:12px; text-align:left; display:flex; align-items:center; gap:8px; padding:6px 8px; border-radius:var(--dsw-radius-sm, 7px); cursor:pointer; }
.hm-menuItem:hover { background:var(--dsw-alias-interactive-bg-hover); }
.hm-menuItemIcon { display:inline-flex; flex:none; color:var(--dsw-alias-label-tertiary); }
.hm-menuItemLabel { flex:1 1 auto; min-width:0; overflow:hidden; text-overflow:ellipsis; white-space:nowrap; }
.hm-menuItemLabelWrap { white-space:normal; overflow:visible; text-overflow:clip; overflow-wrap:anywhere; line-height:1.35; }
.hm-menuItemCheck { display:inline-flex; flex:none; color:var(--dsw-alias-label-primary); }
.hm-menuEmpty { padding:10px 8px; font-size:12px; color:var(--dsw-alias-label-secondary); }
.hm-searchField { margin-left:auto; display:flex; align-items:center; gap:6px; min-width:180px; max-width:280px; height:28px; padding:0 10px; border:1px solid var(--dsw-alias-border-l2); border-radius:999px; background:var(--dsw-alias-bg-layer-2); color:var(--dsw-alias-label-tertiary); }
.hm-searchField:focus-within { border-color:var(--dsw-alias-brand-primary); }
.hm-searchInput { flex:1 1 auto; min-width:0; appearance:none; border:0; background:transparent; color:var(--dsw-alias-label-primary); font:inherit; font-size:12px; padding:0; }
.hm-searchInput::placeholder { color:var(--dsw-alias-label-tertiary); }
.hm-searchInput:focus { outline:none; }
.hm-filesHead { display:flex; align-items:center; gap:10px; flex-wrap:wrap; }
.hm-filesTitle { margin:0; font-size:12px; font-weight:600; letter-spacing:.02em; color:var(--dsw-alias-label-secondary); }
.hm-iconButton { appearance:none; width:26px; height:26px; padding:0; border:1px solid var(--dsw-alias-border-l2); border-radius:999px; background:var(--dsw-alias-bg-layer-2); color:var(--dsw-alias-label-secondary); display:inline-flex; align-items:center; justify-content:center; cursor:pointer; }
.hm-iconButton:hover { background:var(--dsw-alias-interactive-bg-hover); color:var(--dsw-alias-label-primary); }
.hm-iconButton:focus-visible { outline:1px solid var(--dsw-focus-ring-color, var(--dsw-alias-state-business-primary)); outline-offset:2px; }
.hm-files { list-style:none; margin:0; padding:0; display:flex; flex-direction:column; gap:8px; }
.hm-file { position:relative; display:flex; flex-direction:column; align-items:stretch; gap:0; padding:10px 12px; border:1px solid var(--dsw-alias-border-l1); border-radius:var(--dsw-radius-lg, 14px); background:var(--dsw-alias-settings-card-fill, var(--dsw-alias-bg-layer-2)); }
.hm-file:hover { border-color:var(--dsw-alias-border-l2); }
.hm-fileIcon { display:inline-flex; align-items:center; justify-content:center; width:32px; height:32px; flex:none; border:1px solid var(--dsw-alias-border-l1); border-radius:var(--dsw-radius-md, 9px); background:var(--dsw-alias-bg-layer-2); color:var(--dsw-alias-label-tertiary); }
.hm-fileText { display:flex; flex-direction:column; gap:2px; min-width:0; flex:1 1 auto; }
.hm-fileTitle { margin:0; font-size:13px; font-weight:600; color:var(--dsw-alias-label-primary); overflow:hidden; text-overflow:ellipsis; white-space:nowrap; }
.hm-fileDate { margin:0; font-size:11px; color:var(--dsw-alias-label-tertiary); display:flex; align-items:center; gap:6px; }
.hm-fileStatus { color:var(--dsw-alias-state-success-primary); }
.hm-fileActions { position:relative; flex:none; }
.hm-fileAction { appearance:none; width:26px; height:26px; padding:0; border:0; border-radius:999px; background:transparent; color:var(--dsw-alias-label-tertiary); display:inline-flex; align-items:center; justify-content:center; cursor:pointer; }
.hm-fileAction:hover, .hm-fileAction[aria-expanded="true"] { background:var(--dsw-alias-interactive-bg-hover); color:var(--dsw-alias-label-primary); }
.hm-fileActions .hm-menuCard { left:auto; right:0; min-width:160px; }
.hm-actionItem { appearance:none; width:100%; border:0; background:transparent; color:var(--dsw-alias-label-primary); font:inherit; font-size:12px; text-align:left; padding:6px 10px; border-radius:var(--dsw-radius-sm, 7px); cursor:pointer; }
.hm-actionItem:hover { background:var(--dsw-alias-interactive-bg-hover); }
.hm-actionItem-danger { color:var(--dsw-alias-state-error-primary); }
.hm-sessionBar { display:flex; align-items:center; gap:10px; flex-wrap:wrap; }
.hm-groupHead { display:flex; align-items:center; gap:8px; margin:2px 0 6px; }
.hm-groupLabel { display:inline-flex; align-items:center; gap:6px; margin:0; font-size:12px; font-weight:600; color:var(--dsw-alias-label-secondary); }
.hm-fileEditor { display:flex; flex-direction:column; gap:8px; }
.hm-fileEditorActions { display:flex; align-items:center; gap:6px; }
.hm-tabs { display:flex; gap:4px; background:var(--dsw-alias-bg-layer-2); border-radius:9px; padding:3px; width:max-content; max-width:100%; }
.hm-tab { appearance:none; border:0; background:transparent; color:var(--dsw-alias-label-secondary); font:inherit; font-size:12px; padding:5px 14px; border-radius:7px; cursor:pointer; }
.hm-tab[aria-selected="true"] { background:var(--dsw-alias-bg-layer-1); color:var(--dsw-alias-label-primary); box-shadow:0 1px 2px var(--dsw-alias-bg-mask-1); }
.hm-panelBody { display:flex; flex-direction:column; gap:12px; }
.hm-rows { list-style:none; margin:0; padding:0; display:flex; flex-direction:column; gap:8px; }
.hm-rowCard { border:1px solid var(--dsw-alias-border-l1); border-radius:9px; background:var(--dsw-alias-bg-layer-1); padding:10px 12px; display:flex; flex-direction:column; gap:6px; }
.hm-content { margin:0; white-space:pre-wrap; overflow-wrap:anywhere; }
.hm-meta { display:flex; align-items:center; gap:6px; flex-wrap:wrap; color:var(--dsw-alias-label-tertiary); font-size:11px; }
.hm-rowActions { display:flex; align-items:center; gap:6px; }
.hm-group { display:flex; flex-direction:column; gap:8px; }
.hm-block { display:flex; flex-direction:column; gap:8px; }
.hm-blockHead { display:flex; align-items:center; justify-content:space-between; gap:8px; padding-top:2px; }
.hm-blockTitle { margin:0; font-size:12px; font-weight:600; letter-spacing:.02em; color:var(--dsw-alias-label-secondary); }
.hm-groupTitle { margin:4px 0 0; font-size:12px; font-weight:600; color:var(--dsw-alias-label-secondary); display:flex; align-items:center; gap:6px; }
.hm-textarea { width:100%; min-height:76px; resize:vertical; border:1px solid var(--dsw-alias-border-l2); border-radius:8px; background:var(--dsw-alias-bg-layer-2); color:var(--dsw-alias-label-primary); font:inherit; font-size:12px; padding:8px 10px; }
.hm-textarea:focus { outline:none; border-color:var(--dsw-alias-brand-primary); }
.hm-state { display:flex; align-items:center; gap:8px; color:var(--dsw-alias-label-secondary); font-size:12px; padding:14px 4px; }
.hm-empty { display:flex; flex-direction:column; gap:4px; border:1px dashed var(--dsw-alias-border-l2); border-radius:9px; padding:18px 14px; color:var(--dsw-alias-label-secondary); font-size:12px; text-align:center; }
.hm-emptyHint { color:var(--dsw-alias-label-tertiary); font-size:11px; }
.hm-error { margin:0; color:var(--dsw-alias-state-error-primary); font-size:12px; overflow-wrap:anywhere; }
.hm-errorRow { display:flex; align-items:center; gap:8px; flex-wrap:wrap; }
.hm-muted { margin:0; color:var(--dsw-alias-label-secondary); font-size:12px; }
.hm-row { display:flex; align-items:center; gap:8px; flex-wrap:wrap; }
.hm-disclosure { border:1px solid var(--dsw-alias-border-l1); border-radius:9px; background:var(--dsw-alias-bg-layer-1); }
.hm-disclosureHead { display:flex; align-items:center; justify-content:space-between; gap:8px; padding:8px 12px; }
.hm-disclosureToggle { appearance:none; background:transparent; border:0; color:var(--dsw-alias-label-secondary); font:inherit; font-size:12px; display:flex; align-items:center; gap:8px; cursor:pointer; padding:0; }
.hm-disclosureTitle { color:var(--dsw-alias-label-primary); font-weight:600; }
.hm-disclosureBody { display:flex; flex-direction:column; gap:8px; padding:0 12px 12px; }
.hm-activity { display:flex; flex-direction:column; gap:6px; max-height:260px; overflow:auto; }
.hm-profileCard { margin-bottom:12px; }
.hm-profileFields { display:flex; flex-wrap:wrap; gap:8px 18px; }
.hm-profileField { display:flex; align-items:baseline; gap:6px; font-size:12px; }
.hm-profileKey { opacity:0.55; }
.hm-profileValue { font-weight:500; }
.hm-narratives { display:flex; flex-direction:column; gap:8px; margin:0 0 12px; }
.hm-narrative { border:1px solid var(--hm-border-1, rgba(127,127,127,0.18)); border-radius:8px; padding:8px 10px; }
.hm-narrativeHead { display:flex; align-items:center; gap:6px; cursor:pointer; font-size:12px; opacity:0.8; }
.hm-narrativeTime { margin-left:auto; font-size:11px; opacity:0.55; }
.hm-narrativeText { margin:8px 0 0; font-size:12px; line-height:1.55; opacity:0.85; white-space:pre-wrap; }
.hm-activitySources { display:flex; gap:6px; margin:0 0 8px; }
.hm-activityRow { display:flex; align-items:flex-start; gap:8px; font-size:12px; }
.hm-activityRowButton { appearance:none; width:100%; border:0; background:transparent; color:inherit; font:inherit; text-align:left; padding:4px 6px; border-radius:6px; cursor:pointer; }
.hm-activityRowButton:hover { background:var(--dsw-alias-interactive-bg-hover); }
.hm-activityBody { display:flex; flex-direction:column; gap:2px; min-width:0; flex:1 1 auto; }
.hm-activitySummary { color:var(--dsw-alias-label-primary); overflow-wrap:anywhere; }
.hm-activityTime { margin-left:auto; color:var(--dsw-alias-label-tertiary); font-size:11px; white-space:nowrap; }
.hm-activityDetail { display:block; margin:0; color:var(--dsw-alias-label-tertiary); font-size:11px; overflow-wrap:anywhere; }
.hm-injectedText { margin:0; }
.hm-tag { display:inline-flex; align-items:center; padding:1px 7px; border-radius:999px; border:1px solid var(--dsw-alias-border-l2); color:var(--dsw-alias-label-secondary); font-size:11px; }
.hm-tag[data-tone="neutral"] { background:var(--dsw-alias-bg-layer-2); }
.hm-tag[data-tone="info"] { border-color:var(--dsw-alias-link); color:var(--dsw-alias-link); }
.hm-tag[data-tone="danger"] { border-color:var(--dsw-alias-state-error-primary); color:var(--dsw-alias-state-error-primary); }
.hm-tag[data-tone="success"] { border-color:var(--dsw-alias-state-success-primary); color:var(--dsw-alias-state-success-primary); }
.hm-dot { display:inline-block; width:8px; height:8px; border-radius:999px; background:var(--dsw-alias-state-idle-primary); flex:none; }
.hm-dot[data-state="done"] { background:var(--dsw-alias-state-done-primary); }
.hm-dot[data-state="ongoing"] { background:var(--dsw-alias-state-warn-primary); }
.hm-dot[data-state="warning"] { background:var(--dsw-alias-state-warn-primary); }
.hm-dot[data-state="error"] { background:var(--dsw-alias-state-error-primary); }
.hm-btn { appearance:none; border:1px solid transparent; border-radius:8px; font:inherit; font-size:12px; padding:5px 12px; cursor:pointer; background:transparent; color:var(--dsw-alias-label-primary); display:inline-flex; align-items:center; gap:6px; }
.hm-btn-sm { padding:3px 9px; font-size:11px; border-radius:7px; }
.hm-btn-ghost:hover { background:var(--dsw-alias-interactive-bg-hover); }
.hm-btn-outline { border-color:var(--dsw-alias-border-l2); }
.hm-btn-outline:hover { background:var(--dsw-alias-interactive-bg-hover); }
.hm-btn-primary { background:var(--dsw-alias-button-primary-fill); color:var(--dsw-alias-label-primary-foreground); }
.hm-btn-primary:hover { background:var(--dsw-alias-button-primary-hover); }
.hm-btn:disabled { opacity:.5; cursor:default; }
.hm-inputWrap { display:inline-flex; align-items:center; gap:6px; border:1px solid var(--dsw-alias-border-l2); border-radius:8px; background:var(--dsw-alias-bg-layer-2); padding:0 8px; min-height:28px; }
.hm-input { appearance:none; border:0; background:transparent; color:var(--dsw-alias-label-primary); font:inherit; font-size:12px; padding:4px 0; width:100%; min-width:120px; }
.hm-input:focus { outline:none; }
.hm-modalRoot { position:fixed; inset:0; z-index:60; display:flex; align-items:center; justify-content:center; padding:24px; }
.hm-modalMask { position:absolute; inset:0; background:var(--dsw-alias-bg-mask-2); }
.hm-modalDialog { position:relative; width:min(420px, 100%); background:var(--dsw-alias-bg-layer-1); border:1px solid var(--dsw-alias-border-l1); border-radius:12px; box-shadow:0 18px 48px var(--dsw-alias-bg-mask-drop); padding:14px 16px; display:flex; flex-direction:column; gap:10px; }
.hm-modalHeader { display:flex; align-items:center; justify-content:space-between; gap:12px; }
.hm-modalTitle { margin:0; font-size:14px; font-weight:600; }
.hm-modalClose { appearance:none; border:0; background:transparent; color:var(--dsw-alias-label-secondary); font-size:18px; line-height:1; cursor:pointer; padding:2px 6px; border-radius:6px; }
.hm-modalClose:hover { background:var(--dsw-alias-interactive-bg-hover); }
.hm-modalDescription { margin:0; font-size:12px; color:var(--dsw-alias-label-secondary); }
.hm-modalBody { font-size:12px; color:var(--dsw-alias-label-secondary); }
.hm-modalFooter { display:flex; justify-content:flex-end; gap:8px; }
.hm-tip { display:inline-flex; min-width:0; }
.hm-sessionPanel { gap:14px; padding:4px 16px 20px; }
.hm-sectionTitle { margin:0; font-size:13px; font-weight:600; }
`;

// src/usage.js
function formatTokens(value) {
  const n = Number(value);
  if (!Number.isFinite(n)) return "0";
  const abs = Math.abs(n);
  if (abs < 1e4) return Math.round(n).toLocaleString("en-US");
  const units = [
    { limit: 1e9, suffix: "B" },
    { limit: 1e6, suffix: "M" },
    { limit: 1e3, suffix: "K" }
  ];
  const unit = units.find((u) => abs >= u.limit) ?? units.at(-1);
  const scaled = n / unit.limit;
  const truncated = Math.trunc(scaled * 10) / 10;
  const text = truncated.toFixed(1).replace(/\.0$/, "");
  return `${text}${unit.suffix}`;
}

// client-src/panel.js
var TIERS = ["personal", "project", "session"];
var ACTIVITY_LIMIT = 60;
var ACTIVITY_INTERVAL_MS = 3e3;
var PAGE_SIZES = [10, 20, 50];
var DEFAULT_PAGE_SIZE = 20;
var PAGED_LISTS = ["personal", "project", "session"];
var autoUpdateChecked = false;
var COPY_FEEDBACK_MS = 2e3;
function emptyList() {
  return { loading: true, error: "", items: [], total: 0, fallback: false };
}
function emptyLists() {
  return { personal: emptyList(), project: emptyList(), session: emptyList() };
}
function emptyPicker() {
  return { loading: true, error: "", items: [] };
}
function normalizeProject(item) {
  const source = item !== null && typeof item === "object" ? item : {};
  return {
    key: typeof source.key === "string" ? source.key : String(source.key ?? ""),
    title: typeof source.title === "string" ? source.title : ""
  };
}
function normalizeSession(item) {
  const source = item !== null && typeof item === "object" ? item : {};
  return {
    sessionId: typeof source.sessionId === "string" ? source.sessionId : String(source.sessionId ?? "")
  };
}
function normalizeEvent(event) {
  const source = event !== null && typeof event === "object" ? event : {};
  return {
    at: source.at ?? null,
    kind: typeof source.kind === "string" ? source.kind : "error",
    tier: typeof source.tier === "string" ? source.tier : "",
    summary: typeof source.summary === "string" ? source.summary : "",
    detail: typeof source.detail === "string" ? source.detail : "",
    ok: source.ok !== false
  };
}
function kindLabel(t, kind) {
  const key = `activity.kind.${kind}`;
  const value = t(key);
  return value === key ? kind : value;
}
function sidecarStateLabel(t, sidecar) {
  if (sidecar?.state === "installing" && sidecar?.venvReady === true) {
    return t("state.upgrading");
  }
  return stateLabel(t, sidecar?.state);
}
function modelFailureMessage(t, health) {
  const count = asNumber(health?.consecutive);
  const code = String(health?.lastCode || "").trim();
  const lastError = String(health?.lastError || "").trim();
  const raw = code || lastError;
  const upper = `${code} ${lastError}`.toUpperCase();
  const known = [
    ["OUTPUT_TRUNCATED", "usage.modelFailing.outputTruncated"],
    ["EMPTY_RESPONSE", "usage.modelFailing.emptyResponse"],
    ["EMBEDDING_FAILED", "usage.modelFailing.embeddingFailed"],
    ["JSON_PARSE_FAILED", "usage.modelFailing.reconcileFailed"],
    ["RECONCILE_FAILED", "usage.modelFailing.reconcileFailed"],
    ["LLM_UNAVAILABLE", "usage.modelFailing.llmUnavailable"],
    ["LLM_ERROR", "usage.modelFailing.llmError"]
  ];
  let text = t("usage.modelFailing", { count, code: raw });
  for (const [token, key] of known) {
    if (upper.includes(token)) {
      text = t(key, { count, code: raw });
      break;
    }
  }
  if (lastError && lastError !== code) {
    const brief = lastError.length > 160 ? `${lastError.slice(0, 160)}…` : lastError;
    text = `${text} ${t("usage.modelFailing.detail", { detail: brief })}`;
  }
  return text;
}
function tierLabel(t, tier) {
  if (!TIERS.includes(tier)) return tier;
  return t(`tabs.${tier}`);
}
function activityTierLabel(t, tier) {
  if (tier !== "personal" && tier !== "project" && tier !== "session") return "";
  return t(`activity.tier.${tier}`);
}
function mergeNewEvents(current, incoming) {
  if (incoming.length === 0) return current;
  const seen = new Set(current.map((event) => `${String(event.at)}|${event.kind}|${event.summary}`));
  const fresh = incoming.filter((event) => !seen.has(`${String(event.at)}|${event.kind}|${event.summary}`));
  return [...fresh, ...current].slice(0, ACTIVITY_LIMIT);
}
function ActivityPanel(props) {
  const t = props.t;
  const [events, setEvents] = React2.useState([]);
  const [error, setError] = React2.useState("");
  const [loading, setLoading] = React2.useState(true);
  const [open, setOpen] = React2.useState(false);
  const [tick, setTick] = React2.useState(0);
  const [now, setNow] = React2.useState(() => Date.now());
  const [source, setSource] = React2.useState("plugin");
  const [engineEvents, setEngineEvents] = React2.useState([]);
  const [engineError, setEngineError] = React2.useState("");
  const [injected, setInjected] = React2.useState(null);
  const [injectedLoading, setInjectedLoading] = React2.useState(false);
  const [injectedError, setInjectedError] = React2.useState("");
  React2.useEffect(() => {
    let cancelled = false;
    let timer = null;
    let cursor;
    const poll = async () => {
      if (cancelled) return;
      if (typeof document !== "undefined" && document.visibilityState === "hidden") return;
      try {
        const data = await api.activity(cursor);
        if (cancelled) return;
        cursor = typeof data?.cursor === "string" || typeof data?.cursor === "number" ? data.cursor : cursor;
        const incoming = asArray(data?.events).map(normalizeEvent);
        setEvents((prev) => mergeNewEvents(prev, incoming));
        setError("");
        setLoading(false);
        setNow(Date.now());
      } catch (pollError) {
        if (cancelled) return;
        setError(errorMessage(pollError));
        setLoading(false);
      }
    };
    void poll();
    timer = setInterval(() => {
      void poll();
    }, ACTIVITY_INTERVAL_MS);
    const onVisibility = () => {
      if (typeof document !== "undefined" && document.visibilityState === "visible") void poll();
    };
    if (typeof document !== "undefined") document.addEventListener("visibilitychange", onVisibility);
    return () => {
      cancelled = true;
      if (timer !== null) clearInterval(timer);
      if (typeof document !== "undefined") document.removeEventListener("visibilitychange", onVisibility);
    };
  }, [tick]);
  React2.useEffect(() => {
    if (source !== "engine") return void 0;
    let cancelled = false;
    const load = async () => {
      try {
        const data = await api.recentActivity(30);
        if (cancelled) return;
        setEngineEvents(asArray(data?.events));
        setEngineError("");
      } catch (error2) {
        if (cancelled) return;
        setEngineError(errorMessage(error2));
      }
    };
    void load();
    return () => {
      cancelled = true;
    };
  }, [source, tick]);
  const openInjected = async (event) => {
    setInjected({ at: event.at });
    setInjectedLoading(true);
    setInjectedError("");
    try {
      const data = await api.injected(event.at);
      setInjected((prev) => prev !== null && prev.at === event.at ? { ...prev, result: data !== null && typeof data === "object" ? data : { found: false } } : prev);
    } catch (injectedFailure) {
      setInjectedError(errorMessage(injectedFailure));
    } finally {
      setInjectedLoading(false);
    }
  };
  const closeInjected = () => {
    setInjected(null);
    setInjectedError("");
  };
  const renderInjectedModal = () => {
    const result = injected?.result ?? null;
    const found = result !== null && result.found === true;
    let body2;
    if (injectedLoading) {
      body2 = h("p", { className: "hm-muted", role: "status" }, t("common.loading"));
    } else if (injectedError !== "") {
      body2 = h("p", { className: "hm-error", role: "alert" }, t("why.failed", { message: injectedError }));
    } else if (!found) {
      body2 = h("p", { className: "hm-muted" }, t("injected.missing"));
    } else {
      const sourceKey = `why.source.${String(result.source ?? "")}`;
      const sourceText = t(sourceKey);
      body2 = h(
        React2.Fragment,
        null,
        h(
          "div",
          { className: "hm-field" },
          h("span", { className: "hm-fieldLabel" }, t("why.query")),
          h("span", { className: "hm-fieldValue hm-mono" }, String(result.query ?? ""))
        ),
        h(
          "div",
          { className: "hm-field" },
          h("span", { className: "hm-fieldLabel" }, t("why.source")),
          h("span", { className: "hm-fieldValue" }, sourceText === sourceKey ? String(result.source ?? "") : sourceText)
        ),
        h("pre", { className: "hm-pre hm-injectedText" }, String(result.text ?? ""))
      );
    }
    return h(ui.Modal, {
      open: injected !== null,
      onClose: closeInjected,
      title: t("injected.title"),
      closeLabel: t("common.close"),
      footer: h(
        "div",
        { className: "hm-row" },
        h(ui.Button, {
          size: "sm",
          variant: "ghost",
          "data-modal-autofocus": "",
          onClick: closeInjected
        }, t("common.close"))
      )
    }, body2);
  };
  const rows = events.map((event, index) => {
    const key = `${String(event.at)}|${event.kind}|${index}`;
    const content = [
      h(ui.StateDot, {
        key: "dot",
        state: event.ok ? dotState(event.kind === "error" ? "error" : "done") : "error"
      }),
      h(
        "span",
        { key: "body", className: "hm-activityBody" },
        h(
          "span",
          { className: "hm-activitySummary" },
          h(ui.Tag, { tone: event.kind === "error" || !event.ok ? "danger" : "outline" }, kindLabel(t, event.kind)),
          " ",
          event.tier !== "" ? h(ui.Tag, { tone: "quiet" }, activityTierLabel(t, event.tier)) : null,
          " ",
          event.summary
        ),
        event.detail !== "" ? h("span", { className: "hm-activityDetail" }, event.detail) : null
      ),
      h("span", { key: "time", className: "hm-activityTime" }, timeText(t, event.at, now))
    ];
    if (event.kind === "recall") {
      return h("button", {
        key,
        type: "button",
        className: "hm-activityRow hm-activityRowButton",
        "aria-label": t("injected.open"),
        onClick: () => {
          void openInjected(event);
        }
      }, content);
    }
    return h("div", { key, className: "hm-activityRow" }, content);
  });
  const engineRows = engineEvents.map((event, index) => {
    const kind = String(event?.event ?? event?.kind ?? "event");
    const at = Number(event?.at ?? event?.timestamp ?? 0) || 0;
    const after = String(event?.new_memory ?? event?.after ?? "");
    const before = String(event?.old_memory ?? event?.before ?? "");
    return h(
      "div",
      { key: `${kind}-${index}`, className: "hm-activityRow" },
      h(ui.StateDot, { state: dotState(kind === "DELETE" ? "error" : "done") }),
      h(
        "span",
        { className: "hm-activityBody" },
        h(
          "span",
          { className: "hm-activitySummary" },
          h(ui.Tag, { tone: kind === "DELETE" ? "danger" : "outline" }, kind),
          " ",
          after.slice(0, 90) || before.slice(0, 90)
        )
      ),
      at > 0 ? h("span", { className: "hm-activityTime" }, timeText(t, at, now)) : null
    );
  });
  const renderSourceSwitch = () => h(
    "div",
    { className: "hm-activitySources" },
    h(ui.Button, {
      size: "sm",
      variant: source === "plugin" ? "outline" : "ghost",
      onClick: () => setSource("plugin")
    }, t("activity.sourcePlugin")),
    h(ui.Button, {
      size: "sm",
      variant: source === "engine" ? "outline" : "ghost",
      onClick: () => setSource("engine")
    }, t("activity.sourceEngine"))
  );
  if (source === "engine") {
    const engineBody = engineError !== "" ? h("div", { className: "hm-empty", role: "alert" }, h("p", { className: "hm-error" }, engineError)) : engineRows.length === 0 ? h("div", { className: "hm-empty" }, t("activity.empty")) : h("div", { className: "hm-activity" }, engineRows);
    return h(React2.Fragment, null, renderSourceSwitch(), engineBody);
  }
  let body;
  if (loading) {
    body = h("div", { className: "hm-state" }, h(ui.StateDot, { state: "ongoing" }), t("common.loading"));
  } else if (error !== "") {
    body = h(
      "div",
      { className: "hm-empty", role: "alert" },
      h("p", { className: "hm-error" }, t("activity.error", { message: error })),
      h(
        "div",
        { className: "hm-row" },
        h(ui.Button, { size: "sm", variant: "outline", onClick: () => {
          setTick((value) => value + 1);
        } }, t("common.retry"))
      )
    );
  } else if (rows.length === 0) {
    body = h("div", { className: "hm-empty" }, t("activity.empty"));
  } else {
    body = h("div", { className: "hm-activity" }, rows);
  }
  return h(
    React2.Fragment,
    null,
    h(ui.DisclosureRow, {
      icon: h(ui.StateDot, { state: error !== "" ? "error" : events.length > 0 ? "done" : "idle" }),
      title: events.length > 0 ? `${t("activity.title")} (${events.length})` : t("activity.title"),
      open,
      expandable: true,
      onToggle: () => {
        setOpen((value) => !value);
      },
      headerAccessory: h("span", { className: "hm-meta" }, t("activity.hint"))
    }, body),
    renderInjectedModal()
  );
}
var MEMHUB_ERROR_KEYS = Object.freeze({
  memhub_locked: "memhub.error.memhub_locked",
  embedding_mismatch: "memhub.error.embedding_mismatch",
  not_found: "memhub.error.not_found",
  // The host's import/pull routes use these codes for the same two situations.
  import_missing: "memhub.error.import_missing",
  memhub_not_detected: "memhub.error.memhub_not_detected"
});
function isAbsolutePath(value) {
  if (typeof value !== "string" || value === "") return false;
  return value.startsWith("/") || /^[A-Za-z]:[\\/]/.test(value);
}
function memhubErrorText(t, error) {
  const code = typeof error?.code === "string" ? error.code : "";
  const key = MEMHUB_ERROR_KEYS[code];
  if (key !== void 0) {
    const text = t(key);
    if (typeof text === "string" && text !== key) return text;
  }
  return t("memhub.error.generic", { message: errorMessage(error) });
}
function MemhubCard(props) {
  const t = props.t;
  const memhub = props.memhub ?? null;
  const onImported = props.onImported;
  const [busy, setBusy] = React2.useState("");
  const [result, setResult] = React2.useState(null);
  const [importOpen, setImportOpen] = React2.useState(false);
  const [importPath, setImportPath] = React2.useState("");
  const [pathError, setPathError] = React2.useState(false);
  const [detailsOpen, setDetailsOpen] = React2.useState(false);
  const detected = memhub !== null && memhub.detected === true;
  const detectedPath = typeof memhub?.path === "string" ? memhub.path : "";
  const detectedSize = formatBytes(memhub?.sizeBytes);
  if (memhub === null) return null;
  if (detected !== true) {
    return h(
      "section",
      { className: "hm-card hm-cardMissing" },
      h(
        "div",
        { className: "hm-cardHead" },
        h("h2", { className: "hm-h2" }, t("memhub.title"))
      ),
      h("p", { className: "hm-muted" }, t("memhub.missing"))
    );
  }
  const run = async (kind) => {
    if (busy !== "") return;
    if (kind === "import") {
      const target = importPath.trim();
      if (isAbsolutePath(target) === false) {
        setPathError(true);
        return;
      }
      setPathError(false);
      setBusy(kind);
      setResult(null);
      try {
        const data = await api.memhubImport(target);
        setResult({ kind, data: data ?? {} });
        setImportOpen(false);
        setImportPath("");
        if (typeof onImported === "function") onImported();
      } catch (error) {
        setResult({ kind, error });
      } finally {
        setBusy("");
      }
      return;
    }
    setBusy(kind);
    setResult(null);
    try {
      const data = kind === "export" ? await api.memhubExport() : await api.memhubPull();
      setResult({ kind, data: data ?? {} });
      if (kind === "pull" && typeof onImported === "function") onImported();
    } catch (error) {
      setResult({ kind, error });
    } finally {
      setBusy("");
    }
  };
  const renderResult = () => {
    if (result === null) return null;
    if (result.error !== void 0) {
      return h("p", { className: "hm-error", role: "alert" }, memhubErrorText(t, result.error));
    }
    const data = result.data ?? {};
    if (result.kind === "export") {
      const bytes = formatBytes(data.bytes);
      return h(
        "div",
        { className: "hm-memhubResult" },
        h("p", { className: "hm-muted", role: "status" }, t("memhub.result.export", {
          count: asNumber(data.count),
          path: typeof data.path === "string" ? data.path : ""
        })),
        bytes !== "" ? h("span", { className: "hm-meta" }, bytes) : null
      );
    }
    return h(
      "div",
      { className: "hm-memhubResult" },
      h("p", { className: "hm-muted", role: "status" }, t(
        result.kind === "pull" ? "memhub.result.pull" : "memhub.result.import",
        {
          imported: asNumber(data.imported),
          skipped: asNumber(data.skipped),
          failed: asNumber(data.failed)
        }
      )),
      typeof data.path === "string" && data.path !== "" ? h("span", { className: "hm-meta hm-mono" }, t("memhub.result.path", { path: data.path })) : null
    );
  };
  const actionButton = (kind, label, busyLabel, onClick, variant) => h(ui.Button, {
    key: kind,
    size: "sm",
    variant,
    disabled: busy !== "",
    onClick
  }, busy === kind ? busyLabel : label);
  const actions = h(
    "div",
    { className: "hm-memhubActions" },
    actionButton("export", t("memhub.export"), t("memhub.exporting"), () => {
      void run("export");
    }, "outline"),
    actionButton("pull", t("memhub.pull"), t("memhub.pulling"), () => {
      void run("pull");
    }, "outline"),
    h(ui.Button, {
      key: "import",
      size: "sm",
      variant: importOpen ? "ghost" : "outline",
      disabled: busy !== "",
      onClick: () => {
        setPathError(false);
        setImportOpen((value) => !value);
      }
    }, t("memhub.import"))
  );
  const importForm = importOpen ? h(
    "div",
    { className: "hm-memhubImport" },
    h(
      "div",
      { className: "hm-memhubImportField" },
      h("span", { className: "hm-fieldLabel" }, t("memhub.importPath")),
      h(ui.Input, {
        type: "text",
        value: importPath,
        placeholder: t("memhub.importPathPlaceholder"),
        "aria-label": t("memhub.importPath"),
        onChange: (event) => {
          setImportPath(event.target.value);
          setPathError(false);
        }
      })
    ),
    h(ui.Button, {
      size: "sm",
      variant: "primary",
      disabled: busy !== "",
      onClick: () => {
        void run("import");
      }
    }, busy === "import" ? t("memhub.importing") : t("memhub.importConfirm")),
    h(ui.Button, {
      size: "sm",
      variant: "ghost",
      onClick: () => {
        setImportOpen(false);
        setPathError(false);
      }
    }, t("memhub.importCancel"))
  ) : null;
  const fields = [
    h(
      "div",
      { key: "state", className: "hm-field" },
      h("span", { className: "hm-fieldLabel" }, t("memhub.state")),
      h(
        "span",
        { className: "hm-fieldValue" },
        h(ui.StateDot, { state: "done" }),
        t("memhub.detected")
      )
    )
  ];
  const details = [];
  if (detectedPath !== "") {
    details.push(h(
      "div",
      { key: "path", className: "hm-field" },
      h("span", { className: "hm-fieldLabel" }, t("memhub.path")),
      h("span", { className: "hm-fieldValue hm-mono" }, detectedPath)
    ));
  }
  if (detectedSize !== "" && asNumber(memhub?.sizeBytes) > 0) {
    details.push(h(
      "div",
      { key: "size", className: "hm-field" },
      h("span", { className: "hm-fieldLabel" }, t("memhub.size")),
      h("span", { className: "hm-fieldValue" }, detectedSize)
    ));
  }
  return h(
    "section",
    { className: "hm-card" },
    h(
      "div",
      { className: "hm-cardHead" },
      h("h2", { className: "hm-h2" }, t("memhub.title")),
      h(ui.Button, {
        size: "sm",
        variant: "ghost",
        onClick: () => {
          setDetailsOpen((value) => !value);
        }
      }, detailsOpen ? t("common.hideDetails") : t("common.details"))
    ),
    memhub?.pairing?.paired === true ? h("p", { className: "hm-muted" }, memhub?.pairing?.brokerRunning === true ? t("memhub.pairedBroker") : t("memhub.paired")) : null,
    h("dl", { className: "hm-grid" }, fields),
    actions,
    importForm,
    pathError ? h("p", { className: "hm-error", role: "alert" }, t("memhub.pathRequired")) : null,
    renderResult(),
    detailsOpen ? h(
      React2.Fragment,
      null,
      h("p", { className: "hm-muted" }, t("memhub.explain")),
      details.length > 0 ? h("dl", { className: "hm-grid" }, details) : null
    ) : null
  );
}
function useEscapeToClose(open, close) {
  React2.useEffect(() => {
    if (open !== true) return void 0;
    if (typeof document === "undefined") return void 0;
    const onKeyDown = (event) => {
      if (event.key === "Escape") close();
    };
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [open, close]);
}
function PickerPill(props) {
  const [open, setOpen] = React2.useState(false);
  const close = React2.useCallback(() => {
    setOpen(false);
  }, []);
  useEscapeToClose(open, close);
  const rows = props.items.map((item) => {
    const selected = item.key === props.selected;
    return h(
      "button",
      {
        key: item.key,
        type: "button",
        role: "menuitemradio",
        "aria-checked": selected ? "true" : "false",
        className: "hm-menuItem",
        onClick: () => {
          setOpen(false);
          props.onSelect(item.key);
        }
      },
      h("span", { className: "hm-menuItemIcon" }, h(Icon, { name: props.icon, size: 15 })),
      h("span", {
        className: item.wrap ? "hm-menuItemLabel hm-menuItemLabelWrap" : "hm-menuItemLabel",
        title: item.title
      }, item.title),
      selected ? h("span", { className: "hm-menuItemCheck" }, h(Icon, { name: "check", size: 14 })) : null
    );
  });
  return h(
    "div",
    { className: "hm-picker" },
    h(
      "button",
      {
        type: "button",
        className: "hm-pill",
        "aria-haspopup": "menu",
        "aria-expanded": open ? "true" : "false",
        "aria-label": props.ariaLabel,
        onClick: () => {
          setOpen((value) => !value);
        }
      },
      h("span", { className: "hm-pillIcon" }, h(Icon, { name: props.icon, size: 15 })),
      h("span", { className: "hm-pillLabel" }, props.label),
      h("span", { className: "hm-pillChevron" }, h(Icon, { name: "chevronDown", size: 14 }))
    ),
    open ? h(
      "div",
      { className: "hm-menuCard", role: "menu", "aria-label": props.title },
      h("div", { className: "hm-menuTitle" }, props.title),
      rows.length > 0 ? rows : h("div", { className: "hm-menuEmpty" }, props.emptyText)
    ) : null
  );
}
function FileRow(props) {
  const t = props.t;
  const [open, setOpen] = React2.useState(false);
  const close = React2.useCallback(() => {
    setOpen(false);
  }, []);
  useEscapeToClose(open, close);
  const meta = [];
  if (props.date !== "") meta.push(h("span", { key: "date" }, props.date));
  if (props.status !== "") meta.push(h("span", { key: "status", className: "hm-fileStatus", role: "status" }, props.status));
  const expanded = props.expanded === true;
  return h(
    "li",
    { className: `hm-file${expanded ? " hm-file-open" : ""}` },
    h(
      "div",
      { className: "hm-fileHead" },
      h(
        "div",
        {
          className: "hm-fileMain",
          role: "button",
          tabIndex: 0,
          "aria-expanded": expanded ? "true" : "false",
          "aria-label": t("row.expand"),
          onClick: () => {
            if (typeof props.onToggle === "function") props.onToggle();
          },
          onKeyDown: (event) => {
            if (event.key !== "Enter" && event.key !== " ") return;
            event.preventDefault();
            if (typeof props.onToggle === "function") props.onToggle();
          }
        },
        h("span", { className: "hm-fileIcon", "aria-hidden": "true" }, h(Icon, { name: "file", size: 17 })),
        h(
          "div",
          { className: "hm-fileText" },
          h("p", { className: "hm-fileTitle", title: props.title }, props.title),
          meta.length > 0 ? h("p", { className: "hm-fileDate" }, meta) : null
        )
      ),
      h(
        "div",
        { className: "hm-fileActions" },
        h("button", {
          type: "button",
          className: "hm-fileAction",
          "aria-label": t("row.actions"),
          "aria-haspopup": "menu",
          "aria-expanded": open ? "true" : "false",
          onClick: () => {
            setOpen((value) => !value);
          }
        }, h(Icon, { name: "chevronDown", size: 16 })),
        open ? h(
          "div",
          { className: "hm-menuCard", role: "menu" },
          props.actions.map((action) => h("button", {
            key: action.key,
            type: "button",
            role: "menuitem",
            className: `hm-actionItem${action.danger === true ? " hm-actionItem-danger" : ""}`,
            onClick: () => {
              setOpen(false);
              action.onSelect();
            }
          }, action.label))
        ) : null
      )
    ),
    expanded && typeof props.content === "string" && props.content !== "" ? h("p", { className: "hm-fileBody" }, props.content) : null
  );
}
function SettingsSection(props) {
  const t = typeof props.t === "function" ? props.t : typeof props.translate === "function" ? props.translate : (key) => key;
  useLocaleSubscription(props);
  const [tab, setTab] = React2.useState("personal");
  const [status, setStatus] = React2.useState(null);
  const [statusLoading, setStatusLoading] = React2.useState(true);
  const [statusError, setStatusError] = React2.useState("");
  const [starting, setStarting] = React2.useState(false);
  const [startError, setStartError] = React2.useState("");
  const [query, setQuery] = React2.useState("");
  const [searchQuery, setSearchQuery] = React2.useState("");
  const [lists, setLists] = React2.useState(emptyLists);
  const [refreshTick, setRefreshTick] = React2.useState(0);
  const [paging, setPaging] = React2.useState(() => ({
    personal: { page: 1, size: DEFAULT_PAGE_SIZE },
    project: { page: 1, size: DEFAULT_PAGE_SIZE },
    session: { page: 1, size: DEFAULT_PAGE_SIZE }
  }));
  const [editing, setEditing] = React2.useState(null);
  const [expandedRow, setExpandedRow] = React2.useState(null);
  const [savingId, setSavingId] = React2.useState("");
  const [savedId, setSavedId] = React2.useState("");
  const [rowError, setRowError] = React2.useState(null);
  const [deleteTarget, setDeleteTarget] = React2.useState(null);
  const [forgetTarget, setForgetTarget] = React2.useState(null);
  const [forgetting, setForgetting] = React2.useState(false);
  const [forgetError, setForgetError] = React2.useState("");
  const [dupeBusy, setDupeBusy] = React2.useState("");
  const [dupeScan, setDupeScan] = React2.useState(null);
  const [dupeNotice, setDupeNotice] = React2.useState(false);
  const dupeNoticeTimer = React2.useRef(null);
  const [dupeOpen, setDupeOpen] = React2.useState(false);
  const [dupeDone, setDupeDone] = React2.useState(null);
  const [dupeError, setDupeError] = React2.useState("");
  const [permissions, setPermissions] = React2.useState(null);
  const [captureBusy, setCaptureBusy] = React2.useState(false);
  const [captureError, setCaptureError] = React2.useState("");
  const [purgeOpen, setPurgeOpen] = React2.useState(false);
  const [eraseOpen, setEraseOpen] = React2.useState(false);
  const [eraseText, setEraseText] = React2.useState("");
  const [eraseBusy, setEraseBusy] = React2.useState(false);
  const [eraseUsage, setEraseUsage] = React2.useState(null);
  const [eraseError, setEraseError] = React2.useState("");
  const [snapshotBusy, setSnapshotBusy] = React2.useState("");
  const [snapshotNotice, setSnapshotNotice] = React2.useState("");
  const [snapshotExportedPath, setSnapshotExportedPath] = React2.useState("");
  const [snapshotPathCopied, setSnapshotPathCopied] = React2.useState(false);
  const [snapshotError, setSnapshotError] = React2.useState("");
  const [snapshotOpen, setSnapshotOpen] = React2.useState(false);
  const [snapshotPath, setSnapshotPath] = React2.useState("");
  const [snapshotMerge, setSnapshotMerge] = React2.useState(false);
  const [snapshotItems, setSnapshotItems] = React2.useState([]);
  const [snapshotLoading, setSnapshotLoading] = React2.useState(false);
  const snapshotCopyTimer = React2.useRef(null);
  const [narratives, setNarratives] = React2.useState({ items: [], error: "" });
  const [profileState, setProfileState] = React2.useState({ data: null, error: "" });
  const [purgeText, setPurgeText] = React2.useState("");
  const [purgeBusy, setPurgeBusy] = React2.useState("");
  const [purgeDone, setPurgeDone] = React2.useState(null);
  const [purgeError, setPurgeError] = React2.useState("");
  const [explainedIds, setExplainedIds] = React2.useState(() => /* @__PURE__ */ new Set());
  const [why, setWhy] = React2.useState(null);
  const [whyLoading, setWhyLoading] = React2.useState(false);
  const [whyError, setWhyError] = React2.useState("");
  const [deleting, setDeleting] = React2.useState(false);
  const [deleteError, setDeleteError] = React2.useState("");
  const [diagOpen, setDiagOpen] = React2.useState(false);
  const [engine, setEngine] = React2.useState(null);
  const [engineBusy, setEngineBusy] = React2.useState(false);
  const [engineError, setEngineError] = React2.useState("");
  const [engineSaved, setEngineSaved] = React2.useState(false);
  const [engineOpen, setEngineOpen] = React2.useState(false);
  const [projects, setProjects] = React2.useState(emptyPicker);
  const [projectChoice, setProjectChoice] = React2.useState(null);
  const [sessions, setSessions] = React2.useState(emptyPicker);
  const [sessionChoice, setSessionChoice] = React2.useState(null);
  const [checking, setChecking] = React2.useState(false);
  const [updateResult, setUpdateResult] = React2.useState(null);
  const [autoUpdate, setAutoUpdate] = React2.useState(null);
  const [masterBusy, setMasterBusy] = React2.useState(false);
  const [installing, setInstalling] = React2.useState(false);
  const [installResult, setInstallResult] = React2.useState(null);
  const [masterError, setMasterError] = React2.useState("");
  const [copiedId, setCopiedId] = React2.useState("");
  const [copyFailedId, setCopyFailedId] = React2.useState("");
  const savedTimer = React2.useRef(null);
  const copyTimer = React2.useRef(null);
  const now = Date.now();
  const refresh = React2.useCallback(() => {
    setRefreshTick((value) => value + 1);
  }, []);
  React2.useEffect(() => {
    if (engine !== null) return;
    const model = status?.model;
    if (!model) return;
    setEngine({
      provider: model.provider ?? "",
      model: model.model ?? "",
      maxTokens: model.maxTokens ?? 4096,
      outputTokenParameter: model.outputTokenParameter === "max_completion_tokens" ? "max_completion_tokens" : "max_tokens",
      timeoutMs: model.timeoutMs ?? 18e4,
      halfLifeDays: status?.recall?.halfLifeDays ?? 30,
      concurrency: status?.captureSettings?.concurrency ?? 2,
      maxPerDrain: status?.captureSettings?.maxPerDrain ?? 8,
      maxAttempts: status?.captureSettings?.maxAttempts ?? 20,
      disableReasoning: model.disableReasoning !== false
    });
  }, [engine, status]);
  const saveEngine = async () => {
    if (engine === null || engineBusy) return;
    setEngineBusy(true);
    setEngineError("");
    setEngineSaved(false);
    try {
      await api.setSettings({
        llm: {
          source: "dsh",
          provider: engine.provider,
          model: engine.model,
          maxTokens: Number(engine.maxTokens) || 4096,
          outputTokenParameter: engine.outputTokenParameter === "max_completion_tokens" ? "max_completion_tokens" : "max_tokens",
          timeoutMs: Number(engine.timeoutMs) || 18e4,
          disableReasoning: engine.disableReasoning !== false
        },
        recall: { halfLifeDays: Number(engine.halfLifeDays) || 30 },
        capture: {
          concurrency: Number(engine.concurrency) || 1,
          maxPerDrain: Number(engine.maxPerDrain) || 8,
          maxAttempts: Number(engine.maxAttempts) || 20
        }
      });
      setEngineSaved(true);
      refresh();
    } catch (error) {
      setEngineError(String(error?.message ?? error));
    } finally {
      setEngineBusy(false);
    }
  };
  React2.useEffect(() => () => {
    if (dupeNoticeTimer.current !== null) clearTimeout(dupeNoticeTimer.current);
    if (savedTimer.current !== null) clearTimeout(savedTimer.current);
    if (copyTimer.current !== null) clearTimeout(copyTimer.current);
    if (snapshotCopyTimer.current !== null) clearTimeout(snapshotCopyTimer.current);
  }, []);
  React2.useEffect(() => {
    let cancelled = false;
    setStatusLoading(true);
    setStatusError("");
    const read = refreshTick === 0 ? api.loadStatus() : api.readStatus();
    read.then((data) => {
      if (cancelled) return;
      setStatus(data ?? null);
      setStatusLoading(false);
    }).catch((error) => {
      if (cancelled) return;
      setStatusError(errorMessage(error));
      setStatusLoading(false);
    });
    return () => {
      cancelled = true;
    };
  }, [refreshTick]);
  React2.useEffect(() => {
    const timer = setInterval(() => {
      api.readStatus().then((data) => {
        if (data) setStatus(data);
      }).catch(() => {
      });
    }, 15e3);
    return () => clearInterval(timer);
  }, []);
  const statusProjectKey = typeof status?.project?.key === "string" ? status.project.key : "";
  const statusProjectTitle = typeof status?.project?.title === "string" ? status.project.title : "";
  const currentSessionId = typeof status?.session?.id === "string" ? status.session.id : "";
  const projectKey = typeof projectChoice === "string" && projectChoice !== "" ? projectChoice : statusProjectKey;
  const sessionFilter = typeof sessionChoice === "string" ? sessionChoice : "";
  const masterOff = status?.enabled === false;
  React2.useEffect(() => {
    if (masterOff || autoUpdateChecked) return void 0;
    autoUpdateChecked = true;
    let cancelled = false;
    void api.updateCheck(false).then((data) => {
      if (cancelled || data === null || typeof data !== "object") return;
      setAutoUpdate({
        latest: typeof data.latest === "string" ? data.latest : "",
        behind: data.behind === true,
        url: typeof data.url === "string" ? data.url : "",
        error: typeof data.error === "string" ? data.error : ""
      });
    }).catch(() => {
    });
    return () => {
      cancelled = true;
    };
  }, [masterOff]);
  React2.useEffect(() => {
    const timer = setTimeout(() => {
      setSearchQuery(query.trim());
    }, 300);
    return () => {
      clearTimeout(timer);
    };
  }, [query]);
  React2.useEffect(() => {
    if (masterOff) return void 0;
    let cancelled = false;
    setProjects((prev) => ({ ...prev, loading: true, error: "" }));
    api.projects().then((data) => {
      if (cancelled) return;
      const items = asArray(data?.items).map(normalizeProject).filter((item) => item.key !== "");
      const current = typeof data?.current === "string" ? data.current : "";
      setProjects({ loading: false, error: "", items });
      setProjectChoice((prev) => typeof prev === "string" && prev !== "" ? prev : current);
    }).catch((error) => {
      if (cancelled) return;
      setProjects({ loading: false, error: errorMessage(error), items: [] });
    });
    return () => {
      cancelled = true;
    };
  }, [refreshTick, masterOff]);
  React2.useEffect(() => {
    if (masterOff || tab !== "personal") return void 0;
    let cancelled = false;
    void api.profile().then((data) => {
      if (!cancelled) setProfileState({ data: data?.profile ?? null, error: "" });
    }).catch((error) => {
      if (!cancelled) setProfileState({ data: null, error: errorMessage(error) });
    });
    return () => {
      cancelled = true;
    };
  }, [tab, masterOff, refreshTick]);
  React2.useEffect(() => {
    if (masterOff || tab !== "project") return void 0;
    if (projectKey === "") {
      setSessions({ loading: false, error: "", items: [] });
      return void 0;
    }
    let cancelled = false;
    setSessions((prev) => ({ ...prev, loading: true, error: "" }));
    api.sessions(projectKey).then((data) => {
      if (cancelled) return;
      const items = asArray(data?.items).map(normalizeSession).filter((item) => item.sessionId !== "");
      setSessions({ loading: false, error: "", items });
    }).catch((error) => {
      if (cancelled) return;
      setSessions({ loading: false, error: errorMessage(error), items: [] });
    });
    return () => {
      cancelled = true;
    };
  }, [tab, projectKey, refreshTick, masterOff]);
  const listRequest = (key, extra) => {
    const { page, size } = paging[key];
    const request2 = { limit: size, offset: (page - 1) * size, ...extra };
    return searchQuery === "" ? api.list(request2) : api.list({ ...request2, query: searchQuery });
  };
  React2.useEffect(() => {
    if (masterOff || tab !== "personal") return void 0;
    let cancelled = false;
    setLists((prev) => ({ ...prev, personal: { ...prev.personal, loading: true, error: "", fallback: false } }));
    void (async () => {
      try {
        const data = await listRequest("personal", { tier: "personal" });
        if (cancelled) return;
        const items = asArray(data?.items).map(normalizeItem);
        setLists((prev) => ({
          ...prev,
          personal: { loading: false, error: "", items, total: asNumber(data?.total, items.length), fallback: false }
        }));
      } catch (error) {
        if (cancelled) return;
        setLists((prev) => ({
          ...prev,
          personal: { loading: false, error: errorMessage(error), items: [], total: 0, fallback: false }
        }));
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [tab, masterOff, searchQuery, refreshTick, paging.personal]);
  React2.useEffect(() => {
    if (masterOff || tab !== "personal") return void 0;
    let cancelled = false;
    void api.profile().then((data) => {
      if (!cancelled) setProfileState({ data: data?.profile ?? null, error: "" });
    }).catch((error) => {
      if (!cancelled) setProfileState({ data: null, error: errorMessage(error) });
    });
    return () => {
      cancelled = true;
    };
  }, [tab, masterOff, refreshTick]);
  React2.useEffect(() => {
    if (masterOff || tab !== "project") return void 0;
    let cancelled = false;
    const scope = projectKey === "" ? {} : { projectKey };
    setLists((prev) => ({ ...prev, project: { ...prev.project, loading: true, error: "", fallback: false } }));
    void (async () => {
      try {
        const data = await listRequest("project", { tier: "project", ...scope });
        if (cancelled) return;
        const items = asArray(data?.items).map(normalizeItem);
        setLists((prev) => ({
          ...prev,
          project: { loading: false, error: "", items, total: asNumber(data?.total, items.length), fallback: false }
        }));
      } catch (error) {
        if (cancelled) return;
        setLists((prev) => ({
          ...prev,
          project: { loading: false, error: errorMessage(error), items: [], total: 0, fallback: false }
        }));
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [tab, masterOff, searchQuery, refreshTick, projectKey, paging.project]);
  React2.useEffect(() => {
    if (masterOff || tab !== "personal") return void 0;
    let cancelled = false;
    void api.profile().then((data) => {
      if (!cancelled) setProfileState({ data: data?.profile ?? null, error: "" });
    }).catch((error) => {
      if (!cancelled) setProfileState({ data: null, error: errorMessage(error) });
    });
    return () => {
      cancelled = true;
    };
  }, [tab, masterOff, refreshTick]);
  React2.useEffect(() => {
    if (masterOff || tab !== "project") return void 0;
    let cancelled = false;
    const scope = projectKey === "" ? {} : { projectKey };
    setLists((prev) => ({ ...prev, session: { ...prev.session, loading: true, error: "", fallback: false } }));
    void (async () => {
      try {
        const data = await listRequest("session", { tier: "session", sessionId: sessionFilter, ...scope });
        if (cancelled) return;
        const items = asArray(data?.items).map(normalizeItem);
        setLists((prev) => ({
          ...prev,
          session: { loading: false, error: "", items, total: asNumber(data?.total, items.length), fallback: false }
        }));
      } catch (error) {
        if (cancelled) return;
        setLists((prev) => ({
          ...prev,
          session: { loading: false, error: errorMessage(error), items: [], total: 0, fallback: false }
        }));
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [tab, masterOff, searchQuery, refreshTick, projectKey, sessionFilter, paging.session]);
  React2.useEffect(() => {
    if (masterOff) return void 0;
    let cancelled = false;
    api.explained().then((data) => {
      if (cancelled) return;
      setExplainedIds(new Set(asArray(data?.ids).filter((id) => typeof id === "string" && id !== "")));
    }).catch(() => {
      if (cancelled) return;
      setExplainedIds(/* @__PURE__ */ new Set());
    });
    return () => {
      cancelled = true;
    };
  }, [tab, refreshTick, masterOff]);
  React2.useEffect(() => {
    for (const key of PAGED_LISTS) {
      const pages = Math.max(1, Math.ceil(asNumber(lists[key].total) / paging[key].size));
      if (paging[key].page > pages) {
        setPaging((prev) => ({ ...prev, [key]: { ...prev[key], page: pages } }));
        return;
      }
    }
  }, [lists, paging]);
  React2.useEffect(() => {
    if (masterOff) setEditing(null);
  }, [masterOff]);
  const startSidecar = React2.useCallback(async () => {
    if (starting) return;
    setStarting(true);
    setStartError("");
    try {
      const data = await api.start();
      if (data !== null && typeof data === "object") {
        setStatus(data);
        setStatusError("");
        setStatusLoading(false);
      }
      setRefreshTick((value) => value + 1);
    } catch (error) {
      setStartError(errorMessage(error));
    } finally {
      setStarting(false);
    }
  }, [starting]);
  const setMaster = async (next) => {
    if (masterBusy) return;
    const value = typeof next === "boolean" ? next : !masterOff;
    setMasterBusy(true);
    setMasterError("");
    try {
      const data = await api.setSettings({ enabled: value });
      const applied = data?.settings?.enabled;
      setStatus((prev) => ({ ...prev ?? {}, enabled: typeof applied === "boolean" ? applied : value }));
    } catch (error) {
      setMasterError(errorMessage(error));
    } finally {
      setMasterBusy(false);
    }
  };
  const onMasterChange = (next) => {
    void setMaster(next);
  };
  const closeEditor = React2.useCallback(() => {
    setEditing(null);
    setRowError(null);
  }, []);
  const startEditing = (item) => {
    if (masterOff) return;
    setRowError(null);
    setEditing({ id: item.id, draft: item.content });
  };
  const saveEditing = async () => {
    if (editing === null || masterOff) return;
    const content = editing.draft.trim();
    if (content === "") {
      setRowError({ id: editing.id, message: t("row.emptyContent") });
      return;
    }
    const id = editing.id;
    setSavingId(id);
    setRowError(null);
    try {
      const data = await api.update({ tier: "personal", id, content });
      const updated = normalizeItem(data?.item ?? {});
      setLists((prev) => ({
        ...prev,
        personal: {
          ...prev.personal,
          items: prev.personal.items.map((item) => item.id === id ? { ...item, ...updated, id, content } : item)
        }
      }));
      setEditing(null);
      setSavedId(id);
      if (savedTimer.current !== null) clearTimeout(savedTimer.current);
      savedTimer.current = setTimeout(() => {
        savedTimer.current = null;
        setSavedId("");
      }, 2e3);
    } catch (error) {
      setRowError({ id, message: errorMessage(error) });
    } finally {
      setSavingId("");
    }
  };
  const confirmDelete = async () => {
    if (deleteTarget === null || deleting || masterOff) return;
    setDeleting(true);
    setDeleteError("");
    try {
      await api.delete({ tier: deleteTarget.tier, id: deleteTarget.id });
      setLists((prev) => {
        const list = prev[deleteTarget.tier];
        const items = list.items.filter((item) => item.id !== deleteTarget.id);
        return {
          ...prev,
          [deleteTarget.tier]: { ...list, items, total: Math.max(0, list.total - 1) }
        };
      });
      setDeleteTarget(null);
      setRefreshTick((value) => value + 1);
    } catch (error) {
      setDeleteError(errorMessage(error));
    } finally {
      setDeleting(false);
    }
  };
  const confirmForget = async () => {
    if (forgetTarget === null || forgetting || masterOff) return;
    setForgetting(true);
    setForgetError("");
    try {
      await api.forget(forgetTarget.id);
      setLists((prev) => {
        const list = prev[forgetTarget.tier];
        const items = list.items.filter((item) => item.id !== forgetTarget.id);
        return {
          ...prev,
          [forgetTarget.tier]: { ...list, items, total: Math.max(0, list.total - 1) }
        };
      });
      setForgetTarget(null);
      setRefreshTick((value) => value + 1);
    } catch (error) {
      setForgetError(errorMessage(error));
    } finally {
      setForgetting(false);
    }
  };
  React2.useEffect(() => {
    let cancelled = false;
    api.loadSettings().then((settings) => {
      if (cancelled) return;
      setPermissions({
        disabledCaptureProjects: asArray(settings?.permissions?.disabledCaptureProjects).filter((key) => typeof key === "string" && key !== "")
      });
    }).catch(() => {
      if (cancelled) return;
      setPermissions({ disabledCaptureProjects: [] });
    });
    return () => {
      cancelled = true;
    };
  }, []);
  const captureKeys = permissions?.disabledCaptureProjects ?? [];
  const captureDisabled = projectKey !== "" && captureKeys.includes(projectKey);
  const toggleCapture = async (next) => {
    if (captureBusy || projectKey === "") return;
    const updated = next ? captureKeys.includes(projectKey) ? captureKeys : [...captureKeys, projectKey] : captureKeys.filter((key) => key !== projectKey);
    setCaptureBusy(true);
    setCaptureError("");
    try {
      const data = await api.setSettings({ permissions: { disabledCaptureProjects: updated } });
      const saved = data?.settings?.permissions?.disabledCaptureProjects;
      setPermissions({
        disabledCaptureProjects: Array.isArray(saved) ? saved.filter((key) => typeof key === "string" && key !== "") : updated
      });
    } catch (error) {
      setCaptureError(errorMessage(error));
    } finally {
      setCaptureBusy(false);
    }
  };
  const memoryTotal = () => {
    const counts = status?.counts ?? null;
    if (counts === null) return null;
    return asNumber(counts.personal) + asNumber(counts.project) + asNumber(counts.session);
  };
  const confirmPurge = async () => {
    if (purgeBusy !== "" || purgeText.trim() !== "PURGE") return;
    setPurgeBusy("purge");
    setPurgeError("");
    try {
      const data = await api.purge("PURGE");
      setPurgeOpen(false);
      setPurgeText("");
      setPurgeDone(asNumber(data?.purged));
      refresh();
    } catch (error) {
      setPurgeError(errorMessage(error));
    } finally {
      setPurgeBusy("");
    }
  };
  const purgeHint = () => {
    if (purgeError !== "") return t("purge.failed", { message: purgeError });
    if (purgeDone !== null) return t("purge.done", { n: purgeDone });
    return "";
  };
  const openWhy = async (item) => {
    setWhy({ id: item.id, title: memoryTitle(item.content, t("row.untitled")), result: null });
    setWhyLoading(true);
    setWhyError("");
    try {
      const data = await api.explain(item.id);
      setWhy((prev) => prev !== null && prev.id === item.id ? { ...prev, result: data !== null && typeof data === "object" ? data : { found: false } } : prev);
    } catch (error) {
      setWhyError(errorMessage(error));
    } finally {
      setWhyLoading(false);
    }
  };
  const scanDuplicates = async () => {
    if (dupeBusy !== "") return;
    setDupeBusy("scan");
    setDupeError("");
    setDupeDone(null);
    try {
      const data = await api.duplicates();
      const groups = asArray(data?.groups).filter((group) => group !== null && typeof group === "object" && typeof group.tier === "string" && Array.isArray(group.drop) && group.drop.length > 0);
      const total = asNumber(data?.total, groups.reduce((sum, group) => sum + asNumber(group.count, group.drop.length), 0));
      setDupeScan({ groups, total });
      setDupeOpen(total > 0);
      if (total === 0) {
        setDupeNotice(true);
        if (dupeNoticeTimer.current !== null) clearTimeout(dupeNoticeTimer.current);
        dupeNoticeTimer.current = setTimeout(() => {
          dupeNoticeTimer.current = null;
          setDupeNotice(false);
        }, 2e3);
      } else {
        setDupeNotice(false);
      }
    } catch (error) {
      setDupeScan(null);
      setDupeError(errorMessage(error));
    } finally {
      setDupeBusy("");
    }
  };
  const applyMerge = async () => {
    if (dupeScan === null || dupeBusy !== "" || dupeOpen !== true) return;
    setDupeBusy("merge");
    setDupeError("");
    let removed = 0;
    try {
      for (const group of dupeScan.groups) {
        await api.merge({ tier: group.tier, keep: group.keep, drop: group.drop });
        removed += asNumber(group.count, group.drop.length);
      }
      setDupeOpen(false);
      setDupeScan(null);
      setDupeDone(removed);
      refresh();
    } catch (error) {
      setDupeError(errorMessage(error));
    } finally {
      setDupeBusy("");
    }
  };
  const copyItem = async (item) => {
    const ok = await copyToClipboard(item.content);
    if (copyTimer.current !== null) {
      clearTimeout(copyTimer.current);
      copyTimer.current = null;
    }
    setCopiedId(ok ? item.id : "");
    setCopyFailedId(ok ? "" : item.id);
    copyTimer.current = setTimeout(() => {
      copyTimer.current = null;
      setCopiedId("");
      setCopyFailedId("");
    }, COPY_FEEDBACK_MS);
  };
  const checkUpdate = async () => {
    if (checking) return;
    setChecking(true);
    try {
      const data = await api.updateCheck(true);
      setAutoUpdate(null);
      setUpdateResult({
        current: typeof data?.current === "string" ? data.current : "",
        latest: typeof data?.latest === "string" ? data.latest : "",
        behind: data?.behind === true,
        url: typeof data?.url === "string" ? data.url : "",
        error: typeof data?.error === "string" ? data.error : ""
      });
    } catch (error) {
      setUpdateResult({ current: "", latest: "", behind: false, url: "", error: errorMessage(error) });
    } finally {
      setChecking(false);
    }
  };
  const installUpdate = async () => {
    const version = updateResult?.latest ?? "";
    if (installing || version === "") return;
    setInstalling(true);
    try {
      const data = await api.updateInstall(version);
      setInstallResult({ version: typeof data?.version === "string" ? data.version : version, error: "" });
    } catch (error) {
      setInstallResult({ version: "", error: errorMessage(error) });
    } finally {
      setInstalling(false);
    }
  };
  const sidecar = status?.sidecar ?? null;
  const sidecarReady = sidecar?.state === "ready";
  const workspaceCount = asNumber(lists.project.total) + asNumber(lists.session.total);
  const memoryDate = (item) => {
    const at = item.updatedAt ?? item.createdAt;
    const text = timeText(t, at, now);
    return text === "" ? "" : t("row.updatedAt", { time: text });
  };
  const rowActions = (tier, item) => {
    const actions = [{ key: "copy", label: t("row.copy"), onSelect: () => {
      void copyItem(item);
    } }];
    if (!masterOff && tier === "personal") {
      actions.push({ key: "edit", label: t("row.edit"), onSelect: () => {
        startEditing(item);
      } });
    }
    if (!masterOff && item.id !== "" && explainedIds.has(item.id)) {
      actions.push({ key: "why", label: t("row.why"), onSelect: () => {
        void openWhy(item);
      } });
    }
    if (!masterOff) {
      actions.push({
        key: "delete",
        label: t("row.delete"),
        danger: true,
        onSelect: () => {
          setDeleteError("");
          setDeleteTarget({ tier, id: item.id });
        }
      });
      actions.push({
        key: "forget",
        label: t("row.forget"),
        danger: true,
        onSelect: () => {
          setForgetError("");
          setForgetTarget({ tier, id: item.id });
        }
      });
    }
    return actions;
  };
  const dupeHint = () => {
    if (dupeError !== "") return t("dupes.failed", { message: dupeError });
    if (dupeDone !== null) return t("dupes.done", { n: dupeDone });
    if (dupeNotice && dupeScan !== null && dupeScan.total === 0) return t("dupes.none");
    return "";
  };
  const renderHeader = () => h(
    "header",
    { className: "hm-header" },
    h(
      "div",
      { className: "hm-headerMain" },
      h(
        "div",
        null,
        h("h1", { className: "hm-title" }, t("section.title")),
        h("p", { className: "hm-subtitle" }, t("section.subtitle"))
      )
    ),
    h(
      "div",
      { className: "hm-headerSwitch" },
      h(ui.Switch, {
        checked: !masterOff,
        label: t("master.label"),
        disabled: masterBusy,
        onChange: onMasterChange
      }),
      masterError !== "" ? h("p", { className: "hm-error", role: "alert" }, t("master.error", { message: masterError })) : null
    )
  );
  const renderSidecarBanner = () => {
    if (masterOff) return null;
    if (statusLoading && status === null) return null;
    if (sidecarReady && statusError === "") return null;
    const title = sidecar?.state === "installing" && sidecar?.venvReady === true ? t("banner.upgrading.title") : t("banner.notReady.title");
    const body = statusError !== "" ? t("banner.error", { message: statusError }) : sidecar?.state === "installing" && sidecar?.venvReady === true ? t("banner.upgrading.body", { target: sidecar?.targetSdkVersion || "" }) : t("banner.notReady.body", { state: sidecarStateLabel(t, sidecar) });
    const children = [
      h(
        "div",
        { key: "text", className: "hm-bannerText" },
        h("strong", null, title),
        h("p", null, body),
        sidecar?.lastError ? h("p", { className: "hm-error" }, t("banner.lastError", { message: sidecar.lastError })) : null,
        startError !== "" ? h("p", { className: "hm-error" }, startError) : null
      )
    ];
    const actions = [h(ui.Button, {
      key: "start",
      size: "sm",
      variant: "primary",
      disabled: starting,
      onClick: startSidecar
    }, starting ? t("banner.starting") : t("banner.start"))];
    if (statusError !== "") {
      actions.push(h(ui.Button, { key: "retry", size: "sm", variant: "outline", onClick: refresh }, t("common.retry")));
    }
    children.push(h("div", { key: "actions", className: "hm-bannerActions" }, actions));
    return h("section", { className: "hm-banner", role: "status" }, children);
  };
  const workspaceLabel = () => {
    const active = projects.items.find((item) => item.key === projectKey) ?? null;
    if (active?.title && active.title !== projectKey) return active.title;
    const settled = statusProjectTitle !== "" && statusProjectTitle !== projectKey;
    if (settled) return statusProjectTitle;
    if (projects.loading) return statusProjectTitle || t("project.loading");
    return projectKey !== "" ? shortId(projectKey) : t("project.none");
  };
  const renderWorkspaceBar = () => h(
    "div",
    { className: "hm-projectBar" },
    h(PickerPill, {
      t,
      icon: "folder",
      label: workspaceLabel(),
      title: t("project.workspace"),
      ariaLabel: t("project.select"),
      emptyText: t("project.empty"),
      items: projects.items.map((project) => ({
        key: project.key,
        title: project.title !== "" ? project.title : shortId(project.key)
      })),
      selected: projectKey,
      onSelect: (key) => {
        setProjectChoice(key);
        setSessionChoice(null);
        setLists(emptyLists());
        setPaging((prev) => ({
          ...prev,
          project: { ...prev.project, page: 1 },
          session: { ...prev.session, page: 1 }
        }));
      }
    }),
    h("span", { className: "hm-divider", "aria-hidden": "true" }),
    h("span", { className: "hm-projectCount" }, t("count.memories", { n: workspaceCount })),
    renderSearchField(),
    renderRefreshButton(),
    h(
      "label",
      { className: "hm-captureToggle", title: t("capture.disabledHint") },
      h("input", {
        type: "checkbox",
        className: "hm-captureCheck",
        checked: captureDisabled,
        disabled: captureBusy || projectKey === "" || permissions === null,
        "aria-label": t("capture.disabled"),
        onChange: (event) => {
          void toggleCapture(event.target.checked);
        }
      }),
      h("span", { className: "hm-captureLabel" }, t("capture.disabled"))
    ),
    captureError !== "" ? h("span", { className: "hm-error" }, t("capture.failed", { message: captureError })) : null
  );
  const renderBlockHead = (title, count) => h(
    "div",
    { className: "hm-blockHead" },
    h("h3", { className: "hm-blockTitle" }, title),
    h("span", { className: "hm-meta" }, t("count.items", { n: count }))
  );
  const renderPager = (key, list) => {
    const { page, size } = paging[key];
    const total = asNumber(list.total);
    if (total <= 0) return null;
    const pages = Math.max(1, Math.ceil(total / size));
    const changePage = (next) => {
      setPaging((prev) => ({ ...prev, [key]: { ...prev[key], page: next } }));
    };
    return h(
      "div",
      { className: "hm-pager" },
      h("span", { className: "hm-pagerTotal" }, t("pager.total", { n: total })),
      h(
        "div",
        { className: "hm-pagerNav" },
        h("button", {
          type: "button",
          className: "hm-pageButton",
          "aria-label": t("pager.prev"),
          title: t("pager.prev"),
          disabled: page <= 1,
          onClick: () => {
            changePage(page - 1);
          }
        }, h(Icon, { name: "chevronLeft", size: 14 })),
        h("span", { className: "hm-pagerStatus" }, t("pager.page", { page, pages })),
        h("button", {
          type: "button",
          className: "hm-pageButton",
          "aria-label": t("pager.next"),
          title: t("pager.next"),
          disabled: page >= pages,
          onClick: () => {
            changePage(page + 1);
          }
        }, h(Icon, { name: "chevronRight", size: 14 }))
      ),
      h(
        "label",
        { className: "hm-pagerSize" },
        h("span", null, t("pager.size")),
        h("select", {
          className: "hm-select",
          value: String(size),
          "aria-label": t("pager.size"),
          onChange: (event) => {
            const next = Number(event.target.value);
            setPaging((prev) => ({
              ...prev,
              [key]: { page: 1, size: PAGE_SIZES.includes(next) ? next : DEFAULT_PAGE_SIZE }
            }));
          }
        }, PAGE_SIZES.map((value) => h("option", { key: value, value: String(value) }, String(value))))
      )
    );
  };
  const renderProjectBlock = () => h(
    "section",
    { className: "hm-block" },
    renderBlockHead(t("project.memories"), lists.project.total),
    renderListFace("project", (list) => h(
      React2.Fragment,
      null,
      renderRows("project", list.items),
      renderPager("project", list)
    ), "empty.project")
  );
  const renderSessionBlock = () => h(
    "section",
    { className: "hm-block" },
    renderBlockHead(t("session.memories"), lists.session.total),
    renderNarratives(),
    renderSessionPicker(),
    renderSessionArea()
  );
  const renderNarratives = () => {
    const items = asArray(narratives.items);
    if (items.length === 0) return null;
    return h(
      "div",
      { className: "hm-narratives" },
      items.map((item) => h(
        "details",
        { key: item.id, className: "hm-narrative" },
        h(
          "summary",
          { className: "hm-narrativeHead" },
          h(Icon, { name: "brain", size: 14 }),
          h("span", null, t("narrative.title")),
          h("span", { className: "hm-narrativeTime" }, timeText(t, item.at, Date.now()))
        ),
        h("p", { className: "hm-narrativeText" }, item.text)
      ))
    );
  };
  const renderTabsRow = () => h("div", { className: "hm-tabsRow" }, renderTabs());
  const renderTabs = () => h(ui.SegmentedTabs, {
    items: [
      { value: "personal", label: t("tabs.personal"), id: "hy-memory-tab-personal", panelId: "hy-memory-panel-personal" },
      { value: "project", label: t("tabs.workspace"), id: "hy-memory-tab-project", panelId: "hy-memory-panel-project" },
      { value: "engine", label: t("tabs.engine"), id: "hy-memory-tab-engine", panelId: "hy-memory-panel-engine" }
    ],
    value: tab,
    onChange: (value) => {
      setTab(value);
    },
    label: t("tabs.label"),
    size: "sm"
  });
  const renderSearchField = () => h(
    "label",
    { className: "hm-searchField" },
    h(Icon, { name: "search", size: 14 }),
    h("input", {
      type: "search",
      className: "hm-searchInput",
      value: query,
      placeholder: t("search.placeholder"),
      "aria-label": t("search.placeholder"),
      onChange: (event) => {
        setQuery(event.target.value);
      }
    })
  );
  const renderRefreshButton = () => h("button", {
    type: "button",
    className: "hm-iconButton",
    "aria-label": t("files.refresh"),
    title: t("files.refresh"),
    onClick: refresh
  }, h(Icon, { name: "refresh", size: 14 }));
  const renderFilesHead = () => h(
    "div",
    { className: "hm-filesHead" },
    h("h2", { className: "hm-filesTitle" }, t("files.title")),
    renderSearchField(),
    renderRefreshButton()
  );
  const renderListFace = (tier, body, emptyKey) => {
    const list = lists[tier];
    if (list.loading && list.items.length === 0) {
      return h(
        "div",
        { className: "hm-state", role: "status" },
        h(ui.StateDot, { state: "ongoing" }),
        h("span", null, t("common.loading"))
      );
    }
    if (list.error !== "") {
      return h(
        "div",
        { className: "hm-empty", role: "alert" },
        h("p", { className: "hm-error" }, t("list.error", { message: list.error })),
        h(
          "div",
          { className: "hm-row" },
          h(ui.Button, { size: "sm", variant: "outline", onClick: refresh }, t("common.retry"))
        )
      );
    }
    if (list.items.length === 0) {
      return h(
        "div",
        { className: "hm-empty" },
        h("span", null, searchQuery !== "" ? t("empty.search", { query: searchQuery }) : t(emptyKey ?? `empty.${tier}`)),
        searchQuery === "" ? h("span", { className: "hm-emptyHint" }, t("empty.hint")) : null
      );
    }
    return h(
      React2.Fragment,
      null,
      list.fallback ? h("p", { className: "hm-muted" }, t("list.fallback")) : null,
      body(list)
    );
  };
  const renderFileRow = (tier, item) => {
    const statusText = savedId === item.id ? t("row.saved") : copiedId === item.id ? t("row.copied") : copyFailedId === item.id ? t("row.copyFailed") : "";
    return h(FileRow, {
      key: item.id,
      t,
      title: memoryTitle(item.content, t("row.untitled")),
      date: memoryDate(item),
      status: statusText,
      content: item.content,
      expanded: expandedRow === item.id,
      onToggle: () => {
        setExpandedRow((current) => current === item.id ? null : item.id);
      },
      actions: rowActions(tier, item)
    });
  };
  const renderEditorRow = (item) => h(
    "li",
    { key: item.id, className: "hm-file hm-fileEditor" },
    h("textarea", {
      className: "hm-textarea",
      rows: 3,
      value: editing.draft,
      "aria-label": t("row.edit"),
      onChange: (event) => {
        setEditing({ id: item.id, draft: event.target.value });
      }
    }),
    rowError !== null && rowError.id === item.id ? h("p", { className: "hm-error" }, t("row.saveFailed", { message: rowError.message })) : null,
    h(
      "div",
      { className: "hm-fileEditorActions" },
      h(ui.Button, {
        size: "sm",
        variant: "primary",
        disabled: savingId === item.id,
        onClick: saveEditing
      }, savingId === item.id ? t("row.saving") : t("row.save")),
      h(ui.Button, { size: "sm", variant: "ghost", onClick: closeEditor }, t("row.cancel"))
    )
  );
  const renderRows = (tier, items) => h(
    "ul",
    { className: "hm-files" },
    items.map((item) => editing !== null && editing.id === item.id && tier === "personal" ? renderEditorRow(item) : renderFileRow(tier, item))
  );
  const renderPersonal = () => renderListFace("personal", (list) => h(
    React2.Fragment,
    null,
    renderRows("personal", list.items),
    renderPager("personal", list)
  ));
  const renderSessionPicker = () => {
    const items = [
      { key: "", title: t("session.all") },
      // Session ids are the only identifier a user can match against a log or a
      // URL; shortening them to "session-" made every row look identical.
      ...sessions.items.map((entry) => ({ key: entry.sessionId, title: entry.sessionId, wrap: true }))
    ];
    return h(
      "div",
      { className: "hm-sessionBar" },
      h(PickerPill, {
        t,
        icon: "hash",
        label: sessionFilter === "" ? t("session.all") : sessionFilter,
        title: t("session.picker"),
        ariaLabel: t("session.select"),
        emptyText: t("session.emptyPicker"),
        items,
        selected: sessionFilter,
        onSelect: (key) => {
          setSessionChoice(key);
          setPaging((prev) => ({ ...prev, session: { ...prev.session, page: 1 } }));
        }
      })
    );
  };
  const sessionGroups = () => {
    const groups = /* @__PURE__ */ new Map();
    for (const item of lists.session.items) {
      if (!groups.has(item.sessionId)) groups.set(item.sessionId, []);
      groups.get(item.sessionId).push(item);
    }
    return [...groups.entries()].map(([key, rows]) => ({
      key,
      rows,
      updatedAt: rows.reduce((max, row) => Math.max(max, asNumber(row.updatedAt)), 0)
    })).sort((left, right) => {
      if (left.key === currentSessionId) return -1;
      if (right.key === currentSessionId) return 1;
      return right.updatedAt - left.updatedAt;
    });
  };
  const renderSessionArea = () => {
    const list = lists.session;
    if (list.loading && list.items.length === 0) {
      return h(
        "div",
        { className: "hm-state", role: "status" },
        h(ui.StateDot, { state: "ongoing" }),
        h("span", null, t("common.loading"))
      );
    }
    if (list.error !== "") {
      return h(
        "div",
        { className: "hm-empty", role: "alert" },
        h("p", { className: "hm-error" }, t("list.error", { message: list.error })),
        h(
          "div",
          { className: "hm-row" },
          h(ui.Button, { size: "sm", variant: "outline", onClick: refresh }, t("common.retry"))
        )
      );
    }
    const groups = sessionGroups();
    if (groups.length === 0) {
      return h(
        "div",
        { className: "hm-empty" },
        h("span", null, searchQuery !== "" ? t("empty.search", { query: searchQuery }) : sessionFilter !== "" ? t("empty.session") : t("empty.sessions"))
      );
    }
    return h(
      React2.Fragment,
      null,
      groups.map((group) => h(
        "section",
        {
          key: group.key === "" ? "__ungrouped__" : group.key,
          className: "hm-group"
        },
        h(
          "div",
          { className: "hm-groupHead" },
          h(
            "h4",
            { className: "hm-groupLabel" },
            h(Icon, { name: "hash", size: 13 }),
            group.key === "" ? t("row.ungrouped") : group.key
          ),
          h("span", { className: "hm-meta" }, t("count.items", { n: group.rows.length }))
        ),
        renderRows("session", group.rows)
      )),
      renderPager("session", list)
    );
  };
  const renderPersonalBody = () => h(React2.Fragment, null, renderProfileCard(), renderFilesHead(), renderPersonal());
  const renderProfileCard = () => {
    const profile = profileState.data ?? null;
    if (profileState.error !== "") return null;
    if (profile === null || Object.keys(profile.fields ?? {}).length === 0) return null;
    const entries = Object.entries(profile.fields);
    return h(
      "section",
      { className: "hm-card hm-profileCard" },
      h(
        "div",
        { className: "hm-cardHead" },
        h("h2", { className: "hm-h2" }, t("profile.title")),
        profile.at > 0 ? h("span", { className: "hm-muted" }, timeText(t, profile.at, Date.now())) : null
      ),
      h(
        "div",
        { className: "hm-profileFields" },
        entries.map(([key, value]) => h(
          "div",
          { key, className: "hm-profileField" },
          h("span", { className: "hm-profileKey" }, profileFieldLabel(t, key)),
          h("span", { className: "hm-profileValue" }, String(value))
        ))
      )
    );
  };
  const profileFieldLabel = (t2, key) => {
    const labelKey = `profile.field.${key}`;
    const label = t2(labelKey);
    return label === labelKey ? key : label;
  };
  const renderWorkspaceBody = () => h(
    React2.Fragment,
    null,
    renderWorkspaceBar(),
    renderProjectBlock(),
    renderSessionBlock()
  );
  const renderTabBody = () => {
    if (tab === "engine") return renderEngineBody();
    return tab === "personal" ? renderPersonalBody() : renderWorkspaceBody();
  };
  const renderEngineBody = () => [
    renderUsage(),
    renderEngine(),
    renderDiagnostics(),
    renderMemhub()
  ];
  const renderDeleteModal = () => h(
    ui.Modal,
    {
      open: deleteTarget !== null,
      onClose: () => {
        if (deleting) return;
        setDeleteTarget(null);
        setDeleteError("");
      },
      title: t("row.confirmDelete.title"),
      closeLabel: t("common.close"),
      footer: h(
        "div",
        { className: "hm-row" },
        h(ui.Button, {
          size: "sm",
          variant: "ghost",
          "data-modal-autofocus": "",
          onClick: () => {
            setDeleteTarget(null);
            setDeleteError("");
          }
        }, t("row.confirmDelete.cancel")),
        h(
          ui.Button,
          { size: "sm", variant: "primary", disabled: deleting, onClick: confirmDelete },
          deleting ? t("common.loading") : t("row.confirmDelete.confirm")
        )
      )
    },
    deleteTarget !== null ? h("p", { className: "hm-muted" }, t("row.confirmDelete.body", { tier: tierLabel(t, deleteTarget.tier) })) : null,
    deleteError !== "" ? h("p", { className: "hm-error" }, t("row.deleteFailed", { message: deleteError })) : null
  );
  const renderWhyModal = () => {
    const result = why?.result ?? null;
    const found = result !== null && result.found === true;
    const fields = [];
    if (found) {
      fields.push(h(
        "div",
        { key: "query", className: "hm-field" },
        h("span", { className: "hm-fieldLabel" }, t("why.query")),
        h("span", { className: "hm-fieldValue hm-mono" }, String(result.query ?? ""))
      ));
      fields.push(h(
        "div",
        { key: "tier", className: "hm-field" },
        h("span", { className: "hm-fieldLabel" }, t("why.tier")),
        h("span", { className: "hm-fieldValue" }, tierLabel(t, String(result.tier ?? "")))
      ));
      const score = asNumber(result.score);
      fields.push(h(
        "div",
        { key: "score", className: "hm-field" },
        h("span", { className: "hm-fieldLabel" }, t("why.score")),
        h("span", { className: "hm-fieldValue" }, Number.isFinite(score) ? score.toFixed(3) : String(result.score ?? ""))
      ));
      fields.push(h(
        "div",
        { key: "rank", className: "hm-field" },
        h("span", { className: "hm-fieldLabel" }, t("why.rank")),
        h("span", { className: "hm-fieldValue" }, `#${asNumber(result.rank)}`)
      ));
      fields.push(h(
        "div",
        { key: "at", className: "hm-field" },
        h("span", { className: "hm-fieldLabel" }, t("why.at")),
        h("span", { className: "hm-fieldValue" }, timeText(t, result.at, now))
      ));
      const usage = String(result.usage ?? "");
      if (usage !== "") {
        const usageKey = `why.usage.${usage}`;
        const usageText = t(usageKey);
        fields.push(h(
          "div",
          { key: "usage", className: "hm-field" },
          h("span", { className: "hm-fieldLabel" }, t("why.usage")),
          h("span", { className: "hm-fieldValue" }, usageText === usageKey ? usage : usageText)
        ));
      }
      const sourceKey = `why.source.${String(result.source ?? "")}`;
      const sourceText = t(sourceKey);
      fields.push(h(
        "div",
        { key: "source", className: "hm-field" },
        h("span", { className: "hm-fieldLabel" }, t("why.source")),
        h("span", { className: "hm-fieldValue" }, sourceText === sourceKey ? String(result.source ?? "") : sourceText)
      ));
    }
    let body;
    if (whyLoading) {
      body = h("p", { className: "hm-muted", role: "status" }, t("common.loading"));
    } else if (whyError !== "") {
      body = h("p", { className: "hm-error", role: "alert" }, t("why.failed", { message: whyError }));
    } else if (found) {
      body = h("dl", { className: "hm-grid" }, fields);
    } else {
      body = h("p", { className: "hm-muted" }, t("why.never"));
    }
    return h(
      ui.Modal,
      {
        open: why !== null,
        onClose: () => {
          setWhy(null);
          setWhyError("");
        },
        title: t("why.title"),
        closeLabel: t("common.close"),
        footer: h(
          "div",
          { className: "hm-row" },
          h(ui.Button, {
            size: "sm",
            variant: "ghost",
            "data-modal-autofocus": "",
            onClick: () => {
              setWhy(null);
              setWhyError("");
            }
          }, t("common.close"))
        )
      },
      why !== null ? h("p", { className: "hm-muted" }, why.title) : null,
      body
    );
  };
  const openErase = async () => {
    setEraseText("");
    setEraseError("");
    setEraseUsage(null);
    setEraseOpen(true);
    try {
      const usage = await api.dataUsage();
      setEraseUsage(usage ?? null);
    } catch {
    }
  };
  const confirmErase = async () => {
    if (eraseBusy) return;
    setEraseBusy(true);
    setEraseError("");
    try {
      await api.erase(eraseUsage?.bytes ?? 0);
      setEraseOpen(false);
      window.location?.reload?.();
    } catch (error) {
      setEraseError(errorMessage(error));
    } finally {
      setEraseBusy(false);
    }
  };
  const loadSnapshots = async () => {
    setSnapshotLoading(true);
    try {
      const data = await api.snapshotList();
      const items = asArray(data?.items);
      setSnapshotItems(items);
      if (snapshotPath.trim() === "" && items.length > 0 && typeof items[0]?.path === "string") {
        setSnapshotPath(items[0].path);
      }
    } catch {
      setSnapshotItems([]);
    } finally {
      setSnapshotLoading(false);
    }
  };
  const openSnapshotModal = () => {
    setSnapshotError("");
    setSnapshotOpen(true);
    void loadSnapshots();
  };
  const copySnapshotPath = async () => {
    if (snapshotExportedPath === "") return;
    const ok = await copyToClipboard(snapshotExportedPath);
    if (!ok) return;
    setSnapshotPathCopied(true);
    if (snapshotCopyTimer.current !== null) clearTimeout(snapshotCopyTimer.current);
    snapshotCopyTimer.current = setTimeout(() => {
      setSnapshotPathCopied(false);
    }, COPY_FEEDBACK_MS);
  };
  const exportSnapshot = async () => {
    if (snapshotBusy !== "") return;
    setSnapshotBusy("export");
    setSnapshotError("");
    setSnapshotNotice("");
    setSnapshotExportedPath("");
    setSnapshotPathCopied(false);
    try {
      const data = await api.snapshotExport({ includeEmbeddings: true });
      const path = String(data?.path ?? "");
      setSnapshotNotice(t("snapshot.exported", {
        n: asNumber(data?.count),
        size: formatBytes2(asNumber(data?.bytes)),
        path
      }));
      if (path !== "") {
        setSnapshotExportedPath(path);
        setSnapshotPath(path);
      }
    } catch (error) {
      setSnapshotError(errorMessage(error));
    } finally {
      setSnapshotBusy("");
    }
  };
  const importSnapshot = async () => {
    if (snapshotBusy !== "") return;
    const target = snapshotPath.trim();
    if (!target) {
      setSnapshotError(t("snapshot.pathRequired"));
      return;
    }
    setSnapshotBusy("import");
    setSnapshotError("");
    setSnapshotNotice("");
    setSnapshotExportedPath("");
    try {
      const data = await api.snapshotImport({ path: target, requireEmpty: !snapshotMerge });
      setSnapshotOpen(false);
      setSnapshotNotice(t("snapshot.imported", {
        n: asNumber(data?.imported),
        reEmbedded: asNumber(data?.reEmbedded)
      }));
      refresh();
    } catch (error) {
      const code = error?.code ?? "";
      setSnapshotError(
        code === "snapshot_target_not_empty" ? t("snapshot.error.notEmpty") : code === "snapshot_missing" ? t("snapshot.error.missing") : code === "embedding_mismatch" ? t("snapshot.error.embeddingMismatch") : code === "snapshot_user_mismatch" ? t("snapshot.error.userMismatch") : errorMessage(error)
      );
    } finally {
      setSnapshotBusy("");
    }
  };
  const renderSnapshotModal = () => h(
    ui.Modal,
    {
      open: snapshotOpen,
      onClose: () => {
        if (snapshotBusy === "") {
          setSnapshotOpen(false);
          setSnapshotError("");
        }
      },
      title: t("snapshot.importTitle"),
      closeLabel: t("common.close"),
      footer: h(
        "div",
        { className: "hm-row" },
        h(ui.Button, {
          size: "sm",
          variant: "ghost",
          "data-modal-autofocus": "",
          onClick: () => {
            setSnapshotOpen(false);
            setSnapshotError("");
          }
        }, t("row.confirmDelete.cancel")),
        h(ui.Button, {
          size: "sm",
          variant: "primary",
          disabled: snapshotBusy !== "" || snapshotPath.trim() === "",
          onClick: () => {
            void importSnapshot();
          }
        }, snapshotBusy === "import" ? t("snapshot.importing") : t("snapshot.importConfirm"))
      )
    },
    h("p", { className: "hm-muted" }, t("snapshot.importBody")),
    h(
      "div",
      { className: "hm-field" },
      h("span", { className: "hm-fieldLabel" }, t("snapshot.recentLabel")),
      snapshotLoading ? h("p", { className: "hm-muted" }, t("common.loading")) : snapshotItems.length === 0 ? h("p", { className: "hm-muted" }, t("snapshot.recentEmpty")) : h(
        "div",
        { className: "hm-snapshotList", role: "listbox", "aria-label": t("snapshot.recentLabel") },
        snapshotItems.map((item) => {
          const selected = snapshotPath.trim() === item.path;
          const stamp = item.exportedAt ? timeText(t, Date.parse(item.exportedAt) || item.mtimeMs, Date.now()) : "";
          return h(
            "button",
            {
              key: item.path,
              type: "button",
              role: "option",
              "aria-selected": selected,
              "data-selected": selected ? "true" : "false",
              className: "hm-snapshotOption",
              disabled: snapshotBusy !== "",
              onClick: () => {
                setSnapshotPath(item.path);
                setSnapshotError("");
              }
            },
            h("span", { className: "hm-mono" }, item.name),
            h(
              "span",
              { className: "hm-snapshotMeta" },
              h("span", null, t("snapshot.itemSummary", {
                n: asNumber(item.count),
                size: formatBytes2(asNumber(item.bytes))
              })),
              item.sdkVersion ? h("span", null, `SDK ${item.sdkVersion}`) : null,
              stamp !== "" ? h("span", null, stamp) : null
            )
          );
        })
      )
    ),
    h(
      "label",
      { className: "hm-field hm-purgeField" },
      h("span", { className: "hm-fieldLabel" }, t("snapshot.pathLabel")),
      h(
        "span",
        { className: "hm-inputWrap" },
        h("input", {
          type: "text",
          className: "hm-input",
          value: snapshotPath,
          disabled: snapshotBusy !== "",
          placeholder: t("snapshot.pathPlaceholder"),
          "aria-label": t("snapshot.pathLabel"),
          onChange: (event) => setSnapshotPath(String(event.target.value ?? ""))
        })
      )
    ),
    h(
      "label",
      { className: "hm-captureToggle" },
      h("input", {
        type: "checkbox",
        className: "hm-captureCheck",
        checked: snapshotMerge,
        disabled: snapshotBusy !== "",
        onChange: (event) => setSnapshotMerge(event.target.checked)
      }),
      t("snapshot.allowNonEmpty")
    ),
    snapshotError !== "" ? h("p", { className: "hm-error", role: "alert" }, snapshotError) : null
  );
  const formatBytes2 = (bytes) => {
    if (!Number.isFinite(bytes) || bytes <= 0) return "0 B";
    const units = ["B", "KB", "MB", "GB"];
    let value = bytes;
    let unit = 0;
    while (value >= 1024 && unit < units.length - 1) {
      value /= 1024;
      unit += 1;
    }
    return `${value.toFixed(value >= 10 || unit === 0 ? 0 : 1)} ${units[unit]}`;
  };
  const renderEraseModal = () => h(
    ui.Modal,
    {
      open: eraseOpen,
      onClose: () => {
        if (!eraseBusy) {
          setEraseOpen(false);
          setEraseText("");
        }
      },
      title: t("erase.title"),
      closeLabel: t("common.close"),
      footer: h(
        "div",
        { className: "hm-row" },
        h(ui.Button, {
          size: "sm",
          variant: "ghost",
          "data-modal-autofocus": "",
          onClick: () => {
            setEraseOpen(false);
            setEraseText("");
          }
        }, t("row.confirmDelete.cancel")),
        h(ui.Button, {
          size: "sm",
          variant: "outline",
          className: "hm-dangerAction",
          disabled: eraseBusy || eraseText.trim() !== "ERASE" || eraseUsage === null,
          onClick: () => {
            void confirmErase();
          }
        }, eraseBusy ? t("erase.busy") : t("erase.confirm"))
      )
    },
    h("p", { className: "hm-muted" }, t("erase.body")),
    h(
      "p",
      { className: "hm-muted" },
      eraseUsage === null ? t("erase.measuring") : t("erase.usage", { size: formatBytes2(eraseUsage.bytes), path: eraseUsage.path })
    ),
    h(
      "label",
      { className: "hm-field hm-purgeField" },
      h("span", { className: "hm-fieldLabel" }, t("erase.hint")),
      h(
        "span",
        { className: "hm-inputWrap" },
        h("input", {
          type: "text",
          className: "hm-input",
          value: eraseText,
          disabled: eraseBusy,
          placeholder: "ERASE",
          onChange: (event) => setEraseText(String(event.target.value ?? ""))
        })
      )
    ),
    eraseError !== "" ? h("p", { className: "hm-error" }, eraseError) : null
  );
  const renderPurgeModal = () => h(
    ui.Modal,
    {
      open: purgeOpen,
      onClose: () => {
        if (purgeBusy !== "") return;
        setPurgeOpen(false);
        setPurgeText("");
        setPurgeError("");
      },
      title: t("purge.title"),
      closeLabel: t("common.close"),
      footer: h(
        "div",
        { className: "hm-row" },
        h(ui.Button, {
          size: "sm",
          variant: "ghost",
          "data-modal-autofocus": "",
          onClick: () => {
            setPurgeOpen(false);
            setPurgeText("");
            setPurgeError("");
          }
        }, t("row.confirmDelete.cancel")),
        h(ui.Button, {
          size: "sm",
          variant: "outline",
          className: "hm-dangerAction",
          disabled: purgeBusy !== "" || purgeText.trim() !== "PURGE",
          onClick: () => {
            void confirmPurge();
          }
        }, purgeBusy !== "" ? t("purge.busy") : t("purge.confirm"))
      )
    },
    h("p", { className: "hm-muted" }, t("purge.body", { n: memoryTotal() ?? 0 })),
    h(
      "label",
      { className: "hm-field hm-purgeField" },
      h("span", { className: "hm-fieldLabel" }, t("purge.hint")),
      h(
        "span",
        { className: "hm-inputWrap" },
        h("input", {
          type: "text",
          className: "hm-input",
          value: purgeText,
          placeholder: "PURGE",
          "aria-label": t("purge.hint"),
          onChange: (event) => {
            setPurgeText(event.target.value);
          }
        })
      )
    ),
    purgeError !== "" ? h("p", { className: "hm-error", role: "alert" }, t("purge.failed", { message: purgeError })) : null
  );
  const renderDupeModal = () => h(
    ui.Modal,
    {
      open: dupeOpen && dupeScan !== null,
      onClose: () => {
        if (dupeBusy === "merge") return;
        setDupeOpen(false);
        setDupeScan(null);
        setDupeError("");
      },
      title: t("dupes.confirm.title"),
      closeLabel: t("common.close"),
      footer: h(
        "div",
        { className: "hm-row" },
        h(ui.Button, {
          size: "sm",
          variant: "ghost",
          "data-modal-autofocus": "",
          onClick: () => {
            setDupeOpen(false);
            setDupeScan(null);
            setDupeError("");
          }
        }, t("row.confirmDelete.cancel")),
        h(
          ui.Button,
          { size: "sm", variant: "primary", disabled: dupeBusy === "merge", onClick: () => {
            void applyMerge();
          } },
          dupeBusy === "merge" ? t("dupes.merging") : t("dupes.confirm.confirm")
        )
      )
    },
    dupeScan !== null ? h("p", { className: "hm-muted" }, t("dupes.confirm.body", {
      rows: dupeScan.total,
      groups: dupeScan.groups.length
    })) : null,
    dupeError !== "" ? h("p", { className: "hm-error" }, t("dupes.failed", { message: dupeError })) : null
  );
  const renderForgetModal = () => h(
    ui.Modal,
    {
      open: forgetTarget !== null,
      onClose: () => {
        if (forgetting) return;
        setForgetTarget(null);
        setForgetError("");
      },
      title: t("row.confirmForget.title"),
      closeLabel: t("common.close"),
      footer: h(
        "div",
        { className: "hm-row" },
        h(ui.Button, {
          size: "sm",
          variant: "ghost",
          "data-modal-autofocus": "",
          onClick: () => {
            setForgetTarget(null);
            setForgetError("");
          }
        }, t("row.confirmDelete.cancel")),
        h(
          ui.Button,
          { size: "sm", variant: "primary", disabled: forgetting, onClick: confirmForget },
          forgetting ? t("common.loading") : t("row.confirmForget.confirm")
        )
      )
    },
    forgetTarget !== null ? h("p", { className: "hm-muted" }, t("row.confirmForget.body")) : null,
    forgetError !== "" ? h("p", { className: "hm-error" }, t("row.forgetFailed", { message: forgetError })) : null
  );
  const renderActivity = () => h(ActivityPanel, { t });
  const renderDiagnostics = () => {
    const model = status?.model ?? null;
    const embedding = status?.embedding ?? null;
    const dir = dataDirPath(status);
    const size = dataDirSize(status);
    const modelText = model?.ready ? [model.provider, model.model].filter(Boolean).join(" / ") || t("diag.ready") : t("diag.notReady");
    const embeddingText = `${embedding?.mode === "remote" ? t("diag.remote") : embedding?.mode === "local" ? t("diag.local") : embedding?.mode ?? t("diag.unknown")} · ${embedding?.ready ? t("diag.ready") : t("diag.notReady")}`;
    const details = [
      h(
        "div",
        { key: "model", className: "hm-field" },
        h("span", { className: "hm-fieldLabel" }, t("diag.model")),
        h("span", { className: "hm-fieldValue" }, modelText)
      ),
      h(
        "div",
        { key: "embedding", className: "hm-field" },
        h("span", { className: "hm-fieldLabel" }, t("diag.embedding")),
        h("span", { className: "hm-fieldValue" }, embeddingText)
      ),
      h(
        "div",
        { key: "mode", className: "hm-field" },
        h("span", { className: "hm-fieldLabel" }, t("diag.mode")),
        h("span", { className: "hm-fieldValue" }, status?.mode ?? t("diag.unknown"))
      ),
      ...sidecar?.sdkVersion || sidecar?.targetSdkVersion ? [h(
        "div",
        { key: "sdkVersion", className: "hm-field" },
        h("span", { className: "hm-fieldLabel" }, t("diag.sdkVersion")),
        h(
          "span",
          { className: "hm-fieldValue hm-mono" },
          sidecar?.sdkVersion && sidecar?.targetSdkVersion && sidecar.sdkVersion !== sidecar.targetSdkVersion ? `${sidecar.sdkVersion} (target ${sidecar.targetSdkVersion})` : sidecar?.sdkVersion || sidecar?.targetSdkVersion
        )
      )] : [],
      h(
        "div",
        { key: "scene", className: "hm-field" },
        h("span", { className: "hm-fieldLabel" }, t("diag.scene")),
        h("span", { className: "hm-fieldValue" }, status?.scene ?? t("diag.unknown"))
      ),
      h(
        "div",
        { key: "project", className: "hm-field" },
        h("span", { className: "hm-fieldLabel" }, t("diag.project")),
        h(
          "span",
          { className: "hm-fieldValue" },
          status?.project?.title || (projectKey !== "" ? shortId(projectKey) : t("diag.unknown"))
        )
      ),
      h(
        "div",
        { key: "session", className: "hm-field" },
        h("span", { className: "hm-fieldLabel" }, t("diag.session")),
        h("span", { className: "hm-fieldValue hm-mono" }, status?.session?.title || (currentSessionId !== "" ? currentSessionId : t("diag.unknown")))
      )
    ];
    if (dir !== "") {
      details.push(h(
        "div",
        { key: "dir", className: "hm-field" },
        h("span", { className: "hm-fieldLabel" }, t("diag.dataDir")),
        h("span", { className: "hm-fieldValue hm-mono" }, dir)
      ));
    }
    if (size !== "") {
      details.push(h(
        "div",
        { key: "size", className: "hm-field" },
        h("span", { className: "hm-fieldLabel" }, t("diag.dataSize")),
        h("span", { className: "hm-fieldValue" }, size)
      ));
    }
    const engineStats = status?.engineStats ?? null;
    const engineMetrics = status?.engineMetrics ?? null;
    if (engineStats && typeof engineStats.total === "number") {
      const scenes = engineStats.scenes && typeof engineStats.scenes === "object" ? engineStats.scenes : {};
      details.push(h(
        "div",
        { key: "engineTotal", className: "hm-field" },
        h("span", { className: "hm-fieldLabel" }, t("diag.engineTotal")),
        h("span", { className: "hm-fieldValue hm-mono" }, `${engineStats.total}`)
      ));
      for (const [name, value] of Object.entries(scenes)) {
        details.push(h(
          "div",
          { key: `scene-${name}`, className: "hm-field" },
          h("span", { className: "hm-fieldLabel" }, t("diag.engineScene", { scene: name })),
          h("span", { className: "hm-fieldValue hm-mono" }, `${value?.count ?? 0}`)
        ));
      }
    }
    if (engineMetrics && engineMetrics.requests) {
      const requests = engineMetrics.requests;
      const latency = engineMetrics.avg_latency_ms ?? {};
      details.push(h(
        "div",
        { key: "engineReq", className: "hm-field" },
        h("span", { className: "hm-fieldLabel" }, t("diag.engineRequests")),
        h(
          "span",
          { className: "hm-fieldValue hm-mono" },
          t("diag.engineRequestValue", {
            done: requests.completed ?? 0,
            failed: requests.failed ?? 0,
            active: requests.active_sys1 ?? 0
          })
        )
      ));
      if (Number.isFinite(Number(latency.sys1_workflow_ms))) {
        details.push(h(
          "div",
          { key: "engineLatency", className: "hm-field" },
          h("span", { className: "hm-fieldLabel" }, t("diag.engineLatency")),
          h("span", { className: "hm-fieldValue hm-mono" }, `${Math.round(Number(latency.sys1_workflow_ms))} ms`)
        ));
      }
    }
    if (status?.maintenance?.at) {
      details.push(h(
        "div",
        { key: "maintenance", className: "hm-field" },
        h("span", { className: "hm-fieldLabel" }, t("diag.maintenance")),
        h(
          "span",
          { className: "hm-fieldValue" },
          t("diag.maintenanceValue", {
            time: timeText(t, status.maintenance.at, Date.now()),
            n: asNumber(status.maintenance.merged)
          })
        )
      ));
    }
    const totalCount = memoryTotal();
    const context = status?.context ?? null;
    const pending = Number.isFinite(Number(status?.capture?.pending)) ? Number(status.capture.pending) : null;
    const memoryTokens = asNumber(context?.memoryTokens);
    const totalTokens = asNumber(context?.totalTokens);
    return h(
      "section",
      { className: "hm-card" },
      h(
        "div",
        { className: "hm-cardHead" },
        h("h2", { className: "hm-h2" }, t("diag.title")),
        h(ui.Button, {
          size: "sm",
          variant: "ghost",
          onClick: () => {
            setDiagOpen((value) => !value);
          }
        }, diagOpen ? t("common.hideDetails") : t("common.details"))
      ),
      h(
        "div",
        { className: "hm-field" },
        h("span", { className: "hm-fieldLabel" }, t("diag.sidecar")),
        h(
          "span",
          { className: "hm-fieldValue" },
          h(ui.StateDot, { state: dotState(sidecar?.state) }),
          sidecarStateLabel(t, sidecar),
          sidecar?.port ? h("span", { className: "hm-mono" }, `:${sidecar.port}`) : null
        )
      ),
      sidecar?.upgradeError || sidecar?.sdkVersion && sidecar?.targetSdkVersion && sidecar.sdkVersion !== sidecar.targetSdkVersion ? h(
        "div",
        { className: "hm-upgradeNotice", role: "status" },
        h(
          "span",
          { title: sidecar?.upgradeError || void 0 },
          sidecar?.upgradeError ? t("diag.sdkUpgradeFailed", {
            current: sidecar?.sdkVersion || t("diag.unknown"),
            target: sidecar?.targetSdkVersion || "",
            error: sidecar.upgradeError
          }) : t("diag.sdkBehind", {
            current: sidecar?.sdkVersion || t("diag.unknown"),
            target: sidecar?.targetSdkVersion || ""
          })
        ),
        h(ui.Button, {
          size: "sm",
          variant: "outline",
          disabled: starting,
          onClick: startSidecar
        }, starting ? t("banner.starting") : t("diag.sdkRetryUpgrade"))
      ) : null,
      totalCount !== null ? h("p", { className: "hm-countLine" }, t("counts.total", { n: totalCount })) : null,
      context !== null && (memoryTokens > 0 || totalTokens > 0) ? h("p", { className: "hm-contextLine" }, t("diag.memoryTokens", { round: memoryTokens, total: totalTokens })) : null,
      pending !== null && pending > 0 ? h("p", { className: "hm-contextLine hm-pending" }, `${t("diag.pending", { n: pending })} · ${t("diag.pendingHint")}`) : null,
      h(
        "div",
        { className: "hm-dupeRow" },
        h(ui.Button, {
          size: "sm",
          variant: "outline",
          disabled: dupeBusy !== "",
          onClick: () => {
            void scanDuplicates();
          }
        }, dupeBusy === "scan" ? t("dupes.scanning") : t("dupes.action")),
        dupeHint() !== "" ? h("span", {
          className: `hm-dupeHint${dupeError !== "" ? " hm-error" : ""}`,
          role: "status"
        }, dupeHint()) : null,
        h(ui.Button, {
          size: "sm",
          variant: "outline",
          disabled: snapshotBusy !== "",
          onClick: () => {
            void exportSnapshot();
          }
        }, snapshotBusy === "export" ? t("snapshot.exporting") : t("snapshot.export")),
        h(ui.Button, {
          size: "sm",
          variant: "outline",
          disabled: snapshotBusy !== "",
          onClick: () => {
            openSnapshotModal();
          }
        }, t("snapshot.import")),
        h(ui.Button, {
          size: "sm",
          variant: "outline",
          className: "hm-dangerAction",
          disabled: purgeBusy !== "",
          onClick: () => {
            setPurgeText("");
            setPurgeError("");
            setPurgeDone(null);
            setPurgeOpen(true);
          }
        }, purgeBusy !== "" ? t("purge.busy") : t("purge.action")),
        h(ui.Button, {
          size: "sm",
          variant: "outline",
          className: "hm-dangerAction",
          disabled: eraseBusy,
          onClick: () => {
            void openErase();
          }
        }, t("erase.action")),
        purgeHint() !== "" ? h("span", {
          className: `hm-dupeHint${purgeError !== "" ? " hm-error" : ""}`,
          role: "status"
        }, purgeHint()) : null,
        snapshotNotice !== "" || snapshotError !== "" && !snapshotOpen ? h(
          "span",
          { className: "hm-inlineAction" },
          h("span", {
            className: `hm-dupeHint${snapshotError !== "" && !snapshotOpen ? " hm-error" : ""}`,
            role: "status"
          }, snapshotError !== "" && !snapshotOpen ? snapshotError : snapshotNotice),
          snapshotExportedPath !== "" && snapshotError === "" ? h(ui.Button, {
            size: "sm",
            variant: "ghost",
            onClick: () => {
              void copySnapshotPath();
            }
          }, snapshotPathCopied ? t("row.copied") : t("snapshot.copyPath")) : null
        ) : null
      ),
      diagOpen ? h("dl", { className: "hm-grid" }, details) : null,
      diagOpen ? h("pre", { className: "hm-pre" }, JSON.stringify(status, null, 2)) : null
    );
  };
  const renderUsageDays = (usage, write) => {
    const days = status?.usageDays;
    if (!days) return null;
    const bar = (series, key, label) => {
      const rows = Array.isArray(days[key]) ? days[key] : [];
      const max = Math.max(1, ...rows.map((row) => Number(row[series] ?? 0)));
      return h(
        "div",
        { className: "hm-days" },
        h("div", { className: "hm-daysHead" }, label),
        h(
          "div",
          { className: "hm-daysBars" },
          rows.map((row) => {
            const value = Number(row[series] ?? 0);
            const height = Math.round(value / max * 100);
            const day = String(row.day ?? "");
            return h(
              "div",
              {
                key: `${series}-${day}`,
                className: "hm-daysBar",
                title: `${day}: ${formatTokens(value)}`
              },
              h("span", { className: "hm-daysFill", style: { height: `${Math.max(value > 0 ? 6 : 0, height)}%` } }),
              h("span", { className: "hm-daysLabel" }, day.slice(5))
            );
          })
        )
      );
    };
    return h(
      "div",
      { className: "hm-daysGrid" },
      bar("tokens", "days", t("usage.daysRecalls")),
      bar("total", "writes", t("usage.daysWrites"))
    );
  };
  const renderUsage = () => {
    const usage = status?.context ?? null;
    const write = status?.writeUsage ?? null;
    const health = status?.modelHealth ?? null;
    const row = (label, value, hint, exact) => h(
      "div",
      {
        className: "hm-usageCell",
        title: exact === void 0 ? void 0 : `${exact}`
      },
      h("span", { className: "hm-usageLabel" }, label),
      h("strong", { className: "hm-usageValue" }, value),
      hint ? h("span", { className: "hm-usageHint" }, hint) : null
    );
    return h(
      "section",
      { className: "hm-card" },
      h(
        "div",
        { className: "hm-cardHead" },
        h("h2", { className: "hm-h2" }, t("usage.title"))
      ),
      h("p", { className: "hm-muted" }, t("usage.intro")),
      health && health.healthy === false ? h("p", { className: "hm-error", title: health.lastError || void 0 }, modelFailureMessage(t, health)) : null,
      h(
        "div",
        { className: "hm-usageGrid" },
        row(t("usage.recalls"), String(usage?.turns ?? 0), t("usage.recallsHint")),
        row(t("usage.items"), String(usage?.totalItems ?? 0), t("usage.itemsHint")),
        row(t("usage.tokens"), formatTokens(usage?.totalTokens ?? 0), t("usage.tokensHint"), `${usage?.totalTokens ?? 0}`),
        row(t("usage.lexical"), formatTokens(usage?.lexicalTurns ?? 0), t("usage.lexicalHint"), `${usage?.lexicalTurns ?? 0}`)
      ),
      renderUsageDays(usage, write),
      // Writing memory costs tokens too, and the SDK reports the real number
      // per write. Shown separately so memory can be accounted for on its own.
      h(
        "div",
        { className: "hm-usageGrid" },
        row(t("usage.writes"), formatTokens(write?.writes ?? 0), t("usage.writesHint"), `${write?.writes ?? 0}`),
        row(t("usage.writeTokens"), formatTokens(write?.total ?? 0), t("usage.writeTokensHint"), `${write?.total ?? 0}`),
        row(t("usage.promptTokens"), formatTokens(write?.prompt ?? 0), t("usage.promptHint"), `${write?.prompt ?? 0}`),
        row(t("usage.completionTokens"), formatTokens(write?.completion ?? 0), t("usage.completionHint"), `${write?.completion ?? 0}`)
      )
    );
  };
  const enginePickerLabel = () => {
    if (engine === null) return "";
    if (engine.provider === "" && engine.model === "") return t("engine.modelAuto", { model: status?.model?.dshDefault?.model || t("diag.unknown") });
    return engine.model;
  };
  const enginePickerItems = () => {
    if (engine === null) return [];
    const items = [{ key: "", title: t("engine.modelAuto", { model: status?.model?.dshDefault?.model || t("diag.unknown") }) }];
    const listed = (status?.model?.options ?? []).some((option) => option.provider === engine.provider && option.model === engine.model);
    if (engine.provider !== "" && engine.model !== "" && !listed) {
      items.push({ key: `${engine.provider}\0${engine.model}`, title: t("engine.currentOption", { provider: engine.provider, model: engine.model }) });
    }
    for (const option of status?.model?.options ?? []) {
      items.push({ key: `${option.provider}\0${option.model}`, title: option.label });
    }
    return items;
  };
  const renderEngine = () => {
    if (engine === null) return null;
    const options = status?.model?.options ?? [];
    const pinned = `${engine.provider}\0${engine.model}`;
    const defaultModel = status?.model?.dshDefault ?? null;
    const defaultLabel = defaultModel?.model || t("diag.unknown");
    const activeLabel = engine.provider === "" && engine.model === "" ? t("engine.summaryFollow", { model: defaultLabel }) : t("engine.summaryPinned", { model: engine.model });
    const listed = options.some((option) => option.provider === engine.provider && option.model === engine.model);
    return h(
      "section",
      { className: "hm-card" },
      h(
        "div",
        { className: "hm-cardHead" },
        h("h2", { className: "hm-h2" }, t("engine.title")),
        h(ui.Button, {
          size: "sm",
          variant: "ghost",
          onClick: () => {
            setEngineOpen((value) => !value);
          }
        }, engineOpen ? t("common.hideDetails") : t("common.details"))
      ),
      h("p", { className: "hm-muted" }, activeLabel),
      engineOpen ? h(
        "div",
        null,
        h("p", { className: "hm-muted" }, t("engine.modelHint")),
        h(
          "div",
          { className: "hm-engineGrid" },
          h(
            "label",
            { className: "hm-field" },
            h("span", { className: "hm-fieldLabel" }, t("engine.model")),
            // A native <select> cannot scroll or ellipsize long model ids the way
            // the shell's dropdowns do, so the same picker the project row uses is
            // reused here.
            h(PickerPill, {
              t,
              icon: "brain",
              label: enginePickerLabel(),
              title: t("engine.model"),
              ariaLabel: t("engine.model"),
              emptyText: t("engine.modelEmpty"),
              items: enginePickerItems(),
              selected: engine.provider === "" && engine.model === "" ? "" : pinned,
              onSelect: (value) => {
                if (value === "") {
                  setEngine({ ...engine, provider: "", model: "" });
                  return;
                }
                const [provider, model] = value.split("\0");
                setEngine({ ...engine, provider, model });
              }
            })
          ),
          h(
            "label",
            { className: "hm-field" },
            h("span", { className: "hm-fieldLabel" }, t("engine.maxTokens")),
            h("input", {
              className: "hm-input",
              type: "number",
              min: "256",
              step: "256",
              value: engine.maxTokens,
              onChange: (event) => setEngine({ ...engine, maxTokens: event.target.value })
            })
          ),
          h(
            "label",
            { className: "hm-field" },
            h("span", { className: "hm-fieldLabel" }, t("engine.outputTokenParam")),
            h(
              "select",
              {
                className: "hm-input",
                value: engine.outputTokenParameter === "max_completion_tokens" ? "max_completion_tokens" : "max_tokens",
                onChange: (event) => setEngine({ ...engine, outputTokenParameter: event.target.value })
              },
              h("option", { value: "max_tokens" }, "max_tokens"),
              h("option", { value: "max_completion_tokens" }, "max_completion_tokens")
            )
          ),
          h(
            "label",
            { className: "hm-field" },
            h("span", { className: "hm-fieldLabel" }, t("engine.timeoutMs")),
            h("input", {
              className: "hm-input",
              type: "number",
              min: "1000",
              step: "1000",
              value: engine.timeoutMs,
              onChange: (event) => setEngine({ ...engine, timeoutMs: event.target.value })
            })
          ),
          h(
            "label",
            { className: "hm-field" },
            h("span", { className: "hm-fieldLabel" }, t("engine.halfLife")),
            h("input", {
              className: "hm-input",
              type: "number",
              min: "0",
              step: "1",
              value: engine.halfLifeDays,
              onChange: (event) => setEngine({ ...engine, halfLifeDays: event.target.value })
            })
          ),
          h(
            "label",
            { className: "hm-field" },
            h("span", { className: "hm-fieldLabel" }, t("engine.concurrency")),
            h("input", {
              className: "hm-input",
              type: "number",
              min: "1",
              max: "4",
              step: "1",
              value: engine.concurrency,
              onChange: (event) => setEngine({ ...engine, concurrency: event.target.value })
            })
          ),
          h(
            "label",
            { className: "hm-field" },
            h("span", { className: "hm-fieldLabel" }, t("engine.maxPerDrain")),
            h("input", {
              className: "hm-input",
              type: "number",
              min: "1",
              max: "50",
              step: "1",
              value: engine.maxPerDrain,
              onChange: (event) => setEngine({ ...engine, maxPerDrain: event.target.value })
            })
          ),
          h(
            "label",
            { className: "hm-field" },
            h("span", { className: "hm-fieldLabel" }, t("engine.maxAttempts")),
            h("input", {
              className: "hm-input",
              type: "number",
              min: "1",
              max: "50",
              step: "1",
              value: engine.maxAttempts,
              onChange: (event) => setEngine({ ...engine, maxAttempts: event.target.value })
            })
          ),
          h(
            "label",
            { className: "hm-captureToggle" },
            h("input", {
              className: "hm-captureCheck",
              type: "checkbox",
              checked: engine.disableReasoning !== false,
              onChange: (event) => setEngine({ ...engine, disableReasoning: event.target.checked })
            }),
            t("engine.disableReasoning")
          )
        ),
        h("p", { className: "hm-muted" }, t("engine.hint")),
        h("p", { className: "hm-muted" }, t("engine.outputTokenHint")),
        h(
          "div",
          { className: "hm-row" },
          h(
            ui.Button,
            { size: "sm", variant: "primary", disabled: engineBusy, onClick: () => {
              void saveEngine();
            } },
            engineBusy ? t("engine.saving") : t("engine.save")
          )
        ),
        engineError !== "" ? h("p", { className: "hm-error", role: "alert" }, t("engine.failed", { message: engineError })) : null
      ) : null
    );
  };
  const renderMemhub = () => h(MemhubCard, {
    t,
    memhub: status?.memhub ?? null,
    onImported: refresh
  });
  const repoUrl = (() => {
    const raw = typeof status?.package?.repoUrl === "string" ? status.package.repoUrl : "";
    return raw.replace(/\.git$/, "");
  })();
  const renderAutoNotice = () => {
    if (autoUpdate === null || autoUpdate.behind !== true || autoUpdate.latest === "") return null;
    const version = t("update.newVersion", { version: autoUpdate.latest });
    return h(
      "div",
      { className: "hm-updateNotice", role: "status" },
      autoUpdate.url !== "" ? h("a", {
        className: "hm-updatePill",
        href: autoUpdate.url,
        target: "_blank",
        rel: "noopener noreferrer"
      }, version) : h("span", { className: "hm-updatePill" }, version),
      h("span", { className: "hm-updateHint" }, t("update.manualHint"))
    );
  };
  const renderUpdateResult = () => {
    if (checking || updateResult === null) return null;
    if (updateResult.error !== "") {
      return h("span", { className: "hm-footerResult hm-error", title: updateResult.error }, t("update.failed"));
    }
    if (updateResult.behind) {
      return h(
        "span",
        { className: "hm-footerResult" },
        t("update.behind", { latest: updateResult.latest, current: updateResult.current || "" }),
        " ",
        updateResult.url !== "" ? h("a", { href: updateResult.url, target: "_blank", rel: "noopener noreferrer" }, t("update.open")) : null
      );
    }
    if (!updateResult.latest) {
      return h("span", { className: "hm-footerResult" }, t("update.localOnly", { current: updateResult.current || "" }));
    }
    return h(
      "span",
      { className: "hm-footerResult" },
      t("update.latest", { current: updateResult.current || "", latest: updateResult.latest })
    );
  };
  const renderFooter = () => h(
    "footer",
    { className: "hm-footer" },
    h(
      "div",
      { className: "hm-footerLeft" },
      repoUrl !== "" ? h("a", {
        className: "hm-footerLink",
        href: repoUrl,
        target: "_blank",
        rel: "noopener noreferrer",
        "aria-label": t("update.repo"),
        title: repoUrl
      }, h(GitHubMark, { size: 16 })) : null,
      renderAutoNotice()
    ),
    h(
      "div",
      { className: "hm-footerRight" },
      renderUpdateResult(),
      installResult?.error ? h("span", { className: "hm-footerResult hm-error", title: installResult.error }, t("update.installFailed")) : installResult ? h("span", { className: "hm-footerResult" }, t("update.installed", { version: installResult.version })) : null,
      updateResult?.behind === true && !installResult ? h(ui.Button, {
        size: "sm",
        disabled: installing || checking,
        onClick: () => {
          void installUpdate();
        }
      }, installing ? t("update.installing") : t("update.install", { version: updateResult?.latest ?? "" })) : null,
      h(ui.Button, {
        size: "sm",
        variant: "outline",
        disabled: checking || installing,
        onClick: () => {
          void checkUpdate();
        }
      }, checking ? t("update.checking") : t("update.check"))
    )
  );
  if (masterOff) {
    return h(
      "section",
      { className: "hm-panel", "aria-label": t("section.title") },
      panelStyles(),
      renderHeader()
    );
  }
  return h(
    "section",
    { className: "hm-panel", "aria-label": t("section.title") },
    panelStyles(),
    renderHeader(),
    renderSidecarBanner(),
    renderTabsRow(),
    h(
      "div",
      {
        role: "tabpanel",
        id: `hy-memory-panel-${tab}`,
        "aria-labelledby": `hy-memory-tab-${tab}`,
        className: "hm-panelBody"
      },
      renderTabBody()
    ),
    // Activity belongs to the memory views: it explains what the rows above did.
    tab === "engine" ? null : renderActivity(),
    renderFooter(),
    renderDeleteModal(),
    renderForgetModal(),
    renderDupeModal(),
    renderWhyModal(),
    renderPurgeModal(),
    renderEraseModal(),
    renderSnapshotModal()
  );
}

// client-src/session-panel.js
var React3 = __toESM(require("react"), 1);
function settledList(result) {
  if (result.status === "fulfilled") {
    const data = result.value;
    const items = asArray(data?.items).map(normalizeItem);
    return { loading: false, error: "", items, total: asNumber(data?.total, items.length) };
  }
  return { loading: false, error: errorMessage(result.reason), items: [], total: 0 };
}
function headList() {
  return { loading: true, error: "", items: [], total: 0 };
}
function SessionMemoryView(props) {
  const t = typeof props.t === "function" ? props.t : typeof props.translate === "function" ? props.translate : (key) => key;
  const sessionId = typeof props.sessionId === "string" ? props.sessionId : "";
  useLocaleSubscription(props);
  const [status, setStatus] = React3.useState(null);
  const [statusError, setStatusError] = React3.useState("");
  const [sessionList, setSessionList] = React3.useState(headList);
  const [projectList, setProjectList] = React3.useState(headList);
  const [tick, setTick] = React3.useState(0);
  const now = Date.now();
  React3.useEffect(() => {
    let cancelled = false;
    setStatusError("");
    setSessionList(headList);
    setProjectList(headList);
    const run = async () => {
      let current = null;
      try {
        current = tick === 0 ? await api.loadStatus() : await api.readStatus();
      } catch (error) {
        if (cancelled) return;
        setStatusError(errorMessage(error));
        setSessionList((prev) => ({ ...prev, loading: false, error: errorMessage(error) }));
        setProjectList((prev) => ({ ...prev, loading: false, error: errorMessage(error) }));
        return;
      }
      if (cancelled) return;
      setStatus(current ?? null);
      const projectKey = current?.project?.key ?? "";
      const results = await Promise.allSettled([
        sessionId === "" ? Promise.reject(new Error(t("session.noSession"))) : api.list({ tier: "session", sessionId, limit: 100 }),
        api.list({ tier: "project", ...projectKey === "" ? {} : { projectKey }, limit: 100 })
      ]);
      if (cancelled) return;
      setSessionList(settledList(results[0]));
      setProjectList(settledList(results[1]));
    };
    void run();
    return () => {
      cancelled = true;
    };
  }, [sessionId, tick]);
  const renderRows = (list, emptyKey) => {
    if (list.loading) {
      return h(
        "div",
        { className: "hm-state", role: "status" },
        h(ui.StateDot, { state: "ongoing" }),
        h("span", null, t("common.loading"))
      );
    }
    if (list.error !== "") {
      return h(
        "div",
        { className: "hm-empty", role: "alert" },
        h("p", { className: "hm-error" }, t("session.error", { message: list.error }))
      );
    }
    if (list.items.length === 0) {
      return h("div", { className: "hm-empty" }, t(emptyKey));
    }
    return h("ul", { className: "hm-rows" }, list.items.map((item) => h(
      "li",
      {
        key: item.id,
        className: "hm-rowCard"
      },
      h("p", { className: "hm-content" }, item.content === "" ? t("row.noContent") : item.content),
      h(
        "div",
        { className: "hm-meta" },
        item.layer !== "" ? h(ui.Tag, { key: "layer", tone: "neutral" }, `${t("row.layer")}: ${item.layer}`) : null,
        item.updatedAt ? h("span", { key: "time" }, t("row.updatedAt", { time: timeText(t, item.updatedAt, now) })) : null
      )
    )));
  };
  const renderSection = (title, list, emptyKey) => h(
    "section",
    { className: "hm-card" },
    h(
      "div",
      { className: "hm-cardHead" },
      h("h2", { className: "hm-h2" }, title),
      // The API caps the page at 100 rows, so items.length is not the total; and
      // while loading it is 0, which reads as "no memory here".
      h("span", { className: "hm-meta" }, list.loading ? "…" : t("counts.total", { n: list.total }))
    ),
    renderRows(list, emptyKey)
  );
  return h(
    "section",
    { className: "hm-panel hm-sessionPanel", "aria-label": t("session.tabTitle") },
    panelStyles(),
    h(
      "header",
      { className: "hm-header" },
      h(
        "div",
        null,
        h("h2", { className: "hm-h2" }, t("session.tabTitle")),
        h("p", { className: "hm-subtitle" }, t("session.tabDesc"))
      ),
      h(
        "div",
        { className: "hm-headerActions" },
        h(ui.Button, { size: "sm", variant: "outline", onClick: () => {
          setTick((value) => value + 1);
        } }, t("common.refresh"))
      )
    ),
    statusError !== "" ? h(
      "div",
      { className: "hm-empty", role: "alert" },
      h("p", { className: "hm-error" }, t("session.error", { message: statusError }))
    ) : null,
    status?.sidecar !== void 0 ? h(
      "div",
      { className: "hm-counts" },
      h(ui.StateDot, { state: dotState(status?.sidecar?.state) }),
      h("span", null, stateLabel(t, status?.sidecar?.state))
    ) : null,
    sessionId === "" ? h("div", { className: "hm-empty" }, t("session.noSession")) : renderSection(t("session.title"), sessionList, "session.empty"),
    renderSection(t("session.projectTitle"), projectList, "session.emptyProject")
  );
}

// client-src/index.js
var SECTION_ID = "hy-memory";
var TAB_ID = "hy-memory";
var TAB_KIND = "hy-memory";
var NAV_STYLE_ID = "hy-memory-nav-glyph";
var NAV_CSS = [
  // An inline-flex box aligns on its first child's baseline by default, so the
  // brain could sit a pixel or two off the neighbouring rows' icon. Centering
  // the whole box and pinning the glyph box removes that ambiguity.
  ".hm-navLabel{display:inline-flex;align-items:center;gap:8px;min-width:0;vertical-align:middle;line-height:1.2}",
  ".hm-navLabel .hm-navText{display:inline-block;line-height:inherit}",
  ".hm-navGlyph{flex:none;display:inline-flex;align-items:center;justify-content:center;width:16px;height:16px;color:currentColor}",
  ".hm-navGlyph svg{display:block;width:16px;height:16px}",
  // Kept as a fast path only; the runtime hider below does not depend on the
  // shell's markup shape.
  "button:has(.hm-navLabel) > svg:first-child{display:none}"
].join("");
var NAV_HIDDEN_ATTR = "data-hm-nav-hidden";
function navLabelNode(t) {
  return React4.createElement(
    "span",
    { className: "hm-navLabel" },
    // The wrapper, not the svg, carries the ownership class: an Icon component
    // may render its own <svg> without forwarding `className`, and the hider
    // then mistook our glyph for the shell's and hid it.
    React4.createElement(
      "span",
      { className: "hm-navGlyph" },
      React4.createElement(Icon, {
        name: "brain",
        size: 16,
        strokeWidth: 1.5
      })
    ),
    React4.createElement("span", { className: "hm-navText" }, t("nav.label"))
  );
}
function installNavGlyph() {
  if (typeof document === "undefined" || document.head === void 0 || document.head === null) {
    return () => {
    };
  }
  const hidden = [];
  const hideShellIcons = () => {
    for (const svg of hideForeignNavIcons(document, NAV_HIDDEN_ATTR)) hidden.push(svg);
  };
  let style = document.getElementById(NAV_STYLE_ID);
  if (style === null) {
    style = document.createElement("style");
    style.id = NAV_STYLE_ID;
    style.textContent = NAV_CSS;
    document.head.appendChild(style);
  }
  hideShellIcons();
  let observer = null;
  let scheduled = null;
  if (typeof MutationObserver === "function" && document.body !== void 0 && document.body !== null) {
    observer = new MutationObserver(() => {
      if (scheduled !== null) return;
      scheduled = setTimeout(() => {
        scheduled = null;
        hideShellIcons();
      }, 120);
      scheduled.unref?.();
    });
    try {
      observer.observe(document.body, { childList: true, subtree: true });
    } catch {
      observer = null;
    }
  }
  return () => {
    if (scheduled !== null) clearTimeout(scheduled);
    scheduled = null;
    try {
      observer?.disconnect();
    } catch {
    }
    for (const svg of hidden.splice(0)) {
      try {
        svg.style.display = "";
        svg.removeAttribute(NAV_HIDDEN_ATTR);
      } catch {
      }
    }
    if (style !== null && style.parentNode !== null) style.parentNode.removeChild(style);
  };
}
var inject = ["slots", "locale"];
function translatorOf(props) {
  if (typeof props.t === "function") return props.t;
  if (typeof props.translate === "function") return props.translate;
  return (key) => key;
}
function HyMemorySection(props) {
  useLocaleSubscription(props);
  const t = translatorOf(props);
  return React4.createElement(
    PanelErrorBoundary,
    { t },
    React4.createElement(SettingsSection, { ...props, t })
  );
}
function HyMemorySessionPane(props) {
  useLocaleSubscription(props);
  const t = translatorOf(props);
  return React4.createElement(
    PanelErrorBoundary,
    { t },
    React4.createElement(SessionMemoryView, { ...props, t })
  );
}
function installSessionPanel(ctx, deps) {
  const stops = [];
  if (ctx.sidebarRightTabs !== void 0 && typeof ctx.sidebarRightTabs.register === "function") {
    try {
      stops.push(ctx.sidebarRightTabs.register({
        id: TAB_ID,
        kind: TAB_KIND,
        title: () => deps.t("session.tabTitle"),
        guide: [{
          id: TAB_ID,
          order: 40,
          title: () => deps.t("session.tabTitle"),
          description: () => deps.t("session.tabDesc")
        }]
      }));
    } catch (error) {
      console.error("hy-memory: session tab type could not be registered", error);
    }
  }
  try {
    stops.push(ctx.slots.inject("sidebar.right.pane.tab", () => ctx.slots.register({
      name: "sidebar.right.pane.tab",
      key: TAB_ID,
      locale: NS,
      inject: (sessionId) => ({
        sessionId,
        translate: deps.t,
        api,
        subscribeLocale: deps.subscribeLocale,
        localeSnapshot: deps.localeSnapshot
      })
    }, HyMemorySessionPane)));
  } catch (error) {
    console.error("hy-memory: session pane seat could not be registered", error);
  }
  return () => {
    for (const stop of stops.reverse()) {
      try {
        stop();
      } catch {
      }
    }
  };
}
function installDictionaries(ctx) {
  const stops = [];
  try {
    const stop = ctx.locale.register(NS, dictionaries);
    if (typeof stop === "function") stops.push(stop);
    return () => disposeAll(stops);
  } catch (error) {
    if (!String(error?.message ?? "").includes("already has locale")) throw error;
  }
  const occupied = [];
  for (const [locale, dict] of Object.entries(dictionaries)) {
    try {
      const stop = ctx.locale.register(NS, locale, dict);
      if (typeof stop === "function") stops.push(stop);
    } catch (error) {
      if (!String(error?.message ?? "").includes("already has locale")) throw error;
      occupied.push([locale, dict]);
    }
  }
  let timer = null;
  if (occupied.length > 0) {
    timer = setTimeout(() => {
      timer = null;
      for (const [locale, dict] of occupied.splice(0)) {
        try {
          const stop = ctx.locale.register(NS, locale, dict);
          if (typeof stop === "function") stops.push(stop);
        } catch {
        }
      }
    }, 50);
    timer.unref?.();
  }
  return () => {
    if (timer !== null) clearTimeout(timer);
    disposeAll(stops);
  };
}
function disposeAll(stops) {
  for (const stop of stops.reverse()) {
    try {
      stop();
    } catch {
    }
  }
}
function apply(ctx) {
  ctx.effect(() => installDictionaries(ctx), "hy-memory: bilingual dictionaries");
  const t = ctx.locale.bind(NS);
  const subscribeLocale = (listener) => typeof ctx.on === "function" ? ctx.on("locale/change", listener) : () => {
  };
  const localeSnapshot = () => {
    try {
      return ctx.locale.getLocale?.()?.active ?? "";
    } catch {
      return "";
    }
  };
  void loadStatus().catch(() => {
  });
  ctx.effect(installNavGlyph, "hy-memory: settings nav glyph");
  const registerSection = () => {
    let seat = null;
    const timers = [];
    const attempt = () => {
      if (seat !== null) return;
      try {
        seat = ctx.slots.register({
          name: "settings.section",
          id: SECTION_ID,
          order: 30,
          label: () => navLabelNode(t),
          locale: NS,
          inject: () => ({ translate: t, api, subscribeLocale, localeSnapshot })
        }, HyMemorySection);
      } catch (error) {
        const message = String(error?.message ?? "");
        if (!message.includes("already has an entry with id") && !message.includes("already has a registration")) throw error;
      }
    };
    attempt();
    if (seat === null) {
      for (const delay of [250, 1e3, 2500]) {
        timers.push(setTimeout(attempt, delay));
      }
      for (const timer of timers) timer.unref?.();
    }
    return () => {
      for (const timer of timers) clearTimeout(timer);
      if (seat !== null) {
        try {
          seat();
        } catch {
        }
      }
    };
  };
  ctx.effect(() => ctx.slots.inject("settings.section", registerSection), "hy-memory: settings section");
  ctx.effect(() => {
    let disposed = false;
    let release = null;
    void getSessionPanelEnabled().then((enabled) => {
      if (disposed || !enabled) return;
      if (typeof ctx.inject !== "function") return;
      release = ctx.inject(["sidebarRightTabs", "slots"], (paneCtx) => {
        if (disposed) return () => {
        };
        return installSessionPanel(paneCtx, { t, subscribeLocale, localeSnapshot });
      });
    }).catch(() => {
    });
    return () => {
      disposed = true;
      if (typeof release === "function") {
        try {
          release();
        } catch {
        }
      }
    };
  }, "hy-memory: optional session panel");
}

    return module.exports;
  }
});
