"use client";

import { useState, useMemo } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  LayoutDashboard,
  Filter,
  Search,
  Clock,
  Users,
  TrendingUp,
  CheckCircle2,
  AlertTriangle,
  X,
  Send,
  UserCheck,
  Hammer,
  CircleCheckBig,
  ChevronDown,
  ChevronUp,
  MessageSquarePlus,
} from "lucide-react";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { Badge } from "@/components/ui/Badge";
import { Input } from "@/components/ui/Input";
import { Textarea } from "@/components/ui/Input";
import { Modal } from "@/components/ui/Modal";
import { Timeline, type TimelineStep } from "@/components/ui/Timeline";
import { DEMO_COMPLAINTS } from "@/lib/mock-data";
import { CATEGORIES, PRIORITIES, OFFICERS, STATUSES } from "@/lib/constants";
import { formatDateTime, getPriorityConfig, cn } from "@/lib/utils";
import type { Complaint, ComplaintCategory, ComplaintPriority, ComplaintStatus } from "@/lib/types";

/* ============================================
   ADMIN DASHBOARD
   ============================================ */

export default function AdminPage() {
  /* State */
  const [complaints, setComplaints] = useState<Complaint[]>(DEMO_COMPLAINTS);
  const [searchQuery, setSearchQuery] = useState("");
  const [filterPriority, setFilterPriority] = useState<ComplaintPriority | "all">("all");
  const [filterCategory, setFilterCategory] = useState<ComplaintCategory | "all">("all");
  const [filterStatus, setFilterStatus] = useState<ComplaintStatus | "all">("all");
  const [selectedComplaint, setSelectedComplaint] = useState<Complaint | null>(null);
  const [showFilters, setShowFilters] = useState(false);

  /* Action modal state */
  const [actionNote, setActionNote] = useState("");
  const [selectedOfficer, setSelectedOfficer] = useState("");
  const [selectedStatus, setSelectedStatus] = useState<ComplaintStatus | "">("");

  /* Filtered complaints */
  const filtered = useMemo(() => {
    return complaints.filter((c) => {
      if (searchQuery && !c.id.toLowerCase().includes(searchQuery.toLowerCase()) && !c.rawText.toLowerCase().includes(searchQuery.toLowerCase())) return false;
      if (filterPriority !== "all" && c.priority !== filterPriority) return false;
      if (filterCategory !== "all" && c.category !== filterCategory) return false;
      if (filterStatus !== "all" && c.status !== filterStatus) return false;
      return true;
    });
  }, [complaints, searchQuery, filterPriority, filterCategory, filterStatus]);

  /* Stats */
  const stats = useMemo(() => ({
    total: complaints.length,
    pending: complaints.filter((c) => ["submitted", "verified"].includes(c.status)).length,
    inProgress: complaints.filter((c) => ["assigned", "under_review", "action_taken"].includes(c.status)).length,
    resolved: complaints.filter((c) => c.status === "resolved").length,
    critical: complaints.filter((c) => c.priority === "critical").length,
  }), [complaints]);

  /* Actions */
  const handleUpdateComplaint = () => {
    if (!selectedComplaint) return;

    const updated = complaints.map((c) => {
      if (c.id !== selectedComplaint.id) return c;
      const newTimeline = [...c.timeline];

      if (selectedStatus && selectedStatus !== c.status) {
        newTimeline.push({
          id: `tl_${Date.now()}`,
          status: selectedStatus,
          timestamp: new Date().toISOString(),
          note: actionNote || `Status updated to ${selectedStatus}`,
          actor: selectedOfficer ? OFFICERS.find((o) => o.id === selectedOfficer)?.name || "Admin" : "Admin",
          actorRole: "official",
        });
      }

      if (actionNote && !selectedStatus) {
        newTimeline.push({
          id: `tl_${Date.now()}`,
          status: c.status,
          timestamp: new Date().toISOString(),
          note: actionNote,
          actor: "Admin",
          actorRole: "official",
        });
      }

      return {
        ...c,
        status: selectedStatus ? selectedStatus : c.status,
        assignedTo: selectedOfficer || c.assignedTo,
        timeline: newTimeline,
        updatedAt: new Date().toISOString(),
      };
    });

    setComplaints(updated);
    setSelectedComplaint(null);
    setActionNote("");
    setSelectedOfficer("");
    setSelectedStatus("");
  };

  /* Timeline builder */
  const buildTimelineSteps = (c: Complaint): TimelineStep[] => {
    return c.timeline.map((t, i) => ({
      id: t.id,
      label: STATUSES.find((s) => s.id === t.status)?.label || t.status,
      description: t.note,
      timestamp: formatDateTime(t.timestamp),
      status: i === c.timeline.length - 1 ? "active" as const : "completed" as const,
    }));
  };

  const statusIcon = (status: ComplaintStatus) => {
    const icons: Record<ComplaintStatus, React.ReactNode> = {
      submitted: <Send size={14} />,
      verified: <CheckCircle2 size={14} />,
      assigned: <UserCheck size={14} />,
      under_review: <Search size={14} />,
      action_taken: <Hammer size={14} />,
      resolved: <CircleCheckBig size={14} />,
    };
    return icons[status];
  };

  return (
    <div className="min-h-screen py-8 px-4">
      <div className="max-w-6xl mx-auto">
        {/* Header */}
        <motion.div
          initial={{ opacity: 0, y: -10 }}
          animate={{ opacity: 1, y: 0 }}
          className="mb-8"
        >
          <div className="flex items-center gap-3 mb-2">
            <LayoutDashboard size={28} className="text-accent" />
            <h1 className="font-display text-2xl sm:text-3xl font-bold">Admin Dashboard</h1>
          </div>
          <p className="text-text-secondary">Manage, assign, and resolve community complaints</p>
        </motion.div>

        {/* Stats */}
        <div className="grid grid-cols-2 md:grid-cols-5 gap-3 mb-8">
          {[
            { label: "Total", value: stats.total, icon: TrendingUp, color: "text-text-primary" },
            { label: "Pending", value: stats.pending, icon: Clock, color: "text-warning" },
            { label: "In Progress", value: stats.inProgress, icon: Users, color: "text-sky-400" },
            { label: "Resolved", value: stats.resolved, icon: CheckCircle2, color: "text-success" },
            { label: "Critical", value: stats.critical, icon: AlertTriangle, color: "text-danger" },
          ].map((stat) => (
            <Card key={stat.label} variant="solid" padding="md">
              <div className="flex items-center gap-2">
                <stat.icon size={18} className={stat.color} />
                <span className="text-sm text-text-secondary">{stat.label}</span>
              </div>
              <p className={`text-2xl font-bold mt-1 ${stat.color}`}>{stat.value}</p>
            </Card>
          ))}
        </div>

        {/* Search + Filters */}
        <Card variant="solid" padding="md" className="mb-6">
          <div className="flex flex-col sm:flex-row gap-3">
            <Input
              inputSize="md"
              placeholder="Search complaints by ID or text..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              icon={<Search size={16} />}
              className="flex-1"
            />
            <Button
              variant="secondary"
              size="md"
              icon={<Filter size={16} />}
              onClick={() => setShowFilters(!showFilters)}
              iconRight={showFilters ? <ChevronUp size={14} /> : <ChevronDown size={14} />}
            >
              Filters
            </Button>
          </div>

          <AnimatePresence>
            {showFilters && (
              <motion.div
                initial={{ height: 0, opacity: 0 }}
                animate={{ height: "auto", opacity: 1 }}
                exit={{ height: 0, opacity: 0 }}
                className="overflow-hidden"
              >
                <div className="flex flex-wrap gap-2 mt-4 pt-4 border-t border-border">
                  {/* Priority filter */}
                  <select
                    value={filterPriority}
                    onChange={(e) => setFilterPriority(e.target.value as ComplaintPriority | "all")}
                    className="bg-bg-elevated border border-border rounded-lg px-3 py-2 text-sm text-text-primary"
                  >
                    <option value="all">All Priorities</option>
                    {PRIORITIES.map((p) => (
                      <option key={p.id} value={p.id}>{p.label}</option>
                    ))}
                  </select>

                  {/* Category filter */}
                  <select
                    value={filterCategory}
                    onChange={(e) => setFilterCategory(e.target.value as ComplaintCategory | "all")}
                    className="bg-bg-elevated border border-border rounded-lg px-3 py-2 text-sm text-text-primary"
                  >
                    <option value="all">All Categories</option>
                    {CATEGORIES.map((c) => (
                      <option key={c.id} value={c.id}>{c.label}</option>
                    ))}
                  </select>

                  {/* Status filter */}
                  <select
                    value={filterStatus}
                    onChange={(e) => setFilterStatus(e.target.value as ComplaintStatus | "all")}
                    className="bg-bg-elevated border border-border rounded-lg px-3 py-2 text-sm text-text-primary"
                  >
                    <option value="all">All Statuses</option>
                    {STATUSES.map((s) => (
                      <option key={s.id} value={s.id}>{s.label}</option>
                    ))}
                  </select>

                  {(filterPriority !== "all" || filterCategory !== "all" || filterStatus !== "all") && (
                    <Button
                      variant="ghost"
                      size="sm"
                      icon={<X size={14} />}
                      onClick={() => { setFilterPriority("all"); setFilterCategory("all"); setFilterStatus("all"); }}
                    >
                      Clear
                    </Button>
                  )}
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </Card>

        {/* Complaint Data Table */}
        <Card variant="outline" padding="none" className="overflow-hidden border-border/50">
          <div className="overflow-x-auto">
            <table className="w-full text-sm text-left">
              <thead className="bg-bg-surface/50 border-b border-border/50 text-text-muted text-xs uppercase tracking-wider">
                <tr>
                  <th className="px-6 py-4 font-medium">ID & Priority</th>
                  <th className="px-6 py-4 font-medium">Category</th>
                  <th className="px-6 py-4 font-medium hidden md:table-cell">Details</th>
                  <th className="px-6 py-4 font-medium text-right">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border/30">
                {filtered.length === 0 ? (
                  <tr>
                    <td colSpan={4} className="px-6 py-12 text-center text-text-muted">
                      No complaints match your filters
                    </td>
                  </tr>
                ) : (
                  filtered.map((complaint, i) => {
                    const priority = getPriorityConfig(complaint.priority);
                    const category = CATEGORIES.find((c) => c.id === complaint.category);
                    const statusConfig = STATUSES.find((s) => s.id === complaint.status);

                    return (
                      <motion.tr
                        key={complaint.id}
                        initial={{ opacity: 0, y: 10 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ delay: i * 0.03 }}
                        onClick={() => setSelectedComplaint(complaint)}
                        className="hover:bg-bg-elevated/50 cursor-pointer transition-colors group"
                      >
                        <td className="px-6 py-4">
                          <div className="flex flex-col gap-1.5">
                            <span className="font-mono text-xs text-text-secondary group-hover:text-text-primary transition-colors">{complaint.id}</span>
                            <div>
                              <Badge
                                variant={priority.id === "critical" ? "danger" : priority.id === "high" ? "warning" : "default"}
                                size="sm"
                                pulse={priority.id === "critical"}
                              >
                                {priority.label}
                              </Badge>
                            </div>
                          </div>
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap">
                          <div className="flex flex-col gap-1.5 items-start">
                            <span className="font-medium text-text-primary">{category?.label}</span>
                            <div className="flex gap-1">
                              {complaint.reportingMode === "anonymous" && <Badge variant="outline" size="sm">🔒 Anon</Badge>}
                              {complaint.reportingMode === "proxy" && <Badge variant="outline" size="sm">👤 Proxy</Badge>}
                            </div>
                          </div>
                        </td>
                        <td className="px-6 py-4 hidden md:table-cell">
                          <div className="max-w-[400px]">
                            <p className="text-text-primary truncate mb-1">{complaint.summary || complaint.rawText}</p>
                            <div className="flex items-center gap-3 text-xs text-text-muted">
                              <span>{formatDateTime(complaint.createdAt)}</span>
                              <span>•</span>
                              <span>{complaint.communityVotes} votes</span>
                              {complaint.location && (
                                <>
                                  <span>•</span>
                                  <span className="truncate max-w-[120px]">{complaint.location}</span>
                                </>
                              )}
                            </div>
                          </div>
                        </td>
                        <td className="px-6 py-4 text-right whitespace-nowrap">
                          <Badge
                            variant={
                              complaint.status === "resolved" ? "success" :
                              complaint.status === "action_taken" ? "warning" :
                              "accent"
                            }
                            size="md"
                            icon={statusIcon(complaint.status)}
                          >
                            {statusConfig?.label}
                          </Badge>
                        </td>
                      </motion.tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </Card>

        {/* Detail Modal */}
        <Modal
          open={!!selectedComplaint}
          onClose={() => { setSelectedComplaint(null); setActionNote(""); setSelectedOfficer(""); setSelectedStatus(""); }}
          title={selectedComplaint ? `Complaint ${selectedComplaint.id}` : ""}
          size="lg"
        >
          {selectedComplaint && (
            <div className="space-y-6">
              {/* Complaint info */}
              <div>
                <div className="flex items-center gap-2 mb-2 flex-wrap">
                  <Badge
                    variant={getPriorityConfig(selectedComplaint.priority).id === "critical" ? "danger" : "warning"}
                    size="md"
                    pulse={selectedComplaint.priority === "critical"}
                  >
                    {getPriorityConfig(selectedComplaint.priority).label} Priority
                  </Badge>
                  <Badge variant="accent" size="md">
                    {CATEGORIES.find((c) => c.id === selectedComplaint.category)?.label}
                  </Badge>
                  <Badge variant="default" size="md">
                    {STATUSES.find((s) => s.id === selectedComplaint.status)?.label}
                  </Badge>
                </div>

                <div className="p-3 rounded-xl bg-bg-primary border border-border mt-3">
                  <p className="text-xs text-text-muted uppercase tracking-wide mb-1">Original Complaint</p>
                  <p className="text-sm text-text-primary leading-relaxed">{selectedComplaint.rawText}</p>
                </div>

                {selectedComplaint.summary && (
                  <div className="p-3 rounded-xl bg-accent/5 border border-accent/20 mt-3">
                    <p className="text-xs text-accent uppercase tracking-wide mb-1">AI Summary</p>
                    <p className="text-sm text-text-primary leading-relaxed">{selectedComplaint.summary}</p>
                  </div>
                )}

                <div className="flex gap-4 mt-3 text-xs text-text-muted">
                  {selectedComplaint.location && <span>📍 {selectedComplaint.location}</span>}
                  <span>👥 {selectedComplaint.affectedPeople} affected</span>
                  <span>🗳️ {selectedComplaint.communityVotes} community votes</span>
                </div>
              </div>

              {/* Timeline */}
              <div>
                <h4 className="font-semibold mb-3 flex items-center gap-2">
                  <Clock size={16} className="text-accent" /> Timeline
                </h4>
                <Timeline steps={buildTimelineSteps(selectedComplaint)} />
              </div>

              {/* Action panel */}
              <div className="border-t border-border pt-4">
                <h4 className="font-semibold mb-3 flex items-center gap-2">
                  <MessageSquarePlus size={16} className="text-accent" /> Take Action
                </h4>

                <div className="space-y-3">
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="text-sm text-text-secondary mb-1 block">Assign Officer</label>
                      <select
                        value={selectedOfficer}
                        onChange={(e) => setSelectedOfficer(e.target.value)}
                        className="w-full bg-bg-elevated border border-border rounded-xl px-3 py-2.5 text-sm text-text-primary"
                      >
                        <option value="">Select officer...</option>
                        {OFFICERS.map((o) => (
                          <option key={o.id} value={o.id}>{o.name} — {o.role}</option>
                        ))}
                      </select>
                    </div>
                    <div>
                      <label className="text-sm text-text-secondary mb-1 block">Update Status</label>
                      <select
                        value={selectedStatus}
                        onChange={(e) => setSelectedStatus(e.target.value as ComplaintStatus)}
                        className="w-full bg-bg-elevated border border-border rounded-xl px-3 py-2.5 text-sm text-text-primary"
                      >
                        <option value="">Select status...</option>
                        {STATUSES.map((s) => (
                          <option key={s.id} value={s.id}>{s.label}</option>
                        ))}
                      </select>
                    </div>
                  </div>

                  <Textarea
                    label="Action Note"
                    placeholder="Describe the action being taken..."
                    value={actionNote}
                    onChange={(e) => setActionNote(e.target.value)}
                    className="min-h-[80px]"
                  />

                  <div className="flex justify-end gap-2">
                    <Button
                      variant="secondary"
                      size="md"
                      onClick={() => { setSelectedComplaint(null); setActionNote(""); }}
                    >
                      Cancel
                    </Button>
                    <Button
                      size="md"
                      onClick={handleUpdateComplaint}
                      disabled={!actionNote && !selectedStatus && !selectedOfficer}
                      icon={<Send size={16} />}
                    >
                      Update Complaint
                    </Button>
                  </div>
                </div>
              </div>
            </div>
          )}
        </Modal>
      </div>
    </div>
  );
}
