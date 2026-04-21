import { Terminal, UploadCloud } from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardDescription, CardTitle } from "@/components/ui/card";

const installCommand = "cargo install --path ./cli --locked";

export default function DownloadCLI() {
  return (
    <Card className="bg-[#0f1828]">
      <CardTitle className="flex items-center gap-2 text-xl">
        <Terminal className="h-5 w-5 text-blue-300" />
        Install CLI
      </CardTitle>
      <CardDescription className="mt-2 max-w-xl">
        Build and install the `tr` binary locally, then run one command to record and upload terminal demos.
      </CardDescription>
      <CardContent className="space-y-4">
        <Badge>One command workflow</Badge>
        <pre className="overflow-x-auto rounded-md border border-[#27354b] bg-[#0d1117] p-4 text-sm text-blue-100">
          <code>{installCommand}</code>
        </pre>
        <div className="rounded-md border border-[#27354b] bg-[#0d1117] p-4 text-sm text-zinc-300">
          <p className="flex items-center gap-2 font-medium text-zinc-200">
            <UploadCloud className="h-4 w-4 text-blue-300" />
            Record and upload
          </p>
          <p className="mt-2 font-mono text-blue-100">tr record --title "release demo"</p>
          <p className="mt-2 text-xs text-zinc-400">
            The CLI captures an asciinema cast and then renders GIF + MP4 when local tools are installed.
          </p>
        </div>
      </CardContent>
    </Card>
  );
}
