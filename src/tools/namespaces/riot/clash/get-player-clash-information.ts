import { tool } from "@openai/agents";
import { z } from "zod";
import { Riot } from "../../../../integrations/riot.js";

export const getPlayerClashInformation = tool({
  name: "get_player_clash_information",

  description:
    "Get Clash player information and team membership for a League of Legends player.",

  parameters: z.object({
    puuid: z.string().describe("The player's PUUID."),
    platform: z.string().describe("League platform routing value."),
  }),

  deferLoading: true,

  async execute({ puuid, platform }) {
    return await Riot.request(
      platform,
      `/lol/clash/v1/players/by-puuid/${encodeURIComponent(puuid)}`,
    );
  },
});
