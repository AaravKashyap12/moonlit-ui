"use client";

import { Field as BaseField } from "@base-ui/react/field";
import { cn } from "@/lib/utils";
import "./moonlit.css";
import "./field.css";

/**
 * Groups a label, a control, a hint and an error. Base UI wires the label,
 * `aria-describedby` and `aria-invalid`. The hint and the error share one
 * cell and crossfade: while there is an error it stands in for the hint, so
 * nothing below the field jumps as errors come and go. Order the children
 * label, control, hint, error.
 */
export function Field({ className, ...props }: Omit<React.ComponentProps<typeof BaseField.Root>, "className"> & { className?: string }) {
  return <BaseField.Root data-slot="moon-field" className={cn("group/field grid min-w-0 grid-cols-[minmax(0,1fr)] content-start gap-1.5", className)} {...props} />;
}

/** The field's label. `required` adds a quiet asterisk; `optional` adds “(optional)”. */
export function FieldLabel({
  className,
  required,
  optional,
  children,
  ...props
}: Omit<React.ComponentProps<typeof BaseField.Label>, "className"> & { className?: string; required?: boolean; optional?: boolean }) {
  return (
    <BaseField.Label
      data-slot="moon-field-label"
      className={cn("flex items-center gap-1 text-sm font-medium text-foreground data-disabled:opacity-50", className)}
      {...props}
    >
      {children}
      {required && (
        <span aria-hidden className="text-muted-foreground">
          *
        </span>
      )}
      {optional && <span className="font-normal text-muted-foreground">(optional)</span>}
    </BaseField.Label>
  );
}

/** The hint under the control. Fades out while an error stands in its place. */
export function FieldDescription({ className, ...props }: Omit<React.ComponentProps<typeof BaseField.Description>, "className"> & { className?: string }) {
  return (
    <BaseField.Description
      data-slot="moon-field-description"
      className={cn("text-[13px]/[18px] text-muted-foreground", className)}
      {...props}
    />
  );
}

/**
 * The error note under the rule, in place of the hint. Shows the browser or
 * `validate` message when it has no children. Write what happened and what
 * to do: “Add the domain, like studio.com.”
 */
export function FieldError({ className, ...props }: Omit<React.ComponentProps<typeof BaseField.Error>, "className"> & { className?: string }) {
  return <BaseField.Error data-slot="moon-field-error" className={cn("moon-proof-note text-[13px]/[18px] font-medium text-(--moon-destructive-text)", className)} {...props} />;
}
