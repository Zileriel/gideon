import { tool } from "@openai/agents";
import { z } from "zod";
import { Riot } from "../../../../integrations/riot.js";

export const getAccountByPuuid = tool({
  name: "get_account_by_puuid",

  description: "Get Riot account information using a player's PUUID.",

  parameters: z.object({
    puuid: z.string().describe("The player's PUUID."),
    region: z
      .enum(["americas", "europe", "asia", "sea"])
      .describe("The Riot regional routing value."),
  }),

  deferLoading: true,

  async execute({ puuid, region }) {
    return await Riot.request(
      region,
      `/riot/account/v1/accounts/by-puuid/${encodeURIComponent(puuid)}`,
    );
  },
});
