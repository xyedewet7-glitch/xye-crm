import { MessageSquareText } from "lucide-react";
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card";

/**
 * Placeholder for missed-call text-back stats. There is no texts table yet,
 * so this deliberately shows no numbers rather than invented ones. Swap the
 * body for real counts (texts sent, replies, reply rate) once the Twilio
 * flow writes to the database.
 */
export function TextBackCard() {
  const rows = ["Texts sent", "Replies", "Reply rate"];

  return (
    <Card className="flex h-full flex-col">
      <CardHeader>
        <CardTitle>Missed-call text-back</CardTitle>
        <span className="rounded-full bg-ink-100 px-2 py-0.5 text-[11px] font-medium text-ink-500 dark:bg-ink-800 dark:text-ink-300">
          Not connected
        </span>
      </CardHeader>
      <CardContent className="flex flex-1 flex-col">
        <ul className="space-y-3">
          {rows.map((label) => (
            <li key={label} className="flex items-center justify-between text-sm">
              <span className="text-ink-500 dark:text-ink-400">{label}</span>
              <span className="figures font-medium text-ink-300 dark:text-ink-600">—</span>
            </li>
          ))}
        </ul>
        <div className="mt-auto flex items-start gap-2.5 rounded-lg bg-ink-50 p-3 text-xs text-ink-500 dark:bg-ink-800/60 dark:text-ink-400">
          <MessageSquareText className="mt-0.5 h-4 w-4 shrink-0" />
          <p>
            Once text-back is set up for this account, every missed call, text and reply
            will be counted here.
          </p>
        </div>
      </CardContent>
    </Card>
  );
}
