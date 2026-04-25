"use client";

import {
  ArrowRightIcon,
  BookOpenCheckIcon,
  BriefcaseBusinessIcon,
  ShieldCheckIcon,
  SparklesIcon,
  ScaleIcon,
} from "lucide-react";

import { useAuth } from "../app/context/AuthContext";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Separator } from "@/components/ui/separator";
import { StatusBadge } from "@/components/premium";

export default function SignInView() {
  const { signIn } = useAuth();

  return (
    <main className="premium-shell flex min-h-screen items-center justify-center px-6 py-10 text-foreground">
      <div className="grid w-full max-w-6xl gap-6 lg:grid-cols-[1.05fr_0.95fr]">
        <section className="flex flex-col justify-between rounded-lg border bg-card p-8 shadow-sm lg:min-h-[620px]">
          <div>
            <div className="mb-8 flex items-center gap-3">
              <div className="flex size-11 items-center justify-center rounded-lg bg-primary text-primary-foreground">
                <BookOpenCheckIcon className="size-5" />
              </div>
              <div>
                <p className="text-xl font-semibold tracking-tight">Livebook</p>
                <p className="text-sm text-muted-foreground">Siemens Legal Operations</p>
              </div>
            </div>

            <StatusBadge tone="accent">Living playbook engine</StatusBadge>
            <h1 className="mt-5 max-w-xl text-4xl font-semibold tracking-tight text-foreground lg:text-5xl">
              Legal guidance that stays current, cited, and controlled.
            </h1>
            <p className="mt-5 max-w-2xl text-base leading-7 text-muted-foreground">
              Ask playbook questions in plain language, review clause intelligence, and keep
              negotiation knowledge under lawyer approval.
            </p>
          </div>

          <div className="mt-10 grid gap-3 sm:grid-cols-3">
            <div className="rounded-lg border bg-muted/40 p-4">
              <SparklesIcon className="mb-3 size-4 text-siemens" />
              <p className="text-sm font-semibold">Talk</p>
              <p className="mt-1 text-xs leading-5 text-muted-foreground">Plain answers with clause citations.</p>
            </div>
            <div className="rounded-lg border bg-muted/40 p-4">
              <ShieldCheckIcon className="mb-3 size-4 text-siemens" />
              <p className="text-sm font-semibold">Control</p>
              <p className="mt-1 text-xs leading-5 text-muted-foreground">No playbook change without approval.</p>
            </div>
            <div className="rounded-lg border bg-muted/40 p-4">
              <ScaleIcon className="mb-3 size-4 text-siemens" />
              <p className="text-sm font-semibold">Evolve</p>
              <p className="mt-1 text-xs leading-5 text-muted-foreground">Patterns become reviewed suggestions.</p>
            </div>
          </div>
        </section>

        <Card className="w-full max-w-xl self-center border-border/80 shadow-sm">
          <CardHeader>
            <CardTitle className="text-2xl">Choose workspace</CardTitle>
            <CardDescription>Select how you want to use Livebook.</CardDescription>
          </CardHeader>
          <CardContent className="flex flex-col gap-3">
            <Button
              type="button"
              variant="outline"
              className="h-auto min-w-0 justify-start gap-4 p-5 text-left"
              onClick={() => signIn("business")}
            >
              <span className="flex size-11 shrink-0 items-center justify-center rounded-lg bg-accent text-accent-foreground">
                <BriefcaseBusinessIcon />
              </span>
              <span className="min-w-0 flex-1">
                <span className="block text-base font-semibold text-foreground">Business User</span>
                <span className="mt-1 block text-sm font-normal text-muted-foreground">
                  Ask the playbook and share sourced answers.
                </span>
              </span>
              <ArrowRightIcon data-icon="inline-end" />
            </Button>

            <Button
              type="button"
              variant="outline"
              className="h-auto min-w-0 justify-start gap-4 p-5 text-left"
              onClick={() => signIn("lawyer")}
            >
              <span className="flex size-11 shrink-0 items-center justify-center rounded-lg bg-primary text-primary-foreground">
                <ScaleIcon />
              </span>
              <span className="min-w-0 flex-1">
                <span className="block text-base font-semibold text-foreground">Legal Counsel</span>
                <span className="mt-1 block text-sm font-normal text-muted-foreground">
                  Approve changes and maintain clause rules.
                </span>
              </span>
              <ArrowRightIcon data-icon="inline-end" />
            </Button>

            <Separator className="my-3" />
            <p className="text-center text-xs text-muted-foreground">
              Siemens internal tool. Authorized personnel only.
            </p>
          </CardContent>
        </Card>
      </div>
    </main>
  );
}
