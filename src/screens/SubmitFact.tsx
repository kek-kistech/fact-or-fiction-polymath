import { useEffect, useState } from "react";
import { DISCIPLINES, type Discipline } from "../game/types";
import { FACTS } from "../data";
import { SUPPORT_EMAIL } from "../platform/config";
import { loadJson, saveJson } from "../platform/storage";
import { Button, Sheet } from "../components/ui";

const KEY = "polymath.submissions";

interface Submission {
  discipline: Discipline;
  statement: string;
  isFact: boolean;
  explanation: string;
  source: string;
  sentAt: number;
}

/** Returns a list of problems; empty means the submission is ready. */
export function checkSubmission(s: Omit<Submission, "sentAt">): string[] {
  const issues: string[] = [];
  const statement = s.statement.trim();
  if (statement.length < 15) issues.push("Make the statement a bit longer so players can judge it.");
  if (statement.length > 160) issues.push("Keep the statement under 160 characters.");
  if (statement.endsWith("?")) issues.push("Write it as a claim, not a question.");
  if (s.explanation.trim().length < 30) issues.push("Add a sentence or two explaining why it's true or false.");
  if (!/^https?:\/\/\S+\.\S+/.test(s.source.trim())) issues.push("Add a link to a reliable source so the fact can be checked.");
  const lower = statement.toLowerCase();
  if (lower && FACTS.some((f) => f.statement.toLowerCase() === lower)) issues.push("That card is already in the game.");
  return issues;
}

function emailBody(s: Omit<Submission, "sentAt">): string {
  return [
    "Hi! I'd like to suggest this card for Fact or Fiction: Polymath.",
    "",
    `Discipline: ${s.discipline}`,
    `Statement: ${s.statement.trim()}`,
    `Answer: ${s.isFact ? "Fact (true)" : "Fiction (false)"}`,
    `Explanation: ${s.explanation.trim()}`,
    `Source: ${s.source.trim()}`,
    "",
    "Credit me as (optional): ",
    "",
    "--- for the developer ---",
    JSON.stringify({ discipline: s.discipline, difficulty: 2, isFact: s.isFact, statement: s.statement.trim(), explanation: s.explanation.trim(), source: s.source.trim() }),
  ].join("\n");
}

export function SubmitFactSheet({ open, onClose, toast }: { open: boolean; onClose: () => void; toast: (m: string) => void }) {
  const [discipline, setDiscipline] = useState<Discipline>("Science");
  const [statement, setStatement] = useState("");
  const [isFact, setIsFact] = useState(true);
  const [explanation, setExplanation] = useState("");
  const [source, setSource] = useState("");
  const [issues, setIssues] = useState<string[]>([]);
  const [history, setHistory] = useState<Submission[]>([]);

  useEffect(() => {
    if (open) void loadJson<Submission[]>(KEY).then((h) => setHistory(Array.isArray(h) ? h : []));
  }, [open]);

  const send = async () => {
    const draft = { discipline, statement, isFact, explanation, source };
    const problems = checkSubmission(draft);
    setIssues(problems);
    if (problems.length) return;
    const subject = `Fact submission: ${discipline}`;
    window.location.href = `mailto:${SUPPORT_EMAIL}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(emailBody(draft))}`;
    const next = [{ ...draft, sentAt: Date.now() }, ...history].slice(0, 50);
    setHistory(next);
    await saveJson(KEY, next);
    setStatement("");
    setExplanation("");
    setSource("");
    toast("Opening your email app. Thanks for contributing!");
  };

  const field = "w-full rounded-xl border border-ash bg-obsidian p-3 text-[15px] text-parchment placeholder:text-ash focus:border-brass";
  const label = "mb-1.5 block text-[13px] font-medium text-parchment";

  return (
    <Sheet open={open} onClose={onClose} title="Submit a fact">
      <p className="mb-4 text-sm text-stone">
        Suggest a card for the game. The developer checks every submission against its source before adding it. Your email app opens with the details filled in, so just
        press send.
      </p>
      <div className="space-y-4">
        <div>
          <label htmlFor="sf-discipline" className={label}>
            Discipline
          </label>
          <select id="sf-discipline" className={field} value={discipline} onChange={(e) => setDiscipline(e.target.value as Discipline)}>
            {DISCIPLINES.map((d) => (
              <option key={d}>{d}</option>
            ))}
          </select>
        </div>
        <div>
          <label htmlFor="sf-statement" className={label}>
            Statement
          </label>
          <textarea id="sf-statement" rows={2} maxLength={160} className={field} placeholder="e.g. Honey found in ancient Egyptian tombs was still edible." value={statement} onChange={(e) => setStatement(e.target.value)} />
        </div>
        <fieldset>
          <legend className={label}>Answer</legend>
          <div className="grid grid-cols-2 gap-2.5">
            {[true, false].map((v) => (
              <button
                key={String(v)}
                type="button"
                aria-pressed={isFact === v}
                onClick={() => setIsFact(v)}
                className={`min-h-12 rounded-xl border text-sm font-semibold transition ${
                  isFact === v ? (v ? "border-emerald bg-emerald/20 text-parchment" : "border-terracotta bg-terracotta/20 text-parchment") : "border-ash bg-obsidian text-stone hover:text-parchment"
                }`}
              >
                {v ? "Fact (true)" : "Fiction (false)"}
              </button>
            ))}
          </div>
        </fieldset>
        <div>
          <label htmlFor="sf-explanation" className={label}>
            Explanation
          </label>
          <textarea id="sf-explanation" rows={3} maxLength={320} className={field} placeholder="Why is it true or false?" value={explanation} onChange={(e) => setExplanation(e.target.value)} />
        </div>
        <div>
          <label htmlFor="sf-source" className={label}>
            Source link
          </label>
          <input id="sf-source" type="url" inputMode="url" className={field} placeholder="https://…" value={source} onChange={(e) => setSource(e.target.value)} />
        </div>

        {issues.length > 0 && (
          <ul className="list-disc space-y-1 rounded-xl border border-terracotta/60 bg-terracotta/15 p-3 pl-7 text-sm text-parchment" role="alert">
            {issues.map((i) => (
              <li key={i}>{i}</li>
            ))}
          </ul>
        )}

        <Button className="w-full text-lg" onClick={send}>
          Send for review
        </Button>
      </div>

      {history.length > 0 && (
        <div className="mt-6">
          <h3 className="text-sm font-semibold text-parchment">Your submissions ({history.length})</h3>
          <ul className="mt-2 space-y-2">
            {history.slice(0, 10).map((h) => (
              <li key={h.sentAt} className="rounded-xl border border-ash/60 bg-obsidian p-3 text-sm">
                <p className="text-parchment">{h.statement}</p>
                <p className="mt-0.5 text-xs text-stone">
                  {h.discipline} · sent {new Date(h.sentAt).toLocaleDateString()}
                </p>
              </li>
            ))}
          </ul>
        </div>
      )}
    </Sheet>
  );
}
