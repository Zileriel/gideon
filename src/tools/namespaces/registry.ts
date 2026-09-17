import { toolNamespace } from "@openai/agents";

/* -------------------------------- Terminal -------------------------------- */

import getTerminalOutput from "./shell/getTerminalOutput.js";
import killTerminal from "./shell/killTerminal.js";
import runInTerminal from "./shell/runInTerminal.js";
import sendToTerminal from "./shell/sendToTerminal.js";

/* ---------------------------------- Gmail ---------------------------------- */

import searchGmail from "./gmail/search.js";
import getEmail from "./gmail/getEmail.js";
import getUnreadEmails from "./gmail/getUnreadEmails.js";
import getLabels from "./gmail/getLabels.js";
import sendEmail from "./gmail/sendEmail.js";
import createDraft from "./gmail/createDraft.js";

import listEmails from "./gmail/listEmails.js";
import getThread from "./gmail/getThread.js";
import listThreads from "./gmail/listThreads.js";
import replyToEmail from "./gmail/replyToEmail.js";
import forwardEmail from "./gmail/forwardEmail.js";
import getDraft from "./gmail/getDraft.js";
import listDrafts from "./gmail/listDrafts.js";
import updateDraft from "./gmail/updateDraft.js";
import deleteDraft from "./gmail/deleteDraft.js";
import sendDraft from "./gmail/sendDraft.js";
import archiveEmail from "./gmail/archiveEmail.js";
import markEmailRead from "./gmail/markEmailRead.js";
import markEmailUnread from "./gmail/markEmailUnread.js";
import starEmail from "./gmail/starEmail.js";
import unstarEmail from "./gmail/unstarEmail.js";
import markEmailImportant from "./gmail/markEmailImportant.js";
import markEmailNotImportant from "./gmail/markEmailNotImportant.js";
import trashEmail from "./gmail/trashEmail.js";
import restoreEmail from "./gmail/restoreEmail.js";
import deleteEmail from "./gmail/deleteEmail.js";
import modifyEmailLabels from "./gmail/modifyEmailLabels.js";
import archiveThread from "./gmail/archiveThread.js";
import trashThread from "./gmail/trashThread.js";
import restoreThread from "./gmail/restoreThread.js";
import deleteThread from "./gmail/deleteThread.js";
import modifyThreadLabels from "./gmail/modifyThreadLabels.js";
import getLabel from "./gmail/getLabel.js";
import listLabels from "./gmail/listLabels.js";
import createLabel from "./gmail/createLabel.js";
import updateLabel from "./gmail/updateLabel.js";
import deleteLabel from "./gmail/deleteLabel.js";
import listAttachments from "./gmail/listAttachments.js";
import getAttachment from "./gmail/getAttachment.js";
import listFilters from "./gmail/listFilters.js";
import getFilter from "./gmail/getFilter.js";
import createFilter from "./gmail/createFilter.js";
import deleteFilter from "./gmail/deleteFilter.js";
import getGmailProfile from "./gmail/getGmailProfile.js";

/* -------------------------------- Invoices -------------------------------- */

import generateInvoice from "./invoices/generateInvoice.js";

/* -------------------------------- Scheduler ------------------------------- */

import scheduleTask from "./scheduler/scheduleTask.js";
import listScheduledTasks from "./scheduler/listScheduledTasks.js";
import getScheduledTask from "./scheduler/getScheduledTask.js";
import pauseScheduledTask from "./scheduler/pauseScheduledTask.js";
import resumeScheduledTask from "./scheduler/resumeScheduledTask.js";
import cancelScheduledTask from "./scheduler/cancelScheduledTask.js";
import deleteScheduledTask from "./scheduler/deleteScheduledTask.js";
import runScheduledTaskNow from "./scheduler/runScheduledTaskNow.js";

/* -------------------------------- Computer -------------------------------- */

import screenshot from "./computer/screenshot.js";
import click from "./computer/click.js";
import doubleClick from "./computer/doubleClick.js";
import scroll from "./computer/scroll.js";
import type from "./computer/type.js";
import wait from "./computer/wait.js";
import move from "./computer/move.js";
import keypress from "./computer/keypress.js";
import drag from "./computer/drag.js";

/* ---------------------------------- Riot ---------------------------------- */

import { getAccountByPuuid } from "./riot/account/get-account-by-puiid.js";
import { getAccountByRiotId } from "./riot/account/get-account-by-riot-id.js";
import { getAccountRegionByGame } from "./riot/account/get-account-region-by-game.js";
import { getAllChallengeConfigurations } from "./riot/challanges/get-all-challange-configurations.js";
import { getChallengeConfiguration } from "./riot/challanges/get-challange-configuration.js";
import { getChallengeLeaderboard } from "./riot/challanges/get-challange-leaderboard.js";
import { getChallengePercentiles } from "./riot/challanges/get-challange-percentiles.js";
import { getChallengePercentilesByChallenge } from "./riot/challanges/get-challange-percentiles-by-challange.js";
import { getPlayerChallenges } from "./riot/challanges/get-player-challanges.js";
import { getAllClashTournaments } from "./riot/clash/get-all-clash-tournaments.js";
import { getClashTeam } from "./riot/clash/get-clash-team.js";
import { getClashTournamentByTeam } from "./riot/clash/get-clash-tournament-by-team.js";
import { getClashTournament } from "./riot/clash/get-clash-tournament.js";
import { getPlayerClashInformation } from "./riot/clash/get-player-clash-information.js";
import { getPlayerChampionMasteries } from "./riot/mastery/get-player-champion-masteries.js";
import { getPlayerChampionMastery } from "./riot/mastery/get-player-champion-mastery.js";
import { getPlayerChampionMasteryScore } from "./riot/mastery/get-player-champion-mastery-score.js";
import { getPlayerTopChampionMasteries } from "./riot/mastery/get-player-top-champion-masteries.js";
import { getActiveGame } from "./riot/matches/get-active-game.js";
import { getMatchDetails } from "./riot/matches/get-match-details.js";
import { getMatchHistory } from "./riot/matches/get-match-history.js";
import { getMatchTimeline } from "./riot/matches/get-match-timeline.js";
import { getChallengerLeague } from "./riot/ranked/get-challanger-league.js";
import { getGrandmasterLeague } from "./riot/ranked/get-grandmaster-league.js";
import { getMasterLeague } from "./riot/ranked/get-master-league.js";
import { getLeagueEntriesByRank } from "./riot/ranked/get-league-entries-by-rank.js";
import { getPlayerLeagueEntries } from "./riot/ranked/get-player-league-entries.js";
import { getSummonerByPuuid } from "./riot/summoner/get-summoner-by-puiid.js";
import { getFreeChampionRotation } from "./riot/get-free-champion-rotation.js";
import { getLeagueServerStatus } from "./riot/get-league-server-status.js";

/* --------------------------------- Memory ---------------------------------- */

import createMemory from "./memory/create-memory.js";
import getMemory from "./memory/get-memory.js";
import findMemories from "./memory/find-memories.js";
import deleteMemory from "./memory/delete-memory.js";

/* ------------------------------- Personality ------------------------------ */

import addPersonalityTrait from "./personality/add-personality-trait.js";
import adjustPersonalityTrait from "./personality/adjust-personality-trait.js";
import getPersonalityTraits from "./personality/get-personality-traits.js";
import resetPersonalityTrait from "./personality/reset-personality-trait.js";
import setPersonalityTrait from "./personality/set-personality-trait.js";

/* --------------------------------- Planning --------------------------------- */

import createTask from "./planning/create-task.js";
import listTasks from "./planning/list-tasks.js";
import updateTask from "./planning/update-task.js";
import deleteTask from "./planning/delete-task.js";
import clearTasks from "./planning/clear-tasks.js";

/* ------------------------------- Sub Agents ------------------------------- */
import checkSubagentJob from "./sub-agents/check-subagent-job.js";
import runCoderAgent from "./sub-agents/run-coder-agent.js";
import runDesignerAgent from "./sub-agents/run-designer-agent.js";
import startCoderAgent from "./sub-agents/start-coder-agent.js";
import startDesignerAgent from "./sub-agents/start-designer-agent.js";

/* -------------------------------------------------------------------------- */
/*                                  Registry                                  */
/* -------------------------------------------------------------------------- */

export const subagentNamespace = toolNamespace({
  name: "subagents",
  description: "Tools for delegating tasks to sub agents.",
  tools: [
    checkSubagentJob,
    runCoderAgent,
    runDesignerAgent,
    startCoderAgent,
    startDesignerAgent,
  ],
});

export const personalityNamespace = toolNamespace({
  name: "personality",
  description:
    "Tools for inspecting and adjusting Gideon's own personality traits. Traits persist across sessions and restarts.",
  tools: [
    addPersonalityTrait,
    adjustPersonalityTrait,
    getPersonalityTraits,
    resetPersonalityTrait,
    setPersonalityTrait,
  ],
});

export const planningNamespace = toolNamespace({
  name: "planning",
  description:
    "Tools for tracking Gideon's active task plan across a session: creating, listing, updating, and clearing tasks.",
  tools: [createTask, listTasks, updateTask, deleteTask, clearTasks],
});

export const memoryNamespace = toolNamespace({
  name: "memory",

  description:
    "Tools for managing Gideon's persistent, cross-session memory store: creating, fetching, searching, and deleting saved memories. A short index of memory summaries is already provided as context on every turn — use these tools to load full details or to save/remove memories.",

  tools: [createMemory, getMemory, findMemories, deleteMemory],
});

export const riotNamespace = toolNamespace({
  name: "riot",
  description:
    "Access Riot Games APIs and League of Legends data. Use this namespace to look up Riot accounts, player profiles, ranked statistics, match history, match details and timelines, active games, champion mastery, challenges, Clash information, server status, and free champion rotations.",
  tools: [
    getAccountByPuuid,
    getAccountByRiotId,
    getAccountRegionByGame,

    getAllChallengeConfigurations,
    getChallengeConfiguration,
    getChallengeLeaderboard,
    getChallengePercentiles,
    getChallengePercentilesByChallenge,
    getPlayerChallenges,

    getAllClashTournaments,
    getClashTeam,
    getClashTournamentByTeam,
    getClashTournament,
    getPlayerClashInformation,

    getPlayerChampionMasteries,
    getPlayerChampionMastery,
    getPlayerChampionMasteryScore,
    getPlayerTopChampionMasteries,

    getActiveGame,
    getMatchDetails,
    getMatchHistory,
    getMatchTimeline,

    getChallengerLeague,
    getGrandmasterLeague,
    getMasterLeague,
    getLeagueEntriesByRank,
    getPlayerLeagueEntries,

    getSummonerByPuuid,

    getFreeChampionRotation,
    getLeagueServerStatus,
  ],
});

export const terminalNamespace = toolNamespace({
  name: "execution",
  description: "Terminal tools for persistent terminal session management.",
  tools: [getTerminalOutput, killTerminal, runInTerminal, sendToTerminal],
});

export const invoiceNamespace = toolNamespace({
  name: "invoices",

  description: "Tools for creating invoices and exporting them to pdf.",

  tools: [generateInvoice],
});

export const schedulerNamespace = toolNamespace({
  name: "scheduler",

  description:
    "Tools for scheduling prompts to run automatically in the future, either once or on a recurring cadence.",

  tools: [
    scheduleTask,
    listScheduledTasks,
    getScheduledTask,
    pauseScheduledTask,
    resumeScheduledTask,
    cancelScheduledTask,
    deleteScheduledTask,
    runScheduledTaskNow,
  ],
});

export const gmailNamespace = toolNamespace({
  name: "gmail",
  description:
    "Gmail tools for searching, reading, labeling, sending, drafting, thread, filter, attachment, and profile operations through the authenticated user's account.",

  tools: [
    listEmails,
    searchGmail,
    getEmail,
    getUnreadEmails,
    getThread,
    listThreads,
    getLabels,
    getLabel,
    createLabel,
    updateLabel,
    deleteLabel,
    listLabels,
    getGmailProfile,
    sendEmail,
    replyToEmail,
    forwardEmail,
    createDraft,
    getDraft,
    listDrafts,
    updateDraft,
    deleteDraft,
    sendDraft,
    archiveEmail,
    markEmailRead,
    markEmailUnread,
    starEmail,
    unstarEmail,
    markEmailImportant,
    markEmailNotImportant,
    trashEmail,
    restoreEmail,
    deleteEmail,
    modifyEmailLabels,
    archiveThread,
    trashThread,
    restoreThread,
    deleteThread,
    modifyThreadLabels,
    listAttachments,
    getAttachment,
    listFilters,
    getFilter,
    createFilter,
    deleteFilter,
  ],
});

export const computerNamespace = toolNamespace({
  name: "computer",

  description:
    "Tools for controlling and interacting with the user's Windows computer, including screenshots, mouse actions, keyboard input, scrolling, and dragging.",

  tools: [
    screenshot,
    click,
    doubleClick,
    scroll,
    type,
    wait,
    move,
    keypress,
    drag,
  ],
});
