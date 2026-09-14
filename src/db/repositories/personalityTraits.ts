import { Database } from "../client.js";
import type { PersonalityTraitRecord } from "../../types/personality.js";

type Row = Record<string, unknown>;

export class PersonalityTraits {
  static list(): PersonalityTraitRecord[] {
    const rows = Database.prepare(
      "SELECT * FROM personality_traits ORDER BY name ASC",
    ).all();

    return rows.map((row) => this.toRecord(row));
  }

  static find(name: string): PersonalityTraitRecord | undefined {
    const row = Database.prepare(
      "SELECT * FROM personality_traits WHERE name = ?",
    ).get(name);

    return row ? this.toRecord(row) : undefined;
  }

  static upsert(
    name: string,
    value: number,
    defaultValue: number,
    spectrum: [string, string],
  ): void {
    const now = new Date().toISOString();

    Database.prepare(
      `INSERT INTO personality_traits
         (name, value, default_value, spectrum_low, spectrum_high, created_at, updated_at)
       VALUES (?, ?, ?, ?, ?, ?, ?)
       ON CONFLICT(name) DO UPDATE SET
         value = excluded.value,
         default_value = excluded.default_value,
         spectrum_low = excluded.spectrum_low,
         spectrum_high = excluded.spectrum_high,
         updated_at = excluded.updated_at`,
    ).run(name, value, defaultValue, spectrum[0], spectrum[1], now, now);
  }

  static updateValue(name: string, value: number): void {
    Database.prepare(
      "UPDATE personality_traits SET value = ?, updated_at = ? WHERE name = ?",
    ).run(value, new Date().toISOString(), name);
  }

  static delete(name: string): boolean {
    const result = Database.prepare(
      "DELETE FROM personality_traits WHERE name = ?",
    ).run(name);

    return Number(result.changes) > 0;
  }

  static count(): number {
    const row = Database.prepare(
      "SELECT COUNT(*) AS total FROM personality_traits",
    ).get();

    return Number(row?.["total"] ?? 0);
  }

  private static toRecord(row: Row): PersonalityTraitRecord {
    return {
      name: String(row["name"]),
      value: Number(row["value"]),
      defaultValue: Number(row["default_value"]),
      spectrum: [String(row["spectrum_low"]), String(row["spectrum_high"])],
      createdAt: String(row["created_at"]),
      updatedAt: String(row["updated_at"]),
    };
  }
}
