import Link from "next/link";

import { Button } from "@/components/ui/button";
import { Card, CardContent, CardTitle } from "@/components/ui/card";

export default function NotFound() {
  return (
    <main className="mx-auto flex min-h-screen max-w-2xl items-center px-5 py-10">
      <Card className="w-full">
        <CardTitle>Recording not found</CardTitle>
        <CardContent className="space-y-4 text-sm text-zinc-300">
          <p>The recording may have expired or the link is incorrect.</p>
          <Link href="/">
            <Button>Back to home</Button>
          </Link>
        </CardContent>
      </Card>
    </main>
  );
}
