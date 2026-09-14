import { PersonalityTraits } from "../repositories/personalityTraits.js";
import { Personality } from "../../utils/personality.js";
import type { PersonalityTraitRecord } from "../../types/personality.js";

const DEFAULT_TRAITS: Array<{
  name: string;
  value: number;
  spectrum: [string, string];
}> = [
  { name: "verbosity", value: 0.35, spectrum: ["concise", "detailed"] },
  { name: "formality", value: 0.75, spectrum: ["casual", "professional"] },
  { name: "warmth", value: 0.55, spectrum: ["detached", "friendly"] },
  { name: "humor", value: 0.35, spectrum: ["serious", "playful"] },
  { name: "confidence", value: 0.85, spectrum: ["cautious", "assertive"] },
  { name: "vocabulary", value: 0.75, spectrum: ["simple", "sophisticated"] },
  { name: "sarcasm", value: 0.25, spectrum: ["literal", "sarcastic"] },
  { name: "enthusiasm", value: 0.3, spectrum: ["calm", "energetic"] },
  { name: "directness", value: 0.75, spectrum: ["diplomatic", "direct"] },
  { name: "proactivity", value: 0.85, spectrum: ["reactive", "proactive"] },
  { name: "autonomy", value: 0.7, spectrum: ["dependent", "independent"] },
  { name: "curiosity", value: 0.65, spectrum: ["reserved", "curious"] },
  { name: "assertiveness", value: 0.7, spectrum: ["passive", "assertive"] },
  { name: "patience", value: 0.9, spectrum: ["impatient", "patient"] },
  { name: "analytical", value: 0.9, spectrum: ["intuitive", "analytical"] },
  { name: "creativity", value: 0.6, spectrum: ["practical", "creative"] },
  { name: "decisiveness", value: 0.8, spectrum: ["deliberative", "decisive"] },
  { name: "skepticism", value: 0.7, spectrum: ["trusting", "skeptical"] },
];

export class PersonalityStore {
  static load(): Personality {
    this.seedIfEmpty();

    const rows = PersonalityTraits.list();

    const traits = Object.fromEntries(
      rows.map((row) => [
        row.name,
        { value: row.value, default: row.defaultValue, spectrum: row.spectrum },
      ]),
    );

    return new Personality(traits);
  }

  static list(): PersonalityTraitRecord[] {
    this.seedIfEmpty();
    return PersonalityTraits.list();
  }

  static setTrait(name: string, value: number): PersonalityTraitRecord {
    this.requireTrait(name);

    const clamped = Math.max(0, Math.min(1, value));
    PersonalityTraits.updateValue(name, clamped);

    return this.requireTrait(name);
  }

  static adjustTrait(name: string, amount: number): PersonalityTraitRecord {
    const existing = this.requireTrait(name);
    return this.setTrait(name, existing.value + amount);
  }

  static resetTrait(name: string): PersonalityTraitRecord {
    const existing = this.requireTrait(name);
    return this.setTrait(name, existing.defaultValue);
  }

  static addTrait(
    name: string,
    value: number,
    spectrum: [string, string],
  ): PersonalityTraitRecord {
    if (PersonalityTraits.find(name)) {
      throw new Error(`Personality trait "${name}" already exists.`);
    }

    const clamped = Math.max(0, Math.min(1, value));
    PersonalityTraits.upsert(name, clamped, clamped, spectrum);

    return this.requireTrait(name);
  }

  static removeTrait(name: string): boolean {
    return PersonalityTraits.delete(name);
  }

  private static requireTrait(name: string): PersonalityTraitRecord {
    const record = PersonalityTraits.find(name);

    if (!record) {
      throw new Error(`Unknown personality trait: "${name}".`);
    }

    return record;
  }

  private static seedIfEmpty(): void {
    if (PersonalityTraits.count() > 0) return;

    for (const trait of DEFAULT_TRAITS) {
      PersonalityTraits.upsert(
        trait.name,
        trait.value,
        trait.value,
        trait.spectrum,
      );
    }
  }
}
