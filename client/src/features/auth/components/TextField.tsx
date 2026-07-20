import { forwardRef } from 'react';
import { Input } from '@/components/ui/input';
import { cn } from '@/lib/utils';

interface TextFieldProps extends React.ComponentProps<'input'> {
  label: string;
  error?: string;
}

/**
 * Labeled input for the auth forms. Label in `label-md` (Geist, 12px, uppercase) 8px
 * above the field per DESIGN.md §7; error text below in the destructive color.
 */
export const TextField = forwardRef<HTMLInputElement, TextFieldProps>(
  ({ label, error, id, className, ...props }, ref) => {
    const fieldId = id ?? props.name;
    const errorId = fieldId ? `${fieldId}-error` : undefined;
    return (
      <div className="space-y-2">
        <label
          htmlFor={fieldId}
          className="block font-label text-[11px] uppercase tracking-[0.02em] text-muted-foreground"
        >
          {label}
        </label>
        <Input
          id={fieldId}
          ref={ref}
          aria-invalid={error ? true : undefined}
          aria-describedby={error ? errorId : undefined}
          className={cn(error && 'border-destructive focus-visible:border-destructive', className)}
          {...props}
        />
        {error ? (
          <p id={errorId} role="alert" className="text-xs text-destructive">
            {error}
          </p>
        ) : null}
      </div>
    );
  },
);
TextField.displayName = 'TextField';
