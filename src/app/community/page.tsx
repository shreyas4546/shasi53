"use client";

import { useEffect, useState } from "react";
import { motion } from "framer-motion";
import { Users, TrendingUp, AlertTriangle } from "lucide-react";
import type { Complaint } from "@/lib/types";
import { getComplaints, updateComplaintStatus } from "@/lib/storage";
import { ComplaintPost } from "@/components/ui/ComplaintPost";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";

export default function CommunityFeedPage() {
  const [complaints, setComplaints] = useState<Complaint[]>([]);
  const [filter, setFilter] = useState<"all" | "escalated" | "needs_funding">("all");

  useEffect(() => {
    // Initial load
    setComplaints(getComplaints());
  }, []);

  const handleVote = (id: string) => {
    setComplaints(prev => prev.map(c => {
      if (c.id === id) {
        const newVotes = c.communityVotes + 1;
        // Mock escalation threshold check
        let updates: Partial<Complaint> = { communityVotes: newVotes };
        if (newVotes >= 50 && c.escalationLevel === 0) {
          updates.escalationLevel = 1;
          updates.status = "verified";
          updates.targetAmount = c.targetAmount || 50000; // Unlock funding when escalated
        }
        updateComplaintStatus(id, updates);
        return { ...c, ...updates };
      }
      return c;
    }));
  };

  const handleDonate = (id: string, amount: number) => {
    setComplaints(prev => prev.map(c => {
      if (c.id === id) {
        const newAmount = (c.amountRaised || 0) + amount;
        updateComplaintStatus(id, { amountRaised: newAmount });
        return { ...c, amountRaised: newAmount };
      }
      return c;
    }));
  };

  const filteredComplaints = complaints.filter(c => {
    if (filter === "escalated") return c.communityVotes >= 50;
    if (filter === "needs_funding") return c.targetAmount && c.targetAmount > 0 && (c.amountRaised || 0) < c.targetAmount;
    return true;
  }).sort((a, b) => b.communityVotes - a.communityVotes); // Sort by trending

  return (
    <div className="min-h-screen bg-bg-surface pt-24 pb-20">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 grid grid-cols-1 lg:grid-cols-12 gap-8">
        
        {/* Left Sidebar - Filters & Stats */}
        <div className="hidden lg:block lg:col-span-3 space-y-6">
          <div className="bg-white rounded-2xl border border-border p-6 shadow-sm sticky top-24">
            <h3 className="font-display font-bold text-lg mb-4 text-text-primary">Community Action</h3>
            <p className="text-sm text-text-secondary mb-6 leading-relaxed">
              Verify local issues to trigger automatic AI escalation to authorities. Your voice holds power.
            </p>
            
            <div className="space-y-2 flex flex-col">
              <Button 
                variant={filter === "all" ? "primary" : "outline"} 
                className="justify-start border-transparent"
                onClick={() => setFilter("all")}
              >
                <TrendingUp size={18} className="mr-3" />
                Trending Feed
              </Button>
              <Button 
                variant={filter === "escalated" ? "primary" : "outline"} 
                className="justify-start border-transparent"
                onClick={() => setFilter("escalated")}
              >
                <AlertTriangle size={18} className="mr-3" />
                AI Escalated
              </Button>
              <Button 
                variant={filter === "needs_funding" ? "primary" : "outline"} 
                className="justify-start border-transparent text-[#8b5a2b]"
                onClick={() => setFilter("needs_funding")}
              >
                <Users size={18} className="mr-3" />
                Needs Funding
              </Button>
            </div>
          </div>
        </div>

        {/* Center - Main Feed */}
        <div className="lg:col-span-6">
          {/* Mobile Filter Tabs */}
          <div className="lg:hidden flex gap-2 overflow-x-auto pb-4 mb-2 hide-scrollbar">
            <Badge 
              variant={filter === "all" ? "accent" : "outline"} 
              className="cursor-pointer whitespace-nowrap px-4 py-2"
              onClick={() => setFilter("all")}
            >
              Trending Feed
            </Badge>
            <Badge 
              variant={filter === "escalated" ? "accent" : "outline"} 
              className="cursor-pointer whitespace-nowrap px-4 py-2"
              onClick={() => setFilter("escalated")}
            >
              AI Escalated
            </Badge>
            <Badge 
              variant={filter === "needs_funding" ? "warning" : "outline"} 
              className="cursor-pointer whitespace-nowrap px-4 py-2 text-[#8b5a2b]"
              onClick={() => setFilter("needs_funding")}
            >
              Needs Funding
            </Badge>
          </div>

          <div className="space-y-6">
            {filteredComplaints.length === 0 ? (
              <div className="bg-white rounded-2xl border border-border p-12 text-center shadow-sm">
                <Users size={48} className="mx-auto text-text-muted mb-4" />
                <h3 className="text-xl font-bold text-text-primary mb-2">No complaints found</h3>
                <p className="text-text-secondary">Be the first to raise an issue for your community.</p>
              </div>
            ) : (
              filteredComplaints.map((complaint) => (
                <ComplaintPost 
                  key={complaint.id} 
                  complaint={complaint} 
                  onVote={handleVote}
                  onDonate={handleDonate}
                />
              ))
            )}
          </div>
        </div>

        {/* Right Sidebar - Trending Domains */}
        <div className="hidden lg:block lg:col-span-3 space-y-6">
          <div className="bg-white rounded-2xl border border-border p-6 shadow-sm sticky top-24">
            <h3 className="font-display font-bold text-lg mb-4 text-text-primary">Top Verified Issues</h3>
            <div className="space-y-4">
              <div className="flex items-start justify-between pb-3 border-b border-border">
                <div>
                  <p className="text-sm font-semibold text-text-primary">Water Pipeline Burst</p>
                  <p className="text-xs text-text-secondary">Sector 4 • 342 Votes</p>
                </div>
                <Badge variant="error" size="sm">Critical</Badge>
              </div>
              <div className="flex items-start justify-between pb-3 border-b border-border">
                <div>
                  <p className="text-sm font-semibold text-text-primary">NH-48 Potholes</p>
                  <p className="text-xs text-text-secondary">Sunrise School • 128 Votes</p>
                </div>
                <Badge variant="error" size="sm">Critical</Badge>
              </div>
              <div className="flex items-start justify-between">
                <div>
                  <p className="text-sm font-semibold text-text-primary">Ration Extortion</p>
                  <p className="text-xs text-text-secondary">Ward 12 • 42 Votes</p>
                </div>
                <Badge variant="warning" size="sm">High</Badge>
              </div>
            </div>
          </div>
        </div>
        
      </div>
    </div>
  );
}
