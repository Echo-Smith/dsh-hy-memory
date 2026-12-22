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
var React5 = __toESM(require("react"), 1);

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
  add: (payload) => request("add", payload),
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
  injected: (arg) => request("injected", typeof arg === "object" && arg !== null ? arg : { at: arg }),
  narratives: () => request("narratives", {}),
  // Duplicate cleanup: scan groups, then merge one group per call.
  duplicates: (tier) => request("duplicates", typeof tier === "string" && tier !== "" ? { tier } : {}),
  merge: (payload) => request("merge", payload),
  search: (payload) => request("search", payload),
  activity: (since) => request("activity", since === void 0 ? {} : { since }),
  start: () => request("start"),
  getSettings: () => request("settings/get"),
  loadSettings,
  readSettings,
  setSettings: (patch) => request("settings/set", { patch }).then((data) => {
    if (data?.settings && typeof data.settings === "object") {
      settingsPromise = Promise.resolve(data.settings);
    }
    return data;
  }),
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
    description: "为 DSH 增加个人、项目、会话三层长期记忆：提问前自动召回相关上下文，对话后后台沉淀偏好与决定，并在设置页与右侧栏中随时查看与整理。",
    detail: "docs/DETAIL.zh.md"
  },
  "nav.label": "记忆",
  "section.title": "记忆管理",
  "section.subtitle": "查看与整理个人、项目、会话三层记忆。召回与沉淀由 Hy-Memory 自动完成。",
  "section.subtitleBridge": "当前通过 MemHub 桥梁自动召回记忆，沉淀与管理由 MemHub 托管。",
  "tabs.label": "记忆层级",
  "tabs.personal": "个人",
  "tabs.project": "项目",
  "tabs.session": "会话",
  "counts.item": "{label} {n}",
  "counts.total": "共 {n} 条",
  "search.placeholder": "搜索记忆…",
  "search.placeholderPersonal": "搜索个人记忆…",
  "search.placeholderProject": "搜索项目记忆…",
  "search.placeholderSession": "搜索会话记忆…",
  "header.paused": "已暂停",
  "workspace.viewLabel": "工作区视图",
  "common.close": "关闭",
  "common.retry": "重试",
  "common.refresh": "刷新",
  "common.refreshing": "刷新中…",
  "common.refreshed": "已刷新",
  "common.loading": "正在加载…",
  "common.details": "详细信息",
  "common.hideDetails": "收起详情",
  "banner.notReady.title": "本地记忆服务尚未启动",
  "banner.notReady.body": "当前状态：{state}。启动后将自动恢复记忆召回与沉淀。",
  "banner.startingTitle": "正在启动本地记忆服务…",
  "banner.startingBody": "正在拉起记忆引擎与本地向量库，稍候自动就绪。",
  "banner.errorTitle": "本地记忆服务异常",
  "banner.upgrading.title": "正在升级 Hy-Memory 引擎 SDK",
  "banner.upgrading.body": "正在就地更新到 hy-memory {target}，完成后会自动恢复记忆服务。",
  "banner.lastError": "最近错误：{message}",
  "banner.error": "无法读取记忆状态：{message}",
  "banner.start": "立即启动",
  "banner.restart": "重新启动",
  "banner.starting": "正在启动…",
  "diag.title": "诊断",
  "diag.sidecar": "记忆服务",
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
  "state.idle": "待启动",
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
  "activity.kind.sidecar": "记忆服务",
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
  "engine.save": "保存引擎配置",
  "engine.advanced": "高级参数 ▸",
  "engine.hideAdvanced": "收起高级参数 ▾",
  "engine.saving": "保存中…",
  "engine.savedBtn": "已保存",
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
  "tabs.data": "数据与同步",
  "tabs.about": "关于",
  "tabs.bridge": "MemHub 桥梁",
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
  "engine.embeddingTitle": "向量嵌入（Embedding）",
  "engine.embeddingMode": "嵌入方式",
  "engine.embeddingLocal": "本地内置 ONNX（MiniLM · 384 维，免配置）",
  "engine.embeddingRemote": "远程 OpenAI 兼容 Embedding 接口",
  "engine.embeddingSummaryLocal": "本地向量 384 维",
  "engine.embeddingSummaryRemote": "远程向量 · {model} ({dims} 维)",
  "engine.embeddingBaseURL": "Embedding Base URL",
  "engine.embeddingModel": "Embedding 模型名",
  "engine.embeddingApiKey": "API Key",
  "engine.embeddingApiKeyKept": "已保存，留空保持不变",
  "engine.embeddingDims": "向量维度",
  "engine.embeddingDimsHint": "本地 ONNX 固定 384 维，远程模型常见为 1024 / 1536 维。切换维度会隔离到对应维度的新向量集合（不破坏旧库）；如需把旧记忆迁入新维度，请先在「数据与同步」做一次无损备份，保存后记忆服务会自动重启生效。",
  "engine.embeddingRequired": "请填写远程 Embedding 的 Base URL 和模型名。",
  "snapshot.export": "无损备份",
  "snapshot.exporting": "备份中…",
  "snapshot.exportedBtn": "已备份",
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
  "snapshot.error.userMismatch": "备份所属用户与当前配置不一致",
  "backend.title": "运行模式",
  "backend.mode.auto": "自动（推荐）",
  "backend.mode.local": "独立本地",
  "backend.mode.memhub": "MemHub 桥梁",
  "backend.active.local": "独立本地引擎",
  "backend.active.memhub": "MemHub 桥梁模式",
  "backend.switched": "✓ 已切换",
  "backend.desc.local": "当前运行插件内置的独立三层记忆引擎（本地 SQLite + Chroma + ONNX），不依赖 MemHub。",
  "backend.desc.memhub": "已作为 MemHub 桥梁运行：本地记忆服务已停用，自动沉淀已让渡给 MemHub，本插件仅负责每轮自动召回注入；主动工具由官方 MemHub MCP 提供，记忆浏览与编辑请打开 MemHub App。",
  "bridge.banner.title": "MemHub 桥梁暂未就绪",
  "bridge.banner.offlineBody": "当前处于 MemHub 桥梁模式，但未检测到运行中的 MemHub Broker。为避免分裂为两套记忆库，本插件不会自动切回本地写入；请启动 MemHub App，或手动切换为「独立本地」模式。",
  "bridge.banner.authBody": "已检测到 MemHub，但尚未完成宿主授权或凭证不可用。请在 MemHub 中重新配对 DeepSeek Harness，或切换为「独立本地」模式。",
  "bridge.recheck": "重新检测",
  "bridge.rechecking": "检测中…",
  "bridge.recheckedBtn": "已检测",
  "bridge.recheckedOk": "已于 {time} 刷新 · Broker 仍在运行{port}",
  "bridge.recheckedOffline": "已于 {time} 刷新 · 未检测到运行中的 Broker",
  "bridge.recheckedError": "检测失败：{message}",
  "bridge.switchLocal": "切换为独立本地",
  "bridge.broker": "MemHub Broker",
  "bridge.offline": "未连接",
  "bridge.granted": "已授权能力",
  "bridge.scope": "插件职责",
  "bridge.scopeValue": "仅每轮自动召回注入（捕获与工具由 MemHub 托管）",
  "bridge.eraseOldLocal": "清除旧本地数据",
  "bridge.oldLocalToggle": "旧本地数据",
  "bridge.oldLocalHint": "如果你此前在独立本地模式下存过记忆或 Python 环境，可在此释放 ~/.dsh/integrations/hy-memory/ 的磁盘占用；不会影响 MemHub 记忆库。",
  "snapshot.cardTitle": "无损备份与恢复",
  "snapshot.cardDesc": "完整导出或恢复本插件记忆库（保留原始 ID、层级、个人画像与 384 维向量，恢复无需重新嵌入），用于本机迁移或回滚。",
  "danger.title": "危险操作",
  "danger.desc": "「彻底清除」仅归档并删除记忆条目；「清除全部数据」会连同向量库、日志、设置和本地 Python 环境一起移除。两者均不可撤销。",
  "bridge.usageTitle": "桥梁召回用量",
  "bridge.usageIntro": "本插件通过 MemHub Broker 自动注入上下文的统计；沉淀与模型写入开销请在 MemHub App 查看。",
  "bridge.sessionSubtitle": "当前由 MemHub 桥梁提供每轮自动记忆注入。",
  "bridge.sessionBody": "记忆统一由 MemHub 托管与沉淀，本插件仅在对话前自动通过 MemHub Broker 注入相关记忆。如需浏览、编辑或删除记忆，请直接打开 MemHub App。",
  "personal.title": "个人记忆",
  "personal.add": "添加记忆",
  "personal.addPlaceholder": "写一条长期偏好、常用工具或工作习惯，例如：我偏好中文回复、先给结论再给细节…",
  "personal.addSave": "保存到个人层",
  "personal.added": "已添加到个人记忆",
  "personal.addFailed": "添加失败：{message}",
  "personal.filterAll": "全部",
  "personal.filterRecalled": "仅看已召回",
  "personal.activeTag": "标签：{tag} ×",
  "personal.emptyFiltered": "当前筛选条件下没有个人记忆。",
  "personal.clearFilter": "清除筛选",
  "personal.recalledBadge": "已召回 · 原因",
  "personal.recalledWhy": "查看为什么召回",
  "personal.layer.l7_intention": "意图",
  "personal.layer.l3_summary": "摘要",
  "personal.layer.l1_raw": "原始",
  "personal.expandMore": "展开全文",
  "personal.collapse": "收起",
  "profile.expandAll": "展开全部画像（+{n}）",
  "profile.collapse": "收起画像",
  "about.versionTitle": "版本与更新",
  "about.pluginVersion": "插件版本",
  "about.sdkVersion": "引擎 SDK",
  "about.runningMode": "当前模式",
  "about.remoteNotesTitle": "v{version} 更新内容",
  "about.changelogTitle": "近期更新日志",
  "about.changelogHint": "自动读取随版本发布的 CHANGELOG.md，后续新版本更新内容将直接显示在这里。",
  "about.changelogEmpty": "暂无本地更新记录。",
  "about.latestBadge": "当前版本",
  "about.guideTitle": "关于与使用说明",
  "about.whatDesc": "dsh-hy-memory 是 DeepSeek Harness 的三层长期记忆插件，将对话中的长期偏好、项目决策与会话要点沉淀到本地三层记忆库（SQLite + Chroma + ONNX），也可与 MemHub 桥接协同。",
  "about.how.recallTitle": "每轮自动召回",
  "about.how.recallDesc": "提问前自动检索个人、项目、会话三层相关记忆并注入上下文，可在每条记忆的「已召回」标记或写入活动中查看命中原因。",
  "about.how.captureTitle": "自动沉淀与手动维护",
  "about.how.captureDesc": "对话后后台自动提炼事实、偏好与个人画像；你也可以在「个人」页随时手动添加、编辑、按标签筛选或永久遗忘。",
  "about.how.engineTitle": "引擎与开销透明",
  "about.how.engineDesc": "在「引擎与用量」查看近 7 天召回/写入 token 开销、指定专用记忆模型；在「项目与会话」可按单个项目关闭自动记忆。",
  "about.how.dataTitle": "本地可控与无损迁移",
  "about.how.dataDesc": "记忆完全保存在本机 ~/.dsh/integrations/hy-memory/；可在「数据与同步」做保留 ID 与向量的无损备份与恢复。",
  "about.linksTitle": "开源与反馈",
  "about.linksDesc": "遇到问题、有功能建议或想查看源码与发布历史，欢迎直接通过 GitHub 仓库或 Issue 反馈。",
  "about.repoLink": "GitHub 仓库",
  "about.newIssue": "反馈与提交 Issue",
  "about.issuesList": "查看已有 Issues",
  "about.docsLink": "使用文档 (README)",
  "diag.copyJson": "复制诊断 JSON",
  "diag.showRaw": "查看原始 JSON ▸",
  "diag.hideRaw": "收起原始 JSON ▾",
  "row.deletedUndoHint": "已删除 1 条记忆",
  "row.undo": "撤销",
  "usage.dayRecallDetail": "{day} · {tokens} tokens · {turns} 次 · {items} 条",
  "usage.dayWriteDetail": "{day} · {tokens} tokens · {writes} 次写入",
  "storage.title": "本地存储概览",
  "storage.copyDir": "复制目录",
  "storage.tierBreakdown": "三层记忆分布",
  "storage.tierSummary": "个人 {personal} · 项目 {project} · 会话 {session}（共 {total} 条）",
  "storage.engineSpec": "存储与向量",
  "snapshot.restoreThis": "恢复",
  "danger.purgeTitle": "彻底清除记忆",
  "danger.purgeDesc": "保留配置与 Python 环境，先归档为 JSONL 再清空三层记忆。",
  "danger.eraseTitle": "清除全部数据",
  "danger.eraseDesc": "删除全部记忆、向量库、日志、设置与 Python 环境，恢复初始状态。",
  "sidebar.tabsLabel": "侧边栏记忆视图",
  "sidebar.tabSession": "本会话",
  "sidebar.tabProject": "本项目",
  "sidebar.copySession": "点击复制会话 ID：{id}",
  "sidebar.captureActive": "捕获中",
  "sidebar.capturePaused": "此项目已暂停",
  "sidebar.latestRecall": "最近召回",
  "sidebar.recallSummary": "{n} 条 · 约 {tokens} tok",
  "sidebar.recallQuery": "匹配：{query}",
  "sidebar.rawRecall": "原文",
  "sidebar.usedBadge": "已参考",
  "sidebar.filterProject": "筛选本项目记忆…",
  "sidebar.filterEmpty": "没有匹配筛选条件的项目记忆。",
  "headerBadge.count": "记忆 · {n}",
  "headerBadge.paused": "记忆 · 已暂停",
  "headerBadge.tipLocal": "Hy-Memory · 项目 {project}（项目 {projectCount} · 会话 {sessionCount} · {state}），点击打开右侧记忆面板",
  "headerBadge.tipBridge": "Hy-Memory（MemHub 桥梁 · {status}），点击打开右侧记忆面板",
  "tool.state.running": "执行中…",
  "tool.state.writing": "写入中…",
  "tool.state.failed": "失败",
  "tool.search.title": "检索记忆",
  "tool.search.empty": "未命中",
  "tool.search.hits": "命中 {n} 条",
  "tool.search.hitsBreakdown": "命中 {n} 条（{breakdown}）",
  "tool.add.title": "写入记忆",
  "tool.add.titleTier": "记入{tier}记忆",
  "tool.add.done": "已保存",
  "tool.list.title": "查看记忆",
  "tool.list.titleTier": "查看{tier}记忆",
  "tool.update.title": "更新记忆",
  "tool.update.done": "已更新",
  "tool.delete.title": "删除记忆",
  "tool.delete.titleTier": "删除{tier}记忆",
  "tool.delete.done": "已删除",
  "tool.forget.title": "永久遗忘记忆",
  "tool.forget.done": "已遗忘",
  "tool.stats.title": "记忆统计",
  "tool.moreItems": "… 还有 {n} 条未展开"
};

// locale/en.json
var en_default = {
  meta: {
    title: "Memory",
    description: "Adds personal, project, and session long-term memory to DSH: recalls relevant context before each turn, distills preferences and decisions in the background, and stays transparent in Settings and the right sidebar.",
    detail: "docs/DETAIL.en.md"
  },
  "nav.label": "Memory",
  "section.title": "Memory management",
  "section.subtitle": "Review and tidy personal, project and session memories. Hy-Memory recalls and captures them automatically.",
  "section.subtitleBridge": "Bridging per-turn memory recall from MemHub; capture and management are handled by MemHub.",
  "tabs.label": "Memory tiers",
  "tabs.personal": "Personal",
  "tabs.project": "Project",
  "tabs.session": "Session",
  "counts.item": "{label} {n}",
  "counts.total": "{n} total",
  "search.placeholder": "Search memories…",
  "search.placeholderPersonal": "Search personal memories…",
  "search.placeholderProject": "Search project memories…",
  "search.placeholderSession": "Search session memories…",
  "header.paused": "Paused",
  "workspace.viewLabel": "Workspace view",
  "common.close": "Close",
  "common.retry": "Retry",
  "common.refresh": "Refresh",
  "common.refreshing": "Refreshing…",
  "common.refreshed": "Refreshed",
  "common.loading": "Loading…",
  "common.details": "Details",
  "common.hideDetails": "Hide details",
  "banner.notReady.title": "Local memory service is not running",
  "banner.notReady.body": "Status: {state}. Recall and capture resume automatically once started.",
  "banner.startingTitle": "Starting local memory service…",
  "banner.startingBody": "Bringing up the memory engine and local vector store.",
  "banner.errorTitle": "Local memory service error",
  "banner.upgrading.title": "Upgrading Hy-Memory engine SDK",
  "banner.upgrading.body": "Updating in place to hy-memory {target}; memory resumes automatically once done.",
  "banner.lastError": "Last error: {message}",
  "banner.error": "Could not read memory status: {message}",
  "banner.start": "Start now",
  "banner.restart": "Restart",
  "banner.starting": "Starting…",
  "diag.title": "Diagnostics",
  "diag.sidecar": "Memory service",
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
  "state.idle": "Idle",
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
  "activity.kind.sidecar": "Service",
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
  "engine.save": "Save engine",
  "engine.advanced": "Advanced parameters ▸",
  "engine.hideAdvanced": "Hide advanced parameters ▾",
  "engine.saving": "Saving…",
  "engine.savedBtn": "Saved",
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
  "tabs.data": "Data & sync",
  "tabs.about": "About",
  "tabs.bridge": "MemHub bridge",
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
  "engine.embeddingTitle": "Embedding model",
  "engine.embeddingMode": "Embedding mode",
  "engine.embeddingLocal": "Local built-in ONNX (MiniLM · 384-dim, zero config)",
  "engine.embeddingRemote": "Remote OpenAI-compatible Embedding API",
  "engine.embeddingSummaryLocal": "Local 384-dim",
  "engine.embeddingSummaryRemote": "Remote · {model} ({dims}-dim)",
  "engine.embeddingBaseURL": "Embedding Base URL",
  "engine.embeddingModel": "Embedding model name",
  "engine.embeddingApiKey": "API Key",
  "engine.embeddingApiKeyKept": "Saved — leave blank to keep",
  "engine.embeddingDims": "Dimensions",
  "engine.embeddingDimsHint": "Local ONNX is 384-dim; remote models are typically 1024 or 1536-dim. Switching dimensions isolates into a new collection without destroying old data; export a lossless backup under Data & sync first if you plan to migrate. Saving restarts the memory service automatically.",
  "engine.embeddingRequired": "Enter both Base URL and model name for remote embedding.",
  "snapshot.export": "Lossless backup",
  "snapshot.exporting": "Backing up…",
  "snapshot.exportedBtn": "Backed up",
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
  "snapshot.error.userMismatch": "Backup user_id does not match the current user",
  "backend.title": "Backend mode",
  "backend.mode.auto": "Auto (recommended)",
  "backend.mode.local": "Standalone local",
  "backend.mode.memhub": "MemHub bridge",
  "backend.active.local": "Standalone local engine",
  "backend.active.memhub": "MemHub bridge mode",
  "backend.switched": "✓ Switched",
  "backend.desc.local": "Running the built-in standalone three-tier memory engine (local SQLite + Chroma + ONNX), independent of MemHub.",
  "backend.desc.memhub": "Running as a MemHub bridge: the local memory service is stopped and auto-capture is delegated to MemHub. This plugin only handles per-turn auto-recall injection; active memory tools are provided by the official MemHub MCP, and browsing/editing lives in the MemHub App.",
  "bridge.banner.title": "MemHub bridge is not ready",
  "bridge.banner.offlineBody": "Bridge mode is active, but the MemHub Broker is not running. To avoid splitting your memories across two stores, local capture will not start automatically; launch the MemHub App or switch to Standalone local mode.",
  "bridge.banner.authBody": "MemHub was detected, but host authorization or credentials are unavailable. Re-pair DeepSeek Harness in MemHub or switch to Standalone local mode.",
  "bridge.recheck": "Re-check",
  "bridge.rechecking": "Checking…",
  "bridge.recheckedBtn": "Checked",
  "bridge.recheckedOk": "Checked at {time} · Broker running{port}",
  "bridge.recheckedOffline": "Checked at {time} · No running Broker detected",
  "bridge.recheckedError": "Check failed: {message}",
  "bridge.switchLocal": "Switch to standalone local",
  "bridge.broker": "MemHub Broker",
  "bridge.offline": "Disconnected",
  "bridge.granted": "Granted capabilities",
  "bridge.scope": "Plugin role",
  "bridge.scopeValue": "Auto-recall injection only (capture & tools managed by MemHub)",
  "bridge.eraseOldLocal": "Erase old local data",
  "bridge.oldLocalToggle": "Old local data",
  "bridge.oldLocalHint": "If you previously ran standalone local mode, you can free disk space under ~/.dsh/integrations/hy-memory/ here without touching MemHub.",
  "snapshot.cardTitle": "Lossless backup & restore",
  "snapshot.cardDesc": "Export or restore the full local store with original IDs, layers, profile and 384-dim vectors (zero re-embedding), for local migration or rollback.",
  "danger.title": "Danger zone",
  "danger.desc": "Purge archives and removes memory rows only; Erase all data also removes the vector store, logs, settings and local Python environment. Neither can be undone.",
  "bridge.usageTitle": "Bridge recall usage",
  "bridge.usageIntro": "Context injected per turn through the MemHub Broker; see MemHub App for capture and model write usage.",
  "bridge.sessionSubtitle": "Per-turn memory injection is bridged from MemHub.",
  "bridge.sessionBody": "Memories are stored and captured by MemHub; this plugin automatically injects relevant context before each turn via the MemHub Broker. Open the MemHub App to browse, edit or delete memories.",
  "personal.title": "Personal memories",
  "personal.add": "Add memory",
  "personal.addPlaceholder": "Add a lasting preference, tool, or habit — e.g. concise answers first, favorite editor or workflow…",
  "personal.addSave": "Save to personal",
  "personal.added": "Added to personal memories",
  "personal.addFailed": "Could not add: {message}",
  "personal.filterAll": "All",
  "personal.filterRecalled": "Recalled only",
  "personal.activeTag": "Tag: {tag} ×",
  "personal.emptyFiltered": "No personal memories match the active filter.",
  "personal.clearFilter": "Clear filter",
  "personal.recalledBadge": "Recalled · why",
  "personal.recalledWhy": "See why this was recalled",
  "personal.layer.l7_intention": "Intention",
  "personal.layer.l3_summary": "Summary",
  "personal.layer.l1_raw": "Raw",
  "personal.expandMore": "Expand",
  "personal.collapse": "Collapse",
  "profile.expandAll": "Show full profile (+{n})",
  "profile.collapse": "Collapse profile",
  "about.versionTitle": "Version & updates",
  "about.pluginVersion": "Plugin version",
  "about.sdkVersion": "Engine SDK",
  "about.runningMode": "Active mode",
  "about.remoteNotesTitle": "What's new in v{version}",
  "about.changelogTitle": "Recent release notes",
  "about.changelogHint": "Loaded automatically from the bundled CHANGELOG.md; future versions appear here as soon as they ship.",
  "about.changelogEmpty": "No local release notes available.",
  "about.latestBadge": "Current",
  "about.guideTitle": "About & how to use",
  "about.whatDesc": "dsh-hy-memory is a three-tier long-term memory plugin for DeepSeek Harness. It stores personal, project, and session memories locally (SQLite + Chroma + ONNX) and can also run as a MemHub bridge.",
  "about.how.recallTitle": "Automatic per-turn recall",
  "about.how.recallDesc": "Relevant memories from personal, project, and session tiers are injected before each turn. Click the Recalled badge on a card or open Write activity to inspect why.",
  "about.how.captureTitle": "Auto-capture & manual curation",
  "about.how.captureDesc": "Facts, preferences, and your profile are distilled in the background after chats. You can also manually add, edit, filter by tag, or permanently forget items under Personal.",
  "about.how.engineTitle": "Transparent engine & usage",
  "about.how.engineDesc": "Track 7-day recall and write token usage and choose a dedicated memory model under Engine, or opt individual projects out under Project & sessions.",
  "about.how.dataTitle": "Local control & lossless backup",
  "about.how.dataDesc": "All local data lives under ~/.dsh/integrations/hy-memory/. Export or restore lossless backups with preserved IDs and vectors under Data & sync.",
  "about.linksTitle": "Open source & feedback",
  "about.linksDesc": "Found a bug, have an idea, or want to browse the source and release history? Open an issue or visit the GitHub repository.",
  "about.repoLink": "GitHub repository",
  "about.newIssue": "Feedback & Issues",
  "about.issuesList": "Browse issues",
  "about.docsLink": "Documentation (README)",
  "diag.copyJson": "Copy diagnostics JSON",
  "diag.showRaw": "Show raw JSON ▸",
  "diag.hideRaw": "Hide raw JSON ▾",
  "row.deletedUndoHint": "Deleted 1 memory",
  "row.undo": "Undo",
  "usage.dayRecallDetail": "{day} · {tokens} tokens · {turns} recalls · {items} items",
  "usage.dayWriteDetail": "{day} · {tokens} tokens · {writes} writes",
  "storage.title": "Local storage overview",
  "storage.copyDir": "Copy directory",
  "storage.tierBreakdown": "Memory breakdown",
  "storage.tierSummary": "Personal {personal} · Project {project} · Session {session} ({total} total)",
  "storage.engineSpec": "Store & embeddings",
  "snapshot.restoreThis": "Restore",
  "danger.purgeTitle": "Purge all memories",
  "danger.purgeDesc": "Archives memories to JSONL then clears all three tiers while keeping settings and environment.",
  "danger.eraseTitle": "Erase all plugin data",
  "danger.eraseDesc": "Deletes memories, vector store, logs, settings, and the Python environment.",
  "sidebar.tabsLabel": "Sidebar memory views",
  "sidebar.tabSession": "This session",
  "sidebar.tabProject": "This project",
  "sidebar.copySession": "Copy session ID: {id}",
  "sidebar.captureActive": "Capturing",
  "sidebar.capturePaused": "Project paused",
  "sidebar.latestRecall": "Latest recall",
  "sidebar.recallSummary": "{n} items · ~{tokens} tok",
  "sidebar.recallQuery": "Query: {query}",
  "sidebar.rawRecall": "Raw",
  "sidebar.usedBadge": "Referenced",
  "sidebar.filterProject": "Filter project memories…",
  "sidebar.filterEmpty": "No project memories match the filter.",
  "headerBadge.count": "Memory · {n}",
  "headerBadge.paused": "Memory · Paused",
  "headerBadge.tipLocal": "Hy-Memory · Project {project} ({projectCount} project · {sessionCount} session · {state}); click to open Memory sidebar",
  "headerBadge.tipBridge": "Hy-Memory (MemHub bridge · {status}); click to open Memory sidebar",
  "tool.state.running": "Running…",
  "tool.state.writing": "Saving…",
  "tool.state.failed": "Failed",
  "tool.search.title": "Search memory",
  "tool.search.empty": "No matches",
  "tool.search.hits": "{n} hits",
  "tool.search.hitsBreakdown": "{n} hits ({breakdown})",
  "tool.add.title": "Save memory",
  "tool.add.titleTier": "Save to {tier} memory",
  "tool.add.done": "Saved",
  "tool.list.title": "List memories",
  "tool.list.titleTier": "List {tier} memories",
  "tool.update.title": "Update memory",
  "tool.update.done": "Updated",
  "tool.delete.title": "Delete memory",
  "tool.delete.titleTier": "Delete {tier} memory",
  "tool.delete.done": "Deleted",
  "tool.forget.title": "Forget memory",
  "tool.forget.done": "Forgotten",
  "tool.stats.title": "Memory stats",
  "tool.moreItems": "… {n} more items"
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
  hash: ["M4 9h16M4 15h16M10 3 8 21M16 3l-2 18"],
  sparkles: ["M12 3l1.9 5.1L19 10l-5.1 1.9L12 17l-1.9-5.1L5 10l5.1-1.9L12 3z", "M19 3v3M17.5 4.5h3M5 17v3M3.5 18.5h3"],
  layers: ["M12 3L3 8l9 5 9-5-9-5z", "M3 13l9 5 9-5", "M3 18l9 5 9-5"],
  sliders: ["M4 6h16M4 12h16M4 18h16", "M9 4v4M15 10v4M11 16v4"],
  database: ["M12 3C7.03 3 3 4.79 3 7s4.03 4 9 4 9-1.79 9-4-4.03-4-9-4z", "M3 7v5c0 2.21 4.03 4 9 4s9-1.79 9-4V7", "M3 12v5c0 2.21 4.03 4 9 4s9-1.79 9-4v-5"]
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
function PluginMark(props) {
  const size = typeof props.size === "number" ? props.size : 18;
  return h(
    "svg",
    {
      className: props.className,
      style: props.style,
      viewBox: "11 11 42 42",
      width: size,
      height: size,
      fill: "none",
      stroke: "currentColor",
      strokeLinecap: "round",
      strokeLinejoin: "round",
      "aria-hidden": "true",
      focusable: "false"
    },
    h("path", { d: "M22 24 42 20M22 24 32 38M42 20 32 38M32 38 18 44M32 38 46 42", strokeWidth: 2.1, opacity: 0.78 }),
    h("circle", { cx: 22, cy: 24, r: 4.2, strokeWidth: 2.6 }),
    h("circle", { cx: 42, cy: 20, r: 3.4, strokeWidth: 2.6 }),
    h("circle", { cx: 32, cy: 38, r: 4.6, strokeWidth: 2.6 }),
    h("circle", { cx: 18, cy: 44, r: 3, strokeWidth: 2.6 }),
    h("circle", { cx: 46, cy: 42, r: 3.2, strokeWidth: 2.6 })
  );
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
function filterItems(items, query) {
  const needle = query.trim().toLowerCase();
  if (needle === "") return items;
  return items.filter((item) => {
    if (item.content.toLowerCase().includes(needle)) return true;
    if (item.tags.some((tag) => tag.toLowerCase().includes(needle))) return true;
    return [item.layer, item.status, item.projectKey, item.sessionId].some((value) => typeof value === "string" && value.toLowerCase().includes(needle));
  });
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
.hm-headerMeta {
  margin:4px 0 0;
  display:flex;
  align-items:center;
  gap:6px;
  flex-wrap:wrap;
  font-size:12px;
  color:var(--dsw-alias-label-secondary);
}
.hm-headerSep { opacity:.45; }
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
.hm-banner { border:1px solid var(--dsw-alias-border-l2); background:var(--dsw-alias-settings-card-fill, var(--dsw-alias-bg-layer-1)); border-radius:10px; padding:11px 14px; display:flex; flex-direction:column; gap:8px; }
.hm-bannerInline { flex-direction:row; align-items:center; justify-content:space-between; flex-wrap:wrap; gap:10px 14px; }
.hm-bannerCalm { border-color:var(--dsw-alias-border-l1); }
.hm-bannerError { border-color:color-mix(in srgb, var(--dsw-alias-state-error-primary) 50%, var(--dsw-alias-border-l1)); }
.hm-bannerTitleRow { display:flex; align-items:center; gap:7px; }
.hm-bannerText { display:flex; flex-direction:column; gap:2px; flex:1 1 220px; min-width:0; }
.hm-bannerText strong { font-size:13px; }
.hm-bannerText p { margin:0; font-size:12px; color:var(--dsw-alias-label-secondary); overflow-wrap:anywhere; }
.hm-bannerActions { display:flex; gap:8px; flex-wrap:wrap; flex:none; }
.hm-headerMain { display:flex; align-items:flex-start; gap:10px; min-width:0; }
.hm-switch { appearance:none; border:0; background:transparent; padding:0; cursor:pointer; display:inline-flex; align-items:center; }
.hm-switchTrack { position:relative; display:inline-block; width:34px; height:20px; border-radius:999px; background:var(--dsw-alias-border-l2); transition:background-color .12s ease; }
.hm-switchTrack[data-on="true"] { background:var(--dsw-alias-state-business-primary); }
.hm-switchThumb { position:absolute; top:2px; left:2px; width:16px; height:16px; border-radius:50%; background:var(--dsw-alias-switch-thumb); transition:transform .12s ease; }
.hm-switchTrack[data-on="true"] .hm-switchThumb { transform:translateX(14px); }
.hm-switch:focus-visible .hm-switchTrack { outline:1px solid var(--dsw-focus-ring-color, var(--dsw-alias-state-business-primary)); outline-offset:2px; }
.hm-switch:disabled { opacity:.5; cursor:default; }
.hm-projectBar { display:flex; align-items:center; gap:8px; flex-wrap:nowrap; min-width:0; }
.hm-picker { position:relative; display:inline-flex; flex:none; }
.hm-pickerRight .hm-menuCard { left:auto; right:0; }
.hm-pill { appearance:none; display:inline-flex; align-items:center; gap:6px; max-width:260px; height:28px; padding:0 10px; border:1px solid var(--dsw-alias-border-l2); border-radius:999px; background:var(--dsw-alias-bg-layer-2); color:var(--dsw-alias-label-primary); font:inherit; font-size:12px; cursor:pointer; }
.hm-pillFixed { width:168px; max-width:168px; flex:none; }
.hm-pill:hover { background:var(--dsw-alias-interactive-bg-hover); }
.hm-pillLabel { min-width:0; overflow:hidden; text-overflow:ellipsis; white-space:nowrap; }
.hm-pillLabelScroll { flex:1 1 0; min-width:0; overflow-x:auto; overflow-y:hidden; text-overflow:clip; white-space:nowrap; scrollbar-width:none; text-align:left; }
.hm-pillLabelScroll::-webkit-scrollbar { display:none; }
.hm-pillChevron { display:inline-flex; flex:none; color:var(--dsw-alias-label-tertiary); }
.hm-tabsRow { display:flex; align-items:center; gap:10px; flex-wrap:wrap; }
.hm-projectBar .hm-captureToggle { flex:none; white-space:nowrap; }
.hm-projectBar .hm-searchField { flex:1 1 110px; min-width:96px; max-width:220px; margin-left:auto; }
.hm-projectBar .hm-iconButton { flex:none; }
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
.hm-engineSection { margin:10px 0; padding-top:10px; border-top:1px solid var(--dsw-alias-border-l1); display:flex; flex-direction:column; gap:8px; }
.hm-engineSectionHead { display:flex; align-items:center; justify-content:space-between; gap:8px; }
.hm-engineSectionTitle { font-size:12px; font-weight:600; color:var(--dsw-alias-label-primary); }
.hm-advancedToggle { appearance:none; border:0; background:transparent; padding:4px 0; color:var(--dsw-alias-label-secondary); font:inherit; font-size:12px; display:inline-flex; align-items:center; gap:6px; cursor:pointer; }
.hm-advancedToggle:hover { color:var(--dsw-alias-label-primary); }
.hm-advancedToggle:focus-visible { outline:1px solid var(--dsw-focus-ring-color, var(--dsw-alias-state-business-primary)); outline-offset:2px; border-radius:4px; }
/* Usage cells: clean flat surface with hairline separation instead of heavy nested boxes. */
.hm-usageGrid { display:grid; grid-template-columns:repeat(auto-fit, minmax(120px, 1fr)); gap:1px; margin:6px 0 2px; border-radius:10px; overflow:hidden; border:1px solid var(--dsw-alias-border-l1); background:var(--dsw-alias-border-l1); }
.hm-usageCell { display:flex; flex-direction:column; gap:2px; padding:10px 12px; background:var(--dsw-alias-bg-layer-1); }
.hm-usageLabel { font-size:12px; opacity:0.72; }
.hm-usageValue { font-size:20px; font-weight:600; line-height:1.2; font-variant-numeric:tabular-nums; }
.hm-usageHint { font-size:11px; opacity:0.55; }
/* Seven-day interactive bars: clickable columns with selected value readout. */
.hm-daysGrid { display:grid; grid-template-columns:repeat(auto-fit, minmax(220px, 1fr)); gap:14px; margin-top:10px; }
.hm-days { display:flex; flex-direction:column; gap:6px; padding:10px 12px; border-radius:10px; border:1px solid var(--dsw-alias-border-l1); background:var(--dsw-alias-bg-layer-1); }
.hm-daysHeadRow { display:flex; align-items:baseline; justify-content:space-between; gap:8px; flex-wrap:wrap; }
.hm-daysHead { font-size:12px; font-weight:500; color:var(--dsw-alias-label-secondary); }
.hm-daysDetail { font-size:11px; color:var(--dsw-alias-label-primary); font-variant-numeric:tabular-nums; white-space:nowrap; }
.hm-daysBars { display:flex; align-items:flex-end; gap:4px; height:84px; padding:14px 2px 2px; border-bottom:1px solid var(--dsw-alias-border-l1); }
.hm-daysBar { appearance:none; border:0; background:transparent; padding:0 2px; flex:1 1 0; display:flex; flex-direction:column; justify-content:flex-end; align-items:center; height:100%; gap:3px; min-width:0; cursor:pointer; color:inherit; font:inherit; border-radius:6px 6px 0 0; }
.hm-daysBar:hover { background:var(--dsw-alias-interactive-bg-hover); }
.hm-daysBar:focus-visible { outline:1px solid var(--dsw-focus-ring-color, var(--dsw-alias-state-business-primary)); outline-offset:1px; }
.hm-daysTrack { width:100%; flex:1 1 0; display:flex; flex-direction:column; justify-content:flex-end; align-items:center; gap:2px; min-height:0; }
.hm-daysVal { font-size:9px; line-height:1; color:var(--dsw-alias-label-primary); font-variant-numeric:tabular-nums; white-space:nowrap; }
.hm-daysFill { display:block; width:100%; max-width:20px; border-radius:4px 4px 0 0; background:color-mix(in srgb, var(--hm-accent, #6b8afd) 55%, transparent); transition:background-color .12s ease, opacity .12s ease; }
.hm-daysBar:hover .hm-daysFill { background:color-mix(in srgb, var(--hm-accent, #6b8afd) 82%, transparent); }
.hm-daysBar[data-active="true"] .hm-daysFill { background:var(--hm-accent, #6b8afd); }
.hm-daysLabel { font-size:10px; color:var(--dsw-alias-label-tertiary); white-space:nowrap; font-variant-numeric:tabular-nums; }
.hm-daysBar[data-active="true"] .hm-daysLabel { color:var(--dsw-alias-label-primary); font-weight:600; }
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
.hm-modeRow { display:flex; align-items:center; justify-content:space-between; gap:12px; flex-wrap:wrap; }
.hm-modeLeft { display:flex; align-items:center; gap:8px; flex-wrap:wrap; min-width:0; }
.hm-modeRight { display:flex; align-items:center; gap:8px; flex:none; margin-left:auto; }
.hm-modeSwitch { display:flex; align-items:center; gap:8px; flex-wrap:wrap; }
.hm-storagePathRow { display:flex; align-items:center; justify-content:space-between; gap:8px; padding:6px 10px; border-radius:8px; background:var(--dsw-alias-bg-layer-2); min-width:0; }
.hm-storagePathText { font-family:var(--dsw-font-mono, ui-monospace, SFMono-Regular, Menlo, monospace); font-size:11px; color:var(--dsw-alias-label-secondary); overflow:hidden; text-overflow:ellipsis; white-space:nowrap; min-width:0; flex:1 1 auto; }
.hm-snapshotInline { display:flex; flex-direction:column; border-top:1px solid var(--dsw-alias-border-l1); padding-top:4px; }
.hm-snapshotRow { display:flex; align-items:center; justify-content:space-between; gap:10px; padding:8px 2px; border-bottom:1px solid var(--dsw-alias-border-l1); }
.hm-snapshotRow:last-child { border-bottom:0; padding-bottom:2px; }
.hm-snapshotRowMain { display:flex; flex-direction:column; gap:2px; min-width:0; flex:1 1 auto; }
.hm-snapshotRowName { font-family:var(--dsw-font-mono, ui-monospace, SFMono-Regular, Menlo, monospace); font-size:11px; color:var(--dsw-alias-label-primary); overflow:hidden; text-overflow:ellipsis; white-space:nowrap; }
.hm-snapshotRowActions { display:flex; align-items:center; gap:4px; flex:none; }
.hm-dangerList { display:flex; flex-direction:column; }
.hm-dangerItem { display:flex; align-items:center; justify-content:space-between; gap:12px; padding:9px 0; border-top:1px solid var(--dsw-alias-border-l1); }
.hm-dangerItem:first-child { border-top:0; padding-top:2px; }
.hm-dangerItem:last-child { padding-bottom:2px; }
.hm-dangerItemText { display:flex; flex-direction:column; gap:2px; min-width:0; flex:1 1 auto; }
.hm-dangerItemText strong { font-size:12px; font-weight:600; color:var(--dsw-alias-label-primary); }
.hm-dangerItemText span { font-size:11px; color:var(--dsw-alias-label-secondary); }
.hm-dangerCard { border-color:color-mix(in srgb, var(--dsw-alias-state-error-primary) 35%, var(--dsw-alias-border-l1)); }
.hm-bridgeCleanup { display:flex; flex-direction:column; gap:8px; border-top:1px dashed var(--dsw-alias-border-l1); padding-top:8px; }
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
.hm-iconButton:disabled { opacity:.55; cursor:default; }
.hm-iconButton-done { border-color:var(--dsw-alias-state-success-primary); color:var(--dsw-alias-state-success-primary); }
@keyframes hm-spin { from { transform:rotate(0deg); } to { transform:rotate(360deg); } }
.hm-iconButton-spin svg { animation:hm-spin .7s linear infinite; }
.hm-files { list-style:none; margin:0; padding:0; display:flex; flex-direction:column; gap:0; border:1px solid var(--dsw-alias-border-l1); border-radius:10px; background:var(--dsw-alias-settings-card-fill, var(--dsw-alias-bg-layer-1)); }
.hm-file { position:relative; display:flex; flex-direction:column; align-items:stretch; gap:0; padding:10px 12px; border-bottom:1px solid var(--dsw-alias-border-l1); background:transparent; }
.hm-file:last-child { border-bottom:0; }
.hm-file:hover { background:var(--dsw-alias-interactive-bg-hover); }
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
.hm-profileCard { margin-bottom:2px; }
.hm-profileIdentity { display:flex; flex-wrap:wrap; gap:6px 16px; padding-bottom:6px; border-bottom:1px solid var(--dsw-alias-border-l1); }
.hm-profileDetails { display:flex; flex-direction:column; gap:7px; }
.hm-profileRow { display:grid; grid-template-columns:64px minmax(0, 1fr); gap:8px; align-items:baseline; font-size:12px; }
.hm-profileFields { display:flex; flex-wrap:wrap; gap:8px 18px; }
.hm-profileField { display:inline-flex; align-items:baseline; gap:6px; font-size:12px; }
.hm-profileKey { color:var(--dsw-alias-label-tertiary); font-size:11px; flex:none; }
.hm-profileValue { font-weight:500; color:var(--dsw-alias-label-primary); overflow-wrap:anywhere; }
.hm-profileChips { display:flex; flex-wrap:wrap; gap:5px; }
.hm-profileChip { display:inline-flex; align-items:center; padding:1px 8px; border-radius:999px; background:var(--dsw-alias-bg-layer-2); color:var(--dsw-alias-label-primary); font-size:11px; line-height:1.5; }
.hm-personalHead { display:flex; align-items:center; gap:8px; flex-wrap:wrap; }
.hm-personalCount { font-size:11px; color:var(--dsw-alias-label-tertiary); padding:1px 7px; border-radius:999px; background:var(--dsw-alias-bg-layer-2); }
.hm-filterBar { display:flex; align-items:center; gap:6px; flex-wrap:wrap; }
.hm-filterChip { appearance:none; border:0; border-radius:999px; background:var(--dsw-alias-bg-layer-2); color:var(--dsw-alias-label-secondary); font:inherit; font-size:11px; padding:4px 10px; display:inline-flex; align-items:center; gap:5px; cursor:pointer; transition:background-color .12s ease, color .12s ease, box-shadow .12s ease; }
.hm-filterChip:hover { background:var(--dsw-alias-interactive-bg-hover); color:var(--dsw-alias-label-primary); }
.hm-filterChip[data-active="true"] { background:var(--dsw-alias-button-primary-fill); color:var(--dsw-alias-label-primary-foreground); box-shadow:0 1px 4px var(--dsw-alias-bg-mask-1); }
.hm-filterChipCount { opacity:.72; font-variant-numeric:tabular-nums; }
.hm-addComposer { display:flex; flex-direction:column; gap:8px; padding:12px 14px; border:1px solid var(--dsw-alias-border-l2); border-radius:12px; background:var(--dsw-alias-settings-card-fill, var(--dsw-alias-bg-layer-1)); }
.hm-pCard { position:relative; display:flex; flex-direction:column; gap:7px; padding:11px 13px; border:0; border-bottom:1px solid var(--dsw-alias-border-l1); border-radius:0; background:transparent; transition:background-color .1s ease; }
.hm-pCard:first-child { border-top-left-radius:9px; border-top-right-radius:9px; }
.hm-pCard:last-child { border-bottom:0; border-bottom-left-radius:9px; border-bottom-right-radius:9px; }
.hm-pCard:hover { background:var(--dsw-alias-interactive-bg-hover); }
.hm-pCardHead { display:flex; align-items:flex-start; gap:8px; width:100%; min-width:0; }
.hm-pCardMain { flex:1 1 0; min-width:0; cursor:pointer; }
.hm-pCardMain:focus-visible { outline:2px solid var(--dsw-alias-brand-primary); outline-offset:2px; border-radius:6px; }
.hm-pCardText { margin:0; font-size:13px; line-height:1.55; color:var(--dsw-alias-label-primary); white-space:pre-wrap; overflow-wrap:anywhere; }
.hm-pCardText-clamp { display:-webkit-box; -webkit-line-clamp:3; -webkit-box-orient:vertical; overflow:hidden; }
.hm-pCardFoot { display:flex; align-items:center; justify-content:space-between; gap:8px; flex-wrap:wrap; }
.hm-pCardTags { display:flex; align-items:center; gap:5px; flex-wrap:wrap; min-width:0; }
.hm-pTag { appearance:none; border:0; border-radius:999px; background:var(--dsw-alias-bg-layer-2); color:var(--dsw-alias-label-secondary); font:inherit; font-size:11px; padding:1px 8px; line-height:1.5; cursor:pointer; }
.hm-pTag:hover { background:var(--dsw-alias-interactive-bg-hover); color:var(--dsw-alias-label-primary); }
.hm-pTag[data-active="true"] { background:var(--dsw-alias-button-primary-fill); color:var(--dsw-alias-label-primary-foreground); }
.hm-pLayerTag { display:inline-flex; align-items:center; padding:1px 7px; border-radius:999px; background:color-mix(in srgb, var(--dsw-alias-link) 14%, transparent); color:var(--dsw-alias-link); font-size:11px; line-height:1.5; }
.hm-whyChip { appearance:none; border:0; border-radius:999px; background:color-mix(in srgb, var(--dsw-alias-state-success-primary) 14%, transparent); color:var(--dsw-alias-state-success-primary); font:inherit; font-size:11px; padding:1px 8px; line-height:1.5; cursor:pointer; display:inline-flex; align-items:center; gap:4px; }
.hm-whyChip:hover { background:color-mix(in srgb, var(--dsw-alias-state-success-primary) 22%, transparent); }
.hm-pCardMeta { display:inline-flex; align-items:center; gap:8px; font-size:11px; color:var(--dsw-alias-label-tertiary); margin-left:auto; flex-wrap:wrap; }
.hm-aboutReleases { display:flex; flex-direction:column; gap:0; }
.hm-release { border:0; border-top:1px solid var(--dsw-alias-border-l1); border-radius:0; padding:10px 2px; background:transparent; }
.hm-release:first-child { border-top:0; padding-top:2px; }
.hm-release:last-child { padding-bottom:2px; }
.hm-releaseHead { display:flex; align-items:center; gap:8px; cursor:pointer; list-style:none; font-size:12px; font-weight:600; color:var(--dsw-alias-label-primary); }
.hm-releaseHead::-webkit-details-marker { display:none; }
.hm-releaseVer { font-family:var(--dsw-font-mono, ui-monospace, SFMono-Regular, Menlo, monospace); font-size:12px; font-weight:600; }
.hm-releaseSummary { font-weight:400; color:var(--dsw-alias-label-secondary); overflow:hidden; text-overflow:ellipsis; white-space:nowrap; flex:1 1 auto; min-width:0; }
.hm-releaseBody { margin-top:8px; padding-top:8px; border-top:1px dashed var(--dsw-alias-border-l1); display:flex; flex-direction:column; gap:8px; }
.hm-releaseSectionTitle { margin:0 0 4px; font-size:11px; font-weight:600; color:var(--dsw-alias-label-secondary); }
.hm-releaseList { margin:0; padding-left:16px; display:flex; flex-direction:column; gap:4px; font-size:12px; color:var(--dsw-alias-label-secondary); line-height:1.5; }
.hm-releaseList strong { color:var(--dsw-alias-label-primary); font-weight:600; }
.hm-guideList { display:grid; grid-template-columns:repeat(auto-fit, minmax(220px, 1fr)); gap:12px 16px; padding-top:4px; }
.hm-guideItem { padding:0; border-radius:0; background:transparent; display:flex; flex-direction:column; gap:4px; }
.hm-guideHead { display:flex; align-items:center; gap:7px; }
.hm-guideIcon { display:inline-flex; align-items:center; justify-content:center; width:24px; height:24px; flex:none; border-radius:7px; background:var(--dsw-alias-bg-layer-2); color:var(--dsw-alias-label-secondary); }
.hm-guideItem strong { font-size:12px; color:var(--dsw-alias-label-primary); }
.hm-guideItem p { margin:0; font-size:12px; color:var(--dsw-alias-label-secondary); line-height:1.5; }
.hm-aboutLinks { display:flex; align-items:center; gap:8px; flex-wrap:wrap; }
.hm-aboutLinkBtn { display:inline-flex; align-items:center; gap:6px; padding:5px 11px; border-radius:8px; border:1px solid var(--dsw-alias-border-l2); background:var(--dsw-alias-bg-layer-2); color:var(--dsw-alias-label-primary); font-size:12px; text-decoration:none; }
.hm-aboutLinkBtn:hover { background:var(--dsw-alias-interactive-bg-hover); }
.hm-remoteNotes { padding:10px 12px; border-radius:8px; border:1px solid var(--dsw-alias-border-l2); background:var(--dsw-alias-bg-layer-2); display:flex; flex-direction:column; gap:6px; }
.hm-remoteNotesTitle { font-size:12px; font-weight:600; color:var(--dsw-alias-label-primary); }
.hm-remoteNotesBody { margin:0; font-size:12px; line-height:1.55; color:var(--dsw-alias-label-secondary); white-space:pre-wrap; overflow-wrap:anywhere; max-height:220px; overflow:auto; }
.hm-tabDot { display:inline-block; width:6px; height:6px; border-radius:999px; background:var(--dsw-alias-brand-primary, var(--dsw-alias-link)); margin-left:4px; vertical-align:middle; }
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
.hm-btnStable { min-width:92px; justify-content:center; white-space:nowrap; }
.hm-btnStable-wide { min-width:112px; justify-content:center; white-space:nowrap; }
.hm-workspaceSeg { display:flex; align-items:center; justify-content:space-between; gap:10px; flex-wrap:wrap; }
.hm-undoBar { position:sticky; bottom:10px; z-index:30; display:flex; align-items:center; justify-content:space-between; gap:12px; padding:9px 14px; border-radius:10px; border:1px solid var(--dsw-alias-border-l2); background:var(--dsw-alias-bg-layer-3, var(--dsw-alias-bg-layer-1)); box-shadow:0 8px 24px var(--dsw-alias-bg-mask-drop); font-size:12px; color:var(--dsw-alias-label-primary); }
.hm-undoText { display:inline-flex; align-items:center; gap:8px; min-width:0; }
.hm-diagRawActions { display:flex; align-items:center; gap:8px; flex-wrap:wrap; padding-top:4px; border-top:1px solid var(--dsw-alias-border-l1); }
.hm-btn-ghost:hover { background:var(--dsw-alias-interactive-bg-hover); }
.hm-btn-outline { border-color:var(--dsw-alias-border-l2); }
.hm-btn-outline:hover { background:var(--dsw-alias-interactive-bg-hover); }
.hm-btn-primary { background:var(--dsw-alias-button-primary-fill); color:var(--dsw-alias-label-primary-foreground); }
.hm-btn-primary:hover { background:var(--dsw-alias-button-primary-hover); }
.hm-btn:disabled { opacity:.5; cursor:default; }
.hm-inputWrap { display:inline-flex; align-items:center; gap:6px; border:1px solid var(--dsw-alias-border-l2); border-radius:8px; background:var(--dsw-alias-bg-layer-2); padding:0 8px; min-height:28px; width:100%; }
.hm-inputWrap:focus-within { border-color:var(--dsw-alias-brand-primary); }
.hm-input { appearance:none; border:0; background:transparent; color:var(--dsw-alias-label-primary); font:inherit; font-size:12px; padding:4px 0; width:100%; min-width:0; }
.hm-inputSelect { cursor:pointer; }
.hm-inputSelect option { background:var(--dsw-alias-bg-layer-2); color:var(--dsw-alias-label-primary); }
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
.hm-sessionPanel { gap:12px; padding:6px 14px 20px; }
.hm-sideHeader { display:flex; flex-direction:column; gap:8px; padding-bottom:10px; border-bottom:1px solid var(--dsw-alias-border-l1); }
.hm-sideTopRow { display:flex; align-items:center; justify-content:space-between; gap:8px; min-width:0; }
.hm-sideTitleGroup { display:flex; align-items:center; gap:7px; min-width:0; flex:1 1 auto; }
.hm-sideProject { margin:0; font-size:14px; font-weight:600; color:var(--dsw-alias-label-primary); overflow:hidden; text-overflow:ellipsis; white-space:nowrap; min-width:0; }
.hm-sideBadges { display:flex; align-items:center; gap:6px; flex-wrap:wrap; font-size:11px; color:var(--dsw-alias-label-secondary); }
.hm-sideChip { appearance:none; border:1px solid var(--dsw-alias-border-l2); border-radius:999px; background:var(--dsw-alias-bg-layer-2); color:var(--dsw-alias-label-secondary); font:inherit; font-size:11px; padding:2px 8px; display:inline-flex; align-items:center; gap:5px; max-width:100%; cursor:pointer; }
.hm-sideChip:hover { background:var(--dsw-alias-interactive-bg-hover); color:var(--dsw-alias-label-primary); }
.hm-sideChip[data-state="paused"] { border-color:color-mix(in srgb, var(--dsw-alias-state-warn-primary) 55%, var(--dsw-alias-border-l2)); color:var(--dsw-alias-state-warn-primary); }
.hm-sideChip[data-state="active"] { border-color:color-mix(in srgb, var(--dsw-alias-state-done-primary) 45%, var(--dsw-alias-border-l2)); }
.hm-sideChipMono { font-family:var(--dsw-font-mono, ui-monospace, SFMono-Regular, Menlo, monospace); max-width:160px; overflow:hidden; text-overflow:ellipsis; white-space:nowrap; }
.hm-sideRecallCard { border:1px solid var(--dsw-alias-border-l1); border-radius:10px; background:var(--dsw-alias-settings-card-fill, var(--dsw-alias-bg-layer-1)); padding:10px 12px; display:flex; flex-direction:column; gap:8px; }
.hm-sideRecallList { list-style:none; margin:0; padding:0; display:flex; flex-direction:column; }
.hm-sideRecallItem { display:flex; flex-direction:column; gap:4px; padding:7px 0; border-top:1px solid var(--dsw-alias-border-l1); }
.hm-sideRecallItem:first-child { border-top:0; padding-top:2px; }
.hm-sideRecallItem:last-child { padding-bottom:2px; }
.hm-sideRecallMeta { display:flex; align-items:center; gap:6px; flex-wrap:wrap; font-size:11px; color:var(--dsw-alias-label-tertiary); font-variant-numeric:tabular-nums; }
.hm-sideRecallPreview { margin:0; font-size:12px; line-height:1.5; color:var(--dsw-alias-label-primary); display:-webkit-box; -webkit-line-clamp:2; -webkit-box-orient:vertical; overflow:hidden; overflow-wrap:anywhere; }
.hm-sideFilter { display:flex; align-items:center; gap:6px; height:28px; padding:0 10px; border:1px solid var(--dsw-alias-border-l2); border-radius:999px; background:var(--dsw-alias-bg-layer-2); color:var(--dsw-alias-label-tertiary); }
.hm-sideFilter:focus-within { border-color:var(--dsw-alias-brand-primary); }
.hm-sideRowFoot { display:flex; align-items:center; justify-content:space-between; gap:8px; flex-wrap:wrap; }
.hm-sideCopyBtn { appearance:none; border:0; background:transparent; color:var(--dsw-alias-label-tertiary); font:inherit; font-size:11px; padding:2px 6px; border-radius:6px; cursor:pointer; }
.hm-sideCopyBtn:hover { background:var(--dsw-alias-interactive-bg-hover); color:var(--dsw-alias-label-primary); }
.hm-tabTitleIcon { flex:none; margin-right:6px; vertical-align:-2px; }
.hm-headerPill { appearance:none; display:inline-flex; align-items:center; gap:5px; height:26px; padding:0 8px; border:1px solid var(--dsw-alias-border-l1); border-radius:7px; background:transparent; color:var(--dsw-alias-label-secondary); font:inherit; font-size:11px; cursor:pointer; white-space:nowrap; transition:background-color .12s ease, color .12s ease, border-color .12s ease; }
.hm-headerPill:hover { background:var(--dsw-alias-interactive-bg-hover); color:var(--dsw-alias-label-primary); border-color:var(--dsw-alias-border-l2); }
.hm-headerPill:focus-visible { outline:1px solid var(--dsw-focus-ring-color, var(--dsw-alias-state-business-primary)); outline-offset:2px; }
.hm-headerPill .hm-dot { width:6px; height:6px; }
.hm-headerPillLabel { font-variant-numeric:tabular-nums; }
.hm-toolCard { border:1px solid var(--dsw-alias-border-l1); border-radius:9px; background:var(--dsw-alias-settings-card-fill, var(--dsw-alias-bg-layer-1)); overflow:hidden; font-size:12px; color:var(--dsw-alias-label-primary); }
.hm-toolCard[data-state="error"] { border-color:color-mix(in srgb, var(--dsw-alias-state-error-primary) 45%, var(--dsw-alias-border-l1)); }
.hm-toolHead { appearance:none; width:100%; border:0; background:transparent; color:inherit; font:inherit; padding:7px 10px; display:flex; align-items:center; gap:7px; text-align:left; cursor:pointer; min-width:0; }
.hm-toolHead:hover:not(:disabled) { background:var(--dsw-alias-interactive-bg-hover); }
.hm-toolHead:disabled { cursor:default; }
.hm-toolIcon { display:inline-flex; flex:none; color:var(--dsw-alias-label-secondary); }
.hm-toolTitle { font-weight:500; flex:none; white-space:nowrap; }
.hm-toolDetail { color:var(--dsw-alias-label-secondary); overflow:hidden; text-overflow:ellipsis; white-space:nowrap; flex:1 1 auto; min-width:0; }
.hm-toolRight { margin-left:auto; display:inline-flex; align-items:center; gap:6px; flex:none; color:var(--dsw-alias-label-tertiary); font-size:11px; font-variant-numeric:tabular-nums; }
.hm-toolBadge { white-space:nowrap; }
.hm-toolChevron { display:inline-flex; align-items:center; }
.hm-toolBody { padding:8px 10px 10px; border-top:1px solid var(--dsw-alias-border-l1); display:flex; flex-direction:column; gap:6px; }
.hm-toolItems { list-style:none; margin:0; padding:0; display:flex; flex-direction:column; gap:6px; }
.hm-toolItem { display:flex; flex-direction:column; gap:3px; padding-top:6px; border-top:1px solid var(--dsw-alias-border-l1); }
.hm-toolItem:first-child { padding-top:0; border-top:0; }
.hm-toolItemMeta { display:flex; align-items:center; gap:6px; }
.hm-toolItemText { margin:0; font-size:12px; line-height:1.5; color:var(--dsw-alias-label-secondary); white-space:pre-wrap; overflow-wrap:anywhere; }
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
var ACTION_FEEDBACK_MS = 2500;
function emptyList() {
  return { loading: true, error: "", items: [], total: 0, allTotal: 0, tags: [], fallback: false };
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
function isImeComposing(event) {
  return event?.isComposing === true || event?.nativeEvent?.isComposing === true || event?.keyCode === 229;
}
var UNDO_DELETE_MS = 5e3;
function useEscapeToClose(open, close) {
  React2.useEffect(() => {
    if (open !== true) return void 0;
    if (typeof document === "undefined") return void 0;
    const onKeyDown = (event) => {
      if (isImeComposing(event)) return;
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
  const pillClass = props.fixedScroll === true ? "hm-pill hm-pillFixed" : "hm-pill";
  const labelClass = props.fixedScroll === true ? "hm-pillLabel hm-pillLabelScroll" : "hm-pillLabel";
  const pickerClass = props.align === "right" ? "hm-picker hm-pickerRight" : "hm-picker";
  const onLabelWheel = props.fixedScroll === true ? (event) => {
    const el = event.currentTarget;
    if (el && el.scrollWidth > el.clientWidth && Math.abs(event.deltaY) > Math.abs(event.deltaX)) {
      el.scrollLeft += event.deltaY;
    }
  } : void 0;
  return h(
    "div",
    { className: pickerClass },
    h(
      "button",
      {
        type: "button",
        className: pillClass,
        "aria-haspopup": "menu",
        "aria-expanded": open ? "true" : "false",
        "aria-label": props.ariaLabel,
        title: props.label,
        onClick: () => {
          setOpen((value) => !value);
        }
      },
      h("span", { className: "hm-pillIcon" }, h(Icon, { name: props.icon, size: 15 })),
      h("span", { className: labelClass, onWheel: onLabelWheel }, props.label),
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
function personalLayerLabel(t, layer) {
  if (!layer || layer === "l2_fact") return "";
  const key = `personal.layer.${layer}`;
  const label = t(key);
  return label === key ? layer : label;
}
function PersonalCard(props) {
  const t = props.t;
  const item = props.item;
  const [open, setOpen] = React2.useState(false);
  const close = React2.useCallback(() => {
    setOpen(false);
  }, []);
  useEscapeToClose(open, close);
  const expanded = props.expanded === true;
  const bodyText = item.content !== "" ? item.content : t("row.noContent");
  const tags = asArray(item.tags).slice(0, 4);
  const layerBadge = personalLayerLabel(t, item.layer);
  const activeTag = typeof props.activeTag === "string" ? props.activeTag.toLowerCase() : "";
  return h(
    "li",
    { className: `hm-pCard${expanded ? " hm-pCard-open" : ""}` },
    h(
      "div",
      { className: "hm-pCardHead" },
      h(
        "div",
        {
          className: "hm-pCardMain",
          role: "button",
          tabIndex: 0,
          "aria-expanded": expanded ? "true" : "false",
          "aria-label": t("row.expand"),
          onClick: () => {
            if (typeof props.onToggle === "function") props.onToggle();
          },
          onKeyDown: (event) => {
            if (isImeComposing(event)) return;
            if (event.key !== "Enter" && event.key !== " ") return;
            event.preventDefault();
            if (typeof props.onToggle === "function") props.onToggle();
          }
        },
        h("p", { className: `hm-pCardText${expanded ? "" : " hm-pCardText-clamp"}` }, bodyText)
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
    h(
      "div",
      { className: "hm-pCardFoot" },
      h(
        "div",
        { className: "hm-pCardTags" },
        tags.map((tag) => h("button", {
          key: tag,
          type: "button",
          className: "hm-pTag",
          "data-active": activeTag === tag.toLowerCase() ? "true" : "false",
          onClick: () => {
            if (typeof props.onSelectTag === "function") props.onSelectTag(tag);
          }
        }, tag)),
        layerBadge !== "" ? h("span", { className: "hm-pLayerTag" }, layerBadge) : null,
        props.explained === true ? h("button", {
          type: "button",
          className: "hm-whyChip",
          title: t("personal.recalledWhy"),
          onClick: () => {
            if (typeof props.onWhy === "function") props.onWhy();
          }
        }, t("personal.recalledBadge")) : null
      ),
      h(
        "div",
        { className: "hm-pCardMeta" },
        props.date !== "" ? h("span", null, props.date) : null,
        props.status !== "" ? h("span", { className: "hm-fileStatus", role: "status" }, props.status) : null
      )
    )
  );
}
function SettingsSection(props) {
  const t = typeof props.t === "function" ? props.t : typeof props.translate === "function" ? props.translate : (key) => key;
  useLocaleSubscription(props);
  const [tab, setTab] = React2.useState("personal");
  const [workspaceView, setWorkspaceView] = React2.useState("project");
  const [bridgeTab, setBridgeTab] = React2.useState("bridge");
  const [personalTag, setPersonalTag] = React2.useState("");
  const [personalRecalledOnly, setPersonalRecalledOnly] = React2.useState(false);
  const [profileExpanded, setProfileExpanded] = React2.useState(false);
  const [addOpen, setAddOpen] = React2.useState(false);
  const [addDraft, setAddDraft] = React2.useState("");
  const [addBusy, setAddBusy] = React2.useState(false);
  const [addError, setAddError] = React2.useState("");
  const [addSuccess, setAddSuccess] = React2.useState(false);
  const addSuccessTimer = React2.useRef(null);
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
  const [pendingDelete, setPendingDelete] = React2.useState(null);
  const pendingDeleteRef = React2.useRef(null);
  const [undoError, setUndoError] = React2.useState("");
  const searchInputRef = React2.useRef(null);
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
  const [captureSaved, setCaptureSaved] = React2.useState(false);
  const [captureError, setCaptureError] = React2.useState("");
  const captureSavedTimer = React2.useRef(null);
  const [purgeOpen, setPurgeOpen] = React2.useState(false);
  const [eraseOpen, setEraseOpen] = React2.useState(false);
  const [eraseText, setEraseText] = React2.useState("");
  const [eraseBusy, setEraseBusy] = React2.useState(false);
  const [eraseUsage, setEraseUsage] = React2.useState(null);
  const [eraseError, setEraseError] = React2.useState("");
  const [snapshotBusy, setSnapshotBusy] = React2.useState("");
  const [snapshotSaved, setSnapshotSaved] = React2.useState(false);
  const [snapshotNotice, setSnapshotNotice] = React2.useState("");
  const [snapshotExportedPath, setSnapshotExportedPath] = React2.useState("");
  const [snapshotPathCopied, setSnapshotPathCopied] = React2.useState(false);
  const [snapshotError, setSnapshotError] = React2.useState("");
  const [snapshotOpen, setSnapshotOpen] = React2.useState(false);
  const [snapshotPath, setSnapshotPath] = React2.useState("");
  const [snapshotMerge, setSnapshotMerge] = React2.useState(false);
  const [snapshotItems, setSnapshotItems] = React2.useState([]);
  const [snapshotDir, setSnapshotDir] = React2.useState("");
  const [snapshotLoading, setSnapshotLoading] = React2.useState(false);
  const [snapshotRowCopied, setSnapshotRowCopied] = React2.useState("");
  const [dataDirCopied, setDataDirCopied] = React2.useState(false);
  const [selectedRecallDay, setSelectedRecallDay] = React2.useState("");
  const [selectedWriteDay, setSelectedWriteDay] = React2.useState("");
  const snapshotCopyTimer = React2.useRef(null);
  const snapshotSavedTimer = React2.useRef(null);
  const snapshotRowCopyTimer = React2.useRef(null);
  const dataDirCopyTimer = React2.useRef(null);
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
  const [diagRawOpen, setDiagRawOpen] = React2.useState(false);
  const [diagCopied, setDiagCopied] = React2.useState(false);
  const diagCopyTimer = React2.useRef(null);
  const [engine, setEngine] = React2.useState(null);
  const [engineBaseline, setEngineBaseline] = React2.useState(null);
  const [engineAdvancedOpen, setEngineAdvancedOpen] = React2.useState(false);
  const [engineBusy, setEngineBusy] = React2.useState(false);
  const [engineError, setEngineError] = React2.useState("");
  const [engineSaved, setEngineSaved] = React2.useState(false);
  const engineSavedTimer = React2.useRef(null);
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
  const [backendBusy, setBackendBusy] = React2.useState(false);
  const [backendSavedMode, setBackendSavedMode] = React2.useState("");
  const [backendError, setBackendError] = React2.useState("");
  const [rechecking, setRechecking] = React2.useState(false);
  const [recheckDone, setRecheckDone] = React2.useState(false);
  const [recheckNotice, setRecheckNotice] = React2.useState(null);
  const [manualRefreshing, setManualRefreshing] = React2.useState(false);
  const [refreshDone, setRefreshDone] = React2.useState(false);
  const [bridgeCleanupOpen, setBridgeCleanupOpen] = React2.useState(false);
  const backendSavedTimer = React2.useRef(null);
  const recheckDoneTimer = React2.useRef(null);
  const refreshDoneTimer = React2.useRef(null);
  const [copiedId, setCopiedId] = React2.useState("");
  const [copyFailedId, setCopyFailedId] = React2.useState("");
  const savedTimer = React2.useRef(null);
  const copyTimer = React2.useRef(null);
  const now = Date.now();
  const refresh = React2.useCallback(() => {
    setRefreshTick((value) => value + 1);
  }, []);
  const triggerManualRefresh = React2.useCallback(async () => {
    if (manualRefreshing) return;
    setManualRefreshing(true);
    setRefreshDone(false);
    if (refreshDoneTimer.current !== null) {
      clearTimeout(refreshDoneTimer.current);
      refreshDoneTimer.current = null;
    }
    try {
      const data = await api.readStatus();
      if (data) setStatus(data);
      setStatusError("");
      setRefreshTick((value) => value + 1);
      setRefreshDone(true);
      refreshDoneTimer.current = setTimeout(() => {
        refreshDoneTimer.current = null;
        setRefreshDone(false);
      }, 1800);
    } catch {
      setRefreshTick((value) => value + 1);
    } finally {
      setManualRefreshing(false);
    }
  }, [manualRefreshing]);
  const patchEngine = (patch) => {
    if (engineSaved) {
      setEngineSaved(false);
      if (engineSavedTimer.current !== null) {
        clearTimeout(engineSavedTimer.current);
        engineSavedTimer.current = null;
      }
    }
    setEngine((prev) => prev === null ? prev : { ...prev, ...patch });
  };
  React2.useEffect(() => {
    if (engine !== null) return;
    const model = status?.model;
    if (!model) return;
    const emb = status?.embedding ?? {};
    const embMode = emb.mode === "remote" ? "remote" : "local";
    const seeded = {
      provider: model.provider ?? "",
      model: model.model ?? "",
      maxTokens: model.maxTokens ?? 4096,
      outputTokenParameter: model.outputTokenParameter === "max_completion_tokens" ? "max_completion_tokens" : "max_tokens",
      timeoutMs: model.timeoutMs ?? 18e4,
      halfLifeDays: status?.recall?.halfLifeDays ?? 30,
      concurrency: status?.captureSettings?.concurrency ?? 2,
      maxPerDrain: status?.captureSettings?.maxPerDrain ?? 8,
      maxAttempts: status?.captureSettings?.maxAttempts ?? 20,
      disableReasoning: model.disableReasoning !== false,
      embeddingMode: embMode,
      embeddingBaseURL: typeof emb.baseURL === "string" ? emb.baseURL : "",
      embeddingModel: typeof emb.model === "string" ? emb.model : "",
      embeddingDims: Number(emb.dims) > 0 ? Number(emb.dims) : embMode === "remote" ? 1536 : 384,
      embeddingApiKey: "",
      embeddingHasApiKey: emb.hasApiKey === true
    };
    setEngine(seeded);
    setEngineBaseline(seeded);
  }, [engine, status]);
  const saveEngine = async () => {
    if (engine === null || engineBusy) return;
    const embMode = engine.embeddingMode === "remote" ? "remote" : "local";
    const embBaseURL = String(engine.embeddingBaseURL ?? "").trim();
    const embModel = String(engine.embeddingModel ?? "").trim();
    const embApiKey = String(engine.embeddingApiKey ?? "").trim();
    const embDims = Math.max(64, Math.min(8192, Math.trunc(Number(engine.embeddingDims) || 1536)));
    if (embMode === "remote" && (embBaseURL === "" || embModel === "")) {
      setEngineError(t("engine.embeddingRequired"));
      return;
    }
    setEngineBusy(true);
    setEngineError("");
    setEngineSaved(false);
    try {
      const embeddingPatch = embMode === "remote" ? {
        mode: "remote",
        baseURL: embBaseURL,
        model: embModel,
        dims: embDims,
        ...embApiKey !== "" ? { apiKey: embApiKey } : {}
      } : { mode: "local" };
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
        embedding: embeddingPatch,
        recall: { halfLifeDays: Number(engine.halfLifeDays) || 30 },
        capture: {
          concurrency: Number(engine.concurrency) || 1,
          maxPerDrain: Number(engine.maxPerDrain) || 8,
          maxAttempts: Number(engine.maxAttempts) || 20
        }
      });
      const nextBaseline = {
        ...engine,
        embeddingBaseURL: embBaseURL,
        embeddingModel: embModel,
        embeddingDims: embDims,
        embeddingApiKey: "",
        embeddingHasApiKey: embApiKey !== "" ? true : engine.embeddingHasApiKey
      };
      if (embApiKey !== "") {
        setEngine((prev) => prev === null ? prev : { ...prev, embeddingApiKey: "", embeddingHasApiKey: true });
      }
      setEngineBaseline(nextBaseline);
      setEngineSaved(true);
      if (engineSavedTimer.current !== null) clearTimeout(engineSavedTimer.current);
      engineSavedTimer.current = setTimeout(() => {
        engineSavedTimer.current = null;
        setEngineSaved(false);
      }, ACTION_FEEDBACK_MS);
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
    if (snapshotSavedTimer.current !== null) clearTimeout(snapshotSavedTimer.current);
    if (engineSavedTimer.current !== null) clearTimeout(engineSavedTimer.current);
    if (backendSavedTimer.current !== null) clearTimeout(backendSavedTimer.current);
    if (recheckDoneTimer.current !== null) clearTimeout(recheckDoneTimer.current);
    if (refreshDoneTimer.current !== null) clearTimeout(refreshDoneTimer.current);
    if (captureSavedTimer.current !== null) clearTimeout(captureSavedTimer.current);
    if (addSuccessTimer.current !== null) clearTimeout(addSuccessTimer.current);
    if (diagCopyTimer.current !== null) clearTimeout(diagCopyTimer.current);
    if (snapshotRowCopyTimer.current !== null) clearTimeout(snapshotRowCopyTimer.current);
    if (dataDirCopyTimer.current !== null) clearTimeout(dataDirCopyTimer.current);
    const pending = pendingDeleteRef.current;
    if (pending !== null) {
      pendingDeleteRef.current = null;
      if (pending.timer !== null) clearTimeout(pending.timer);
      void api.delete({ tier: pending.tier, id: pending.id }).catch(() => {
      });
    }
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
  const backend = status?.backend ?? null;
  const bridgeMode = backend?.active === "memhub";
  const changeBackendMode = async (mode) => {
    if (backendBusy) return;
    setBackendBusy(true);
    setBackendError("");
    setBackendSavedMode("");
    setRecheckNotice(null);
    if (backendSavedTimer.current !== null) {
      clearTimeout(backendSavedTimer.current);
      backendSavedTimer.current = null;
    }
    try {
      await api.setSettings({ backend: { mode } });
      setBackendSavedMode(mode);
      backendSavedTimer.current = setTimeout(() => {
        backendSavedTimer.current = null;
        setBackendSavedMode("");
      }, ACTION_FEEDBACK_MS);
      refresh();
    } catch (error) {
      setBackendError(errorMessage(error));
    } finally {
      setBackendBusy(false);
    }
  };
  const recheckBridge = React2.useCallback(async () => {
    if (rechecking) return;
    setRechecking(true);
    setRecheckDone(false);
    setBackendError("");
    if (recheckDoneTimer.current !== null) {
      clearTimeout(recheckDoneTimer.current);
      recheckDoneTimer.current = null;
    }
    try {
      const data = await api.readStatus();
      setStatus(data ?? null);
      setStatusError("");
      setStatusLoading(false);
      const nextBackend = data?.backend ?? null;
      const nextBroker = nextBackend?.broker ?? null;
      const stamp = (/* @__PURE__ */ new Date()).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit", second: "2-digit" });
      if (nextBackend?.active !== "memhub") {
        setRecheckNotice(null);
      } else if (nextBroker?.ok === true) {
        setRecheckNotice({
          ok: true,
          text: t("bridge.recheckedOk", {
            port: nextBroker?.port ? ` :${nextBroker.port}` : "",
            time: stamp
          })
        });
      } else {
        setRecheckNotice({
          ok: false,
          text: t("bridge.recheckedOffline", { time: stamp })
        });
      }
      setRecheckDone(true);
      recheckDoneTimer.current = setTimeout(() => {
        recheckDoneTimer.current = null;
        setRecheckDone(false);
      }, ACTION_FEEDBACK_MS);
    } catch (error) {
      setRecheckNotice({
        ok: false,
        text: t("bridge.recheckedError", { message: errorMessage(error) })
      });
    } finally {
      setRechecking(false);
    }
  }, [rechecking, t]);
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
        notes: typeof data.notes === "string" ? data.notes : "",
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
    if (masterOff || bridgeMode) return void 0;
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
  }, [refreshTick, masterOff, bridgeMode]);
  React2.useEffect(() => {
    if (masterOff || bridgeMode || tab !== "personal") return void 0;
    let cancelled = false;
    void api.profile().then((data) => {
      if (!cancelled) setProfileState({ data: data?.profile ?? null, error: "" });
    }).catch((error) => {
      if (!cancelled) setProfileState({ data: null, error: errorMessage(error) });
    });
    return () => {
      cancelled = true;
    };
  }, [tab, masterOff, bridgeMode, refreshTick]);
  React2.useEffect(() => {
    if (masterOff || bridgeMode || tab !== "project") return void 0;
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
  }, [tab, projectKey, refreshTick, masterOff, bridgeMode]);
  const listRequest = (key, extra) => {
    const { page, size } = paging[key];
    const request2 = { limit: size, offset: (page - 1) * size, ...extra };
    return searchQuery === "" ? api.list(request2) : api.list({ ...request2, query: searchQuery });
  };
  React2.useEffect(() => {
    if (masterOff || bridgeMode || tab !== "personal") return void 0;
    let cancelled = false;
    setLists((prev) => ({ ...prev, personal: { ...prev.personal, loading: true, error: "", fallback: false } }));
    void (async () => {
      try {
        const extra = personalTag !== "" ? { tier: "personal", tag: personalTag } : { tier: "personal" };
        const data = await listRequest("personal", extra);
        if (cancelled) return;
        const items = asArray(data?.items).map(normalizeItem);
        const tags = asArray(data?.tags).filter((entry) => entry && typeof entry.tag === "string" && entry.tag.trim() !== "").map((entry) => ({ tag: entry.tag.trim(), count: asNumber(entry.count, 1) }));
        const total = asNumber(data?.total, items.length);
        const allTotal = asNumber(data?.allTotal, total);
        setLists((prev) => ({
          ...prev,
          personal: { loading: false, error: "", items, total, allTotal, tags, fallback: false }
        }));
      } catch (error) {
        if (cancelled) return;
        setLists((prev) => ({
          ...prev,
          personal: { loading: false, error: errorMessage(error), items: [], total: 0, allTotal: 0, tags: [], fallback: false }
        }));
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [tab, masterOff, bridgeMode, searchQuery, personalTag, refreshTick, paging.personal]);
  React2.useEffect(() => {
    if (masterOff || bridgeMode || tab !== "project") return void 0;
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
  }, [tab, masterOff, bridgeMode, searchQuery, refreshTick, projectKey, paging.project]);
  React2.useEffect(() => {
    if (masterOff || bridgeMode || tab !== "project") return void 0;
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
  }, [tab, masterOff, bridgeMode, searchQuery, refreshTick, projectKey, sessionFilter, paging.session]);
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
  const commitPendingDelete = React2.useCallback(async (pending) => {
    if (pending === null || pending === void 0) return;
    if (pending.timer !== null) clearTimeout(pending.timer);
    if (pendingDeleteRef.current?.id === pending.id && pendingDeleteRef.current?.tier === pending.tier) {
      pendingDeleteRef.current = null;
      setPendingDelete(null);
    }
    try {
      await api.delete({ tier: pending.tier, id: pending.id });
      setRefreshTick((value) => value + 1);
    } catch (error) {
      setLists((prev) => {
        const list = prev[pending.tier];
        if (!list || list.items.some((entry) => entry.id === pending.item.id)) return prev;
        const nextItems = list.items.slice();
        const idx = Math.max(0, Math.min(pending.index, nextItems.length));
        nextItems.splice(idx, 0, pending.item);
        return {
          ...prev,
          [pending.tier]: {
            ...list,
            items: nextItems,
            total: list.total + 1,
            ...pending.tier === "personal" ? { allTotal: asNumber(list.allTotal, list.total) + 1 } : {}
          }
        };
      });
      setUndoError(t("row.deleteFailed", { message: errorMessage(error) }));
    }
  }, [t]);
  const queueDelete = (tier, item) => {
    if (masterOff || !item || item.id === "") return;
    const existing = pendingDeleteRef.current;
    if (existing !== null) {
      void commitPendingDelete(existing);
    }
    setUndoError("");
    const currentItems = lists[tier]?.items ?? [];
    const index = Math.max(0, currentItems.findIndex((entry2) => entry2.id === item.id));
    setLists((prev) => {
      const list = prev[tier];
      if (!list) return prev;
      const items = list.items.filter((entry2) => entry2.id !== item.id);
      return {
        ...prev,
        [tier]: {
          ...list,
          items,
          total: Math.max(0, list.total - 1),
          ...tier === "personal" ? { allTotal: Math.max(0, asNumber(list.allTotal, list.total) - 1) } : {}
        }
      };
    });
    const entry = { tier, id: item.id, item, index, timer: null };
    entry.timer = setTimeout(() => {
      entry.timer = null;
      void commitPendingDelete(entry);
    }, UNDO_DELETE_MS);
    pendingDeleteRef.current = entry;
    setPendingDelete(entry);
  };
  const undoPendingDelete = () => {
    const pending = pendingDeleteRef.current;
    if (pending === null) return;
    pendingDeleteRef.current = null;
    if (pending.timer !== null) clearTimeout(pending.timer);
    setPendingDelete(null);
    setUndoError("");
    setLists((prev) => {
      const list = prev[pending.tier];
      if (!list || list.items.some((entry) => entry.id === pending.item.id)) return prev;
      const nextItems = list.items.slice();
      const idx = Math.max(0, Math.min(pending.index, nextItems.length));
      nextItems.splice(idx, 0, pending.item);
      return {
        ...prev,
        [pending.tier]: {
          ...list,
          items: nextItems,
          total: list.total + 1,
          ...pending.tier === "personal" ? { allTotal: asNumber(list.allTotal, list.total) + 1 } : {}
        }
      };
    });
  };
  React2.useEffect(() => {
    if (typeof document === "undefined") return void 0;
    if (masterOff || bridgeMode || tab !== "personal" && tab !== "project") return void 0;
    const onKeyDown = (event) => {
      if (isImeComposing(event)) return;
      if (event.key !== "/" || event.metaKey || event.ctrlKey || event.altKey) return;
      const active = document.activeElement;
      const tag = active?.tagName ? String(active.tagName).toUpperCase() : "";
      if (tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT" || active?.isContentEditable === true) return;
      if (forgetTarget !== null || dupeOpen || why !== null || purgeOpen || eraseOpen || snapshotOpen) return;
      const input = searchInputRef.current;
      if (input !== null && typeof input.focus === "function") {
        event.preventDefault();
        input.focus();
      }
    };
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [masterOff, bridgeMode, tab, forgetTarget, dupeOpen, why, purgeOpen, eraseOpen, snapshotOpen]);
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
      const savedSizes = settings?.ui?.pageSizes;
      if (savedSizes && typeof savedSizes === "object") {
        const validSize = (val) => PAGE_SIZES.includes(Number(val)) ? Number(val) : null;
        setPaging((prev) => ({
          personal: { ...prev.personal, size: validSize(savedSizes.personal) ?? prev.personal.size },
          project: { ...prev.project, size: validSize(savedSizes.project) ?? prev.project.size },
          session: { ...prev.session, size: validSize(savedSizes.session) ?? prev.session.size }
        }));
      }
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
    setCaptureSaved(false);
    setCaptureError("");
    if (captureSavedTimer.current !== null) {
      clearTimeout(captureSavedTimer.current);
      captureSavedTimer.current = null;
    }
    try {
      const data = await api.setSettings({ permissions: { disabledCaptureProjects: updated } });
      const saved = data?.settings?.permissions?.disabledCaptureProjects;
      setPermissions({
        disabledCaptureProjects: Array.isArray(saved) ? saved.filter((key) => typeof key === "string" && key !== "") : updated
      });
      setCaptureSaved(true);
      captureSavedTimer.current = setTimeout(() => {
        captureSavedTimer.current = null;
        setCaptureSaved(false);
      }, COPY_FEEDBACK_MS);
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
        notes: typeof data?.notes === "string" ? data.notes : "",
        error: typeof data?.error === "string" ? data.error : ""
      });
    } catch (error) {
      setUpdateResult({ current: "", latest: "", behind: false, url: "", notes: "", error: errorMessage(error) });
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
          queueDelete(tier, item);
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
  const renderHeaderMeta = () => {
    if (masterOff) {
      return h(
        "div",
        { className: "hm-headerMeta" },
        h(ui.StateDot, { state: "idle" }),
        h("span", null, t("header.paused"))
      );
    }
    if (bridgeMode) {
      const broker = backend?.broker ?? null;
      const ok = broker?.ok === true;
      const port = broker?.port ? ` :${broker.port}` : "";
      return h(
        "div",
        { className: "hm-headerMeta" },
        h(ui.StateDot, { state: ok ? "done" : broker?.running === true ? "warning" : "error" }),
        h("span", null, t("backend.active.memhub")),
        h("span", { className: "hm-headerSep", "aria-hidden": "true" }, "·"),
        h("span", null, ok ? `${t("diag.ready")}${port}` : t("bridge.offline"))
      );
    }
    const modelName = status?.model?.model || status?.model?.dshDefault?.model || "";
    const parts = [
      h(ui.StateDot, { key: "dot", state: dotState(sidecar?.state) }),
      h("span", { key: "state" }, sidecarStateLabel(t, sidecar)),
      h("span", { key: "sep1", className: "hm-headerSep", "aria-hidden": "true" }, "·"),
      h("span", { key: "mode" }, t("backend.active.local"))
    ];
    if (modelName !== "") {
      parts.push(
        h("span", { key: "sep2", className: "hm-headerSep", "aria-hidden": "true" }, "·"),
        h("span", { key: "model", className: "hm-mono" }, modelName)
      );
    }
    return h("div", { className: "hm-headerMeta" }, parts);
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
        renderHeaderMeta()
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
    if (bridgeMode) {
      const broker = backend?.broker ?? null;
      if (broker?.ok === true && statusError === "") return null;
      const code = broker?.errorCode || "broker_unavailable";
      const body2 = statusError !== "" ? t("banner.error", { message: statusError }) : code === "host_credential_unavailable" || code === "host_authorization_required" ? t("bridge.banner.authBody") : t("bridge.banner.offlineBody");
      return h(
        "section",
        { className: "hm-banner", role: "status" },
        h(
          "div",
          { key: "text", className: "hm-bannerText" },
          h("strong", null, t("bridge.banner.title")),
          h("p", null, body2)
        ),
        h(
          "div",
          { key: "actions", className: "hm-bannerActions" },
          h(ui.Button, {
            key: "recheck",
            size: "sm",
            variant: "primary",
            disabled: rechecking || backendBusy,
            onClick: () => {
              void recheckBridge();
            }
          }, rechecking ? t("bridge.rechecking") : t("bridge.recheck")),
          h(ui.Button, {
            key: "local",
            size: "sm",
            variant: "outline",
            disabled: backendBusy,
            onClick: () => {
              void changeBackendMode("local");
            }
          }, t("bridge.switchLocal"))
        )
      );
    }
    if (sidecarReady && statusError === "") return null;
    const isUpgrading = sidecar?.state === "installing" && sidecar?.venvReady === true;
    const isStarting = starting || sidecar?.state === "starting";
    const isError = statusError !== "" || sidecar?.state === "error";
    const title = isUpgrading ? t("banner.upgrading.title") : isStarting ? t("banner.startingTitle") : isError ? t("banner.errorTitle") : t("banner.notReady.title");
    const body = statusError !== "" ? t("banner.error", { message: statusError }) : isUpgrading ? t("banner.upgrading.body", { target: sidecar?.targetSdkVersion || "" }) : isStarting ? t("banner.startingBody") : t("banner.notReady.body", { state: sidecarStateLabel(t, sidecar) });
    const bannerClass = `hm-banner hm-bannerInline${isError ? " hm-bannerError" : isStarting || isUpgrading ? " hm-bannerCalm" : ""}`;
    const actions = [h(ui.Button, {
      key: "start",
      size: "sm",
      variant: isError ? "primary" : "outline",
      disabled: isStarting || isUpgrading,
      onClick: startSidecar
    }, isStarting ? t("banner.starting") : isError ? t("banner.restart") : t("banner.start"))];
    if (statusError !== "") {
      actions.push(h(ui.Button, { key: "retry", size: "sm", variant: "outline", onClick: refresh }, t("common.retry")));
    }
    return h(
      "section",
      { className: bannerClass, role: "status" },
      h(
        "div",
        { key: "text", className: "hm-bannerText" },
        h(
          "div",
          { className: "hm-bannerTitleRow" },
          h(ui.StateDot, { state: isError ? "error" : isStarting || isUpgrading ? "ongoing" : "idle" }),
          h("strong", null, title)
        ),
        h("p", null, body),
        sidecar?.lastError ? h("p", { className: "hm-error" }, t("banner.lastError", { message: sidecar.lastError })) : null,
        startError !== "" ? h("p", { className: "hm-error" }, startError) : null
      ),
      h("div", { key: "actions", className: "hm-bannerActions" }, actions)
    );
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
    React2.Fragment,
    null,
    h(
      "div",
      { className: "hm-projectBar" },
      h(PickerPill, {
        t,
        icon: "folder",
        fixedScroll: true,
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
        h("span", { className: "hm-captureLabel" }, captureSaved ? `✓ ${t("capture.disabled")}` : t("capture.disabled"))
      ),
      renderSearchField(),
      renderRefreshButton()
    ),
    captureError !== "" ? h("p", { className: "hm-error", role: "alert" }, t("capture.failed", { message: captureError })) : null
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
            const raw = Number(event.target.value);
            const next = PAGE_SIZES.includes(raw) ? raw : DEFAULT_PAGE_SIZE;
            setPaging((prev) => ({
              ...prev,
              [key]: { page: 1, size: next }
            }));
            void api.setSettings({ ui: { pageSizes: { [key]: next } } }).catch(() => {
            });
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
  const aboutHasUpdate = autoUpdate?.behind === true || updateResult?.behind === true;
  const renderTabs = () => h(ui.SegmentedTabs, {
    items: [
      { value: "personal", label: t("tabs.personal"), id: "hy-memory-tab-personal", panelId: "hy-memory-panel-personal" },
      { value: "project", label: t("tabs.workspace"), id: "hy-memory-tab-project", panelId: "hy-memory-panel-project" },
      { value: "engine", label: t("tabs.engine"), id: "hy-memory-tab-engine", panelId: "hy-memory-panel-engine" },
      { value: "data", label: t("tabs.data"), id: "hy-memory-tab-data", panelId: "hy-memory-panel-data" },
      {
        value: "about",
        label: aboutHasUpdate ? `${t("tabs.about")} •` : t("tabs.about"),
        id: "hy-memory-tab-about",
        panelId: "hy-memory-panel-about"
      }
    ],
    value: tab,
    onChange: (value) => {
      setTab(value);
    },
    label: t("tabs.label"),
    size: "sm"
  });
  const renderBridgeTabs = () => h(
    "div",
    { className: "hm-tabsRow" },
    h(ui.SegmentedTabs, {
      items: [
        { value: "bridge", label: t("tabs.bridge"), id: "hy-memory-tab-bridge", panelId: "hy-memory-panel-bridge" },
        {
          value: "about",
          label: aboutHasUpdate ? `${t("tabs.about")} •` : t("tabs.about"),
          id: "hy-memory-tab-about",
          panelId: "hy-memory-panel-about"
        }
      ],
      value: bridgeTab,
      onChange: (value) => {
        setBridgeTab(value);
      },
      label: t("tabs.label"),
      size: "sm"
    })
  );
  const searchPlaceholder = () => {
    if (tab === "personal") return t("search.placeholderPersonal");
    if (tab === "project") {
      return workspaceView === "session" ? t("search.placeholderSession") : t("search.placeholderProject");
    }
    return t("search.placeholder");
  };
  const renderSearchField = () => {
    const label = searchPlaceholder();
    return h(
      "label",
      { className: "hm-searchField" },
      h(Icon, { name: "search", size: 14 }),
      h("input", {
        ref: searchInputRef,
        type: "search",
        className: "hm-searchInput",
        value: query,
        placeholder: label,
        "aria-label": label,
        onChange: (event) => {
          setQuery(event.target.value);
        },
        onKeyDown: (event) => {
          if (isImeComposing(event)) return;
          if (event.key === "Escape") {
            if (query !== "") {
              setQuery("");
            } else if (typeof event.target?.blur === "function") {
              event.target.blur();
            }
          }
        }
      })
    );
  };
  const renderRefreshButton = () => h("button", {
    type: "button",
    className: `hm-iconButton${refreshDone ? " hm-iconButton-done" : ""}${manualRefreshing ? " hm-iconButton-spin" : ""}`,
    "aria-label": t("files.refresh"),
    "aria-busy": manualRefreshing ? "true" : void 0,
    title: refreshDone ? `✓ ${t("common.refreshed")}` : t("files.refresh"),
    disabled: manualRefreshing,
    onClick: () => {
      void triggerManualRefresh();
    }
  }, h(Icon, { name: refreshDone ? "check" : "refresh", size: 14 }));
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
  const renderMemoryCard = (tier, item) => {
    const statusText = savedId === item.id ? t("row.saved") : copiedId === item.id ? t("row.copied") : copyFailedId === item.id ? t("row.copyFailed") : "";
    const explained = !masterOff && item.id !== "" && explainedIds.has(item.id);
    return h(PersonalCard, {
      key: item.id,
      t,
      item,
      date: memoryDate(item),
      status: statusText,
      expanded: expandedRow === item.id,
      onToggle: () => {
        setExpandedRow((current) => current === item.id ? null : item.id);
      },
      actions: rowActions(tier, item),
      activeTag: tier === "personal" ? personalTag : "",
      onSelectTag: tier === "personal" ? selectPersonalTag : void 0,
      explained,
      onWhy: () => {
        void openWhy(item);
      }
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
      },
      onKeyDown: (event) => {
        if (isImeComposing(event)) return;
        if (event.key === "Escape") {
          event.preventDefault();
          closeEditor();
        } else if ((event.metaKey || event.ctrlKey) && event.key === "Enter") {
          event.preventDefault();
          void saveEditing();
        }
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
    items.map((item) => editing !== null && editing.id === item.id && tier === "personal" ? renderEditorRow(item) : renderMemoryCard(tier, item))
  );
  const selectPersonalTag = (tag) => {
    const normalized = typeof tag === "string" ? tag.trim() : "";
    setPersonalTag((prev) => prev.toLowerCase() === normalized.toLowerCase() ? "" : normalized);
    setPaging((prev) => ({ ...prev, personal: { ...prev.personal, page: 1 } }));
  };
  const saveNewPersonal = async () => {
    if (addBusy || masterOff) return;
    const content = addDraft.trim();
    if (content === "") {
      setAddError(t("row.emptyContent"));
      return;
    }
    setAddBusy(true);
    setAddError("");
    try {
      await api.add({ tier: "personal", content });
      setAddDraft("");
      setAddOpen(false);
      setPersonalTag("");
      setPersonalRecalledOnly(false);
      setAddSuccess(true);
      if (addSuccessTimer.current !== null) clearTimeout(addSuccessTimer.current);
      addSuccessTimer.current = setTimeout(() => {
        addSuccessTimer.current = null;
        setAddSuccess(false);
      }, ACTION_FEEDBACK_MS);
      refresh();
    } catch (error) {
      setAddError(t("personal.addFailed", { message: errorMessage(error) }));
    } finally {
      setAddBusy(false);
    }
  };
  const renderPersonalToolbar = () => {
    const totalCount = asNumber(lists.personal.allTotal, asNumber(lists.personal.total));
    const hasRecalled = explainedIds.size > 0;
    return h(
      "div",
      { className: "hm-personalHead" },
      h("h2", { className: "hm-filesTitle" }, t("personal.title")),
      totalCount > 0 ? h("span", { className: "hm-personalCount" }, t("count.items", { n: totalCount })) : null,
      hasRecalled ? h("button", {
        type: "button",
        className: "hm-filterChip",
        "data-active": personalRecalledOnly ? "true" : "false",
        onClick: () => {
          setPersonalRecalledOnly((value) => !value);
        }
      }, t("personal.filterRecalled")) : null,
      addSuccess ? h("span", { className: "hm-dupeHint hm-fileStatus", role: "status" }, `✓ ${t("personal.added")}`) : null,
      renderSearchField(),
      renderRefreshButton(),
      !masterOff ? h(ui.Button, {
        size: "sm",
        variant: addOpen ? "ghost" : "outline",
        onClick: () => {
          setAddError("");
          setAddOpen((value) => !value);
        }
      }, addOpen ? t("row.cancel") : `+ ${t("personal.add")}`) : null
    );
  };
  const renderAddComposer = () => {
    if (!addOpen || masterOff) return null;
    return h(
      "div",
      { className: "hm-addComposer" },
      h("textarea", {
        className: "hm-textarea",
        rows: 3,
        value: addDraft,
        disabled: addBusy,
        placeholder: t("personal.addPlaceholder"),
        "aria-label": t("personal.add"),
        onChange: (event) => {
          setAddDraft(event.target.value);
          if (addError !== "") setAddError("");
        },
        onKeyDown: (event) => {
          if (isImeComposing(event)) return;
          if (event.key === "Escape") {
            event.preventDefault();
            setAddOpen(false);
            setAddError("");
          } else if ((event.metaKey || event.ctrlKey) && event.key === "Enter") {
            event.preventDefault();
            if (addDraft.trim() !== "") void saveNewPersonal();
          }
        }
      }),
      addError !== "" ? h("p", { className: "hm-error", role: "alert" }, addError) : null,
      h(
        "div",
        { className: "hm-fileEditorActions" },
        h(ui.Button, {
          size: "sm",
          variant: "primary",
          disabled: addBusy || addDraft.trim() === "",
          onClick: () => {
            void saveNewPersonal();
          }
        }, addBusy ? t("row.saving") : t("personal.addSave")),
        h(ui.Button, {
          size: "sm",
          variant: "ghost",
          disabled: addBusy,
          onClick: () => {
            setAddOpen(false);
            setAddError("");
          }
        }, t("row.cancel"))
      )
    );
  };
  const renderPersonalFilters = () => {
    if (personalTag === "") return null;
    return h(
      "div",
      { className: "hm-filterBar", role: "status" },
      h("button", {
        type: "button",
        className: "hm-filterChip",
        "data-active": "true",
        onClick: () => {
          setPersonalTag("");
          setPaging((prev) => ({ ...prev, personal: { ...prev.personal, page: 1 } }));
        }
      }, t("personal.activeTag", { tag: personalTag }))
    );
  };
  const renderPersonalCard = (item) => {
    const statusText = savedId === item.id ? t("row.saved") : copiedId === item.id ? t("row.copied") : copyFailedId === item.id ? t("row.copyFailed") : "";
    const explained = !masterOff && item.id !== "" && explainedIds.has(item.id);
    return h(PersonalCard, {
      key: item.id,
      t,
      item,
      date: memoryDate(item),
      status: statusText,
      expanded: expandedRow === item.id,
      onToggle: () => {
        setExpandedRow((current) => current === item.id ? null : item.id);
      },
      actions: rowActions("personal", item),
      activeTag: personalTag,
      onSelectTag: selectPersonalTag,
      explained,
      onWhy: () => {
        void openWhy(item);
      }
    });
  };
  const renderPersonal = () => {
    const list = lists.personal;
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
    const visibleItems = personalRecalledOnly ? list.items.filter((item) => item.id !== "" && explainedIds.has(item.id)) : list.items;
    const filteredActive = personalTag !== "" || personalRecalledOnly;
    if (visibleItems.length === 0) {
      return h(
        "div",
        { className: "hm-empty" },
        h("span", null, searchQuery !== "" ? t("empty.search", { query: searchQuery }) : filteredActive ? t("personal.emptyFiltered") : t("empty.personal")),
        filteredActive ? h(
          "div",
          { className: "hm-row", style: { justifyContent: "center", marginTop: "6px" } },
          h(ui.Button, {
            size: "sm",
            variant: "outline",
            onClick: () => {
              setPersonalTag("");
              setPersonalRecalledOnly(false);
            }
          }, t("personal.clearFilter"))
        ) : searchQuery === "" ? h("span", { className: "hm-emptyHint" }, t("empty.hint")) : null
      );
    }
    return h(
      React2.Fragment,
      null,
      list.fallback ? h("p", { className: "hm-muted" }, t("list.fallback")) : null,
      h(
        "ul",
        { className: "hm-files" },
        visibleItems.map((item) => editing !== null && editing.id === item.id ? renderEditorRow(item) : renderPersonalCard(item))
      ),
      !personalRecalledOnly ? renderPager("personal", list) : null
    );
  };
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
  const renderPersonalBody = () => h(
    React2.Fragment,
    null,
    renderProfileCard(),
    renderPersonalToolbar(),
    renderAddComposer(),
    renderPersonalFilters(),
    renderPersonal()
  );
  const PROFILE_IDENTITY_KEYS = /* @__PURE__ */ new Set(["name", "role", "occupation", "employer", "location", "age"]);
  const profileValueChips = (value) => {
    if (Array.isArray(value)) {
      const items = value.map((v) => String(v ?? "").trim()).filter(Boolean);
      return items.length > 0 ? items : null;
    }
    const text = String(value ?? "").trim();
    if (!text) return null;
    const parts = text.split(/[,，、;；|]+/).map((p) => p.trim()).filter(Boolean);
    if (parts.length >= 2 && parts.every((p) => p.length <= 36)) return parts;
    return null;
  };
  const renderProfileCard = () => {
    const profile = profileState.data ?? null;
    if (profileState.error !== "") return null;
    const rawEntries = Object.entries(profile?.fields ?? {}).filter(([, value]) => value !== null && value !== void 0 && String(value).trim() !== "");
    if (profile === null || rawEntries.length === 0) return null;
    const identity = rawEntries.filter(([key]) => PROFILE_IDENTITY_KEYS.has(key));
    const details = rawEntries.filter(([key]) => !PROFILE_IDENTITY_KEYS.has(key));
    const COLLAPSED_LIMIT = 3;
    const hiddenCount = Math.max(0, details.length - COLLAPSED_LIMIT);
    const shownDetails = profileExpanded ? details : details.slice(0, COLLAPSED_LIMIT);
    return h(
      "section",
      { className: "hm-card hm-profileCard" },
      h(
        "div",
        { className: "hm-cardHead" },
        h("h2", { className: "hm-h2" }, t("profile.title")),
        h(
          "div",
          { className: "hm-row" },
          profile.at > 0 ? h("span", { className: "hm-muted" }, timeText(t, profile.at, Date.now())) : null,
          hiddenCount > 0 ? h(ui.Button, {
            size: "sm",
            variant: "ghost",
            onClick: () => {
              setProfileExpanded((value) => !value);
            }
          }, profileExpanded ? t("profile.collapse") : t("profile.expandAll", { n: hiddenCount })) : null
        )
      ),
      identity.length > 0 ? h(
        "div",
        { className: "hm-profileIdentity" },
        identity.map(([key, value]) => h(
          "div",
          { key, className: "hm-profileField" },
          h("span", { className: "hm-profileKey" }, profileFieldLabel(t, key)),
          h("span", { className: "hm-profileValue" }, String(value))
        ))
      ) : null,
      shownDetails.length > 0 ? h(
        "div",
        { className: "hm-profileDetails" },
        shownDetails.map(([key, value]) => {
          const chips = profileValueChips(value);
          return h(
            "div",
            { key, className: "hm-profileRow" },
            h("span", { className: "hm-profileKey" }, profileFieldLabel(t, key)),
            chips !== null ? h(
              "div",
              { className: "hm-profileChips" },
              chips.map((chip, idx) => h("span", { key: `${key}-${idx}`, className: "hm-profileChip" }, chip))
            ) : h("span", { className: "hm-profileValue" }, String(value))
          );
        })
      ) : null
    );
  };
  const profileFieldLabel = (t2, key) => {
    const labelKey = `profile.field.${key}`;
    const label = t2(labelKey);
    return label === labelKey ? key : label;
  };
  const renderWorkspaceSeg = () => h(
    "div",
    { className: "hm-workspaceSeg" },
    h(ui.SegmentedTabs, {
      items: [
        {
          value: "project",
          label: `${t("project.memories")} (${asNumber(lists.project.total)})`,
          id: "hy-memory-ws-project",
          panelId: "hy-memory-ws-panel-project"
        },
        {
          value: "session",
          label: `${t("session.memories")} (${asNumber(lists.session.total)})`,
          id: "hy-memory-ws-session",
          panelId: "hy-memory-ws-panel-session"
        }
      ],
      value: workspaceView,
      onChange: (value) => {
        setWorkspaceView(value === "session" ? "session" : "project");
      },
      label: t("workspace.viewLabel"),
      size: "sm"
    })
  );
  const renderWorkspaceBody = () => h(
    React2.Fragment,
    null,
    renderWorkspaceBar(),
    renderWorkspaceSeg(),
    workspaceView === "session" ? renderSessionBlock() : renderProjectBlock()
  );
  const renderTabBody = () => {
    if (tab === "engine") return renderEngineBody();
    if (tab === "data") return renderDataBody();
    if (tab === "about") return renderAboutBody();
    return tab === "personal" ? renderPersonalBody() : renderWorkspaceBody();
  };
  const renderBackendModeCard = () => {
    const configured = backend?.configured || "auto";
    const broker = backend?.broker ?? null;
    const modes = [
      { key: "auto", title: t("backend.mode.auto") },
      { key: "local", title: t("backend.mode.local") },
      { key: "memhub", title: t("backend.mode.memhub") }
    ];
    const currentModeLabel = modes.find((option) => option.key === configured)?.title ?? t("backend.mode.auto");
    const granted = Array.isArray(broker?.grantedTools) && broker.grantedTools.length > 0 ? broker.grantedTools.join(", ") : "";
    return h(
      "section",
      { className: "hm-card" },
      h(
        "div",
        { className: "hm-modeRow" },
        h(
          "div",
          { className: "hm-modeLeft" },
          h("h2", { className: "hm-h2" }, t("backend.title")),
          h(
            ui.Tag,
            { tone: bridgeMode ? "ok" : "neutral" },
            bridgeMode ? t("backend.active.memhub") : t("backend.active.local")
          ),
          backendSavedMode !== "" ? h("span", { className: "hm-dupeHint hm-fileStatus", role: "status" }, t("backend.switched")) : null
        ),
        h(
          "div",
          { className: "hm-modeRight" },
          h(PickerPill, {
            t,
            icon: "brain",
            align: "right",
            label: backendSavedMode === configured ? `✓ ${currentModeLabel}` : currentModeLabel,
            title: t("backend.title"),
            ariaLabel: t("backend.title"),
            emptyText: "",
            items: modes,
            selected: configured,
            onSelect: (key) => {
              if (!backendBusy && configured !== key) void changeBackendMode(key);
            }
          })
        )
      ),
      bridgeMode ? h("p", { className: "hm-muted" }, t("backend.desc.memhub")) : null,
      bridgeMode ? h(
        "div",
        { className: "hm-grid" },
        h(
          "div",
          { className: "hm-field" },
          h("span", { className: "hm-fieldLabel" }, t("bridge.broker")),
          h(
            "span",
            { className: "hm-fieldValue" },
            h(ui.StateDot, { state: broker?.ok === true ? "ok" : broker?.running === true ? "warn" : "error" }),
            broker?.ok === true ? `${t("diag.ready")}${broker?.port ? ` :${broker.port}` : ""}` : t("bridge.offline")
          )
        ),
        granted !== "" ? h(
          "div",
          { className: "hm-field" },
          h("span", { className: "hm-fieldLabel" }, t("bridge.granted")),
          h("span", { className: "hm-fieldValue hm-mono" }, granted)
        ) : null,
        h(
          "div",
          { className: "hm-field" },
          h("span", { className: "hm-fieldLabel" }, t("bridge.scope")),
          h("span", { className: "hm-fieldValue" }, t("bridge.scopeValue"))
        )
      ) : null,
      bridgeMode ? h(
        "div",
        { className: "hm-dupeRow" },
        h(ui.Button, {
          size: "sm",
          variant: "outline",
          className: "hm-btnStable",
          disabled: rechecking || backendBusy,
          onClick: () => {
            void recheckBridge();
          }
        }, rechecking ? t("bridge.rechecking") : recheckDone ? `✓ ${t("bridge.recheckedBtn")}` : t("bridge.recheck")),
        h(ui.Button, {
          size: "sm",
          variant: "ghost",
          onClick: () => {
            setBridgeCleanupOpen((value) => !value);
          }
        }, bridgeCleanupOpen ? t("common.hideDetails") : t("bridge.oldLocalToggle")),
        recheckNotice !== null ? h("span", {
          className: `hm-dupeHint${recheckNotice.ok ? "" : " hm-error"}`,
          role: "status"
        }, recheckNotice.text) : null
      ) : null,
      bridgeMode && bridgeCleanupOpen ? h(
        "div",
        { className: "hm-bridgeCleanup" },
        h("p", { className: "hm-muted" }, t("bridge.oldLocalHint")),
        h(
          "div",
          { className: "hm-dupeRow" },
          h(ui.Button, {
            size: "sm",
            variant: "outline",
            className: "hm-dangerAction",
            disabled: eraseBusy,
            onClick: () => {
              void openErase();
            }
          }, t("bridge.eraseOldLocal"))
        )
      ) : null,
      backendError !== "" ? h("p", { className: "hm-error", role: "alert" }, backendError) : null
    );
  };
  const renderInteractiveDayChart = (rows, series, selectedDay, onSelectDay, title, detailFormatter) => {
    const safeRows = Array.isArray(rows) ? rows : [];
    if (safeRows.length === 0) return null;
    const max = Math.max(1, ...safeRows.map((row) => Number(row[series] ?? 0)));
    const fallbackRow = [...safeRows].reverse().find((row) => Number(row[series] ?? 0) > 0) ?? safeRows[safeRows.length - 1];
    const activeRow = safeRows.find((row) => String(row.day ?? "") === selectedDay) ?? fallbackRow;
    const activeDay = String(activeRow?.day ?? "");
    return h(
      "div",
      { className: "hm-days" },
      h(
        "div",
        { className: "hm-daysHeadRow" },
        h("span", { className: "hm-daysHead" }, title),
        activeRow ? h("span", {
          className: "hm-daysDetail",
          title: `${activeDay}: ${Number(activeRow[series] ?? 0).toLocaleString("en-US")}`
        }, detailFormatter(activeRow)) : null
      ),
      h(
        "div",
        { className: "hm-daysBars" },
        safeRows.map((row) => {
          const value = Number(row[series] ?? 0);
          const height = Math.round(value / max * 100);
          const day = String(row.day ?? "");
          const shortDay = day.slice(5);
          const active = day === activeDay;
          return h(
            "button",
            {
              key: `${series}-${day}`,
              type: "button",
              className: "hm-daysBar",
              "data-active": active ? "true" : "false",
              "aria-pressed": active ? "true" : "false",
              "aria-label": `${day} ${detailFormatter(row)}`,
              title: `${day}: ${formatTokens(value)}`,
              onClick: () => {
                onSelectDay(day);
              }
            },
            h(
              "span",
              { className: "hm-daysTrack" },
              active && value > 0 ? h("span", { className: "hm-daysVal" }, formatTokens(value)) : null,
              h("span", { className: "hm-daysFill", style: { height: `${Math.max(value > 0 ? 8 : 2, height)}%` } })
            ),
            h("span", { className: "hm-daysLabel" }, shortDay)
          );
        })
      )
    );
  };
  const formatRecallDayDetail = (row) => {
    const day = String(row.day ?? "").slice(5);
    const tokens = formatTokens(row.tokens ?? 0);
    const turns = asNumber(row.turns);
    const items = asNumber(row.items);
    return t("usage.dayRecallDetail", { day, tokens, turns, items });
  };
  const formatWriteDayDetail = (row) => {
    const day = String(row.day ?? "").slice(5);
    const tokens = formatTokens(row.total ?? 0);
    const writes = asNumber(row.writes);
    return t("usage.dayWriteDetail", { day, tokens, writes });
  };
  const renderBridgeUsage = () => {
    const usage = status?.context ?? null;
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
    const days = Array.isArray(status?.usageDays?.days) ? status.usageDays.days : null;
    return h(
      "section",
      { className: "hm-card" },
      h(
        "div",
        { className: "hm-cardHead" },
        h("h2", { className: "hm-h2" }, t("bridge.usageTitle"))
      ),
      h(
        "div",
        { className: "hm-usageGrid" },
        row(t("usage.recalls"), String(usage?.turns ?? 0), t("usage.recallsHint")),
        row(t("usage.items"), String(usage?.totalItems ?? 0), t("usage.itemsHint")),
        row(t("usage.tokens"), formatTokens(usage?.totalTokens ?? 0), t("usage.tokensHint"), `${usage?.totalTokens ?? 0}`)
      ),
      days ? renderInteractiveDayChart(days, "tokens", selectedRecallDay, setSelectedRecallDay, t("usage.daysRecalls"), formatRecallDayDetail) : null
    );
  };
  const renderEngineBody = () => [
    renderBackendModeCard(),
    renderUsage(),
    renderEngine(),
    renderDiagnostics(),
    renderActivity()
  ];
  React2.useEffect(() => {
    if (masterOff || bridgeMode || tab !== "data") return void 0;
    void loadSnapshots();
    return void 0;
  }, [tab, masterOff, bridgeMode, refreshTick]);
  const copyDataDirPath = async () => {
    const dir = dataDirPath(status);
    if (dir === "") return;
    const ok = await copyToClipboard(dir);
    if (!ok) return;
    setDataDirCopied(true);
    if (dataDirCopyTimer.current !== null) clearTimeout(dataDirCopyTimer.current);
    dataDirCopyTimer.current = setTimeout(() => {
      dataDirCopyTimer.current = null;
      setDataDirCopied(false);
    }, COPY_FEEDBACK_MS);
  };
  const copyInlineSnapshotPath = async (itemPath) => {
    if (!itemPath) return;
    const ok = await copyToClipboard(itemPath);
    if (!ok) return;
    setSnapshotRowCopied(itemPath);
    if (snapshotRowCopyTimer.current !== null) clearTimeout(snapshotRowCopyTimer.current);
    snapshotRowCopyTimer.current = setTimeout(() => {
      snapshotRowCopyTimer.current = null;
      setSnapshotRowCopied("");
    }, COPY_FEEDBACK_MS);
  };
  const renderStorageOverviewCard = () => {
    const dir = dataDirPath(status);
    const size = dataDirSize(status);
    const counts = status?.counts ?? null;
    const personalN = asNumber(counts?.personal);
    const projectN = asNumber(counts?.project);
    const sessionN = asNumber(counts?.session);
    const totalN = personalN + projectN + sessionN;
    const emb = status?.embedding ?? {};
    const embText = emb.mode === "remote" ? `${emb.model || t("diag.remote")} (${Number(emb.dims) || 1536}d)` : `${t("diag.local")} ONNX (384d)`;
    const sdkVer = sidecar?.sdkVersion || sidecar?.targetSdkVersion || "";
    return h(
      "section",
      { className: "hm-card" },
      h(
        "div",
        { className: "hm-cardHead" },
        h("h2", { className: "hm-h2" }, t("storage.title")),
        size !== "" ? h(ui.Tag, { tone: "neutral" }, size) : null
      ),
      dir !== "" ? h(
        "div",
        { className: "hm-storagePathRow" },
        h("span", { className: "hm-storagePathText", title: dir }, dir),
        h(ui.Button, {
          size: "sm",
          variant: "ghost",
          onClick: () => {
            void copyDataDirPath();
          }
        }, dataDirCopied ? `✓ ${t("row.copied")}` : t("storage.copyDir"))
      ) : null,
      h(
        "dl",
        { className: "hm-grid" },
        h(
          "div",
          { className: "hm-field" },
          h("span", { className: "hm-fieldLabel" }, t("storage.tierBreakdown")),
          h(
            "span",
            { className: "hm-fieldValue" },
            t("storage.tierSummary", { personal: personalN, project: projectN, session: sessionN, total: totalN })
          )
        ),
        h(
          "div",
          { className: "hm-field" },
          h("span", { className: "hm-fieldLabel" }, t("storage.engineSpec")),
          h(
            "span",
            { className: "hm-fieldValue hm-mono" },
            `SQLite + Chroma · ${embText}`
          )
        ),
        sdkVer !== "" ? h(
          "div",
          { className: "hm-field" },
          h("span", { className: "hm-fieldLabel" }, t("diag.sdkVersion")),
          h("span", { className: "hm-fieldValue hm-mono" }, `hy-memory v${sdkVer}`)
        ) : null,
        status?.maintenance?.at ? h(
          "div",
          { className: "hm-field" },
          h("span", { className: "hm-fieldLabel" }, t("diag.maintenance")),
          h(
            "span",
            { className: "hm-fieldValue" },
            t("diag.maintenanceValue", {
              time: timeText(t, status.maintenance.at, now),
              n: asNumber(status.maintenance.merged)
            })
          )
        ) : null
      )
    );
  };
  const renderSnapshotCard = () => h(
    "section",
    { className: "hm-card" },
    h(
      "div",
      { className: "hm-cardHead" },
      h("h2", { className: "hm-h2" }, t("snapshot.cardTitle")),
      snapshotItems.length > 0 ? h("span", { className: "hm-meta" }, t("count.items", { n: snapshotItems.length })) : null
    ),
    h(
      "div",
      { className: "hm-dupeRow" },
      h(ui.Button, {
        size: "sm",
        variant: "outline",
        className: "hm-btnStable-wide",
        disabled: snapshotBusy !== "",
        onClick: () => {
          void exportSnapshot();
        }
      }, snapshotBusy === "export" ? t("snapshot.exporting") : snapshotSaved ? `✓ ${t("snapshot.exportedBtn")}` : t("snapshot.export")),
      h(ui.Button, {
        size: "sm",
        variant: "outline",
        disabled: snapshotBusy !== "",
        onClick: () => {
          openSnapshotModal();
        }
      }, t("snapshot.import")),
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
        }, snapshotPathCopied ? `✓ ${t("row.copied")}` : t("snapshot.copyPath")) : null
      ) : null
    ),
    snapshotLoading && snapshotItems.length === 0 ? h("p", { className: "hm-muted" }, t("common.loading")) : snapshotItems.length > 0 ? h(
      "div",
      { className: "hm-snapshotInline" },
      snapshotItems.slice(0, 5).map((item) => h(
        "div",
        { key: item.path, className: "hm-snapshotRow" },
        h(
          "div",
          { className: "hm-snapshotRowMain" },
          h("span", { className: "hm-snapshotRowName", title: item.path }, item.name || item.path),
          h(
            "span",
            { className: "hm-snapshotMeta" },
            t("snapshot.itemSummary", {
              n: asNumber(item.count),
              size: formatBytes2(asNumber(item.bytes)),
              dims: asNumber(item.embeddingDims) || "?"
            }),
            item.exportedAt ? ` · ${timeText(t, item.exportedAt, now)}` : ""
          )
        ),
        h(
          "div",
          { className: "hm-snapshotRowActions" },
          h(ui.Button, {
            size: "sm",
            variant: "ghost",
            onClick: () => {
              void copyInlineSnapshotPath(item.path);
            }
          }, snapshotRowCopied === item.path ? `✓ ${t("row.copied")}` : t("row.copy")),
          h(ui.Button, {
            size: "sm",
            variant: "outline",
            onClick: () => {
              setSnapshotPath(item.path);
              openSnapshotModal();
            }
          }, t("snapshot.restoreThis"))
        )
      ))
    ) : h(
      "p",
      { className: "hm-muted" },
      snapshotDir !== "" ? `${t("snapshot.recentEmpty")} (${snapshotDir})` : t("snapshot.recentEmpty")
    )
  );
  const renderDangerCard = () => h(
    "section",
    { className: "hm-card hm-dangerCard" },
    h(
      "div",
      { className: "hm-cardHead" },
      h("h2", { className: "hm-h2" }, t("danger.title"))
    ),
    h(
      "div",
      { className: "hm-dangerList" },
      h(
        "div",
        { className: "hm-dangerItem" },
        h(
          "div",
          { className: "hm-dangerItemText" },
          h("strong", null, t("danger.purgeTitle")),
          h("span", null, t("danger.purgeDesc"))
        ),
        h(ui.Button, {
          size: "sm",
          variant: "outline",
          className: "hm-dangerAction hm-btnStable",
          disabled: purgeBusy !== "",
          onClick: () => {
            setPurgeText("");
            setPurgeError("");
            setPurgeDone(null);
            setPurgeOpen(true);
          }
        }, purgeBusy !== "" ? t("purge.busy") : t("purge.action"))
      ),
      h(
        "div",
        { className: "hm-dangerItem" },
        h(
          "div",
          { className: "hm-dangerItemText" },
          h("strong", null, t("danger.eraseTitle")),
          h("span", null, t("danger.eraseDesc"))
        ),
        h(ui.Button, {
          size: "sm",
          variant: "outline",
          className: "hm-dangerAction hm-btnStable",
          disabled: eraseBusy,
          onClick: () => {
            void openErase();
          }
        }, t("erase.action"))
      )
    ),
    purgeHint() !== "" ? h("p", {
      className: `hm-dupeHint${purgeError !== "" ? " hm-error" : ""}`,
      role: "status"
    }, purgeHint()) : null
  );
  const renderDataBody = () => [
    renderStorageOverviewCard(),
    renderSnapshotCard(),
    renderMemhub(),
    renderDangerCard()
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
      if (typeof data?.dir === "string") setSnapshotDir(data.dir);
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
    setSnapshotSaved(false);
    setSnapshotError("");
    setSnapshotNotice("");
    setSnapshotExportedPath("");
    setSnapshotPathCopied(false);
    if (snapshotSavedTimer.current !== null) {
      clearTimeout(snapshotSavedTimer.current);
      snapshotSavedTimer.current = null;
    }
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
      setSnapshotSaved(true);
      void loadSnapshots();
      snapshotSavedTimer.current = setTimeout(() => {
        snapshotSavedTimer.current = null;
        setSnapshotSaved(false);
      }, ACTION_FEEDBACK_MS);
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
          className: "hm-btnStable",
          disabled: dupeBusy !== "",
          onClick: () => {
            void scanDuplicates();
          }
        }, dupeBusy === "scan" ? t("dupes.scanning") : t("dupes.action")),
        dupeHint() !== "" ? h("span", {
          className: `hm-dupeHint${dupeError !== "" ? " hm-error" : ""}`,
          role: "status"
        }, dupeHint()) : null
      ),
      diagOpen ? h("dl", { className: "hm-grid" }, details) : null,
      diagOpen ? h(
        "div",
        { className: "hm-diagRawActions" },
        h(ui.Button, {
          size: "sm",
          variant: "outline",
          className: "hm-btnStable-wide",
          onClick: () => {
            void copyToClipboard(JSON.stringify(status, null, 2)).then((ok) => {
              if (!ok) return;
              setDiagCopied(true);
              if (diagCopyTimer.current !== null) clearTimeout(diagCopyTimer.current);
              diagCopyTimer.current = setTimeout(() => {
                diagCopyTimer.current = null;
                setDiagCopied(false);
              }, COPY_FEEDBACK_MS);
            });
          }
        }, diagCopied ? `✓ ${t("row.copied")}` : t("diag.copyJson")),
        h(ui.Button, {
          size: "sm",
          variant: "ghost",
          onClick: () => {
            setDiagRawOpen((value) => !value);
          }
        }, diagRawOpen ? t("diag.hideRaw") : t("diag.showRaw"))
      ) : null,
      diagOpen && diagRawOpen ? h("pre", { className: "hm-pre" }, JSON.stringify(status, null, 2)) : null
    );
  };
  const renderUsageDays = () => {
    const days = status?.usageDays;
    if (!days) return null;
    return h(
      "div",
      { className: "hm-daysGrid" },
      renderInteractiveDayChart(days.days, "tokens", selectedRecallDay, setSelectedRecallDay, t("usage.daysRecalls"), formatRecallDayDetail),
      renderInteractiveDayChart(days.writes, "total", selectedWriteDay, setSelectedWriteDay, t("usage.daysWrites"), formatWriteDayDetail)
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
    const embSummary = engine.embeddingMode === "remote" ? t("engine.embeddingSummaryRemote", {
      model: engine.embeddingModel || t("diag.unknown"),
      dims: Number(engine.embeddingDims) || 1536
    }) : t("engine.embeddingSummaryLocal");
    const embeddingModes = [
      { key: "local", title: t("engine.embeddingLocal") },
      { key: "remote", title: t("engine.embeddingRemote") }
    ];
    const engineDirty = engineBaseline !== null && (engine.provider !== engineBaseline.provider || engine.model !== engineBaseline.model || String(engine.maxTokens) !== String(engineBaseline.maxTokens) || engine.outputTokenParameter !== engineBaseline.outputTokenParameter || String(engine.timeoutMs) !== String(engineBaseline.timeoutMs) || String(engine.halfLifeDays) !== String(engineBaseline.halfLifeDays) || String(engine.concurrency) !== String(engineBaseline.concurrency) || String(engine.maxPerDrain) !== String(engineBaseline.maxPerDrain) || String(engine.maxAttempts) !== String(engineBaseline.maxAttempts) || engine.disableReasoning !== false !== (engineBaseline.disableReasoning !== false) || engine.embeddingMode !== engineBaseline.embeddingMode || engine.embeddingBaseURL !== engineBaseline.embeddingBaseURL || engine.embeddingModel !== engineBaseline.embeddingModel || String(engine.embeddingDims) !== String(engineBaseline.embeddingDims) || engine.embeddingApiKey !== "");
    const hasCustomAdvanced = Number(engine.maxTokens) !== 4096 || engine.outputTokenParameter === "max_completion_tokens" || Number(engine.timeoutMs) !== 18e4 || Number(engine.halfLifeDays) !== 30 || Number(engine.concurrency) !== 2 || Number(engine.maxPerDrain) !== 8 || Number(engine.maxAttempts) !== 20;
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
      h("p", { className: "hm-muted" }, `${activeLabel} · ${embSummary}`),
      engineOpen ? h(
        "div",
        null,
        h(
          "div",
          { className: "hm-engineGrid" },
          h(
            "label",
            { className: "hm-field", title: t("engine.modelHint") },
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
                  patchEngine({ provider: "", model: "" });
                  return;
                }
                const [provider, model] = value.split("\0");
                patchEngine({ provider, model });
              }
            })
          ),
          h(
            "label",
            { className: "hm-captureToggle", title: t("engine.hint"), style: { alignSelf: "end", paddingBottom: "6px" } },
            h("input", {
              className: "hm-captureCheck",
              type: "checkbox",
              checked: engine.disableReasoning !== false,
              onChange: (event) => patchEngine({ disableReasoning: event.target.checked })
            }),
            t("engine.disableReasoning")
          )
        ),
        h(
          "div",
          { className: "hm-engineSection" },
          h(
            "div",
            { className: "hm-engineSectionHead" },
            h("strong", { className: "hm-engineSectionTitle" }, t("engine.embeddingTitle"))
          ),
          h(
            "div",
            { className: "hm-field" },
            h("span", { className: "hm-fieldLabel" }, t("engine.embeddingMode")),
            h(PickerPill, {
              t,
              icon: "brain",
              label: engine.embeddingMode === "remote" ? t("engine.embeddingRemote") : t("engine.embeddingLocal"),
              title: t("engine.embeddingMode"),
              ariaLabel: t("engine.embeddingMode"),
              emptyText: "",
              items: embeddingModes,
              selected: engine.embeddingMode === "remote" ? "remote" : "local",
              onSelect: (value) => {
                const nextMode = value === "remote" ? "remote" : "local";
                patchEngine({
                  embeddingMode: nextMode,
                  embeddingDims: nextMode === "remote" ? Number(engine.embeddingDims) === 384 ? 1536 : Number(engine.embeddingDims) || 1536 : 384
                });
              }
            })
          ),
          engine.embeddingMode === "remote" ? h(
            React2.Fragment,
            null,
            h(
              "div",
              { className: "hm-engineGrid" },
              h(
                "label",
                { className: "hm-field" },
                h("span", { className: "hm-fieldLabel" }, t("engine.embeddingBaseURL")),
                h(
                  "span",
                  { className: "hm-inputWrap" },
                  h("input", {
                    className: "hm-input",
                    type: "text",
                    value: engine.embeddingBaseURL,
                    placeholder: "https://api.openai.com/v1",
                    "aria-label": t("engine.embeddingBaseURL"),
                    onChange: (event) => patchEngine({ embeddingBaseURL: event.target.value })
                  })
                )
              ),
              h(
                "label",
                { className: "hm-field" },
                h("span", { className: "hm-fieldLabel" }, t("engine.embeddingModel")),
                h(
                  "span",
                  { className: "hm-inputWrap" },
                  h("input", {
                    className: "hm-input",
                    type: "text",
                    value: engine.embeddingModel,
                    placeholder: "text-embedding-3-small",
                    "aria-label": t("engine.embeddingModel"),
                    onChange: (event) => patchEngine({ embeddingModel: event.target.value })
                  })
                )
              ),
              h(
                "label",
                { className: "hm-field" },
                h("span", { className: "hm-fieldLabel" }, t("engine.embeddingApiKey")),
                h(
                  "span",
                  { className: "hm-inputWrap" },
                  h("input", {
                    className: "hm-input",
                    type: "password",
                    value: engine.embeddingApiKey,
                    placeholder: engine.embeddingHasApiKey ? t("engine.embeddingApiKeyKept") : "sk-...",
                    "aria-label": t("engine.embeddingApiKey"),
                    onChange: (event) => patchEngine({ embeddingApiKey: event.target.value })
                  })
                )
              ),
              h(
                "label",
                { className: "hm-field" },
                h("span", { className: "hm-fieldLabel" }, t("engine.embeddingDims")),
                h(
                  "span",
                  { className: "hm-inputWrap" },
                  h("input", {
                    className: "hm-input",
                    type: "number",
                    min: "64",
                    max: "8192",
                    step: "1",
                    value: engine.embeddingDims,
                    "aria-label": t("engine.embeddingDims"),
                    onChange: (event) => patchEngine({ embeddingDims: event.target.value })
                  })
                )
              )
            ),
            h("p", { className: "hm-muted" }, t("engine.embeddingDimsHint"))
          ) : null
        ),
        h(
          "div",
          { className: "hm-engineSection" },
          h(
            "button",
            {
              type: "button",
              className: "hm-advancedToggle",
              "aria-expanded": engineAdvancedOpen ? "true" : "false",
              onClick: () => {
                setEngineAdvancedOpen((value) => !value);
              }
            },
            h("span", null, engineAdvancedOpen ? t("engine.hideAdvanced") : t("engine.advanced")),
            hasCustomAdvanced ? h("span", { className: "hm-tabDot", "aria-hidden": "true" }) : null
          ),
          engineAdvancedOpen ? h(
            "div",
            { className: "hm-engineGrid" },
            h(
              "label",
              { className: "hm-field" },
              h("span", { className: "hm-fieldLabel" }, t("engine.maxTokens")),
              h(
                "span",
                { className: "hm-inputWrap" },
                h("input", {
                  className: "hm-input",
                  type: "number",
                  min: "256",
                  step: "256",
                  value: engine.maxTokens,
                  onChange: (event) => patchEngine({ maxTokens: event.target.value })
                })
              )
            ),
            h(
              "label",
              { className: "hm-field", title: t("engine.outputTokenHint") },
              h("span", { className: "hm-fieldLabel" }, t("engine.outputTokenParam")),
              h(
                "span",
                { className: "hm-inputWrap" },
                h(
                  "select",
                  {
                    className: "hm-input hm-inputSelect",
                    value: engine.outputTokenParameter === "max_completion_tokens" ? "max_completion_tokens" : "max_tokens",
                    onChange: (event) => patchEngine({ outputTokenParameter: event.target.value })
                  },
                  h("option", { value: "max_tokens" }, "max_tokens"),
                  h("option", { value: "max_completion_tokens" }, "max_completion_tokens")
                )
              )
            ),
            h(
              "label",
              { className: "hm-field" },
              h("span", { className: "hm-fieldLabel" }, t("engine.timeoutMs")),
              h(
                "span",
                { className: "hm-inputWrap" },
                h("input", {
                  className: "hm-input",
                  type: "number",
                  min: "1000",
                  step: "1000",
                  value: engine.timeoutMs,
                  onChange: (event) => patchEngine({ timeoutMs: event.target.value })
                })
              )
            ),
            h(
              "label",
              { className: "hm-field" },
              h("span", { className: "hm-fieldLabel" }, t("engine.halfLife")),
              h(
                "span",
                { className: "hm-inputWrap" },
                h("input", {
                  className: "hm-input",
                  type: "number",
                  min: "0",
                  step: "1",
                  value: engine.halfLifeDays,
                  onChange: (event) => patchEngine({ halfLifeDays: event.target.value })
                })
              )
            ),
            h(
              "label",
              { className: "hm-field" },
              h("span", { className: "hm-fieldLabel" }, t("engine.concurrency")),
              h(
                "span",
                { className: "hm-inputWrap" },
                h("input", {
                  className: "hm-input",
                  type: "number",
                  min: "1",
                  max: "4",
                  step: "1",
                  value: engine.concurrency,
                  onChange: (event) => patchEngine({ concurrency: event.target.value })
                })
              )
            ),
            h(
              "label",
              { className: "hm-field" },
              h("span", { className: "hm-fieldLabel" }, t("engine.maxPerDrain")),
              h(
                "span",
                { className: "hm-inputWrap" },
                h("input", {
                  className: "hm-input",
                  type: "number",
                  min: "1",
                  max: "50",
                  step: "1",
                  value: engine.maxPerDrain,
                  onChange: (event) => patchEngine({ maxPerDrain: event.target.value })
                })
              )
            ),
            h(
              "label",
              { className: "hm-field" },
              h("span", { className: "hm-fieldLabel" }, t("engine.maxAttempts")),
              h(
                "span",
                { className: "hm-inputWrap" },
                h("input", {
                  className: "hm-input",
                  type: "number",
                  min: "1",
                  max: "50",
                  step: "1",
                  value: engine.maxAttempts,
                  onChange: (event) => patchEngine({ maxAttempts: event.target.value })
                })
              )
            )
          ) : null
        ),
        h(
          "div",
          { className: "hm-row" },
          h(ui.Button, {
            size: "sm",
            variant: engineDirty ? "primary" : "outline",
            className: "hm-btnStable-wide",
            disabled: engineBusy,
            onClick: () => {
              void saveEngine();
            }
          }, engineBusy ? t("engine.saving") : engineSaved ? `✓ ${t("engine.savedBtn")}` : t("engine.save")),
          engineSaved ? h("span", { className: "hm-dupeHint hm-fileStatus", role: "status" }, t("engine.saved")) : null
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
  const issuesUrl = (() => {
    const explicit = typeof status?.package?.issuesUrl === "string" ? status.package.issuesUrl.trim() : "";
    if (explicit !== "") return explicit;
    return repoUrl !== "" ? `${repoUrl}/issues` : "";
  })();
  const newIssueUrl = issuesUrl !== "" ? `${issuesUrl.replace(/\/$/, "")}/new` : "";
  const homepageUrl = (() => {
    const explicit = typeof status?.package?.homepage === "string" ? status.package.homepage.trim() : "";
    if (explicit !== "") return explicit;
    return repoUrl !== "" ? `${repoUrl}#readme` : "";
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
  const renderAboutBody = () => {
    const pkgVersion = typeof status?.package?.version === "string" && status.package.version !== "" ? `v${status.package.version}` : t("diag.unknown");
    const sdkVer = sidecar?.sdkVersion || sidecar?.targetSdkVersion || "";
    const changelog = asArray(status?.package?.changelog);
    const remoteUpdate = updateResult?.behind === true ? updateResult : autoUpdate?.behind === true ? autoUpdate : null;
    const remoteNotes = typeof remoteUpdate?.notes === "string" ? remoteUpdate.notes.trim() : "";
    const versionCard = h(
      "section",
      { key: "about-version", className: "hm-card" },
      h(
        "div",
        { className: "hm-cardHead" },
        h("h2", { className: "hm-h2" }, t("about.versionTitle")),
        h(ui.Tag, { tone: "neutral" }, pkgVersion)
      ),
      h(
        "dl",
        { className: "hm-grid" },
        h(
          "div",
          { className: "hm-field" },
          h("span", { className: "hm-fieldLabel" }, t("about.pluginVersion")),
          h("span", { className: "hm-fieldValue hm-mono" }, `${status?.package?.name || "dsh-hy-memory"} ${pkgVersion}`)
        ),
        h(
          "div",
          { className: "hm-field" },
          h("span", { className: "hm-fieldLabel" }, t("about.sdkVersion")),
          h("span", { className: "hm-fieldValue hm-mono" }, sdkVer !== "" ? `hy-memory v${sdkVer}` : t("diag.unknown"))
        ),
        h(
          "div",
          { className: "hm-field" },
          h("span", { className: "hm-fieldLabel" }, t("about.runningMode")),
          h("span", { className: "hm-fieldValue" }, bridgeMode ? t("backend.active.memhub") : t("backend.active.local"))
        )
      ),
      renderAutoNotice(),
      h(
        "div",
        { className: "hm-dupeRow" },
        h(ui.Button, {
          size: "sm",
          variant: "outline",
          className: "hm-btnStable",
          disabled: checking || installing,
          onClick: () => {
            void checkUpdate();
          }
        }, checking ? t("update.checking") : t("update.check")),
        updateResult?.behind === true && !installResult ? h(ui.Button, {
          size: "sm",
          variant: "primary",
          disabled: installing || checking,
          onClick: () => {
            void installUpdate();
          }
        }, installing ? t("update.installing") : t("update.install", { version: updateResult?.latest ?? "" })) : null,
        renderUpdateResult(),
        installResult?.error ? h("span", { className: "hm-footerResult hm-error", title: installResult.error }, t("update.installFailed")) : installResult ? h("span", { className: "hm-footerResult hm-fileStatus" }, `✓ ${t("update.installed", { version: installResult.version })}`) : null
      ),
      remoteNotes !== "" ? h(
        "div",
        { className: "hm-remoteNotes" },
        h("span", { className: "hm-remoteNotesTitle" }, t("about.remoteNotesTitle", { version: remoteUpdate.latest })),
        h("pre", { className: "hm-remoteNotesBody" }, remoteNotes)
      ) : null
    );
    const changelogCard = h(
      "section",
      { key: "about-changelog", className: "hm-card" },
      h(
        "div",
        { className: "hm-cardHead" },
        h("h2", { className: "hm-h2" }, t("about.changelogTitle"))
      ),
      changelog.length === 0 ? h("p", { className: "hm-muted" }, t("about.changelogEmpty")) : h(
        "div",
        { className: "hm-aboutReleases" },
        changelog.map((release, index) => {
          const ver = String(release?.version ?? "");
          const sections = asArray(release?.sections);
          return h(
            "details",
            {
              key: `${ver}-${index}`,
              className: "hm-release",
              open: index === 0 ? true : void 0
            },
            h(
              "summary",
              { className: "hm-releaseHead" },
              h("span", { className: "hm-releaseVer" }, `v${ver}`),
              index === 0 ? h(ui.Tag, { tone: "info" }, t("about.latestBadge")) : null,
              release?.date ? h("span", { className: "hm-meta" }, String(release.date)) : null,
              release?.summary ? h("span", { className: "hm-releaseSummary" }, String(release.summary)) : null
            ),
            h(
              "div",
              { className: "hm-releaseBody" },
              release?.summary ? h("p", { className: "hm-muted" }, String(release.summary)) : null,
              sections.map((section, sIdx) => h(
                "div",
                { key: `${ver}-s-${sIdx}` },
                section?.title ? h("p", { className: "hm-releaseSectionTitle" }, String(section.title)) : null,
                h(
                  "ul",
                  { className: "hm-releaseList" },
                  asArray(section?.items).map((entry, iIdx) => {
                    const lead = typeof entry === "string" ? "" : String(entry?.lead ?? "");
                    const body = typeof entry === "string" ? entry : String(entry?.body ?? "");
                    return h(
                      "li",
                      { key: `${ver}-${sIdx}-${iIdx}` },
                      lead !== "" ? h("strong", null, body !== "" ? `${lead}：` : lead) : null,
                      body
                    );
                  })
                )
              ))
            )
          );
        })
      )
    );
    const guideItems = [
      { key: "recall", icon: "sparkles", title: t("about.how.recallTitle"), desc: t("about.how.recallDesc") },
      { key: "capture", icon: "layers", title: t("about.how.captureTitle"), desc: t("about.how.captureDesc") },
      { key: "engine", icon: "sliders", title: t("about.how.engineTitle"), desc: t("about.how.engineDesc") },
      { key: "data", icon: "database", title: t("about.how.dataTitle"), desc: t("about.how.dataDesc") }
    ];
    const guideCard = h(
      "section",
      { key: "about-guide", className: "hm-card" },
      h(
        "div",
        { className: "hm-cardHead" },
        h("h2", { className: "hm-h2" }, t("about.guideTitle"))
      ),
      h("p", { className: "hm-muted" }, t("about.whatDesc")),
      h(
        "div",
        { className: "hm-guideList" },
        guideItems.map((entry) => h(
          "div",
          { key: entry.key, className: "hm-guideItem" },
          h(
            "div",
            { className: "hm-guideHead" },
            h("span", { className: "hm-guideIcon", "aria-hidden": "true" }, h(Icon, { name: entry.icon, size: 14 })),
            h("strong", null, entry.title)
          ),
          h("p", null, entry.desc)
        ))
      )
    );
    const linksCard = h(
      "section",
      { key: "about-links", className: "hm-card" },
      h(
        "div",
        { className: "hm-cardHead" },
        h("h2", { className: "hm-h2" }, t("about.linksTitle"))
      ),
      h(
        "div",
        { className: "hm-aboutLinks" },
        repoUrl !== "" ? h("a", {
          className: "hm-aboutLinkBtn",
          href: repoUrl,
          target: "_blank",
          rel: "noopener noreferrer",
          "aria-label": t("update.repo"),
          title: repoUrl
        }, h(GitHubMark, { size: 15 }), t("about.repoLink")) : null,
        newIssueUrl !== "" ? h("a", {
          className: "hm-aboutLinkBtn",
          href: newIssueUrl,
          target: "_blank",
          rel: "noopener noreferrer"
        }, t("about.newIssue")) : null
      )
    );
    return [versionCard, changelogCard, guideCard, linksCard];
  };
  if (masterOff) {
    return h(
      "section",
      { className: "hm-panel", "aria-label": t("section.title") },
      panelStyles(),
      renderHeader()
    );
  }
  if (bridgeMode) {
    return h(
      "section",
      { className: "hm-panel", "aria-label": t("section.title") },
      panelStyles(),
      renderHeader(),
      renderSidecarBanner(),
      renderBridgeTabs(),
      h(
        "div",
        {
          role: "tabpanel",
          id: `hy-memory-panel-${bridgeTab}`,
          "aria-labelledby": `hy-memory-tab-${bridgeTab}`,
          className: "hm-panelBody"
        },
        bridgeTab === "about" ? renderAboutBody() : [renderBackendModeCard(), renderBridgeUsage()]
      ),
      bridgeTab === "about" ? null : renderActivity(),
      renderEraseModal()
    );
  }
  const renderUndoBar = () => {
    if (pendingDelete === null && undoError === "") return null;
    return h(
      "div",
      { className: "hm-undoBar", role: "status" },
      h(
        "span",
        { className: `hm-undoText${undoError !== "" ? " hm-error" : ""}` },
        undoError !== "" ? undoError : t("row.deletedUndoHint")
      ),
      pendingDelete !== null ? h(ui.Button, {
        size: "sm",
        variant: "primary",
        onClick: undoPendingDelete
      }, t("row.undo")) : h(ui.Button, {
        size: "sm",
        variant: "ghost",
        onClick: () => {
          setUndoError("");
        }
      }, t("common.close"))
    );
  };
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
    renderUndoBar(),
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
var COPY_FEEDBACK_MS2 = 2e3;
var RECALL_POLL_MS = 12e3;
function isImeComposing2(event) {
  return event?.isComposing === true || event?.nativeEvent?.isComposing === true || event?.keyCode === 229;
}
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
function tierBadgeLabel(t, tier) {
  if (tier === "personal") return t("tabs.personal");
  if (tier === "project") return t("tabs.project");
  if (tier === "session") return t("tabs.session");
  if (tier === "memhub") return "MemHub";
  return tier || "";
}
function layerLabel(t, layer) {
  if (!layer || layer === "l2_fact" || layer === "core") return "";
  const key = `personal.layer.${layer}`;
  const value = t(key);
  return value === key ? layer : value;
}
function SessionMemoryView(props) {
  const t = typeof props.t === "function" ? props.t : typeof props.translate === "function" ? props.translate : (key) => key;
  const sessionId = typeof props.sessionId === "string" ? props.sessionId : "";
  useLocaleSubscription(props);
  const [status, setStatus] = React3.useState(null);
  const [statusError, setStatusError] = React3.useState("");
  const [sessionList, setSessionList] = React3.useState(headList);
  const [projectList, setProjectList] = React3.useState(headList);
  const [narratives, setNarratives] = React3.useState([]);
  const [latestRecall, setLatestRecall] = React3.useState(null);
  const [rawRecallOpen, setRawRecallOpen] = React3.useState(false);
  const [activeTab, setActiveTab] = React3.useState("session");
  const [projectFilter, setProjectFilter] = React3.useState("");
  const [expandedId, setExpandedId] = React3.useState("");
  const [copiedId, setCopiedId] = React3.useState("");
  const [sessionCopied, setSessionCopied] = React3.useState(false);
  const [disabledProjects, setDisabledProjects] = React3.useState(null);
  const [captureBusy, setCaptureBusy] = React3.useState(false);
  const [captureSaved, setCaptureSaved] = React3.useState(false);
  const [tick, setTick] = React3.useState(0);
  const [refreshing, setRefreshing] = React3.useState(false);
  const [refreshDone, setRefreshDone] = React3.useState(false);
  const refreshDoneTimer = React3.useRef(null);
  const copyTimer = React3.useRef(null);
  const sessionCopyTimer = React3.useRef(null);
  const captureSavedTimer = React3.useRef(null);
  const now = Date.now();
  React3.useEffect(() => () => {
    if (refreshDoneTimer.current !== null) clearTimeout(refreshDoneTimer.current);
    if (copyTimer.current !== null) clearTimeout(copyTimer.current);
    if (sessionCopyTimer.current !== null) clearTimeout(sessionCopyTimer.current);
    if (captureSavedTimer.current !== null) clearTimeout(captureSavedTimer.current);
  }, []);
  React3.useEffect(() => {
    let cancelled = false;
    api.loadSettings().then((settings) => {
      if (cancelled) return;
      setDisabledProjects(asArray(settings?.permissions?.disabledCaptureProjects).filter((key) => typeof key === "string" && key !== ""));
    }).catch(() => {
      if (!cancelled) setDisabledProjects([]);
    });
    return () => {
      cancelled = true;
    };
  }, []);
  const readLatestRecall = React3.useCallback(async () => {
    try {
      const data = await api.injected(sessionId !== "" ? { sessionId } : {});
      return data?.found === true ? data : null;
    } catch {
      return null;
    }
  }, [sessionId]);
  React3.useEffect(() => {
    let cancelled = false;
    const manual = tick > 0;
    if (manual) {
      setRefreshing(true);
      setRefreshDone(false);
      if (refreshDoneTimer.current !== null) {
        clearTimeout(refreshDoneTimer.current);
        refreshDoneTimer.current = null;
      }
    }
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
        if (manual) setRefreshing(false);
        return;
      }
      if (cancelled) return;
      setStatus(current ?? null);
      const recallPromise = readLatestRecall();
      if (current?.backend?.active === "memhub") {
        const recall = await recallPromise;
        if (cancelled) return;
        setLatestRecall(recall);
        setNarratives([]);
        setSessionList({ loading: false, error: "", items: [], total: 0 });
        setProjectList({ loading: false, error: "", items: [], total: 0 });
        if (manual) {
          setRefreshing(false);
          setRefreshDone(true);
          refreshDoneTimer.current = setTimeout(() => {
            refreshDoneTimer.current = null;
            setRefreshDone(false);
          }, 1800);
        }
        return;
      }
      const projectKey2 = current?.project?.key ?? "";
      const results = await Promise.allSettled([
        sessionId === "" ? Promise.reject(new Error(t("session.noSession"))) : api.list({ tier: "session", sessionId, limit: 100 }),
        api.list({ tier: "project", ...projectKey2 === "" ? {} : { projectKey: projectKey2 }, limit: 100 }),
        api.narratives(),
        recallPromise
      ]);
      if (cancelled) return;
      setSessionList(settledList(results[0]));
      setProjectList(settledList(results[1]));
      if (results[2].status === "fulfilled") {
        setNarratives(asArray(results[2].value?.items));
      } else {
        setNarratives([]);
      }
      if (results[3].status === "fulfilled") {
        setLatestRecall(results[3].value);
      }
      if (manual) {
        setRefreshing(false);
        setRefreshDone(true);
        refreshDoneTimer.current = setTimeout(() => {
          refreshDoneTimer.current = null;
          setRefreshDone(false);
        }, 1800);
      }
    };
    void run();
    return () => {
      cancelled = true;
    };
  }, [sessionId, tick, readLatestRecall]);
  React3.useEffect(() => {
    const timer = setInterval(() => {
      void readLatestRecall().then((data) => {
        if (data !== null) setLatestRecall(data);
      });
    }, RECALL_POLL_MS);
    return () => {
      clearInterval(timer);
    };
  }, [readLatestRecall]);
  const bridgeMode = status?.backend?.active === "memhub";
  const broker = status?.backend?.broker ?? null;
  const projectKey = typeof status?.project?.key === "string" ? status.project.key : "";
  const projectTitle = typeof status?.project?.title === "string" && status.project.title !== "" ? status.project.title : projectKey !== "" ? shortId(projectKey) : t("session.tabTitle");
  const projectPath = typeof status?.project?.path === "string" ? status.project.path : "";
  const modelName = status?.model?.model || status?.model?.dshDefault?.model || "";
  const captureDisabled = projectKey !== "" && Array.isArray(disabledProjects) && disabledProjects.includes(projectKey);
  const toggleProjectCapture = async () => {
    if (captureBusy || projectKey === "" || disabledProjects === null) return;
    const nextDisabled = !captureDisabled;
    const updated = nextDisabled ? disabledProjects.includes(projectKey) ? disabledProjects : [...disabledProjects, projectKey] : disabledProjects.filter((key) => key !== projectKey);
    setCaptureBusy(true);
    setCaptureSaved(false);
    if (captureSavedTimer.current !== null) {
      clearTimeout(captureSavedTimer.current);
      captureSavedTimer.current = null;
    }
    try {
      const data = await api.setSettings({ permissions: { disabledCaptureProjects: updated } });
      const saved = data?.settings?.permissions?.disabledCaptureProjects;
      setDisabledProjects(Array.isArray(saved) ? saved.filter((key) => typeof key === "string" && key !== "") : updated);
      setCaptureSaved(true);
      captureSavedTimer.current = setTimeout(() => {
        captureSavedTimer.current = null;
        setCaptureSaved(false);
      }, COPY_FEEDBACK_MS2);
    } catch {
    } finally {
      setCaptureBusy(false);
    }
  };
  const copySessionId = async () => {
    if (sessionId === "") return;
    const ok = await copyToClipboard(sessionId);
    if (!ok) return;
    setSessionCopied(true);
    if (sessionCopyTimer.current !== null) clearTimeout(sessionCopyTimer.current);
    sessionCopyTimer.current = setTimeout(() => {
      sessionCopyTimer.current = null;
      setSessionCopied(false);
    }, COPY_FEEDBACK_MS2);
  };
  const copyMemory = async (item) => {
    const ok = await copyToClipboard(item.content);
    if (!ok) return;
    setCopiedId(item.id);
    if (copyTimer.current !== null) clearTimeout(copyTimer.current);
    copyTimer.current = setTimeout(() => {
      copyTimer.current = null;
      setCopiedId("");
    }, COPY_FEEDBACK_MS2);
  };
  const renderHeader = () => {
    const stateDotVal = bridgeMode ? broker?.ok === true ? "done" : broker?.running === true ? "warning" : "error" : dotState(status?.sidecar?.state);
    const stateText = bridgeMode ? broker?.ok === true ? `${t("backend.active.memhub")}${broker?.port ? ` :${broker.port}` : ""}` : `${t("backend.active.memhub")} · ${t("bridge.offline")}` : stateLabel(t, status?.sidecar?.state);
    return h(
      "header",
      { className: "hm-sideHeader" },
      h(
        "div",
        { className: "hm-sideTopRow" },
        h(
          "div",
          { className: "hm-sideTitleGroup" },
          h(PluginMark, { size: 17 }),
          h("h2", { className: "hm-sideProject", title: projectPath || projectTitle }, projectTitle)
        ),
        h("button", {
          type: "button",
          className: `hm-iconButton${refreshDone ? " hm-iconButton-done" : ""}${refreshing ? " hm-iconButton-spin" : ""}`,
          "aria-label": t("common.refresh"),
          "aria-busy": refreshing ? "true" : void 0,
          title: refreshDone ? `✓ ${t("common.refreshed")}` : t("common.refresh"),
          disabled: refreshing,
          onClick: () => {
            setTick((value) => value + 1);
          }
        }, h(Icon, { name: refreshDone ? "check" : "refresh", size: 14 }))
      ),
      h(
        "div",
        { className: "hm-sideBadges" },
        h(
          "span",
          { className: "hm-counts" },
          h(ui.StateDot, { state: stateDotVal }),
          h("span", null, stateText),
          !bridgeMode && modelName !== "" ? h(
            React3.Fragment,
            null,
            h("span", { className: "hm-headerSep", "aria-hidden": "true" }, "·"),
            h("span", { className: "hm-mono" }, modelName)
          ) : null
        ),
        sessionId !== "" ? h(
          "button",
          {
            type: "button",
            className: "hm-sideChip",
            title: t("sidebar.copySession", { id: sessionId }),
            onClick: () => {
              void copySessionId();
            }
          },
          h(Icon, { name: "hash", size: 11 }),
          h("span", { className: "hm-sideChipMono" }, sessionCopied ? `✓ ${t("row.copied")}` : sessionId)
        ) : null,
        !bridgeMode && projectKey !== "" && disabledProjects !== null ? h(
          "button",
          {
            type: "button",
            className: "hm-sideChip",
            "data-state": captureDisabled ? "paused" : "active",
            disabled: captureBusy,
            title: t("capture.disabledHint"),
            onClick: () => {
              void toggleProjectCapture();
            }
          },
          captureSaved ? `✓ ${captureDisabled ? t("sidebar.capturePaused") : t("sidebar.captureActive")}` : captureDisabled ? t("sidebar.capturePaused") : t("sidebar.captureActive")
        ) : null
      )
    );
  };
  const renderLatestRecall = () => {
    if (latestRecall === null || latestRecall.found !== true) return null;
    const items = asArray(latestRecall.items);
    const rawText = typeof latestRecall.text === "string" ? latestRecall.text.trim() : "";
    if (items.length === 0 && rawText === "") return null;
    const tokens = asNumber(latestRecall.tokens);
    const usageItems = asArray(latestRecall.usage?.items);
    const usageSignalFor = (id) => {
      const hit = usageItems.find((entry) => entry?.id === id);
      return hit?.signal ?? latestRecall.usage?.signal ?? "";
    };
    return h(
      "section",
      { className: "hm-sideRecallCard", "aria-label": t("sidebar.latestRecall") },
      h(
        "div",
        { className: "hm-cardHead" },
        h(
          "div",
          { className: "hm-counts" },
          h(Icon, { name: "sparkles", size: 13 }),
          h("strong", { className: "hm-h2" }, t("sidebar.latestRecall")),
          h("span", { className: "hm-meta" }, t("sidebar.recallSummary", {
            n: items.length,
            tokens: formatTokens(tokens)
          })),
          latestRecall.at ? h("span", { className: "hm-meta" }, `· ${timeText(t, latestRecall.at, now)}`) : null
        ),
        rawText !== "" ? h(ui.Button, {
          size: "sm",
          variant: "ghost",
          onClick: () => {
            setRawRecallOpen((value) => !value);
          }
        }, rawRecallOpen ? t("common.hideDetails") : t("sidebar.rawRecall")) : null
      ),
      latestRecall.query ? h("p", { className: "hm-muted", title: latestRecall.query }, t("sidebar.recallQuery", { query: latestRecall.query })) : null,
      items.length > 0 ? h(
        "ul",
        { className: "hm-sideRecallList" },
        items.slice(0, 6).map((item, idx) => {
          const tierTag = tierBadgeLabel(t, item.tier);
          const used = usageSignalFor(item.id) === "likely_used";
          return h(
            "li",
            { key: `${item.id || idx}-${idx}`, className: "hm-sideRecallItem" },
            h(
              "div",
              { className: "hm-sideRecallMeta" },
              tierTag !== "" ? h(ui.Tag, { tone: "neutral" }, tierTag) : null,
              typeof item.score === "number" ? h("span", null, item.score.toFixed(2)) : null,
              used ? h(ui.Tag, { tone: "success" }, t("sidebar.usedBadge")) : null
            ),
            item.preview ? h("p", { className: "hm-sideRecallPreview" }, item.preview) : null
          );
        })
      ) : null,
      rawRecallOpen && rawText !== "" ? h("pre", { className: "hm-pre hm-injectedText" }, rawText) : null
    );
  };
  const renderSessionNarratives = () => {
    const matched = sessionId !== "" ? narratives.filter((entry) => entry.sessionId === sessionId) : [];
    if (matched.length === 0) return null;
    return h(
      "div",
      { className: "hm-narratives" },
      matched.slice(0, 2).map((item) => h(
        "details",
        { key: item.id, className: "hm-narrative" },
        h(
          "summary",
          { className: "hm-narrativeHead" },
          h(Icon, { name: "layers", size: 13 }),
          h("span", null, t("narrative.title")),
          item.at ? h("span", { className: "hm-narrativeTime" }, timeText(t, item.at, now)) : null
        ),
        h("p", { className: "hm-narrativeText" }, item.text)
      ))
    );
  };
  const renderRows = (list, emptyKey, itemsOverride) => {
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
    const items = itemsOverride ?? list.items;
    if (items.length === 0) {
      return h("div", { className: "hm-empty" }, t(emptyKey));
    }
    return h("ul", { className: "hm-files" }, items.map((item) => {
      const expanded = expandedId === item.id;
      const badge = layerLabel(t, item.layer);
      return h(
        "li",
        {
          key: item.id,
          className: `hm-pCard${expanded ? " hm-pCard-open" : ""}`
        },
        h(
          "div",
          {
            className: "hm-pCardMain",
            role: "button",
            tabIndex: 0,
            "aria-expanded": expanded ? "true" : "false",
            "aria-label": t("row.expand"),
            onClick: () => {
              setExpandedId((prev) => prev === item.id ? "" : item.id);
            },
            onKeyDown: (event) => {
              if (isImeComposing2(event)) return;
              if (event.key !== "Enter" && event.key !== " ") return;
              event.preventDefault();
              setExpandedId((prev) => prev === item.id ? "" : item.id);
            }
          },
          h(
            "p",
            { className: `hm-pCardText${expanded ? "" : " hm-pCardText-clamp"}` },
            item.content === "" ? t("row.noContent") : item.content
          )
        ),
        h(
          "div",
          { className: "hm-sideRowFoot" },
          h(
            "div",
            { className: "hm-meta" },
            badge !== "" ? h("span", { className: "hm-pLayerTag" }, badge) : null,
            item.updatedAt ? h("span", null, timeText(t, item.updatedAt, now)) : null
          ),
          h("button", {
            type: "button",
            className: "hm-sideCopyBtn",
            onClick: () => {
              void copyMemory(item);
            }
          }, copiedId === item.id ? `✓ ${t("row.copied")}` : t("row.copy"))
        )
      );
    }));
  };
  const filteredProjectItems = projectFilter.trim() === "" ? projectList.items : filterItems(projectList.items, projectFilter);
  return h(
    "section",
    { className: "hm-panel hm-sessionPanel", "aria-label": t("session.tabTitle") },
    panelStyles(),
    renderHeader(),
    statusError !== "" ? h(
      "div",
      { className: "hm-empty", role: "alert" },
      h("p", { className: "hm-error" }, t("session.error", { message: statusError }))
    ) : null,
    renderLatestRecall(),
    bridgeMode ? h(
      "section",
      { className: "hm-card" },
      h(
        "div",
        { className: "hm-cardHead" },
        h("h2", { className: "hm-h2" }, t("backend.active.memhub")),
        h(
          "span",
          { className: "hm-counts" },
          h(ui.StateDot, { state: broker?.ok === true ? "done" : broker?.running === true ? "warning" : "error" }),
          h("span", null, broker?.ok === true ? t("diag.ready") : t("bridge.offline"))
        )
      ),
      h("p", { className: "hm-muted" }, t("bridge.sessionBody"))
    ) : [
      h(
        "div",
        { key: "seg", className: "hm-workspaceSeg" },
        h(ui.SegmentedTabs, {
          items: [
            {
              value: "session",
              label: sessionList.loading ? t("sidebar.tabSession") : `${t("sidebar.tabSession")} (${sessionList.total})`,
              id: "hy-memory-side-session",
              panelId: "hy-memory-side-panel-session"
            },
            {
              value: "project",
              label: projectList.loading ? t("sidebar.tabProject") : `${t("sidebar.tabProject")} (${projectList.total})`,
              id: "hy-memory-side-project",
              panelId: "hy-memory-side-panel-project"
            }
          ],
          value: activeTab,
          onChange: (value) => {
            setActiveTab(value === "project" ? "project" : "session");
          },
          label: t("sidebar.tabsLabel"),
          size: "sm"
        })
      ),
      activeTab === "session" ? h(
        "div",
        { key: "sess-body", className: "hm-block" },
        renderSessionNarratives(),
        sessionId === "" ? h("div", { className: "hm-empty" }, t("session.noSession")) : renderRows(sessionList, "session.empty")
      ) : h(
        "div",
        { key: "proj-body", className: "hm-block" },
        h(
          "label",
          { className: "hm-sideFilter" },
          h(Icon, { name: "search", size: 13 }),
          h("input", {
            type: "search",
            className: "hm-searchInput",
            value: projectFilter,
            placeholder: t("sidebar.filterProject"),
            "aria-label": t("sidebar.filterProject"),
            onChange: (event) => {
              setProjectFilter(event.target.value);
            },
            onKeyDown: (event) => {
              if (isImeComposing2(event)) return;
              if (event.key === "Escape" && projectFilter !== "") setProjectFilter("");
            }
          })
        ),
        renderRows(projectList, projectFilter.trim() !== "" ? "sidebar.filterEmpty" : "session.emptyProject", filteredProjectItems)
      )
    ]
  );
}

// client-src/tool-views.js
var React4 = __toESM(require("react"), 1);
var MEMORY_TOOL_NAMES = Object.freeze([
  "memory_search",
  "memory_add",
  "memory_list",
  "memory_update",
  "memory_delete",
  "memory_stats",
  "memory_forget"
]);
function safeJsonParse(raw) {
  if (typeof raw !== "string" || raw.trim() === "") return null;
  try {
    return JSON.parse(raw);
  } catch {
    return null;
  }
}
function extractCallArgs(block) {
  if (!block || typeof block !== "object") return {};
  const callObj = "kind" in block ? block.call : block;
  if (callObj?.args && typeof callObj.args === "object" && !Array.isArray(callObj.args)) {
    return callObj.args;
  }
  const parsed = safeJsonParse(callObj?.argsRaw);
  if (parsed && typeof parsed === "object" && !Array.isArray(parsed)) return parsed;
  if (block.args && typeof block.args === "object" && !Array.isArray(block.args)) {
    return block.args;
  }
  return {};
}
function extractResultText(block) {
  if (!block || typeof block !== "object" || !("kind" in block)) return "";
  const parts = asArray(block.content);
  const texts = [];
  for (const part of parts) {
    if (part?.type === "text" && typeof part.text === "string") texts.push(part.text);
  }
  return texts.join("\n").trim();
}
function extractResultData(block) {
  const rawText = extractResultText(block);
  if (rawText === "") return { rawText: "", data: null };
  const parsed = safeJsonParse(rawText);
  if (parsed !== null && typeof parsed === "object") {
    const inner = "data" in parsed && parsed.data && typeof parsed.data === "object" ? parsed.data : parsed;
    return { rawText, data: inner };
  }
  return { rawText, data: null };
}
function clipText(value, max = 64) {
  const text = String(value ?? "").replace(/\s+/g, " ").trim();
  if (text.length <= max) return text;
  return `${text.slice(0, max - 1)}…`;
}
function tierName(t, tier) {
  if (tier === "personal") return t("tabs.personal");
  if (tier === "project") return t("tabs.project");
  if (tier === "session") return t("tabs.session");
  return "";
}
function summarizeTierBreakdown(t, items) {
  const counts = { personal: 0, project: 0, session: 0 };
  for (const item of items) {
    const tier = item?.tier;
    if (tier === "personal" || tier === "project" || tier === "session") counts[tier] += 1;
  }
  const parts = [];
  if (counts.personal > 0) parts.push(`${t("tabs.personal")} ${counts.personal}`);
  if (counts.project > 0) parts.push(`${t("tabs.project")} ${counts.project}`);
  if (counts.session > 0) parts.push(`${t("tabs.session")} ${counts.session}`);
  return parts.join(" · ");
}
function buildModel(t, toolName, phase, block) {
  const done = Boolean(block && typeof block === "object" && "kind" in block);
  const stopped = done && block.meta?.stopped === true;
  const isError = done && block.isError === true;
  const args = extractCallArgs(block);
  const { rawText, data } = done ? extractResultData(block) : { rawText: "", data: null };
  const state = isError ? "error" : stopped ? "warning" : done ? "done" : "ongoing";
  if (toolName === "memory_search") {
    const query = typeof args.query === "string" ? args.query.trim() : "";
    const items = asArray(data?.items ?? data?.results);
    const breakdown = summarizeTierBreakdown(t, items);
    const title = t("tool.search.title");
    const detail = query !== "" ? `「${clipText(query, 44)}」` : "";
    const badge = !done ? t("tool.state.running") : isError ? t("tool.state.failed") : items.length === 0 ? t("tool.search.empty") : breakdown !== "" ? t("tool.search.hitsBreakdown", { n: items.length, breakdown }) : t("tool.search.hits", { n: items.length });
    return { title, detail, badge, state, items, rawText, textBody: "", isError };
  }
  if (toolName === "memory_add") {
    const tier = typeof data?.tier === "string" ? data.tier : typeof args.tier === "string" ? args.tier : "";
    const content = typeof args.content === "string" ? args.content : typeof data?.content === "string" ? data.content : "";
    const label = tierName(t, tier);
    const title = label !== "" ? t("tool.add.titleTier", { tier: label }) : t("tool.add.title");
    const detail = clipText(content, 56);
    const badge = !done ? t("tool.state.writing") : isError ? t("tool.state.failed") : t("tool.add.done");
    return { title, detail, badge, state, items: [], rawText, textBody: content, tags: asArray(args.tags), isError };
  }
  if (toolName === "memory_list") {
    const tier = typeof args.tier === "string" ? args.tier : "";
    const items = asArray(data?.items);
    const total = asNumber(data?.total, items.length);
    const label = tierName(t, tier);
    const title = label !== "" ? t("tool.list.titleTier", { tier: label }) : t("tool.list.title");
    const badge = !done ? t("tool.state.running") : isError ? t("tool.state.failed") : t("counts.total", { n: total });
    return { title, detail: "", badge, state, items, rawText, textBody: "", isError };
  }
  if (toolName === "memory_update") {
    const content = typeof args.content === "string" ? args.content : "";
    const title = t("tool.update.title");
    const detail = clipText(content, 56);
    const badge = !done ? t("tool.state.writing") : isError ? t("tool.state.failed") : t("tool.update.done");
    return { title, detail, badge, state, items: [], rawText, textBody: content, isError };
  }
  if (toolName === "memory_delete") {
    const tier = typeof args.tier === "string" ? args.tier : "";
    const label = tierName(t, tier);
    const title = label !== "" ? t("tool.delete.titleTier", { tier: label }) : t("tool.delete.title");
    const detail = typeof args.id === "string" ? clipText(args.id, 32) : "";
    const badge = !done ? t("tool.state.running") : isError ? t("tool.state.failed") : t("tool.delete.done");
    return { title, detail, badge, state, items: [], rawText, textBody: "", isError };
  }
  if (toolName === "memory_forget") {
    const title = t("tool.forget.title");
    const detail = typeof args.id === "string" ? clipText(args.id, 32) : "";
    const badge = !done ? t("tool.state.running") : isError ? t("tool.state.failed") : t("tool.forget.done");
    return { title, detail, badge, state, items: [], rawText, textBody: "", isError };
  }
  if (toolName === "memory_stats") {
    const counts = data?.counts ?? data ?? {};
    const personal = asNumber(counts.personal);
    const project = asNumber(counts.project);
    const session = asNumber(counts.session);
    const title = t("tool.stats.title");
    const detail = done && !isError ? `${t("tabs.personal")} ${personal} · ${t("tabs.project")} ${project} · ${t("tabs.session")} ${session}` : "";
    const badge = !done ? t("tool.state.running") : isError ? t("tool.state.failed") : t("counts.total", { n: personal + project + session });
    return { title, detail, badge, state, items: [], rawText, textBody: "", isError };
  }
  return {
    title: toolName,
    detail: "",
    badge: !done ? t("tool.state.running") : isError ? t("tool.state.failed") : "",
    state,
    items: [],
    rawText,
    textBody: "",
    isError
  };
}
function MemoryToolCard(props) {
  const t = typeof props.translate === "function" ? props.translate : typeof props.t === "function" ? props.t : (key) => key;
  useLocaleSubscription(props);
  const toolName = typeof props.toolName === "string" ? props.toolName : "";
  const phase = typeof props.phase === "string" ? props.phase : "";
  const block = props.block ?? null;
  const disclosure = typeof props.useDisclosure === "function" ? props.useDisclosure() : null;
  const [localOpen, setLocalOpen] = React4.useState(false);
  const open = disclosure && typeof disclosure.open === "boolean" ? disclosure.open : localOpen;
  const toggle = () => {
    if (disclosure && typeof disclosure.toggle === "function") {
      disclosure.toggle();
    } else if (disclosure && typeof disclosure.setOpen === "function") {
      disclosure.setOpen(!open);
    } else {
      setLocalOpen((value) => !value);
    }
  };
  const model = buildModel(t, toolName, phase, block);
  const expandable = model.items.length > 0 || model.textBody !== "" || model.isError && model.rawText !== "";
  return h(
    "div",
    { className: "hm-toolCard", "data-state": model.state },
    panelStyles(),
    h(
      "button",
      {
        type: "button",
        className: "hm-toolHead",
        disabled: !expandable,
        "aria-expanded": expandable ? open ? "true" : "false" : void 0,
        onClick: expandable ? toggle : void 0
      },
      h("span", { className: "hm-toolIcon", "aria-hidden": "true" }, h(PluginMark, { size: 15 })),
      h("span", { className: "hm-toolTitle" }, model.title),
      model.detail !== "" ? h("span", { className: "hm-toolDetail", title: model.detail }, model.detail) : null,
      h(
        "span",
        { className: "hm-toolRight" },
        model.state === "ongoing" || model.state === "error" ? h(ui.StateDot, { state: model.state }) : null,
        model.badge !== "" ? h("span", { className: `hm-toolBadge${model.isError ? " hm-error" : ""}` }, model.badge) : null,
        expandable ? h(
          "span",
          { className: "hm-toolChevron", "aria-hidden": "true" },
          h(Icon, { name: open ? "chevronDown" : "chevronRight", size: 13 })
        ) : null
      )
    ),
    open && expandable ? h(
      "div",
      { className: "hm-toolBody" },
      model.isError && model.rawText !== "" ? h("p", { className: "hm-error" }, model.rawText) : model.items.length > 0 ? h(
        React4.Fragment,
        null,
        h(
          "ul",
          { className: "hm-toolItems" },
          model.items.slice(0, 8).map((item, idx) => {
            const tier = tierName(t, item?.tier);
            const content = String(item?.content ?? item?.preview ?? "").trim();
            return h(
              "li",
              { key: `${item?.id ?? idx}-${idx}`, className: "hm-toolItem" },
              h(
                "div",
                { className: "hm-toolItemMeta" },
                tier !== "" ? h(ui.Tag, { tone: "neutral" }, tier) : null,
                typeof item?.score === "number" ? h("span", { className: "hm-mono" }, item.score.toFixed(2)) : null
              ),
              h("p", { className: "hm-toolItemText" }, content)
            );
          })
        ),
        model.items.length > 8 ? h("span", { className: "hm-meta" }, t("tool.moreItems", { n: model.items.length - 8 })) : null
      ) : model.textBody !== "" ? h("p", { className: "hm-toolItemText" }, model.textBody) : null
    ) : null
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
  ".hm-navGlyph{flex:none;display:inline-flex;align-items:center;justify-content:center;width:18px;height:18px;color:currentColor}",
  ".hm-navGlyph svg{display:block;width:18px;height:18px}",
  // Kept as a fast path only; the wrapper-aware :has() rule below hides the
  // shell's icon slot synchronously on frame 0 even when the gear svg is nested
  // inside a wrapper element, eliminating the post-paint jump.
  "button:has(.hm-navLabel) > svg:first-child{display:none}",
  ':is(button,a,[role="menuitem"],li):has(.hm-navLabel)>:is(svg,:has(svg)):not(:has(.hm-navGlyph)){display:none!important}'
].join("");
var NAV_HIDDEN_ATTR = "data-hm-nav-hidden";
function navLabelNode(t) {
  return React5.createElement(
    "span",
    { className: "hm-navLabel" },
    // The wrapper, not the svg, carries the ownership class: an Icon component
    // may render its own <svg> without forwarding `className`, and the hider
    // then mistook our glyph for the shell's and hid it.
    React5.createElement(
      "span",
      { className: "hm-navGlyph" },
      React5.createElement(PluginMark, { size: 18 })
    ),
    React5.createElement("span", { className: "hm-navText" }, t("nav.label"))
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
  let pendingMicrotask = false;
  if (typeof MutationObserver === "function" && document.body !== void 0 && document.body !== null) {
    observer = new MutationObserver(() => {
      if (pendingMicrotask) return;
      pendingMicrotask = true;
      queueMicrotask(() => {
        pendingMicrotask = false;
        hideShellIcons();
      });
    });
    try {
      observer.observe(document.body, { childList: true, subtree: true });
    } catch {
      observer = null;
    }
  }
  return () => {
    pendingMicrotask = false;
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
  return React5.createElement(
    PanelErrorBoundary,
    { t },
    React5.createElement(SettingsSection, { ...props, t })
  );
}
function HyMemorySessionPane(props) {
  useLocaleSubscription(props);
  const t = translatorOf(props);
  return React5.createElement(
    PanelErrorBoundary,
    { t },
    React5.createElement(SessionMemoryView, { ...props, t })
  );
}
function HyMemoryTabTitle(props) {
  useLocaleSubscription(props);
  const t = translatorOf(props);
  const tab = typeof props.useTabInfo === "function" ? props.useTabInfo()?.tab : null;
  const label = typeof tab?.title === "string" && tab.title !== "" ? tab.title : t("session.tabTitle");
  return React5.createElement(
    React5.Fragment,
    null,
    React5.createElement(PluginMark, { size: 15, className: "hm-tabTitleIcon" }),
    label
  );
}
function HyMemoryToolView(props) {
  useLocaleSubscription(props);
  const t = translatorOf(props);
  return React5.createElement(
    PanelErrorBoundary,
    { t },
    React5.createElement(MemoryToolCard, { ...props, t })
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
          icon: PluginMark,
          title: () => deps.t("session.tabTitle"),
          description: () => deps.t("session.tabDesc")
        }]
      }));
    } catch (error) {
      console.error("hy-memory: session tab type could not be registered", error);
    }
  }
  try {
    stops.push(ctx.slots.inject("sidebar.right.pane.tab.title", () => ctx.slots.register({
      name: "sidebar.right.pane.tab.title",
      key: TAB_ID,
      locale: NS,
      inject: () => ({
        translate: deps.t,
        subscribeLocale: deps.subscribeLocale,
        localeSnapshot: deps.localeSnapshot
      })
    }, HyMemoryTabTitle)));
  } catch (error) {
    console.error("hy-memory: session tab title could not be registered", error);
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
function installToolViews(ctx, deps) {
  return ctx.slots.inject("tool.call.toolview", () => {
    const stops = [];
    for (const toolName of MEMORY_TOOL_NAMES) {
      try {
        stops.push(ctx.slots.register({
          name: "tool.call.toolview",
          key: toolName,
          locale: NS,
          inject: () => ({
            translate: deps.t,
            subscribeLocale: deps.subscribeLocale,
            localeSnapshot: deps.localeSnapshot
          })
        }, HyMemoryToolView));
      } catch (error) {
        console.error(`hy-memory: toolview ${toolName} could not be registered`, error);
      }
    }
    return () => disposeAll(stops);
  });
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
  ctx.effect(() => installToolViews(ctx, { t, subscribeLocale, localeSnapshot }), "hy-memory: trajectory tool views");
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
