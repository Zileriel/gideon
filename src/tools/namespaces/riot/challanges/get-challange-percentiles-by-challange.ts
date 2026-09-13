import { tool } from "@openai/agents";
import { z } from "zod";
import { Riot } from "../../../../integrations/riot.js";

export const getChallengePercentilesByChallenge = tool({
  name: "get_challenge_percentiles_by_challenge",

  description:
    "Get percentile information for a specific League of Legends challenge.",

  parameters: z.object({
    challengeId: z.number().int().describe("The numeric challenge ID."),
    platform: z.string().describe("League platform routing value."),
  }),

  deferLoading: true,

  async execute({ challengeId, platform }) {
    return Riot.request(
      platform,
      `/lol/challenges/v1/challenges/${challengeId}/percentiles`,
    );
  },
});
