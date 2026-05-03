import { useState, useRef } from "react";
import { Link } from "wouter";
import {
  useListProjects,
  useUpdateProject,
  getListProjectsQueryKey,
  Project,
  ProjectStatus,
} from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { useToast } from "@/hooks/use-toast";
import { Search } from "lucide-react";

const COLUMNS: { status: ProjectStatus; label: string; color: string }[] = [
  { status: "discovery", label: "Discovery", color: "border-blue-400" },
  { status: "in_progress", label: "In Progress", color: "border-orange-400" },
  { status: "review", label: "Review", color: "border-yellow-400" },
  { status: "completed", label: "Completed", color: "border-green-400" },
];

const PRIORITY_COLORS: Record<string, string> = {
  high: "bg-red-100 text-red-700",
  medium: "bg-orange-100 text-orange-700",
  low: "bg-blue-100 text-blue-700",
};

const SERVICE_LABELS: Record<string, string> = {
  logo_design: "Logo Design",
  brand_identity: "Brand Identity",
  web_design: "Web Design",
  print_design: "Print",
  illustration: "Illustration",
  social_media: "Social Media",
  other: "Other",
};

function KanbanCard({
  project,
  onDragStart,
}: {
  project: Project;
  onDragStart: (e: React.DragEvent, id: number) => void;
}) {
  return (
    <Link href={`/admin/projects/${project.id}`}>
      <div
        draggable
        onDragStart={(e) => onDragStart(e, project.id)}
        className="bg-card border rounded-lg p-3 cursor-grab active:cursor-grabbing hover:shadow-md transition-shadow space-y-2"
        data-testid={`kanban-card-${project.id}`}
      >
        <p className="text-sm font-medium leading-snug line-clamp-2">{project.title}</p>
        <p className="text-xs text-muted-foreground">{project.clientName}</p>
        <div className="flex items-center justify-between gap-2 flex-wrap">
          <span className={`text-xs px-2 py-0.5 rounded-full font-medium ${PRIORITY_COLORS[project.priority] ?? ""}`}>
            {project.priority}
          </span>
          <span className="text-xs text-muted-foreground">
            {SERVICE_LABELS[project.serviceType] ?? project.serviceType}
          </span>
        </div>
        {project.deadline && (
          <p className="text-xs text-muted-foreground">
            Due {new Date(project.deadline).toLocaleDateString()}
          </p>
        )}
        {project.budget != null && (
          <p className="text-xs font-medium text-primary">${project.budget.toLocaleString()}</p>
        )}
      </div>
    </Link>
  );
}

export default function AdminKanban() {
  const { data: projects, isLoading } = useListProjects();
  const updateProject = useUpdateProject();
  const queryClient = useQueryClient();
  const { toast } = useToast();
  const [search, setSearch] = useState("");
  const [priorityFilter, setPriorityFilter] = useState("all");
  const [serviceFilter, setServiceFilter] = useState("all");
  const dragId = useRef<number | null>(null);
  const [dragOverCol, setDragOverCol] = useState<string | null>(null);

  const filtered = (projects ?? []).filter((p) => {
    const matchSearch =
      !search ||
      p.title.toLowerCase().includes(search.toLowerCase()) ||
      p.clientName.toLowerCase().includes(search.toLowerCase());
    const matchPriority = priorityFilter === "all" || p.priority === priorityFilter;
    const matchService = serviceFilter === "all" || p.serviceType === serviceFilter;
    return matchSearch && matchPriority && matchService;
  });

  const handleDragStart = (e: React.DragEvent, id: number) => {
    dragId.current = id;
    e.dataTransfer.effectAllowed = "move";
  };

  const handleDrop = (e: React.DragEvent, status: ProjectStatus) => {
    e.preventDefault();
    setDragOverCol(null);
    const id = dragId.current;
    if (!id) return;
    const project = (projects ?? []).find((p) => p.id === id);
    if (!project || project.status === status) return;

    updateProject.mutate(
      { id, data: { status } },
      {
        onSuccess: () => {
          queryClient.invalidateQueries({ queryKey: getListProjectsQueryKey() });
        },
        onError: () => {
          toast({ title: "Failed to update status", variant: "destructive" });
        },
      }
    );
  };

  return (
    <div className="p-6 flex flex-col h-full">
      <div className="flex items-center justify-between mb-4">
        <div>
          <h1 className="text-2xl font-bold font-serif">Kanban Board</h1>
          <p className="text-sm text-muted-foreground mt-0.5">
            Drag cards to update project status
          </p>
        </div>
      </div>

      <div className="flex gap-3 mb-5 flex-wrap">
        <div className="relative flex-1 min-w-48">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <Input
            placeholder="Search by title or client..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="pl-9"
          />
        </div>
        <Select value={priorityFilter} onValueChange={setPriorityFilter}>
          <SelectTrigger className="w-36">
            <SelectValue placeholder="Priority" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All priorities</SelectItem>
            <SelectItem value="high">High</SelectItem>
            <SelectItem value="medium">Medium</SelectItem>
            <SelectItem value="low">Low</SelectItem>
          </SelectContent>
        </Select>
        <Select value={serviceFilter} onValueChange={setServiceFilter}>
          <SelectTrigger className="w-44">
            <SelectValue placeholder="Service" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All services</SelectItem>
            {Object.entries(SERVICE_LABELS).map(([v, l]) => (
              <SelectItem key={v} value={v}>{l}</SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      <div className="flex gap-4 overflow-x-auto pb-4 flex-1 min-h-0">
        {COLUMNS.map((col) => {
          const cards = filtered.filter((p) => p.status === col.status);
          const isOver = dragOverCol === col.status;
          return (
            <div
              key={col.status}
              className={`flex-shrink-0 w-64 flex flex-col rounded-xl border-t-4 ${col.color} bg-muted/40 transition-colors ${isOver ? "bg-muted/80 ring-2 ring-primary/30" : ""}`}
              onDragOver={(e) => { e.preventDefault(); setDragOverCol(col.status); }}
              onDragLeave={() => setDragOverCol(null)}
              onDrop={(e) => handleDrop(e, col.status)}
              data-testid={`kanban-col-${col.status}`}
            >
              <div className="px-3 pt-3 pb-2 flex items-center justify-between">
                <span className="text-sm font-semibold">{col.label}</span>
                <span className="text-xs bg-background border rounded-full px-2 py-0.5 font-medium">
                  {cards.length}
                </span>
              </div>
              <div className="px-2 pb-3 space-y-2 flex-1 overflow-y-auto">
                {isLoading
                  ? [1, 2].map((i) => <Skeleton key={i} className="h-24 w-full rounded-lg" />)
                  : cards.map((p) => (
                      <KanbanCard key={p.id} project={p} onDragStart={handleDragStart} />
                    ))}
                {!isLoading && cards.length === 0 && (
                  <p className="text-xs text-muted-foreground text-center py-6">
                    No projects
                  </p>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
