import { tool } from "@openai/agents";
import { z } from "zod";
import { Riot } from "../../../../integrations/riot.js";

export const getPlayerChampionMasteries = tool({
  name: "get_player_champion_masteries",

  description:
    "Get champion mastery information for all champions played by a League of Legends player.",

  parameters: z.object({
    puuid: z.string().describe("The player's encrypted PUUID."),
    platform: z.string().describe("League platform routing value."),
  }),

  deferLoading: true,

  async execute({ puuid, platform }) {
    return await Riot.request(
      platform,
      `/lol/champion-mastery/v4/champion-masteries/by-puuid/${encodeURIComponent(
        puuid,
      )}`,
    );
  },
});
