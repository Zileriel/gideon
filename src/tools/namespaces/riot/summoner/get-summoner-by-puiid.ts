import { tool } from "@openai/agents";
import { z } from "zod";
import { Riot } from "../../../../integrations/riot.js";

export const getSummonerByPuuid = tool({
  name: "get_summoner_by_puuid",

  description:
    "Get League of Legends summoner profile information using a player's PUUID.",

  parameters: z.object({
    puuid: z.string().describe("The player's encrypted PUUID."),
    platform: z
      .string()
      .describe("League platform routing value, for example eun1 or euw1."),
  }),

  deferLoading: true,

  async execute({ puuid, platform }) {
    return await Riot.request(
      platform,
      `/lol/summoner/v4/summoners/by-puuid/${encodeURIComponent(puuid)}`,
    );
  },
});
