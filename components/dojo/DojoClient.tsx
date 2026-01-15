"use client";

import { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Separator } from "@/components/ui/separator";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Scorecard } from "./Scorecard";
import { PeerReview } from "./PeerReview";
import {
  Loader2,
  Wand2,
  Send,
  Share2,
  AlertCircle,
  CheckCircle,
  Pen,
  Lock,
} from "lucide-react";
import Link from "next/link";

interface Drill {
  id: string;
  title: string;
  prompt: string;
  constraints: {
    maxWords?: number;
    minWords?: number;
    requiredElements?: string[];
    forbiddenWords?: string[];
    tone?: string;
    genre?: string;
  };
}

interface EvaluationResult {
  scores: {
    clarity: number;
    voice_consistency: number;
    constraint_adherence: number;
    originality: number;
    edit_quality: number;
  };
  feedback: {
    clarity: string;
    voice_consistency: string;
    constraint_adherence: string;
    originality: string;
    edit_quality: string;
  };
  overall_summary: string;
}

interface DojoClientProps {
  drill: Drill;
  isAuthenticated: boolean;
  userId?: string;
  isPro: boolean;
  runId?: string;
  genBudget: number;
  editBudget: number;
  genUsed: number;
  editUsed: number;
}

const STORAGE_KEY = "ai-creator-arena-anon";

interface AnonData {
  draftText: string;
  beforeText: string;
  genUsed: number;
  editUsed: number;
  anonRunId: string;
  evaluation?: EvaluationResult;
  drillId: string;
}

function getAnonData(drillId: string): AnonData | null {
  if (typeof window === "undefined") return null;
  try {
    const stored = localStorage.getItem(STORAGE_KEY);
    if (stored) {
      const data = JSON.parse(stored) as AnonData;
      if (data.drillId === drillId) return data;
    }
  } catch {}
  return null;
}

function setAnonData(data: AnonData): void {
  if (typeof window === "undefined") return;
  localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
}

function generateAnonRunId(): string {
  return `anon_${Date.now()}_${Math.random().toString(36).substring(7)}`;
}

export function DojoClient({
  drill,
  isAuthenticated,
  isPro,
  runId: initialRunId,
  genBudget: initialGenBudget,
  editBudget: initialEditBudget,
  genUsed: initialGenUsed,
  editUsed: initialEditUsed,
}: DojoClientProps) {
  const [draftText, setDraftText] = useState("");
  const [beforeText, setBeforeText] = useState("");
  const [generating, setGenerating] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [evaluating, setEvaluating] = useState(false);
  const [evaluation, setEvaluation] = useState<EvaluationResult | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [runId] = useState<string | undefined>(initialRunId);
  const [anonRunId, setAnonRunId] = useState<string>("");
  const [submitted, setSubmitted] = useState(false);
  const [showSignupPrompt, setShowSignupPrompt] = useState(false);
  const [submissionId, setSubmissionId] = useState<string | null>(null);

  // Budgets
  const [genBudget] = useState(initialGenBudget);
  const [genUsed, setGenUsed] = useState(initialGenUsed);
  const [editUsed, setEditUsed] = useState(initialEditUsed);

  // editBudget is passed but not currently displayed
  void initialEditBudget;

  // Load from localStorage for anonymous users
  useEffect(() => {
    if (!isAuthenticated) {
      const anonData = getAnonData(drill.id);
      if (anonData) {
        setDraftText(anonData.draftText);
        setBeforeText(anonData.beforeText);
        setGenUsed(anonData.genUsed);
        setEditUsed(anonData.editUsed);
        setAnonRunId(anonData.anonRunId);
        if (anonData.evaluation) {
          setEvaluation(anonData.evaluation);
          setSubmitted(true);
        }
      } else {
        setAnonRunId(generateAnonRunId());
      }
    }
  }, [isAuthenticated, drill.id]);

  // Save to localStorage for anonymous users
  useEffect(() => {
    if (!isAuthenticated && anonRunId) {
      setAnonData({
        draftText,
        beforeText,
        genUsed,
        editUsed,
        anonRunId,
        evaluation: evaluation || undefined,
        drillId: drill.id,
      });
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [draftText, beforeText, genUsed, anonRunId, evaluation, isAuthenticated, drill.id]);

  const handleGenerate = async () => {
    if (genUsed >= genBudget) {
      setError("You've reached your generation limit for this run.");
      return;
    }

    setGenerating(true);
    setError(null);

    try {
      const res = await fetch("/api/ai/generate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          drillId: drill.id,
          runId: isAuthenticated ? runId : undefined,
          anonRunId: !isAuthenticated ? anonRunId : undefined,
          userTextContext: draftText || undefined,
        }),
      });

      const data = await res.json();

      if (!res.ok) {
        throw new Error(data.error || "Failed to generate");
      }

      if (!beforeText && draftText) {
        setBeforeText(draftText);
      } else if (!beforeText) {
        setBeforeText(data.text);
      }

      setDraftText(data.text);
      setGenUsed((prev) => prev + 1);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to generate text");
    } finally {
      setGenerating(false);
    }
  };

  const handleSubmit = async () => {
    if (!draftText.trim()) {
      setError("Please write or generate some text before submitting.");
      return;
    }

    setSubmitting(true);
    setError(null);

    try {
      if (isAuthenticated) {
        // Create submission in DB
        const res = await fetch("/api/submissions/create", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            runId,
            drillId: drill.id,
            finalText: draftText,
            beforeText,
          }),
        });

        const data = await res.json();

        if (!res.ok) {
          throw new Error(data.error || "Failed to submit");
        }

        setSubmissionId(data.submissionId);
      }

      // Now evaluate
      setEvaluating(true);
      const evalRes = await fetch("/api/ai/evaluate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(
          isAuthenticated
            ? { submissionId }
            : { drillId: drill.id, finalText: draftText, beforeText }
        ),
      });

      const evalData = await evalRes.json();

      if (evalRes.ok) {
        setEvaluation(evalData.evaluation);
      }

      setSubmitted(true);

      // Show signup prompt for anonymous users after first submission
      if (!isAuthenticated) {
        setShowSignupPrompt(true);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to submit");
    } finally {
      setSubmitting(false);
      setEvaluating(false);
    }
  };

  const wordCount = draftText.trim().split(/\s+/).filter(Boolean).length;

  return (
    <div className="space-y-6">
      {/* Drill Info */}
      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <div>
              <CardTitle className="text-2xl">{drill.title}</CardTitle>
              <CardDescription>Weekly Writing Drill</CardDescription>
            </div>
            {!isAuthenticated && (
              <Badge variant="secondary">
                <Lock className="h-3 w-3 mr-1" />
                Anonymous Mode
              </Badge>
            )}
            {isAuthenticated && (
              <Badge variant={isPro ? "default" : "secondary"}>
                {isPro ? "Pro" : "Free"}
              </Badge>
            )}
          </div>
        </CardHeader>
        <CardContent>
          <div className="space-y-4">
            <div>
              <h4 className="font-medium mb-2">Prompt</h4>
              <p className="text-muted-foreground whitespace-pre-wrap">{drill.prompt}</p>
            </div>
            <Separator />
            <div>
              <h4 className="font-medium mb-2">Constraints</h4>
              <div className="flex flex-wrap gap-2">
                {drill.constraints.maxWords && (
                  <Badge variant="outline">Max {drill.constraints.maxWords} words</Badge>
                )}
                {drill.constraints.minWords && (
                  <Badge variant="outline">Min {drill.constraints.minWords} words</Badge>
                )}
                {drill.constraints.tone && (
                  <Badge variant="outline">Tone: {drill.constraints.tone}</Badge>
                )}
                {drill.constraints.genre && (
                  <Badge variant="outline">Genre: {drill.constraints.genre}</Badge>
                )}
                {drill.constraints.requiredElements?.map((el) => (
                  <Badge key={el} variant="outline">
                    Required: {el}
                  </Badge>
                ))}
                {drill.constraints.forbiddenWords?.map((word) => (
                  <Badge key={word} variant="destructive">
                    Forbidden: {word}
                  </Badge>
                ))}
              </div>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Error Alert */}
      {error && (
        <Alert variant="destructive">
          <AlertCircle className="h-4 w-4" />
          <AlertDescription>{error}</AlertDescription>
        </Alert>
      )}

      {/* Signup Prompt for Anonymous Users */}
      {showSignupPrompt && !isAuthenticated && (
        <Alert>
          <CheckCircle className="h-4 w-4" />
          <AlertDescription className="flex items-center justify-between">
            <span>
              Great work! Save your progress and unlock share links by creating a free account.
            </span>
            <Link href="/auth">
              <Button size="sm" className="ml-4">
                Create free account
              </Button>
            </Link>
          </AlertDescription>
        </Alert>
      )}

      {/* Main Content Area */}
      {!submitted ? (
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Pen className="h-5 w-5" />
              Write Your Entry
            </CardTitle>
            <CardDescription>
              Generate AI text or write your own, then edit and submit
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            {/* Budget Display */}
            <div className="flex gap-4 text-sm">
              <div>
                <span className="text-muted-foreground">Generations: </span>
                <span className="font-mono">
                  {genUsed}/{genBudget}
                </span>
              </div>
              <div>
                <span className="text-muted-foreground">Word count: </span>
                <span className="font-mono">{wordCount}</span>
                {drill.constraints.maxWords && (
                  <span className="text-muted-foreground">
                    /{drill.constraints.maxWords}
                  </span>
                )}
              </div>
            </div>

            {/* Text Area */}
            <Textarea
              placeholder="Start writing or use the Generate button to get AI-generated text..."
              value={draftText}
              onChange={(e) => setDraftText(e.target.value)}
              rows={12}
              className="font-mono text-sm"
            />

            {/* Action Buttons */}
            <div className="flex gap-3">
              <Button
                onClick={handleGenerate}
                disabled={generating || genUsed >= genBudget}
                variant="secondary"
              >
                {generating && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                <Wand2 className="mr-2 h-4 w-4" />
                Generate
                {genUsed < genBudget && (
                  <Badge variant="outline" className="ml-2">
                    {genBudget - genUsed} left
                  </Badge>
                )}
              </Button>
              <Button
                onClick={handleSubmit}
                disabled={submitting || !draftText.trim()}
              >
                {(submitting || evaluating) && (
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                )}
                <Send className="mr-2 h-4 w-4" />
                {evaluating ? "Evaluating..." : "Submit for Scoring"}
              </Button>
            </div>
          </CardContent>
        </Card>
      ) : (
        <Tabs defaultValue="scorecard" className="space-y-4">
          <TabsList className="grid w-full grid-cols-3">
            <TabsTrigger value="scorecard">Scorecard</TabsTrigger>
            <TabsTrigger value="submission">Your Submission</TabsTrigger>
            <TabsTrigger value="peer">Peer Critique</TabsTrigger>
          </TabsList>

          <TabsContent value="scorecard">
            {evaluation ? (
              <div className="space-y-4">
                <Scorecard {...evaluation} />

                {/* Share Button */}
                {isAuthenticated && submissionId ? (
                  <Card>
                    <CardContent className="pt-6">
                      <div className="flex items-center justify-between">
                        <div>
                          <h4 className="font-medium">Share Your Work</h4>
                          <p className="text-sm text-muted-foreground">
                            Get a public link to share your submission and scores
                          </p>
                        </div>
                        <Link href={`/share/${submissionId}`} target="_blank">
                          <Button>
                            <Share2 className="mr-2 h-4 w-4" />
                            View Share Page
                          </Button>
                        </Link>
                      </div>
                    </CardContent>
                  </Card>
                ) : (
                  <Card className="border-dashed">
                    <CardContent className="pt-6">
                      <div className="text-center">
                        <Lock className="h-8 w-8 mx-auto mb-2 text-muted-foreground" />
                        <p className="text-muted-foreground">
                          Create an account to get a shareable link for your submission
                        </p>
                        <Link href="/auth">
                          <Button variant="outline" className="mt-3">
                            Sign up to share
                          </Button>
                        </Link>
                      </div>
                    </CardContent>
                  </Card>
                )}
              </div>
            ) : (
              <Card>
                <CardContent className="py-10 text-center">
                  <Loader2 className="h-8 w-8 animate-spin mx-auto mb-4" />
                  <p>Evaluating your submission...</p>
                </CardContent>
              </Card>
            )}
          </TabsContent>

          <TabsContent value="submission">
            <Card>
              <CardHeader>
                <CardTitle>Your Submission</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                {beforeText && beforeText !== draftText && (
                  <div>
                    <h4 className="font-medium mb-2 text-muted-foreground">
                      Before (Original/Generated)
                    </h4>
                    <div className="bg-muted p-4 rounded-lg">
                      <p className="whitespace-pre-wrap text-sm">{beforeText}</p>
                    </div>
                  </div>
                )}
                <div>
                  <h4 className="font-medium mb-2">Final Submission</h4>
                  <div className="bg-muted p-4 rounded-lg">
                    <p className="whitespace-pre-wrap">{draftText}</p>
                  </div>
                </div>
                <div className="text-sm text-muted-foreground">
                  Word count: {wordCount}
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="peer">
            <PeerReview
              isAuthenticated={isAuthenticated}
              drillId={drill.id}
            />
          </TabsContent>
        </Tabs>
      )}

      {/* Try Again Button */}
      {submitted && (
        <div className="text-center">
          <Button
            variant="outline"
            onClick={() => {
              setSubmitted(false);
              setEvaluation(null);
              setDraftText("");
              setBeforeText("");
              setGenUsed(0);
              setEditUsed(0);
              setShowSignupPrompt(false);
              setSubmissionId(null);
              if (!isAuthenticated) {
                setAnonRunId(generateAnonRunId());
                localStorage.removeItem(STORAGE_KEY);
              }
            }}
          >
            Start a New Run
          </Button>
        </div>
      )}
    </div>
  );
}
