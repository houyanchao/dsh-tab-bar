window.__ModuleLoader__.load({
	id: "dsh-tab-bar",
	factory: (require) => {
		var module = { exports: {} };
		var exports = module.exports;
		Object.defineProperty(exports, Symbol.toStringTag, { value: "Module" });
		// \0rolldown/runtime.js
		var __create = Object.create;
		var __defProp = Object.defineProperty;
		var __getOwnPropDesc = Object.getOwnPropertyDescriptor;
		var __getOwnPropNames = Object.getOwnPropertyNames;
		var __getProtoOf = Object.getPrototypeOf;
		var __hasOwnProp = Object.prototype.hasOwnProperty;
		var __copyProps = (to, from, except, desc) => {
			if (from && typeof from === "object" || typeof from === "function") for (var keys = __getOwnPropNames(from), i = 0, n = keys.length, key; i < n; i++) {
				key = keys[i];
				if (!__hasOwnProp.call(to, key) && key !== except) __defProp(to, key, {
					get: ((k) => from[k]).bind(null, key),
					enumerable: !(desc = __getOwnPropDesc(from, key)) || desc.enumerable
				});
			}
			return to;
		};
		var __toESM = (mod, isNodeMode, target) => (target = mod != null ? __create(__getProtoOf(mod)) : {}, __copyProps(isNodeMode || !mod || !mod.__esModule || !__hasOwnProp.call(mod, "default") ? __defProp(target, "default", {
			value: mod,
			enumerable: true
		}) : target, mod));
		let react = require("react");
		let react_jsx_runtime = require("react/jsx-runtime");
		let react_dom = require("react-dom");
		let _deepseek_ai_dsh_client_ui_primitives = require("@deepseek-ai/dsh-client-ui-primitives");
		_deepseek_ai_dsh_client_ui_primitives = __toESM(_deepseek_ai_dsh_client_ui_primitives, 1);
		let _deepseek_ai_dsh_client_ui_slots = require("@deepseek-ai/dsh-client-ui-slots");
		// src/client/observeForks.ts
		/**
		* Recent hosts omit parentId on ordinary forks and expose no fork event.
		* Observe the successful result, leaving navigation (including no navigation)
		* to the caller. onCreated alone can still be followed by a failed fork.
		*/
		function observeForks(workspace, report) {
			const original = workspace.forkSession;
			const own = Object.getOwnPropertyDescriptor(workspace, "forkSession");
			if (typeof original !== "function" || own && !own.writable) return () => {};
			let listener = report;
			const observe = function(source, ...args) {
				const result = original.call(this, source, ...args);
				if (listener && result && typeof result.then === "function") result.then((child) => {
					if (typeof child === "string" && child && source && child !== source) listener?.(child, source);
				}, () => {});
				return result;
			};
			if (!Reflect.defineProperty(workspace, "forkSession", {
				configurable: true,
				writable: true,
				...own,
				value: observe
			})) return () => {};
			return () => {
				listener = void 0;
				if (Object.getOwnPropertyDescriptor(workspace, "forkSession")?.value !== observe) return;
				if (own) Reflect.defineProperty(workspace, "forkSession", own);
				else Reflect.deleteProperty(workspace, "forkSession");
			};
		}
		// src/client/tabHistory.ts
		function closeBatch(tabs, closing, pendingOwners) {
			const batch = Symbol();
			const entries = /* @__PURE__ */ new Map();
			for (const { id, title, workspaceId } of tabs) {
				if (!closing.has(id)) continue;
				entries.set(id, {
					tab: {
						id,
						title,
						workspaceId
					},
					batch,
					pendingOwner: pendingOwners.get(id)
				});
			}
			return entries;
		}
		// src/client/taskGroups.ts
		function tabState(tab) {
			return tab.pendingInteraction ?? (tab.running ? "running" : tab.subagentRunning ? "subagent" : tab.unread);
		}
		const taskLabels = {
			approval: "tab.waitingApproval",
			question: "tab.waitingAnswer",
			"plan-review": "tab.planReview",
			running: "tasks.running",
			subagent: "tasks.subagent",
			done: "tasks.unread",
			failed: "tasks.error"
		};
		const taskOrder = [
			"pending",
			"failed",
			"running",
			"done"
		];
		const taskDotStates = {
			pending: "warning",
			failed: "error",
			running: "ongoing",
			done: "done"
		};
		function taskGroup(state) {
			if (state === "subagent") return "running";
			return state === "approval" || state === "plan-review" || state === "question" ? "pending" : state;
		}
		function hiddenTaskGroup(tabs, activeId) {
			let priority = taskOrder.length;
			for (const tab of tabs) {
				if (tab.id === activeId) continue;
				const state = tabState(tab);
				if (state) priority = Math.min(priority, taskOrder.indexOf(taskGroup(state)));
			}
			return taskOrder[priority];
		}
		function groupTasks(tabs) {
			const groups = {
				pending: [],
				failed: [],
				running: [],
				done: []
			};
			for (const tab of tabs) {
				const state = tabState(tab);
				if (state) groups[taskGroup(state)].push(tab);
			}
			return groups;
		}
		// src/client/workspaceColor.ts
		const palette = [
			[
				"#76d48c",
				"#03672d",
				"#023e19",
				"#d9fade",
				"#059443",
				"#67c17d"
			],
			[
				"#d9a1fb",
				"#70388e",
				"#451b5b",
				"#f6ebfe",
				"#9a5abf",
				"#c591e5"
			],
			[
				"#feb06f",
				"#7f4502",
				"#4d2802",
				"#feecde",
				"#b46402",
				"#e6944d"
			],
			[
				"#4cd9e6",
				"#036169",
				"#023a3f",
				"#ccfafe",
				"#078b95",
				"#06c0ce"
			],
			[
				"#fe99af",
				"#922749",
				"#5e0b29",
				"#feeaed",
				"#c5496c",
				"#ee859d"
			],
			[
				"#92bdfe",
				"#1852a3",
				"#022f6b",
				"#e7f1fe",
				"#3779d8",
				"#74abfc"
			],
			[
				"#c3ce62",
				"#555b03",
				"#323602",
				"#eff4ce",
				"#7b8303",
				"#a9b348"
			],
			[
				"#ec9ae5",
				"#7f307b",
				"#50154d",
				"#fee8fb",
				"#ae51a7",
				"#d88ad1"
			],
			[
				"#53dbce",
				"#04635c",
				"#033b36",
				"#cbfbf5",
				"#068e84",
				"#03c4b6"
			],
			[
				"#f3b956",
				"#714e02",
				"#442e03",
				"#feedd4",
				"#a17005",
				"#d79e3b"
			],
			[
				"#a9b6fe",
				"#4349a3",
				"#25286b",
				"#eceffe",
				"#636ed8",
				"#94a2fc"
			],
			[
				"#a4d679",
				"#3a6302",
				"#213b02",
				"#e4f8d5",
				"#558d02",
				"#8bbb61"
			],
			[
				"#fb96cb",
				"#8b2a63",
				"#590f3c",
				"#fee9f3",
				"#bc4b8b",
				"#e686b8"
			],
			[
				"#5bd4f9",
				"#045f76",
				"#033847",
				"#dbf5fe",
				"#0388a8",
				"#1fbbe5"
			],
			[
				"#fea07b",
				"#903402",
				"#571d02",
				"#feebe4",
				"#c6521c",
				"#ee8c65"
			],
			[
				"#6adbb4",
				"#04654c",
				"#023c2c",
				"#d1fbe9",
				"#04906d",
				"#3dc49a"
			],
			[
				"#bfadfe",
				"#5c409c",
				"#382166",
				"#f0edfe",
				"#8263cf",
				"#af99f4"
			],
			[
				"#dec354",
				"#655502",
				"#3c3202",
				"#f9f0cb",
				"#907a03",
				"#c3a939"
			],
			[
				"#71c5fe",
				"#035b88",
				"#023652",
				"#e3f2fe",
				"#0683c0",
				"#50b4f4"
			],
			[
				"#fe9d96",
				"#95292b",
				"#600d12",
				"#feeae9",
				"#c84b4a",
				"#f18781"
			]
		];
		function pair(index, offset) {
			const count = palette.length;
			const colors = palette[(index % count + count) % count];
			return `light-dark(${colors[offset]}, ${colors[offset + 1]})`;
		}
		const workspaceColor = (index) => pair(index, 0);
		const workspaceInk = (index) => pair(index, 2);
		const workspaceLine = (index) => pair(index, 4);
		/** Keep colors only for groups still open in this window. */
		function workspaceSlots(previous, open) {
			const groups = new Set(open);
			groups.delete("");
			const order = [...groups];
			if (order.length === previous.size && order.every((id) => previous.has(id))) return previous;
			const usage = new Array(palette.length).fill(0);
			for (const id of groups) {
				const slot = previous.get(id);
				if (slot !== void 0) usage[slot]++;
			}
			const next = /* @__PURE__ */ new Map();
			for (const [index, id] of order.entries()) {
				let slot = previous.get(id);
				if (slot === void 0) {
					slot = usage.indexOf(0);
					if (slot === -1) {
						const left = next.get(order[index - 1]);
						const right = previous.get(order[index + 1]);
						const candidates = usage.map((count, i) => i === left || i === right ? Infinity : count);
						slot = candidates.indexOf(Math.min(...candidates));
					}
					usage[slot]++;
				}
				next.set(id, slot);
			}
			return next;
		}
		/** Match the strip order even before a pending workspace has a real session. */
		function workspaceOrderWithPending(open, pending, registry) {
			const groups = /* @__PURE__ */ new Set([...open, ...pending]);
			const order = [.../* @__PURE__ */ new Set([...registry, ...groups])].filter((id) => id && groups.has(id));
			if (groups.has("")) order.push("");
			return order;
		}
		// src/client/controller.ts
		const EMPTY_PANEL_ID = "dsh-tab-bar-empty";
		const STORAGE_KEY = "dsh-tab-bar.window.v1";
		const PANEL_RESTORE_WAIT_MS = 500;
		const PANEL_CATALOG_WAIT_LIMIT_MS = 3e3;
		const CREATION_LOADING_DELAY_MS = 200;
		const CLOSED_TAB_LIMIT = 20;
		/** A pin request can still succeed while the user closes the rest of a group. */
		function canBulkClose(tab) {
			return !tab.pinned && !tab.pinPending;
		}
		const noPinAccess = {
			getSnapshot: () => false,
			subscribe: () => () => {}
		};
		const unrestrictedPinAccess = {
			getSnapshot: () => true,
			subscribe: () => () => {}
		};
		function savedPairs(entries, valid) {
			const result = /* @__PURE__ */ new Map();
			if (!Array.isArray(entries)) return result;
			for (const entry of entries) {
				if (!Array.isArray(entry)) continue;
				const [id, value] = entry;
				if (typeof id === "string" && id && valid(id, value)) result.set(id, value);
			}
			return result;
		}
		function readWindow() {
			try {
				const saved = localStorage.getItem(STORAGE_KEY);
				const value = JSON.parse(saved ?? "null");
				if (value && typeof value === "object" && "ids" in value && Array.isArray(value.ids)) {
					const ids = [...new Set(value.ids.filter((id) => typeof id === "string" && id !== ""))];
					const closedSessionId = ids.length > 0 && "closedSessionId" in value && typeof value.closedSessionId === "string" && value.closedSessionId !== "" && !ids.includes(value.closedSessionId) ? value.closedSessionId : void 0;
					const restoreSelection = ids.length > 0 && "scope" in value && typeof value.scope === "string";
					const recent = "recent" in value && Array.isArray(value.recent) ? [...new Set(value.recent.filter((id) => ids.includes(id)))] : [];
					const collapsedWorkspaceIds = "collapsedWorkspaceIds" in value && Array.isArray(value.collapsedWorkspaceIds) ? [...new Set(value.collapsedWorkspaceIds.filter((id) => typeof id === "string" && id !== ""))] : [];
					const pendingOwners = savedPairs("pendingOwners" in value && value.pendingOwners, (id, owner) => ids.includes(id) && typeof owner === "string" && !!owner);
					const forkSources = savedPairs("forkSources" in value && value.forkSources, (id, source) => typeof source === "string" && !!source && id !== source);
					const unread = new Set("unread" in value && Array.isArray(value.unread) ? value.unread.filter((id) => ids.includes(id)) : []);
					const dismissedCompletions = savedPairs("dismissedCompletions" in value && value.dismissedCompletions, (id, time) => ids.includes(id) && typeof time === "number" && Number.isFinite(time));
					const panelUnread = savedPairs("panelUnread" in value && value.panelUnread, (id, state) => ids.includes(id) && (state === "done" || state === "failed"));
					return {
						ids,
						empty: "empty" in value && value.empty === true,
						restoreSelection,
						closedSessionId,
						recent,
						collapsedWorkspaceIds,
						pendingOwners,
						forkSources,
						unread,
						dismissedCompletions,
						panelUnread
					};
				}
			} catch {}
			return {
				ids: [],
				empty: false,
				restoreSelection: false,
				recent: [],
				collapsedWorkspaceIds: [],
				pendingOwners: /* @__PURE__ */ new Map(),
				forkSources: /* @__PURE__ */ new Map(),
				unread: /* @__PURE__ */ new Set(),
				dismissedCompletions: /* @__PURE__ */ new Map(),
				panelUnread: /* @__PURE__ */ new Map()
			};
		}
		function sessionTitle(row) {
			return row?.title?.trim() || (!row?.blank && row?.displayTitle !== row?.id ? row?.displayTitle ?? "" : "");
		}
		function legacyRunningParents(byId) {
			const parents = /* @__PURE__ */ new Set();
			for (const row of Object.values(byId)) {
				if (!row.running) continue;
				let child = row;
				while (child?.origin === "subagent" && child.parentId && !parents.has(child.parentId)) {
					parents.add(child.parentId);
					child = byId[child.parentId];
				}
			}
			return parents;
		}
		function currentSession(list, previous) {
			if ("current" in list) return list.current ?? null;
			if (previous && list.byId[previous]?.retainedBy?.mainView) return previous;
			return Object.values(list.byId).find((row) => row.retainedBy?.mainView)?.id ?? null;
		}
		function defaultWorkspace(current, list, work) {
			const currentWorkspace = current && work.items.find((item) => item.sessionIds.includes(current));
			if (currentWorkspace) return currentWorkspace.workspaceId;
			if (list.phase !== "ready" || work.phase !== "ready") return void 0;
			let selected;
			let selectedTime = -Infinity;
			for (const item of work.items) {
				let latest = -Infinity;
				for (const id of item.sessionIds) {
					const row = list.byId[id];
					if (row) latest = Math.max(latest, row.updatedAt);
				}
				if (latest === -Infinity) latest = Date.parse(item.createdAt);
				if (selected === void 0 || latest > selectedTime) {
					selected = item.workspaceId;
					selectedTime = latest;
				}
			}
			return selected;
		}
		function createTabController(ctx, navigation) {
			const host = ctx;
			const { sessions, workspaces, uiWorkspace, layout } = host;
			const conversationService = () => ctx.get ? ctx.get("conversation") : host.conversation;
			const saved = readWindow();
			let { ids, empty, restoreSelection, recent, collapsedWorkspaceIds } = saved;
			const { pendingOwners, panelUnread, forkSources } = saved;
			const newForks = /* @__PURE__ */ new Set();
			const pendingPins = /* @__PURE__ */ new Set();
			let history = [];
			let recentlyClosed = [];
			let lastClosedBatch = null;
			let coveredWatch;
			const finishedUnseen = saved.unread;
			const dismissedCompletions = saved.dismissedCompletions;
			let statusSource;
			let stopStatus;
			const readAccess = /* @__PURE__ */ new Map();
			const pendingReads = /* @__PURE__ */ new Map();
			let pendingSource;
			let requestSource;
			const requestListeners = /* @__PURE__ */ new Set();
			const requestHistory = /* @__PURE__ */ new Map();
			let hostActive = null;
			let awaitingSelection;
			const initialPanel = saved.closedSessionId ? layout.panelInfo?.getSnapshot() : void 0;
			const initialSignal = saved.closedSessionId ? layout.navigation?.signal : void 0;
			const previousReveal = initialSignal?.aborted ? initialSignal : void 0;
			let closedOnDeparture = saved.closedSessionId ? {
				id: saved.closedSessionId,
				neighbor: recent[0] ?? ids[0] ?? null,
				startup: true
			} : void 0;
			let panelNavigation;
			let previousGroupSelection = empty ? null : recent[0] ?? null;
			let observedPanel = empty ? EMPTY_PANEL_ID : void 0;
			let revealWorkspaceFor;
			let disposed = false;
			let queued = false;
			let nextCreation = 0;
			const pendingCreations = /* @__PURE__ */ new Map();
			let foreground;
			const creationOrder = /* @__PURE__ */ new Map();
			let stored;
			const listeners = /* @__PURE__ */ new Set();
			const workspaceSessionListeners = /* @__PURE__ */ new Set();
			const workspaceSessionCache = /* @__PURE__ */ new Map();
			let catalogRevision = 0;
			const references = /* @__PURE__ */ new Map();
			const movingBlanks = /* @__PURE__ */ new Set();
			const refreshes = /* @__PURE__ */ new Map();
			let refreshWatch;
			let sourceItems;
			const owners = /* @__PURE__ */ new Map();
			const groupOrder = /* @__PURE__ */ new Map();
			let choices = [];
			let awaitingPanelIds = navigation?.cachedPanelIds.size ? navigation.cachedPanelIds : null;
			let restoringEmptyPanel = false;
			let panelTimer;
			let snapshot = {
				creatingWorkspace: null,
				foregroundCreation: null,
				showCreationLoadingPage: false,
				isCreatingTabSelected: false,
				restoringTabIds: ids.length || awaitingPanelIds ? new Set(ids) : null,
				tabs: [],
				activeId: null,
				refreshableId: null,
				restoringPanelIds: awaitingPanelIds,
				recentlyClosed,
				lastClosedBatch,
				workspaces: choices,
				workspaceColorSlots: /* @__PURE__ */ new Map(),
				collapsedWorkspaceIds
			};
			let displayed = snapshot;
			let edits;
			function creationProjection() {
				const foregroundCreation = foreground?.order ?? null;
				const selectedWorkspace = foregroundCreation === null ? void 0 : pendingCreations.get(foregroundCreation);
				return {
					creatingWorkspace: selectedWorkspace ?? pendingCreations.values().next().value ?? null,
					foregroundCreation,
					showCreationLoadingPage: foreground?.showLoadingPage ?? false,
					isCreatingTabSelected: selectedWorkspace !== void 0
				};
			}
			function compareWorkspaceOrder(a, b) {
				return (groupOrder.get(a.workspaceId) ?? choices.length) - (groupOrder.get(b.workspaceId) ?? choices.length) || Number(!!b.pinned) - Number(!!a.pinned);
			}
			function forkSource(id, list, archived) {
				const row = list.byId[id];
				if (!row || row.origin || archived.has(id)) return;
				const source = row.parentId || forkSources.get(id);
				if (!source || source === id || archived.has(source)) return;
				const parent = list.byId[source];
				if (parent?.id === source) return {
					id: source,
					title: sessionTitle(parent)
				};
			}
			function placeFork(id, source, list) {
				newForks.delete(id);
				const others = ids.filter((other) => other !== id);
				const index = others.indexOf(source);
				others.splice(index < 0 ? others.length : index + 1, 0, id);
				ids = others;
				if (index < 0) return;
				const workspace = ownerOf(source, list);
				if (workspace && !owners.has(id)) pendingOwners.set(id, workspace);
			}
			function closedWorkspace({ tab, pendingOwner }, list) {
				return ownerOf(tab.id, list) || (pendingOwner && groupOrder.has(pendingOwner) ? pendingOwner : "");
			}
			function publishCreation() {
				snapshot = {
					...snapshot,
					...creationProjection()
				};
				publish();
			}
			function projectSelection({ target, restore, closed }, pending) {
				if (!restore) return { target };
				const list = sessions.list.getSnapshot();
				const work = workspaces.list.getSnapshot();
				const archived = new Set(work.archivedSessionIds);
				const tabs = snapshot.tabs.filter((tab) => !closed.has(tab.id));
				const restored = [];
				for (const entry of restore) {
					const { id } = entry.tab;
					const pinned = work.pinnedSessionIds?.includes(id);
					const row = list.byId[id];
					if (!row || archived.has(id) || closed.has(id) || !history.includes(entry)) continue;
					const workspaceId = closedWorkspace(entry, list);
					if (workspaceId) pending?.push(workspaceId);
					tabs.push({
						id,
						workspaceId,
						title: sessionTitle(row),
						running: !!row.running,
						...pinned && { pinned: true },
						forkSource: forkSource(id, list, archived)
					});
					restored.push(entry);
				}
				return {
					target: target && list.byId[target] && !archived.has(target) && tabs.some((tab) => tab.id === target) ? target : restored[0]?.tab.id,
					plan: {
						tabs,
						restored
					}
				};
			}
			function publish() {
				let next = snapshot;
				const pending = [...pendingCreations.values()];
				if (edits && (edits.closed.size || edits.target !== void 0)) {
					const { closed, openPage } = edits;
					const { target, plan } = projectSelection(edits, pending);
					const activeId = target === void 0 ? snapshot.activeId : target;
					let tabs = closed.size ? snapshot.tabs.filter((tab) => !closed.has(tab.id)) : snapshot.tabs;
					if (plan) tabs = plan.tabs.sort(compareWorkspaceOrder);
					else if (openPage && target && !tabs.some((tab) => tab.id === target)) {
						const list = sessions.list.getSnapshot();
						const row = list.byId[target];
						if (row) {
							const work = workspaces.list.getSnapshot();
							const source = forkSource(target, list, new Set(work.archivedSessionIds));
							const index = source && newForks.has(target) ? tabs.findIndex((tab) => tab.id === source.id) : -1;
							const workspaceId = ownerOf(target, list) || tabs[index]?.workspaceId || "";
							pending.push(workspaceId);
							const pinned = work.pinnedSessionIds?.includes(target);
							const preview = [...tabs];
							preview.splice(index < 0 ? preview.length : index + 1, 0, {
								id: target,
								title: sessionTitle(row),
								workspaceId,
								running: !!row.running,
								forkSource: source,
								...pinned && { pinned: true }
							});
							tabs = preview.sort(compareWorkspaceOrder);
						}
					}
					next = {
						...snapshot,
						activeId: activeId && !closed.has(activeId) ? activeId : null,
						tabs,
						refreshableId: target !== void 0 && target !== snapshot.activeId ? null : snapshot.refreshableId,
						...openPage && target && { pendingSelectionId: target },
						...target === null && { pendingPanelId: edits.remainingPanel ?? null },
						...!tabs.length && snapshot.tabs.length > 0 && { closingLastTab: true }
					};
				}
				const open = [];
				for (const tab of snapshot.tabs) if (tab.workspaceId && !snapshot.restoringTabIds?.has(tab.id)) open.push(tab.workspaceId);
				const order = pending.length ? workspaceOrderWithPending(open, pending, groupOrder.keys()) : open;
				const slots = workspaceSlots(displayed.workspaceColorSlots, order);
				if (slots !== next.workspaceColorSlots) next = {
					...next,
					workspaceColorSlots: slots
				};
				if (!edits) snapshot = next;
				if (next === displayed) return;
				displayed = next;
				for (const notify of listeners) notify();
			}
			function indexWorkspaces(items) {
				if (items === sourceItems) return;
				sourceItems = items;
				owners.clear();
				groupOrder.clear();
				for (const [index, workspace] of items.entries()) {
					groupOrder.set(workspace.workspaceId, index);
					for (const id of workspace.sessionIds) if (!owners.has(id)) owners.set(id, workspace.workspaceId);
				}
				groupOrder.set("", items.length + 1);
				const next = items.map(({ workspaceId: id, title, path }) => ({
					id,
					name: title?.trim() || path.split(/[/\\]/).filter(Boolean).pop() || path,
					path
				}));
				if (next.length !== choices.length || next.some((item, index) => {
					const other = choices[index];
					return other?.id !== item.id || other.name !== item.name || other.path !== item.path;
				})) choices = next;
			}
			function ownerOf(id, list) {
				let key = id;
				let visited;
				while (key) {
					const owner = owners.get(key) ?? pendingOwners.get(key);
					if (owner !== void 0) return owner;
					const row = list.byId[key];
					if (row?.origin !== "subagent" || visited?.has(key)) break;
					visited ??= /* @__PURE__ */ new Set();
					visited.add(key);
					key = row.parentId;
				}
				return "";
			}
			function sessionActivityReader(list) {
				const status = statusSource?.getSnapshot();
				const legacyParents = list.projectionsBySession ? void 0 : legacyRunningParents(list.byId);
				const pending = status ? void 0 : pendingSource?.getSnapshot();
				return (id) => {
					const hostStatus = status?.get(id);
					const running = hostStatus?.running ?? list.byId[id]?.running ?? false;
					const subagentRunning = legacyParents?.has(id) ?? list.projectionsBySession?.[id]?.values.subagentCatalog?.some((child) => status?.get(child.id)?.running ?? list.byId[child.id]?.running);
					const request = hostStatus?.pendingInteraction ?? pending?.get(id);
					const kind = request?.kind;
					return {
						hostStatus,
						running,
						subagentRunning,
						pendingInteraction: kind === "approval" || (kind === "plan-review" || kind === "question") && request?.review === void 0 ? kind : void 0,
						request
					};
				};
			}
			function recordRequest(id, request, canNotify) {
				let history = requestHistory.get(id);
				if (!request) {
					if (history) history.current = void 0;
					return;
				}
				if (!history) {
					history = { seen: /* @__PURE__ */ new Set() };
					requestHistory.set(id, history);
				}
				const key = request.key === void 0 ? request.kind : request.kind + ":" + request.key;
				const previous = history.current;
				if (previous?.key === key) return;
				const fresh = !history.seen.has(key);
				if (request.key !== void 0) history.seen.add(key);
				const notified = fresh && canNotify && (request.kind === "approval" || request.getSnapshot?.().state !== "continued");
				history.current = {
					key,
					notified
				};
				if (notified) return "arrived";
				if (previous?.notified) return "superseded";
			}
			function getWorkspaceSessions(workspaceId) {
				const cached = workspaceSessionCache.get(workspaceId);
				if (cached?.revision === catalogRevision) return cached.rows;
				const work = workspaces.list.getSnapshot();
				const workspace = work.items.find((item) => item.workspaceId === workspaceId);
				const memberIds = new Set(workspace?.sessionIds);
				if (workspace) {
					for (const [id, pendingOwner] of pendingOwners) if (pendingOwner === workspaceId) memberIds.add(id);
				}
				const list = sessions.list.getSnapshot();
				const { byId } = list;
				const archived = new Set(work.archivedSessionIds);
				const open = new Map(snapshot.tabs.map((tab) => [tab.id, tab]));
				const members = [];
				for (const id of memberIds) {
					const row = byId[id];
					if (row && row.origin !== "subagent" && row.origin !== "side" && !archived.has(id) && (!row.blank || open.has(id))) members.push(row);
				}
				members.sort((a, b) => b.updatedAt - a.updatedAt);
				const activity = sessionActivityReader(list);
				const rows = members.map((row) => {
					const tab = open.get(row.id);
					let state;
					if (tab) state = tabState(tab);
					else {
						const facts = activity(row.id);
						const unread = facts.hostStatus?.completionUnread ?? (!statusSource && row.completed && dismissedCompletions.get(row.id) !== row.updatedAt);
						state = tabState({
							...facts,
							unread: unread ? facts.hostStatus?.completionFailed ? "failed" : "done" : void 0
						});
					}
					return {
						id: row.id,
						title: sessionTitle(row),
						...state && { state }
					};
				});
				if (cached && rows.length === cached.rows.length && rows.every((row, index) => row.id === cached.rows[index]?.id && row.title === cached.rows[index]?.title && row.state === cached.rows[index]?.state)) {
					cached.revision = catalogRevision;
					return cached.rows;
				}
				workspaceSessionCache.set(workspaceId, {
					revision: catalogRevision,
					rows
				});
				return rows;
			}
			function activePanel() {
				return layout.panelInfo ? layout.panelInfo.getSnapshot().activePanelId : observedPanel;
			}
			function watchCoveredSession(id) {
				const source = id === null ? void 0 : sessions.binding?.(id)?.eventSource;
				if (coveredWatch?.id === id && coveredWatch.source === source) return;
				coveredWatch?.stop();
				coveredWatch = void 0;
				if (id === null || !source) return;
				coveredWatch = {
					id,
					source,
					stop: source.subscribe(() => {
						const watch = coveredWatch;
						const { change } = source.getSnapshot();
						if (watch?.source !== source || change.kind !== "append" || activePanel() == null) return;
						for (const { event } of change.entries) {
							if (event.type === "turn/start") {
								watch.completion = void 0;
								panelUnread.delete(id);
							} else if (event.type === "turn/end") {
								const result = event.data.reason.kind === "error" ? "failed" : "done";
								if (watch.completion === result || watch.completion === "failed") {
									watch.completion = void 0;
									continue;
								}
								watch.completion = "end";
								panelUnread.set(id, result);
							} else continue;
							pendingReads.delete(id);
							schedule();
						}
					})
				};
			}
			function revealedConversation(panel) {
				if (panel != null) return false;
				const signal = layout.navigation?.signal;
				return layout.panelInfo?.getSnapshot() !== initialPanel || signal?.aborted === true && signal !== previousReveal;
			}
			function navigate(id, keepPage = false, remainingPanel) {
				const page = keepPage ? activePanel() : null;
				restoreSelection = false;
				if (id !== null) {
					uiWorkspace.openSession(id);
					if (closedOnDeparture?.id === id) closedOnDeparture = void 0;
					observedPanel = null;
					empty = false;
				} else {
					const nextPanel = remainingPanel ?? page ?? "dsh-tab-bar-empty";
					layout.selectPanel(nextPanel);
					observedPanel = nextPanel;
					empty = true;
					sessions.clear?.();
					return;
				}
				if (page && page !== "dsh-tab-bar-empty") {
					layout.selectPanel(page);
					observedPanel = page;
				}
			}
			function stopPanelWait() {
				awaitingPanelIds = null;
				clearTimeout(panelTimer);
				clearTimeout(catalogTimer);
			}
			function releasePanels() {
				navigation?.pruneMissing?.();
				stopPanelWait();
				sync();
			}
			function panelsReady() {
				if (!awaitingPanelIds || !navigation) return true;
				const available = new Set(navigation.getSnapshot().map((tab) => tab.id));
				if ([...awaitingPanelIds].every((id) => available.has(id))) return true;
				panelTimer ??= setTimeout(releasePanels, PANEL_RESTORE_WAIT_MS);
				return false;
			}
			function sync() {
				if (disposed) return;
				const list = sessions.list.getSnapshot();
				const work = workspaces.list.getSnapshot();
				const workspaceReady = work.phase === void 0 || work.phase === "ready";
				const ready = list.phase === "ready" && workspaceReady;
				const catalogsSettled = (list.phase === "ready" || list.state === "error") && (workspaceReady || work.state === "error");
				let { restoringTabIds } = snapshot;
				if (restoringTabIds && (!restoringTabIds.size || catalogsSettled) && panelsReady()) {
					restoringTabIds = null;
					stopPanelWait();
				}
				const navigating = !!foreground || edits?.target !== void 0 || panelNavigation?.aborted === false;
				if (restoringEmptyPanel && (navigating || activePanel() !== "dsh-tab-bar-empty")) restoringEmptyPanel = false;
				if (restoringEmptyPanel && !awaitingPanelIds) {
					const panel = navigation?.getSnapshot()[0];
					if (panel) {
						restoringEmptyPanel = false;
						navigate(null, false, panel.id);
					}
				}
				if (!awaitingPanelIds && !restoringEmptyPanel && stopWatchingPanels) {
					stopWatchingPanels();
					stopWatchingPanels = void 0;
				}
				const restoringPanelIds = awaitingPanelIds;
				indexWorkspaces(work.items);
				if (workspaceReady && collapsedWorkspaceIds.some((id) => !groupOrder.has(id))) collapsedWorkspaceIds = collapsedWorkspaceIds.filter((id) => groupOrder.has(id));
				const archived = new Set(work.archivedSessionIds);
				if (list.phase === "ready") {
					ids = ids.filter((id) => list.byId[id] && !archived.has(id));
					for (const [id, source] of forkSources) if (!list.byId[id] || list.byId[id].origin || !list.byId[source]) {
						forkSources.delete(id);
						newForks.delete(id);
					}
				}
				const openIds = new Set(ids);
				recent = recent.filter((id) => openIds.has(id));
				for (const [id, owner] of pendingOwners) if (owners.has(id) || !openIds.has(id) || workspaceReady && !choices.some((item) => item.id === owner)) pendingOwners.delete(id);
				hostActive = currentSession(list, hostActive);
				let current = hostActive;
				if (awaitingSelection) {
					const { id, previous, signal } = awaitingSelection;
					if (!signal.aborted && current !== id && previous.has(current) && list.byId[id] && !archived.has(id)) current = id;
					else {
						if (foreground && foreground.order === awaitingSelection.creation) {
							foreground.unsubscribe();
							foreground = void 0;
						}
						awaitingSelection = void 0;
					}
				}
				const panel = activePanel();
				if (closedOnDeparture) {
					const { id, neighbor, startup } = closedOnDeparture;
					if (current === id && (panel != null || navigating)) current = neighbor && openIds.has(neighbor) ? neighbor : null;
					else if (startup && !revealedConversation(panel) && (!current || current === id) && (!ready || list.byId[id])) {
						if (current && ready) {
							closedOnDeparture = void 0;
							navigateEditedSession(recent[0] ?? ids[0] ?? null, true);
							sync();
							return;
						}
						current = null;
					} else closedOnDeparture = void 0;
				}
				if (empty && current && panel === null && !restoreSelection) empty = false;
				const selected = !empty && current && list.byId[current] && !archived.has(current) ? current : null;
				if (restoreSelection && ready) {
					restoreSelection = false;
					const next = selected ?? recent[0] ?? ids[0] ?? null;
					previousGroupSelection = next;
					if (next === null || next !== selected) {
						navigate(next);
						sync();
						return;
					}
				}
				if (selected && !restoreSelection) {
					if (!openIds.has(selected)) {
						const source = newForks.has(selected) && forkSource(selected, list, archived);
						if (source) placeFork(selected, source.id, list);
						else ids.push(selected);
						openIds.add(selected);
					}
					const owner = ownerOf(selected, list);
					if (ready) {
						const changed = selected !== previousGroupSelection;
						const ownerArrived = revealWorkspaceFor === selected && owners.has(selected);
						if (changed || ownerArrived) {
							const previousOwner = ownerArrived ? snapshot.tabs.find((tab) => tab.id === selected)?.workspaceId : void 0;
							if ((changed || owner !== previousOwner) && collapsedWorkspaceIds.includes(owner)) collapsedWorkspaceIds = collapsedWorkspaceIds.filter((id) => id !== owner);
						}
						if (changed) revealWorkspaceFor = owners.has(selected) ? void 0 : selected;
						else if (ownerArrived || revealWorkspaceFor !== selected) revealWorkspaceFor = void 0;
						previousGroupSelection = selected;
					}
					if (recent[0] !== selected) recent = [selected, ...recent.filter((id) => id !== selected)];
				} else if (ready && empty) previousGroupSelection = null;
				const pinnedIds = new Set(work.pinnedSessionIds);
				if (history.length) {
					const unavailable = ({ tab: { id } }) => openIds.has(id) || archived.has(id) || list.phase === "ready" && !list.byId[id];
					if (history.length > CLOSED_TAB_LIMIT || history.some(unavailable)) history = history.filter((entry) => !unavailable(entry)).slice(0, CLOSED_TAB_LIMIT);
					const rows = history.map((entry, i) => {
						const { tab } = entry;
						const { id } = tab;
						const row = list.byId[id];
						const title = row ? sessionTitle(row) : tab.title;
						const workspaceId = ready ? closedWorkspace(entry, list) : tab.workspaceId;
						const pinned = pinnedIds.has(id);
						const prev = recentlyClosed[i];
						if (prev?.id === id && prev.title === title && prev.workspaceId === workspaceId && !!prev.pinned === pinned) return prev;
						return {
							id,
							title,
							workspaceId,
							...pinned && { pinned: true }
						};
					});
					if (rows.length !== recentlyClosed.length || rows.some((row, i) => row !== recentlyClosed[i])) recentlyClosed = rows;
					const batch = history.find((entry, i) => entry.batch === history[i + 1]?.batch)?.batch;
					if (!batch) lastClosedBatch = null;
					else {
						const size = history.filter((entry) => entry.batch === batch).length;
						if (lastClosedBatch?.id !== batch || lastClosedBatch.size !== size) lastClosedBatch = {
							id: batch,
							size
						};
					}
				}
				if (selected && sessions.retain && !references.has(selected)) {
					const ref = sessions.retain(selected, { source: "dsh-tab-bar" });
					references.set(selected, ref);
					ref.ready.catch(() => {});
				}
				for (const [id, ref] of references) if (!openIds.has(id)) {
					references.delete(id);
					ref.release();
				}
				const activity = sessionActivityReader(list);
				const source = statusSource ?? pendingSource;
				const arrivals = [];
				const superseded = [];
				const live = list.phase === "ready" && requestSource === source;
				requestSource = source;
				for (const id of requestHistory.keys()) if (!openIds.has(id)) requestHistory.delete(id);
				const previousTabs = new Map(snapshot.tabs.map((tab) => [tab.id, tab]));
				const covered = panel != null && panel !== "dsh-tab-bar-empty" && selected === hostActive ? selected : null;
				watchCoveredSession(covered);
				for (const id of panelUnread.keys()) if (!openIds.has(id)) panelUnread.delete(id);
				for (const id of finishedUnseen) if (!openIds.has(id)) finishedUnseen.delete(id);
				for (const [id, updatedAt] of dismissedCompletions) {
					const row = list.byId[id];
					if (statusSource || ready && (!row?.completed || row.running || row.updatedAt !== updatedAt)) dismissedCompletions.delete(id);
				}
				for (const id of pendingReads.keys()) if (!openIds.has(id)) pendingReads.delete(id);
				const watchingAccess = /* @__PURE__ */ new Set();
				const tabs = [];
				for (const id of ids) {
					const owner = ownerOf(id, list);
					const row = list.byId[id];
					const title = sessionTitle(row);
					const { hostStatus, running, subagentRunning, pendingInteraction, request } = activity(id);
					const previous = previousTabs.get(id);
					if (running) pendingReads.delete(id);
					const canNotify = live && (id !== selected || panel != null || !!foreground) && !!previous && !snapshot.restoringTabIds?.has(id);
					const change = recordRequest(id, pendingInteraction && request, canNotify);
					if (change === "arrived") arrivals.push(id);
					if (change === "superseded") superseded.push(id);
					const watch = coveredWatch?.id === id ? coveredWatch : void 0;
					const ended = watch?.completion === "end";
					if (watch && (running || ended)) watch.completion = void 0;
					if (id === selected && panel === null || running && !previous?.running && !ended || id !== covered && hostStatus?.completionUnread) panelUnread.delete(id);
					else if (id === covered && row && !running && previous?.running && !panelUnread.has(id)) {
						const result = hostStatus?.completionFailed ? "failed" : "done";
						panelUnread.set(id, result);
						if (watch) watch.completion = result;
					}
					if (statusSource || running || id === selected) finishedUnseen.delete(id);
					else if (row && (previous?.running || row.completed && !dismissedCompletions.has(id))) finishedUnseen.add(id);
					let unread;
					if (!running && hostStatus?.completionUnread) unread = hostStatus.completionFailed || panelUnread.get(id) === "failed" ? "failed" : "done";
					else if (!running && panelUnread.has(id)) unread = panelUnread.get(id);
					else if (finishedUnseen.has(id)) unread = "done";
					const canMarkRead = ready && unread && !pendingInteraction && !subagentRunning && !restoringTabIds?.has(id) && (!hostStatus?.completionUnread || sharedReadAllowed(id, watchingAccess));
					const parent = forkSource(id, list, archived);
					tabs.push({
						id,
						title,
						workspaceId: owner,
						running,
						...pinnedIds.has(id) && { pinned: true },
						...parent && { forkSource: parent },
						...pendingPins.has(id) && { pinPending: true },
						...!running && subagentRunning && { subagentRunning },
						...unread && { unread },
						...pendingInteraction && { pendingInteraction },
						...canMarkRead && { canMarkRead: true }
					});
				}
				for (const [id, access] of readAccess) {
					if (watchingAccess.has(id)) continue;
					access.stop();
					readAccess.delete(id);
				}
				const newPins = /* @__PURE__ */ new Map();
				for (const id of pinnedIds) if (!snapshot.restoringTabIds?.has(id) && previousTabs.has(id) && !previousTabs.get(id)?.pinned) newPins.set(id, newPins.size);
				tabs.sort((a, b) => compareWorkspaceOrder(a, b) || (newPins.get(a.id) ?? newPins.size) - (newPins.get(b.id) ?? newPins.size));
				if (tabs.some((tab) => tab.pinned) && tabs.some((tab, index) => tab.id !== ids[index])) ids = tabs.map((tab) => tab.id);
				if (!restoreSelection) {
					const state = {
						ids,
						empty: empty || !!closedOnDeparture && !ids.length,
						...closedOnDeparture && ids.length && { closedSessionId: closedOnDeparture.id },
						...recent.length && { recent },
						...collapsedWorkspaceIds.length && { collapsedWorkspaceIds },
						...pendingOwners.size && { pendingOwners: [...pendingOwners] },
						...forkSources.size && { forkSources: [...forkSources] },
						...finishedUnseen.size && { unread: [...finishedUnseen] },
						...dismissedCompletions.size && { dismissedCompletions: [...dismissedCompletions].filter(([id]) => openIds.has(id)) },
						...panelUnread.size && { panelUnread: [...panelUnread] }
					};
					const serialized = JSON.stringify(state);
					if (serialized !== stored) try {
						localStorage.setItem(STORAGE_KEY, serialized);
						stored = serialized;
					} catch {}
				}
				const activeId = selected;
				const target = refreshTarget(activeId, list, work, panel);
				watchRefreshTarget(activeId, target);
				const refreshableId = activeId && !refreshes.has(activeId) && refreshAllowed(activeId, target) ? activeId : null;
				const sameTabs = tabs.length === snapshot.tabs.length && tabs.every((tab, index) => {
					const previous = snapshot.tabs[index];
					return previous?.id === tab.id && previous.title === tab.title && previous.running === tab.running && previous.forkSource?.id === tab.forkSource?.id && previous.forkSource?.title === tab.forkSource?.title && previous.workspaceId === tab.workspaceId && previous.unread === tab.unread && previous.pinned === tab.pinned && previous.pinPending === tab.pinPending && previous.canMarkRead === tab.canMarkRead && previous.pendingInteraction === tab.pendingInteraction && previous.subagentRunning === tab.subagentRunning;
				});
				catalogRevision++;
				const creation = creationProjection();
				if (!sameTabs || snapshot.creatingWorkspace !== creation.creatingWorkspace || snapshot.foregroundCreation !== creation.foregroundCreation || snapshot.showCreationLoadingPage !== creation.showCreationLoadingPage || snapshot.isCreatingTabSelected !== creation.isCreatingTabSelected || snapshot.restoringTabIds !== restoringTabIds || snapshot.restoringPanelIds !== restoringPanelIds || snapshot.activeId !== activeId || snapshot.refreshableId !== refreshableId || snapshot.workspaces !== choices || snapshot.collapsedWorkspaceIds !== collapsedWorkspaceIds || snapshot.recentlyClosed !== recentlyClosed || snapshot.lastClosedBatch !== lastClosedBatch) {
					snapshot = {
						...creation,
						restoringTabIds,
						restoringPanelIds,
						tabs: sameTabs ? snapshot.tabs : tabs,
						activeId,
						refreshableId,
						workspaces: choices,
						collapsedWorkspaceIds,
						recentlyClosed,
						lastClosedBatch,
						workspaceColorSlots: displayed.workspaceColorSlots
					};
					publish();
				}
				if (arrivals.length || superseded.length) for (const notify of requestListeners) notify(arrivals, superseded);
				for (const notify of workspaceSessionListeners) notify();
			}
			function schedule() {
				if (queued || disposed) return;
				queued = true;
				queueMicrotask(() => {
					queued = false;
					sync();
				});
			}
			function sessionChanged() {
				if (closedOnDeparture?.startup && (sessions.list.getSnapshot().byId[closedOnDeparture.id]?.retainedBy?.mainView ?? 0) > 1) closedOnDeparture = void 0;
				schedule();
			}
			const stops = [sessions.list.subscribe(sessionChanged), workspaces.list.subscribe(schedule)];
			stops.push(observeForks(uiWorkspace, (child, source) => {
				forkSources.set(child, source);
				if (!ids.includes(child)) newForks.add(child);
				schedule();
			}));
			let stopWatchingPanels = awaitingPanelIds ? navigation?.subscribe(schedule) : void 0;
			const catalogTimer = awaitingPanelIds && ids.length ? setTimeout(releasePanels, PANEL_CATALOG_WAIT_LIMIT_MS) : void 0;
			if (layout.panelInfo) stops.push(layout.panelInfo.subscribe(schedule));
			if (empty && !restoreSelection) {
				const panels = !ids.length ? navigation?.getSnapshot() : void 0;
				const panel = panels?.find((tab) => tab.id === activePanel()) ?? panels?.[0];
				navigate(null, false, panel?.id);
				restoringEmptyPanel = !ids.length && !panel && !!awaitingPanelIds;
			}
			sync();
			function open(id, forkedFrom) {
				if (disposed) return;
				navigate(id);
				if (forkedFrom && forkedFrom !== id) {
					forkSources.set(id, forkedFrom);
					placeFork(id, forkedFrom, sessions.list.getSnapshot());
				}
				sync();
			}
			function refreshTarget(id, list, work, panel) {
				if (disposed || id === null || panel != null) return;
				const row = list.byId[id];
				if (!row || row.running || work.archivedSessionIds.includes(id)) return;
				const binding = sessions.binding?.(id);
				const resync = binding?.session.resync;
				if (!binding || typeof resync !== "function") return;
				return {
					session: binding.session,
					input: conversationService()?.input.for(binding.ctx).state,
					resync
				};
			}
			function activeRefreshTarget(id) {
				if (snapshot.activeId !== id) return;
				const list = sessions.list.getSnapshot();
				if (currentSession(list, hostActive) !== id) return;
				return refreshTarget(id, list, workspaces.list.getSnapshot(), activePanel());
			}
			function refreshAllowed(id, target) {
				if (!target || movingBlanks.has(id)) return false;
				const state = target.session.getSnapshot();
				const phase = target.input?.getSnapshot().phase;
				return !state.running && !state.removed && !state.awaitingFirstTurn && !state.pendingSubmissions?.length && (state.openState === "open" || state.openState === "error") && phase !== "adjudicating" && phase !== "submitting" && phase !== "sending";
			}
			function watchRefreshTarget(id, target) {
				if (refreshWatch?.id === id && refreshWatch.target.session === target?.session && refreshWatch.target.input === target?.input) return;
				refreshWatch?.stop();
				refreshWatch = void 0;
				if (id === null || !target) return;
				const update = () => {
					if ((!refreshes.has(id) && refreshAllowed(id, target)) !== (snapshot.refreshableId === id)) schedule();
				};
				const stopSession = target.session.subscribe?.(update);
				const stopInput = target.input?.subscribe(update);
				refreshWatch = {
					id,
					target,
					stop() {
						stopSession?.();
						stopInput?.();
					}
				};
			}
			function canRefresh(id) {
				return !refreshes.has(id) && refreshAllowed(id, activeRefreshTarget(id));
			}
			function refresh(id) {
				const pending = refreshes.get(id);
				if (pending) return pending;
				const attempt = Promise.resolve().then(async () => {
					const target = activeRefreshTarget(id);
					if (!target || !refreshAllowed(id, target)) throw new Error("The conversation is unavailable for refresh.");
					const { session, resync } = target;
					await resync.call(session);
					if (session.getSnapshot().openState !== "open") throw new Error("Could not refresh the conversation.");
				}).finally(() => {
					refreshes.delete(id);
					schedule();
				});
				refreshes.set(id, attempt);
				schedule();
				return attempt;
			}
			function neighborAfterClose(state, index, owner = state.tabs[index].workspaceId, closing) {
				const { tabs, restoringTabIds } = state;
				const neighbors = (index < 0 ? tabs : [...tabs.slice(index + 1), ...tabs.slice(0, index).reverse()]).filter((tab) => !restoringTabIds?.has(tab.id) && !closing?.has(tab.id));
				return (neighbors.find((tab) => tab.workspaceId === owner) ?? neighbors.find((tab) => !collapsedWorkspaceIds.includes(tab.workspaceId)) ?? neighbors[0])?.id ?? null;
			}
			function panelAfterLastSession(preferred = activePanel()) {
				const panels = navigation?.getSnapshot();
				if (preferred && preferred !== "dsh-tab-bar-empty" && (!panels || panels.some((tab) => tab.id === preferred))) return preferred;
				return panels?.find((tab) => !snapshot.restoringPanelIds?.has(tab.id))?.id;
			}
			function commitClosed(closed) {
				if (!closed.size) return;
				const open = new Set(ids);
				const committed = [...closed.values()].filter((entry) => open.has(entry.tab.id));
				if (committed.length) history = committed.concat(history);
				ids = ids.filter((id) => !closed.has(id));
			}
			function close(id) {
				if (disposed) return;
				sync();
				const index = snapshot.tabs.findIndex((tab) => tab.id === id);
				if (index < 0) return;
				if (id === snapshot.activeId || snapshot.tabs.length === 1) {
					const target = neighborAfterClose(snapshot, index);
					navigateEditedSession(target, true, target === null ? panelAfterLastSession() : void 0);
				}
				commitClosed(closeBatch(snapshot.tabs, /* @__PURE__ */ new Set([id]), pendingOwners));
				sync();
			}
			function selectAfterPaint(change, target, openPage, remainingPanel) {
				change.unsubscribe?.();
				const previous = awaitingSelection?.signal.aborted ? void 0 : awaitingSelection;
				const signal = layout.beginNavigation();
				if (previous) previous.signal = signal;
				change.target = target;
				change.fromFork = void 0;
				if (change.restore && !displayed.tabs.some((tab) => tab.id === target)) change.restore = void 0;
				change.remainingPanel = remainingPanel;
				change.openPage = openPage;
				const interrupted = () => {
					change.target = void 0;
					change.restore = void 0;
					change.openPage = false;
					publish();
				};
				signal.addEventListener("abort", interrupted, { once: true });
				change.unsubscribe = () => signal.removeEventListener("abort", interrupted);
			}
			function navigateEditedSession(target, keepPage, remainingPanel) {
				const current = currentSession(sessions.list.getSnapshot(), hostActive);
				const previous = new Set(awaitingSelection?.previous);
				previous.add(current);
				previous.add(null);
				if (awaitingSelection) previous.add(awaitingSelection.id);
				const previousGroup = previousGroupSelection;
				if (keepPage) previousGroupSelection = target;
				try {
					navigate(target, keepPage, remainingPanel);
				} catch (error) {
					previousGroupSelection = previousGroup;
					throw error;
				}
				if (target !== null && currentSession(sessions.list.getSnapshot(), current) !== target) awaitingSelection = {
					id: target,
					previous,
					signal: layout.beginNavigation()
				};
				else awaitingSelection = void 0;
			}
			function departureAfterClose(closed) {
				const list = sessions.list.getSnapshot();
				const current = currentSession(list, hostActive);
				const departure = closedOnDeparture?.id === current ? closedOnDeparture : void 0;
				if (!current || !departure && !closed?.has(current)) return;
				const anchor = departure ? departure.neighbor : current;
				const archived = new Set(workspaces.list.getSnapshot().archivedSessionIds);
				const available = (id) => id !== current && !closed?.has(id) && !archived.has(id) && (list.phase !== "ready" || list.byId[id] !== void 0);
				if (anchor && available(anchor) && ids.includes(anchor)) return departure;
				const tabs = snapshot.tabs.filter((tab) => tab.id === anchor || available(tab.id));
				const index = tabs.findIndex((tab) => tab.id === anchor);
				const owner = tabs[index]?.workspaceId ?? ownerOf(current, list);
				return {
					id: current,
					neighbor: neighborAfterClose({
						...snapshot,
						tabs
					}, index, owner)
				};
			}
			function currentEdits() {
				return edits ??= {
					closed: /* @__PURE__ */ new Map(),
					backgroundClosed: /* @__PURE__ */ new Map(),
					openPage: false,
					revision: 0
				};
			}
			function keepNewPins(change) {
				if (!change.bulkClosed?.size) return;
				for (const id of workspaces.list.getSnapshot().pinnedSessionIds ?? []) {
					if (!change.bulkClosed.has(id) || !change.closed.delete(id)) continue;
					change.backgroundClosed.delete(id);
					if (!change.openPage && snapshot.activeId === id) change.target = void 0;
					else if (change.target === null) change.target = id;
				}
			}
			async function applyAfterPaint(change, afterPaint) {
				const revision = ++change.revision;
				publish();
				try {
					await afterPaint();
					if (disposed || edits !== change || change.revision !== revision) return;
					change.unsubscribe?.();
					keepNewPins(change);
					const { target, plan } = projectSelection(change);
					if (target !== void 0) {
						if (change.fromFork && !isForkSource(change.fromFork, target)) throw new Error("Fork source unavailable");
						const remaining = change.remainingPanel && panelAfterLastSession(change.remainingPanel);
						navigateEditedSession(target, !change.openPage, target === null ? remaining ?? "dsh-tab-bar-empty" : void 0);
					} else closedOnDeparture = departureAfterClose(change.closed);
					commitClosed(change.closed);
					if (plan && target !== void 0) {
						ids = plan.tabs.map((tab) => tab.id);
						for (const { tab, pendingOwner } of plan.restored) if (pendingOwner) pendingOwners.set(tab.id, pendingOwner);
					}
				} catch (error) {
					if (!disposed && edits === change && change.revision === revision) commitClosed(change.backgroundClosed);
					throw error;
				} finally {
					if (edits === change && change.revision === revision) {
						change.unsubscribe?.();
						edits = void 0;
						if (!disposed) {
							sync();
							publish();
						}
					}
				}
			}
			function restoreClosedAfterPaint(target, afterPaint) {
				if (disposed) return Promise.resolve();
				sync();
				if (displayed.tabs.length || displayed.closingLastTab || displayed.creatingWorkspace != null || navigation?.getSnapshot().length) return Promise.resolve();
				const batch = typeof target === "symbol";
				if (batch && target !== lastClosedBatch?.id) return Promise.resolve();
				const entries = history.filter((entry) => batch ? entry.batch === target : entry.tab.id === target);
				const id = entries[0]?.tab.id;
				if (!id || !sessions.list.getSnapshot().byId[id]) return Promise.resolve();
				const change = currentEdits();
				selectAfterPaint(change, id, true);
				change.restore = entries;
				return applyAfterPaint(change, afterPaint);
			}
			function isForkSource(child, source) {
				const archived = new Set(workspaces.list.getSnapshot().archivedSessionIds);
				return forkSource(child, sessions.list.getSnapshot(), archived)?.id === source;
			}
			function openAfterPaint(id, afterPaint, fromFork) {
				if (disposed) return Promise.resolve();
				if (fromFork && !isForkSource(fromFork, id)) return Promise.reject(/* @__PURE__ */ new Error("Fork source unavailable"));
				const change = currentEdits();
				change.closed.delete(id);
				change.backgroundClosed.delete(id);
				change.bulkClosed?.delete(id);
				selectAfterPaint(change, id, true);
				change.fromFork = fromFork;
				return applyAfterPaint(change, afterPaint);
			}
			function closeTabsAfterPaint(mode, closing, target, afterPaint, remainingPanel) {
				const change = currentEdits();
				const navigateOnClose = target !== void 0 && !displayed.isCreatingTabSelected;
				if (navigateOnClose) selectAfterPaint(change, target, change.openPage, remainingPanel);
				const batch = closeBatch(displayed.tabs, closing, pendingOwners);
				if (mode === "bulk") {
					change.bulkClosed ??= /* @__PURE__ */ new Set();
					for (const id of batch.keys()) change.bulkClosed.add(id);
				}
				change.closed = new Map([...batch, ...change.closed]);
				if (!navigateOnClose) change.backgroundClosed = new Map([...batch, ...change.backgroundClosed]);
				return applyAfterPaint(change, afterPaint);
			}
			function closeWithNeighborAfterPaint(mode, closing, afterPaint, remainingPanel) {
				const { tabs, activeId } = displayed;
				const index = tabs.findIndex((tab) => closing.has(tab.id));
				if (disposed || index < 0) return Promise.resolve();
				const target = closing.size === tabs.length || activeId !== null && closing.has(activeId) ? neighborAfterClose(displayed, index, tabs[index].workspaceId, closing) : void 0;
				return closeTabsAfterPaint(mode, closing, target, afterPaint, target === null && remainingPanel !== null ? panelAfterLastSession(remainingPanel) : void 0);
			}
			function closeAfterPaint(id, afterPaint, remainingPanel) {
				return closeWithNeighborAfterPaint("single", /* @__PURE__ */ new Set([id]), afterPaint, remainingPanel);
			}
			function closeGroupAfterPaint(workspaceId, afterPaint, remainingPanel) {
				if (!workspaceId) return Promise.resolve();
				const { tabs, restoringTabIds } = displayed;
				return closeWithNeighborAfterPaint("bulk", new Set(tabs.filter((tab) => canBulkClose(tab) && tab.workspaceId === workspaceId && !restoringTabIds?.has(tab.id)).map((tab) => tab.id)), afterPaint, remainingPanel);
			}
			function tabsToRight(state, id, sameGroup) {
				const { tabs, restoringTabIds } = state;
				const index = tabs.findIndex((tab) => tab.id === id);
				if (index < 0) return /* @__PURE__ */ new Set();
				const owner = tabs[index].workspaceId;
				return new Set(tabs.slice(index + 1).filter((tab) => canBulkClose(tab) && !restoringTabIds?.has(tab.id) && (!sameGroup || tab.workspaceId === owner)).map((tab) => tab.id));
			}
			function closeToRightAfterPaint(id, sameGroup, afterPaint) {
				const closing = tabsToRight(displayed, id, sameGroup);
				if (disposed || !closing.size) return Promise.resolve();
				return closeTabsAfterPaint("bulk", closing, displayed.activeId !== null && closing.has(displayed.activeId) ? id : void 0, afterPaint);
			}
			function closeToRight(id, sameGroup) {
				if (disposed) return;
				sync();
				const closing = tabsToRight(snapshot, id, sameGroup);
				if (!closing.size) return;
				if (snapshot.activeId !== null && closing.has(snapshot.activeId)) navigateEditedSession(id, true);
				commitClosed(closeBatch(snapshot.tabs, closing, pendingOwners));
				sync();
			}
			function sharedReadAllowed(id, watching) {
				if (!statusSource?.mark || !statusSource.readingReady?.getSnapshot()) return false;
				let access = readAccess.get(id);
				if (!access) {
					const source = ctx.get?.("remoteAccess")?.source("session", id, "sessionStatus/mark");
					if (!source) return true;
					access = {
						source,
						stop: source.subscribe(() => schedule())
					};
					readAccess.set(id, access);
				}
				watching.add(id);
				return access.source.getSnapshot();
			}
			async function markRead(id, expected) {
				if (disposed) return;
				if (queued) sync();
				const tab = snapshot.tabs.find((tab) => tab.id === id);
				if (!tab?.canMarkRead || tabState(tab) !== expected || edits?.closed.has(id)) return;
				const pending = pendingReads.get(id);
				if (pending) return pending;
				const source = statusSource;
				if (source?.getSnapshot().get(id)?.completionUnread) {
					if (!source.mark) return;
					const write = source.mark(id, false);
					pendingReads.set(id, write);
					try {
						await write;
						if (pendingReads.get(id) !== write) return;
					} finally {
						if (pendingReads.get(id) === write) pendingReads.delete(id);
					}
				}
				if (!source) {
					const row = sessions.list.getSnapshot().byId[id];
					if (row?.completed) dismissedCompletions.set(id, row.updatedAt);
				}
				const panel = panelUnread.delete(id);
				if (finishedUnseen.delete(id) || panel) sync();
			}
			function pinAccess(id, pinned) {
				const work = workspaces.list.getSnapshot();
				const method = pinned ? "pinSession" : "unpinSession";
				if (!work.pinnedSessionIds || !uiWorkspace[method] || work.archivedSessionIds.includes(id)) return noPinAccess;
				const access = ctx.get?.("remoteAccess");
				return access ? access.source("session", id, `workspace/${method}`) : unrestrictedPinAccess;
			}
			async function setPinned(id, pinned) {
				if (disposed || pendingPins.has(id)) return;
				sync();
				const source = snapshot.tabs.find((tab) => tab.id === id);
				if (!source || !!source.pinned === pinned || edits?.closed.has(id) || snapshot.restoringTabIds?.has(id)) return;
				if (!pinAccess(id, pinned).getSnapshot()) return;
				pendingPins.add(id);
				try {
					sync();
					if (pinned) await uiWorkspace.pinSession(id);
					else await uiWorkspace.unpinSession(id);
				} finally {
					pendingPins.delete(id);
					sync();
				}
			}
			function move(id, toIndex) {
				if (disposed || !Number.isInteger(toIndex)) return;
				sync();
				const source = snapshot.tabs.find((tab) => tab.id === id);
				const target = snapshot.tabs[Math.max(0, Math.min(snapshot.tabs.length - 1, toIndex))];
				if (!source || !target || source.id === target.id || source.workspaceId !== target.workspaceId || source.pinned !== target.pinned) return;
				const group = snapshot.tabs.filter((tab) => tab.workspaceId === source.workspaceId).map((tab) => tab.id);
				const slots = new Set(group);
				const to = group.indexOf(target.id);
				group.splice(group.indexOf(source.id), 1);
				group.splice(to, 0, source.id);
				let index = 0;
				ids = ids.map((key) => slots.has(key) ? group[index++] : key);
				sync();
			}
			function blankDropAllowed(id, workspaceId) {
				const list = sessions.list.getSnapshot();
				const row = list.byId[id];
				const work = workspaces.list.getSnapshot();
				const owner = ownerOf(id, list);
				return !disposed && !!conversationService()?.input && ids.includes(id) && row?.blank === true && !row.running && row.origin !== "subagent" && !work.archivedSessionIds.includes(id) && work.items.some((workspace) => workspace.workspaceId !== owner && (workspaceId === void 0 || workspace.workspaceId === workspaceId));
			}
			function canMoveBlank(id, workspaceId) {
				return !movingBlanks.has(id) && blankDropAllowed(id, workspaceId);
			}
			function readBlankDraft(id) {
				const scope = sessions.scope?.(id);
				const state = scope && sessions.sessionOf?.(scope)?.getSnapshot();
				const input = scope && conversationService()?.input.for(scope);
				const draft = input?.state.getSnapshot();
				if (!state?.blank || state.running || state.removed || state.awaitingFirstTurn || state.pendingSubmissions?.length || !input || !draft || draft.phase !== "plain" && draft.phase !== "claimed" || draft.queue.length) throw new Error("The conversation is no longer available as a blank draft.");
				const draftDocument = input.draftSnapshot;
				if (!draftDocument && (draft.occurrences?.length || draft.phase === "claimed")) throw new Error("The host cannot transfer a structured draft.");
				return {
					input,
					draftDocument,
					text: draftDocument?.text ?? draft.draft,
					hasStructure: !!draftDocument && Boolean(draftDocument.references.length || draftDocument.quotes?.length || draftDocument.command !== void 0),
					attachmentIds: draft.attachmentIds
				};
			}
			async function moveBlank(id, workspaceId, beforeLanding, beforeId) {
				if (!canMoveBlank(id, workspaceId)) return;
				movingBlanks.add(id);
				schedule();
				let sourceRef;
				let targetRef;
				try {
					sourceRef = sessions.retain?.(id, { source: "dsh-tab-bar" });
					await sourceRef?.ready;
					if (!blankDropAllowed(id, workspaceId)) return;
					readBlankDraft(id);
					const targetId = await sessions.create({ workspaceId });
					if (!blankDropAllowed(id, workspaceId)) return;
					targetRef = sessions.retain?.(targetId, { source: "dsh-tab-bar" });
					await targetRef?.ready;
					if (!blankDropAllowed(id, workspaceId)) return;
					const from = readBlankDraft(id);
					const to = readBlankDraft(targetId);
					if (to.text || to.hasStructure || to.attachmentIds.length) throw new Error("The destination already has a draft.");
					if (from.hasStructure && !to.draftDocument) throw new Error("The host cannot transfer a structured draft.");
					const { attachmentIds } = from;
					const draft = to.draftDocument ? from.draftDocument ?? from.text : from.text;
					const hasDraft = Boolean(from.text || from.hasStructure);
					const conversation = conversationService();
					if (attachmentIds.length && !conversation?.rebindDraftFiles) throw new Error("The host cannot transfer draft attachments.");
					const activate = snapshot.activeId === id;
					let attachmentsAdded = false;
					let draftAttempted = false;
					try {
						if (attachmentIds.length) {
							if (!to.input.addAttachments(attachmentIds)) throw new Error("The destination refused the attachments.");
							attachmentsAdded = true;
							conversation?.rebindDraftFiles?.(targetId, attachmentIds, true);
						}
						if (hasDraft) {
							draftAttempted = true;
							to.input.setDraft(draft);
						}
						beforeLanding?.(targetId);
						if (activate) navigate(targetId, true);
					} catch (error) {
						try {
							if (draftAttempted) to.input.setDraft("");
						} finally {
							if (attachmentsAdded) try {
								conversation?.rebindDraftFiles?.(id, attachmentIds, true);
							} finally {
								for (const attachment of attachmentIds) to.input.removeAttachment(attachment);
							}
						}
						throw error;
					}
					if (hasDraft) from.input.setDraft("");
					for (const attachment of attachmentIds) from.input.removeAttachment(attachment);
					pendingOwners.set(targetId, workspaceId);
					if (beforeId === void 0) ids = ids.map((open) => open === id ? targetId : open);
					else {
						ids = ids.filter((open) => open !== id && open !== targetId);
						const anchor = beforeId && ownerOf(beforeId, sessions.list.getSnapshot()) === workspaceId ? ids.indexOf(beforeId) : -1;
						ids.splice(anchor >= 0 ? anchor : ids.length, 0, targetId);
					}
					recent = recent.map((open) => open === id ? targetId : open);
					if (targetRef && !references.has(targetId)) {
						references.set(targetId, targetRef);
						targetRef = void 0;
					}
					sync();
				} finally {
					sourceRef?.release();
					targetRef?.release();
					movingBlanks.delete(id);
					schedule();
				}
			}
			function toggleGroup(workspaceId) {
				if (disposed) return;
				sync();
				if (!workspaceId || !groupOrder.has(workspaceId)) return;
				if (collapsedWorkspaceIds.includes(workspaceId)) collapsedWorkspaceIds = collapsedWorkspaceIds.filter((id) => id !== workspaceId);
				else collapsedWorkspaceIds = [...collapsedWorkspaceIds, workspaceId];
				sync();
			}
			async function create(workspaceId, afterPaint) {
				if (disposed) return;
				const list = sessions.list.getSnapshot();
				const work = workspaces.list.getSnapshot();
				if (workspaceId !== void 0 && !work.items.some((item) => item.workspaceId === workspaceId)) throw new Error("The selected workspace is no longer available.");
				const current = edits || awaitingSelection ? displayed.activeId : currentSession(list, hostActive);
				const target = workspaceId ?? defaultWorkspace(current, list, work);
				foreground?.unsubscribe();
				const navigation = layout.beginNavigation();
				const order = ++nextCreation;
				pendingCreations.set(order, target ?? "");
				let loadingTimer;
				let foregroundSignal = navigation;
				const unsubscribe = () => {
					clearTimeout(loadingTimer);
					foregroundSignal.removeEventListener("abort", interrupted);
				};
				const interrupted = () => {
					if (foreground?.order !== order) return;
					unsubscribe();
					foreground = void 0;
					publishCreation();
				};
				foreground = {
					order,
					showLoadingPage: false,
					unsubscribe
				};
				navigation.addEventListener("abort", interrupted, { once: true });
				try {
					publishCreation();
					if (afterPaint) await afterPaint();
					if (disposed) return;
					if (foreground?.order === order) loadingTimer = setTimeout(() => {
						if (foreground?.order !== order) return;
						foreground.showLoadingPage = true;
						publishCreation();
					}, CREATION_LOADING_DELAY_MS);
					const id = await sessions.create(target ? { workspaceId: target } : {});
					unsubscribe();
					if (disposed) return;
					if (target) pendingOwners.set(id, target);
					if (!ids.includes(id)) {
						const after = ids.findIndex((other) => (creationOrder.get(other) ?? -1) > order);
						if (after < 0) ids.push(id);
						else ids.splice(after, 0, id);
					}
					creationOrder.set(id, order);
					if (!navigation.aborted) {
						navigateEditedSession(id, false);
						if (foreground?.order === order && awaitingSelection?.id === id) {
							awaitingSelection.creation = order;
							foregroundSignal = awaitingSelection.signal;
							foregroundSignal.addEventListener("abort", interrupted, { once: true });
						}
					}
				} catch (error) {
					if (!disposed && !navigation.aborted && foreground?.order === order) {
						const departure = departureAfterClose(edits?.closed);
						if (departure) {
							unsubscribe();
							try {
								navigateEditedSession(departure.neighbor, true, departure.neighbor === null ? panelAfterLastSession() : void 0);
								closedOnDeparture = void 0;
							} catch {}
						}
					}
					throw error;
				} finally {
					if (awaitingSelection?.creation !== order) {
						unsubscribe();
						if (foreground?.order === order) foreground = void 0;
					}
					pendingCreations.delete(order);
					if (!pendingCreations.size) creationOrder.clear();
					const before = displayed;
					sync();
					if (!disposed && displayed === before && target) publish();
				}
			}
			return {
				getSnapshot: () => displayed,
				subscribeTaskRequests(notify) {
					if (disposed) return () => {};
					requestListeners.add(notify);
					return () => {
						requestListeners.delete(notify);
					};
				},
				getWorkspaceSessions,
				getSessionUpdatedAt: (id) => sessions.list.getSnapshot().byId[id]?.updatedAt,
				subscribeWorkspaceSessions(notify) {
					if (disposed) return () => {};
					workspaceSessionListeners.add(notify);
					return () => {
						workspaceSessionListeners.delete(notify);
						if (!workspaceSessionListeners.size) workspaceSessionCache.clear();
					};
				},
				subscribe: (notify) => {
					if (disposed) return () => {};
					listeners.add(notify);
					return () => {
						listeners.delete(notify);
					};
				},
				observePanel(id) {
					if (layout.panelInfo) return;
					if (id === null && observedPanel !== void 0 && closedOnDeparture?.startup) closedOnDeparture = void 0;
					else if (observedPanel === id) return;
					observedPanel = id;
					schedule();
				},
				beginPanelNavigation() {
					panelNavigation = layout.beginNavigation();
					return panelNavigation;
				},
				selectPanel(id) {
					if (id === null && closedOnDeparture && currentSession(sessions.list.getSnapshot(), hostActive) === closedOnDeparture.id) {
						navigateEditedSession(snapshot.activeId, false);
						closedOnDeparture = void 0;
						sync();
					} else layout.selectPanel(id);
				},
				open,
				openAfterPaint,
				restoreClosedAfterPaint,
				canRefresh,
				refresh,
				close,
				closeAfterPaint,
				closeGroupAfterPaint,
				closeToRight,
				closeToRightAfterPaint,
				pinAccess,
				setPinned,
				markRead,
				move,
				canMoveBlank,
				moveBlank,
				toggleGroup,
				create,
				followStatus(source) {
					if (disposed) return () => {};
					stopStatus?.();
					statusSource = source;
					const stop = source.subscribe(schedule);
					const stopReady = source.readingReady?.subscribe(schedule);
					const detach = () => {
						if (stopStatus !== detach) return;
						stop();
						stopReady?.();
						for (const access of readAccess.values()) access.stop();
						readAccess.clear();
						pendingReads.clear();
						stopStatus = void 0;
						statusSource = void 0;
						schedule();
					};
					stopStatus = detach;
					sync();
					return detach;
				},
				followPendingInteractions(source) {
					if (disposed) return () => {};
					pendingSource = source;
					const stop = source.subscribe(schedule);
					sync();
					return () => {
						stop();
						if (pendingSource !== source) return;
						pendingSource = void 0;
						schedule();
					};
				},
				dispose() {
					if (disposed) return;
					disposed = true;
					stopStatus?.();
					foreground?.unsubscribe();
					foreground = void 0;
					pendingCreations.clear();
					if (snapshot.creatingWorkspace !== null || snapshot.foregroundCreation !== null) {
						snapshot = {
							...snapshot,
							...creationProjection()
						};
						displayed = snapshot;
					}
					edits?.unsubscribe?.();
					edits = void 0;
					stopPanelWait();
					stopWatchingPanels?.();
					coveredWatch?.stop();
					refreshWatch?.stop();
					refreshWatch = void 0;
					for (const stop of stops) stop();
					listeners.clear();
					requestListeners.clear();
					requestHistory.clear();
					workspaceSessionListeners.clear();
					workspaceSessionCache.clear();
					for (const ref of references.values()) ref.release();
					references.clear();
				}
			};
		}
		// src/client/afterPaint.ts
		/** Give the strip a paint opportunity before asking the host to change pages. */
		function afterPaint() {
			return new Promise((resolve) => {
				const frame = requestAnimationFrame(() => {
					window.clearTimeout(fallback);
					window.setTimeout(resolve, 0);
				});
				const fallback = window.setTimeout(() => {
					cancelAnimationFrame(frame);
					resolve();
				}, 80);
			});
		}
		// src/client/PinIcon.tsx
		function PinIcon({ className }) {
			return /* @__PURE__ */ (0, react_jsx_runtime.jsxs)("svg", {
				className,
				"aria-hidden": "true",
				width: "15",
				height: "15",
				viewBox: "0 0 16 16",
				fill: "none",
				stroke: "currentColor",
				strokeWidth: "1.4",
				strokeLinecap: "round",
				strokeLinejoin: "round",
				children: [/* @__PURE__ */ (0, react_jsx_runtime.jsx)("path", {
					d: "M5 2h6l-1 5 2.5 2.5v1h-9v-1L6 7Z",
					fill: "currentColor"
				}), /* @__PURE__ */ (0, react_jsx_runtime.jsx)("path", { d: "M8 10.5V14" })]
			});
		}
		// \0dsh-css:src/client/empty.module.css?2068cadd25.mjs
		const css$5 = ".Yv-TeG_panel{flex-direction:column;min-width:0;height:100%;min-height:0;display:flex}.Yv-TeG_content{text-align:center;flex-direction:column;flex:1;justify-content:center;align-items:center;min-height:0;padding:24px;display:flex}.Yv-TeG_title{color:var(--dsw-alias-label-primary,inherit);margin:0;font-size:18px;font-weight:600}.Yv-TeG_hint{color:var(--dsw-alias-label-secondary,GrayText);margin:6px 0 0;font-size:14px;line-height:1.5}.Yv-TeG_history{overscroll-behavior:contain;width:min(100%,360px);max-height:320px;color:var(--dsw-alias-label-primary,CanvasText);margin-block-start:24px;line-height:1.45;overflow:auto}.Yv-TeG_history h3{text-align:start;color:var(--dsw-alias-label-secondary,GrayText);margin:0 10px 4px;font-size:12px}.Yv-TeG_history button{box-sizing:border-box;text-align:start;width:100%;font:inherit;color:inherit;cursor:pointer;background:0 0;border:none;border-radius:8px;align-items:center;gap:10px;padding:6px 11px;font-size:13px;font-weight:500;display:flex}.Yv-TeG_history button:hover{background:var(--dsw-alias-interactive-bg-hover,color-mix(in srgb, currentColor 7%, transparent))}.Yv-TeG_history button:focus-visible{outline:2px solid var(--dsw-focus-ring-color,Highlight);outline-offset:-2px}.Yv-TeG_history svg{flex:none}.Yv-TeG_history button.Yv-TeG_batch{color:var(--dsw-alias-state-business-primary,Highlight)}.Yv-TeG_caption{flex:1;min-width:0}.Yv-TeG_caption span,.Yv-TeG_caption small{text-overflow:ellipsis;white-space:nowrap;display:block;overflow:hidden}.Yv-TeG_caption small{color:var(--dsw-alias-label-secondary,GrayText);font-size:12px;font-weight:400}.Yv-TeG_history button:not(.Yv-TeG_batch) svg{color:var(--dsw-alias-label-secondary,GrayText)}";
		const tagId$5 = "dsh-tab-bar/empty.module.css";
		if (typeof document !== "undefined" && document.querySelector("style[data-plugin-css=" + JSON.stringify(tagId$5) + "]") === null) {
			const tag = document.createElement("style");
			tag.dataset.plugin = "dsh-tab-bar";
			tag.dataset.pluginCss = tagId$5;
			tag.textContent = css$5;
			document.head.appendChild(tag);
		}
		var empty_module_css_2068cadd25_default = {
			"batch": "Yv-TeG_batch",
			"caption": "Yv-TeG_caption",
			"content": "Yv-TeG_content",
			"hint": "Yv-TeG_hint",
			"history": "Yv-TeG_history",
			"panel": "Yv-TeG_panel",
			"title": "Yv-TeG_title"
		};
		// src/client/EmptyPanel.tsx
		function RestoreIcon() {
			return /* @__PURE__ */ (0, react_jsx_runtime.jsx)("svg", {
				"aria-hidden": "true",
				width: "16",
				height: "16",
				viewBox: "0 0 16 16",
				fill: "none",
				stroke: "currentColor",
				strokeWidth: "1.5",
				strokeLinecap: "round",
				strokeLinejoin: "round",
				children: /* @__PURE__ */ (0, react_jsx_runtime.jsx)("path", { d: "M2 3v4h4M2.3 7a5.8 5.8 0 1 1 .9 4M8 5v3l2 1" })
			});
		}
		function EmptyPanel({ t, controller, navigation }) {
			const { tabs, workspaces, recentlyClosed, lastClosedBatch, creatingWorkspace, closingLastTab } = (0, react.useSyncExternalStore)(controller.subscribe, controller.getSnapshot);
			const panels = (0, react.useSyncExternalStore)(navigation.subscribe, navigation.getSnapshot);
			const showHistory = !tabs.length && !panels.length && creatingWorkspace == null && !closingLastTab && recentlyClosed.length > 0;
			const [failed, setFailed] = (0, react.useState)(false);
			async function restore(target) {
				setFailed(false);
				try {
					await controller.restoreClosedAfterPaint(target, afterPaint);
				} catch {
					setFailed(true);
				}
			}
			return /* @__PURE__ */ (0, react_jsx_runtime.jsx)("div", {
				"data-dsh-tab-bar-empty": "",
				className: empty_module_css_2068cadd25_default.panel,
				children: /* @__PURE__ */ (0, react_jsx_runtime.jsxs)("div", {
					className: empty_module_css_2068cadd25_default.content,
					children: [
						/* @__PURE__ */ (0, react_jsx_runtime.jsx)("h2", {
							className: empty_module_css_2068cadd25_default.title,
							children: t("empty.title")
						}),
						/* @__PURE__ */ (0, react_jsx_runtime.jsx)("p", {
							className: empty_module_css_2068cadd25_default.hint,
							children: t("empty.hint")
						}),
						showHistory && /* @__PURE__ */ (0, react_jsx_runtime.jsxs)("section", {
							className: empty_module_css_2068cadd25_default.history,
							children: [
								/* @__PURE__ */ (0, react_jsx_runtime.jsx)("h3", { children: t("empty.recent") }),
								lastClosedBatch && /* @__PURE__ */ (0, react_jsx_runtime.jsxs)("button", {
									type: "button",
									className: empty_module_css_2068cadd25_default.batch,
									"data-dsh-tab-bar": "restore-batch",
									onClick: () => void restore(lastClosedBatch.id),
									children: [/* @__PURE__ */ (0, react_jsx_runtime.jsx)(RestoreIcon, {}), t("empty.restoreBatch", { count: lastClosedBatch.size })]
								}),
								recentlyClosed.map((tab) => {
									const title = tab.title.trim() || t("tab.untitled");
									const workspace = workspaces.find((item) => item.id === tab.workspaceId)?.name ?? (tab.workspaceId || t("workspace.ungrouped"));
									const label = [
										t("empty.restore", { name: title }),
										workspace,
										tab.pinned && t("tabs.pinned")
									].filter(Boolean).join(" · ");
									return /* @__PURE__ */ (0, react_jsx_runtime.jsxs)("button", {
										type: "button",
										"data-tab-choice": tab.id,
										title: label,
										"aria-label": label,
										onClick: () => void restore(tab.id),
										children: [
											/* @__PURE__ */ (0, react_jsx_runtime.jsx)(RestoreIcon, {}),
											/* @__PURE__ */ (0, react_jsx_runtime.jsxs)("span", {
												className: empty_module_css_2068cadd25_default.caption,
												children: [/* @__PURE__ */ (0, react_jsx_runtime.jsx)("span", { children: title }), /* @__PURE__ */ (0, react_jsx_runtime.jsx)("small", { children: workspace })]
											}),
											tab.pinned && /* @__PURE__ */ (0, react_jsx_runtime.jsx)(PinIcon, {})
										]
									}, tab.id);
								})
							]
						}),
						failed && /* @__PURE__ */ (0, react_jsx_runtime.jsx)("p", {
							role: "alert",
							className: empty_module_css_2068cadd25_default.hint,
							children: t("error.open")
						})
					]
				})
			});
		}
		// src/client/tabMenu.ts
		const SOURCE = "dsh-tab-bar";
		/** Visible label of one menu row, skipping its icon and shortcut keycaps. */
		function menuRowLabel(button) {
			for (const child of button.children) {
				if (child.tagName !== "SPAN") continue;
				if (child.querySelector("svg, kbd")) continue;
				const text = child.textContent?.trim();
				if (text) return text;
			}
			return "";
		}
		/** Only tab-originated commands need the strip's pending pin and fork placement logic. */
		function listenForTabAction(sourceId, options, menus, lifetime) {
			if (typeof document === "undefined") return () => {};
			const opener = document.activeElement;
			const select = (event) => {
				const button = event.target instanceof Element ? event.target.closest("button[role=\"menuitem\"]") : null;
				const menu = button?.closest("[role=\"menu\"]");
				if (!button || !menu?.hasAttribute("data-context-menu") || button.disabled || button.getAttribute("aria-disabled") === "true" || button.closest("[hidden], [inert]")) return;
				const label = menuRowLabel(button);
				const { fork, pin } = options;
				const pinning = pin && label === pin.translate("menu.pinSession");
				if (pinning) {
					if (!pin.controller.pinAccess(sourceId, true).getSnapshot()) return;
				} else if (!fork || label !== fork.translate("menu.fork") || !fork.allowed(sourceId)) return;
				const glyph = pinning ? "dsw-icon-pin-outline-regular" : "dsw-icon-branch-outline-regular";
				const candidates = [...menu.querySelectorAll("button[role=\"menuitem\"]")].filter((row) => {
					if (menuRowLabel(row) !== label || row.hasAttribute("aria-haspopup") || row.closest("[data-slot=\"contextMenu.content\"]")) return false;
					const icon = row.querySelector("[data-slot=\"contextMenu.icon\"]");
					if (!icon?.querySelector(`svg[data-icon="${glyph}"]`)) return false;
					const owner = icon.getAttribute("data-plugin");
					return owner === null || owner === "@deepseek-ai/dsh-client-ui-workspace";
				});
				if (candidates.length !== 1 || candidates[0] !== button) return;
				event.preventDefault();
				event.stopPropagation();
				menus.close();
				if (opener instanceof HTMLElement && opener.isConnected && menu.contains(document.activeElement)) opener.focus({ preventScroll: true });
				if (pinning) pin.controller.setPinned(sourceId, true).catch(() => {
					if (!lifetime.aborted) menus.notify(pin.translate("toast.pinFailed"));
				});
				else if (fork) openFork(fork);
			};
			async function openFork(fork) {
				try {
					const childId = await fork.create(sourceId);
					if (!lifetime.aborted) fork.open(childId, sourceId);
				} catch (error) {
					if (lifetime.aborted) return;
					if (error?.rpcError?.code === "session/migration-required") menus.notify(fork.translate("toast.forkRequiresOpen"), false, {
						label: fork.translate("toast.openForkSource"),
						run: () => {
							if (lifetime.aborted) return;
							if (fork.isArchived(sourceId)) menus.notify(fork.translate("toast.archivedNotOpenable"));
							else fork.open(sourceId);
						}
					});
					else menus.notify(fork.translate("shortcut.forkFailed"));
				}
			}
			document.addEventListener("click", select, true);
			return () => document.removeEventListener("click", select, true);
		}
		function createTabMenuBridge(options) {
			let host;
			let provider;
			return {
				isOpen: () => host?.active?.getSnapshot() != null,
				open(sessionId, displayTitle, point) {
					if (!host) return false;
					host.open({
						kind: "session",
						value: {
							sessionId,
							displayTitle,
							source: SOURCE
						}
					}, point);
					return true;
				},
				provide(next) {
					provider = next;
				},
				attach(service) {
					host = service;
					const lifetime = new AbortController();
					const unregister = service.register({
						id: "dsh-tab-bar.tabs",
						target: "session",
						order: 1e4,
						observe: (target) => target.source === SOURCE && provider ? [provider.source] : [],
						resolve: (target) => target.source === SOURCE && provider ? provider.resolve(target.sessionId).map((action) => ({
							...action,
							afterContent: true
						})) : []
					});
					const actions = options?.fork || options?.pin ? options : void 0;
					let stopListening;
					const follow = () => {
						stopListening?.();
						const current = service.active?.getSnapshot();
						stopListening = actions && current?.kind === "session" && current.value.source === SOURCE && current.value.sessionId ? listenForTabAction(current.value.sessionId, actions, service, lifetime.signal) : void 0;
					};
					const unsubscribe = actions && service.active?.subscribe(follow);
					follow();
					return () => {
						lifetime.abort();
						stopListening?.();
						unsubscribe?.();
						unregister();
						if (host === service) host = void 0;
					};
				}
			};
		}
		// \0dsh-css:src/client/taskCenter.module.css?93f8f0c603.mjs
		const css$4 = "button.XMCF6a_trigger{width:36px;height:28px;color:var(--tabs-ink);border-radius:8px;place-items:center;margin-bottom:4px;padding:0;display:grid;position:relative}button.XMCF6a_trigger[data-state=failed]{color:var(--dsw-alias-state-error-primary,var(--tabs-ink))}button.XMCF6a_trigger[data-state=running]{color:var(--tabs-muted)}button.XMCF6a_trigger[data-state=done]{color:var(--dsw-alias-state-success-primary,var(--tabs-ink))}button.XMCF6a_trigger:hover,button.XMCF6a_trigger[aria-expanded=true]{background:var(--tabs-hover)}.XMCF6a_badge{box-sizing:border-box;min-width:16px;color:var(--dsw-static-neutral-bluish-1000,#0f1115);background:var(--dsw-alias-state-warn-primary,#f59e0b);border-radius:10px;padding:0 3px;font-size:11px;font-weight:600;line-height:16px;position:absolute;top:-4px;right:-2px}.XMCF6a_panel{--surface:var(--dsw-alias-bg-base,Canvas);--muted:var(--dsw-alias-label-secondary,GrayText);--edge:var(--dsw-alias-border-l3,ButtonBorder);z-index:1100;box-sizing:border-box;width:min(378px,100vw - 24px);color:var(--dsw-alias-label-primary,CanvasText);background:var(--surface);border:1px solid var(--edge);box-shadow:var(--dsw-shadow-lv3,0 10px 40px #10182826);font:inherit;-webkit-app-region:no-drag;border-radius:15px;flex-direction:column;font-size:12px;line-height:1.5;display:flex;position:fixed;overflow:hidden}.XMCF6a_panel button{font:inherit;cursor:pointer;color:inherit;background:0 0;border:0;border-radius:8px;align-items:center;display:flex}.XMCF6a_panel button:hover{background:var(--dsw-alias-interactive-bg-hover,color-mix(in srgb, currentColor 7%, transparent))}.XMCF6a_panel button:focus-visible{outline:2px solid var(--dsw-focus-ring-color,Highlight);outline-offset:-2px}.XMCF6a_panel.XMCF6a_notice{z-index:1030;box-shadow:var(--dsw-shadow-lv3,0 6px 28px #141c2821, 0 1px 4px #141c280f);border-radius:14px;flex-direction:row;align-items:center;gap:12px;padding:14px 10px 14px 16px;font-size:13px}.XMCF6a_signal{corner-shape:round;background:color-mix(in srgb, var(--dsw-alias-state-warn-primary,#f59e0b) 18%, transparent);border-radius:50%;flex:none;align-self:flex-start;place-items:center;width:18px;height:18px;margin-top:2px;display:grid}.XMCF6a_notice .XMCF6a_caption span:first-child{font-weight:600}.XMCF6a_notice .XMCF6a_caption span:last-child{margin-top:2px}.XMCF6a_notice .XMCF6a_visit{color:var(--surface);background:var(--dsw-alias-label-primary,CanvasText);flex:none;padding:6px 12px;font-weight:500}.XMCF6a_notice .XMCF6a_visit:hover{background:var(--dsw-alias-label-secondary,GrayText)}.XMCF6a_notice .XMCF6a_dismiss{color:var(--muted);flex:none;margin-inline-start:-7px;padding:4px}@media (width<=400px){.XMCF6a_panel.XMCF6a_notice{gap:8px;padding:12px 8px}.XMCF6a_notice .XMCF6a_visit{padding:6px 8px}.XMCF6a_notice .XMCF6a_dismiss{margin-inline-start:-4px}}@media (prefers-reduced-motion:no-preference){.XMCF6a_notice{animation:.18s ease-out XMCF6a_appear}.XMCF6a_badge[data-pulse]:after{content:\"\";border-radius:inherit;box-shadow:0 0 0 2px var(--dsw-alias-state-warn-primary,#f59e0b);pointer-events:none;animation:.86s ease-out 2 both XMCF6a_pulse;position:absolute;inset:0}}@keyframes XMCF6a_appear{0%{opacity:0;transform:translateY(-6px)}}@keyframes XMCF6a_pulse{0%{opacity:.72}to{opacity:0;transform:scale(1.9)}}.XMCF6a_header{border-bottom:1px solid var(--edge);align-items:center;gap:8px;padding:11px 14px 11px 18px;display:flex}.XMCF6a_header strong{white-space:nowrap;font-size:15px}.XMCF6a_header span,.XMCF6a_heading,.XMCF6a_empty,.XMCF6a_caption span:last-child{color:var(--muted)}.XMCF6a_header button{margin-inline-start:auto;padding:6px}.XMCF6a_error{color:var(--dsw-alias-state-error-primary,CanvasText);padding:8px 18px 0}.XMCF6a_rows{overscroll-behavior:contain;padding:0 7px 10px;scroll-padding-top:36px;overflow:auto}.XMCF6a_heading{z-index:1;background:var(--surface);align-items:center;padding:13px 11px 4px;font-weight:600;display:flex;position:sticky;top:0}.XMCF6a_heading span{margin-inline-start:4px;font-weight:400}.XMCF6a_heading .XMCF6a_markAll{color:var(--dsw-alias-state-business-primary,Highlight);margin-block:-4px;margin-inline:auto -7px;padding:4px 7px;font-weight:500}.XMCF6a_task{position:relative}.XMCF6a_row{text-align:start;box-sizing:border-box;gap:11px;width:100%;padding:6px 11px}.XMCF6a_indicator{flex:none;place-items:center;width:17px;display:grid}.XMCF6a_state{color:var(--dsw-alias-label-tertiary,GrayText);flex:none}.XMCF6a_task .XMCF6a_mark{inset-inline-end:7px;width:28px;height:28px;color:var(--muted);justify-content:center;padding:0;position:absolute;top:50%;transform:translateY(-50%)}.XMCF6a_task:has(.XMCF6a_mark) .XMCF6a_state{text-align:end;opacity:0;min-width:24px}.XMCF6a_panel button[aria-disabled=true]{opacity:.5;cursor:progress}@media (hover:hover) and (pointer:fine){.XMCF6a_task:not(:hover,:has(:focus-visible,[aria-busy=true])) .XMCF6a_state{opacity:1}.XMCF6a_task:not(:hover,:has(:focus-visible,[aria-busy=true])) .XMCF6a_mark{opacity:0;pointer-events:none}}.XMCF6a_caption{flex:1;min-width:0}.XMCF6a_caption span{white-space:nowrap;text-overflow:ellipsis;display:block;overflow:hidden}.XMCF6a_caption span:first-child{font-size:14px;font-weight:500}.XMCF6a_empty{text-align:center;padding:36px 8px}";
		const tagId$4 = "dsh-tab-bar/taskCenter.module.css";
		if (typeof document !== "undefined" && document.querySelector("style[data-plugin-css=" + JSON.stringify(tagId$4) + "]") === null) {
			const tag = document.createElement("style");
			tag.dataset.plugin = "dsh-tab-bar";
			tag.dataset.pluginCss = tagId$4;
			tag.textContent = css$4;
			document.head.appendChild(tag);
		}
		var taskCenter_module_css_93f8f0c603_default = {
			"appear": "XMCF6a_appear",
			"badge": "XMCF6a_badge",
			"caption": "XMCF6a_caption",
			"dismiss": "XMCF6a_dismiss",
			"empty": "XMCF6a_empty",
			"error": "XMCF6a_error",
			"header": "XMCF6a_header",
			"heading": "XMCF6a_heading",
			"indicator": "XMCF6a_indicator",
			"mark": "XMCF6a_mark",
			"markAll": "XMCF6a_markAll",
			"notice": "XMCF6a_notice",
			"panel": "XMCF6a_panel",
			"pulse": "XMCF6a_pulse",
			"row": "XMCF6a_row",
			"rows": "XMCF6a_rows",
			"signal": "XMCF6a_signal",
			"state": "XMCF6a_state",
			"task": "XMCF6a_task",
			"trigger": "XMCF6a_trigger",
			"visit": "XMCF6a_visit"
		};
		// src/client/TaskCenter.tsx
		function Icon({ kind }) {
			return /* @__PURE__ */ (0, react_jsx_runtime.jsxs)("svg", {
				"aria-hidden": "true",
				width: "17",
				height: "17",
				viewBox: "0 0 20 20",
				fill: "none",
				stroke: "currentColor",
				strokeWidth: "1.6",
				strokeLinecap: "round",
				strokeLinejoin: "round",
				children: [
					kind === "list" && /* @__PURE__ */ (0, react_jsx_runtime.jsx)("path", { d: "m2 5 1.5 1.5L6.5 3M10 5h8M2 11l1.5 1.5L6.5 9M10 11h8M3 17h15" }),
					kind === "close" && /* @__PURE__ */ (0, react_jsx_runtime.jsx)("path", { d: "m5 5 10 10M15 5 5 15" }),
					kind === "check" && /* @__PURE__ */ (0, react_jsx_runtime.jsx)("path", { d: "m4 10 4 4 8-8" })
				]
			});
		}
		function useTaskNotice(pending, activeId, open, subscribe) {
			const [notice, setNotice] = (0, react.useState)(null);
			(0, react.useLayoutEffect)(() => {
				if (open) return;
				return subscribe((arrivals, superseded) => {
					setNotice((previous) => {
						const ids = new Set(previous?.ids);
						for (const id of superseded) ids.delete(id);
						for (const id of arrivals) ids.add(id);
						if (!ids.size) return null;
						return {
							ids,
							sequence: (previous?.sequence ?? 0) + (arrivals.length ? 1 : 0)
						};
					});
				});
			}, [subscribe, open]);
			const rows = (0, react.useMemo)(() => notice && !open ? pending.filter((tab) => tab.id !== activeId && notice.ids.has(tab.id)) : [], [
				pending,
				activeId,
				open,
				notice
			]);
			(0, react.useLayoutEffect)(() => {
				if (notice && rows.length !== notice.ids.size) {
					const trimmed = rows.length ? {
						...notice,
						ids: new Set(rows.map((tab) => tab.id))
					} : null;
					setNotice((current) => current === notice ? trimmed : current);
				}
			}, [notice, rows]);
			return {
				rows,
				sequence: notice?.sequence,
				setNotice
			};
		}
		function noticeSummary(rows, t, workspaceName) {
			if (rows.length === 1) {
				const tab = rows[0];
				return {
					title: t(taskLabels[tab.pendingInteraction]),
					detail: workspaceName(tab.workspaceId) + " · " + (tab.title.trim() || t("tab.untitled"))
				};
			}
			const detail = [
				"approval",
				"question",
				"plan-review"
			].flatMap((kind) => {
				const count = rows.filter((tab) => tab.pendingInteraction === kind).length;
				return count ? [t(`notice.${kind}`, { count })] : [];
			}).join(" · ");
			return {
				title: t("notice.total", { count: rows.length }),
				detail
			};
		}
		function watchNotice(node, dismiss) {
			let remaining = 1e4;
			let started = 0;
			let timer;
			const pause = () => {
				if (timer === void 0) return;
				window.clearTimeout(timer);
				timer = void 0;
				remaining -= performance.now() - started;
			};
			const resume = () => {
				if (timer !== void 0 || node.matches(":hover, :focus-within")) return;
				started = performance.now();
				timer = window.setTimeout(dismiss, remaining);
			};
			const escape = (event) => {
				if (event.key === "Escape" && !event.defaultPrevented && !event.isComposing) dismiss();
			};
			resume();
			node.addEventListener("pointerenter", pause);
			node.addEventListener("pointerleave", resume);
			node.addEventListener("focusin", pause);
			node.addEventListener("focusout", resume);
			window.addEventListener("keydown", escape);
			return () => {
				pause();
				node.removeEventListener("pointerenter", pause);
				node.removeEventListener("pointerleave", resume);
				node.removeEventListener("focusin", pause);
				node.removeEventListener("focusout", resume);
				window.removeEventListener("keydown", escape);
			};
		}
		function TaskCenter({ tabs, activeId, controller, hint, hideHint, restoring, workspaceName, t, open, setOpen, onShow, onSelect }) {
			const groups = (0, react.useMemo)(() => groupTasks(tabs), [tabs]);
			const count = groups.pending.length;
			const first = taskOrder.find((key) => groups[key].length);
			const title = t("tasks.title");
			const summary = [title, ...taskOrder.map((key) => t(`tasks.${key}`) + " " + groups[key].length)].join(" · ");
			const panelId = (0, react.useId)();
			const trigger = (0, react.useRef)(null);
			const panel = (0, react.useRef)(null);
			const close = (0, react.useRef)(null);
			const focused = (0, react.useRef)(null);
			const [marking, setMarking] = (0, react.useState)(null);
			const [failures, setFailures] = (0, react.useState)([]);
			const { rows, sequence, setNotice } = useTaskNotice(groups.pending, activeId, open, controller.subscribeTaskRequests);
			const notice = rows.length ? noticeSummary(rows, t, workspaceName) : null;
			const showingNotice = !!notice;
			const dismissNotice = (0, react.useCallback)(() => {
				if (panel.current?.contains(document.activeElement)) trigger.current?.focus({ preventScroll: true });
				setNotice(null);
			}, [setNotice]);
			function rememberFocus(id, read) {
				const rows = panel.current?.querySelectorAll("[data-task-id]");
				focused.current = {
					id,
					read,
					index: Array.from(rows ?? []).findIndex((row) => row.dataset.taskId === id)
				};
			}
			async function markRead(items, expected) {
				if (marking) return;
				const dialog = panel.current;
				const ids = new Set(items.map((tab) => tab.id));
				setFailures((previous) => previous.filter((tab) => !ids.has(tab.id)));
				setMarking(ids);
				const results = await Promise.allSettled(items.map((tab) => controller.markRead(tab.id, expected)));
				setMarking(null);
				if (panel.current !== dialog) return;
				const failed = items.filter((_, index) => results[index]?.status === "rejected");
				if (failed.length) setFailures((previous) => previous.concat(failed));
			}
			(0, react.useLayoutEffect)(() => {
				if (!failures.length) return;
				const retryable = new Map(tabs.filter((tab) => tab.canMarkRead).map((tab) => [tab.id, tab.unread]));
				const remaining = failures.filter((tab) => retryable.get(tab.id) === tab.unread);
				if (remaining.length !== failures.length) setFailures(remaining);
			}, [failures, tabs]);
			(0, react.useLayoutEffect)(() => {
				const button = trigger.current;
				const node = panel.current;
				if (!button || !node) return;
				const place = () => {
					const rect = button.getBoundingClientRect();
					const top = rect.bottom + 8;
					node.style.top = top + "px";
					node.style.right = Math.max(12, Math.min(innerWidth - rect.right, innerWidth - node.offsetWidth - 12)) + "px";
					node.style.maxHeight = Math.min(620, innerHeight - top - 12) + "px";
				};
				place();
				const observer = new ResizeObserver(place);
				if (button.parentElement) observer.observe(button.parentElement);
				window.addEventListener("resize", place);
				return () => {
					observer.disconnect();
					window.removeEventListener("resize", place);
				};
			}, [open, showingNotice]);
			(0, react.useLayoutEffect)(() => {
				if (!showingNotice || !panel.current) return;
				if (trigger.current?.matches(":hover, :focus-visible")) hideHint();
				return watchNotice(panel.current, dismissNotice);
			}, [
				showingNotice,
				sequence,
				dismissNotice,
				hideHint
			]);
			(0, react.useLayoutEffect)(() => {
				const button = trigger.current;
				const node = panel.current;
				if (!open || !button || !node) return;
				setFailures([]);
				const outside = (event) => {
					if (event.target instanceof Node && !node.contains(event.target) && !button.contains(event.target)) setOpen(false);
				};
				const dismiss = () => setOpen(false);
				const escape = (event) => {
					if (event.key !== "Escape") return;
					event.preventDefault();
					event.stopPropagation();
					dismiss();
					button.focus();
				};
				window.addEventListener("blur", dismiss);
				window.addEventListener("keydown", escape, true);
				document.addEventListener("pointerdown", outside, true);
				document.addEventListener("focusin", outside);
				(node.querySelector("[data-task-id]") ?? close.current)?.focus({ preventScroll: true });
				return () => {
					window.removeEventListener("blur", dismiss);
					window.removeEventListener("keydown", escape, true);
					document.removeEventListener("pointerdown", outside, true);
					document.removeEventListener("focusin", outside);
					focused.current = null;
				};
			}, [open, setOpen]);
			(0, react.useLayoutEffect)(() => {
				const previous = focused.current;
				if (!previous || !panel.current) return;
				const rows = Array.from(panel.current.querySelectorAll("[data-task-id]"));
				const index = rows.findIndex((row) => row.dataset.taskId === previous.id);
				if (index >= 0) previous.index = index;
				if (document.activeElement === document.body) {
					const row = rows[Math.min(previous.index, rows.length - 1)];
					const target = previous.read ? row?.dataset.state === previous.read && row.parentElement?.querySelector("[data-task-read]") : row;
					if (target) target.focus();
					else close.current?.focus();
				}
			}, [groups]);
			return /* @__PURE__ */ (0, react_jsx_runtime.jsxs)(react_jsx_runtime.Fragment, { children: [
				/* @__PURE__ */ (0, react_jsx_runtime.jsxs)("button", {
					type: "button",
					ref: trigger,
					className: taskCenter_module_css_93f8f0c603_default.trigger,
					"data-dsh-tab-bar": "tasks",
					"data-state": first,
					"aria-label": summary,
					"aria-haspopup": "dialog",
					"aria-expanded": open,
					"aria-controls": open ? panelId : void 0,
					...!open && !showingNotice && hint,
					onClick: () => {
						if (!open) onShow();
						setOpen(!open);
					},
					children: [/* @__PURE__ */ (0, react_jsx_runtime.jsx)(Icon, { kind: "list" }), count > 0 && /* @__PURE__ */ (0, react_jsx_runtime.jsx)("span", {
						"aria-hidden": "true",
						className: taskCenter_module_css_93f8f0c603_default.badge,
						"data-pulse": showingNotice || void 0,
						children: count > 99 ? "99+" : count
					}, sequence)]
				}),
				notice && (0, react_dom.createPortal)(/* @__PURE__ */ (0, react_jsx_runtime.jsxs)("div", {
					ref: panel,
					className: `${taskCenter_module_css_93f8f0c603_default.panel} ${taskCenter_module_css_93f8f0c603_default.notice}`,
					"data-dsh-tab-bar": "task-notice",
					children: [
						/* @__PURE__ */ (0, react_jsx_runtime.jsx)("span", {
							className: taskCenter_module_css_93f8f0c603_default.signal,
							children: /* @__PURE__ */ (0, react_jsx_runtime.jsx)(_deepseek_ai_dsh_client_ui_primitives.StateDot, {
								state: "warning",
								size: 12
							})
						}),
						/* @__PURE__ */ (0, react_jsx_runtime.jsxs)("div", {
							className: taskCenter_module_css_93f8f0c603_default.caption,
							role: "status",
							"aria-atomic": "true",
							children: [/* @__PURE__ */ (0, react_jsx_runtime.jsx)("span", { children: notice.title }), /* @__PURE__ */ (0, react_jsx_runtime.jsx)("span", {
								title: notice.detail,
								children: notice.detail
							})]
						}),
						/* @__PURE__ */ (0, react_jsx_runtime.jsx)("button", {
							type: "button",
							className: taskCenter_module_css_93f8f0c603_default.visit,
							"data-dsh-tab-bar": "notice-open",
							onClick: () => {
								setNotice(null);
								onShow();
								if (rows.length === 1) onSelect(rows[0].id);
								else setOpen(true);
							},
							children: t(rows.length === 1 ? "notice.open" : "notice.tasks")
						}),
						/* @__PURE__ */ (0, react_jsx_runtime.jsx)("button", {
							type: "button",
							className: taskCenter_module_css_93f8f0c603_default.dismiss,
							"data-dsh-tab-bar": "notice-dismiss",
							"aria-label": t("notice.dismiss"),
							title: t("notice.dismiss"),
							onClick: dismissNotice,
							children: /* @__PURE__ */ (0, react_jsx_runtime.jsx)(Icon, { kind: "close" })
						})
					]
				}), document.body),
				open && (0, react_dom.createPortal)(/* @__PURE__ */ (0, react_jsx_runtime.jsxs)("div", {
					role: "dialog",
					"aria-label": title,
					id: panelId,
					ref: panel,
					className: taskCenter_module_css_93f8f0c603_default.panel,
					"data-dsh-tab-bar": "task-center",
					onKeyDown: (event) => {
						if (event.key !== "ArrowDown" && event.key !== "ArrowUp") return;
						event.preventDefault();
						event.stopPropagation();
						const rows = Array.from(event.currentTarget.querySelectorAll("[data-task-id]"));
						if (!rows.length) return;
						if (event.key === "ArrowDown" && event.target instanceof HTMLButtonElement && event.target.dataset.dshTabBar === "task-read-all") {
							rows.find((row) => row.dataset.state === "done")?.focus();
							return;
						}
						const index = rows.findIndex((row) => row.dataset.taskId === focused.current?.id);
						rows[(event.key === "ArrowDown" ? index + 1 : index <= 0 ? rows.length - 1 : index - 1) % rows.length]?.focus();
					},
					children: [
						/* @__PURE__ */ (0, react_jsx_runtime.jsxs)("div", {
							className: taskCenter_module_css_93f8f0c603_default.header,
							children: [
								/* @__PURE__ */ (0, react_jsx_runtime.jsx)("strong", { children: title }),
								/* @__PURE__ */ (0, react_jsx_runtime.jsx)("span", { children: t("tasks.scope") }),
								/* @__PURE__ */ (0, react_jsx_runtime.jsx)("button", {
									type: "button",
									ref: close,
									"aria-label": t("tasks.close"),
									onFocus: () => {
										focused.current = null;
									},
									onClick: () => {
										setOpen(false);
										trigger.current?.focus();
									},
									children: /* @__PURE__ */ (0, react_jsx_runtime.jsx)(Icon, { kind: "close" })
								})
							]
						}),
						failures.length > 0 && /* @__PURE__ */ (0, react_jsx_runtime.jsx)("div", {
							role: "alert",
							className: taskCenter_module_css_93f8f0c603_default.error,
							children: t("tasks.markFailed", { count: failures.length })
						}),
						/* @__PURE__ */ (0, react_jsx_runtime.jsxs)("div", {
							className: taskCenter_module_css_93f8f0c603_default.rows,
							children: [taskOrder.map((key) => groups[key].length > 0 && /* @__PURE__ */ (0, react_jsx_runtime.jsxs)(react.Fragment, { children: [/* @__PURE__ */ (0, react_jsx_runtime.jsxs)("div", {
								className: taskCenter_module_css_93f8f0c603_default.heading,
								children: [
									t(`tasks.${key}`),
									" ",
									/* @__PURE__ */ (0, react_jsx_runtime.jsx)("span", { children: groups[key].length }),
									key === "done" && groups.done.length > 1 && groups.done.every((tab) => tab.canMarkRead) && /* @__PURE__ */ (0, react_jsx_runtime.jsx)("button", {
										type: "button",
										className: taskCenter_module_css_93f8f0c603_default.markAll,
										"data-dsh-tab-bar": "task-read-all",
										"aria-label": t("tasks.done") + " · " + t("tasks.markAllRead"),
										"aria-disabled": !!marking,
										onFocus: () => rememberFocus(groups.done[0].id, "done"),
										onClick: () => void markRead(groups.done, "done"),
										children: t("tasks.markAllRead")
									})
								]
							}), groups[key].map((tab) => {
								const name = tab.title.trim() || t("tab.untitled");
								const workspace = workspaceName(tab.workspaceId);
								const label = taskLabels[tabState(tab)];
								return /* @__PURE__ */ (0, react_jsx_runtime.jsxs)("div", {
									className: taskCenter_module_css_93f8f0c603_default.task,
									children: [/* @__PURE__ */ (0, react_jsx_runtime.jsxs)("button", {
										"data-task-id": tab.id,
										type: "button",
										className: taskCenter_module_css_93f8f0c603_default.row,
										"data-state": key,
										title: name + " · " + workspace,
										"aria-current": activeId === tab.id || void 0,
										onFocus: () => rememberFocus(tab.id),
										onClick: () => {
											setOpen(false);
											onSelect(tab.id);
										},
										children: [
											/* @__PURE__ */ (0, react_jsx_runtime.jsx)("span", {
												className: taskCenter_module_css_93f8f0c603_default.indicator,
												children: /* @__PURE__ */ (0, react_jsx_runtime.jsx)(_deepseek_ai_dsh_client_ui_primitives.StateDot, { state: taskDotStates[key] })
											}),
											/* @__PURE__ */ (0, react_jsx_runtime.jsxs)("span", {
												className: taskCenter_module_css_93f8f0c603_default.caption,
												children: [/* @__PURE__ */ (0, react_jsx_runtime.jsx)("span", { children: name }), /* @__PURE__ */ (0, react_jsx_runtime.jsxs)("span", { children: [workspace, activeId === tab.id && " · " + t("tasks.current")] })]
											}),
											/* @__PURE__ */ (0, react_jsx_runtime.jsx)("span", {
												className: taskCenter_module_css_93f8f0c603_default.state,
												children: t(label)
											})
										]
									}), (key === "done" || key === "failed") && tab.canMarkRead && /* @__PURE__ */ (0, react_jsx_runtime.jsx)(_deepseek_ai_dsh_client_ui_primitives.Tooltip, {
										label: t("tasks.markRead"),
										side: "top",
										delayMs: 350,
										disabled: !!marking,
										children: /* @__PURE__ */ (0, react_jsx_runtime.jsx)("button", {
											type: "button",
											className: taskCenter_module_css_93f8f0c603_default.mark,
											"data-task-read": tab.id,
											"aria-label": t("tasks.markReadLabel", { name }),
											"aria-disabled": !!marking,
											"aria-busy": marking?.has(tab.id),
											onFocus: () => rememberFocus(tab.id, key),
											onClick: () => void markRead([tab], key),
											children: /* @__PURE__ */ (0, react_jsx_runtime.jsx)(Icon, { kind: "check" })
										})
									})]
								}, tab.id);
							})] }, key)), (restoring || !first) && /* @__PURE__ */ (0, react_jsx_runtime.jsx)("div", {
								className: taskCenter_module_css_93f8f0c603_default.empty,
								children: t(restoring ? "tasks.restoring" : "tasks.empty")
							})]
						})
					]
				}), document.body)
			] });
		}
		// docs/tab-mark-blue-white.png
		var tab_mark_blue_white_default = "data:image/png;base64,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";
		// src/client/locales.ts
		const NS = "dsh-tab-bar";
		const zh = {
			"tasks.title": "任务中心",
			"tasks.scope": "当前窗口 · 已打开的会话",
			"tasks.pending": "需要你处理",
			"tasks.failed": "出错未读",
			"tasks.running": "运行中",
			"tasks.done": "其他未读",
			"tasks.error": "运行出错",
			"tasks.unread": "未读",
			"tasks.markRead": "标为已读",
			"tasks.markReadLabel": "将「{name}」标为已读",
			"tasks.markAllRead": "全部标为已读",
			"tasks.markFailed": "{count} 个会话未能标为已读，请重试。",
			"tasks.subagent": "子任务运行中",
			"tasks.current": "当前",
			"tasks.empty": "暂无进行中或待查看的会话",
			"tasks.restoring": "正在恢复会话…",
			"tasks.close": "关闭任务中心",
			"notice.total": "{count} 个会话等你处理",
			"notice.approval": "{count} 项审批",
			"notice.question": "{count} 个问题",
			"notice.plan-review": "{count} 份计划",
			"notice.open": "查看会话",
			"notice.tasks": "查看任务",
			"notice.dismiss": "收起提醒，保留待办",
			"tabs.label": "标签页",
			"tabs.pinned": "已置顶",
			"tabs.pin": "置顶会话",
			"tabs.unpin": "取消置顶",
			"error.pin": "未能更新会话置顶状态，请重试。",
			"empty.title": "没有打开的会话",
			"empty.hint": "从左侧栏打开已有会话或新建会话。",
			"empty.recent": "最近关闭的标签页",
			"empty.restore": "恢复「{name}」",
			"empty.restoreBatch": "恢复上次批量关闭的 {count} 个标签页",
			"error.moveWorkspace": "无法移动空白会话，原标签已保留。",
			"workspace.ungrouped": "未分组",
			"group.collapse": "收起「{name}」",
			"group.expand": "展开「{name}」（{count} 个标签页）",
			"group.close": "关闭「{name}」的全部标签页（{count}）",
			"group.closeUnpinned": "关闭「{name}」未置顶的标签页（{count}）",
			"group.title": "工作区：{name}",
			"group.empty": "暂无会话",
			"menu.closeRight": "关闭右侧标签",
			"menu.closeRightInGroup": "关闭右侧同组标签",
			"tab.untitled": "新会话",
			"tab.lastActive": "最近活动：{time}",
			"tab.forkFrom": "分叉自：{name}",
			"tab.returnToSource": "返回原会话",
			"tab.running": "进行中",
			"tab.waitingAnswer": "等待回答",
			"tab.waitingApproval": "等待审批",
			"tab.planReview": "计划待审",
			"tab.unread": "已完成，未查看",
			"tab.failed": "运行出错，未查看",
			"tab.refresh": "刷新会话",
			"tab.refreshing": "正在刷新会话",
			"toast.refreshDone": "会话已刷新",
			"tab.close": "关闭标签页",
			"tab.create": "新建会话",
			"tab.creatingPage": "正在创建会话…",
			"update.available": "有新版本",
			"update.details": "有新版本 v{version}，查看更新",
			"about.open": "关于插件",
			"about.title": "会话标签栏",
			"about.description": "像浏览器一样，每个会话一个标签页，高效切换。",
			"about.share": "分享",
			"about.shareText": `DeepSeek Harness 插件：${NS}`,
			"about.shareHint": "复制「{info}」",
			"about.copied": "已复制",
			"about.copyFailed": "无法自动复制，请手动复制下方内容。",
			"about.close": "关闭介绍",
			"about.github": "GitHub 开源",
			"about.feedback": "反馈",
			"about.star": "Star",
			"about.starHint": `如果 ${NS} 对你有用，\n欢迎在 GitHub 上点个 Star，让更多人看到它。`,
			"about.authorPlugins": "作者的其他插件",
			"about.pluginGuide": "安装说明",
			"about.pluginActionLabel": "{name} · {action}",
			"about.pluginInstall": "一键安装",
			"about.pluginInstalled": "已安装",
			"about.pluginInstalling": "安装中…",
			"about.pluginChecking": "检测中…",
			"about.pluginRetry": "重新检测",
			"about.pluginInventoryError": "无法读取已安装插件，请重新检测。",
			"about.pluginInstallError": "安装失败，请重试。",
			"about.pluginNotFound": "npm 官方源暂未找到 dsh-timeline。",
			"about.timelineDescription": "为 DSH 对话添加提问时间轴、收藏夹、提示词库和多格式导出。",
			"about.browserTimelineDescription": "为 ChatGPT、Gemini、DeepSeek 等网页添加对话时间轴、收藏夹和提示词库。",
			"error.create": "未能新建会话，请重试。",
			"error.open": "未能打开会话，请重试。",
			"error.refresh": "未能刷新会话，请重试。",
			"error.close": "未能关闭标签页，请重试。"
		};
		const en = {
			"tasks.title": "Task center",
			"tasks.scope": "Open chats in this window",
			"tasks.pending": "Needs you",
			"tasks.failed": "Unread errors",
			"tasks.running": "Running",
			"tasks.done": "Other unread",
			"tasks.error": "Failed",
			"tasks.unread": "Unread",
			"tasks.markRead": "Mark as read",
			"tasks.markReadLabel": "Mark “{name}” as read",
			"tasks.markAllRead": "Mark all as read",
			"tasks.markFailed": "Could not mark {count} as read. Try again.",
			"tasks.subagent": "Subagent running",
			"tasks.current": "Current",
			"tasks.empty": "No active or unread chats",
			"tasks.restoring": "Restoring chats…",
			"tasks.close": "Close task center",
			"notice.total": "{count} chats need your input",
			"notice.approval": "Approvals ({count})",
			"notice.question": "Questions ({count})",
			"notice.plan-review": "Plans ({count})",
			"notice.open": "View chat",
			"notice.tasks": "View tasks",
			"notice.dismiss": "Dismiss notification and keep requests pending",
			"tabs.label": "Tabs",
			"tabs.pinned": "Pinned",
			"tabs.pin": "Pin session",
			"tabs.unpin": "Unpin session",
			"error.pin": "Could not update the session pin. Try again.",
			"empty.title": "No open conversations",
			"empty.hint": "Open a conversation or start a new one from the sidebar.",
			"empty.recent": "Recently closed tabs",
			"empty.restore": "Reopen “{name}”",
			"empty.restoreBatch": "Reopen {count} tabs from the last batch",
			"error.moveWorkspace": "Could not move the blank conversation. The original tab is still open.",
			"workspace.ungrouped": "Ungrouped",
			"group.collapse": "Collapse {name}",
			"group.expand": "Expand {name} (tabs: {count})",
			"group.close": "Close all tabs in {name} ({count})",
			"group.closeUnpinned": "Close unpinned tabs in {name} ({count})",
			"group.title": "Workspace: {name}",
			"group.empty": "No conversations yet",
			"menu.closeRight": "Close tabs to the right",
			"menu.closeRightInGroup": "Close tabs to the right in this group",
			"tab.untitled": "New conversation",
			"tab.lastActive": "Last active: {time}",
			"tab.forkFrom": "Forked from: {name}",
			"tab.returnToSource": "Return to original conversation",
			"tab.running": "In progress",
			"tab.waitingAnswer": "Waiting for answer",
			"tab.waitingApproval": "Waiting for approval",
			"tab.planReview": "Plan awaiting review",
			"tab.unread": "Finished, not viewed",
			"tab.failed": "Run failed, not viewed",
			"tab.refresh": "Refresh conversation",
			"tab.refreshing": "Refreshing conversation",
			"toast.refreshDone": "Conversation refreshed",
			"tab.close": "Close tab",
			"tab.create": "New conversation",
			"tab.creatingPage": "Creating conversation…",
			"update.available": "Update available",
			"update.details": "Update available v{version}, view details",
			"about.open": "About this plugin",
			"about.title": "Conversation Tab Bar",
			"about.description": "Add a browser-style tab bar to DSH. Give each conversation its own tab and switch between them quickly.",
			"about.share": "Share",
			"about.shareText": `DeepSeek Harness Plugin: ${NS}`,
			"about.shareHint": "Copy “{info}”",
			"about.copied": "Copied",
			"about.copyFailed": "Could not copy automatically. Copy the text below manually.",
			"about.close": "Close about dialog",
			"about.github": "GitHub",
			"about.feedback": "Feedback",
			"about.star": "Star",
			"about.starHint": `If you find ${NS} useful, give it a star on GitHub to help others discover it.`,
			"about.authorPlugins": "More plugins by this author",
			"about.pluginGuide": "Install guide",
			"about.pluginActionLabel": "{name} · {action}",
			"about.pluginInstall": "One-click install",
			"about.pluginInstalled": "Installed",
			"about.pluginInstalling": "Installing…",
			"about.pluginChecking": "Checking…",
			"about.pluginRetry": "Check again",
			"about.pluginInventoryError": "Could not load installed plugins. Check again.",
			"about.pluginInstallError": "Installation failed. Try again.",
			"about.pluginNotFound": "The npm registry could not find dsh-timeline.",
			"about.timelineDescription": "Add a question timeline, bookmark folders, a prompt library, and chat exports to DSH.",
			"about.browserTimelineDescription": "Add a chat timeline, bookmarks, and a prompt library to ChatGPT, Gemini, DeepSeek, and other AI chat sites.",
			"error.create": "Could not start the conversation. Try again.",
			"error.open": "Could not open the conversation. Try again.",
			"error.refresh": "Could not refresh the conversation. Try again.",
			"error.close": "Could not close the tab. Try again."
		};
		// src/client/timelineInstaller.ts
		const TIMELINE_PACKAGE = "dsh-timeline";
		const npmRegistry = "https://registry.npmjs.org/";
		const publishedVersion = /^\d+\.\d+\.\d+(?:-[\da-z-]+(?:\.[\da-z-]+)*)?(?:\+[\da-z-]+(?:\.[\da-z-]+)*)?$/i;
		function rpcValue(reply) {
			if (!reply.ok) throw new Error(reply.error.message);
			return reply.value;
		}
		async function listTimelineBundles(manager) {
			try {
				return await manager.listBundles({ names: [TIMELINE_PACKAGE] });
			} catch (error) {
				if (!(error instanceof Error) || error.message !== "client api: pluginManager/listBundles expected 0 argument(s), got 1") throw error;
				return manager.listBundles();
			}
		}
		function createTimelineInstaller(ctx) {
			const initial = {
				inventory: "unavailable",
				installed: false,
				pending: false,
				error: null
			};
			const listeners = /* @__PURE__ */ new Set();
			let state = initial;
			let connection;
			let revision = 0;
			function update(changes) {
				state = {
					...state,
					...changes
				};
				for (const listener of listeners) listener();
			}
			async function refresh() {
				if (!connection) return;
				const current = ++revision;
				if (state.inventory === "failed") update({ inventory: "loading" });
				try {
					const bundles = rpcValue(await listTimelineBundles(connection.manager));
					if (current !== revision) return;
					const installed = bundles.some((bundle) => bundle.name === "dsh-timeline" && (bundle.installed || bundle.availability === "profile" || bundle.availability === "installation"));
					update({
						inventory: "ready",
						installed,
						error: installed ? null : state.error
					});
				} catch {
					if (current === revision) update({ inventory: "failed" });
				}
			}
			ctx.inject(["remote", "remote.pluginManager"], (scope) => {
				scope.effect(() => {
					const remote = scope.get("remote");
					const active = { manager: remote.pluginManager };
					connection = active;
					const recheck = () => {
						if (listeners.size) refresh();
					};
					const unsubscribe = remote.$on("plugin-manager/changed", recheck);
					const reset = scope.on("connection/reset", recheck);
					globalThis.window?.addEventListener("focus", recheck);
					update({
						...initial,
						inventory: "loading"
					});
					recheck();
					return () => {
						unsubscribe();
						reset();
						globalThis.window?.removeEventListener("focus", recheck);
						if (connection === active) {
							connection = void 0;
							revision++;
							update(initial);
						}
					};
				}, "dsh-tab-bar: recommended plugin inventory");
			});
			async function install() {
				if (!connection || state.inventory !== "ready" || state.pending || state.installed) return;
				const active = connection;
				const { manager } = active;
				update({
					pending: true,
					error: null
				});
				try {
					const info = rpcValue(await manager.inspect(TIMELINE_PACKAGE, { registry: npmRegistry }));
					if (active !== connection) return;
					if (info.status !== "accepted") {
						update({ error: {
							message: info.reason,
							problem: info.problem
						} });
						return;
					}
					if (info.registry !== npmRegistry || info.name !== "dsh-timeline" || info.bundle !== true || typeof info.version !== "string" || !publishedVersion.test(info.version)) throw new Error();
					const requestId = globalThis.crypto?.randomUUID?.();
					const options = {
						registry: npmRegistry,
						enabled: true,
						expected: {
							name: TIMELINE_PACKAGE,
							version: info.version
						},
						...requestId && { requestId }
					};
					let result;
					try {
						result = rpcValue(await manager.installBundle("dsh-timeline@" + info.version, options));
					} catch (error) {
						if (!requestId || active !== connection) throw error;
						result = rpcValue(await manager.waitForInstall(requestId));
						if (!result) throw error;
					}
					if (![
						"applied",
						"restart-required",
						"overridden"
					].includes(result.application)) throw new Error(result.error?.diagnostic || result.error?.code);
				} catch (error) {
					if (active === connection) update({ error: { message: error instanceof Error ? error.message : void 0 } });
				} finally {
					if (active === connection) {
						await refresh();
						if (active === connection) update({ pending: false });
					}
				}
			}
			return {
				getSnapshot: () => state,
				subscribe(listener) {
					listeners.add(listener);
					if (listeners.size === 1) refresh();
					return () => {
						listeners.delete(listener);
					};
				},
				refresh,
				install
			};
		}
		// \0dsh-css:src/client/about.module.css?026ddd4eb0.mjs
		const css$3 = ".LUr9-G_dialog{--about-bg:var(--dsw-alias-bg-base,Canvas);--about-text:var(--dsw-alias-label-primary,CanvasText);--about-muted:var(--dsw-alias-label-secondary,CanvasText);--about-edge:var(--dsw-alias-border-l3,ButtonBorder);--about-soft:color-mix(in srgb, var(--about-text) 4%, var(--about-bg));--about-hover:var(--dsw-alias-interactive-bg-hover,color-mix(in srgb, currentColor 8%, transparent));--about-focus:var(--dsw-focus-ring-color,Highlight);--about-gutter:clamp(16px, 4vw, 24px);--about-inset:12px;box-sizing:border-box;border:1px solid var(--about-edge);background:var(--about-bg);max-block-size:calc(100% - 24px);inline-size:480px;max-inline-size:calc(100% - 24px);box-shadow:var(--dsw-shadow-lv3,0 20px 64px #00000038);color:var(--about-text);font:inherit;border-radius:18px;margin:auto;padding:0;overflow:hidden}.LUr9-G_dialog[open]{grid-template-rows:auto minmax(0,1fr);display:grid}.LUr9-G_dialog::backdrop{background:#0d132470}.LUr9-G_header{padding:18px var(--about-gutter) 10px;align-items:center;gap:10px;display:flex}.LUr9-G_mark{flex:none}.LUr9-G_titles{flex-direction:column;flex:1;gap:2px;min-inline-size:0;display:flex}.LUr9-G_packageName{color:color-mix(in srgb, var(--about-muted) 50%, var(--dsw-alias-label-tertiary,GrayText));white-space:nowrap;font-size:12px;font-weight:400;line-height:1.25}.LUr9-G_header h2{overflow-wrap:anywhere;margin:0;font-size:20px;font-weight:650;line-height:1.25}.LUr9-G_close{block-size:36px;inline-size:36px;color:var(--about-muted);cursor:pointer;background:0 0;border:0;border-radius:8px;flex:none;place-items:center;margin-inline-end:-5px;padding:0;display:grid}.LUr9-G_dialog svg{fill:none;stroke:currentColor;stroke-width:1.5px;stroke-linecap:round;stroke-linejoin:round;display:block}.LUr9-G_close svg{inline-size:16px}.LUr9-G_scrollArea{overscroll-behavior:contain;overflow:auto}.LUr9-G_content{padding:0 var(--about-gutter) 18px;container-type:inline-size}.LUr9-G_intro,.LUr9-G_pluginRow p{overflow-wrap:anywhere;word-break:keep-all}.LUr9-G_intro{max-inline-size:25em;color:var(--about-muted);text-wrap:balance;margin:0 0 15px;font-size:14px;line-height:1.55}.LUr9-G_recommend h3,.LUr9-G_pluginRow strong,.LUr9-G_repositoryTitle{margin:0;font-size:14px;font-weight:600;line-height:1.4}.LUr9-G_pluginRow p,.LUr9-G_starHint{color:var(--about-muted);font-size:13px;line-height:1.55}.LUr9-G_pluginRow p{text-wrap:pretty;margin:4px 0 0}.LUr9-G_repository,.LUr9-G_pluginList{border:1px solid var(--about-edge);border-radius:12px}.LUr9-G_repository{padding:var(--about-inset);grid-template-columns:auto 1fr auto;align-items:center;gap:4px 10px;margin-block-end:9px;display:grid}.LUr9-G_repositoryTitle,.LUr9-G_feedbackLink{color:var(--about-text);border-radius:4px;align-items:center;gap:6px;text-decoration:none;display:inline-flex}.LUr9-G_repoIcon{flex:none;inline-size:17px}.LUr9-G_feedbackLink{color:var(--about-muted);white-space:nowrap;justify-self:start;gap:2px;font-size:12px;line-height:1.6}.LUr9-G_feedbackLink:before{content:\"\";border-inline-start:1px solid var(--about-edge);block-size:1em;margin-inline-end:8px}.LUr9-G_starHint{white-space:pre-line;text-wrap:balance;overflow-wrap:anywhere;grid-column:1/3;margin:0}.LUr9-G_arrow{inline-size:13px;color:var(--about-muted);flex:none}.LUr9-G_recommend{padding-block-start:12px}.LUr9-G_pluginList{padding-inline:var(--about-inset);margin:9px 0 0;list-style:none}.LUr9-G_pluginRow{overflow-wrap:anywhere;grid-template-columns:minmax(0,1fr) auto;align-items:center;gap:8px 10px;padding-block:12px;display:grid}.LUr9-G_pluginRow+.LUr9-G_pluginRow{border-block-start:1px solid var(--about-edge)}.LUr9-G_pluginActions{flex-wrap:wrap;gap:6px;display:flex}.LUr9-G_pluginAction{border:1px solid var(--about-edge);corner-shape:round;background:var(--dsw-static-neutral-bluish-1000,#0f1115);color:#fff;white-space:nowrap;cursor:pointer;border-radius:999px;justify-content:center;align-items:center;gap:3px;min-block-size:32px;padding-inline:9px;font-family:inherit;font-size:13px;font-weight:500;line-height:1.4;text-decoration:none;display:inline-flex}.LUr9-G_pluginAction .LUr9-G_arrow{color:currentColor}.LUr9-G_starAction{grid-area:1/3/3;gap:6px;padding-inline:12px;font-weight:600}.LUr9-G_starAction svg{inline-size:15px;color:var(--dsw-static-amber-400,#fbbf24)}.LUr9-G_share{min-inline-size:86px;color:var(--about-text);background:0 0;gap:5px}.LUr9-G_share svg{inline-size:15px}.LUr9-G_share[data-copied=true]{color:color-mix(in srgb, var(--dsw-alias-state-success-primary,#238751) 60%, var(--about-text));border-color:color-mix(in srgb, currentColor 30%, transparent)}.LUr9-G_copyFallback{margin:0 var(--about-gutter) 12px;color:var(--about-muted);font-size:13px}.LUr9-G_copyFallback span{padding:8px var(--about-inset);background:var(--about-soft);color:var(--about-text);overflow-wrap:anywhere;user-select:all;border-radius:8px;margin-top:4px;display:block}.LUr9-G_pluginAction:disabled{background:var(--about-soft);color:var(--about-muted);cursor:default;border-color:#0000}.LUr9-G_pluginRow .LUr9-G_installError{color:var(--dsw-alias-state-warn-label,var(--about-text));grid-column:1/-1}.LUr9-G_installError a{color:inherit}.LUr9-G_close:focus-visible,.LUr9-G_repository a:focus-visible,.LUr9-G_pluginAction:focus-visible{outline:2px solid var(--about-focus);outline-offset:2px}@media (hover:hover){.LUr9-G_close:hover{background:var(--about-hover)}.LUr9-G_repositoryTitle:hover,.LUr9-G_feedbackLink:hover{text-decoration:underline}.LUr9-G_pluginAction:where(:not(:disabled)):hover{background:var(--dsw-static-neutral-bluish-850,#2c2c2e)}.LUr9-G_share:hover{background:var(--about-hover)}}@container (width<=390px){.LUr9-G_starAction{grid-row:1}.LUr9-G_starHint{grid-column:1/-1}}@container (width<=370px){.LUr9-G_pluginRow{grid-template-columns:minmax(0,1fr)}}@container (width<=300px){.LUr9-G_repository{column-gap:6px}.LUr9-G_feedbackLink:before{margin-inline-end:4px}.LUr9-G_starAction{padding-inline:9px}.LUr9-G_starHint{white-space:normal}}@media (width<=380px){.LUr9-G_header{gap:6px}.LUr9-G_header h2{font-size:18px}.LUr9-G_share{min-inline-size:80px;padding-inline:6px}}@media (width<=345px){.LUr9-G_header{gap:4px}.LUr9-G_mark{block-size:32px;inline-size:32px}.LUr9-G_header h2{font-size:16px}}@media (prefers-reduced-motion:no-preference){.LUr9-G_dialog[open]{animation:.15s ease-out LUr9-G_about-in}@keyframes LUr9-G_about-in{0%{opacity:0;transform:translateY(5px)}}}";
		const tagId$3 = "dsh-tab-bar/about.module.css";
		if (typeof document !== "undefined" && document.querySelector("style[data-plugin-css=" + JSON.stringify(tagId$3) + "]") === null) {
			const tag = document.createElement("style");
			tag.dataset.plugin = "dsh-tab-bar";
			tag.dataset.pluginCss = tagId$3;
			tag.textContent = css$3;
			document.head.appendChild(tag);
		}
		var about_module_css_026ddd4eb0_default = {
			"about-in": "LUr9-G_about-in",
			"arrow": "LUr9-G_arrow",
			"close": "LUr9-G_close",
			"content": "LUr9-G_content",
			"copyFallback": "LUr9-G_copyFallback",
			"dialog": "LUr9-G_dialog",
			"feedbackLink": "LUr9-G_feedbackLink",
			"header": "LUr9-G_header",
			"installError": "LUr9-G_installError",
			"intro": "LUr9-G_intro",
			"mark": "LUr9-G_mark",
			"packageName": "LUr9-G_packageName",
			"pluginAction": "LUr9-G_pluginAction",
			"pluginActions": "LUr9-G_pluginActions",
			"pluginList": "LUr9-G_pluginList",
			"pluginRow": "LUr9-G_pluginRow",
			"recommend": "LUr9-G_recommend",
			"repoIcon": "LUr9-G_repoIcon",
			"repository": "LUr9-G_repository",
			"repositoryTitle": "LUr9-G_repositoryTitle",
			"scrollArea": "LUr9-G_scrollArea",
			"share": "LUr9-G_share",
			"starAction": "LUr9-G_starAction",
			"starHint": "LUr9-G_starHint",
			"titles": "LUr9-G_titles"
		};
		// \0dsh-css:src/client/tabs.module.css?48ae985410.mjs
		const css$2 = ".LfU8Na_mount,.LfU8Na_creationGuard{--tabs-strip-height:42px}.LfU8Na_mount{pointer-events:auto;flex:none;width:100%;min-width:0;container-type:inline-size}.LfU8Na_strip{--tabs-page:var(--dsw-alias-bg-base,Canvas);--tabs-text:var(--dsw-alias-label-primary,CanvasText);--tabs-frame:light-dark(#f9fafb,color-mix(in srgb, var(--dsw-specific-sidebar-fill,Canvas), var(--dsw-alias-label-primary,CanvasText) 6%));--tabs-ink:var(--dsw-alias-label-secondary,CanvasText);--tabs-muted:var(--dsw-alias-label-tertiary,GrayText);--tabs-edge:var(--dsw-alias-border-l3,ButtonBorder);--tabs-divider:color-mix(in srgb, var(--tabs-text) 24%, transparent);--tabs-hover:var(--dsw-alias-interactive-bg-hover,color-mix(in srgb, currentColor 8%, transparent));--tabs-pressed:var(--dsw-alias-interactive-bg-active,var(--tabs-hover));--tabs-face-hover:color-mix(in srgb, var(--tabs-text) 11%, transparent);--tabs-face-pressed:color-mix(in srgb, var(--tabs-text) 15%, transparent);--tabs-focus:var(--dsw-focus-ring-color,var(--dsw-alias-state-business-primary,Highlight));--tabs-group-wing:12px;--tabs-leading-clearance:max(0px, var(--dsh-frame-leading-clearance,0px));--tabs-rail-width:2px;--tabs-gap:1px;--group-motion:.2s cubic-bezier(.3, 0, .2, 1);isolation:isolate;box-sizing:border-box;min-width:0;height:var(--tabs-strip-height);padding-inline:var(--tabs-leading-clearance) 8px;background:var(--tabs-frame);color:var(--tabs-ink);font:inherit;align-items:flex-end;display:flex;position:relative}.LfU8Na_strip:before{content:\"\";z-index:-1;inset-inline:0;background:var(--tabs-edge);pointer-events:none;height:1px;position:absolute;bottom:0}.LfU8Na_strip:has(>.LfU8Na_list:not([data-overflow-start])>.LfU8Na_groupControls:first-child):after{content:\"\";width:var(--tabs-leading-clearance);height:var(--tabs-rail-width);background:var(--group-rail);pointer-events:none;position:absolute;inset-block-end:0;inset-inline-start:0}.LfU8Na_list{--tabs-list-start:10px;box-sizing:border-box;min-width:0;height:100%;padding-inline:var(--tabs-list-start) var(--tabs-group-wing);overscroll-behavior-x:contain;scrollbar-width:none;-webkit-app-region:no-drag;flex:0 auto;align-items:flex-end;display:flex;overflow:auto hidden}.LfU8Na_list:has(>:last-child:not([data-active])){padding-inline-end:6px}.LfU8Na_list::-webkit-scrollbar,.LfU8Na_list:empty{display:none}.LfU8Na_list[data-overflow-start]{--tabs-fade-left:transparent}.LfU8Na_list[data-overflow-end]{--tabs-fade-right:transparent}.LfU8Na_list:is([data-overflow-start],[data-overflow-end]){mask-image:linear-gradient(to right, var(--tabs-fade-left,black), black 10px, black calc(100% - 10px), var(--tabs-fade-right,black))}.LfU8Na_groupControls,.LfU8Na_item{height:36px}.LfU8Na_groupControls,.LfU8Na_strip .LfU8Na_tab{font-size:var(--dsh-content-font-size-secondary,13px);line-height:1.4}.LfU8Na_item{isolation:isolate;--tabs-ideal-width:176px;--tabs-min-width:88px;flex:var(--tabs-group-flex,0 1 var(--tabs-close-width,var(--tabs-ideal-width)));box-sizing:border-box;width:var(--tabs-close-width,var(--tabs-ideal-width));min-width:var(--tabs-min-width);user-select:none;display:flex;position:relative;container:LfU8Na_dsh-session-tab/inline-size}.LfU8Na_item:is([data-tab-workspace],[data-dsh-tab-bar=creating]){--tabs-min-width:100px}.LfU8Na_item+.LfU8Na_item{margin-inline-start:var(--tabs-gap)}@property --dsh-tab-bar-open{syntax:\"<number>\";inherits:true;initial-value:1}@media (prefers-reduced-motion:no-preference){.LfU8Na_item[data-group-motion]{flex-basis:calc(var(--tabs-fold-width,var(--tabs-ideal-width)) * var(--dsh-tab-bar-open));min-width:calc(var(--tabs-min-width) * var(--dsh-tab-bar-open));transition:--dsh-tab-bar-open var(--group-motion)}.LfU8Na_item[data-group-motion]:not(:has(+.LfU8Na_groupControls)){overflow-clip-margin:var(--tabs-gap);overflow:clip}.LfU8Na_item[data-group-motion] :is(.LfU8Na_tab>*,.LfU8Na_close),.LfU8Na_item[data-group-motion]:before{opacity:calc(2 * var(--dsh-tab-bar-open) - 1)}.LfU8Na_item+.LfU8Na_item[data-group-motion]{margin-inline-start:calc(var(--tabs-gap) * var(--dsh-tab-bar-open))}.LfU8Na_item[data-group-motion]:has(+.LfU8Na_item[data-active]){margin-inline-end:calc(var(--tabs-gap) * (var(--dsh-tab-bar-open) - 1))}.LfU8Na_item[data-group-motion=out]{--dsh-tab-bar-open:0;pointer-events:none}@starting-style{.LfU8Na_item[data-group-motion=in]{--dsh-tab-bar-open:0}}}@property --dsh-tab-bar-release-width{syntax:\"<length>\";inherits:true;initial-value:0}.LfU8Na_list[data-resizing]>.LfU8Na_item{flex:0 0 var(--dsh-tab-bar-release-width)}.LfU8Na_item[data-active]{z-index:1;color:var(--tabs-text)}.LfU8Na_item[data-settling]{z-index:2}.LfU8Na_item[data-dragging]{z-index:3;will-change:transform;pointer-events:none}.LfU8Na_list[data-reordering],.LfU8Na_list[data-reordering] button{cursor:grabbing}[data-dsh-tab-workspace-drop]{outline:2px solid var(--dsw-alias-state-business-primary,Highlight);outline-offset:-2px;border-radius:8px}.LfU8Na_item[data-dragging]:not([data-active]) .LfU8Na_tab{background:var(--tabs-page);color:var(--tabs-text);box-shadow:inset 0 0 0 1px var(--tabs-edge);border-radius:8px 8px 0 0}.LfU8Na_item[data-dragging]:before,.LfU8Na_item[data-dragging]+.LfU8Na_item:before{visibility:hidden}@media (prefers-reduced-motion:no-preference){.LfU8Na_list[data-reordering]>:not([data-dragging]){transition:transform .14s cubic-bezier(.2,.7,.2,1)}}.LfU8Na_strip,.LfU8Na_groupControls,.LfU8Na_item{--group-rail:var(--workspace-line,var(--tabs-muted))}.LfU8Na_surface{--tab-wing:8px;--tab-foot-height:10px;--tab-outline:var(--tabs-edge);--tab-outline-width:1px;inset:0 calc(0px - var(--tab-wing));z-index:-1;pointer-events:none;position:absolute}.LfU8Na_item[data-grouped] .LfU8Na_surface{--tab-wing:var(--tabs-group-wing);--tab-foot-height:12px;--tab-outline:var(--group-rail);--tab-outline-width:var(--tabs-rail-width)}.LfU8Na_surface svg{z-index:1;position:absolute;bottom:0;left:0}.LfU8Na_surface svg:last-child{left:auto;right:0;transform:scaleX(-1)}.LfU8Na_surfaceCenter{inset:0 var(--tab-wing);background:var(--tabs-page);border-radius:9px 9px 0 0;position:absolute}.LfU8Na_surfaceCenter:before{content:\"\";inset:0 0 var(--tab-foot-height);border:var(--tab-outline-width) solid var(--tab-outline);border-radius:inherit;border-bottom:0;position:absolute}.LfU8Na_item:not([data-active])+.LfU8Na_item:not([data-active]):before{content:\"\";inset-inline-start:calc(0px - var(--tabs-gap) / 2 - .5px);background:var(--tabs-divider);pointer-events:none;width:1px;height:14px;position:absolute;top:calc(50% - 7px)}.LfU8Na_strip button{appearance:none;color:inherit;font:inherit;cursor:pointer;-webkit-app-region:no-drag;background:0 0;border:0}.LfU8Na_strip button:focus-visible{outline:2px solid var(--tabs-focus);outline-offset:-2px}.LfU8Na_groupControls{--group-gap:7px;--group-start:calc(var(--tabs-group-wing) + 12px);--group-compact-start:calc(16px - var(--group-gap));box-sizing:border-box;margin-inline:var(--group-start) var(--group-gap);color:var(--workspace-ink,var(--tabs-page));user-select:none;flex:none;align-items:center;font-weight:500;display:inline-flex;position:relative}.LfU8Na_groupControls:first-child{margin-inline-start:0}.LfU8Na_groupControls+.LfU8Na_groupControls{margin-inline-start:var(--group-compact-start)}@media (prefers-reduced-motion:no-preference){.LfU8Na_groupControls[data-compact]{--dsh-tab-bar-open:0}.LfU8Na_groupControls:has(+.LfU8Na_item[data-group-motion]){--group-bridge:calc(var(--group-gap) + (var(--group-compact-start) - var(--group-start)) * (1 - var(--dsh-tab-bar-open)));transition:--dsh-tab-bar-open var(--group-motion);margin-inline-end:var(--group-bridge)}}.LfU8Na_groupFace{--group-face-inset:2px;--group-highlight-shadow:inset 0 0 0 100px color-mix(in srgb, var(--workspace-ink,currentColor) 10%, transparent);isolation:isolate;align-items:center;display:inline-flex;position:relative}.LfU8Na_strip .LfU8Na_groupHeader{box-sizing:border-box;min-block-size:28px;max-inline-size:104px;padding:var(--group-face-inset) 7px;border-radius:6px;flex:none;grid-template-columns:minmax(0,auto) max-content;align-content:center;align-items:center;display:grid}.LfU8Na_groupFace:before{content:\"\";z-index:-1;inset:var(--group-face-inset) 0;background:var(--workspace-color,var(--tabs-muted));pointer-events:none;border-radius:6px;position:absolute}.LfU8Na_groupFace:has([aria-controls]):before{box-shadow:var(--group-highlight-shadow)}.LfU8Na_groupName{max-inline-size:8em}.LfU8Na_countSlot,.LfU8Na_groupCloseSlot{--slot-scale:0;opacity:var(--slot-scale);pointer-events:none;grid-template-columns:minmax(0,0fr);justify-content:end;display:grid}.LfU8Na_countSlot:not([data-visible]){visibility:hidden}.LfU8Na_groupCloseSlot{overflow:clip}.LfU8Na_list[data-reordering] .LfU8Na_groupCloseSlot{display:none}.LfU8Na_countSlot[data-visible],.LfU8Na_groupCloseSlot[data-visible],.LfU8Na_groupFace:has(:focus-visible) .LfU8Na_groupCloseSlot{--slot-scale:1;pointer-events:auto;grid-template-columns:minmax(0,1fr)}.LfU8Na_groupCount,.LfU8Na_groupClose{scale:var(--slot-scale);transform-origin:100%}@media (prefers-reduced-motion:no-preference){.LfU8Na_countSlot,.LfU8Na_groupCloseSlot{transition:grid-template-columns var(--group-motion), opacity var(--group-motion), visibility var(--group-motion)}.LfU8Na_groupCount,.LfU8Na_groupClose{transition:scale var(--group-motion)}}.LfU8Na_groupCount{box-sizing:border-box;corner-shape:round;min-block-size:16px;min-inline-size:16px;color:inherit;font-variant-numeric:tabular-nums;background:light-dark(#ffffffad,#00000047);border-radius:999px;justify-self:end;place-items:center;margin-inline-start:4px;padding-inline:3px;font-size:.85em;font-weight:500;line-height:1;display:inline-grid;translate:2px}.LfU8Na_strip .LfU8Na_groupClose{box-sizing:border-box;border-radius:6px;justify-self:end;place-items:center;width:22px;height:24px;padding:0 4px 0 0;display:grid}.LfU8Na_groupClose:is(:hover,:focus-visible) svg{background:color-mix(in srgb, currentColor 15%, transparent)}.LfU8Na_groupClose:active svg{background:color-mix(in srgb, currentColor 24%, transparent)}.LfU8Na_groupControls:after,.LfU8Na_item[data-grouped]:not([data-active]) .LfU8Na_tab:after{content:\"\";height:var(--tabs-rail-width);background:var(--group-rail);pointer-events:none;position:absolute}.LfU8Na_groupControls:after{border-radius:var(--tabs-rail-width);inset-block-end:0;inset-inline:-4px 2px}.LfU8Na_groupControls:first-child:after{border-start-start-radius:0;border-end-start-radius:0;inset-inline-start:calc(0px - var(--tabs-list-start))}.LfU8Na_groupControls:has(+.LfU8Na_item[data-grouped]):after{border-start-end-radius:0;border-end-end-radius:0;inset-inline-end:calc(0px - var(--group-bridge,var(--group-gap)))}.LfU8Na_item[data-grouped]:not([data-active]) .LfU8Na_tab:after{inset-block-end:0;inset-inline:0}.LfU8Na_item[data-grouped]+.LfU8Na_item[data-grouped]:not([data-active]) .LfU8Na_tab:after{inset-inline-start:calc(0px - var(--tabs-gap))}.LfU8Na_item:not(:has(+.LfU8Na_item[data-grouped])) .LfU8Na_tab:after{border-start-end-radius:var(--tabs-rail-width);border-end-end-radius:var(--tabs-rail-width)}.LfU8Na_item:not([data-active]):has(+.LfU8Na_groupControls) .LfU8Na_tab:after{inset-inline-end:calc(0px - var(--tabs-group-wing))}.LfU8Na_groupControls:has(+.LfU8Na_groupControls):after{inset-inline-end:-4px}.LfU8Na_groupControls:has(+.LfU8Na_item:not([data-grouped])),.LfU8Na_item[data-grouped]:has(+.LfU8Na_item:not([data-grouped])){margin-inline-end:var(--tabs-group-wing)}.LfU8Na_strip .LfU8Na_tab{min-width:0;height:100%;padding-block:0;padding-inline:var(--tab-leading-inset,12px) 31px;text-align:start;border-radius:8px;flex:auto;align-items:center;column-gap:6px;font-weight:400;display:flex}.LfU8Na_item[data-active] .LfU8Na_tab{font-weight:500}:where(:has(>.LfU8Na_creationGuard)){position:relative}:where(:has(>.LfU8Na_creationGuard))>.LfU8Na_mount~:not(.LfU8Na_creationGuard){interactivity:inert}:where(:has(>.LfU8Na_creatingPage))>.LfU8Na_mount~:not(.LfU8Na_creationGuard){visibility:hidden}.LfU8Na_creationGuard{inset:var(--tabs-strip-height) 0 0;position:absolute}.LfU8Na_creatingPage{background:var(--dsw-alias-bg-base,Canvas);color:var(--dsw-alias-label-secondary,GrayText);font-size:var(--dsh-content-font-size-secondary,13px);flex-direction:column;justify-content:center;align-items:center;gap:10px;display:flex}.LfU8Na_strip .LfU8Na_add[aria-disabled=true]{cursor:progress;color:var(--tabs-muted)}.LfU8Na_tabCaption{align-items:center;gap:3px;min-width:0;display:flex}.LfU8Na_groupName,.LfU8Na_title{white-space:nowrap;min-width:0;overflow:hidden}.LfU8Na_item[data-tab-panel] .LfU8Na_title{text-overflow:ellipsis}.LfU8Na_labelText{inline-size:max-content;display:block}:is(.LfU8Na_groupName,.LfU8Na_title)[data-truncated]{--label-fade-width:min(35%, 1.7em);mask-image:linear-gradient(var(--label-fade-direction,to right), black calc(100% - var(--label-fade-width)), #000000e0 calc(100% - .8 * var(--label-fade-width)), #0000001f calc(100% - .2 * var(--label-fade-width)), transparent)}:is(.LfU8Na_groupName,.LfU8Na_title):dir(rtl){--label-fade-direction:to left}.LfU8Na_strip :is(.LfU8Na_close,.LfU8Na_refresh){position:absolute;top:50%;transform:translateY(-50%)}.LfU8Na_unread{pointer-events:none;flex:none}.LfU8Na_conversationIcon,.LfU8Na_status,.LfU8Na_navigationIcon,.LfU8Na_tabPin{pointer-events:none;flex:none;width:14px;height:14px}.LfU8Na_status,.LfU8Na_navigationIcon{place-items:center;display:inline-grid}.LfU8Na_navigationIconSeat{display:contents}.LfU8Na_navigationIcon svg{width:14px;height:14px;display:block}.LfU8Na_navigationIcon:has(.LfU8Na_navigationIconSeat>svg)>svg{display:none}.LfU8Na_conversationIcon{fill:none;stroke:currentColor;stroke-width:1.5px;stroke-linejoin:round}.LfU8Na_strip .LfU8Na_close,.LfU8Na_strip .LfU8Na_refresh,.LfU8Na_strip .LfU8Na_add,.LfU8Na_strip .LfU8Na_about{corner-shape:round;color:var(--tabs-muted);border-radius:50%;flex:none;place-items:center;padding:0;display:inline-grid}.LfU8Na_strip .LfU8Na_close{width:24px;height:24px;inset-inline-end:5px}.LfU8Na_strip .LfU8Na_refresh{width:24px;height:24px;opacity:var(--tab-refresh-opacity,0);pointer-events:var(--tab-refresh-hit,none);inset-inline-start:calc(var(--tab-leading-inset,12px) - 5px)}.LfU8Na_item:has(>.LfU8Na_refresh) :is(.LfU8Na_conversationIcon,.LfU8Na_tabPin){opacity:calc(1 - var(--tab-refresh-opacity,0))}.LfU8Na_list:not([data-reordering]) .LfU8Na_item:has(>.LfU8Na_refresh:is(:focus-visible,[data-refreshing])){--tab-refresh-opacity:1;--tab-refresh-hit:auto}.LfU8Na_strip .LfU8Na_refresh[data-refreshing]{cursor:progress}.LfU8Na_refresh[data-refreshing] svg{animation:.9s linear infinite LfU8Na_refresh-spin}@keyframes LfU8Na_refresh-spin{to{transform:rotate(360deg)}}.LfU8Na_strip .LfU8Na_add,.LfU8Na_strip .LfU8Na_about{width:28px;height:28px;color:var(--tabs-ink);border-radius:12px;align-self:flex-end;margin-block-end:4px}.LfU8Na_strip .LfU8Na_about{position:relative;inset-inline-end:4px}.LfU8Na_rightActions{flex:none;align-items:flex-end;gap:6px;margin-inline-start:auto;display:flex}.LfU8Na_rightActions:has(>.LfU8Na_update){padding-inline-start:10px}.LfU8Na_strip .LfU8Na_update{box-sizing:border-box;corner-shape:round;color:light-dark(#2349ae,#bad0ff);height:28px;font:inherit;white-space:nowrap;-webkit-app-region:no-drag;background:light-dark(#eef3ff,#222f4e);border:1px solid light-dark(#c5d4f4,#3d507c);border-radius:999px;flex:none;justify-content:center;align-items:center;gap:4px;margin-block-end:4px;padding-inline:8px 10px;font-size:12px;font-weight:600;line-height:1.15;text-decoration:none;display:inline-flex}.LfU8Na_strip .LfU8Na_update:focus-visible{outline:2px solid var(--tabs-focus);outline-offset:1px}.LfU8Na_strip .LfU8Na_update:active{background:light-dark(#d9e6ff,#344873);border-color:light-dark(#a1b8ea,#637fb8)}.LfU8Na_update svg{fill:none;stroke:currentColor;stroke-width:1.5px;stroke-linecap:round;stroke-linejoin:round;flex:none;width:14px;height:14px;display:block}.LfU8Na_list:empty+.LfU8Na_add{margin-inline-start:12px}.LfU8Na_close svg,.LfU8Na_groupClose svg,.LfU8Na_refresh svg,.LfU8Na_add svg,.LfU8Na_about svg{fill:none;stroke:currentColor;stroke-width:1.5px;stroke-linecap:round;width:14px;height:14px;display:block}.LfU8Na_groupClose svg{box-sizing:content-box;corner-shape:round;stroke-width:2px;border-radius:50%;padding:2px}.LfU8Na_add svg,.LfU8Na_about svg{width:16px;height:16px}[role=alert]:has(.LfU8Na_refreshToastIcon){border:1px solid var(--dsw-alias-border-l2,ButtonBorder);corner-shape:round;background:var(--dsw-alias-bg-layer-3,Canvas);box-shadow:var(--dsw-shadow-lv2,0 3px 10px #00000014);color:var(--dsw-alias-label-primary,CanvasText);border-radius:999px;gap:8px;padding:6px 14px 6px 10px;font-size:13px;font-weight:500;line-height:20px;top:60px}.LfU8Na_refreshToastIcon{color:color-mix(in srgb, var(--dsw-alias-state-success-primary,#238751) 72%, var(--dsw-alias-label-primary,CanvasText))}.LfU8Na_error{z-index:1100;box-sizing:border-box;border:1px solid var(--dsw-alias-border-l3,ButtonBorder);background:var(--dsw-alias-bg-layer-2,Canvas);max-width:min(480px,100vw - 16px);box-shadow:var(--dsw-shadow-lv3,0 8px 24px #0000001a);color:var(--dsw-alias-label-primary,CanvasText);pointer-events:none;font-size:var(--dsh-content-font-size-secondary,13px);border-radius:8px;padding:6px 10px;line-height:1.4;position:fixed;top:8px;right:8px}.LfU8Na_hint{z-index:1100;background:var(--dsw-alias-tooltip-bg,InfoBackground);width:max-content;max-width:min(50vw,360px);color:var(--dsw-static-neutral-bluish-00,InfoText);overflow-wrap:break-word;pointer-events:none;animation:LfU8Na_hint-in .15s var(--ds-ease-in-out,ease-in-out);border-radius:8px;padding:3px 7px;font-size:13px;line-height:20px;position:fixed}.LfU8Na_tabHint{box-sizing:border-box;border:1px solid var(--dsw-alias-border-l2,ButtonBorder);background:var(--dsw-alias-bg-layer-3,Canvas);max-width:min(360px,100vw - 24px);color:var(--dsw-alias-label-primary,CanvasText);box-shadow:var(--dsw-shadow-lv2,0 3px 10px #00000014);white-space:normal;overflow-wrap:anywhere;border-radius:12px;grid-template-columns:minmax(0,1fr);row-gap:3px;padding:9px 13px;font-weight:600;display:grid}.LfU8Na_hintMeta{color:var(--dsw-alias-label-secondary,GrayText);grid-template-columns:14px minmax(0,1fr);align-items:start;column-gap:6px;font-size:12px;font-weight:400;line-height:18px;display:grid}.LfU8Na_hintMeta>svg{margin-block-start:2px}.LfU8Na_tabHint[data-fork-source]{pointer-events:auto;min-width:min(188px,100vw - 24px)}.LfU8Na_tabHint[data-fork-source] :is(.LfU8Na_hintMeta span,div:first-child){-webkit-line-clamp:2;-webkit-box-orient:vertical;display:-webkit-box;overflow:hidden}.LfU8Na_returnToSource{font:inherit;color:inherit;background:var(--dsw-alias-interactive-bg-hover,color-mix(in srgb, currentColor 6%, transparent));cursor:pointer;border:0;border-radius:7px;justify-content:center;align-items:center;gap:6px;margin-top:5px;padding:5px 8px;font-size:12px;font-weight:500;line-height:18px;display:flex}.LfU8Na_returnToSource:is(:hover,:focus-visible){background:var(--dsw-alias-interactive-bg-hover-accent,color-mix(in srgb, currentColor 12%, transparent))}@keyframes LfU8Na_hint-in{0%{opacity:0}}.LfU8Na_menuAnchor{position:fixed;top:0;left:0}@media (hover:hover) and (pointer:fine){.LfU8Na_groupControls,.LfU8Na_strip .LfU8Na_tab{padding-block-end:4px}.LfU8Na_strip :is(.LfU8Na_close,.LfU8Na_refresh){top:calc(50% - 2px)}.LfU8Na_strip :is(.LfU8Na_add,.LfU8Na_about,.LfU8Na_update,[data-dsh-tab-bar=tasks]){margin-block-end:6px}.LfU8Na_item:not([data-active])+.LfU8Na_item:not([data-active]):before{top:calc(50% - 9px)}.LfU8Na_item:not([data-active]):after{content:\"\";z-index:-1;background:var(--tabs-face-hover);opacity:0;pointer-events:none;border-radius:15px;position:absolute;inset:2px 4px 6px}.LfU8Na_list:not([data-reordering]) .LfU8Na_item:not([data-active],[data-settling]):hover:after{opacity:1}.LfU8Na_item:has(>.LfU8Na_tab:active):after{background:var(--tabs-face-pressed)}.LfU8Na_item:hover:before,.LfU8Na_item:hover+.LfU8Na_item:before{opacity:0}.LfU8Na_list:not([data-reordering]) .LfU8Na_item:hover:has(>.LfU8Na_refresh){--tab-refresh-opacity:1;--tab-refresh-hit:auto}.LfU8Na_strip :is(.LfU8Na_close,.LfU8Na_refresh):before{content:\"\";z-index:-1;corner-shape:round;pointer-events:none;border-radius:50%;position:absolute;inset:2px}.LfU8Na_list:not([data-reordering]) :is(.LfU8Na_close,.LfU8Na_refresh):hover:before{background:var(--tabs-pressed)}.LfU8Na_list:not([data-reordering]) :is(.LfU8Na_close,.LfU8Na_refresh):active:before{background:var(--dsw-alias-interactive-bg-hover-accent,var(--tabs-pressed))}.LfU8Na_strip .LfU8Na_add:hover{background:var(--tabs-hover)}.LfU8Na_strip .LfU8Na_groupFace:hover:before{box-shadow:var(--group-highlight-shadow)}.LfU8Na_strip :is(.LfU8Na_add,.LfU8Na_about):active{background:var(--tabs-pressed)}.LfU8Na_strip :is(.LfU8Na_close,.LfU8Na_refresh,.LfU8Na_add,.LfU8Na_about):hover{color:var(--tabs-text)}.LfU8Na_strip .LfU8Na_about:hover:not(:active){background:var(--tabs-hover)}.LfU8Na_strip .LfU8Na_update:hover:not(:active){background:light-dark(#e4ecff,#2a3b60);border-color:light-dark(#afc3ef,#576fa4)}@media (prefers-reduced-motion:no-preference){.LfU8Na_item:before,.LfU8Na_item:after{transition:opacity var(--ds-transition-duration-fast,.1s) ease-out}}}@media (hover:none),(pointer:coarse){.LfU8Na_mount,.LfU8Na_creationGuard{--tabs-strip-height:48px}.LfU8Na_groupFace{--group-face-inset:6px}.LfU8Na_strip .LfU8Na_groupHeader{min-block-size:40px}.LfU8Na_groupControls,.LfU8Na_item{height:44px}.LfU8Na_strip .LfU8Na_close{width:32px;height:32px;inset-inline-end:0}.LfU8Na_strip :is(.LfU8Na_add,.LfU8Na_about){width:36px;height:36px}.LfU8Na_strip .LfU8Na_update{height:36px}.LfU8Na_strip .LfU8Na_tab{padding-inline-end:34px}}@media (prefers-reduced-motion:reduce){.LfU8Na_refresh[data-refreshing] svg,.LfU8Na_hint{animation:none}}@container LfU8Na_dsh-session-tab (width<=108px){.LfU8Na_strip :is(.LfU8Na_tab,.LfU8Na_refresh){--tab-leading-inset:7px}.LfU8Na_strip .LfU8Na_tab{column-gap:4px}.LfU8Na_tabCaption{gap:2px}}@container LfU8Na_dsh-session-tab (width<=88px){.LfU8Na_item[data-group-motion]>button{pointer-events:none}}@container (width<=520px){.LfU8Na_item{--tabs-ideal-width:150px;--tabs-min-width:84px}.LfU8Na_item:is([data-tab-workspace],[data-dsh-tab-bar=creating]){--tabs-min-width:88px}.LfU8Na_groupName{max-inline-size:6em}}@container (width<=360px){.LfU8Na_groupName{max-inline-size:4em}.LfU8Na_strip .LfU8Na_update{white-space:normal;max-inline-size:58px;padding-inline:4px;font-size:11px}.LfU8Na_update svg{display:none}.LfU8Na_updateText{text-align:center}}@media (forced-colors:active){.LfU8Na_strip{--tabs-frame:Canvas;--tabs-page:Canvas;--tabs-edge:ButtonText;--tabs-divider:ButtonBorder;--tabs-focus:Highlight}.LfU8Na_surface,.LfU8Na_strip:after,.LfU8Na_groupControls:after,.LfU8Na_tab:after{forced-color-adjust:none}.LfU8Na_strip,.LfU8Na_groupControls,.LfU8Na_item{--group-rail:ButtonText}.LfU8Na_groupFace:before{border:1px solid buttontext}.LfU8Na_groupFace:has([aria-controls]):before{border-color:highlight}}";
		const tagId$2 = "dsh-tab-bar/tabs.module.css";
		if (typeof document !== "undefined" && document.querySelector("style[data-plugin-css=" + JSON.stringify(tagId$2) + "]") === null) {
			const tag = document.createElement("style");
			tag.dataset.plugin = "dsh-tab-bar";
			tag.dataset.pluginCss = tagId$2;
			tag.textContent = css$2;
			document.head.appendChild(tag);
		}
		var tabs_module_css_48ae985410_default = {
			"about": "LfU8Na_about",
			"add": "LfU8Na_add",
			"close": "LfU8Na_close",
			"conversationIcon": "LfU8Na_conversationIcon",
			"countSlot": "LfU8Na_countSlot",
			"creatingPage": "LfU8Na_creatingPage",
			"creationGuard": "LfU8Na_creationGuard",
			"dsh-session-tab": "LfU8Na_dsh-session-tab",
			"error": "LfU8Na_error",
			"groupClose": "LfU8Na_groupClose",
			"groupCloseSlot": "LfU8Na_groupCloseSlot",
			"groupControls": "LfU8Na_groupControls",
			"groupCount": "LfU8Na_groupCount",
			"groupFace": "LfU8Na_groupFace",
			"groupHeader": "LfU8Na_groupHeader",
			"groupName": "LfU8Na_groupName",
			"hint": "LfU8Na_hint",
			"hint-in": "LfU8Na_hint-in",
			"hintMeta": "LfU8Na_hintMeta",
			"item": "LfU8Na_item",
			"labelText": "LfU8Na_labelText",
			"list": "LfU8Na_list",
			"menuAnchor": "LfU8Na_menuAnchor",
			"mount": "LfU8Na_mount",
			"navigationIcon": "LfU8Na_navigationIcon",
			"navigationIconSeat": "LfU8Na_navigationIconSeat",
			"refresh": "LfU8Na_refresh",
			"refresh-spin": "LfU8Na_refresh-spin",
			"refreshToastIcon": "LfU8Na_refreshToastIcon",
			"returnToSource": "LfU8Na_returnToSource",
			"rightActions": "LfU8Na_rightActions",
			"status": "LfU8Na_status",
			"strip": "LfU8Na_strip",
			"surface": "LfU8Na_surface",
			"surfaceCenter": "LfU8Na_surfaceCenter",
			"tab": "LfU8Na_tab",
			"tabCaption": "LfU8Na_tabCaption",
			"tabHint": "LfU8Na_tabHint",
			"tabPin": "LfU8Na_tabPin",
			"title": "LfU8Na_title",
			"unread": "LfU8Na_unread",
			"update": "LfU8Na_update",
			"updateText": "LfU8Na_updateText"
		};
		// src/client/AboutDialog.tsx
		const AUTHOR_URL = "https://github.com/houyanchao/";
		const REPOSITORY_PATH = "houyanchao/dsh-tab-bar";
		const REPOSITORY = "https://github.com/" + REPOSITORY_PATH;
		const TIMELINE_GUIDE = AUTHOR_URL + TIMELINE_PACKAGE + "#-安装";
		const browserStores = [{
			label: "Chrome",
			href: "https://chromewebstore.google.com/detail/fgebdnlceacaiaeikopldglhffljjlhh"
		}, {
			label: "Edge",
			href: "https://microsoftedge.microsoft.com/addons/detail/ekednjjojnhlajfobalaaihkibbdcbab"
		}];
		function ExternalArrow() {
			return /* @__PURE__ */ (0, react_jsx_runtime.jsx)("svg", {
				className: about_module_css_026ddd4eb0_default.arrow,
				viewBox: "0 0 16 16",
				"aria-hidden": "true",
				children: /* @__PURE__ */ (0, react_jsx_runtime.jsx)("path", { d: "M4.5 11.5 11.5 4.5m-6 0h6v6" })
			});
		}
		function isBackdrop({ currentTarget, target, clientX, clientY }) {
			if (target !== currentTarget) return false;
			const { left, right, top, bottom } = currentTarget.getBoundingClientRect();
			return clientX < left || clientX >= right || clientY < top || clientY >= bottom;
		}
		function installLabel({ inventory, installed, pending }) {
			if (pending) return "about.pluginInstalling";
			if (inventory === "loading") return "about.pluginChecking";
			if (inventory === "failed") return "about.pluginRetry";
			return installed ? "about.pluginInstalled" : "about.pluginInstall";
		}
		function TimelineRecommendation({ t, installer }) {
			const state = (0, react.useSyncExternalStore)(installer.subscribe, installer.getSnapshot);
			const { inventory, installed, pending, error } = state;
			const label = inventory === "unavailable" ? t("about.pluginGuide") : t(installLabel(state));
			const actionLabel = t("about.pluginActionLabel", {
				name: TIMELINE_PACKAGE,
				action: label
			});
			return /* @__PURE__ */ (0, react_jsx_runtime.jsxs)("li", {
				className: about_module_css_026ddd4eb0_default.pluginRow,
				children: [
					/* @__PURE__ */ (0, react_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, react_jsx_runtime.jsx)("strong", { children: TIMELINE_PACKAGE }), /* @__PURE__ */ (0, react_jsx_runtime.jsx)("p", { children: t("about.timelineDescription") })] }),
					/* @__PURE__ */ (0, react_jsx_runtime.jsx)("div", {
						className: about_module_css_026ddd4eb0_default.pluginActions,
						"aria-live": "polite",
						children: inventory === "unavailable" ? /* @__PURE__ */ (0, react_jsx_runtime.jsxs)("a", {
							className: about_module_css_026ddd4eb0_default.pluginAction,
							href: TIMELINE_GUIDE,
							target: "_blank",
							rel: "noopener noreferrer",
							"aria-label": actionLabel,
							children: [
								label,
								" ",
								/* @__PURE__ */ (0, react_jsx_runtime.jsx)(ExternalArrow, {})
							]
						}) : /* @__PURE__ */ (0, react_jsx_runtime.jsx)("button", {
							type: "button",
							className: about_module_css_026ddd4eb0_default.pluginAction,
							"aria-label": actionLabel,
							disabled: inventory === "loading" || pending || inventory === "ready" && installed,
							onClick: () => {
								inventory === "failed" ? installer.refresh() : installer.install();
							},
							children: label
						})
					}),
					inventory === "failed" && /* @__PURE__ */ (0, react_jsx_runtime.jsx)("p", {
						className: about_module_css_026ddd4eb0_default.installError,
						role: "alert",
						children: t("about.pluginInventoryError")
					}),
					error && /* @__PURE__ */ (0, react_jsx_runtime.jsxs)("p", {
						className: about_module_css_026ddd4eb0_default.installError,
						role: "alert",
						children: [
							error.problem === "not-found" ? t("about.pluginNotFound") : t("about.pluginInstallError"),
							" ",
							error.problem !== "not-found" && error.message && /* @__PURE__ */ (0, react_jsx_runtime.jsxs)(react_jsx_runtime.Fragment, { children: [error.message, " "] }),
							/* @__PURE__ */ (0, react_jsx_runtime.jsx)("a", {
								href: TIMELINE_GUIDE,
								target: "_blank",
								rel: "noopener noreferrer",
								children: t("about.pluginGuide")
							})
						]
					})
				]
			});
		}
		function AboutContent({ t, descriptionId, installer }) {
			const pluginsHeading = (0, react.useId)();
			return /* @__PURE__ */ (0, react_jsx_runtime.jsxs)("div", {
				className: about_module_css_026ddd4eb0_default.content,
				children: [
					/* @__PURE__ */ (0, react_jsx_runtime.jsx)("p", {
						className: about_module_css_026ddd4eb0_default.intro,
						id: descriptionId,
						children: t("about.description")
					}),
					/* @__PURE__ */ (0, react_jsx_runtime.jsxs)("div", {
						className: about_module_css_026ddd4eb0_default.repository,
						children: [
							/* @__PURE__ */ (0, react_jsx_runtime.jsxs)("a", {
								className: about_module_css_026ddd4eb0_default.repositoryTitle,
								href: REPOSITORY,
								target: "_blank",
								rel: "noopener noreferrer",
								children: [/* @__PURE__ */ (0, react_jsx_runtime.jsx)("svg", {
									className: about_module_css_026ddd4eb0_default.repoIcon,
									viewBox: "0 0 16 16",
									"aria-hidden": "true",
									children: /* @__PURE__ */ (0, react_jsx_runtime.jsx)("path", {
										fill: "currentColor",
										stroke: "none",
										d: "M6.766 11.328c-2.063-.25-3.516-1.734-3.516-3.656 0-.781.281-1.625.75-2.188-.203-.515-.172-1.609.063-2.062.625-.078 1.468.25 1.968.703.594-.187 1.219-.281 1.985-.281.765 0 1.39.094 1.953.265.484-.437 1.344-.765 1.969-.687.218.422.25 1.515.046 2.047.5.593.766 1.39.766 2.203 0 1.922-1.453 3.375-3.547 3.64.531.344.89 1.094.89 1.954v1.625c0 .468.391.734.86.547C13.781 14.359 16 11.53 16 8.03 16 3.61 12.406 0 7.984 0 3.563 0 0 3.61 0 8.031a7.88 7.88 0 0 0 5.172 7.422c.422.156.828-.125.828-.547v-1.25c-.219.094-.5.156-.75.156-1.031 0-1.64-.562-2.078-1.609-.172-.422-.36-.672-.719-.719-.187-.015-.25-.093-.25-.187 0-.188.313-.328.625-.328.453 0 .844.281 1.25.86.313.452.64.655 1.031.655s.641-.14 1-.5c.266-.265.47-.5.657-.656"
									})
								}), t("about.github")]
							}),
							/* @__PURE__ */ (0, react_jsx_runtime.jsxs)("a", {
								className: about_module_css_026ddd4eb0_default.feedbackLink,
								href: `${REPOSITORY}/issues/new`,
								target: "_blank",
								rel: "noopener noreferrer",
								children: [
									t("about.feedback"),
									" ",
									/* @__PURE__ */ (0, react_jsx_runtime.jsx)(ExternalArrow, {})
								]
							}),
							/* @__PURE__ */ (0, react_jsx_runtime.jsxs)("a", {
								className: `${about_module_css_026ddd4eb0_default.pluginAction} ${about_module_css_026ddd4eb0_default.starAction}`,
								href: REPOSITORY,
								target: "_blank",
								rel: "noopener noreferrer",
								"aria-label": `${t("about.star")} ${REPOSITORY_PATH}`,
								children: [/* @__PURE__ */ (0, react_jsx_runtime.jsx)("svg", {
									viewBox: "0 0 24 24",
									"aria-hidden": "true",
									children: /* @__PURE__ */ (0, react_jsx_runtime.jsx)("path", {
										fill: "currentColor",
										d: "M12 2.5 15 8.7 21.8 9.7 16.9 14.5 18 21.2 12 18 6 21.2 7.1 14.5 2.2 9.7 9 8.7Z"
									})
								}), t("about.star")]
							}),
							/* @__PURE__ */ (0, react_jsx_runtime.jsx)("p", {
								className: about_module_css_026ddd4eb0_default.starHint,
								children: t("about.starHint")
							})
						]
					}),
					/* @__PURE__ */ (0, react_jsx_runtime.jsxs)("section", {
						className: about_module_css_026ddd4eb0_default.recommend,
						"aria-labelledby": pluginsHeading,
						children: [/* @__PURE__ */ (0, react_jsx_runtime.jsx)("h3", {
							id: pluginsHeading,
							children: t("about.authorPlugins")
						}), /* @__PURE__ */ (0, react_jsx_runtime.jsxs)("ul", {
							className: about_module_css_026ddd4eb0_default.pluginList,
							children: [/* @__PURE__ */ (0, react_jsx_runtime.jsx)(TimelineRecommendation, {
								t,
								installer
							}), /* @__PURE__ */ (0, react_jsx_runtime.jsxs)("li", {
								className: about_module_css_026ddd4eb0_default.pluginRow,
								children: [/* @__PURE__ */ (0, react_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, react_jsx_runtime.jsx)("strong", { children: "timeline" }), /* @__PURE__ */ (0, react_jsx_runtime.jsx)("p", { children: t("about.browserTimelineDescription") })] }), /* @__PURE__ */ (0, react_jsx_runtime.jsx)("div", {
									className: about_module_css_026ddd4eb0_default.pluginActions,
									children: browserStores.map(({ label, href }) => /* @__PURE__ */ (0, react_jsx_runtime.jsxs)("a", {
										className: about_module_css_026ddd4eb0_default.pluginAction,
										href,
										target: "_blank",
										rel: "noopener noreferrer",
										"aria-label": t("about.pluginActionLabel", {
											name: "timeline",
											action: label
										}),
										children: [
											label,
											" ",
											/* @__PURE__ */ (0, react_jsx_runtime.jsx)(ExternalArrow, {})
										]
									}, label))
								})]
							})]
						})]
					})
				]
			});
		}
		function AboutButton({ t, hint, hideHint, installer }) {
			const trigger = (0, react.useRef)(null);
			const dialog = (0, react.useRef)(null);
			const scrollArea = (0, react.useRef)(null);
			const downOnBackdrop = (0, react.useRef)(false);
			const copyRequest = (0, react.useRef)(0);
			const [shareResult, setShareResult] = (0, react.useState)(null);
			const title = (0, react.useId)();
			const description = (0, react.useId)();
			const shareText = t("about.shareText");
			(0, react.useEffect)(() => {
				if (shareResult !== "copied") return;
				const timer = window.setTimeout(() => setShareResult(null), 2e3);
				return () => window.clearTimeout(timer);
			}, [shareResult]);
			async function copyPluginInfo() {
				const request = ++copyRequest.current;
				const copied = await (0, _deepseek_ai_dsh_client_ui_primitives.writeClipboard)(shareText);
				if (request !== copyRequest.current) return;
				if (!copied && scrollArea.current) scrollArea.current.scrollTop = 0;
				setShareResult(copied ? "copied" : "failed");
			}
			return /* @__PURE__ */ (0, react_jsx_runtime.jsxs)(react_jsx_runtime.Fragment, { children: [/* @__PURE__ */ (0, react_jsx_runtime.jsx)("button", {
				ref: trigger,
				className: tabs_module_css_48ae985410_default.about,
				type: "button",
				"data-dsh-tab-bar": "about",
				"aria-label": t("about.open"),
				"aria-haspopup": "dialog",
				...hint,
				onClick: () => {
					hideHint();
					dialog.current?.showModal();
					if (scrollArea.current) scrollArea.current.scrollTop = 0;
				},
				children: /* @__PURE__ */ (0, react_jsx_runtime.jsxs)("svg", {
					viewBox: "0 0 16 16",
					"aria-hidden": "true",
					children: [
						/* @__PURE__ */ (0, react_jsx_runtime.jsx)("circle", {
							cx: "8",
							cy: "8",
							r: "6"
						}),
						/* @__PURE__ */ (0, react_jsx_runtime.jsx)("path", { d: "M8 7.5v3" }),
						/* @__PURE__ */ (0, react_jsx_runtime.jsx)("circle", {
							cx: "8",
							cy: "5.4",
							r: ".15"
						})
					]
				})
			}), (0, react_dom.createPortal)(/* @__PURE__ */ (0, react_jsx_runtime.jsxs)("dialog", {
				ref: dialog,
				className: about_module_css_026ddd4eb0_default.dialog,
				"data-dsh-tab-bar": "about-dialog",
				"aria-labelledby": title,
				"aria-describedby": description,
				onClose: () => {
					copyRequest.current++;
					setShareResult(null);
					trigger.current?.focus({ preventScroll: true });
				},
				onPointerDown: (event) => {
					downOnBackdrop.current = isBackdrop(event);
				},
				onPointerCancel: () => {
					downOnBackdrop.current = false;
				},
				onClick: (event) => {
					const dismiss = downOnBackdrop.current && isBackdrop(event);
					downOnBackdrop.current = false;
					if (dismiss) event.currentTarget.close();
				},
				children: [/* @__PURE__ */ (0, react_jsx_runtime.jsxs)("header", {
					className: about_module_css_026ddd4eb0_default.header,
					children: [
						/* @__PURE__ */ (0, react_jsx_runtime.jsx)("img", {
							className: about_module_css_026ddd4eb0_default.mark,
							src: tab_mark_blue_white_default,
							alt: "",
							width: 40,
							height: 40
						}),
						/* @__PURE__ */ (0, react_jsx_runtime.jsxs)("div", {
							className: about_module_css_026ddd4eb0_default.titles,
							children: [/* @__PURE__ */ (0, react_jsx_runtime.jsx)("h2", {
								id: title,
								children: t("about.title")
							}), /* @__PURE__ */ (0, react_jsx_runtime.jsx)("span", {
								className: about_module_css_026ddd4eb0_default.packageName,
								children: NS
							})]
						}),
						/* @__PURE__ */ (0, react_jsx_runtime.jsxs)("button", {
							type: "button",
							className: `${about_module_css_026ddd4eb0_default.pluginAction} ${about_module_css_026ddd4eb0_default.share}`,
							title: t("about.shareHint", { info: shareText }),
							"aria-live": "polite",
							"data-copied": shareResult === "copied",
							onClick: () => {
								copyPluginInfo();
							},
							children: [/* @__PURE__ */ (0, react_jsx_runtime.jsx)("svg", {
								viewBox: "0 0 16 16",
								"aria-hidden": "true",
								children: shareResult === "copied" ? /* @__PURE__ */ (0, react_jsx_runtime.jsx)("path", { d: "m2.5 8.5 3.5 3.5 7.5-8" }) : /* @__PURE__ */ (0, react_jsx_runtime.jsx)("path", { d: "M8 10V1.5m-3 3 3-3 3 3M4.5 7H3a1 1 0 0 0-1 1v5a1 1 0 0 0 1 1h10a1 1 0 0 0 1-1V8a1 1 0 0 0-1-1h-1.5" })
							}), t(shareResult === "copied" ? "about.copied" : "about.share")]
						}),
						/* @__PURE__ */ (0, react_jsx_runtime.jsx)("button", {
							className: about_module_css_026ddd4eb0_default.close,
							type: "button",
							"aria-label": t("about.close"),
							title: t("about.close"),
							onClick: () => dialog.current?.close(),
							children: /* @__PURE__ */ (0, react_jsx_runtime.jsx)("svg", {
								viewBox: "0 0 16 16",
								"aria-hidden": "true",
								children: /* @__PURE__ */ (0, react_jsx_runtime.jsx)("path", { d: "m4 4 8 8m0-8-8 8" })
							})
						})
					]
				}), /* @__PURE__ */ (0, react_jsx_runtime.jsxs)("div", {
					className: about_module_css_026ddd4eb0_default.scrollArea,
					ref: scrollArea,
					children: [shareResult === "failed" && /* @__PURE__ */ (0, react_jsx_runtime.jsxs)("div", {
						className: about_module_css_026ddd4eb0_default.copyFallback,
						role: "alert",
						children: [t("about.copyFailed"), /* @__PURE__ */ (0, react_jsx_runtime.jsx)("span", { children: shareText })]
					}), /* @__PURE__ */ (0, react_jsx_runtime.jsx)(AboutContent, {
						t,
						descriptionId: description,
						installer
					})]
				})]
			}), document.body)] });
		}
		// src/client/navigationTabs.tsx
		const panelSlot = "sidebar.panellist";
		const storageKey = "dsh-tab-bar.navigation.v1";
		function readOpenPanels() {
			try {
				const saved = JSON.parse(localStorage.getItem(storageKey) ?? "null");
				if (Array.isArray(saved)) return [...new Set(saved.filter((id) => typeof id === "string" && id !== ""))];
			} catch {}
			return [];
		}
		function createNavigationTabs(ctx) {
			let openPanels = readOpenPanels();
			let cachedPanelIds = new Set(openPanels);
			const missing = /* @__PURE__ */ new Set();
			let observed = null;
			const sidebarPanels = /* @__PURE__ */ new Map();
			let snapshot = [];
			const listeners = /* @__PURE__ */ new Set();
			function save(ids) {
				openPanels = ids;
				const stored = ids.filter((id) => !missing.has(id));
				cachedPanelIds = new Set(stored);
				try {
					localStorage.setItem(storageKey, JSON.stringify(stored));
				} catch {}
			}
			function sync() {
				const mainKeys = new Set(ctx.slots.entriesOfSlot("main").map((entry) => entry.options.key));
				sidebarPanels.clear();
				for (const { options } of ctx.slots.entriesOfSlot(panelSlot)) if (options.id && mainKeys.has(options.id)) sidebarPanels.set(options.id, {
					id: options.id,
					title: (0, _deepseek_ai_dsh_client_ui_slots.resolveSlotLabel)(options.label) || options.id
				});
				const previousMissing = missing.size;
				for (const id of missing) if (sidebarPanels.has(id)) missing.delete(id);
				if (observed && sidebarPanels.has(observed) && !openPanels.includes(observed)) save([...openPanels, observed]);
				else if (missing.size !== previousMissing) save(openPanels);
				const next = openPanels.flatMap((id) => sidebarPanels.get(id) ?? []);
				if (snapshot.length === next.length && snapshot.every((tab, index) => tab.id === next[index].id && tab.title === next[index].title)) return;
				snapshot = next;
				for (const listener of listeners) listener();
			}
			ctx.effect(() => ctx.slots.subscribe(panelSlot, sync), "dsh-tab-bar: navigation entries");
			ctx.effect(() => ctx.slots.subscribe("main", sync), "dsh-tab-bar: navigation pages");
			ctx.effect(() => ctx.locale.subscribe(sync), "dsh-tab-bar: navigation labels");
			sync();
			return {
				get cachedPanelIds() {
					return cachedPanelIds;
				},
				pruneMissing() {
					for (const id of openPanels) if (!sidebarPanels.has(id)) missing.add(id);
					if (missing.size) save(openPanels);
				},
				getSnapshot: () => snapshot,
				panel: (id) => id === null ? void 0 : sidebarPanels.get(id),
				subscribe(listener) {
					listeners.add(listener);
					return () => {
						listeners.delete(listener);
					};
				},
				observe(id) {
					if (observed === id) return;
					observed = id;
					sync();
				},
				move(id, target) {
					const order = snapshot.map((tab) => tab.id);
					const from = order.indexOf(id);
					const to = order.indexOf(target);
					if (from < 0 || to < 0 || from === to) return;
					const visible = new Set(order);
					order.splice(from, 1);
					order.splice(to, 0, id);
					let index = 0;
					save(openPanels.map((open) => visible.has(open) ? order[index++] : open));
					sync();
				},
				remove(id, keepIfSelected = false) {
					if (keepIfSelected && observed === id) return;
					if (observed === id) observed = null;
					save(openPanels.filter((open) => open !== id));
					sync();
				}
			};
		}
		function NavigationIcon({ title, active }) {
			const icon = (0, react.useRef)(null);
			(0, react.useLayoutEffect)(() => {
				const target = icon.current;
				const sidebar = document.querySelector("[data-slot=\"sidebar\"]");
				if (!target || !sidebar) return;
				target.replaceChildren();
				const copy = () => {
					const glyphs = [...sidebar.querySelectorAll("[data-slot=\"sidebar.panellist\"] svg")].filter((svg) => svg.closest("button")?.getAttribute("aria-label") === title);
					const glyph = active ? glyphs.find((svg) => svg.closest("button")?.getAttribute("aria-current") === "page") ?? glyphs[0] : glyphs[0];
					if (!glyph) return false;
					const clone = glyph.cloneNode(true);
					clone.removeAttribute("id");
					for (const element of clone.querySelectorAll("[id]")) element.removeAttribute("id");
					target.replaceChildren(clone);
					return true;
				};
				if (copy()) return;
				const observer = new MutationObserver(() => {
					if (copy()) observer.disconnect();
				});
				observer.observe(sidebar, {
					childList: true,
					subtree: true,
					attributes: true,
					attributeFilter: ["aria-label"]
				});
				return () => observer.disconnect();
			}, [title, active]);
			return /* @__PURE__ */ (0, react_jsx_runtime.jsxs)("span", {
				className: tabs_module_css_48ae985410_default.navigationIcon,
				"aria-hidden": "true",
				"data-dsh-tab-bar": "navigation-icon",
				children: [/* @__PURE__ */ (0, react_jsx_runtime.jsx)("span", {
					className: tabs_module_css_48ae985410_default.navigationIconSeat,
					ref: icon
				}), /* @__PURE__ */ (0, react_jsx_runtime.jsxs)("svg", {
					viewBox: "0 0 16 16",
					fill: "none",
					stroke: "currentColor",
					strokeWidth: "1.5",
					children: [/* @__PURE__ */ (0, react_jsx_runtime.jsx)("rect", {
						x: "2.5",
						y: "3.5",
						width: "11",
						height: "9",
						rx: "1.5"
					}), /* @__PURE__ */ (0, react_jsx_runtime.jsx)("path", { d: "M2.5 6.5h11" })]
				})]
			});
		}
		// src/updateStatus.ts
		const PACKAGE_NAME = "dsh-tab-bar";
		const UPDATE_ROUTE = "/api/dsh-tab-bar/update";
		// src/client/updates.ts
		const npmPluginUrl = "https://www.npmjs.com/package/dsh-tab-bar";
		const checkInterval = 3e5;
		const startupRetryDelay = 750;
		async function readPluginUpdate(signal) {
			try {
				const response = await fetch(UPDATE_ROUTE, {
					headers: { accept: "application/json" },
					cache: "no-store",
					signal
				});
				if (!response.ok) return;
				const { status, currentVersion, latestVersion } = await response.json();
				if (typeof currentVersion !== "string") return;
				switch (status) {
					case "update_available":
					case "release_pending":
					case "up_to_date":
					case "latest_unstable":
						if (typeof latestVersion === "string") return {
							status,
							currentVersion,
							latestVersion
						};
						break;
					case "unpublished":
					case "unreachable": return {
						status,
						currentVersion
					};
				}
			} catch {
				signal.throwIfAborted();
			}
		}
		function waitForStartupRetry(signal) {
			signal.throwIfAborted();
			return new Promise((resolve, reject) => {
				const onAbort = () => {
					window.clearTimeout(timer);
					reject(signal.reason);
				};
				const timer = window.setTimeout(() => {
					signal.removeEventListener("abort", onAbort);
					resolve();
				}, startupRetryDelay);
				signal.addEventListener("abort", onAbort, { once: true });
			});
		}
		function monitorPluginUpdates(ctx) {
			let availableVersion = null;
			const listeners = /* @__PURE__ */ new Set();
			ctx.effect(() => {
				const lifetime = new AbortController();
				const { signal } = lifetime;
				let checking = false;
				async function check(retryClientFailure = false) {
					if (checking || signal.aborted) return;
					checking = true;
					try {
						let result = await readPluginUpdate(signal);
						if (!result && retryClientFailure) {
							await waitForStartupRetry(signal);
							result = await readPluginUpdate(signal);
						}
						if (signal.aborted) return;
						const version = result?.status === "update_available" ? result.latestVersion : null;
						if (version === availableVersion) return;
						availableVersion = version;
						for (const listener of listeners) listener();
					} catch (error) {
						if (!signal.aborted) throw error;
					} finally {
						checking = false;
					}
				}
				const refresh = () => {
					check();
				};
				const timer = window.setInterval(refresh, checkInterval);
				window.addEventListener("focus", refresh);
				check(true);
				return () => {
					lifetime.abort();
					window.clearInterval(timer);
					window.removeEventListener("focus", refresh);
				};
			}, "dsh-tab-bar: update checks");
			return {
				getSnapshot: () => availableVersion,
				subscribe(listener) {
					listeners.add(listener);
					return () => {
						listeners.delete(listener);
					};
				},
				openDetails() {
					try {
						const navigation = ctx.get("pluginNavigation");
						if (typeof navigation?.openBundle !== "function") return false;
						navigation.openBundle(PACKAGE_NAME);
						return true;
					} catch {
						return false;
					}
				}
			};
		}
		// src/client/TabSurface.tsx
		function Shoulder({ grouped }) {
			const width = grouped ? 14 : 10;
			const height = grouped ? 12 : 10;
			const curve = grouped ? "M1 11 H3 A10 10 0 0 0 13 1 V0" : "M0 9.5 A8.5 8.5 0 0 0 8.5 1 V0";
			return /* @__PURE__ */ (0, react_jsx_runtime.jsxs)("svg", {
				width,
				height,
				viewBox: `0 0 ${width} ${height}`,
				focusable: "false",
				children: [/* @__PURE__ */ (0, react_jsx_runtime.jsx)("path", {
					d: `${curve} H${width} V${height} H0 Z`,
					fill: "var(--tabs-page)"
				}), /* @__PURE__ */ (0, react_jsx_runtime.jsx)("path", {
					d: curve,
					fill: "none",
					stroke: "var(--tab-outline)",
					strokeWidth: "var(--tab-outline-width)",
					strokeLinecap: "round"
				})]
			});
		}
		function TabSurface({ grouped }) {
			return /* @__PURE__ */ (0, react_jsx_runtime.jsxs)("span", {
				className: tabs_module_css_48ae985410_default.surface,
				"aria-hidden": "true",
				children: [
					/* @__PURE__ */ (0, react_jsx_runtime.jsx)(Shoulder, { grouped }),
					/* @__PURE__ */ (0, react_jsx_runtime.jsx)("span", { className: tabs_module_css_48ae985410_default.surfaceCenter }),
					/* @__PURE__ */ (0, react_jsx_runtime.jsx)(Shoulder, { grouped })
				]
			});
		}
		// src/client/FadingLabel.tsx
		function FadingLabel({ className, children }) {
			const label = (0, react.useRef)(null);
			const text = (0, react.useRef)(null);
			(0, react.useLayoutEffect)(() => {
				const clip = label.current;
				const content = text.current;
				if (!clip || !content) return;
				const observer = new ResizeObserver(() => {
					clip.toggleAttribute("data-truncated", content.getBoundingClientRect().width > clip.getBoundingClientRect().width);
				});
				observer.observe(clip);
				observer.observe(content);
				return () => observer.disconnect();
			}, []);
			return /* @__PURE__ */ (0, react_jsx_runtime.jsx)("span", {
				ref: label,
				className,
				children: /* @__PURE__ */ (0, react_jsx_runtime.jsx)("span", {
					ref: text,
					className: tabs_module_css_48ae985410_default.labelText,
					children
				})
			});
		}
		// src/client/workspaceIcons.ts
		const NoIcon = () => null;
		function resolveWorkspaceIcons(host) {
			return {
				ReferenceIcon: host.ReferenceIconRegular ?? host.ReferenceIcon ?? NoIcon,
				PlusIcon: host.IconPlusOutlineRegular ?? host.IconPlusOutline16 ?? NoIcon
			};
		}
		// \0dsh-css:src/client/workspaceGroup.module.css?350e911ff1.mjs
		const css$1 = ".Tcn57a_panel{--workspace-menu-fill:var(--dsw-alias-bg-layer-2,#2c2c2e);--workspace-menu-stroke:var(--dsw-elevation-stroke-color,var(--dsw-alias-border-l3,ButtonBorder));--open-session-ink:#fff;--closed-session-ink:var(--dsw-static-neutral-bluish-500,#979da6);z-index:1100;pointer-events:auto;-webkit-app-region:no-drag;inline-size:min(280px,100vw - 16px);position:fixed}.Tcn57a_arrow{z-index:1;left:clamp(16px, var(--arrow-x), calc(100% - 16px));fill:var(--workspace-menu-fill);stroke:var(--workspace-menu-stroke);stroke-width:.75px;pointer-events:bounding-box;position:absolute;bottom:100%;transform:translate(-50%)}.Tcn57a_panel[data-side=top] .Tcn57a_arrow{top:100%;bottom:auto;transform:translate(-50%)rotate(180deg)}.Tcn57a_panel .Tcn57a_menu{--heading-height:30px;z-index:0;width:100%;display:flex}.Tcn57a_menu [data-windowed-history]{overflow-anchor:none;position:relative}.Tcn57a_menu [data-windowed-history]:after{content:\"\";flex:0 0 var(--history-height)}.Tcn57a_menu [data-windowed-history]>*{inset-inline:0;top:var(--history-top);position:absolute}.Tcn57a_heading{z-index:1;box-sizing:border-box;height:var(--heading-height);border-bottom:.5px solid var(--dsw-alias-border-l2);color:var(--dsw-alias-label-secondary,CanvasText);white-space:nowrap;text-overflow:ellipsis;padding:5px 8px;font-size:12px;font-weight:600;line-height:19px;position:absolute;inset:4px 4px auto;overflow:hidden}.Tcn57a_openSession{color:var(--open-session-ink);font-weight:600}.Tcn57a_closedSession{color:var(--closed-session-ink)}.Tcn57a_session{align-items:center;gap:8px;display:flex}.Tcn57a_session>span{white-space:nowrap;text-overflow:ellipsis;overflow:hidden}.Tcn57a_session>:first-child{flex:1;min-width:0}.Tcn57a_state{max-inline-size:56%;color:var(--dsw-alias-label-tertiary,GrayText);flex:none;font-size:12px;font-weight:500}.Tcn57a_marker{top:-5px;corner-shape:round;background:var(--tabs-frame);pointer-events:none;border-radius:50%;place-items:center;width:12px;height:12px;display:grid;position:absolute;inset-inline-end:-5px}.Tcn57a_menu>[role=menu]{z-index:0;width:100%;min-width:0;max-height:min(360px, var(--available-height,calc(100vh - 16px)));--dsw-menu-surface-fill:var(--workspace-menu-fill);--dsw-specific-menu:var(--workspace-menu-fill);--dsw-alias-interactive-bg-hover:var(--dsw-alias-bg-base,Canvas);padding-block-start:calc(var(--heading-height) + 7px);position:static}body:not([data-ds-dark-theme]) .Tcn57a_panel{--workspace-menu-fill:var(--dsw-static-neutral-bluish-100,#ebeef2);--workspace-menu-stroke:var(--dsw-alias-border-l4);--open-session-ink:#000;--closed-session-ink:#696b70}body:not([data-ds-dark-theme]) .Tcn57a_menu>[role=menu]{--dsw-elevation-stroke-color:var(--workspace-menu-stroke)}";
		const tagId$1 = "dsh-tab-bar/workspaceGroup.module.css";
		if (typeof document !== "undefined" && document.querySelector("style[data-plugin-css=" + JSON.stringify(tagId$1) + "]") === null) {
			const tag = document.createElement("style");
			tag.dataset.plugin = "dsh-tab-bar";
			tag.dataset.pluginCss = tagId$1;
			tag.textContent = css$1;
			document.head.appendChild(tag);
		}
		var workspaceGroup_module_css_350e911ff1_default = {
			"arrow": "Tcn57a_arrow",
			"closedSession": "Tcn57a_closedSession",
			"heading": "Tcn57a_heading",
			"marker": "Tcn57a_marker",
			"menu": "Tcn57a_menu",
			"openSession": "Tcn57a_openSession",
			"panel": "Tcn57a_panel",
			"session": "Tcn57a_session",
			"state": "Tcn57a_state"
		};
		// src/client/WorkspaceGroup.tsx
		const { Menu: Menu$1, StateDot: StateDot$1 } = _deepseek_ai_dsh_client_ui_primitives;
		const { PlusIcon, ReferenceIcon } = resolveWorkspaceIcons(_deepseek_ai_dsh_client_ui_primitives);
		const windowSize = 40;
		const overscan = 8;
		function WorkspaceMenu({ controller, workspaceId, openTabs, activeId, t, onOpen, title, titleId, creating, onCreate, onClose, returnFocus }) {
			const sessions = (0, react.useSyncExternalStore)(controller.subscribeWorkspaceSessions, () => controller.getWorkspaceSessions(workspaceId));
			const root = (0, react.useRef)(null);
			const stride = (0, react.useRef)(0);
			const [offset, setOffset] = (0, react.useState)(0);
			const [focusedId, setFocusedId] = (0, react.useState)(null);
			const focusedIndex = (0, react.useMemo)(() => focusedId === null ? -1 : sessions.findIndex((row) => row.id === focusedId), [sessions, focusedId]);
			const maxStart = Math.max(0, sessions.length - windowSize);
			const start = Math.min(maxStart, offset);
			const visibleIndices = Array.from({ length: Math.min(windowSize, sessions.length) }, (_, i) => start + i);
			if (focusedIndex >= 0 && focusedIndex < start) visibleIndices.unshift(focusedIndex);
			if (focusedIndex >= start + windowSize) visibleIndices.push(focusedIndex);
			const openIds = (0, react.useMemo)(() => new Set(openTabs.map((tab) => tab.id)), [openTabs]);
			const items = visibleIndices.map((index) => {
				const { id, title, state } = sessions[index];
				const label = title || t("tab.untitled");
				const status = state && t(taskLabels[state]);
				const group = state && taskGroup(state);
				const tone = openIds.has(id) ? workspaceGroup_module_css_350e911ff1_default.openSession : workspaceGroup_module_css_350e911ff1_default.closedSession;
				return {
					id,
					icon: group ? /* @__PURE__ */ (0, react_jsx_runtime.jsx)(StateDot$1, { state: taskDotStates[group] }) : /* @__PURE__ */ (0, react_jsx_runtime.jsx)(ReferenceIcon, {
						kind: "session",
						size: 16,
						className: tone
					}),
					label: /* @__PURE__ */ (0, react_jsx_runtime.jsxs)("span", {
						className: workspaceGroup_module_css_350e911ff1_default.session,
						"data-dsh-tab-bar": "workspace-session",
						"data-session-id": id,
						"data-history-index": index,
						title: status ? label + " · " + status : label,
						"aria-current": activeId === id ? "true" : void 0,
						children: [/* @__PURE__ */ (0, react_jsx_runtime.jsx)("span", {
							className: tone,
							children: label
						}), status && /* @__PURE__ */ (0, react_jsx_runtime.jsx)("span", {
							className: workspaceGroup_module_css_350e911ff1_default.state,
							"data-task-group": group,
							children: status
						})]
					})
				};
			});
			if (!items.length) items.push({
				type: "label",
				id: "empty",
				text: t("group.empty")
			});
			(0, react.useLayoutEffect)(() => {
				const setPosition = (label, index) => {
					const button = label?.closest("button");
					button?.setAttribute("aria-posinset", String(index + 1));
					button?.setAttribute("aria-setsize", String(sessions.length + 1));
				};
				const viewport = root.current?.querySelector("[data-history-index]")?.closest("[role=\"presentation\"]");
				if (viewport) {
					viewport.toggleAttribute("data-windowed-history", maxStart > 0);
					if (maxStart > 0) {
						const row = viewport.firstElementChild;
						stride.current = row.getBoundingClientRect().height + (parseFloat(getComputedStyle(viewport).rowGap) || 0);
						viewport.style.setProperty("--history-height", sessions.length * stride.current + "px");
					}
					for (const item of viewport.children) {
						const label = item.querySelector("[data-history-index]");
						if (!label) continue;
						const index = Number(label.dataset.historyIndex);
						setPosition(label, index);
						if (maxStart > 0 && item instanceof HTMLElement) item.style.setProperty("--history-top", index * stride.current + "px");
					}
				} else root.current?.querySelector("[data-windowed-history]")?.removeAttribute("data-windowed-history");
				setPosition(root.current?.querySelector("[data-dsh-tab-bar=\"workspace-new\"]"), sessions.length);
				if (focusedId !== null && document.activeElement === document.body) (root.current?.querySelector("[data-history-index=\"" + focusedIndex + "\"]")?.closest("button") ?? returnFocus())?.focus({ preventScroll: true });
			});
			function navigateRows(event) {
				if (![
					"ArrowDown",
					"ArrowUp",
					"Home",
					"End"
				].includes(event.key) || !(event.target instanceof Element)) return;
				const button = event.target.closest("button");
				if (!button) return;
				const count = sessions.length + (creating ? 0 : 1);
				if (count === 0) return;
				event.preventDefault();
				event.stopPropagation();
				const index = Number(button.querySelector("[data-history-index]")?.dataset.historyIndex ?? sessions.length);
				const next = event.key === "Home" ? 0 : event.key === "End" ? count - 1 : (index + (event.key === "ArrowDown" ? 1 : -1) + count) % count;
				if (next < sessions.length && (next < start || next >= start + windowSize)) (0, react_dom.flushSync)(() => setOffset(Math.max(0, Math.min(maxStart, next - overscan))));
				const selector = next === sessions.length ? "[data-dsh-tab-bar=\"workspace-new\"]" : "[data-history-index=\"" + next + "\"]";
				root.current?.querySelector(selector)?.closest("button")?.focus();
			}
			const menuProps = {
				returnFocus,
				onClose
			};
			const heading = /* @__PURE__ */ (0, react_jsx_runtime.jsx)("span", {
				className: workspaceGroup_module_css_350e911ff1_default.heading,
				id: titleId,
				role: "heading",
				"aria-level": 2,
				title,
				children: title
			});
			return /* @__PURE__ */ (0, react_jsx_runtime.jsx)("div", {
				ref: root,
				onKeyDown: navigateRows,
				onFocusCapture: (event) => {
					const label = event.target.closest("button")?.querySelector("[data-history-index]");
					setFocusedId(label?.dataset.sessionId ?? null);
				},
				onScrollCapture: (event) => {
					const viewport = event.target;
					if (viewport instanceof HTMLElement && viewport.hasAttribute("data-windowed-history") && stride.current > 0) setOffset(Math.max(0, Math.min(maxStart, Math.floor(viewport.scrollTop / stride.current) - overscan)));
				},
				children: /* @__PURE__ */ (0, react_jsx_runtime.jsx)(Menu$1, {
					...menuProps,
					open: true,
					dense: true,
					className: workspaceGroup_module_css_350e911ff1_default.menu,
					anchor: heading,
					items,
					selectedId: activeId ?? void 0,
					footer: [{
						id: "",
						icon: /* @__PURE__ */ (0, react_jsx_runtime.jsx)(PlusIcon, { size: 16 }),
						disabled: creating,
						label: /* @__PURE__ */ (0, react_jsx_runtime.jsx)("span", {
							"data-dsh-tab-bar": "workspace-new",
							children: t("tab.create")
						})
					}],
					onSelect: (id) => {
						if (id) onOpen(id);
						else onCreate();
					}
				})
			});
		}
		function WorkspaceGroup({ workspaceId, name, path, contextMenu, isContextMenuOpen, openTabs, collapsed, activeId, creating, controller, t, previewOpen, setPreviewOpen, onHover, onToggle, onCloseGroup, onOpen, onCreate }) {
			const count = openTabs.length;
			const closable = openTabs.reduce((n, tab) => canBulkClose(tab) ? n + 1 : n, 0);
			const hiddenGroup = collapsed ? hiddenTaskGroup(openTabs, activeId) : void 0;
			const [hovered, setHovered] = (0, react.useState)(false);
			const anchor = (0, react.useRef)(null);
			const closeReadyAt = (0, react.useRef)(0);
			const panel = (0, react.useRef)(null);
			const timer = (0, react.useRef)(void 0);
			const enterWithKeyboard = (0, react.useRef)(false);
			const panelId = (0, react.useId)();
			const titleId = panelId + "-title";
			const returnFocus = (0, react.useCallback)(() => anchor.current, []);
			const dismiss = (0, react.useCallback)(() => {
				window.clearTimeout(timer.current);
				enterWithKeyboard.current = false;
				setPreviewOpen((current) => current === workspaceId ? null : current);
			}, [setPreviewOpen, workspaceId]);
			(0, react.useEffect)(() => dismiss, [dismiss]);
			const place = (0, react.useCallback)(() => {
				const button = anchor.current;
				const card = panel.current;
				const rail = button?.closest("[role=\"tablist\"]");
				if (!button || !card || !rail) return;
				const rect = button.getBoundingClientRect();
				const clip = rail.getBoundingClientRect();
				if (!button.isConnected || rect.right <= clip.left || rect.left >= clip.right || rect.bottom <= 0 || rect.top >= window.innerHeight || rail.hasAttribute("data-reordering")) {
					dismiss();
					return;
				}
				const margin = 8;
				const gap = 8;
				const below = window.innerHeight - rect.bottom - gap - margin;
				const above = rect.top - gap - margin;
				const useAbove = below < 180 && above > below;
				card.dataset.side = useAbove ? "top" : "bottom";
				card.style.setProperty("--available-height", Math.max(0, useAbove ? above : below) + "px");
				card.style.top = useAbove ? "auto" : Math.round(rect.bottom + gap) + "px";
				card.style.bottom = useAbove ? Math.round(window.innerHeight - rect.top + gap) + "px" : "auto";
				const left = Math.round(Math.max(margin, Math.min(rect.left, window.innerWidth - card.offsetWidth - margin)));
				card.style.left = left + "px";
				const visibleCenter = (Math.max(rect.left, clip.left, 0) + Math.min(rect.right, clip.right, window.innerWidth)) / 2;
				card.style.setProperty("--arrow-x", visibleCenter - left + "px");
			}, [dismiss]);
			(0, react.useLayoutEffect)(() => {
				if (previewOpen) place();
			});
			(0, react.useLayoutEffect)(() => {
				if (!previewOpen || !anchor.current) return;
				if (enterWithKeyboard.current) {
					panel.current?.querySelector("button:not(:disabled)")?.focus({ preventScroll: true });
					enterWithKeyboard.current = false;
				}
				const observer = new ResizeObserver(place);
				observer.observe(anchor.current);
				const rail = anchor.current.closest("[role=\"tablist\"]");
				if (rail) observer.observe(rail);
				const tab = rail?.querySelector("[data-tab-workspace], [data-tab-panel]");
				if (tab) observer.observe(tab);
				const handleScroll = (event) => {
					if (!(event.target instanceof Node && panel.current?.contains(event.target))) place();
				};
				window.addEventListener("scroll", handleScroll, true);
				window.addEventListener("resize", place);
				return () => {
					observer.disconnect();
					window.removeEventListener("scroll", handleScroll, true);
					window.removeEventListener("resize", place);
				};
			}, [previewOpen, place]);
			(0, react.useEffect)(() => {
				if (!previewOpen) return;
				const focusOutside = (event) => {
					const target = event.target;
					if (target instanceof Node && !anchor.current?.contains(target) && !panel.current?.contains(target)) dismiss();
				};
				document.addEventListener("focusin", focusOutside);
				window.addEventListener("blur", dismiss);
				return () => {
					document.removeEventListener("focusin", focusOutside);
					window.removeEventListener("blur", dismiss);
				};
			}, [previewOpen, dismiss]);
			function show(keyboard) {
				const button = anchor.current;
				if (!button?.isConnected || button.closest("[data-reordering]") || isContextMenuOpen()) return;
				if (keyboard && previewOpen) panel.current?.querySelector("button:not(:disabled)")?.focus();
				else {
					enterWithKeyboard.current = keyboard;
					setPreviewOpen(workspaceId);
				}
			}
			function leave() {
				window.clearTimeout(timer.current);
				if (previewOpen && !panel.current?.contains(document.activeElement)) timer.current = window.setTimeout(dismiss, 160);
			}
			function dismissFromPanel() {
				if (panel.current?.contains(document.activeElement)) anchor.current?.focus({ preventScroll: true });
				dismiss();
			}
			function navigate(event) {
				if (event.key === "Escape") {
					event.preventDefault();
					event.stopPropagation();
					dismissFromPanel();
					return;
				}
				if (event.key === "Tab") {
					dismissFromPanel();
					return;
				}
			}
			function create() {
				if (creating) return;
				dismissFromPanel();
				onCreate(workspaceId);
			}
			const action = collapsed ? t("group.expand", {
				name,
				count: String(count)
			}) : t("group.collapse", { name });
			const closeLabel = t(closable === count ? "group.close" : "group.closeUnpinned", {
				name,
				count: String(closable)
			});
			const previewKeys = { onKeyDown(event) {
				if (event.key !== "ArrowDown") return;
				event.preventDefault();
				event.stopPropagation();
				window.clearTimeout(timer.current);
				show(true);
			} };
			const hasContextMenu = contextMenu !== void 0 && path !== void 0;
			const triggerProps = hasContextMenu ? contextMenu.getTriggerProps(() => {
				window.clearTimeout(timer.current);
				setPreviewOpen(null);
				return {
					kind: "workspace",
					value: {
						workspaceId,
						path,
						displayTitle: name
					}
				};
			}, previewKeys) : previewKeys;
			return /* @__PURE__ */ (0, react_jsx_runtime.jsxs)(react_jsx_runtime.Fragment, { children: [/* @__PURE__ */ (0, react_jsx_runtime.jsxs)("div", {
				className: tabs_module_css_48ae985410_default.groupFace,
				onPointerEnter: (event) => {
					if (event.pointerType !== "mouse" || event.buttons || !count) return;
					onHover();
					setHovered(true);
				},
				onPointerLeave: () => setHovered(false),
				children: [/* @__PURE__ */ (0, react_jsx_runtime.jsxs)("button", {
					ref: anchor,
					className: tabs_module_css_48ae985410_default.groupHeader,
					type: "button",
					"data-dsh-tab-bar": "group",
					"aria-expanded": previewOpen,
					"aria-label": hiddenGroup ? action + " · " + t(`tasks.${hiddenGroup}`) : action,
					"aria-haspopup": "dialog",
					"aria-controls": previewOpen ? panelId : void 0,
					"aria-keyshortcuts": hasContextMenu ? "ArrowDown Shift+F10 ContextMenu" : "ArrowDown",
					...triggerProps,
					onPointerEnter: (event) => {
						window.clearTimeout(timer.current);
						if (event.pointerType === "mouse" && !event.buttons && !previewOpen) timer.current = window.setTimeout(() => show(false), 320);
					},
					onPointerLeave: leave,
					onPointerDown: dismiss,
					onClick: (event) => {
						dismiss();
						onToggle(event);
					},
					children: [/* @__PURE__ */ (0, react_jsx_runtime.jsx)(FadingLabel, {
						className: tabs_module_css_48ae985410_default.groupName,
						children: name
					}), /* @__PURE__ */ (0, react_jsx_runtime.jsx)("span", {
						className: tabs_module_css_48ae985410_default.countSlot,
						"aria-hidden": "true",
						"data-visible": collapsed || void 0,
						children: /* @__PURE__ */ (0, react_jsx_runtime.jsxs)("span", {
							className: tabs_module_css_48ae985410_default.groupCount,
							"data-group-count": collapsed ? "" : void 0,
							children: [count, hiddenGroup && /* @__PURE__ */ (0, react_jsx_runtime.jsx)("span", {
								className: workspaceGroup_module_css_350e911ff1_default.marker,
								"data-task-group": hiddenGroup,
								children: /* @__PURE__ */ (0, react_jsx_runtime.jsx)(StateDot$1, {
									state: taskDotStates[hiddenGroup],
									size: hiddenGroup === "running" ? 12 : void 0
								})
							})]
						})
					})]
				}), closable > 0 && /* @__PURE__ */ (0, react_jsx_runtime.jsx)("span", {
					className: tabs_module_css_48ae985410_default.groupCloseSlot,
					"data-visible": hovered || void 0,
					children: /* @__PURE__ */ (0, react_jsx_runtime.jsx)("button", {
						className: tabs_module_css_48ae985410_default.groupClose,
						type: "button",
						"data-dsh-tab-bar": "group-close",
						title: closeLabel,
						"aria-label": closeLabel,
						onPointerEnter: (event) => {
							dismiss();
							closeReadyAt.current = event.timeStamp + 200;
						},
						onPointerMove: () => {
							closeReadyAt.current = 0;
						},
						onFocus: dismiss,
						onMouseDown: (event) => {
							if (event.button === 0) event.preventDefault();
						},
						onClick: (event) => {
							if (event.detail && event.timeStamp < closeReadyAt.current) return;
							dismiss();
							onCloseGroup(workspaceId);
						},
						children: /* @__PURE__ */ (0, react_jsx_runtime.jsx)("svg", {
							"aria-hidden": "true",
							viewBox: "0 0 16 16",
							children: /* @__PURE__ */ (0, react_jsx_runtime.jsx)("path", { d: "m4 4 8 8m0-8-8 8" })
						})
					})
				})]
			}), previewOpen && (0, react_dom.createPortal)(/* @__PURE__ */ (0, react_jsx_runtime.jsxs)("div", {
				id: panelId,
				ref: panel,
				className: workspaceGroup_module_css_350e911ff1_default.panel,
				role: "dialog",
				"aria-labelledby": titleId,
				"data-dsh-tab-bar": "workspace-sessions",
				"data-workspace-id": workspaceId,
				onPointerEnter: () => window.clearTimeout(timer.current),
				onPointerLeave: leave,
				onKeyDown: navigate,
				children: [/* @__PURE__ */ (0, react_jsx_runtime.jsx)("svg", {
					className: workspaceGroup_module_css_350e911ff1_default.arrow,
					"data-dsh-tab-bar": "workspace-arrow",
					width: "16",
					height: "9",
					viewBox: "0 0 16 9",
					"aria-hidden": "true",
					focusable: "false",
					children: /* @__PURE__ */ (0, react_jsx_runtime.jsx)("path", { d: "M0 9 7.2 1.8Q8 1 8.8 1.8L16 9" })
				}), /* @__PURE__ */ (0, react_jsx_runtime.jsx)(WorkspaceMenu, {
					controller,
					workspaceId,
					openTabs,
					activeId,
					t,
					title: t("group.title", { name }),
					titleId,
					creating,
					onCreate: create,
					onClose: dismiss,
					returnFocus,
					onOpen: (id) => {
						dismissFromPanel();
						onOpen(id);
					}
				})]
			}), document.body)] });
		}
		// src/client/tabDrag.ts
		const clamp = (value, min, max) => Math.max(min, Math.min(value, max));
		const foregroundLandings = /* @__PURE__ */ new WeakMap();
		const releaseWaitMs = 250;
		const widthTolerancePx = .01;
		function sidebarWorkspaceDrop(hit) {
			const browser = hit?.closest("[data-slot=\"sidebar.workspaces\"]");
			if (!browser) return;
			const row = hit?.closest("[data-row-key^=\"workspace:\"]");
			if (row && browser.contains(row)) {
				const id = row.dataset.rowKey?.slice(10);
				return id ? {
					id,
					element: row
				} : void 0;
			}
			const legacyRow = hit?.closest("[role=\"treeitem\"][aria-expanded][draggable=\"true\"]");
			const section = legacyRow?.parentElement?.closest("[role=\"tree\"] > div");
			if (!legacyRow || !section || !browser.contains(section)) return;
			const property = Object.keys(section).find((key) => key.startsWith("__reactFiber$"));
			if (!property) return;
			const fiber = section[property];
			if (fiber?.stateNode === section && typeof fiber.key === "string" && fiber.key) return {
				id: fiber.key,
				element: legacyRow
			};
		}
		function animateTabLanding(node, distance, foreground = false, duration = 145) {
			if (Math.abs(distance) < .5) return;
			const animation = node.animate([{ transform: `translateX(${distance}px)` }, { transform: "translateX(0)" }], {
				duration,
				easing: "cubic-bezier(.2,.75,.25,1)"
			});
			if (foreground) {
				foregroundLandings.set(node, animation);
				node.dataset.settling = "";
				animation.onfinish = animation.oncancel = () => {
					if (foregroundLandings.get(node) !== animation) return;
					foregroundLandings.delete(node);
					delete node.dataset.settling;
				};
			}
			return animation;
		}
		/** Start tracking one tab press. A tap or a touch gesture keeps its browser behavior. */
		function startTabPointerDrag(event, list, item, options) {
			const { tabWorkspace, tabPanel } = item.dataset;
			const pinned = item.dataset.pinned !== void 0;
			if (!event.isPrimary || event.button !== 0 || !["mouse", "pen"].includes(event.pointerType) || event.ctrlKey || item.parentElement !== list || tabWorkspace === void 0 && tabPanel === void 0) return () => {};
			const siblings = Array.from(list.children, (child, index) => ({
				index,
				node: child,
				workspace: child.dataset.tabWorkspace,
				panel: child.dataset.tabPanel,
				pinned: child.dataset.pinned !== void 0,
				sessionId: child.querySelector("[role=\"tab\"]")?.dataset.sessionId,
				left: 0,
				width: 0
			}));
			const workspace = siblings.filter((sibling) => tabPanel === void 0 ? sibling.workspace === tabWorkspace : sibling.panel !== void 0);
			const group = workspace.filter((sibling) => sibling.pinned === pinned);
			const sourceIndex = siblings.findIndex((sibling) => sibling.node === item);
			if (group.length < 2 && !options.workspaceAt) return () => {};
			const preceding = siblings[workspace[0].index - 1];
			const workspaceStart = (tabWorkspace !== void 0 && preceding?.node.dataset.workspaceId === tabWorkspace ? preceding : void 0) ?? workspace[0];
			const workspaceEnd = workspace[workspace.length - 1];
			const from = group.indexOf(siblings[sourceIndex]);
			const pointer = event.pointerId;
			const startX = event.clientX;
			const startY = event.clientY;
			const initialBox = item.getBoundingClientRect();
			const grabFraction = clamp((startX - initialBox.left) / initialBox.width, 0, 1);
			const listeners = new AbortController();
			const clickGuard = new AbortController();
			const capture = {
				capture: true,
				signal: listeners.signal
			};
			const animations = [];
			let x = startX;
			let y = event.clientY;
			let grabbing = false;
			let releaseTimer;
			let finished = false;
			let holding = false;
			let previewCleared = false;
			let frame = 0;
			let previousTime = 0;
			let viewportWidth = 0;
			let maxScroll = 0;
			let tabStep = 0;
			const workspaceHeaders = /* @__PURE__ */ new Map();
			const workspaceSlots = /* @__PURE__ */ new Map();
			let slots = [];
			let destination = from;
			let insertion = -1;
			let beforeId;
			let canSortWithinGroup = false;
			let workspaceTarget;
			const sameList = () => list.isConnected && list.children.length === siblings.length && siblings.every(({ node, workspace, panel, pinned }, index) => list.children[index] === node && node.dataset.tabWorkspace === workspace && node.dataset.tabPanel === panel && node.dataset.pinned !== void 0 === pinned);
			const overRail = (clientY, rail = list.getBoundingClientRect()) => clientY >= rail.top - 24 && clientY <= rail.bottom + 24;
			function schedule() {
				if (!frame && grabbing && !finished && releaseTimer === void 0) frame = requestAnimationFrame(update);
			}
			function update(time, phase = "frame") {
				frame = 0;
				if (!sameList() || list.clientWidth !== viewportWidth) {
					finish(false);
					return;
				}
				const rail = list.getBoundingClientRect();
				const first = slots[0];
				const last = slots[slots.length - 1];
				if (phase === "frame" && releaseTimer === void 0 && maxScroll && overRail(y, rail)) {
					const edge = Math.min(44, rail.width / 4);
					const strength = clamp((x - (rail.right - edge)) / edge, 0, 1) - clamp((rail.left + edge - x) / edge, 0, 1);
					const elapsed = clamp(time - previousTime, 1, 32);
					if (strength) {
						const distance = Math.sign(strength) * Math.max(1, strength ** 2 * elapsed * .85);
						const min = options.workspaceAt ? 0 : Math.min(list.scrollLeft, first.left);
						const max = options.workspaceAt ? maxScroll : Math.min(maxScroll, Math.max(list.scrollLeft, last.left + last.width - viewportWidth));
						const next = clamp(list.scrollLeft + distance, min, max);
						if (Math.abs(next - list.scrollLeft) >= .5) {
							list.scrollLeft = next;
							schedule();
						}
					}
				}
				previousTime = time;
				const contentX = x - rail.left + list.scrollLeft;
				const onRail = x >= rail.left && x <= rail.right && y >= rail.top && y <= rail.bottom;
				const railHit = onRail ? siblings.find((s, i) => {
					const next = siblings[i + 1];
					return contentX >= s.left && contentX < (next?.left ?? s.left + s.width);
				}) : void 0;
				const nextWorkspace = options.workspaceAt?.(x, y, onRail ? railHit?.node ?? list : void 0);
				const sameWorkspace = nextWorkspace && workspaceTarget?.id === nextWorkspace.id;
				if (onRail && nextWorkspace) nextWorkspace.element = workspaceHeaders.get(nextWorkspace.id) ?? nextWorkspace.element;
				if (workspaceTarget?.element !== nextWorkspace?.element) {
					workspaceTarget?.element.removeAttribute("data-dsh-tab-workspace-drop");
					nextWorkspace?.element.setAttribute("data-dsh-tab-workspace-drop", "");
				}
				workspaceTarget = nextWorkspace;
				const source = slots[from];
				const pointerInGroup = x >= rail.left && x <= rail.right && contentX >= workspaceStart.left && contentX < workspaceEnd.left + workspaceEnd.width;
				const overSourceGroup = railHit?.workspace === tabWorkspace || railHit?.node.dataset.workspaceId === tabWorkspace;
				canSortWithinGroup = overRail(y, rail) && (tabPanel !== void 0 || !workspaceTarget && (pointerInGroup || options.workspaceAt !== void 0 && overSourceGroup));
				if (phase === "release" && canSortWithinGroup && destination !== from) return;
				const pointerLeft = contentX - grabFraction * source.width;
				let left = source.left;
				if (options.workspaceAt && (!canSortWithinGroup || group.length === workspace.length)) left = clamp(pointerLeft, list.scrollLeft, list.scrollLeft + Math.max(0, viewportWidth - source.width));
				else if (canSortWithinGroup) left = clamp(pointerLeft, first.landing, last.landing);
				item.style.transform = `translateX(${left - source.left}px)`;
				let next = from;
				if (canSortWithinGroup) {
					next = 0;
					const margin = Math.min(8, source.width / 8);
					while (next + 1 < slots.length) {
						let midpoint = (slots[next].landing + slots[next + 1].landing) / 2;
						if (destination <= next && next < from) midpoint += margin;
						if (from <= next && next < destination) midpoint -= margin;
						if (left <= midpoint) break;
						next++;
					}
				}
				let targetSlot = -1;
				beforeId = void 0;
				if (nextWorkspace) {
					const hovered = railHit?.workspace === nextWorkspace.id && railHit.sessionId ? railHit : void 0;
					const range = workspaceSlots.get(nextWorkspace.id);
					if (range) {
						targetSlot = hovered?.index ?? range.first;
						if (hovered) {
							const margin = Math.min(8, hovered.width / 8);
							let midpoint = hovered.left + hovered.width / 2;
							if (sameWorkspace && insertion === targetSlot) midpoint += margin;
							if (sameWorkspace && insertion === targetSlot + 1) midpoint -= margin;
							if (contentX > midpoint) targetSlot++;
						}
						targetSlot = Math.max(targetSlot, range.pinEnd);
						const following = siblings[targetSlot];
						beforeId = following?.workspace === nextWorkspace.id ? following.sessionId ?? null : null;
					}
				}
				if (next === destination && targetSlot === insertion) return;
				if (insertion >= 0 && targetSlot < 0) {
					for (const { node } of siblings) if (node !== item) node.style.removeProperty("transform");
				}
				destination = next;
				insertion = targetSlot;
				if (targetSlot >= 0) {
					for (const [i, { node }] of siblings.entries()) {
						if (node === item) continue;
						const shift = i > sourceIndex && i < targetSlot ? -tabStep : i >= targetSlot && i < sourceIndex ? tabStep : 0;
						node.style.transform = shift ? `translateX(${shift}px)` : "";
					}
					return;
				}
				for (let i = 0; i < group.length; i++) {
					if (i === from) continue;
					let shift = 0;
					if (i > from && i <= next) shift = source.left - slots[from + 1].left;
					if (i < from && i >= next) shift = source.left + source.width - slots[from - 1].left - slots[from - 1].width;
					group[i].node.style.transform = shift ? `translateX(${shift}px)` : "";
				}
			}
			function guardClick() {
				const guard = {
					capture: true,
					signal: clickGuard.signal
				};
				document.addEventListener("click", (click) => {
					if (!click.detail || click.button !== 0 || !(click.target instanceof Node) || !list.contains(click.target)) return;
					if ("pointerId" in click && click.pointerId !== pointer) return;
					click.preventDefault();
					click.stopImmediatePropagation();
					clickGuard.abort();
				}, guard);
				document.addEventListener("pointerdown", () => clickGuard.abort(), {
					...guard,
					once: true
				});
			}
			function begin() {
				guardClick();
				options.onStart();
				if (!sameList()) {
					finish(false);
					return false;
				}
				list.dataset.reordering = "";
				const rail = list.getBoundingClientRect();
				viewportWidth = list.clientWidth;
				maxScroll = Math.max(0, list.scrollWidth - viewportWidth);
				for (const sibling of siblings) {
					const rect = sibling.node.getBoundingClientRect();
					sibling.left = rect.left - rail.left + list.scrollLeft;
					sibling.width = rect.width;
					const workspaceId = sibling.node.dataset.workspaceId;
					if (workspaceId) workspaceHeaders.set(workspaceId, sibling.node);
					if (options.workspaceAt && sibling.workspace && sibling.sessionId) {
						const range = workspaceSlots.get(sibling.workspace) ?? {
							first: sibling.index,
							pinEnd: sibling.index
						};
						if (sibling.pinned) range.pinEnd = sibling.index + 1;
						workspaceSlots.set(sibling.workspace, range);
					}
				}
				const sourceWidth = siblings[sourceIndex].width;
				tabStep = sourceWidth + (parseFloat(getComputedStyle(list).getPropertyValue("--tabs-gap")) || 0);
				slots = group.map(({ left, width }, index) => ({
					left,
					width,
					landing: index > from ? left + width - sourceWidth : left
				}));
				grabbing = true;
				item.dataset.dragging = "";
				previousTime = performance.now();
				try {
					item.setPointerCapture(pointer);
				} catch {
					finish(false, false);
					return false;
				}
				resize.observe(list);
				for (const { node } of siblings) resize.observe(node);
				return true;
			}
			function clearPreview() {
				if (previewCleared) return;
				previewCleared = true;
				delete list.dataset.reordering;
				for (const { node } of siblings) if (node !== item) node.style.removeProperty("transform");
			}
			function releaseHold() {
				if (!holding) return;
				holding = false;
				clearPreview();
				delete item.dataset.dragging;
				item.style.removeProperty("transform");
			}
			function finish(commit, animate = true) {
				if (finished) return;
				finished = true;
				clearTimeout(releaseTimer);
				listeners.abort();
				structure.disconnect();
				resize.disconnect();
				cancelAnimationFrame(frame);
				if (item.hasPointerCapture(pointer)) item.releasePointerCapture(pointer);
				if (!grabbing) return;
				const settle = animate && list.isConnected && !matchMedia("(prefers-reduced-motion: reduce)").matches;
				const before = settle ? siblings.map(({ node }) => node.getBoundingClientRect().left) : [];
				try {
					if (commit && sameList()) {
						if (workspaceTarget && options.onWorkspaceCommit) {
							const transfer = options.onWorkspaceCommit(workspaceTarget.id, item.getBoundingClientRect().left, beforeId, clearPreview);
							holding = true;
							transfer.then(releaseHold, releaseHold);
						} else if (canSortWithinGroup && group.length > 1) options.onCommit(destination);
					}
				} finally {
					workspaceTarget?.element.removeAttribute("data-dsh-tab-workspace-drop");
					if (!holding) {
						clearPreview();
						delete item.dataset.dragging;
						item.style.removeProperty("transform");
					}
					const after = settle && !holding ? siblings.map(({ node }) => node.getBoundingClientRect().left) : [];
					for (let i = 0; i < after.length; i++) {
						const delta = before[i] - after[i];
						const node = siblings[i].node;
						if (!node.isConnected || node.parentElement !== list) continue;
						const animation = animateTabLanding(node, delta, node === item);
						if (animation) animations.push(animation);
					}
				}
			}
			const structure = new MutationObserver(() => {
				if (!sameList()) finish(false, false);
			});
			const resize = new ResizeObserver(() => {
				if (list.clientWidth !== viewportWidth || siblings.some(({ node, width }) => Math.abs(node.getBoundingClientRect().width - width) > widthTolerancePx)) finish(false, false);
			});
			for (const { node } of siblings) structure.observe(node, {
				attributes: true,
				attributeFilter: [
					"data-tab-workspace",
					"data-tab-panel",
					"data-pinned"
				]
			});
			for (let ancestor = list; ancestor; ancestor = ancestor.parentElement) structure.observe(ancestor, { childList: true });
			window.addEventListener("pointermove", (move) => {
				if (move.pointerId !== pointer) return;
				if (releaseTimer !== void 0) {
					if (move.buttons) finish(false);
					return;
				}
				if (!(move.buttons & 1)) return finish(false);
				x = move.clientX;
				y = move.clientY;
				if (!grabbing) {
					const horizontal = Math.abs(x - startX);
					const vertical = Math.abs(y - startY);
					if (!(options.workspaceAt ? Math.max(horizontal, vertical) >= 5 : horizontal >= 5 && horizontal >= vertical && overRail(y)) || !begin()) return;
				}
				move.preventDefault();
				schedule();
			}, capture);
			window.addEventListener("pointerup", (up) => {
				if (up.pointerId !== pointer || up.button !== 0) return;
				if (grabbing) {
					if (!options.workspaceAt && !overRail(up.clientY)) return finish(false);
					const now = performance.now();
					if (frame) {
						cancelAnimationFrame(frame);
						update(now, "lastMove");
						if (finished) return;
					}
					x = up.clientX;
					y = up.clientY;
					update(now, "release");
				}
				finish(grabbing);
			}, capture);
			window.addEventListener("pointercancel", (cancel) => {
				if (cancel.pointerId === pointer) finish(false);
			}, capture);
			window.addEventListener("lostpointercapture", (lost) => {
				if (lost.pointerId !== pointer || lost.target !== item && lost.target !== document) return;
				if (!grabbing || event.pointerType !== "mouse" || lost.buttons !== 0 || lost.target !== item || !sameList()) return finish(false);
				if (releaseTimer !== void 0) return;
				releaseTimer = setTimeout(() => finish(false), releaseWaitMs);
				window.addEventListener("pointerdown", (next) => {
					if (next.pointerId === pointer) finish(false);
				}, capture);
				window.addEventListener("gotpointercapture", (got) => {
					if (got.pointerId === pointer && got.target !== item) finish(false);
				}, capture);
			}, capture);
			window.addEventListener("blur", () => finish(false), { signal: listeners.signal });
			document.addEventListener("visibilitychange", () => {
				if (document.hidden) finish(false);
			}, capture);
			document.addEventListener("keydown", (key) => {
				if (key.key !== "Escape") return;
				if (grabbing) {
					key.preventDefault();
					key.stopImmediatePropagation();
				}
				finish(false);
			}, capture);
			list.addEventListener("scroll", schedule, {
				passive: true,
				signal: listeners.signal
			});
			return () => {
				finish(false, false);
				releaseHold();
				clickGuard.abort();
				for (const animation of animations) animation.cancel();
			};
		}
		// \0dsh-css:src/client/compactHeader.module.css?4ee28cd005.mjs
		const css = ".jS9Hbq_anchor:has([role=tab][aria-selected=true])~:is([data-slot=\"conversation.session.header\"],[data-slot=conversation\\.header])>header:not([aria-hidden=true]):has([data-conversation-header-corner]):is(:has(>[role=tablist]),:has(>[data-slot=\"conversation.session.header\"]>div>[data-conversation-tabs])){min-height:38px;padding:1px 12px 0 max(9px, var(--dsh-frame-leading-clearance,0px));flex-wrap:wrap;align-items:center;column-gap:8px;display:flex;&>[data-conversation-header-leading]{order:0}&>[data-conversation-header-leading]:empty,&>[data-conversation-header-leading]:has(>[data-slot=\"conversation.header.leading\"]:only-child:empty){display:none}&>[role=tablist],&>[data-slot=\"conversation.session.header\"]>div:has(>[data-conversation-tabs]){flex-wrap:nowrap;flex:10rem;order:1;align-self:stretch;align-items:center;gap:12px;width:auto;min-width:0;min-height:35px;margin:0;padding:0;&>[data-conversation-tabs]~*{-webkit-app-region:no-drag}&>[data-conversation-tabs]~*>button{margin-block:0}&>[data-conversation-tabs]{scrollbar-width:none;flex-wrap:nowrap;align-self:stretch;align-items:stretch;gap:0;max-width:100%;overflow-x:auto}&[role=tablist]{scrollbar-width:none;gap:0;overflow-x:auto}&>button[role=tab],&>[data-conversation-tabs]>button[role=tab]{--dsh-tab-hit-inline:8px;min-height:34px;padding:0 var(--dsh-tab-hit-inline);white-space:nowrap;transition:color var(--ds-transition-duration-fast,.1s) ease-out;-webkit-app-region:no-drag;flex:none;align-self:stretch;margin:0;@media (hover:hover){&:not([aria-selected=true]):hover{color:var(--dsw-alias-label-secondary,CanvasText)}}}}&>div:has(>[data-conversation-header-corner]),&>[data-slot=\"conversation.session.header\"]>div:has(>[data-conversation-header-corner]){flex-wrap:wrap;flex:0 auto;order:2;justify-content:flex-end;align-items:center;gap:2px 6px;min-width:0;max-width:100%;min-height:34px;margin-inline-start:auto;padding:0;container-type:normal;&>div:has(>nav+div>[data-slot=\"conversation.session.header.actions\"]){flex-wrap:wrap;flex:0 auto;align-items:center;gap:4px;max-width:100%;margin:0;padding:0;overflow:visible;mask-image:none}&>div>div:has(>[data-slot=\"conversation.session.header.actions\"]),&>div:has(>[data-slot=\"conversation.session.header.utilities\"]){flex-wrap:wrap;gap:4px;max-width:100%;margin:0}&>[data-conversation-header-corner]{margin:0}&>div>nav{-webkit-app-region:no-drag}&>div>nav>span:only-child>:is(button:disabled,span):first-child:has(+[data-slot=\"conversation.session.header.lineage\"]),&>div>nav:has(>span:only-child>:is(button:disabled,span):first-child+[data-slot=\"conversation.session.header.lineage\"]:empty){display:none}}}";
		const tagId = "dsh-tab-bar/compactHeader.module.css";
		if (typeof document !== "undefined" && document.querySelector("style[data-plugin-css=" + JSON.stringify(tagId) + "]") === null) {
			const tag = document.createElement("style");
			tag.dataset.plugin = "dsh-tab-bar";
			tag.dataset.pluginCss = tagId;
			tag.textContent = css;
			document.head.appendChild(tag);
		}
		var compactHeader_module_css_4ee28cd005_default = { "anchor": "jS9Hbq_anchor" };
		// src/client/TabStrip.tsx
		const conversationSelector = "[data-slot=\"main.conversation\"] > [data-phase], [data-dsh-tab-bar-empty]";
		const tabShortcuts = "Delete Control+ArrowLeft Control+ArrowRight Control+Shift+PageUp Control+Shift+PageDown";
		const hintIcons = {
			fork: /* @__PURE__ */ (0, react_jsx_runtime.jsxs)(react_jsx_runtime.Fragment, { children: [
				/* @__PURE__ */ (0, react_jsx_runtime.jsx)("circle", {
					cx: "4",
					cy: "3",
					r: "1.8"
				}),
				/* @__PURE__ */ (0, react_jsx_runtime.jsx)("circle", {
					cx: "12",
					cy: "4",
					r: "1.8"
				}),
				/* @__PURE__ */ (0, react_jsx_runtime.jsx)("circle", {
					cx: "4",
					cy: "13",
					r: "1.8"
				}),
				/* @__PURE__ */ (0, react_jsx_runtime.jsx)("path", { d: "M4 5v6m8-5c0 4-8 1-8 5" })
			] }),
			workspace: /* @__PURE__ */ (0, react_jsx_runtime.jsx)("path", { d: "M2 5.5V4a1 1 0 0 1 1-1h3l1.5 2H13a1 1 0 0 1 1 1v6a1 1 0 0 1-1 1H3a1 1 0 0 1-1-1Z" }),
			activity: /* @__PURE__ */ (0, react_jsx_runtime.jsxs)(react_jsx_runtime.Fragment, { children: [/* @__PURE__ */ (0, react_jsx_runtime.jsx)("circle", {
				cx: "8",
				cy: "8",
				r: "6"
			}), /* @__PURE__ */ (0, react_jsx_runtime.jsx)("path", { d: "M8 4.5V8l2.5 1.5" })] })
		};
		function HintRow({ icon, text }) {
			if (!text) return null;
			return /* @__PURE__ */ (0, react_jsx_runtime.jsxs)("div", {
				className: tabs_module_css_48ae985410_default.hintMeta,
				children: [/* @__PURE__ */ (0, react_jsx_runtime.jsx)("svg", {
					width: "14",
					height: "14",
					viewBox: "0 0 16 16",
					fill: "none",
					stroke: "currentColor",
					strokeWidth: "1.4",
					strokeLinecap: "round",
					strokeLinejoin: "round",
					"aria-hidden": "true",
					focusable: "false",
					children: hintIcons[icon]
				}), /* @__PURE__ */ (0, react_jsx_runtime.jsx)("span", { children: text })]
			});
		}
		function ConversationIcon({ fork }) {
			if (fork) return /* @__PURE__ */ (0, react_jsx_runtime.jsx)("svg", {
				className: tabs_module_css_48ae985410_default.conversationIcon,
				viewBox: "0 0 16 16",
				"aria-hidden": "true",
				"data-dsh-tab-bar": "fork-icon",
				children: hintIcons.fork
			});
			return /* @__PURE__ */ (0, react_jsx_runtime.jsx)("svg", {
				className: tabs_module_css_48ae985410_default.conversationIcon,
				viewBox: "0 0 16 16",
				"aria-hidden": "true",
				"data-dsh-tab-bar": "conversation-icon",
				children: /* @__PURE__ */ (0, react_jsx_runtime.jsx)("path", { d: "M4 3h8a2 2 0 0 1 2 2v4a2 2 0 0 1-2 2H6.5L3 13.5v-2.8a2 2 0 0 1-1-1.7V5a2 2 0 0 1 2-2Z" })
			});
		}
		function CreationOverlay({ mount, showPage, message }) {
			const overlay = (0, react.useRef)(null);
			(0, react.useLayoutEffect)(() => {
				const layer = overlay.current;
				const parent = layer?.parentElement;
				if (!layer || !parent || CSS.supports("interactivity", "inert")) return;
				const changed = /* @__PURE__ */ new Set();
				const blockHostContent = () => {
					for (const node of changed) {
						if (node.parentElement === parent) continue;
						node.inert = false;
						changed.delete(node);
					}
					for (let node = mount.nextElementSibling; node; node = node.nextElementSibling) if (node instanceof HTMLElement && node !== layer && !node.inert) {
						node.inert = true;
						changed.add(node);
					}
				};
				blockHostContent();
				const observer = new MutationObserver(blockHostContent);
				observer.observe(parent, { childList: true });
				return () => {
					observer.disconnect();
					for (const node of changed) node.inert = false;
				};
			}, [mount]);
			return /* @__PURE__ */ (0, react_jsx_runtime.jsx)("div", {
				ref: overlay,
				className: showPage ? `${tabs_module_css_48ae985410_default.creationGuard} ${tabs_module_css_48ae985410_default.creatingPage}` : tabs_module_css_48ae985410_default.creationGuard,
				"data-dsh-tab-bar": showPage ? "creating-page" : "creation-guard",
				role: showPage ? "status" : void 0,
				"aria-hidden": showPage ? void 0 : true,
				children: showPage && /* @__PURE__ */ (0, react_jsx_runtime.jsxs)(react_jsx_runtime.Fragment, { children: [/* @__PURE__ */ (0, react_jsx_runtime.jsx)(_deepseek_ai_dsh_client_ui_primitives.StateDot, {
					state: "ongoing",
					size: 22
				}), /* @__PURE__ */ (0, react_jsx_runtime.jsx)("span", { children: message })] })
			});
		}
		const statusLabels = {
			question: "tab.waitingAnswer",
			approval: "tab.waitingApproval",
			"plan-review": "tab.planReview",
			running: "tab.running",
			subagent: "tasks.subagent",
			done: "tab.unread",
			failed: "tab.failed"
		};
		function revealTab(list, item) {
			const area = list.getBoundingClientRect();
			const tab = item.getBoundingClientRect();
			const padding = getComputedStyle(list);
			const left = area.left + parseFloat(padding.paddingLeft);
			const right = area.right - parseFloat(padding.paddingRight);
			if (tab.left < left) list.scrollLeft += tab.left - left;
			else if (tab.right > right) list.scrollLeft += tab.right - right;
		}
		function tabWidthSample(list) {
			return list.querySelector("[data-tab-panel]") ?? list.querySelector("[data-tab-workspace]:not([data-group-motion])");
		}
		function groupTransitions(list) {
			return list.getAnimations({ subtree: true }).filter((animation) => animation instanceof CSSTransition && (animation.transitionProperty === "--dsh-tab-bar-open" || animation.transitionProperty === "grid-template-columns"));
		}
		function markOverflow(list) {
			list.toggleAttribute("data-overflow-start", list.scrollLeft > 1);
			list.toggleAttribute("data-overflow-end", list.scrollWidth - list.clientWidth - list.scrollLeft > 1);
		}
		function isMouseClick(event) {
			if (!event.detail) return false;
			if ("pointerType" in event.nativeEvent) return event.nativeEvent.pointerType === "mouse";
			return matchMedia("(hover: hover) and (pointer: fine)").matches;
		}
		function useTabMount(navigationPage) {
			const [seat] = (0, react.useState)(() => {
				const seat = document.createElement("div");
				seat.dataset.dshTabBar = "mount";
				seat.classList.add(tabs_module_css_48ae985410_default.mount, compactHeader_module_css_4ee28cd005_default.anchor);
				return seat;
			});
			const [attachment, setAttachment] = (0, react.useState)(null);
			const focusedControl = (0, react.useRef)(null);
			(0, react.useEffect)(() => {
				const forget = () => {
					focusedControl.current = null;
				};
				const trackFocus = (event) => {
					const button = event.target;
					forget();
					if (!(button instanceof HTMLButtonElement) || !seat.contains(button) || !button.matches(":focus-visible")) return;
					const control = button.dataset.dshTabBar;
					if (control === "group" || control === "group-close") {
						const id = button.closest("[data-workspace-id]")?.dataset.workspaceId;
						if (id) focusedControl.current = `[data-workspace-id="${CSS.escape(id)}"] [data-dsh-tab-bar="${control}"]`;
					} else if (control === "tab") {
						const id = button.dataset.sessionId ?? button.dataset.panelId;
						if (id) focusedControl.current = `[role="tab"][data-${button.dataset.sessionId ? "session" : "panel"}-id="${CSS.escape(id)}"]`;
					}
				};
				document.addEventListener("focusin", trackFocus);
				document.addEventListener("pointerdown", forget, true);
				window.addEventListener("blur", forget);
				return () => {
					document.removeEventListener("focusin", trackFocus);
					document.removeEventListener("pointerdown", forget, true);
					window.removeEventListener("blur", forget);
				};
			}, [seat]);
			(0, react.useLayoutEffect)(() => {
				if (attachment && focusedControl.current && document.activeElement === document.body) seat.querySelector(focusedControl.current)?.focus({ preventScroll: true });
			}, [attachment, seat]);
			(0, react.useLayoutEffect)(() => () => seat.remove(), [seat]);
			(0, react.useLayoutEffect)(() => {
				const locate = () => {
					if (seat.isConnected && observerTarget === seat.parentElement) return;
					observer.disconnect();
					const panel = navigationPage ? document.querySelector("[data-slot=\"main\"]")?.parentElement : document.querySelector(conversationSelector);
					if (panel) {
						if (seat.parentElement !== panel) panel.prepend(seat);
						observerTarget = panel;
						for (let node = panel; node; node = node.parentElement) observer.observe(node, { childList: true });
						setAttachment({ seat });
					} else {
						seat.remove();
						setAttachment(null);
						observer.observe(document.body, {
							childList: true,
							subtree: true
						});
					}
				};
				let observerTarget;
				const observer = new MutationObserver(() => {
					if (!seat.isConnected) (0, react_dom.flushSync)(locate);
				});
				locate();
				return () => observer.disconnect();
			}, [navigationPage, seat]);
			return attachment;
		}
		const noContextMenu = () => void 0;
		function TabStrip({ controller, menu, installer, updates, navigation, t, workspaceText, usePanelInfo, useContextMenu = noContextMenu }) {
			const contextMenu = useContextMenu();
			const panelId = usePanelInfo((panel) => panel.activePanelId);
			const [error, setError] = (0, react.useState)(null);
			(0, react.useEffect)(() => {
				if (!error) return;
				const timer = window.setTimeout(() => setError(null), 5e3);
				return () => window.clearTimeout(timer);
			}, [error]);
			(0, react.useLayoutEffect)(() => {
				controller.observePanel(panelId);
				navigation.observe(panelId);
			}, [
				controller,
				navigation,
				panelId
			]);
			const snapshot = (0, react.useSyncExternalStore)(controller.subscribe, controller.getSnapshot);
			const panelTabs = (0, react.useSyncExternalStore)(navigation.subscribe, navigation.getSnapshot);
			const navigationPage = panelId !== null && panelId !== "dsh-tab-bar-empty";
			const activePanel = panelTabs.find((tab) => tab.id === panelId) ?? navigation.panel(panelId);
			const { restoringPanelIds } = snapshot;
			const visiblePanels = (0, react.useMemo)(() => restoringPanelIds ? panelTabs.filter((tab) => !restoringPanelIds.has(tab.id)) : panelTabs, [panelTabs, restoringPanelIds]);
			if (!snapshot.restoringTabIds && !snapshot.tabs.length && !panelTabs.length && snapshot.creatingWorkspace == null && !snapshot.closingLastTab || navigationPage && !activePanel) return error && (0, react_dom.createPortal)(/* @__PURE__ */ (0, react_jsx_runtime.jsx)("span", {
				className: tabs_module_css_48ae985410_default.error,
				role: "alert",
				"data-dsh-tab-bar": "error",
				children: t(error)
			}), document.body);
			return /* @__PURE__ */ (0, react_jsx_runtime.jsx)(OpenTabStrip, {
				controller,
				menu,
				installer,
				updates,
				navigation,
				t,
				workspaceText,
				snapshot,
				panelTabs: visiblePanels,
				activePanel,
				contextMenu,
				error,
				setError
			});
		}
		function useActivityAge(controller, id, workspaceText) {
			const subscribe = (0, react.useCallback)((notify) => {
				if (!id) return () => {};
				const unsubscribe = controller.subscribeWorkspaceSessions(notify);
				const timer = window.setInterval(notify, 6e4);
				return () => {
					window.clearInterval(timer);
					unsubscribe();
				};
			}, [controller, id]);
			return (0, react.useSyncExternalStore)(subscribe, () => {
				const at = id && controller.getSessionUpdatedAt(id);
				if (!at || !Number.isFinite(at) || at < 0) return void 0;
				const { unit, n } = (0, _deepseek_ai_dsh_client_ui_primitives.relativeTime)(at, Date.now());
				if (unit === "now") return workspaceText("time.now");
				return workspaceText("time.ago", { t: workspaceText(`time.${unit}`, { n }) });
			});
		}
		function OpenTabStrip({ controller, menu: menuBridge, installer, updates, navigation, t, workspaceText, snapshot, panelTabs, activePanel, contextMenu, error, setError }) {
			const attachment = useTabMount(activePanel !== void 0);
			const mount = attachment?.seat ?? null;
			const availableVersion = (0, react.useSyncExternalStore)(updates.subscribe, updates.getSnapshot);
			const updateLabel = availableVersion ? t("update.details", { version: availableVersion }) : null;
			const { tabs: allTabs, restoringTabIds, workspaces, collapsedWorkspaceIds, workspaceColorSlots } = snapshot;
			const { creatingWorkspace, isCreatingTabSelected, showCreationLoadingPage } = snapshot;
			const creatingTab = (0, react.useRef)(null);
			const tabs = (0, react.useMemo)(() => restoringTabIds ? allTabs.filter((tab) => !restoringTabIds.has(tab.id)) : allTabs, [allTabs, restoringTabIds]);
			const showCreateButton = restoringTabIds === null || tabs.length > 0 || panelTabs.length > 0;
			const sessionId = snapshot.activeId && !restoringTabIds?.has(snapshot.activeId) ? snapshot.activeId : null;
			const conversationPanel = allTabs.length ? null : EMPTY_PANEL_ID;
			const panelId = (panel) => "panel:" + panel.id;
			const [pendingPanel, setPendingPanel] = (0, react.useState)(null);
			const [closingPanels, setClosingPanels] = (0, react.useState)([]);
			const [closedBehindCreation, setClosedBehindCreation] = (0, react.useState)(null);
			const panelNavigation = (0, react.useRef)(null);
			const mounted = (0, react.useRef)(true);
			(0, react.useLayoutEffect)(() => {
				mounted.current = true;
				return () => {
					mounted.current = false;
				};
			}, []);
			const hostTab = activePanel ? panelTabs.includes(activePanel) ? panelId(activePanel) : null : sessionId;
			const pendingTab = snapshot.pendingPanelId ? "panel:" + snapshot.pendingPanelId : snapshot.pendingSelectionId;
			const activeId = pendingPanel && !pendingPanel.signal.aborted ? pendingPanel.id === null ? sessionId : "panel:" + pendingPanel.id : pendingTab ?? hostTab;
			const selectedTabId = isCreatingTabSelected ? null : activeId;
			const displayedPanels = panelTabs.filter((panel) => panel.id !== closedBehindCreation && !closingPanels.includes(panel.id)).map((panel) => ({
				id: panelId(panel),
				title: panel.title,
				running: false,
				workspaceId: "",
				panel
			}));
			const collapsed = new Set(collapsedWorkspaceIds);
			const selectedSession = tabs.find((tab) => tab.id === selectedTabId);
			const selectedInCollapsedGroup = !!selectedSession && collapsed.has(selectedSession.workspaceId);
			const groupPins = selectedSession && tabs.reduce((n, tab) => tab.pinned && tab.workspaceId === selectedSession.workspaceId ? n + 1 : n, 0);
			const visibleTabs = [...tabs.filter((tab) => tab.id === selectedTabId || !collapsed.has(tab.workspaceId)), ...displayedPanels];
			const scroller = (0, react.useRef)(null);
			const createButton = (0, react.useRef)(null);
			const rightActions = (0, react.useRef)(null);
			const tabButtons = (0, react.useRef)(/* @__PURE__ */ new Map());
			const pendingFocus = (0, react.useRef)(null);
			const expandingGroup = (0, react.useRef)(null);
			const [togglingGroups, setTogglingGroups] = (0, react.useState)(null);
			const [heldGroupWidth, setHeldGroupWidth] = (0, react.useState)(null);
			const widthAnimation = (0, react.useRef)(null);
			const widthAtClose = (0, react.useRef)(null);
			const stopDrag = (0, react.useRef)(void 0);
			const workspaceLanding = (0, react.useRef)(null);
			const workspaceAnimations = (0, react.useRef)([]);
			const strip = (0, react.useRef)(null);
			const errorNode = (0, react.useRef)(null);
			const [refreshing, setRefreshing] = (0, react.useState)(() => /* @__PURE__ */ new Set());
			const activeTab = (0, react.useRef)(activeId);
			const refreshToastSequence = (0, react.useRef)(0);
			const [refreshFeedback, setRefreshFeedback] = (0, react.useState)(null);
			const currentRefreshFeedback = refreshFeedback?.id === activeId ? refreshFeedback : null;
			const refreshToast = currentRefreshFeedback?.ok ? currentRefreshFeedback : null;
			const visibleError = currentRefreshFeedback?.ok === false ? "error.refresh" : error;
			const dismissRefreshToast = (0, react.useCallback)(() => {
				setRefreshFeedback((current) => current === refreshToast ? null : current);
			}, [refreshToast]);
			const [focusedId, setFocusedId] = (0, react.useState)(null);
			const showTasks = tabs.length > 0 || !!restoringTabIds?.size;
			const [tasksOpen, setTasksOpen] = (0, react.useState)(false);
			(0, react.useLayoutEffect)(() => {
				if (!showTasks) setTasksOpen(false);
			}, [showTasks]);
			const [previewWorkspaceId, setPreviewWorkspaceId] = (0, react.useState)(null);
			const hintNode = (0, react.useRef)(null);
			const hintTimer = (0, react.useRef)(void 0);
			const [hint, setHint] = (0, react.useState)(null);
			const [menu, setMenu] = (0, react.useState)(null);
			const menuAnchor = menu?.anchor;
			const getMenuAnchor = (0, react.useCallback)(() => menuAnchor ?? null, [menuAnchor]);
			(0, react.useLayoutEffect)(() => {
				activeTab.current = activeId;
				setRefreshFeedback((current) => current?.id === activeId ? current : null);
			}, [activeId]);
			(0, react.useLayoutEffect)(() => () => {
				stopDrag.current?.();
			}, [mount]);
			(0, react.useLayoutEffect)(() => () => {
				for (const animation of workspaceAnimations.current) animation.cancel();
			}, []);
			const workspacesById = new Map(workspaces.map((workspace) => [workspace.id, workspace]));
			const workspaceName = (id) => workspacesById.get(id)?.name ?? (id || t("workspace.ungrouped"));
			const tabTitle = (tab) => tab.title.trim() || t("tab.untitled");
			const forkLabel = (tab) => tab.forkSource && t("tab.forkFrom", { name: tabTitle(tab.forkSource) });
			const content = hint?.content;
			const hintedTab = typeof content === "object" ? tabs.find((tab) => tab.id === content.id) : void 0;
			const hintTitle = typeof content === "string" ? content : hintedTab && tabTitle(hintedTab);
			const hintDetail = hintedTab && t("group.title", { name: workspaceName(hintedTab.workspaceId) });
			const source = hintedTab?.forkSource;
			const age = useActivityAge(controller, hintedTab?.id, workspaceText);
			const hintActivity = age && t("tab.lastActive", { time: age });
			const showHint = (anchor, content, delay) => {
				window.clearTimeout(hintTimer.current);
				if (tasksOpen || menu || menuBridge.isOpen() || hint?.anchor === anchor) return;
				setHint(null);
				hintTimer.current = window.setTimeout(() => {
					if (anchor.isConnected && !anchor.closest("[data-reordering]") && !menuBridge.isOpen()) setHint({
						content,
						anchor
					});
				}, delay);
			};
			const hideHint = (0, react.useCallback)(() => {
				window.clearTimeout(hintTimer.current);
				setHint(null);
			}, []);
			const leaveHint = () => {
				if (!source) return hideHint();
				if (hintNode.current?.contains(document.activeElement)) return;
				window.clearTimeout(hintTimer.current);
				hintTimer.current = window.setTimeout(hideHint, 160);
			};
			(0, react.useEffect)(() => {
				const dismissOnEscape = (event) => {
					if (event.key === "Escape") hideHint();
				};
				window.addEventListener("keydown", dismissOnEscape);
				window.addEventListener("blur", hideHint);
				window.addEventListener("resize", hideHint);
				return () => {
					window.clearTimeout(hintTimer.current);
					window.removeEventListener("keydown", dismissOnEscape);
					window.removeEventListener("blur", hideHint);
					window.removeEventListener("resize", hideHint);
				};
			}, [hideHint]);
			function hintProps(content, hoverDelay = 450) {
				return {
					onPointerEnter(event) {
						if (event.pointerType === "mouse" && !event.buttons) showHint(event.currentTarget, content, hoverDelay);
					},
					onFocus(event) {
						if (event.currentTarget.matches(":focus-visible")) showHint(event.currentTarget, content, 0);
					},
					onPointerLeave: leaveHint,
					onPointerDown: hideHint,
					onBlur(event) {
						if (!hintNode.current?.contains(event.relatedTarget)) hideHint();
					}
				};
			}
			(0, react.useLayoutEffect)(() => {
				const node = hintNode.current;
				if (!hint) return;
				if (!hint.anchor.isConnected || tasksOpen || menu || menuBridge.isOpen()) {
					hideHint();
					return;
				}
				if (typeof content === "object" && content.forkSource && content.forkSource.id !== source?.id) {
					if (hint.keyboard && document.activeElement === document.body) hint.anchor.focus({ preventScroll: true });
					hideHint();
					return;
				}
				if (!node) return;
				const anchor = hint.anchor.getBoundingClientRect();
				const margin = 12;
				const width = node.offsetWidth;
				const left = Math.max(margin, Math.min(anchor.left + (anchor.width - width) / 2, window.innerWidth - margin - width));
				node.style.left = `${Math.round(left)}px`;
				const gap = typeof hint.content === "string" ? 8 : 4;
				node.style.top = `${Math.round(anchor.bottom + gap)}px`;
			}, [
				hint,
				hintTitle,
				hintDetail,
				hintActivity,
				attachment,
				collapsedWorkspaceIds,
				tabs,
				tasksOpen,
				menu,
				menuBridge,
				hideHint
			]);
			const releaseCloseWidth = (0, react.useCallback)(() => {
				widthAtClose.current = null;
				scroller.current?.style.removeProperty("--tabs-close-width");
			}, []);
			const stopWidthAnimation = (0, react.useCallback)(() => {
				const animation = widthAnimation.current;
				if (!animation) return;
				widthAnimation.current = null;
				animation.onfinish = null;
				animation.cancel();
				const list = scroller.current;
				if (list) {
					list.removeAttribute("data-resizing");
					markOverflow(list);
				}
			}, []);
			(0, react.useLayoutEffect)(() => stopWidthAnimation, [
				mount,
				activeId,
				visibleTabs.length,
				collapsedWorkspaceIds,
				stopWidthAnimation
			]);
			function holdGroupWidth() {
				const list = scroller.current;
				if (!list || heldGroupWidth !== null || list.hasAttribute("data-reordering")) return;
				const item = tabWidthSample(list);
				setHeldGroupWidth(item ? getComputedStyle(item).width : "auto");
			}
			function toggleGroup(workspaceId, event) {
				const list = scroller.current;
				if (list && !list.hasAttribute("data-reordering") && !matchMedia("(prefers-reduced-motion: reduce)").matches) setTogglingGroups((groups) => new Set(groups).add(workspaceId));
				if (list && isMouseClick(event)) {
					if (collapsed.has(workspaceId)) {
						const button = event.currentTarget;
						expandingGroup.current = {
							button,
							left: button.getBoundingClientRect().left
						};
					}
					holdGroupWidth();
				}
				releaseCloseWidth();
				controller.toggleGroup(workspaceId);
			}
			(0, react.useLayoutEffect)(() => {
				const list = scroller.current;
				if (!list || !togglingGroups) return;
				let current = true;
				Promise.allSettled(groupTransitions(list).map((animation) => animation.finished)).then(() => {
					if (current) setTogglingGroups(null);
				});
				return () => {
					current = false;
				};
			}, [togglingGroups, mount]);
			(0, react.useEffect)(() => {
				if (refreshFeedback?.ok !== false) return;
				const timer = window.setTimeout(() => {
					setRefreshFeedback((current) => current === refreshFeedback ? null : current);
				}, 5e3);
				return () => window.clearTimeout(timer);
			}, [refreshFeedback]);
			(0, react.useLayoutEffect)(() => {
				const node = errorNode.current;
				const anchor = strip.current?.getBoundingClientRect();
				if (!node || !anchor) return;
				node.style.top = `${Math.round(anchor.bottom + 4)}px`;
				node.style.right = `${Math.round(document.documentElement.clientWidth - anchor.right + 8)}px`;
			}, [visibleError]);
			(0, react.useLayoutEffect)(() => {
				const list = scroller.current;
				const actions = rightActions.current;
				if (!mount || !list || !actions) return;
				let frame = 0;
				const reveal = () => {
					const width = widthAtClose.current;
					if (width && (width.mount !== mount.clientWidth || width.actions !== actions.offsetWidth)) releaseCloseWidth();
					if (list.hasAttribute("data-reordering")) {
						cancelAnimationFrame(frame);
						frame = requestAnimationFrame(() => {
							if (!list.hasAttribute("data-reordering")) reveal();
						});
						return;
					}
					const focusedTab = list.querySelector("[data-tab-workspace]:has(:focus-visible), [data-tab-panel]:has(:focus-visible)");
					const selectedItem = isCreatingTabSelected ? creatingTab.current : selectedTabId && tabButtons.current.get(selectedTabId)?.parentElement;
					const item = focusedTab ?? selectedItem;
					if (item) revealTab(list, item);
					markOverflow(list);
				};
				reveal();
				let availableWidth = mount.clientWidth - actions.offsetWidth;
				const observer = new ResizeObserver(() => {
					const nextWidth = mount.clientWidth - actions.offsetWidth;
					if (nextWidth === availableWidth) {
						markOverflow(list);
						return;
					}
					availableWidth = nextWidth;
					stopWidthAnimation();
					reveal();
				});
				observer.observe(list);
				observer.observe(mount);
				observer.observe(actions);
				return () => {
					cancelAnimationFrame(frame);
					observer.disconnect();
				};
			}, [
				selectedTabId,
				selectedInCollapsedGroup,
				selectedSession?.pinned,
				groupPins,
				isCreatingTabSelected,
				mount,
				attachment,
				releaseCloseWidth,
				stopWidthAnimation
			]);
			(0, react.useLayoutEffect)(() => {
				const list = scroller.current;
				if (!list) return;
				const observer = new ResizeObserver(() => markOverflow(list));
				for (const group of list.querySelectorAll("[data-workspace-id]")) observer.observe(group);
				return () => observer.disconnect();
			}, [
				mount,
				tabs,
				creatingWorkspace
			]);
			(0, react.useEffect)(() => {
				const list = scroller.current;
				const bar = strip.current;
				if (!list || !bar) {
					setHeldGroupWidth(null);
					return;
				}
				let groupResizeTimer;
				const reducedMotion = matchMedia("(prefers-reduced-motion: reduce)");
				const cancelGroupResize = () => {
					window.clearTimeout(groupResizeTimer);
					groupResizeTimer = void 0;
				};
				const releaseGroupWidth = () => {
					groupResizeTimer = void 0;
					const item = tabWidthSample(list);
					if (!item || reducedMotion.matches || list.hasAttribute("data-reordering")) {
						setHeldGroupWidth(null);
						return;
					}
					const from = getComputedStyle(item).width;
					const scrollLeft = list.scrollLeft;
					list.style.removeProperty("--tabs-group-flex");
					const to = getComputedStyle(item).width;
					if (from !== to) {
						const property = "--dsh-tab-bar-release-width";
						list.setAttribute("data-resizing", "");
						const animation = list.animate([{ [property]: from }, { [property]: to }], {
							duration: 220,
							easing: "cubic-bezier(.3, 0, .2, 1)",
							fill: "both"
						});
						widthAnimation.current = animation;
						animation.onfinish = stopWidthAnimation;
						list.scrollLeft = scrollLeft;
					}
					setHeldGroupWidth(null);
				};
				const leaveBar = () => {
					if (!list.hasAttribute("data-reordering")) releaseCloseWidth();
					if (groupResizeTimer !== void 0 || !list.style.getPropertyValue("--tabs-group-flex")) return;
					groupResizeTimer = window.setTimeout(releaseGroupWidth, 300);
				};
				const leave = (event) => {
					if (event.pointerType === "mouse") leaveBar();
				};
				const enter = (event) => {
					if (event.pointerType !== "mouse") return;
					cancelGroupResize();
					if (!widthAnimation.current) return;
					const item = tabWidthSample(list);
					if (item) {
						const width = getComputedStyle(item).width;
						(0, react_dom.flushSync)(() => setHeldGroupWidth(width));
					}
					stopWidthAnimation();
				};
				const measure = () => {
					markOverflow(list);
					hideHint();
				};
				const wheel = (event) => {
					if (list.hasAttribute("data-reordering")) return;
					if (event.defaultPrevented || event.ctrlKey || event.shiftKey || event.metaKey || event.altKey || event.deltaX || !event.deltaY) return;
					const step = event.deltaMode === WheelEvent.DOM_DELTA_LINE ? 16 : event.deltaMode === WheelEvent.DOM_DELTA_PAGE ? list.clientWidth : 1;
					const target = Math.max(0, Math.min(list.scrollWidth - list.clientWidth, list.scrollLeft + event.deltaY * step));
					if (Math.abs(target - list.scrollLeft) < .5) return;
					event.preventDefault();
					list.scrollLeft = target;
				};
				list.addEventListener("scroll", measure, { passive: true });
				list.addEventListener("wheel", wheel, { passive: false });
				bar.addEventListener("pointerleave", leave);
				bar.addEventListener("pointerenter", enter);
				reducedMotion.addEventListener("change", stopWidthAnimation);
				window.addEventListener("blur", releaseCloseWidth);
				return () => {
					cancelGroupResize();
					list.removeEventListener("scroll", measure);
					list.removeEventListener("wheel", wheel);
					bar.removeEventListener("pointerleave", leave);
					bar.removeEventListener("pointerenter", enter);
					reducedMotion.removeEventListener("change", stopWidthAnimation);
					window.removeEventListener("blur", releaseCloseWidth);
				};
			}, [
				mount,
				hideHint,
				releaseCloseWidth,
				stopWidthAnimation
			]);
			(0, react.useLayoutEffect)(() => {
				const list = scroller.current;
				const anchor = expandingGroup.current;
				expandingGroup.current = null;
				if (list) {
					if (anchor && list.contains(anchor.button)) list.scrollLeft += anchor.button.getBoundingClientRect().left - anchor.left;
					markOverflow(list);
				}
				if (pendingFocus.current === null || !mount) return;
				const frame = requestAnimationFrame(() => {
					const id = pendingFocus.current;
					pendingFocus.current = null;
					if (id === null) return;
					if (document.activeElement !== document.body && !mount.contains(document.activeElement)) return;
					const button = tabButtons.current.get(id) ?? createButton.current;
					button?.focus({ preventScroll: true });
					if (id && scroller.current && button?.parentElement) revealTab(scroller.current, button.parentElement);
				});
				return () => cancelAnimationFrame(frame);
			}, [
				tabs,
				panelTabs,
				closedBehindCreation,
				activeId,
				collapsedWorkspaceIds,
				togglingGroups,
				heldGroupWidth,
				mount,
				attachment,
				error
			]);
			(0, react.useLayoutEffect)(() => {
				const pending = workspaceLanding.current;
				const list = scroller.current;
				if (!pending || !mount || !list?.isConnected || !tabs.some((tab) => pending.moved.has(tab.id))) return;
				workspaceLanding.current = null;
				for (const animation of workspaceAnimations.current) animation.cancel();
				workspaceAnimations.current = [];
				if (list.hasAttribute("data-reordering") || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
				const arrivals = /* @__PURE__ */ new Map();
				for (const [id, left] of pending.moved) {
					const item = tabButtons.current.get(id)?.parentElement;
					if (item) arrivals.set(item, left);
				}
				for (const item of Array.from(list.children)) {
					if (!(item instanceof HTMLElement)) continue;
					const arrival = arrivals.get(item);
					const before = arrival ?? pending.previous.get(item);
					if (before === void 0) continue;
					const animation = animateTabLanding(item, before - item.getBoundingClientRect().left, arrival !== void 0, 240);
					if (animation) workspaceAnimations.current.push(animation);
				}
			}, [
				tabs,
				mount,
				attachment
			]);
			async function selectPanelAfterPaint(id, closingId) {
				const signal = controller.beginPanelNavigation();
				panelNavigation.current = signal;
				setPendingPanel({
					id,
					signal
				});
				try {
					await afterPaint();
					const interrupted = signal.aborted || !mounted.current;
					if (!interrupted) controller.selectPanel(id);
					if (closingId !== void 0) {
						const current = controller.getSnapshot();
						const newerTabRequest = panelNavigation.current !== signal && panelNavigation.current?.aborted === false || current.pendingPanelId !== void 0 || current.pendingSelectionId !== void 0 || current.foregroundCreation !== null;
						navigation.remove(closingId, interrupted && !newerTabRequest);
					}
				} finally {
					setPendingPanel((current) => current?.signal === signal ? null : current);
				}
			}
			(0, react.useLayoutEffect)(() => {
				if (closedBehindCreation === null) return;
				if (activePanel?.id === closedBehindCreation) {
					if (snapshot.foregroundCreation !== null || snapshot.pendingSelectionId !== void 0 || snapshot.pendingPanelId !== void 0 || pendingPanel && !pendingPanel.signal.aborted) return;
					if (creatingWorkspace !== null) {
						setClosedBehindCreation(null);
						return;
					}
					const index = panelTabs.indexOf(activePanel);
					const neighbor = panelTabs[index + 1] ?? panelTabs[index - 1];
					try {
						controller.selectPanel(neighbor?.id ?? conversationPanel);
					} catch {
						setClosedBehindCreation(null);
						setError("error.close");
						return;
					}
				}
				navigation.remove(closedBehindCreation);
				setClosedBehindCreation(null);
			}, [
				closedBehindCreation,
				activePanel,
				snapshot.foregroundCreation,
				snapshot.pendingSelectionId,
				snapshot.pendingPanelId,
				pendingPanel,
				creatingWorkspace,
				panelTabs,
				conversationPanel,
				controller,
				navigation
			]);
			const open = async (id, fromFork) => {
				setError(null);
				hideHint();
				if (activeId === id && controller.getSnapshot().foregroundCreation == null) return;
				const panel = displayedPanels.find((tab) => tab.id === id)?.panel;
				if ((panel || activePanel) && tabButtons.current.get(id)?.matches(":focus-visible")) pendingFocus.current = id;
				try {
					if (panel) await selectPanelAfterPaint(panel.id);
					else if (activePanel && sessionId === id && snapshot.pendingSelectionId === void 0) await selectPanelAfterPaint(null);
					else await controller.openAfterPaint(id, afterPaint, fromFork);
				} catch {
					pendingFocus.current = null;
					setError("error.open");
				}
			};
			async function setPinned(id, pinned) {
				hideHint();
				releaseCloseWidth();
				setError(null);
				try {
					await controller.setPinned(id, pinned);
				} catch {
					setError("error.pin");
				}
			}
			const refresh = async (id) => {
				if (refreshing.has(id) || !controller.canRefresh(id)) return;
				hideHint();
				setError(null);
				setRefreshFeedback(null);
				setRefreshing((ids) => new Set(ids).add(id));
				let ok = false;
				try {
					await controller.refresh(id);
					ok = true;
				} catch {} finally {
					if (activeTab.current === id && controller.getSnapshot().activeId === id) setRefreshFeedback({
						id,
						ok,
						sequence: ++refreshToastSequence.current
					});
					setRefreshing((ids) => {
						const remaining = new Set(ids);
						remaining.delete(id);
						return remaining;
					});
				}
			};
			function closeSessions(target, restoreFocus) {
				const selectedPanel = displayedPanels.find((panel) => panel.id === selectedTabId);
				const remaining = (selectedPanel ?? displayedPanels[0])?.panel?.id ?? null;
				const closed = "tabId" in target ? controller.closeAfterPaint(target.tabId, afterPaint, remaining) : controller.closeGroupAfterPaint(target.workspaceId, afterPaint, remaining);
				if (restoreFocus) {
					const current = controller.getSnapshot();
					pendingFocus.current = current.pendingPanelId ? "panel:" + current.pendingPanelId : selectedPanel?.id ?? current.activeId ?? "";
				}
				return closed;
			}
			const closeGroup = async (workspaceId) => {
				const focused = document.activeElement?.closest("[data-workspace-id], [data-tab-workspace]");
				const restoreFocus = !!focused && !!scroller.current?.contains(focused) && (focused.dataset.workspaceId ?? focused.dataset.tabWorkspace) === workspaceId;
				hideHint();
				releaseCloseWidth();
				setError(null);
				try {
					await closeSessions({ workspaceId }, restoreFocus);
				} catch {
					pendingFocus.current = restoreFocus ? selectedTabId ?? "" : null;
					setError("error.close");
				}
			};
			const close = async (id, index, mouse = false) => {
				setError(null);
				const item = tabButtons.current.get(id)?.parentElement;
				const tab = visibleTabs[index];
				if (!tab || tab.id !== id) return;
				const next = visibleTabs[index + 1];
				if (mouse && next && next.workspaceId === tab.workspaceId && Boolean(next.panel) === Boolean(tab.panel) && item && mount && scroller.current) {
					const sample = tabWidthSample(scroller.current) ?? item;
					scroller.current.style.setProperty("--tabs-close-width", getComputedStyle(sample).width);
					widthAtClose.current = {
						mount: mount.clientWidth,
						actions: rightActions.current?.offsetWidth ?? 0
					};
				} else releaseCloseWidth();
				const restoreFocus = item?.contains(document.activeElement) || visibleTabs.length === 1;
				try {
					if (tab.panel) {
						if (tab.panel.id === activePanel?.id && controller.getSnapshot().foregroundCreation !== null) {
							if (restoreFocus) pendingFocus.current = "";
							setClosedBehindCreation(tab.panel.id);
						} else if (id === selectedTabId) {
							const previous = visibleTabs[index - 1];
							const neighbor = next?.panel ? next : previous?.panel ? previous : null;
							if (restoreFocus) pendingFocus.current = neighbor?.id ?? sessionId ?? "";
							const closingId = tab.panel.id;
							setClosingPanels((current) => [...current, closingId]);
							try {
								await selectPanelAfterPaint(neighbor?.panel?.id ?? conversationPanel, closingId);
							} finally {
								setClosingPanels((current) => current.filter((value) => value !== closingId));
							}
						} else {
							if (restoreFocus) pendingFocus.current = selectedTabId ?? "";
							navigation.remove(tab.panel.id);
						}
					} else await closeSessions({ tabId: id }, restoreFocus);
				} catch {
					releaseCloseWidth();
					pendingFocus.current = restoreFocus ? id : null;
					setError("error.close");
				}
			};
			(0, react.useEffect)(() => {
				if (menu && !tabs.some((tab) => tab.id === menu.tabId)) setMenu(null);
			}, [menu, tabs]);
			const openMenu = (event, id, title) => {
				event.preventDefault();
				event.stopPropagation();
				hideHint();
				const native = event.nativeEvent;
				const anchor = "pointerType" in native && native.pointerType === "" ? event.currentTarget.getBoundingClientRect() : new DOMRect(event.clientX, event.clientY, 0, 0);
				if (menuBridge.open(id, title, {
					x: anchor.left,
					y: anchor.bottom
				})) {
					setMenu(null);
					return;
				}
				const focused = document.activeElement;
				const returnFocus = focused instanceof HTMLElement && focused !== document.body && !strip.current?.contains(focused) && !focused.closest("[role=\"menu\"]") ? focused : tabButtons.current.get(id);
				setMenu({
					tabId: id,
					anchor,
					returnFocus: returnFocus ?? null
				});
			};
			const dismissMenu = () => {
				if (!menu) return;
				setMenu(null);
				const focused = document.activeElement;
				if (focused && focused !== document.body && !focused.closest("[role=\"menu\"]")) return;
				if (menu.returnFocus?.isConnected) menu.returnFocus.focus({ preventScroll: true });
			};
			const closeToRight = async (id, sameGroup) => {
				releaseCloseWidth();
				setError(null);
				try {
					await controller.closeToRightAfterPaint(id, sameGroup, afterPaint);
				} catch {
					setError("error.close");
				}
			};
			const tabMenuActions = (id, fallback = false) => {
				const { tabs: current, restoringTabIds } = controller.getSnapshot();
				const index = current.findIndex((tab) => tab.id === id);
				const tab = current[index];
				if (!tab) return [];
				const right = current.slice(index + 1).filter((tab) => canBulkClose(tab) && !restoringTabIds?.has(tab.id));
				const actions = [{
					id: "close-right",
					label: t("menu.closeRight"),
					disabled: !right.length,
					separatorBefore: true,
					run: () => closeToRight(id, false)
				}, {
					id: "close-right-in-group",
					label: t("menu.closeRightInGroup"),
					disabled: !tab.workspaceId || !right.some((other) => other.workspaceId === tab.workspaceId),
					run: () => closeToRight(id, true)
				}];
				const parent = tab.forkSource;
				if (parent) actions.unshift({
					id: "open-source",
					label: t("tab.returnToSource"),
					separatorBefore: true,
					run: () => open(parent.id, id)
				});
				if (fallback && controller.pinAccess(id, !tab.pinned).getSnapshot()) actions.unshift({
					id: "toggle-pin",
					label: t(tab.pinned ? "tabs.unpin" : "tabs.pin"),
					disabled: tab.pinPending,
					run: () => setPinned(id, !tab.pinned)
				});
				return actions;
			};
			(0, react.useLayoutEffect)(() => {
				menuBridge.provide({
					source: controller,
					resolve: tabMenuActions
				});
				return () => menuBridge.provide(void 0);
			});
			const create = async (workspaceId) => {
				if (controller.getSnapshot().creatingWorkspace != null) return;
				hideHint();
				releaseCloseWidth();
				setError(null);
				try {
					await controller.create(workspaceId, afterPaint);
				} catch {
					setError("error.create");
				}
			};
			const navigate = (event, index) => {
				if (event.defaultPrevented || event.metaKey || event.altKey) return;
				if (event.ctrlKey) {
					const tab = visibleTabs[index];
					const previous = event.shiftKey ? "PageUp" : "ArrowLeft";
					const next = event.shiftKey ? "PageDown" : "ArrowRight";
					if (event.key !== previous && event.key !== next) return;
					event.preventDefault();
					event.stopPropagation();
					const to = index + (event.key === previous ? -1 : 1);
					const neighbor = visibleTabs[to];
					if (!neighbor || neighbor.workspaceId !== tab.workspaceId || neighbor.pinned !== tab.pinned || Boolean(neighbor.panel) !== Boolean(tab.panel)) return;
					pendingFocus.current = tab.id;
					if (tab.panel && neighbor.panel) navigation.move(tab.panel.id, neighbor.panel.id);
					else controller.move(tab.id, allTabs.indexOf(neighbor));
					return;
				}
				if (event.shiftKey) return;
				let target;
				switch (event.key) {
					case "ArrowDown":
						if (!visibleTabs[index]?.forkSource || tasksOpen || menu || menuBridge.isOpen()) return;
						event.preventDefault();
						event.stopPropagation();
						window.clearTimeout(hintTimer.current);
						(0, react_dom.flushSync)(() => setHint({
							anchor: event.currentTarget,
							content: visibleTabs[index],
							keyboard: true
						}));
						hintNode.current?.querySelector("button")?.focus({ preventScroll: true });
						return;
					case "ArrowLeft":
						target = (index + visibleTabs.length - 1) % visibleTabs.length;
						break;
					case "ArrowRight":
						target = (index + 1) % visibleTabs.length;
						break;
					case "Home":
						target = 0;
						break;
					case "End":
						target = visibleTabs.length - 1;
						break;
					case "Delete":
						event.preventDefault();
						event.stopPropagation();
						close(visibleTabs[index].id, index);
						return;
					default: return;
				}
				event.preventDefault();
				event.stopPropagation();
				const button = tabButtons.current.get(visibleTabs[target].id);
				button?.focus({ preventScroll: true });
				if (button?.parentElement && scroller.current) revealTab(scroller.current, button.parentElement);
			};
			const startDrag = (event, tab) => {
				const list = scroller.current;
				const item = event.currentTarget.parentElement;
				if (!list || !item || !event.isPrimary || event.button !== 0 || event.pointerType === "touch") return;
				if (togglingGroups) {
					try {
						event.currentTarget.setPointerCapture(event.pointerId);
					} catch {
						return;
					}
					for (const transition of groupTransitions(list)) transition.finish();
					(0, react_dom.flushSync)(() => setTogglingGroups(null));
				}
				stopDrag.current?.();
				for (const animation of workspaceAnimations.current) animation.cancel();
				workspaceAnimations.current = [];
				const panel = tab.panel;
				stopDrag.current = startTabPointerDrag(event.nativeEvent, list, item, {
					onStart: releaseCloseWidth,
					workspaceAt: !panel && controller.canMoveBlank(tab.id) ? (x, y, railItem) => {
						const hit = railItem ?? document.elementFromPoint(x, y);
						const group = hit?.closest("[data-workspace-id], [data-tab-workspace]");
						const target = group && list.contains(group) ? {
							id: group.dataset.workspaceId ?? group.dataset.tabWorkspace,
							element: group
						} : sidebarWorkspaceDrop(hit);
						if (target?.id && controller.canMoveBlank(tab.id, target.id)) return {
							id: target.id,
							element: target.element
						};
					} : void 0,
					onWorkspaceCommit(workspace, releaseLeft, beforeId, clearPreview) {
						setError(null);
						let arrivalId;
						return controller.moveBlank(tab.id, workspace, (targetId) => {
							const rail = scroller.current;
							if (rail && !matchMedia("(prefers-reduced-motion: reduce)").matches) {
								workspaceLanding.current ??= {
									previous: new Map(Array.from(rail.isConnected ? rail.children : [], (node) => [node, node.getBoundingClientRect().left])),
									moved: /* @__PURE__ */ new Map()
								};
								workspaceLanding.current.moved.set(targetId, releaseLeft);
								arrivalId = targetId;
							}
							clearPreview();
						}, beforeId).catch(() => {
							if (arrivalId) {
								workspaceLanding.current?.moved.delete(arrivalId);
								if (!workspaceLanding.current?.moved.size) workspaceLanding.current = null;
							}
							setError("error.moveWorkspace");
						});
					},
					onCommit(toIndex) {
						if (panel) {
							const target = panelTabs[toIndex];
							if (target) (0, react_dom.flushSync)(() => navigation.move(panel.id, target.id));
							return;
						}
						const current = controller.getSnapshot().tabs;
						const target = tabs.filter((candidate) => candidate.workspaceId === tab.workspaceId && candidate.pinned === tab.pinned)[toIndex];
						const index = target ? current.findIndex((candidate) => candidate.id === target.id) : -1;
						if (index < 0) return;
						(0, react_dom.flushSync)(() => {
							controller.move(tab.id, index);
							open(tab.id);
						});
					}
				});
			};
			if (!mount) return null;
			const visibleIndices = new Map(visibleTabs.map((tab, index) => [tab.id, index]));
			const focusable = (focusedId !== null && visibleIndices.has(focusedId) ? focusedId : null) ?? selectedTabId ?? visibleTabs[0]?.id;
			const menuActions = menu ? tabMenuActions(menu.tabId, true) : [];
			const menuItems = menuActions.length ? menuActions.map(({ id, label, disabled }) => ({
				id,
				label,
				...disabled && { disabled }
			})) : null;
			const groups = /* @__PURE__ */ new Map();
			for (const tab of tabs) {
				const group = groups.get(tab.workspaceId);
				if (group) group.push(tab);
				else groups.set(tab.workspaceId, [tab]);
			}
			const groupIds = creatingWorkspace == null || groups.has(creatingWorkspace) ? [...groups.keys()] : workspaceOrderWithPending(groups.keys(), [creatingWorkspace], workspacesById.keys());
			function workspaceStyle(id) {
				const slot = workspaceColorSlots.get(id);
				if (slot === void 0) return;
				return {
					"--workspace-color": workspaceColor(slot),
					"--workspace-line": workspaceLine(slot),
					"--workspace-ink": workspaceInk(slot)
				};
			}
			function groupMotion(id, selected) {
				if (selected || !togglingGroups?.has(id)) return;
				return collapsed.has(id) ? "out" : "in";
			}
			function renderTab(tab, name, groupStyle) {
				const active = selectedTabId === tab.id;
				const motion = groupMotion(tab.workspaceId, active);
				const index = visibleIndices.get(tab.id) ?? -1;
				if (index < 0 && motion !== "out") return null;
				const title = tabTitle(tab);
				const details = tab.panel ? void 0 : hintProps(tab);
				const accessibleTitle = tab.panel ? title : `${title} · ${name}`;
				const closeLabel = `${t("tab.close")} · ${accessibleTitle}`;
				const reloading = refreshing.has(tab.id);
				const running = tab.running || tab.subagentRunning;
				const showRefresh = active && !tab.panel && !tab.pendingInteraction && !running && (reloading || snapshot.refreshableId === tab.id);
				const refreshLabel = t(reloading ? "tab.refreshing" : "tab.refresh");
				const state = tabState(tab);
				const group = state && taskGroup(state);
				const label = [
					accessibleTitle,
					forkLabel(tab),
					tab.pinned && t("tabs.pinned"),
					state && t(statusLabels[state])
				].filter(Boolean).join(" · ");
				return /* @__PURE__ */ (0, react_jsx_runtime.jsxs)("div", {
					className: tabs_module_css_48ae985410_default.item,
					role: "presentation",
					style: groupStyle,
					ref: (node) => {
						if (node) node.inert = motion === "out";
					},
					"data-group-motion": motion,
					"aria-hidden": motion === "out" || void 0,
					"data-grouped": Boolean(tab.workspaceId) || void 0,
					"data-tab-workspace": tab.panel ? void 0 : tab.workspaceId,
					"data-tab-panel": tab.panel?.id,
					"data-pinned": tab.pinned,
					"data-active": active || void 0,
					"data-running": running || void 0,
					"data-unread": tab.unread,
					onMouseDown: (event) => {
						if (event.button === 1) event.preventDefault();
					},
					onContextMenu: tab.panel ? void 0 : (event) => openMenu(event, tab.id, title),
					onAuxClick: (event) => {
						if (event.button !== 1) return;
						event.preventDefault();
						event.stopPropagation();
						close(tab.id, index, isMouseClick(event));
					},
					children: [
						active && /* @__PURE__ */ (0, react_jsx_runtime.jsx)(TabSurface, { grouped: Boolean(tab.workspaceId) }),
						/* @__PURE__ */ (0, react_jsx_runtime.jsxs)("button", {
							ref: (node) => {
								if (node && index >= 0) tabButtons.current.set(tab.id, node);
								else tabButtons.current.delete(tab.id);
							},
							className: tabs_module_css_48ae985410_default.tab,
							type: "button",
							role: "tab",
							"aria-selected": active,
							"data-dsh-tab-bar": "tab",
							"data-session-id": tab.panel ? void 0 : tab.id,
							"data-panel-id": tab.panel?.id,
							tabIndex: tab.id === focusable ? 0 : -1,
							title: tab.panel ? title : void 0,
							"aria-label": label,
							"aria-description": tab.id === hintedTab?.id ? hintActivity : void 0,
							"aria-posinset": creatingWorkspace == null && index >= 0 ? index + 1 : void 0,
							"aria-setsize": creatingWorkspace == null ? visibleTabs.length : void 0,
							"aria-keyshortcuts": tab.forkSource ? tabShortcuts + " ArrowDown" : tabShortcuts,
							...details,
							onPointerDown: (event) => {
								hideHint();
								startDrag(event, tab);
							},
							onFocus: (event) => {
								setFocusedId(tab.id);
								details?.onFocus?.(event);
							},
							onClick: () => open(tab.id),
							onKeyDown: (e) => navigate(e, index),
							children: [tab.panel ? /* @__PURE__ */ (0, react_jsx_runtime.jsx)(NavigationIcon, {
								title,
								active
							}) : tab.pinned ? /* @__PURE__ */ (0, react_jsx_runtime.jsx)(PinIcon, { className: tabs_module_css_48ae985410_default.tabPin }) : group === "pending" || group === "running" ? /* @__PURE__ */ (0, react_jsx_runtime.jsx)("span", {
								className: tabs_module_css_48ae985410_default.status,
								"data-dsh-tab-bar": group === "running" ? "running" : void 0,
								children: /* @__PURE__ */ (0, react_jsx_runtime.jsx)(_deepseek_ai_dsh_client_ui_primitives.StateDot, { state: taskDotStates[group] })
							}) : /* @__PURE__ */ (0, react_jsx_runtime.jsx)(ConversationIcon, { fork: !!tab.forkSource }), /* @__PURE__ */ (0, react_jsx_runtime.jsxs)("span", {
								className: tabs_module_css_48ae985410_default.tabCaption,
								children: [group && (tab.pinned || group === "done" || group === "failed") && /* @__PURE__ */ (0, react_jsx_runtime.jsx)(_deepseek_ai_dsh_client_ui_primitives.StateDot, {
									className: tabs_module_css_48ae985410_default.unread,
									state: taskDotStates[group]
								}), tab.panel ? /* @__PURE__ */ (0, react_jsx_runtime.jsx)("span", {
									className: tabs_module_css_48ae985410_default.title,
									children: title
								}) : /* @__PURE__ */ (0, react_jsx_runtime.jsx)(FadingLabel, {
									className: tabs_module_css_48ae985410_default.title,
									children: title
								})]
							})]
						}),
						showRefresh && /* @__PURE__ */ (0, react_jsx_runtime.jsx)("button", {
							className: tabs_module_css_48ae985410_default.refresh,
							type: "button",
							"aria-label": `${refreshLabel} · ${accessibleTitle}`,
							"aria-disabled": reloading || void 0,
							"data-dsh-tab-bar": "refresh",
							"data-session-id": tab.id,
							"data-refreshing": reloading || void 0,
							tabIndex: tab.id === focusable ? 0 : -1,
							...hintProps(refreshLabel),
							onMouseDown: (event) => {
								if (event.button === 0) event.preventDefault();
							},
							onClick: () => {
								refresh(tab.id);
							},
							children: /* @__PURE__ */ (0, react_jsx_runtime.jsx)("svg", {
								"aria-hidden": "true",
								viewBox: "0 0 16 16",
								children: /* @__PURE__ */ (0, react_jsx_runtime.jsx)("path", { d: "M13 7a5.1 5.1 0 1 0-.65 4M13 3.5V7H9.5" })
							})
						}),
						/* @__PURE__ */ (0, react_jsx_runtime.jsx)("button", {
							className: tabs_module_css_48ae985410_default.close,
							type: "button",
							title: closeLabel,
							"aria-label": closeLabel,
							"data-dsh-tab-bar": "close",
							"data-session-id": tab.panel ? void 0 : tab.id,
							"data-panel-id": tab.panel?.id,
							tabIndex: tab.id === focusable ? 0 : -1,
							onMouseDown: (event) => {
								if (event.button === 0) event.preventDefault();
							},
							onClick: (event) => close(tab.id, index, isMouseClick(event)),
							children: /* @__PURE__ */ (0, react_jsx_runtime.jsx)("svg", {
								"aria-hidden": "true",
								viewBox: "0 0 16 16",
								children: /* @__PURE__ */ (0, react_jsx_runtime.jsx)("path", { d: "m4.5 4.5 7 7m0-7-7 7" })
							})
						})
					]
				}, tab.id);
			}
			return /* @__PURE__ */ (0, react_jsx_runtime.jsxs)(react_jsx_runtime.Fragment, { children: [
				(0, react_dom.createPortal)(/* @__PURE__ */ (0, react_jsx_runtime.jsxs)("div", {
					ref: strip,
					className: tabs_module_css_48ae985410_default.strip,
					"data-dsh-tab-bar": "strip",
					"data-window-drag": "",
					style: groupIds[0] ? workspaceStyle(groupIds[0]) : void 0,
					onKeyDownCapture: releaseCloseWidth,
					children: [
						/* @__PURE__ */ (0, react_jsx_runtime.jsxs)("div", {
							ref: scroller,
							className: tabs_module_css_48ae985410_default.list,
							role: "tablist",
							"aria-label": t("tabs.label"),
							style: heldGroupWidth !== null ? {
								"--tabs-group-flex": `0 0 ${heldGroupWidth}`,
								"--tabs-fold-width": heldGroupWidth === "auto" ? void 0 : heldGroupWidth
							} : void 0,
							onBlur: (event) => {
								if (!(event.relatedTarget instanceof Node && event.currentTarget.contains(event.relatedTarget))) setFocusedId(null);
							},
							children: [groupIds.map((workspaceId, index) => {
								const members = groups.get(workspaceId) ?? [];
								const name = workspaceName(workspaceId);
								const workspace = workspacesById.get(workspaceId);
								const groupStyle = workspaceId ? workspaceStyle(workspaceId) : void 0;
								const creationMotion = groupMotion(workspaceId, isCreatingTabSelected);
								const compact = collapsed.has(workspaceId) && Boolean(groupIds[index + 1]) && !(isCreatingTabSelected && creatingWorkspace === workspaceId) && !members.some((tab) => tab.id === selectedTabId);
								return /* @__PURE__ */ (0, react_jsx_runtime.jsxs)(react.Fragment, { children: [
									workspaceId && /* @__PURE__ */ (0, react_jsx_runtime.jsx)("div", {
										className: tabs_module_css_48ae985410_default.groupControls,
										style: groupStyle,
										role: "presentation",
										"data-workspace-id": workspaceId,
										"data-compact": compact || void 0,
										children: /* @__PURE__ */ (0, react_jsx_runtime.jsx)(WorkspaceGroup, {
											workspaceId,
											name,
											path: workspace?.path,
											openTabs: members,
											creating: creatingWorkspace != null,
											contextMenu,
											isContextMenuOpen: () => tasksOpen || menuBridge.isOpen(),
											collapsed: collapsed.has(workspaceId),
											activeId: selectedTabId === sessionId ? sessionId : null,
											previewOpen: !tasksOpen && previewWorkspaceId === workspaceId,
											setPreviewOpen: setPreviewWorkspaceId,
											controller,
											t,
											onOpen: open,
											onCreate: create,
											onCloseGroup: closeGroup,
											onHover: holdGroupWidth,
											onToggle: (event) => toggleGroup(workspaceId, event)
										})
									}),
									members.map((tab) => renderTab(tab, name, groupStyle)),
									creatingWorkspace === workspaceId && (isCreatingTabSelected || !collapsed.has(workspaceId) || creationMotion === "out") && /* @__PURE__ */ (0, react_jsx_runtime.jsxs)("div", {
										ref: creatingTab,
										className: tabs_module_css_48ae985410_default.item,
										style: groupStyle,
										role: "presentation",
										"data-group-motion": creationMotion,
										"aria-hidden": creationMotion === "out" || void 0,
										"data-dsh-tab-bar": "creating",
										"data-grouped": Boolean(workspaceId) || void 0,
										"data-active": isCreatingTabSelected || void 0,
										children: [isCreatingTabSelected && /* @__PURE__ */ (0, react_jsx_runtime.jsx)(TabSurface, { grouped: Boolean(workspaceId) }), /* @__PURE__ */ (0, react_jsx_runtime.jsxs)("span", {
											className: tabs_module_css_48ae985410_default.tab,
											role: "tab",
											"aria-selected": isCreatingTabSelected,
											"aria-disabled": "true",
											"aria-busy": "true",
											children: [/* @__PURE__ */ (0, react_jsx_runtime.jsx)(_deepseek_ai_dsh_client_ui_primitives.StateDot, { state: "ongoing" }), /* @__PURE__ */ (0, react_jsx_runtime.jsx)("span", {
												className: tabs_module_css_48ae985410_default.tabCaption,
												children: /* @__PURE__ */ (0, react_jsx_runtime.jsx)(FadingLabel, {
													className: tabs_module_css_48ae985410_default.title,
													children: t("tab.untitled")
												})
											})]
										})]
									})
								] }, workspaceId);
							}), displayedPanels.map((tab) => renderTab(tab, ""))]
						}),
						showCreateButton && /* @__PURE__ */ (0, react_jsx_runtime.jsx)("button", {
							ref: createButton,
							className: tabs_module_css_48ae985410_default.add,
							type: "button",
							"aria-disabled": creatingWorkspace != null || void 0,
							"aria-label": t("tab.create"),
							"data-dsh-tab-bar": "new",
							onClick: () => void create(),
							...hintProps(t("tab.create")),
							children: /* @__PURE__ */ (0, react_jsx_runtime.jsx)("svg", {
								"aria-hidden": "true",
								viewBox: "0 0 16 16",
								children: /* @__PURE__ */ (0, react_jsx_runtime.jsx)("path", { d: "M8 2.5v11M2.5 8h11" })
							})
						}),
						/* @__PURE__ */ (0, react_jsx_runtime.jsxs)("div", {
							ref: rightActions,
							className: tabs_module_css_48ae985410_default.rightActions,
							children: [
								showTasks && /* @__PURE__ */ (0, react_jsx_runtime.jsx)(TaskCenter, {
									tabs,
									restoring: !!restoringTabIds?.size,
									activeId: selectedTabId,
									controller,
									hint: hintProps(t("tasks.title")),
									hideHint,
									workspaceName,
									t,
									open: tasksOpen,
									setOpen: setTasksOpen,
									onShow: () => {
										hideHint();
										setPreviewWorkspaceId(null);
										setMenu(null);
									},
									onSelect: (id) => {
										const current = controller.getSnapshot();
										if (!current.tabs.some((tab) => tab.id === id) || current.restoringTabIds?.has(id)) {
											setError("error.open");
											return;
										}
										if (id === selectedTabId) tabButtons.current.get(id)?.focus();
										else {
											pendingFocus.current = id;
											open(id);
										}
									}
								}),
								updateLabel && /* @__PURE__ */ (0, react_jsx_runtime.jsxs)("a", {
									className: tabs_module_css_48ae985410_default.update,
									"data-dsh-tab-bar": "update",
									href: npmPluginUrl,
									target: "_blank",
									rel: "noopener noreferrer",
									"aria-label": updateLabel,
									title: updateLabel,
									onClick: (event) => {
										if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
										if (updates.openDetails()) event.preventDefault();
									},
									children: [/* @__PURE__ */ (0, react_jsx_runtime.jsx)("svg", {
										"aria-hidden": "true",
										viewBox: "0 0 16 16",
										children: /* @__PURE__ */ (0, react_jsx_runtime.jsx)("path", { d: "M8 12.5v-9m-3.5 3.5L8 3.5 11.5 7" })
									}), /* @__PURE__ */ (0, react_jsx_runtime.jsx)("span", {
										className: tabs_module_css_48ae985410_default.updateText,
										children: t("update.available")
									})]
								}),
								/* @__PURE__ */ (0, react_jsx_runtime.jsx)(AboutButton, {
									t,
									hint: hintProps(t("about.open")),
									hideHint,
									installer
								})
							]
						})
					]
				}), mount),
				snapshot.foregroundCreation != null && mount.parentElement && (0, react_dom.createPortal)(/* @__PURE__ */ (0, react_jsx_runtime.jsx)(CreationOverlay, {
					mount,
					showPage: showCreationLoadingPage,
					message: t("tab.creatingPage")
				}), mount.parentElement),
				visibleError && (0, react_dom.createPortal)(/* @__PURE__ */ (0, react_jsx_runtime.jsx)("span", {
					ref: errorNode,
					className: tabs_module_css_48ae985410_default.error,
					role: "alert",
					"data-dsh-tab-bar": "error",
					children: t(visibleError)
				}), document.body),
				refreshToast !== null && /* @__PURE__ */ (0, react_jsx_runtime.jsx)(_deepseek_ai_dsh_client_ui_primitives.Toast, {
					anchor: strip.current,
					text: t("toast.refreshDone"),
					holdMs: 1800,
					onDone: dismissRefreshToast,
					icon: /* @__PURE__ */ (0, react_jsx_runtime.jsxs)("svg", {
						className: tabs_module_css_48ae985410_default.refreshToastIcon,
						width: "18",
						height: "18",
						viewBox: "0 0 18 18",
						"aria-hidden": "true",
						children: [/* @__PURE__ */ (0, react_jsx_runtime.jsx)("circle", {
							cx: "9",
							cy: "9",
							r: "9",
							fill: "currentColor",
							fillOpacity: ".15"
						}), /* @__PURE__ */ (0, react_jsx_runtime.jsx)("path", {
							d: "m5 9 2.6 2.6L13 6.2",
							fill: "none",
							stroke: "currentColor",
							strokeWidth: "1.8",
							strokeLinecap: "round",
							strokeLinejoin: "round"
						})]
					})
				}, refreshToast.sequence),
				hintTitle && (0, react_dom.createPortal)(/* @__PURE__ */ (0, react_jsx_runtime.jsxs)("div", {
					ref: hintNode,
					className: hintedTab ? `${tabs_module_css_48ae985410_default.hint} ${tabs_module_css_48ae985410_default.tabHint}` : tabs_module_css_48ae985410_default.hint,
					"aria-hidden": source ? void 0 : true,
					"data-dsh-tab-bar": "tooltip",
					"data-fork-source": source?.id,
					onPointerEnter: () => window.clearTimeout(hintTimer.current),
					onPointerLeave: leaveHint,
					children: [
						/* @__PURE__ */ (0, react_jsx_runtime.jsx)("div", { children: hintTitle }),
						/* @__PURE__ */ (0, react_jsx_runtime.jsx)(HintRow, {
							icon: "workspace",
							text: hintDetail
						}),
						hintedTab && /* @__PURE__ */ (0, react_jsx_runtime.jsx)(HintRow, {
							icon: "fork",
							text: forkLabel(hintedTab)
						}),
						/* @__PURE__ */ (0, react_jsx_runtime.jsx)(HintRow, {
							icon: "activity",
							text: hintActivity
						}),
						source && hintedTab && /* @__PURE__ */ (0, react_jsx_runtime.jsxs)("button", {
							type: "button",
							className: tabs_module_css_48ae985410_default.returnToSource,
							"data-dsh-tab-bar": "return-to-source",
							onMouseDown: (event) => event.preventDefault(),
							onBlur: hideHint,
							onKeyDown: (event) => {
								if (event.key !== "Escape" && event.key !== "ArrowUp" && event.key !== "Tab") return;
								if (event.key !== "Tab" || event.shiftKey) event.preventDefault();
								event.stopPropagation();
								hint?.anchor.focus({ preventScroll: true });
								hideHint();
							},
							onClick: (event) => {
								if (event.detail === 0) {
									if (activeId === source.id) tabButtons.current.get(source.id)?.focus({ preventScroll: true });
									else pendingFocus.current = source.id;
								}
								open(source.id, hintedTab.id);
							},
							children: [/* @__PURE__ */ (0, react_jsx_runtime.jsx)("svg", {
								width: "14",
								height: "14",
								viewBox: "0 0 16 16",
								fill: "none",
								stroke: "currentColor",
								strokeWidth: "1.5",
								strokeLinecap: "round",
								strokeLinejoin: "round",
								"aria-hidden": "true",
								children: /* @__PURE__ */ (0, react_jsx_runtime.jsx)("path", { d: "M5.5 2.5 2 6l3.5 3.5M2 6h8a4 4 0 0 1 0 8H8" })
							}), t("tab.returnToSource")]
						})
					]
				}), document.body),
				menuItems && (0, react_dom.createPortal)(/* @__PURE__ */ (0, react_jsx_runtime.jsx)("div", {
					className: tabs_module_css_48ae985410_default.menuAnchor,
					"data-dsh-tab-bar": "menu",
					children: /* @__PURE__ */ (0, react_jsx_runtime.jsx)(_deepseek_ai_dsh_client_ui_primitives.Menu, {
						open: true,
						portal: true,
						autoFocus: true,
						dense: true,
						anchor: null,
						items: menuItems,
						getAnchorRect: getMenuAnchor,
						onClose: dismissMenu,
						onSelect: (id) => {
							const action = menuActions.find((candidate) => candidate.id === id);
							dismissMenu();
							action?.run();
						}
					})
				}), document.body)
			] });
		}
		// src/client/index.ts
		const inject = [
			"slots",
			"locale",
			"sessions",
			"workspaces",
			"uiWorkspace",
			"layout"
		];
		function apply(ctx) {
			ctx.effect(() => ctx.locale.register(NS, {
				zh,
				en
			}), "dsh-tab-bar: locale");
			const installer = createTimelineInstaller(ctx);
			const navigation = createNavigationTabs(ctx);
			const updates = monitorPluginUpdates(ctx);
			ctx.slots.inject("main", () => {
				const removeEmptyPanel = ctx.slots.register({
					name: "main",
					key: EMPTY_PANEL_ID,
					locale: NS,
					inject: () => ({
						controller,
						navigation
					})
				}, EmptyPanel);
				const controller = createTabController(ctx, navigation);
				const status = ctx.inject(["uiSession"], (inner) => {
					const follow = (owner, source) => {
						owner.effect(() => controller.followStatus(source), "dsh-tab-bar: read state");
					};
					if ("sessionStatus" in inner.uiSession) follow(inner, inner.uiSession.sessionStatus);
					else {
						const pending = inner.uiSession.pendingInteractions;
						if (pending) inner.effect(() => controller.followPendingInteractions(pending), "dsh-tab-bar: pending requests");
						inner.inject(["uiSession.sessionStatus"], (scoped) => {
							follow(scoped, scoped.get("uiSession.sessionStatus"));
						});
					}
				});
				const workspaceText = ctx.locale.bind("workspace");
				const menu = createTabMenuBridge({
					pin: {
						controller,
						translate: workspaceText
					},
					fork: {
						translate: workspaceText,
						allowed: (id) => ctx.get("remoteAccess")?.source("session", id, "session/fork").getSnapshot() === true,
						create: (id) => {
							return ctx.get("uiWorkspace").forkSession(id, (childId) => {
								ctx.get("productAnalytics")?.track("branch_session_click", {
									session_id: childId,
									parent_session_id: id,
									click_position: "sidebar"
								});
							}, { allowMigration: false });
						},
						open: controller.open,
						isArchived: (id) => ctx.workspaces.list.getSnapshot().archivedSessionIds.some((archived) => archived === id)
					}
				});
				const sharedMenu = ctx.inject(["contextMenus"], (inner) => {
					const { contextMenus } = inner;
					inner.effect(() => menu.attach(contextMenus), "dsh-tab-bar: tab menu");
				});
				const removeTabStrip = ctx.slots.inject("shell.overlay", () => ctx.slots.register({
					name: "shell.overlay",
					id: "dsh-tab-bar",
					locale: NS,
					inject: () => ({
						controller,
						menu,
						installer,
						updates,
						navigation,
						workspaceText
					})
				}, TabStrip));
				return () => {
					removeTabStrip();
					sharedMenu.dispose();
					status.dispose();
					controller.dispose();
					removeEmptyPanel();
				};
			});
		}
		exports.apply = apply;
		exports.inject = inject;
		return module.exports;
	}
});
