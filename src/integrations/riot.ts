export class Riot {
  private static token: string = String(process.env.RIOT_API_KEY);

  static async request(region: string, path: string) {
    if (!this.token) {
      throw new Error("RIOT_API_KEY is not configured.");
    }

    const response = await fetch(`https://${region}.api.riotgames.com${path}`, {
      headers: {
        "X-Riot-Token": this.token,
      },
    });

    if (!response.ok) {
      const text = await response.text();

      throw new Error(`Riot API error ${response.status}: ${text}`);
    }

    return response.json();
  }
}
