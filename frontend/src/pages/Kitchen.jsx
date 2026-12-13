import { useState } from "react";
import CustomFoods from "../components/kitchen/CustomFoods";
import SavedMeals from "../components/kitchen/SavedMeals";
import Portions from "../components/kitchen/Portions";
import PageHeader from "../components/ui/PageHeader";

export default function Kitchen() {
  // Changing or deleting a food changes the saved meals that use it.
  const [version, setVersion] = useState(0);

  return (
    <div className="stack">
      <PageHeader title="My kitchen" context="Your own foods, saved meals and serving sizes." />
      <CustomFoods onChanged={() => setVersion((v) => v + 1)} />
      <SavedMeals version={version} />
      <Portions onChanged={() => setVersion((v) => v + 1)} />
    </div>
  );
}
