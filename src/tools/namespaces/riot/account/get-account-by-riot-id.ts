import { tool } from "@openai/agents";
import { z } from "zod";
import { Riot } from "../../../../integrations/riot.js";

export const getAccountByRiotId = tool({
  name: "get_account_by_riot_id",

  description:
    "Get a Riot account using a Riot ID consisting of a game name and tag line.",

  parameters: z.object({
    gameName: z.string().describe("The Riot ID game name."),
    tagLine: z.string().describe("The Riot ID tag line."),
    region: z
      .enum(["americas", "europe", "asia", "sea"])
      .describe("The Riot regional routing value."),
  }),

  deferLoading: true,

  async execute({ gameName, tagLine, region }) {
    return await Riot.request(
      region,
      `/riot/account/v1/accounts/by-riot-id/${encodeURIComponent(
        gameName,
      )}/${encodeURIComponent(tagLine)}`,
    );
  },
});
