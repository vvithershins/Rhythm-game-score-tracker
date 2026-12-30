import { useEffect, useId, useRef, useState, type Ref } from 'react';
import { cn } from '@/lib/utils';

const ADD_NEW = '__add_new__';

interface Shared {
  value: string;
  onChange: (value: string) => void;
  options: string[];
  name: string;
  placeholder?: string;
  inputRef?: Ref<HTMLInputElement & HTMLButtonElement>;
  // Supplied by FormControl
  id?: string;
  'aria-describedby'?: string;
  'aria-invalid'?: boolean | 'true' | 'false';
}

/** Free text until values exist, then a dropdown of past values with an add-new choice. */
export function OptionField({
  value,
  onChange,
  onPick,
  options,
  name,
  placeholder,
  inputRef,
  disabled,
  addLabel,
  ...aria
}: Shared & { onPick?: (value: string) => void; disabled?: boolean; addLabel: string }) {
  const [adding, setAdding] = useState(false);
  const box = useRef<HTMLDivElement>(null);
  const text = !disabled && (adding || options.length === 0 || (value !== '' && !options.includes(value)));

  useEffect(() => {
    if (!adding) return;
    // Wait for the closing dropdown to finish restoring focus.
    const timer = setTimeout(() => box.current?.querySelector('input')?.focus(), 60);
    return () => clearTimeout(timer);
  }, [adding]);

  if (text) {
    return (
      <div ref={box}>
        <input
          {...aria}
          ref={inputRef}
          className="field"
          value={value}
          placeholder={placeholder}
          autoComplete="off"
          onChange={(e) => onChange(e.target.value)}
          data-testid={`input-${name}`}
        />
        {options.length > 0 && (
          <button
            type="button"
            className="mt-1 min-h-8 cursor-pointer text-sm font-medium text-primary underline underline-offset-4"
            onClick={() => {
              setAdding(false);
              onChange('');
            }}
            data-testid={`button-list-${name}`}
          >
            Choose a previous one
          </button>
        )}
      </div>
    );
  }

  // A native select: the Radix one crashed when "add new" swapped it for a text input.
  return (
    <select
      {...aria}
      ref={inputRef as Ref<HTMLSelectElement> | undefined}
      className="field cursor-pointer disabled:cursor-not-allowed disabled:opacity-60"
      value={value}
      disabled={disabled}
      onChange={(e) => {
        const next = e.target.value;
        if (next === ADD_NEW) {
          setAdding(true);
          onChange('');
        } else (onPick ?? onChange)(next);
      }}
      data-testid={`select-${name}`}
    >
      <option value="" disabled>
        {placeholder}
      </option>
      {options.map((o) => (
        <option key={o} value={o}>
          {o}
        </option>
      ))}
      <option value={ADD_NEW}>{addLabel}</option>
    </select>
  );
}

/** Text input that offers earlier values while typing. */
export function SuggestField({ value, onChange, options, name, placeholder, inputRef, ...aria }: Shared) {
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(-1);
  const listId = useId();
  const query = value.trim().toLowerCase();
  const matches = options.filter((o) => o.toLowerCase().includes(query) && o !== value).slice(0, 7);
  const shown = open && matches.length > 0;

  const pick = (option: string) => {
    onChange(option);
    setOpen(false);
    setActive(-1);
  };

  return (
    <div className="relative">
      <input
        {...aria}
        ref={inputRef}
        role="combobox"
        aria-expanded={shown}
        aria-controls={listId}
        aria-autocomplete="list"
        aria-activedescendant={shown && active >= 0 ? `${listId}-${active}` : undefined}
        className="field"
        autoComplete="off"
        value={value}
        placeholder={placeholder}
        data-testid={`input-${name}`}
        onFocus={() => setOpen(true)}
        onBlur={() => setOpen(false)}
        onChange={(e) => {
          onChange(e.target.value);
          setOpen(true);
          setActive(-1);
        }}
        onKeyDown={(e) => {
          if (e.key === 'Escape') setOpen(false);
          if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
            e.preventDefault();
            setOpen(true);
            if (matches.length) {
              const step = e.key === 'ArrowDown' ? 1 : -1;
              setActive((a) => (a < 0 && step < 0 ? matches.length - 1 : (a + step + matches.length) % matches.length));
            }
          }
          if (e.key === 'Enter' && shown && active >= 0) {
            e.preventDefault();
            pick(matches[active]);
          }
        }}
      />
      {shown && (
        <ul
          id={listId}
          role="listbox"
          aria-label="Previously logged"
          className="absolute inset-x-0 top-full z-20 mt-1 max-h-72 overflow-y-auto rounded-lg border-2 border-foreground bg-popover p-1"
        >
          {matches.map((o, i) => (
            <li
              key={o}
              id={`${listId}-${i}`}
              role="option"
              aria-selected={i === active}
              data-testid={`option-${name}-${i}`}
              className={cn('cursor-pointer break-words rounded px-3 py-2.5 hover:bg-accent', i === active && 'bg-accent')}
              // mousedown runs before the input loses focus
              onMouseDown={(e) => {
                e.preventDefault();
                pick(o);
              }}
            >
              {o}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
