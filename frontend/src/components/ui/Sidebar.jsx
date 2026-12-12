import { NavLink, useNavigate } from "react-router-dom";
import { logoutUser } from "../../api/authApi";
import { useUser } from "../../hooks/useUser";
import { useState } from "react";
import "../../styles/Main.css";

const LINKS = [
  ["/main", "Home"],
  ["/dietplan", "Diet Plans"],
  ["/workout", "Workouts"],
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
        <img
          src={`https://ui-avatars.com/api/?name=${encodeURIComponent(name)}&background=ffffff&color=000000&rounded=true&size=35&font-size=0.35`}
          alt=""
        />{" "}
        {name}
        <button type="button" className="main-default sign-out" onClick={signOut}>
          Sign out
        </button>
        {error && <span className="error-text">{error}</span>}
      </div>
    </nav>
  );
}

export default Sidebar;
