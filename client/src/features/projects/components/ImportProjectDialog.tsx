import { useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { FileUp, Loader2 } from 'lucide-react';
import type { Project } from '@productos/shared';
import { Dialog } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { apiClient } from '@/lib/api-client';
import { getApiErrorMessage } from '@/lib/api-error';
import { useToast } from '@/components/ui/toast';
import { projectKeys } from '../api/useProjects';

const MAX_SIZE = 100_000;

/**
 * Import a project from a project.md / design.md brief: the title, description,
 * "## Features" bullets and "## Todos" checkboxes become real rows, and the whole
 * markdown is kept as the project brief (round-trips via Export .md).
 */
export function ImportProjectDialog({ open, onClose }: { open: boolean; onClose: () => void }) {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const toast = useToast();
  const fileRef = useRef<HTMLInputElement>(null);
  const [fileName, setFileName] = useState('');
  const [markdown, setMarkdown] = useState('');
  const [name, setName] = useState('');
  const [readError, setReadError] = useState('');

  const importProject = useMutation({
    mutationFn: async () => {
      const { data } = await apiClient.post<Project>('/projects/import', {
        markdown,
        name: name.trim() || undefined,
      });
      return data;
    },
    onSuccess: (project) => {
      queryClient.invalidateQueries({ queryKey: projectKeys.all });
      toast.success('Project imported', project.name);
      close();
      navigate(`/projects/${project.id}`);
    },
    onError: (err) => toast.error('Couldn’t import project', getApiErrorMessage(err)),
  });

  const close = () => {
    setFileName('');
    setMarkdown('');
    setName('');
    setReadError('');
    onClose();
  };

  const onFile = (file: File | undefined) => {
    if (!file) return;
    if (file.size > MAX_SIZE) {
      setReadError('File is too large (max ~100 KB).');
      return;
    }
    setReadError('');
    setFileName(file.name);
    const reader = new FileReader();
    reader.onload = () => setMarkdown(String(reader.result ?? ''));
    reader.onerror = () => setReadError('Couldn’t read that file.');
    reader.readAsText(file);
  };

  return (
    <Dialog
      open={open}
      onClose={close}
      title="Import project from .md"
      description="Upload a project.md / design.md brief — its title, description, ## Features bullets and ## Todos checkboxes become the project."
      footer={
        <>
          <Button type="button" variant="secondary" size="sm" onClick={close}>
            Cancel
          </Button>
          <Button
            size="sm"
            disabled={!markdown.trim() || importProject.isPending}
            onClick={() => importProject.mutate()}
          >
            {importProject.isPending && <Loader2 className="animate-spin" />}
            {importProject.isPending ? 'Importing…' : 'Import project'}
          </Button>
        </>
      }
    >
      <div className="space-y-4">
        <input
          ref={fileRef}
          type="file"
          accept=".md,.markdown,.txt,text/markdown,text/plain"
          className="sr-only"
          onChange={(e) => onFile(e.target.files?.[0])}
        />
        <button
          type="button"
          onClick={() => fileRef.current?.click()}
          className="flex w-full flex-col items-center gap-2 rounded-lg border border-dashed border-border px-4 py-8 text-sm text-muted-foreground transition-colors hover:border-ring hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
        >
          <FileUp className="size-6" aria-hidden />
          {fileName ? (
            <span className="font-medium text-foreground">{fileName}</span>
          ) : (
            <span>Click to choose a .md file</span>
          )}
        </button>
        {readError && (
          <p role="alert" className="text-xs text-destructive">
            {readError}
          </p>
        )}

        <label className="block">
          <span className="mb-1.5 block font-label text-[11px] font-medium uppercase tracking-[0.02em] text-muted-foreground">
            Project name (optional — overrides the # title)
          </span>
          <Input value={name} onChange={(e) => setName(e.target.value)} placeholder="Parsed from the markdown" />
        </label>

        <label className="block">
          <span className="mb-1.5 block font-label text-[11px] font-medium uppercase tracking-[0.02em] text-muted-foreground">
            Or paste markdown
          </span>
          <textarea
            value={markdown}
            onChange={(e) => setMarkdown(e.target.value)}
            rows={6}
            placeholder={'# My product\n\nOne-paragraph summary…\n\n## Features\n- **Login** — email + password\n\n## Todos\n- [ ] Set up CI'}
            className="flex w-full rounded border border-input bg-transparent px-3 py-2 font-mono text-xs text-foreground transition-[border-color,box-shadow] placeholder:text-muted-foreground focus-visible:border-ring focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[color-mix(in_srgb,var(--ring)_30%,transparent)]"
          />
        </label>
      </div>
    </Dialog>
  );
}
