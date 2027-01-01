const inputClass =
  "min-h-12 w-full rounded-xl border-[1.5px] border-line bg-white px-3.5 text-base outline-none focus:border-brand focus:ring-2 focus:ring-brand/30";

type Common = { label: string; name: string; errors?: string[]; hint?: string };

function Wrapper({
  label,
  name,
  errors,
  hint,
  children,
}: Common & { children: React.ReactNode }) {
  const id = `field-${name}`;
  const error = errors?.[0];
  return (
    <div className="flex flex-col gap-1.5">
      <label htmlFor={id} className="text-sm font-semibold">
        {label}
      </label>
      {children}
      {hint && !error ? (
        <p id={`${id}-hint`} className="text-sm text-muted">
          {hint}
        </p>
      ) : null}
      {error ? (
        <p id={`${id}-error`} role="alert" className="text-sm text-danger">
          {error}
        </p>
      ) : null}
    </div>
  );
}

const describedBy = (name: string, errors?: string[], hint?: string) =>
  errors?.[0] ? `field-${name}-error` : hint ? `field-${name}-hint` : undefined;

export function TextField(
  props: Common & {
    type?: "text" | "number" | "date";
    defaultValue?: string;
    required?: boolean;
    suggestions?: string[];
    inputMode?: "text" | "numeric" | "decimal";
    step?: string;
    min?: string;
  },
) {
  const {
    label,
    name,
    errors,
    hint,
    type = "text",
    defaultValue,
    required,
    suggestions,
    inputMode,
    step,
    min,
  } = props;
  const listId = suggestions ? `list-${name}` : undefined;
  return (
    <Wrapper label={label} name={name} errors={errors} hint={hint}>
      <input
        id={`field-${name}`}
        name={name}
        type={type}
        defaultValue={defaultValue}
        required={required}
        list={listId}
        inputMode={inputMode}
        step={step}
        min={min}
        aria-invalid={errors?.[0] ? true : undefined}
        aria-describedby={describedBy(name, errors, hint)}
        className={inputClass}
      />
      {suggestions ? (
        <datalist id={listId}>
          {suggestions.map((s) => (
            <option key={s} value={s} />
          ))}
        </datalist>
      ) : null}
    </Wrapper>
  );
}

export function TextAreaField(props: Common & { defaultValue?: string; rows?: number }) {
  const { label, name, errors, hint, defaultValue, rows = 4 } = props;
  return (
    <Wrapper label={label} name={name} errors={errors} hint={hint}>
      <textarea
        id={`field-${name}`}
        name={name}
        rows={rows}
        defaultValue={defaultValue}
        aria-invalid={errors?.[0] ? true : undefined}
        aria-describedby={describedBy(name, errors, hint)}
        className={`${inputClass} py-3`}
      />
    </Wrapper>
  );
}

export function SelectField(
  props: Common & {
    defaultValue?: string;
    options: { value: string; label: string }[];
    placeholder?: string;
  },
) {
  const { label, name, errors, hint, defaultValue, options, placeholder } = props;
  return (
    <Wrapper label={label} name={name} errors={errors} hint={hint}>
      <select
        id={`field-${name}`}
        name={name}
        defaultValue={defaultValue ?? ""}
        aria-invalid={errors?.[0] ? true : undefined}
        aria-describedby={describedBy(name, errors, hint)}
        className={inputClass}
      >
        {placeholder ? <option value="">{placeholder}</option> : null}
        {options.map((o) => (
          <option key={o.value} value={o.value}>
            {o.label}
          </option>
        ))}
      </select>
    </Wrapper>
  );
}
