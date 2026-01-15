"use client";

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";

interface ScoreCardProps {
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

function getScoreColor(score: number): string {
  if (score >= 8) return "bg-green-500";
  if (score >= 6) return "bg-yellow-500";
  if (score >= 4) return "bg-orange-500";
  return "bg-red-500";
}

function getScoreLabel(score: number): string {
  if (score >= 9) return "Excellent";
  if (score >= 7) return "Good";
  if (score >= 5) return "Average";
  if (score >= 3) return "Below Average";
  return "Needs Work";
}

const dimensionLabels: Record<string, string> = {
  clarity: "Clarity",
  voice_consistency: "Voice Consistency",
  constraint_adherence: "Constraint Adherence",
  originality: "Originality",
  edit_quality: "Edit Quality",
};

export function Scorecard({ scores, feedback, overall_summary }: ScoreCardProps) {
  const totalScore = Object.values(scores).reduce((a, b) => a + b, 0);
  const avgScore = totalScore / Object.keys(scores).length;

  return (
    <div className="space-y-6">
      {/* Overall Score */}
      <Card>
        <CardHeader className="pb-2">
          <CardTitle className="flex items-center justify-between">
            <span>Overall Score</span>
            <Badge className={`${getScoreColor(avgScore)} text-white px-3 py-1`}>
              {avgScore.toFixed(1)}/10
            </Badge>
          </CardTitle>
        </CardHeader>
        <CardContent>
          <p className="text-muted-foreground">{overall_summary}</p>
        </CardContent>
      </Card>

      {/* Individual Dimensions */}
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
        {Object.entries(scores).map(([key, score]) => (
          <Card key={key}>
            <CardHeader className="pb-2">
              <CardTitle className="text-base flex items-center justify-between">
                <span>{dimensionLabels[key] || key}</span>
                <span className="flex items-center gap-2">
                  <span className={`w-3 h-3 rounded-full ${getScoreColor(score)}`} />
                  <span className="font-mono">{score}/10</span>
                </span>
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="mb-2">
                <div className="h-2 bg-muted rounded-full overflow-hidden">
                  <div
                    className={`h-full ${getScoreColor(score)} transition-all duration-500`}
                    style={{ width: `${score * 10}%` }}
                  />
                </div>
              </div>
              <p className="text-sm text-muted-foreground">
                {feedback[key as keyof typeof feedback]}
              </p>
              <Badge variant="outline" className="mt-2 text-xs">
                {getScoreLabel(score)}
              </Badge>
            </CardContent>
          </Card>
        ))}
      </div>
    </div>
  );
}
