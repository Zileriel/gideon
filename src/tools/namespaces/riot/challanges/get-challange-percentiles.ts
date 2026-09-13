import { tool } from "@openai/agents";
import { z } from "zod";
import { Riot } from "../../../../integrations/riot.js";

export const getChallengePercentiles = tool({
  name: "get_challenge_percentiles",

  description:
    "Get percentile information for all League of Legends challenges.",

  parameters: z.object({
    platform: z.string().describe("League platform routing value."),
  }),

  deferLoading: true,

  async execute({ platform }) {
    return await Riot.request(
      platform,
      "/lol/challenges/v1/challenges/percentiles",
    );
  },
});
