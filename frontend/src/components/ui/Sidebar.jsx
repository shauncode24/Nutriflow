import { NavLink, useNavigate } from "react-router-dom";
import { logoutUser } from "../../api/authApi";
import { useUser } from "../../hooks/useUser";
import { useState } from "react";
import ThemeSwitch from "./ThemeSwitch";
import "../../styles/Sidebar.css";

const LINKS = [
  ["/main", "Home"],
  ["/diary", "Diary"],
  ["/dietplan", "Diet Plans"],
  ["/workout", "Workouts"],
  ["/progress", "Progress"],
  ["/kitchen", "Kitchen"],
  ["/profile", "Profile"],
];

function Sidebar() {
  const navigate = useNavigate();
  const { name } = useUser();
  const [error, setError] = useState("");

  const signOut = async () => {
    try {
      await logoutUser();
      navigate("/login");
    } catch {
      setError("Could not sign out. Please try again.");
    }
  };

  return (
    <nav className="main-default sidebar">
      <div className="main-default branding">NutriFlow</div>

      <div className="main-default options-div">
        {LINKS.map(([to, label]) => (
          <NavLink key={to} to={to} className="main-default option nav-option">
            {label}
          </NavLink>
        ))}
      </div>

      <div className="main-default user-icon-div">
        <span className="avatar" aria-hidden="true">
          {name.slice(0, 2)}
        </span>
        {name}
        <ThemeSwitch />
        <button type="button" className="main-default sign-out" onClick={signOut}>
          Sign out
        </button>
        {error && <span className="error-text">{error}</span>}
      </div>
    </nav>
  );
}

export default Sidebar;
