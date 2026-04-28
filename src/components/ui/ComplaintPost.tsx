"use client";

import { useState } from "react";
import { formatDistanceToNow } from "date-fns";
import { motion, AnimatePresence } from "framer-motion";
import { 
  Heart, 
  MessageSquare, 
  Share2, 
  Coins, 
  Bot, 
  MapPin, 
  ShieldCheck, 
  AlertTriangle,
  User,
  ArrowRight
} from "lucide-react";
import type { Complaint } from "@/lib/types";
import { CATEGORIES, PRIORITIES } from "@/lib/constants";
import { Badge } from "./Badge";
import { Button } from "./Button";

interface ComplaintPostProps {
  complaint: Complaint;
  onVote: (id: string) => void;
  onDonate: (id: string, amount: number) => void;
}

export function ComplaintPost({ complaint, onVote, onDonate }: ComplaintPostProps) {
  const [isVoting, setIsVoting] = useState(false);
  const [showDonate, setShowDonate] = useState(false);
  const [donateAmount, setDonateAmount] = useState<number>(500);

  const category = CATEGORIES.find((c) => c.id === complaint.category);
  const priority = PRIORITIES.find((p) => p.id === complaint.priority);
  const isEscalated = complaint.communityVotes >= 50;

  const handleVote = () => {
    setIsVoting(true);
    onVote(complaint.id);
    setTimeout(() => setIsVoting(false), 500);
  };

  const handleDonate = () => {
    onDonate(complaint.id, donateAmount);
    setShowDonate(false);
  };

  return (
    <motion.article 
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      className="bg-white border border-border rounded-2xl p-4 sm:p-6 mb-6 shadow-sm hover:shadow-md transition-shadow relative overflow-hidden"
    >
      {/* Top Header */}
      <div className="flex items-start justify-between mb-4">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-full bg-bg-surface flex items-center justify-center border border-border">
            <User size={20} className="text-text-secondary" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <span className="font-semibold text-text-primary">
                {complaint.reportingMode === "anonymous" ? "Anonymous Citizen" : "Verified Citizen"}
              </span>
              {complaint.reportingMode !== "anonymous" && (
                <ShieldCheck size={14} className="text-accent" />
              )}
            </div>
            <div className="text-xs text-text-secondary flex items-center gap-2">
              <span>{formatDistanceToNow(new Date(complaint.createdAt))} ago</span>
              {complaint.location && (
                <>
                  <span>•</span>
                  <span className="flex items-center gap-1">
                    <MapPin size={12} />
                    {complaint.location}
                  </span>
                </>
              )}
            </div>
          </div>
        </div>
        <Badge variant={priority?.id === "critical" ? "error" : "default"}>
          {category?.label}
        </Badge>
      </div>

      {/* Content */}
      <div className="mb-4">
        <p className="text-text-primary text-base sm:text-lg leading-relaxed mb-3">
          {complaint.rawText}
        </p>
        
        {/* Media Preview Mock */}
        {complaint.category === "roads" && (
          <div className="w-full h-48 bg-bg-surface rounded-xl border border-border flex items-center justify-center mb-4 overflow-hidden">
            <img src="/sectors/roads.png" alt="Pothole" className="w-full h-full object-cover opacity-80" />
          </div>
        )}
      </div>

      {/* AI Routing Tag */}
      <AnimatePresence>
        {isEscalated ? (
          <motion.div 
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: "auto" }}
            className="mb-4 bg-accent/5 border border-accent/20 rounded-xl p-3 flex items-start gap-3"
          >
            <Bot size={20} className="text-accent mt-0.5" />
            <div>
              <p className="text-xs font-semibold text-accent uppercase tracking-wider mb-1 flex items-center gap-2">
                AI Auto-Routed
                <Badge variant="accent" size="sm">{(complaint.aiConfidence! * 100).toFixed(0)}% Match</Badge>
              </p>
              <p className="text-sm text-text-primary">
                Sent to: <span className="font-medium">{complaint.routedTo}</span> ({complaint.department})
              </p>
            </div>
          </motion.div>
        ) : (
          <div className="mb-4 bg-warning/5 border border-warning/20 rounded-xl p-3 flex items-start gap-3">
            <AlertTriangle size={20} className="text-warning mt-0.5" />
            <div>
              <p className="text-xs font-semibold text-warning uppercase tracking-wider mb-1">
                Pending Verification
              </p>
              <p className="text-sm text-text-secondary">
                Needs {50 - complaint.communityVotes} more votes to automatically alert the authorities.
              </p>
              {/* Progress Bar */}
              <div className="w-full h-1.5 bg-border rounded-full mt-2 overflow-hidden">
                <div 
                  className="h-full bg-warning transition-all duration-500"
                  style={{ width: `${Math.min(100, (complaint.communityVotes / 50) * 100)}%` }}
                />
              </div>
            </div>
          </div>
        )}
      </AnimatePresence>

      {/* Funding Progress (if target exists) */}
      {complaint.targetAmount! > 0 && (
        <div className="mb-4 px-4 py-3 bg-[#8b5a2b]/5 border border-[#8b5a2b]/20 rounded-xl">
          <div className="flex justify-between text-xs font-semibold text-[#8b5a2b] mb-2 uppercase tracking-wider">
            <span>Community Fund</span>
            <span>₹{complaint.amountRaised?.toLocaleString()} / ₹{complaint.targetAmount?.toLocaleString()}</span>
          </div>
          <div className="w-full h-2 bg-border rounded-full overflow-hidden">
            <div 
              className="h-full bg-[#8b5a2b] transition-all duration-1000"
              style={{ width: `${Math.min(100, ((complaint.amountRaised || 0) / complaint.targetAmount!) * 100)}%` }}
            />
          </div>
        </div>
      )}

      {/* Action Bar */}
      <div className="flex items-center justify-between pt-4 border-t border-border/60">
        <div className="flex items-center gap-4 sm:gap-6">
          <button 
            onClick={handleVote}
            className={`flex items-center gap-2 text-sm font-medium transition-colors ${isVoting ? 'text-rose-500 scale-110' : 'text-text-secondary hover:text-rose-500'}`}
          >
            <Heart size={20} className={complaint.communityVotes > 0 ? "fill-rose-100" : ""} />
            <span>{complaint.communityVotes}</span>
          </button>
          <button className="flex items-center gap-2 text-sm font-medium text-text-secondary hover:text-accent transition-colors">
            <MessageSquare size={20} />
            <span>Reply</span>
          </button>
          <button className="flex items-center gap-2 text-sm font-medium text-text-secondary hover:text-accent transition-colors">
            <Share2 size={20} />
          </button>
        </div>

        {/* Donate Button */}
        {isEscalated && (
          <div className="relative">
            <Button 
              size="sm" 
              variant="outline" 
              className="text-[#8b5a2b] border-[#8b5a2b]/30 hover:bg-[#8b5a2b] hover:text-white"
              onClick={() => setShowDonate(!showDonate)}
            >
              <Coins size={16} className="mr-2" />
              Boost Fund
            </Button>

            <AnimatePresence>
              {showDonate && (
                <motion.div 
                  initial={{ opacity: 0, y: 10, scale: 0.95 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  exit={{ opacity: 0, y: 10, scale: 0.95 }}
                  className="absolute bottom-full right-0 mb-2 w-64 bg-white border border-border shadow-xl rounded-xl p-4 z-10"
                >
                  <h4 className="text-sm font-bold text-text-primary mb-1">Boost Community Action</h4>
                  <p className="text-xs text-text-secondary mb-3">Funds are held in escrow for legal or local NGO action.</p>
                  
                  <div className="flex gap-2 mb-3">
                    {[100, 500, 1000].map(amt => (
                      <button 
                        key={amt}
                        onClick={() => setDonateAmount(amt)}
                        className={`flex-1 py-1 text-xs font-medium rounded-md border ${donateAmount === amt ? 'bg-[#8b5a2b] text-white border-[#8b5a2b]' : 'bg-bg-surface text-text-primary border-border hover:border-[#8b5a2b]'}`}
                      >
                        ₹{amt}
                      </button>
                    ))}
                  </div>
                  <Button size="sm" className="w-full bg-[#8b5a2b] hover:bg-[#6b4421] text-white" onClick={handleDonate}>
                    Confirm Support
                  </Button>
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        )}
      </div>
    </motion.article>
  );
}
