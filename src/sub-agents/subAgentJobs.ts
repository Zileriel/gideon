import { randomUUID } from "node:crypto";
import type { Agent } from "@openai/agents";
import { runSubAgent } from "./subAgentRunner.js";
import { Logger } from "../utils/logger.js";

export type SubAgentJobStatus = "running" | "completed" | "error";

export type SubAgentJob = {
  runId: string;
  agent: string;
  prompt: string;
  status: SubAgentJobStatus;
  output: string | null;
  error: string | null;
  startedAt: string;
  finishedAt: string | null;
};

export type SubAgentJobListener = (job: SubAgentJob) => void;

export class SubAgentJobs {
  private static readonly jobs = new Map<string, SubAgentJob>();
  private static readonly completionListeners = new Set<SubAgentJobListener>();

  static start(agent: Agent<any>, prompt: string, label: string): SubAgentJob {
    const runId = randomUUID();

    const job: SubAgentJob = {
      runId,
      agent: label,
      prompt,
      status: "running",
      output: null,
      error: null,
      startedAt: new Date().toISOString(),
      finishedAt: null,
    };

    this.jobs.set(runId, job);

    void runSubAgent(agent, prompt, label, runId)
      .then((output) => {
        job.status = "completed";
        job.output = output;
        job.finishedAt = new Date().toISOString();
      })
      .catch((error) => {
        job.status = "error";
        job.error = error instanceof Error ? error.message : String(error);
        job.finishedAt = new Date().toISOString();
      })
      .finally(() => {
        for (const listener of this.completionListeners) {
          try {
            listener(job);
          } catch (err) {
            Logger.error("subagent.jobs", "Completion listener threw", err);
          }
        }
      });

    return job;
  }

  static get(runId: string): SubAgentJob | undefined {
    return this.jobs.get(runId);
  }

  static list(): SubAgentJob[] {
    return [...this.jobs.values()];
  }

  static onCompletion(listener: SubAgentJobListener): () => void {
    this.completionListeners.add(listener);
    return () => this.completionListeners.delete(listener);
  }
}
