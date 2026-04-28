"use client";

import { useState, useCallback } from "react";
import { useRouter } from "next/navigation";
import { motion, AnimatePresence } from "framer-motion";
import {
  Mic,
  MicOff,
  Type,
  ImagePlus,
  X,
  EyeOff,
  User,
  Users,
  ArrowRight,
  ArrowLeft,
  Send,
  AlertCircle,
  Droplets,
  Construction,
  Trash2,
  ShieldAlert,
  Scale,
  Wheat,
  Siren,
  HeartCrack,
  MessageCircleQuestion,
} from "lucide-react";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { Badge } from "@/components/ui/Badge";
import { Input } from "@/components/ui/Input";
import { Textarea } from "@/components/ui/Input";
import { useSpeechRecognition } from "@/hooks/useSpeechRecognition";
import { processComplaint } from "@/lib/ai-processor";
import { generateComplaintId, generatePin, cn } from "@/lib/utils";
import { saveComplaint } from "@/lib/storage";
import { CATEGORIES } from "@/lib/constants";
import type { ComplaintCategory, ReportingMode, ProxyReporter, Complaint } from "@/lib/types";

/* ============================================
   ICON MAP
   ============================================ */

const ICON_MAP: Record<string, React.ComponentType<{ size?: number; className?: string }>> = {
  Droplets, Construction, Trash2, ShieldAlert, Scale, Wheat, Siren, HeartCrack, MessageCircleQuestion,
};

/* ============================================
   SUBMISSION PAGE
   ============================================ */

type Step = "input" | "category" | "details" | "review";

export default function SubmitPage() {
  const router = useRouter();

  /* State */
  const [step, setStep] = useState<Step>("input");
  const [inputMode, setInputMode] = useState<"voice" | "text">("voice");
  const [complaintText, setComplaintText] = useState("");
  const [selectedCategory, setSelectedCategory] = useState<ComplaintCategory | null>(null);
  const [reportingMode, setReportingMode] = useState<ReportingMode>("self");
  const [proxyDetails, setProxyDetails] = useState<ProxyReporter>({
    name: "",
    relationship: "",
    organization: "",
    contact: "",
  });
  const [selectedFiles, setSelectedFiles] = useState<File[]>([]);
  const [isSubmitting, setIsSubmitting] = useState(false);

  /* Speech recognition */
  const speech = useSpeechRecognition("en-IN");

  /* Combined transcript text */
  const fullText = speech.transcript + speech.interimTranscript;

  /* Sync speech to complaint text */
  const handleToggleRecording = useCallback(() => {
    if (speech.isListening) {
      speech.stopListening();
      setComplaintText((prev) => prev + speech.transcript + speech.interimTranscript);
    } else {
      speech.resetTranscript();
      speech.startListening();
    }
  }, [speech]);

  const handleSwitchToText = () => {
    if (speech.isListening) speech.stopListening();
    if (fullText) setComplaintText((prev) => prev || fullText.trim());
    setInputMode("text");
  };

  /* Navigation */
  const canProceedToCategory = complaintText.trim().length > 10 || fullText.trim().length > 10;
  const canProceedToDetails = !!selectedCategory;
  const canSubmit = canProceedToCategory && canProceedToDetails;

  const goNext = () => {
    if (step === "input") {
      if (inputMode === "voice" && fullText) setComplaintText(fullText.trim());
      setStep("category");
    } else if (step === "category") setStep("details");
    else if (step === "details") setStep("review");
  };

  const goBack = () => {
    if (step === "category") setStep("input");
    else if (step === "details") setStep("category");
    else if (step === "review") setStep("details");
  };

  /* Submit */
  const handleSubmit = async () => {
    setIsSubmitting(true);

    const rawText = complaintText.trim();
    const aiResult = processComplaint(rawText);
    const finalCategory = selectedCategory || aiResult.category;

    const complaint: Complaint = {
      id: generateComplaintId(),
      pin: generatePin(),
      rawText,
      category: finalCategory,
      priority: aiResult.priority,
      status: "submitted",
      reportingMode,
      proxyReporter: reportingMode === "proxy" ? proxyDetails : undefined,
      summary: aiResult.summary,
      location: aiResult.location || undefined,
      affectedPeople: aiResult.affectedPeople,
      mediaUrls: selectedFiles.map(f => f.name), // Store file names as mock media
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
      communityVotes: 0,
      validatorEndorsements: 0,
      genuinenessScore: 0,
      timeline: [
        {
          id: "tl_001",
          status: "submitted",
          timestamp: new Date().toISOString(),
          note: "Complaint submitted successfully",
          actor: reportingMode === "anonymous" ? "Anonymous" : reportingMode === "proxy" ? proxyDetails.name : "Citizen",
          actorRole: "citizen",
        },
      ],
      proofOfAction: [],
      escalationLevel: 0,
    };

    saveComplaint(complaint);

    // Brief delay to show processing feel
    await new Promise((r) => setTimeout(r, 600));
    setIsSubmitting(false);

    // Navigate to processing page with complaint ID
    router.push(`/processing?id=${complaint.id}`);
  };

  /* Steps indicator */
  const steps: { key: Step; label: string }[] = [
    { key: "input", label: "Speak" },
    { key: "category", label: "Category" },
    { key: "details", label: "Details" },
    { key: "review", label: "Submit" },
  ];

  const currentStepIndex = steps.findIndex((s) => s.key === step);

  return (
    <div className="min-h-screen py-8 px-4">
      <div className="max-w-2xl mx-auto">
        {/* Header */}
        <motion.div
          initial={{ opacity: 0, y: -10 }}
          animate={{ opacity: 1, y: 0 }}
          className="text-center mb-8"
        >
          <h1 className="font-display text-2xl sm:text-3xl font-bold mb-2">
            Report an Issue
          </h1>
          <p className="text-text-secondary">
            Your complaint is safe and protected
          </p>
        </motion.div>

        {/* Step indicator */}
        <div className="flex items-center justify-center gap-2 mb-10">
          {steps.map((s, i) => (
            <div key={s.key} className="flex items-center gap-2">
              <div
                className={cn(
                  "w-8 h-8 rounded-full flex items-center justify-center text-xs font-bold transition-all",
                  i <= currentStepIndex
                    ? "bg-accent text-text-inverse"
                    : "bg-bg-elevated text-text-muted"
                )}
              >
                {i + 1}
              </div>
              <span
                className={cn(
                  "text-sm hidden sm:inline",
                  i <= currentStepIndex ? "text-text-primary" : "text-text-muted"
                )}
              >
                {s.label}
              </span>
              {i < steps.length - 1 && (
                <div
                  className={cn(
                    "w-8 h-0.5",
                    i < currentStepIndex ? "bg-accent" : "bg-border"
                  )}
                />
              )}
            </div>
          ))}
        </div>

        {/* Step content */}
        <AnimatePresence mode="wait">
          {/* ===== STEP 1: INPUT ===== */}
          {step === "input" && (
            <motion.div
              key="input"
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -20 }}
              transition={{ duration: 0.3 }}
            >
              {/* Input mode toggle */}
              <div className="flex items-center justify-center gap-2 mb-8">
                <Button
                  variant={inputMode === "voice" ? "primary" : "secondary"}
                  size="md"
                  icon={<Mic size={18} />}
                  onClick={() => setInputMode("voice")}
                >
                  Voice
                </Button>
                <Button
                  variant={inputMode === "text" ? "primary" : "secondary"}
                  size="md"
                  icon={<Type size={18} />}
                  onClick={handleSwitchToText}
                >
                  Text
                </Button>
              </div>

              {inputMode === "voice" ? (
                <Card variant="glass" padding="lg" className="text-center">
                  {/* Mic button */}
                  <div className="flex justify-center mb-6">
                    <button
                      onClick={handleToggleRecording}
                      className={cn(
                        "w-28 h-28 rounded-full flex items-center justify-center transition-all duration-300 cursor-pointer",
                        speech.isListening
                          ? "bg-danger animate-mic-pulse"
                          : "bg-accent/10 border-2 border-accent/30 hover:bg-accent/15"
                      )}
                    >
                      {speech.isListening ? (
                        <MicOff size={40} className="text-white" />
                      ) : (
                        <Mic size={40} className="text-accent" />
                      )}
                    </button>
                  </div>

                  <p className="text-lg font-medium mb-2">
                    {speech.isListening ? "Listening... Tap to stop" : "Tap the mic and describe your issue"}
                  </p>
                  <p className="text-sm text-text-muted mb-4">
                    Speak in any language. Your voice is not stored.
                  </p>

                  {speech.isFallback && (
                    <Badge variant="warning" size="sm" className="mb-4">
                      Demo mode — simulated transcript
                    </Badge>
                  )}

                  {/* Transcript preview */}
                  {(speech.transcript || speech.interimTranscript) && (
                    <div className="mt-4 p-4 rounded-xl bg-bg-primary border border-border text-left">
                      <p className="text-sm text-text-secondary mb-1 font-medium">Transcript:</p>
                      <p className="text-text-primary leading-relaxed">
                        {speech.transcript}
                        <span className="text-text-muted">{speech.interimTranscript}</span>
                      </p>
                    </div>
                  )}

                  {speech.error && (
                    <div className="mt-4 flex items-center gap-2 text-danger text-sm">
                      <AlertCircle size={16} />
                      {speech.error}
                    </div>
                  )}
                </Card>
              ) : (
                <Card variant="glass" padding="lg">
                  <Textarea
                    label="Describe your issue"
                    placeholder="Tell us what happened. Include location, people affected, and how long this has been going on..."
                    value={complaintText}
                    onChange={(e) => setComplaintText(e.target.value)}
                    className="min-h-[200px]"
                    hint={`${complaintText.length} characters`}
                  />
                </Card>
              )}

              {/* Media upload */}
              <div className="relative mt-4">
                <Card variant="outline" padding="md" className="hover:border-accent transition-colors cursor-pointer">
                  <input 
                    type="file" 
                    multiple 
                    accept="image/*,video/*" 
                    className="absolute inset-0 w-full h-full opacity-0 cursor-pointer z-10"
                    onChange={(e) => {
                      if (e.target.files) {
                        setSelectedFiles(Array.from(e.target.files));
                      }
                    }}
                  />
                  <div className="flex items-center justify-between relative z-0">
                    <div className="flex items-center gap-3 text-text-secondary">
                      <ImagePlus size={20} className={selectedFiles.length > 0 ? "text-accent" : ""} />
                      <div>
                        <p className={`text-sm font-medium ${selectedFiles.length > 0 ? "text-accent" : ""}`}>
                          {selectedFiles.length > 0 ? `${selectedFiles.length} file(s) selected` : "Attach Photo or Video (Optional)"}
                        </p>
                        <p className="text-xs text-text-muted truncate max-w-[200px] sm:max-w-[300px]">
                          {selectedFiles.length > 0 ? selectedFiles.map(f => f.name).join(", ") : "Evidence helps verify your complaint faster"}
                        </p>
                      </div>
                    </div>
                    {selectedFiles.length > 0 && (
                      <button 
                        className="p-1 rounded-md hover:bg-bg-elevated text-text-muted hover:text-danger relative z-20"
                        onClick={(e) => {
                          e.preventDefault();
                          e.stopPropagation();
                          setSelectedFiles([]);
                        }}
                      >
                        <X size={16} />
                      </button>
                    )}
                  </div>
                </Card>
              </div>

              {/* Next button */}
              <div className="mt-8 flex justify-end">
                <Button
                  size="lg"
                  disabled={!canProceedToCategory}
                  onClick={goNext}
                  iconRight={<ArrowRight size={18} />}
                >
                  Continue
                </Button>
              </div>
            </motion.div>
          )}

          {/* ===== STEP 2: CATEGORY ===== */}
          {step === "category" && (
            <motion.div
              key="category"
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -20 }}
              transition={{ duration: 0.3 }}
            >
              <h2 className="text-lg font-semibold mb-4 text-center">What is this about?</h2>
              <div className="grid grid-cols-3 gap-3">
                {CATEGORIES.map((cat) => {
                  const IconComponent = ICON_MAP[cat.icon];
                  const isSelected = selectedCategory === cat.id;
                  return (
                    <button
                      key={cat.id}
                      onClick={() => setSelectedCategory(cat.id)}
                      className={cn(
                        "flex flex-col items-center gap-2 p-4 rounded-2xl border-2 transition-all duration-200 cursor-pointer",
                        isSelected
                          ? "border-accent bg-accent/10"
                          : "border-border bg-bg-surface hover:border-border-hover hover:bg-bg-elevated"
                      )}
                    >
                      {IconComponent && (
                        <IconComponent
                          size={28}
                          className={isSelected ? "text-accent" : cat.color}
                        />
                      )}
                      <span className={cn(
                        "text-sm font-medium",
                        isSelected ? "text-accent" : "text-text-primary"
                      )}>
                        {cat.label}
                      </span>
                    </button>
                  );
                })}
              </div>

              <div className="mt-8 flex justify-between">
                <Button variant="ghost" size="lg" onClick={goBack} icon={<ArrowLeft size={18} />}>
                  Back
                </Button>
                <Button
                  size="lg"
                  disabled={!canProceedToDetails}
                  onClick={goNext}
                  iconRight={<ArrowRight size={18} />}
                >
                  Continue
                </Button>
              </div>
            </motion.div>
          )}

          {/* ===== STEP 3: DETAILS ===== */}
          {step === "details" && (
            <motion.div
              key="details"
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -20 }}
              transition={{ duration: 0.3 }}
            >
              <h2 className="text-lg font-semibold mb-6 text-center">How would you like to report?</h2>

              <div className="grid grid-cols-3 gap-3 mb-8">
                {[
                  { mode: "self" as ReportingMode, icon: User, label: "Self", desc: "Your own identity" },
                  { mode: "anonymous" as ReportingMode, icon: EyeOff, label: "Anonymous", desc: "Identity hidden" },
                  { mode: "proxy" as ReportingMode, icon: Users, label: "Proxy", desc: "Report for someone" },
                ].map((opt) => (
                  <button
                    key={opt.mode}
                    onClick={() => setReportingMode(opt.mode)}
                    className={cn(
                      "flex flex-col items-center gap-2 p-4 rounded-2xl border-2 transition-all duration-200 cursor-pointer",
                      reportingMode === opt.mode
                        ? "border-accent bg-accent/10"
                        : "border-border bg-bg-surface hover:border-border-hover"
                    )}
                  >
                    <opt.icon size={24} className={reportingMode === opt.mode ? "text-accent" : "text-text-secondary"} />
                    <span className="text-sm font-medium">{opt.label}</span>
                    <span className="text-xs text-text-muted">{opt.desc}</span>
                  </button>
                ))}
              </div>

              {reportingMode === "anonymous" && (
                <Card variant="outline" padding="md" className="mb-6">
                  <div className="flex items-center gap-2 text-accent">
                    <EyeOff size={18} />
                    <p className="text-sm font-medium">Your identity will be completely hidden</p>
                  </div>
                  <p className="text-xs text-text-muted mt-1">
                    Only the complaint ID and PIN will be generated. No personal information is stored.
                  </p>
                </Card>
              )}

              {reportingMode === "proxy" && (
                <Card variant="outline" padding="md" className="mb-6 space-y-3">
                  <p className="text-sm font-medium text-text-primary mb-2">Proxy Reporter Details</p>
                  <Input
                    inputSize="lg"
                    label="Your Name"
                    placeholder="Name of the person filing"
                    value={proxyDetails.name}
                    onChange={(e) => setProxyDetails({ ...proxyDetails, name: e.target.value })}
                  />
                  <Input
                    inputSize="lg"
                    label="Relationship"
                    placeholder="e.g. NGO volunteer, family member"
                    value={proxyDetails.relationship}
                    onChange={(e) => setProxyDetails({ ...proxyDetails, relationship: e.target.value })}
                  />
                  <Input
                    inputSize="lg"
                    label="Organization (Optional)"
                    placeholder="e.g. Local NGO name"
                    value={proxyDetails.organization || ""}
                    onChange={(e) => setProxyDetails({ ...proxyDetails, organization: e.target.value })}
                  />
                </Card>
              )}

              <div className="mt-8 flex justify-between">
                <Button variant="ghost" size="lg" onClick={goBack} icon={<ArrowLeft size={18} />}>
                  Back
                </Button>
                <Button size="lg" onClick={goNext} iconRight={<ArrowRight size={18} />}>
                  Review
                </Button>
              </div>
            </motion.div>
          )}

          {/* ===== STEP 4: REVIEW & SUBMIT ===== */}
          {step === "review" && (
            <motion.div
              key="review"
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -20 }}
              transition={{ duration: 0.3 }}
            >
              <h2 className="text-lg font-semibold mb-6 text-center">Review & Submit</h2>

              <Card variant="glass" padding="lg" className="space-y-4">
                <div>
                  <p className="text-xs text-text-muted uppercase tracking-wide">Your Complaint</p>
                  <p className="text-text-primary mt-1 leading-relaxed">{complaintText}</p>
                </div>

                <div className="flex items-center gap-4">
                  <div>
                    <p className="text-xs text-text-muted uppercase tracking-wide">Category</p>
                    <Badge variant="accent" size="md" className="mt-1">
                      {CATEGORIES.find((c) => c.id === selectedCategory)?.label || "Other"}
                    </Badge>
                  </div>
                  <div>
                    <p className="text-xs text-text-muted uppercase tracking-wide">Reporting As</p>
                    <Badge
                      variant={reportingMode === "anonymous" ? "warning" : "default"}
                      size="md"
                      className="mt-1"
                    >
                      {reportingMode === "anonymous" ? "🔒 Anonymous" : reportingMode === "proxy" ? `Proxy: ${proxyDetails.name}` : "Self"}
                    </Badge>
                  </div>
                </div>

                {reportingMode === "proxy" && proxyDetails.organization && (
                  <div>
                    <p className="text-xs text-text-muted">Organization: {proxyDetails.organization}</p>
                  </div>
                )}
              </Card>

              <div className="mt-6 p-4 rounded-xl border border-accent/20 bg-accent/5">
                <div className="flex items-start gap-2">
                  <ShieldAlert size={18} className="text-accent mt-0.5 shrink-0" />
                  <div>
                    <p className="text-sm font-medium text-accent">After submission</p>
                    <p className="text-xs text-text-secondary mt-1">
                      You will receive a Complaint ID and PIN. Save them to track your complaint later. Your complaint will be processed by AI and routed to the appropriate authority.
                    </p>
                  </div>
                </div>
              </div>

              <div className="mt-8 flex justify-between">
                <Button variant="ghost" size="lg" onClick={goBack} icon={<ArrowLeft size={18} />}>
                  Back
                </Button>
                <Button
                  size="lg"
                  loading={isSubmitting}
                  disabled={!canSubmit}
                  onClick={handleSubmit}
                  icon={<Send size={18} />}
                >
                  Submit Complaint
                </Button>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
}
