import { Search } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';

export function Components() {
  return (
    <div className="space-y-8">
      {/* Buttons */}
      <div className="space-y-3">
        <p className="font-mono text-xs text-muted-foreground">
          buttons — hover &amp; focus (tab to a button to see the ring)
        </p>
        <div className="flex flex-wrap items-center gap-3">
          <Button variant="primary">Primary</Button>
          <Button variant="secondary">Secondary</Button>
          <Button variant="ghost">Ghost</Button>
          <Button variant="destructive">Destructive</Button>
          <Button variant="primary" disabled>
            Disabled
          </Button>
        </div>
      </div>

      {/* Inputs */}
      <div className="space-y-3">
        <p className="font-mono text-xs text-muted-foreground">
          inputs — default &amp; focus ring
        </p>
        <div className="grid max-w-md gap-4">
          <div className="space-y-2">
            <label
              htmlFor="sg-default"
              className="font-label text-xs uppercase tracking-[0.02em] text-muted-foreground"
            >
              Project name
            </label>
            <Input id="sg-default" placeholder="e.g. Apollo" />
          </div>
          <div className="space-y-2">
            <label
              htmlFor="sg-focus"
              className="font-label text-xs uppercase tracking-[0.02em] text-muted-foreground"
            >
              Search (autofocus)
            </label>
            <div className="relative">
              <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
              <Input
                id="sg-focus"
                autoFocus
                placeholder="Search…"
                className="pl-9"
              />
            </div>
          </div>
        </div>
      </div>

      {/* Card */}
      <div className="space-y-3">
        <p className="font-mono text-xs text-muted-foreground">card — hover for shadow</p>
        <Card className="max-w-sm">
          <CardHeader>
            <CardTitle>Apollo</CardTitle>
            <CardDescription>Mobile checkout revamp</CardDescription>
          </CardHeader>
          <CardContent className="text-sm text-muted-foreground">
            A card sits on a 1px border with no shadow at rest, lifting subtly on hover —
            the resting/elevated convention from DESIGN.md §6.
          </CardContent>
          <CardFooter className="gap-2">
            <Button size="sm" variant="primary">
              Open
            </Button>
            <Button size="sm" variant="secondary">
              Share
            </Button>
          </CardFooter>
        </Card>
      </div>
    </div>
  );
}
