import { tool } from "@openai/agents";
import { z } from "zod";
import { Riot } from "../../../../integrations/riot.js";

export const getPlayerChampionMasteryScore = tool({
  name: "get_player_champion_mastery_score",

  description: "Get a League of Legends player's total champion mastery score.",

  parameters: z.object({
    puuid: z.string().describe("The player's encrypted PUUID."),
    platform: z.string().describe("League platform routing value."),
  }),

  deferLoading: true,

  async execute({ puuid, platform }) {
    return await Riot.request(
      platform,
      `/lol/champion-mastery/v4/scores/by-puuid/${encodeURIComponent(puuid)}`,
    );
  },
});
