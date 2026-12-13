import { useState } from "react";
import Sidebar from "../components/ui/Sidebar";
import CustomFoods from "../components/kitchen/CustomFoods";
import SavedMeals from "../components/kitchen/SavedMeals";
import Portions from "../components/kitchen/Portions";
import "../styles/Panels.css";

export default function Kitchen() {
  // Changing or deleting a food changes the saved meals that use it.
  const [version, setVersion] = useState(0);

  return (
    <div className="panel-page">
      <Sidebar />
      <main className="panels">
        <h1>My Kitchen</h1>
        <CustomFoods onChanged={() => setVersion((v) => v + 1)} />
        <SavedMeals version={version} />
        <Portions onChanged={() => setVersion((v) => v + 1)} />
      </main>
    </div>
  );
}
