interface PagePlaceholderProps {
  title: string;
  description?: string;
}

/** Temporary page body — heading only. Module content arrives in later steps. */
export function PagePlaceholder({ title, description }: PagePlaceholderProps) {
  return (
    <div className="mx-auto max-w-7xl px-6 py-8 lg:px-8">
      <h1 className="font-display text-3xl font-bold tracking-tight">{title}</h1>
      <p className="mt-1 text-muted-foreground">
        {description ?? 'This section is coming soon.'}
      </p>
      <div className="mt-8 flex min-h-[40vh] items-center justify-center rounded-lg border border-dashed border-border text-sm text-muted-foreground">
        {title} content will live here.
      </div>
    </div>
  );
}
