import { tool } from "@openai/agents";
import { z } from "zod";
import { Riot } from "../../../../integrations/riot.js";

export const getPlayerChampionMastery = tool({
  name: "get_player_champion_mastery",

  description:
    "Get a League of Legends player's mastery information for a specific champion.",

  parameters: z.object({
    puuid: z.string().describe("The player's encrypted PUUID."),
    championId: z.number().int().describe("The numeric champion ID."),
    platform: z.string().describe("League platform routing value."),
  }),

  deferLoading: true,

  async execute({ puuid, championId, platform }) {
    return await Riot.request(
      platform,
      `/lol/champion-mastery/v4/champion-masteries/by-puuid/${encodeURIComponent(
        puuid,
      )}/by-champion/${championId}`,
    );
  },
});
