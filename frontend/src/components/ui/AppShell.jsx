import { useEffect, useRef, useState } from "react";
import { NavLink, Outlet, useLocation, useNavigate } from "react-router-dom";
import {
  BookOpen,
  ChartLine,
  ChevronUp,
  CookingPot,
  Dumbbell,
} from "lucide-react";
import { Ellipsis, House, LogOut, User, UtensilsCrossed } from "lucide-react";
import { logoutUser } from "../../api/authApi";
import { useAction } from "../../hooks/useAction";
import { useUser } from "../../hooks/useUser";
import { OfflineBanner } from "./errors";
import { Sheet } from "./Dialog";
import Button from "./Button";
import ThemeSwitch from "./ThemeSwitch";
import { toast } from "./toast";

const TODAY = ["/main", "Today", House];
const DIARY = ["/diary", "Diary", BookOpen];
const DIET = ["/dietplan", "Diet Plans", UtensilsCrossed, "Diet"];
const WORKOUTS = ["/workout", "Workouts", Dumbbell];
const PROGRESS = ["/progress", "Progress", ChartLine];
const KITCHEN = ["/kitchen", "Kitchen", CookingPot];
const PROFILE = ["/profile", "Profile", User];

const RAIL = [
  [null, [TODAY, DIARY]],
  ["Plan", [DIET, WORKOUTS]],
  ["You", [PROGRESS, KITCHEN]],
];
const TABS = [TODAY, DIARY, DIET, WORKOUTS];
const MORE = [PROGRESS, KITCHEN, PROFILE];

const NavItem = ({ item: [to, label, Icon, short], brief }) => (
  <NavLink to={to} className="nav-item">
    <Icon size={20} aria-hidden="true" />
    <span>{(brief && short) || label}</span>
  </NavLink>
);

function SignOut() {
  const navigate = useNavigate();
  const { run, pending, error } = useAction();

  useEffect(() => {
    if (error) toast.error(error);
  }, [error]);

  const signOut = () =>
    run(
      async () => {
        await logoutUser();
        navigate("/login");
      },
      { context: "Couldn't sign out" },
    );

  return (
    <Button
      variant="secondary"
      pending={pending}
      pendingLabel="Signing out"
      onClick={signOut}
    >
      <LogOut size={16} aria-hidden="true" /> Sign out
    </Button>
  );
}

// The name at the foot of the rail, opening Profile, Appearance and Sign out.
function AccountMenu() {
  const { name } = useUser();
  const [open, setOpen] = useState(false);
  const box = useRef(null);
  const trigger = useRef(null);
  const { pathname } = useLocation();

  useEffect(() => setOpen(false), [pathname]);

  useEffect(() => {
    if (!open) return undefined;
    const outside = (e) => !box.current.contains(e.target) && setOpen(false);
    const escape = (e) => {
      if (e.key !== "Escape") return;
      setOpen(false);
      trigger.current.focus();
    };
    document.addEventListener("pointerdown", outside);
    document.addEventListener("keydown", escape);
    return () => {
      document.removeEventListener("pointerdown", outside);
      document.removeEventListener("keydown", escape);
    };
  }, [open]);

  return (
    <div className="account" ref={box}>
      <button
        type="button"
        ref={trigger}
        className="account-button"
        aria-expanded={open}
        onClick={() => setOpen(!open)}
      >
        <span className="avatar" aria-hidden="true">
          {name.slice(0, 2)}
        </span>
        <span className="account-name">{name}</span>
        <ChevronUp size={16} aria-hidden="true" />
      </button>
      {/* After the button, so Tab goes into it; CSS places it above. */}
      {open && (
        <div className="account-menu">
          <NavItem item={PROFILE} />
          <p className="account-label">Appearance</p>
          <ThemeSwitch compact />
          <SignOut />
        </div>
      )}
    </div>
  );
}

// The frame of every signed-in page: a side rail on wide screens, a bottom tab bar on narrow ones.
export default function AppShell() {
  const [more, setMore] = useState(false);
  const { pathname } = useLocation();
  useEffect(() => setMore(false), [pathname]);
  const inMore = MORE.some(([to]) => pathname === to);

  return (
    <div className="shell">
      <a className="skip-link" href="#main">
        Skip to content
      </a>
      <div className="rail">
        <p className="brand">NutriFlow</p>
        <nav aria-label="Main">
          {RAIL.map(([group, items]) => (
            <div key={group ?? "top"}>
              {group && <p className="rail-group">{group}</p>}
              {items.map((item) => (
                <NavItem key={item[0]} item={item} />
              ))}
            </div>
          ))}
        </nav>
        <AccountMenu />
      </div>

      <div className="shell-body">
        <OfflineBanner />
        <main id="main" tabIndex={-1}>
          <Outlet />
        </main>
      </div>

      <nav className="tabbar" aria-label="Main">
        {TABS.map((item) => (
          <NavItem key={item[0]} item={item} brief />
        ))}
        <button
          type="button"
          className={inMore ? "nav-item active" : "nav-item"}
          onClick={() => setMore(true)}
        >
          <Ellipsis size={20} aria-hidden="true" />
          <span>More</span>
        </button>
      </nav>
      {more && (
        <Sheet title="More" onClose={() => setMore(false)}>
          <nav className="sheet-links" aria-label="More">
            {MORE.map((item) => (
              <NavItem key={item[0]} item={item} />
            ))}
          </nav>
          <ThemeSwitch />
          <SignOut />
        </Sheet>
      )}
    </div>
  );
}
