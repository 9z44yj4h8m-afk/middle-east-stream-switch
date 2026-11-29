import { useState } from "react";
import { Download, Eye, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { extractHtml } from "@/lib/ai-studio";

export function AiDesignResult({ content }: { content: string }) {
  const [preview, setPreview] = useState(false);
  const html = extractHtml(content);
  if (!html) return null;
  function download() {
    if (!html) return;
    const url = URL.createObjectURL(new Blob([html], { type: "text/html;charset=utf-8" }));
    const a = document.createElement("a");
    a.href = url;
    a.download = "almoghani-design.html";
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }
  return (
    <div className="ai-design-result">
      <div className="flex flex-wrap gap-2">
        <Button variant="outline" onClick={() => setPreview(!preview)}>
          {preview ? <X /> : <Eye />}
          {preview ? "إغلاق المعاينة" : "معاينة التصميم"}
        </Button>
        <Button variant="outline" onClick={download}>
          <Download />
          تنزيل HTML
        </Button>
      </div>
      {preview && (
        <iframe
          title="معاينة التصميم"
          sandbox="allow-scripts"
          referrerPolicy="no-referrer"
          srcDoc={`<meta http-equiv="Content-Security-Policy" content="default-src 'none'; script-src 'unsafe-inline'; style-src 'unsafe-inline'; img-src data: blob: https:; font-src https:; connect-src 'none'; form-action 'none'; base-uri 'none'">${html}`}
        />
      )}
    </div>
  );
}
