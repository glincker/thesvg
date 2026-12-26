"use client";

import { useEffect, useState } from "react";
import { UiGlyph } from "@/components/ui-glyph";
import { Input } from "@/components/ui/input";
import { useT } from "@/i18n/use-t";
import { cn } from "@/lib/utils";

const MAX_CUSTOM_LENGTH = 40;
const LIST_ID = "category-options";
const optionId = (index: number): string => `${LIST_ID}-${index}`;

export function CategoryPicker({
  available,
  selected,
  onChange,
}: Readonly<{ available: string[]; selected: string[]; onChange: (next: string[]) => void }>) {
  const { t } = useT();
  const [query, setQuery] = useState("");
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(0);

  // Commas and slashes would split one custom category into several during issue triage.
  const wanted = query.replace(/[,/]/g, " ").replace(/\s+/g, " ").trim();
  const needle = wanted.toLowerCase();
  const known = [...new Set([...available, ...selected])];
  const matches = known.filter((c) => c.toLowerCase().includes(needle)).map((value) => ({ value, isNew: false }));
  const exact = known.some((c) => c.toLowerCase() === needle);
  const options = wanted && !exact ? [...matches, { value: wanted, isNew: true }] : matches;
  const current = Math.min(active, Math.max(options.length - 1, 0));

  useEffect(() => {
    if (open) document.getElementById(optionId(current))?.scrollIntoView({ block: "nearest" });
  }, [open, current]);

  function toggle(value: string) {
    onChange(selected.includes(value) ? selected.filter((c) => c !== value) : [...selected, value]);
    setQuery("");
    setActive(0);
  }

  function onKeyDown(e: React.KeyboardEvent<HTMLInputElement>) {
    if (e.key === "ArrowDown" || e.key === "ArrowUp") {
      e.preventDefault();
      if (!open) {
        setOpen(true);
        return;
      }
      const step = e.key === "ArrowDown" ? 1 : -1;
      setActive((current + step + options.length) % Math.max(options.length, 1));
    } else if (e.key === "Enter") {
      e.preventDefault();
      if (open && options[current]) toggle(options[current].value);
    } else if (e.key === "Escape") {
      e.preventDefault();
      if (open) setOpen(false);
      else setQuery("");
    } else if (e.key === "Backspace" && !query && selected.length) {
      onChange(selected.slice(0, -1));
    }
  }

  return (
    <div className="space-y-2">
      <label htmlFor="category-search" className="text-xs font-medium text-muted-foreground">
        {t("pages.submit.form.categories.label", { defaultValue: "Categories" })}
      </label>

      {selected.length > 0 && (
        <ul className="flex flex-wrap gap-1.5">
          {selected.map((cat) => (
            <li key={cat}>
              <button
                type="button"
                onClick={() => onChange(selected.filter((c) => c !== cat))}
                aria-label={t("pages.submit.form.categories.remove", { defaultValue: "Remove {{name}}", name: cat })}
                className="inline-flex min-h-8 items-center gap-1.5 rounded-full border border-orange-500/40 bg-orange-500/10 px-3 text-xs font-medium text-orange-700 outline-none transition-colors hover:bg-orange-500/20 focus-visible:ring-3 focus-visible:ring-ring/50 dark:text-orange-300"
              >
                {cat}
                <UiGlyph name="x" className="size-3 text-current" />
              </button>
            </li>
          ))}
        </ul>
      )}

      <div className="relative">
        <UiGlyph name="search" className="pointer-events-none absolute top-1/2 start-2.5 size-4 -translate-y-1/2 text-muted-foreground" />
        <Input
          id="category-search"
          role="combobox"
          aria-expanded={open}
          aria-controls={LIST_ID}
          aria-autocomplete="list"
          aria-activedescendant={open && options.length ? optionId(current) : undefined}
          autoComplete="off"
          maxLength={MAX_CUSTOM_LENGTH}
          value={query}
          placeholder={t("pages.submit.form.categories.search", { defaultValue: "Search or add a category" })}
          className="ps-8"
          onChange={(e) => {
            setQuery(e.target.value);
            setActive(0);
            setOpen(true);
          }}
          onClick={() => setOpen(true)}
          onBlur={() => setOpen(false)}
          onKeyDown={onKeyDown}
        />
        <ul
          id={LIST_ID}
          role="listbox"
          aria-multiselectable="true"
          aria-label={t("pages.submit.form.categories.label", { defaultValue: "Categories" })}
          // Keeps focus in the input so a click on an option or the scrollbar does not close the list.
          onMouseDown={(e) => e.preventDefault()}
          className={cn(
            "absolute inset-x-0 top-full z-20 mt-1 max-h-56 overflow-y-auto rounded-lg border border-border bg-popover p-1 text-popover-foreground shadow-lg",
            !(open && options.length) && "hidden",
          )}
        >
          {options.map((option, index) => (
            <li
              key={`${option.isNew ? "new:" : ""}${option.value}`}
              id={optionId(index)}
              role="option"
              aria-selected={selected.includes(option.value)}
              onClick={() => toggle(option.value)}
              onMouseMove={() => setActive(index)}
              className={cn("flex min-h-9 cursor-pointer items-center justify-between gap-2 rounded-md px-2.5 text-sm", index === current && "bg-accent text-accent-foreground")}
            >
              <span className="min-w-0 truncate">
                {option.isNew
                  ? t("pages.submit.form.categories.addCustom", { defaultValue: "Add \"{{name}}\" as a new category", name: option.value })
                  : option.value}
              </span>
              {selected.includes(option.value) && <UiGlyph name="check" className="size-4" />}
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}
