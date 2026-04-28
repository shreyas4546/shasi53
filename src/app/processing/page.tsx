"use client";

import { useEffect, useState, Suspense } from "react";
import { useSearchParams, useRouter } from "next/navigation";
import { motion, AnimatePresence } from "framer-motion";
import {
  Brain,
  ScanSearch,
  BarChart3,
  FileText,
  CheckCircle2,
  Copy,
  ArrowRight,
  Shield,
} from "lucide-react";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { Badge } from "@/components/ui/Badge";
import { getComplaintById } from "@/lib/storage";
import { saveComplaint } from "@/lib/storage";
import { processComplaint } from "@/lib/ai-processor";
import { getPriorityConfig } from "@/lib/utils";
import { CATEGORIES, DEPARTMENT_ROUTING } from "@/lib/constants";
import type { Complaint } from "@/lib/types";

/* ============================================
   PROCESSING STEPS
   ============================================ */

const processingSteps = [
  { id: "analyze", label: "Analyzing complaint...", icon: Brain, duration: 800 },
  { id: "category", label: "Detecting category...", icon: ScanSearch, duration: 600 },
  { id: "priority", label: "Assessing urgency...", icon: BarChart3, duration: 700 },
  { id: "summary", label: "Generating summary...", icon: FileText, duration: 900 },
  { id: "done", label: "Processing complete", icon: CheckCircle2, duration: 0 },
];

function ProcessingContent() {
  const searchParams = useSearchParams();
  const router = useRouter();
  const complaintId = searchParams.get("id");

  const [complaint, setComplaint] = useState<Complaint | null>(null);
  const [currentStep, setCurrentStep] = useState(0);
  const [isComplete, setIsComplete] = useState(false);
  const [copied, setCopied] = useState(false);

  /* Load complaint */
  useEffect(() => {
    if (!complaintId) return;
    const c = getComplaintById(complaintId);
    if (c) setComplaint(c);
  }, [complaintId]);

  /* Animate through processing steps */
  useEffect(() => {
    if (!complaint) return;

    let stepIndex = 0;
    const runStep = () => {
      if (stepIndex >= processingSteps.length - 1) {
        setCurrentStep(processingSteps.length - 1);
        setIsComplete(true);

        // Process and update complaint
        const result = processComplaint(complaint.rawText);
        const updated: Complaint = {
          ...complaint,
          summary: result.summary,
          category: complaint.category || result.category,
          priority: result.priority,
          location: result.location || complaint.location,
          affectedPeople: result.affectedPeople,
          updatedAt: new Date().toISOString(),
          department: DEPARTMENT_ROUTING[complaint.category || result.category]?.department,
          routedTo: DEPARTMENT_ROUTING[complaint.category || result.category]?.minister,
          aiConfidence: 0.9 + Math.random() * 0.08, // Random confidence 90-98%
          targetAmount: 0,
        };
        saveComplaint(updated);
        setComplaint(updated);
        return;
      }

      setCurrentStep(stepIndex);
      stepIndex++;
      setTimeout(runStep, processingSteps[stepIndex - 1].duration);
    };

    const timer = setTimeout(runStep, 500);
    return () => clearTimeout(timer);
  }, [complaint]);

  /* Copy complaint ID */
  const handleCopy = async () => {
    if (!complaint) return;
    await navigator.clipboard.writeText(`ID: ${complaint.id} | PIN: ${complaint.pin}`);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  if (!complaint) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <p className="text-text-muted">Loading complaint...</p>
      </div>
    );
  }

  const priorityConfig = getPriorityConfig(complaint.priority);
  const categoryConfig = CATEGORIES.find((c) => c.id === complaint.category);

  return (
    <div className="min-h-screen py-8 px-4">
      <div className="max-w-2xl mx-auto">
        {/* Header */}
        <motion.div
          initial={{ opacity: 0, y: -10 }}
          animate={{ opacity: 1, y: 0 }}
          className="text-center mb-10"
        >
          <h1 className="font-display text-2xl sm:text-3xl font-bold mb-2">
            {isComplete ? "Complaint Processed" : "Processing Your Complaint"}
          </h1>
          <p className="text-text-secondary">
            {isComplete ? "AI has analyzed and structured your complaint" : "AI is analyzing your complaint..."}
          </p>
        </motion.div>

        {/* Processing animation */}
        <Card variant="glass" padding="lg" className="mb-6">
          <div className="space-y-4">
            {processingSteps.map((step, i) => {
              const Icon = step.icon;
              const isActive = i === currentStep;
              const isDone = i < currentStep || isComplete;

              return (
                <motion.div
                  key={step.id}
                  initial={{ opacity: 0, x: -10 }}
                  animate={{
                    opacity: i <= currentStep ? 1 : 0.3,
                    x: 0,
                  }}
                  transition={{ delay: i * 0.1 }}
                  className="flex items-center gap-3"
                >
                  <div
                    className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 transition-colors ${
                      isDone
                        ? "bg-accent/20 text-accent"
                        : isActive
                        ? "bg-accent/10 text-accent"
                        : "bg-bg-elevated text-text-muted"
                    }`}
                  >
                    <Icon size={20} />
                  </div>
                  <span
                    className={`text-sm font-medium ${
                      isDone ? "text-accent" : isActive ? "text-text-primary" : "text-text-muted"
                    }`}
                  >
                    {step.label}
                  </span>
                  {isDone && <CheckCircle2 size={16} className="text-accent ml-auto" />}
                </motion.div>
              );
            })}
          </div>

          {/* Progress bar */}
          <div className="mt-6 h-1 bg-bg-elevated rounded-full overflow-hidden">
            <motion.div
              className="h-full bg-accent rounded-full"
              initial={{ width: "0%" }}
              animate={{
                width: isComplete ? "100%" : `${(currentStep / (processingSteps.length - 1)) * 100}%`,
              }}
              transition={{ duration: 0.5, ease: "linear" }}
            />
          </div>
        </Card>

        {/* Result card */}
        <AnimatePresence>
          {isComplete && (
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.3 }}
            >
              {/* Complaint ID card */}
              <Card variant="elevated" padding="lg" className="mb-4 border-accent/30">
                <div className="flex items-center justify-between mb-4">
                  <div className="flex items-center gap-2">
                    <Shield size={20} className="text-accent" />
                    <span className="font-semibold text-text-primary">Your Complaint Credentials</span>
                  </div>
                  <Button
                    variant="ghost"
                    size="sm"
                    icon={<Copy size={14} />}
                    onClick={handleCopy}
                  >
                    {copied ? "Copied!" : "Copy"}
                  </Button>
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div className="p-3 rounded-xl bg-bg-primary border border-border">
                    <p className="text-xs text-text-muted uppercase tracking-wide">Complaint ID</p>
                    <p className="font-mono text-lg font-bold text-accent mt-1">{complaint.id}</p>
                  </div>
                  <div className="p-3 rounded-xl bg-bg-primary border border-border">
                    <p className="text-xs text-text-muted uppercase tracking-wide">PIN</p>
                    <p className="font-mono text-lg font-bold text-warning mt-1">{complaint.pin}</p>
                  </div>
                </div>
                <p className="text-xs text-text-muted mt-3">
                  ⚠️ Save these credentials. You need them to track your complaint.
                </p>
              </Card>

              {/* AI Summary */}
              <Card variant="solid" padding="lg" className="mb-4">
                <h3 className="font-semibold mb-4">AI Summary</h3>
                <div className="space-y-3">
                  <div className="flex items-center gap-3">
                    <Badge variant={priorityConfig.id === "critical" ? "danger" : priorityConfig.id === "high" ? "warning" : "accent"} size="md" pulse={priorityConfig.id === "critical"}>
                      {priorityConfig.label} Priority
                    </Badge>
                    <Badge variant="default" size="md">
                      {categoryConfig?.label || complaint.category}
                    </Badge>
                  </div>
                  {complaint.location && (
                    <p className="text-sm text-text-secondary">
                      📍 Location: {complaint.location}
                    </p>
                  )}
                  <p className="text-sm text-text-secondary">
                    👥 Estimated affected: {complaint.affectedPeople} people
                  </p>
                  <div className="p-3 rounded-xl bg-bg-primary border border-border">
                    <p className="text-xs text-text-muted uppercase tracking-wide mb-1">Structured Summary</p>
                    <p className="text-sm text-text-primary leading-relaxed">{complaint.summary}</p>
                  </div>
                </div>
              </Card>

              {/* Actions */}
              <div className="flex flex-col sm:flex-row gap-3 mt-6">
                <Button
                  size="lg"
                  className="flex-1"
                  onClick={() => router.push(`/track?id=${complaint.id}&pin=${complaint.pin}`)}
                >
                  Track Status
                </Button>
                <Button
                  variant="primary"
                  size="lg"
                  className="flex-1 bg-accent hover:bg-accent-hover text-white border-transparent"
                  onClick={() => router.push("/community")}
                  iconRight={<ArrowRight size={18} />}
                >
                  View in Community
                </Button>
                <Button
                  variant="secondary"
                  size="lg"
                  className="flex-1"
                  onClick={() => router.push("/submit")}
                >
                  File Another
                </Button>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
}

export default function ProcessingPage() {
  return (
    <Suspense fallback={<div className="min-h-screen flex items-center justify-center"><p className="text-text-muted">Loading...</p></div>}>
      <ProcessingContent />
    </Suspense>
  );
}
