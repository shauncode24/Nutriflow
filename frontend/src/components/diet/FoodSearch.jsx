import { useEffect, useId, useState } from "react";
import { SearchSpinner } from "../ui/loading";
import { searchFoods } from "../../api/foodApi";

// A search box with suggestions. Enter picks the highlighted one, or else submits the form.
export default function FoodSearch({ value, picked, onType, onPick }) {
  const [results, setResults] = useState([]);
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(-1);
  const [status, setStatus] = useState("");
  const [attempt, setAttempt] = useState(0);
  const listId = useId();

  useEffect(() => {
    setActive(-1);
    setStatus("");
    if (picked || value.trim().length < 2) {
      setResults([]);
      return undefined;
    }
    const controller = new AbortController();
    const timer = setTimeout(() => {
      setStatus("searching");
      searchFoods(value.slice(0, 80), controller.signal)
        .then((found) => {
          setResults(found);
          setStatus("");
        })
        .catch(() => {
          if (!controller.signal.aborted) setStatus("failed");
        });
    }, 250);
    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [value, picked, attempt]);

  const pick = (food) => {
    setOpen(false);
    onPick(food);
  };

  const onKeyDown = (e) => {
    if (e.key === "Escape") return setOpen(false);
    if (!open || results.length === 0) return;
    if (e.key === "ArrowDown" || e.key === "ArrowUp") {
      e.preventDefault();
      const step = e.key === "ArrowDown" ? 1 : -1;
      setActive((i) => Math.max(-1, Math.min(results.length - 1, i + step)));
    } else if (e.key === "Enter" && results[active]) {
      e.preventDefault();
      pick(results[active]);
    }
  };

  return (
    <div className="food-search">
      <input
        type="text"
        className="search-foods"
        placeholder="Search for foods…"
        aria-label="Food"
        role="combobox"
        aria-autocomplete="list"
        aria-expanded={open && results.length > 0}
        aria-controls={listId}
        aria-activedescendant={open && results[active] ? `${listId}-${active}` : undefined}
        autoComplete="off"
        maxLength={80}
        value={value}
        onChange={(e) => {
          setOpen(true);
          onType(e.target.value);
        }}
        onKeyDown={onKeyDown}
        onBlur={() => setOpen(false)}
      />
      <SearchSpinner active={status === "searching"} />
      {status === "failed" && (
        <p className="field-error" role="alert">
          Couldn&apos;t load.{" "}
          <button type="button" className="link-button" onClick={() => setAttempt((n) => n + 1)}>
            Try again
          </button>
        </p>
      )}
      {open && results.length > 0 && (
        <ul className="suggestions" role="listbox" id={listId}>
          {results.map((food, i) => (
            <li
              key={food.id}
              id={`${listId}-${i}`}
              role="option"
              aria-selected={i === active}
              // Keeps the input focused, so the list is still there for the click.
              onMouseDown={(e) => e.preventDefault()}
              onClick={() => pick(food)}
            >
              {food.name}
              {food.isCustom && <span className="mine-tag">Mine</span>}
              {food.isEstimated && <span className="estimated-tag">Estimated</span>}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
