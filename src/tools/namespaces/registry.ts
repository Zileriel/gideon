import { toolNamespace } from "@openai/agents";

/* -------------------------------- Terminal -------------------------------- */

import getTerminalOutput from "./terminal/getTerminalOutput.js";
import killTerminal from "./terminal/killTerminal.js";
import runInTerminal from "./terminal/runInTerminal.js";
import sendToTerminal from "./terminal/sendToTerminal.js";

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
import generateInvoice from "./invoices/generateInvoice.js";
import scheduleTask from "./scheduler/scheduleTask.js";
import listScheduledTasks from "./scheduler/listScheduledTasks.js";
import getScheduledTask from "./scheduler/getScheduledTask.js";
import pauseScheduledTask from "./scheduler/pauseScheduledTask.js";
import resumeScheduledTask from "./scheduler/resumeScheduledTask.js";
import cancelScheduledTask from "./scheduler/cancelScheduledTask.js";
import deleteScheduledTask from "./scheduler/deleteScheduledTask.js";
import runScheduledTaskNow from "./scheduler/runScheduledTaskNow.js";
import screenshot from "./computer/screenshot.js";
import click from "./computer/click.js";
import doubleClick from "./computer/doubleClick.js";
import scroll from "./computer/scroll.js";
import type from "./computer/type.js";
import wait from "./computer/wait.js";
import move from "./computer/move.js";
import keypress from "./computer/keypress.js";
import drag from "./computer/drag.js";

/* -------------------------------------------------------------------------- */
/*                                  Registry                                  */
/* -------------------------------------------------------------------------- */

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
