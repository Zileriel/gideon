import { tool } from "@openai/agents";
import { z } from "zod";
import { Riot } from "../../../../integrations/riot.js";

export const getPlayerTopChampionMasteries = tool({
  name: "get_player_top_champion_masteries",

  description: "Get a League of Legends player's highest champion masteries.",

  parameters: z.object({
    puuid: z.string().describe("The player's encrypted PUUID."),
    platform: z.string().describe("League platform routing value."),
    count: z
      .number()
      .int()
      .min(1)
      .max(100)
      .optional()
      .describe("Optional number of top champion masteries to return."),
  }),

  deferLoading: true,

  async execute({ puuid, platform, count }) {
    const query =
      count !== undefined ? `?count=${encodeURIComponent(String(count))}` : "";

    return await Riot.request(
      platform,
      `/lol/champion-mastery/v4/champion-masteries/by-puuid/${encodeURIComponent(
        puuid,
      )}/top${query}`,
    );
  },
});
