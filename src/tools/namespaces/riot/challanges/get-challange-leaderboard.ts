import { tool } from "@openai/agents";
import { z } from "zod";
import { Riot } from "../../../../integrations/riot.js";

export const getChallengeLeaderboard = tool({
  name: "get_challenge_leaderboard",

  description:
    "Get the leaderboard for a League of Legends challenge at a specific challenge level.",

  parameters: z.object({
    challengeId: z.number().int().describe("The numeric challenge ID."),
    level: z.string().describe("Challenge level."),
    platform: z.string().describe("League platform routing value."),
  }),

  deferLoading: true,

  async execute({ challengeId, level, platform }) {
    return await Riot.request(
      platform,
      `/lol/challenges/v1/challenges/${challengeId}/leaderboards/by-level/${encodeURIComponent(
        level,
      )}`,
    );
  },
});
