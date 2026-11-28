import { FileText, ImagePlus, LoaderCircle, Plus, X } from "lucide-react";
import { useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  AI_ATTACHMENT_ACCEPT,
  AI_ATTACHMENT_MAX_COUNT,
  AiAttachmentsSchema,
  readAiAttachment,
  type AiAttachment,
} from "@/lib/ai-attachments";

export function AiAttachmentPicker({
  attachments,
  onChange,
  onError,
  disabled = false,
  onBusyChange,
}: {
  attachments: AiAttachment[];
  onChange: (files: AiAttachment[]) => void;
  onError: (message: string) => void;
  disabled?: boolean;
  onBusyChange: (busy: boolean) => void;
}) {
  const filesRef = useRef<HTMLInputElement>(null);
  const photosRef = useRef<HTMLInputElement>(null);
  const [reading, setReading] = useState(false);

  async function selectFiles(input: HTMLInputElement) {
    const files = Array.from(input.files ?? []);
    input.value = "";
    if (!files.length) return;
    if (files.length + attachments.length > AI_ATTACHMENT_MAX_COUNT) {
      onError("يمكن إرفاق 3 ملفات في الرسالة الواحدة.");
      return;
    }
    setReading(true);
    onBusyChange(true);
    onError("");
    try {
      const added = await Promise.all(files.map(readAiAttachment));
      const parsed = AiAttachmentsSchema.safeParse([...attachments, ...added]);
      if (!parsed.success)
        throw new Error(parsed.error.issues[0]?.message ?? "تعذّر إرفاق الملفات.");
      onChange(parsed.data);
    } catch (error) {
      onError(error instanceof Error ? error.message : "تعذّر إرفاق الملف.");
    } finally {
      setReading(false);
      onBusyChange(false);
    }
  }

  return (
    <>
      <input
        ref={filesRef}
        type="file"
        multiple
        accept={AI_ATTACHMENT_ACCEPT}
        className="hidden"
        aria-label="اختيار ملف"
        onChange={(event) => void selectFiles(event.currentTarget)}
      />
      <input
        ref={photosRef}
        type="file"
        multiple
        accept="image/jpeg,image/png,image/webp"
        className="hidden"
        aria-label="اختيار صور"
        onChange={(event) => void selectFiles(event.currentTarget)}
      />
      <DropdownMenu dir="rtl">
        <DropdownMenuTrigger asChild>
          <Button
            type="button"
            variant="ghost"
            size="icon"
            disabled={disabled || reading}
            aria-label="إرفاق ملف أو صور"
            title="إرفاق ملف أو صور"
            className="shrink-0"
          >
            {reading ? <LoaderCircle className="animate-spin" /> : <Plus />}
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent side="top" align="start">
          <DropdownMenuItem onSelect={() => filesRef.current?.click()}>
            <FileText />
            إرفاق ملف
          </DropdownMenuItem>
          <DropdownMenuItem onSelect={() => photosRef.current?.click()}>
            <ImagePlus />
            صور
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
    </>
  );
}

export function AiAttachmentPreview({
  attachments,
  onRemove,
}: {
  attachments: AiAttachment[];
  onRemove?: (index: number) => void;
}) {
  if (!attachments.length) return null;
  return (
    <div className="mx-auto flex w-full max-w-[780px] flex-wrap gap-2 py-2" aria-label="المرفقات">
      {attachments.map((file, index) => (
        <div
          key={`${file.name}-${index}`}
          className="flex min-w-0 max-w-full items-center gap-2 rounded-md border border-border bg-surface px-2 py-1 text-sm text-foreground"
        >
          {file.mediaType.startsWith("image/") ? (
            <img
              src={file.data}
              alt={file.name}
              className="h-10 w-10 shrink-0 rounded object-cover"
            />
          ) : (
            <FileText className="h-5 w-5 shrink-0" />
          )}
          <span className="max-w-40 truncate" title={file.name}>
            {file.name}
          </span>
          {onRemove && (
            <Button
              type="button"
              variant="ghost"
              size="icon-sm"
              aria-label={`إزالة ${file.name}`}
              onClick={() => onRemove(index)}
            >
              <X />
            </Button>
          )}
        </div>
      ))}
    </div>
  );
}
