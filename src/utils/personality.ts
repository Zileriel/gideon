import type { Trait } from "../types/personality.js";

export class Personality {
  traits: Record<string, Trait>;

  constructor(traits: Record<string, Trait> = {}) {
    this.traits = traits;
  }

  /* -------------------------------------------------------------------------- */
  /*                                   Methods                                  */
  /* -------------------------------------------------------------------------- */

  getTrait(name: string) {
    return this.traits[name];
  }

  getTraitValue(name: string) {
    return this.traits[name]?.value;
  }

  setTraitValue(name: string, value: number) {
    const trait = this.traits[name];

    if (!trait) {
      throw new Error(`Unknown personality trait: ${name}`);
    }

    trait.value = Math.max(0, Math.min(1, value));
    return this;
  }

  adjustTrait(name: string, amount: number) {
    const current = this.getTraitValue(name);

    if (current == undefined) {
      throw new Error(`Unknown personality trait: ${name}`);
    }

    this.setTraitValue(name, current + amount);

    return this;
  }

  addTrait(name: string, value: number, spectrum: [string, string]) {
    if (this.traits[name]) {
      throw new Error(`Trait ${name} already exists.`);
    }

    const cappedValue = Math.max(0, Math.min(1, value));
    this.traits[name] = {
      value: cappedValue,
      default: cappedValue,
      spectrum,
    };

    return this;
  }

  resetTrait(name: string) {
    const trait = this.getTrait(name);

    if (!trait) {
      throw new Error(`Unknown personality trait: ${name}`);
    }

    trait.value = trait.default;
    return this;
  }

  resetAllTraits() {
    Object.values(this.traits).forEach((trait) => {
      trait.value = trait.default;
    });

    return this;
  }

  learnTrait(name: string, direction: string, amount: number) {
    const trait = this.getTrait(name);

    if (!trait) {
      throw new Error(`Unknown personality trait: ${name}`);
    }

    const index = trait.spectrum.indexOf(direction);

    if (index === -1) {
      throw new Error(
        `Unknown spectrum value '${direction}' for trait '${name}'`,
      );
    }

    const negativeOrPositive = index === 0 ? -1 : 1;

    this.adjustTrait(name, negativeOrPositive * Math.abs(amount));

    return this;
  }

  removeTrait(name: string) {
    delete this.traits[name];
    return this;
  }

  getTraitSpectrum(name: string) {
    return this.traits[name]?.spectrum;
  }

  getTraitDirection(name: string) {
    const trait = this.getTrait(name);

    if (!trait) {
      throw new Error(`Unknown personality trait: ${name}`);
    }

    return trait.value < 0.5 ? trait.spectrum[0] : trait.spectrum[1];
  }

  getTraitIntensity(name: string) {
    const trait = this.getTrait(name);

    if (!trait) {
      throw new Error(`Unknown personality trait: ${name}`);
    }

    const value = trait.value;

    const distance = Math.abs(value - 0.5) * 2;

    if (distance < 0.2) return "balanced";
    if (distance < 0.5) return "slightly";
    if (distance < 0.8) return "moderately";
    return "strongly";
  }

  describeTrait(name: string) {
    const trait = this.getTrait(name);

    if (!trait) {
      throw new Error(`Unknown personality trait: ${name}`);
    }

    const [low, high] = trait.spectrum;

    if (trait.value >= 0.45 && trait.value <= 0.55) {
      return `Balances being ${low} and ${high}`;
    }

    return `${this.getTraitIntensity(name)} prefers being ${this.getTraitDirection(name)}`;
  }

  toInstructions() {
    return `
    ## Personality
    
    ${Object.entries(this.traits)
      .map(
        ([name, trait]) =>
          `${this.capitalize(name)} (${this.percentage(trait.value)}): You ${this.describeTrait(name).replace("prefers", "prefer")}`,
      )
      .join("\n")}
    `;
  }

  /* -------------------------------------------------------------------------- */
  /*                                   Private                                  */
  /* -------------------------------------------------------------------------- */

  private percentage(value: number) {
    return `${Math.round(value * 100)}%`;
  }

  private capitalize(text: string): string {
    return text.charAt(0).toUpperCase() + text.slice(1);
  }
}
