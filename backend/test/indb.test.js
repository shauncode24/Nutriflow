import { describe, expect, it } from "vitest";
import { correctFried, fryingOilGrams, lacksCookingWater, namesFrom } from "../../db/scripts/lib/indb.js";

const ingredient = (ingredient_name_org, amount, unit) => ({ ingredient_name_org, amount, unit });

describe("INDB conversion", () => {
  it("expands every spelling in a name", () => {
    expect(namesFrom("Potato parantha/paratha (Aloo ka parantha/paratha)")).toEqual(
      expect.arrayContaining(["potato paratha", "potato parantha", "aloo ka paratha"])
    );
  });

  it("counts frying fat in ml and cups, but not small amounts or milk", () => {
    expect(fryingOilGrams([ingredient("Fat", "480", "ml"), ingredient("Fat", "1", "tbsp")])).toBeCloseTo(441.6);
    expect(fryingOilGrams([ingredient("Oil", "2", "C")])).toBeCloseTo(441.6);
    expect(fryingOilGrams([ingredient("Full fat milk", "1", "C")])).toBe(0);
  });

  it("brings a samosa back to a realistic figure", () => {
    const fixed = correctFried({ servingGrams: 141, servingKcal: 814, servingFat: 80, pieces: 6, oilGrams: 441.6 });
    expect(Math.round(fixed.servingKcal)).toBe(243);
    expect(fixed.servingGrams).toBeCloseTo(77.5, 1);
  });

  it("notices a batter listed without water", () => {
    expect(lacksCookingWater([ingredient("Rice", "50", "g")])).toBe(true);
    expect(lacksCookingWater([ingredient("Rice", "100", "g"), ingredient("Water", "200", "ml")])).toBe(false);
  });
});
