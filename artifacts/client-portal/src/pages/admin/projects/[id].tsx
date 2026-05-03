import { useState, useRef, useEffect } from "react";
import { useRoute, Link } from "wouter";
import {
  useGetProject,
  useUpdateProject,
  useListProjectFiles,
  useAddProjectFile,
  useDeleteProjectFile,
  useListProjectMessages,
  useCreateProjectMessage,
  useListProjectPayments,
  useCreateProjectPayment,
  useUpdateProjectPayment,
  useDeleteProjectPayment,
  getGetProjectQueryKey,
  getListProjectFilesQueryKey,
  getListProjectMessagesQueryKey,
  getListProjectPaymentsQueryKey,
} from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Card, CardContent } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { useToast } from "@/hooks/use-toast";
import { useChatMessages } from "@/hooks/use-chat-messages";
import { ArrowLeft, Send, Trash2, Plus, ExternalLink, CheckCircle } from "lucide-react";
import { useAuth } from "@/contexts/auth-context";

const STATUS_OPTIONS = [
  { value: "discovery", label: "Discovery", color: "bg-blue-100 text-blue-800" },
  { value: "in_progress", label: "In Progress", color: "bg-orange-100 text-orange-800" },
  { value: "review", label: "Review", color: "bg-yellow-100 text-yellow-800" },
  { value: "completed", label: "Completed", color: "bg-green-100 text-green-800" },
  { value: "cancelled", label: "Cancelled", color: "bg-gray-100 text-gray-700" },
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
  print_design: "Print Design",
  illustration: "Illustration",
  social_media: "Social Media",
  other: "Other",
};

const PAYMENT_STATUS_COLORS: Record<string, string> = {
  pending: "bg-yellow-100 text-yellow-800",
  paid: "bg-green-100 text-green-800",
  cancelled: "bg-gray-100 text-gray-700",
};

function OverviewTab({ projectId }: { projectId: number }) {
  const { data: project, isLoading } = useGetProject(projectId);
  const updateProject = useUpdateProject();
  const queryClient = useQueryClient();
  const { toast } = useToast();
  const [editing, setEditing] = useState(false);
  const [form, setForm] = useState<any>({});

  useEffect(() => {
    if (project && !editing) {
      setForm({
        title: project.title,
        description: project.description,
        budget: project.budget ?? "",
        deadline: project.deadline ?? "",
        notes: project.notes ?? "",
        priority: project.priority,
      });
    }
  }, [project, editing]);

  const handleStatusChange = (status: string) => {
    updateProject.mutate(
      { id: projectId, data: { status: status as any } },
      {
        onSuccess: () => {
          queryClient.invalidateQueries({ queryKey: getGetProjectQueryKey(projectId) });
          toast({ title: "Status updated" });
        },
        onError: () => toast({ title: "Failed to update status", variant: "destructive" }),
      }
    );
  };

  const handleSave = () => {
    updateProject.mutate(
      {
        id: projectId,
        data: {
          title: form.title,
          description: form.description,
          budget: form.budget ? parseFloat(form.budget) : undefined,
          deadline: form.deadline || undefined,
          notes: form.notes || undefined,
          priority: form.priority,
        },
      },
      {
        onSuccess: () => {
          queryClient.invalidateQueries({ queryKey: getGetProjectQueryKey(projectId) });
          toast({ title: "Project updated" });
          setEditing(false);
        },
        onError: () => toast({ title: "Failed to update project", variant: "destructive" }),
      }
    );
  };

  if (isLoading) return <div className="space-y-3">{[1,2,3].map(i=><Skeleton key={i} className="h-12 w-full"/>)}</div>;
  if (!project) return null;

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <Select value={project.status} onValueChange={handleStatusChange}>
            <SelectTrigger className="w-40">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {STATUS_OPTIONS.map(s => (
                <SelectItem key={s.value} value={s.value}>{s.label}</SelectItem>
              ))}
            </SelectContent>
          </Select>
          <span className={`text-xs px-2 py-0.5 rounded-full font-medium capitalize ${PRIORITY_COLORS[project.priority] ?? ""}`}>
            {project.priority} priority
          </span>
        </div>
        <Button variant="outline" size="sm" onClick={() => setEditing(!editing)}>
          {editing ? "Cancel" : "Edit"}
        </Button>
      </div>

      {editing ? (
        <div className="space-y-4">
          <div>
            <label className="text-sm font-medium mb-1 block">Title</label>
            <Input value={form.title} onChange={e => setForm((f: any) => ({...f, title: e.target.value}))} />
          </div>
          <div>
            <label className="text-sm font-medium mb-1 block">Description</label>
            <Textarea rows={3} value={form.description} onChange={e => setForm((f: any) => ({...f, description: e.target.value}))} />
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="text-sm font-medium mb-1 block">Priority</label>
              <Select value={form.priority} onValueChange={v => setForm((f: any) => ({...f, priority: v}))}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="low">Low</SelectItem>
                  <SelectItem value="medium">Medium</SelectItem>
                  <SelectItem value="high">High</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div>
              <label className="text-sm font-medium mb-1 block">Budget ($)</label>
              <Input type="number" value={form.budget} onChange={e => setForm((f: any) => ({...f, budget: e.target.value}))} />
            </div>
          </div>
          <div>
            <label className="text-sm font-medium mb-1 block">Deadline</label>
            <Input type="date" value={form.deadline} onChange={e => setForm((f: any) => ({...f, deadline: e.target.value}))} />
          </div>
          <div>
            <label className="text-sm font-medium mb-1 block">Internal Notes</label>
            <Textarea rows={2} value={form.notes} onChange={e => setForm((f: any) => ({...f, notes: e.target.value}))} />
          </div>
          <Button onClick={handleSave} disabled={updateProject.isPending}>
            {updateProject.isPending ? "Saving..." : "Save Changes"}
          </Button>
        </div>
      ) : (
        <div className="space-y-3">
          <div className="grid grid-cols-2 gap-4 text-sm">
            <div><p className="text-muted-foreground">Client</p><p className="font-medium">{project.clientName}</p></div>
            <div><p className="text-muted-foreground">Email</p><p className="font-medium">{project.clientEmail}</p></div>
            <div><p className="text-muted-foreground">Service</p><p className="font-medium">{SERVICE_LABELS[project.serviceType] ?? project.serviceType}</p></div>
            <div><p className="text-muted-foreground">Budget</p><p className="font-medium">{project.budget != null ? `$${project.budget.toLocaleString()}` : "—"}</p></div>
            <div><p className="text-muted-foreground">Deadline</p><p className="font-medium">{project.deadline ? new Date(project.deadline).toLocaleDateString() : "—"}</p></div>
            <div><p className="text-muted-foreground">Created</p><p className="font-medium">{new Date(project.createdAt).toLocaleDateString()}</p></div>
          </div>
          <div className="text-sm">
            <p className="text-muted-foreground mb-1">Description</p>
            <p className="leading-relaxed">{project.description}</p>
          </div>
          {project.notes && (
            <div className="text-sm bg-muted/40 rounded-md p-3">
              <p className="text-muted-foreground mb-1 font-medium">Internal Notes</p>
              <p>{project.notes}</p>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

function ChatTab({ projectId }: { projectId: number }) {
  const { user } = useAuth();
  const { data: initialMessages } = useListProjectMessages(projectId);
  const { messages } = useChatMessages(projectId, initialMessages ?? []);
  const createMessage = useCreateProjectMessage();
  const queryClient = useQueryClient();
  const [content, setContent] = useState("");
  const bottomRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  const handleSend = () => {
    const trimmed = content.trim();
    if (!trimmed) return;
    createMessage.mutate(
      { id: projectId, data: { content: trimmed } },
      {
        onSuccess: () => {
          setContent("");
          queryClient.invalidateQueries({ queryKey: getListProjectMessagesQueryKey(projectId) });
        },
      }
    );
  };

  return (
    <div className="flex flex-col h-[500px]">
      <div className="flex-1 overflow-y-auto space-y-3 pr-2 py-1">
        {messages.length === 0 && (
          <p className="text-sm text-muted-foreground text-center py-10">No messages yet.</p>
        )}
        {messages.map((msg: any) => {
          const isOwn = msg.userId === user?.id;
          return (
            <div key={msg.id} className={`flex flex-col ${isOwn ? "items-end" : "items-start"}`}>
              <div className={`max-w-sm rounded-2xl px-4 py-2.5 text-sm ${isOwn ? "bg-primary text-primary-foreground rounded-br-sm" : "bg-muted rounded-bl-sm"}`}>
                {msg.content}
              </div>
              <div className="flex items-center gap-1.5 mt-1 px-1">
                <span className="text-xs text-muted-foreground">{msg.senderName}</span>
                <span className={`text-xs px-1.5 py-0.5 rounded-full ${msg.senderRole === "admin" ? "bg-primary/10 text-primary" : "bg-muted text-muted-foreground"}`}>
                  {msg.senderRole}
                </span>
                <span className="text-xs text-muted-foreground">
                  {new Date(msg.createdAt).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}
                </span>
              </div>
            </div>
          );
        })}
        <div ref={bottomRef} />
      </div>
      <div className="border-t pt-3 mt-2 flex gap-2">
        <Input
          value={content}
          onChange={e => setContent(e.target.value)}
          placeholder="Type a message..."
          onKeyDown={e => e.key === "Enter" && !e.shiftKey && handleSend()}
          data-testid="input-chat-message"
        />
        <Button onClick={handleSend} disabled={createMessage.isPending || !content.trim()} size="icon">
          <Send className="h-4 w-4" />
        </Button>
      </div>
    </div>
  );
}

function FilesTab({ projectId }: { projectId: number }) {
  const { data: files, isLoading } = useListProjectFiles(projectId);
  const addFile = useAddProjectFile();
  const deleteFile = useDeleteProjectFile();
  const queryClient = useQueryClient();
  const { toast } = useToast();
  const { user } = useAuth();
  const [url, setUrl] = useState("");
  const [fileName, setFileName] = useState("");

  const handleAdd = () => {
    if (!url.trim()) return;
    addFile.mutate(
      {
        id: projectId,
        data: {
          url: url.trim(),
          fileName: fileName.trim() || url.split("/").pop() || "file",
          fileSize: 0,
          fileType: "link",
          uploadedBy: user?.name ?? "User",
        },
      },
      {
        onSuccess: () => {
          queryClient.invalidateQueries({ queryKey: getListProjectFilesQueryKey(projectId) });
          setUrl(""); setFileName("");
          toast({ title: "File added" });
        },
        onError: () => toast({ title: "Failed to add file", variant: "destructive" }),
      }
    );
  };

  const handleDelete = (fileId: number) => {
    deleteFile.mutate(
      { id: projectId, fileId },
      {
        onSuccess: () => {
          queryClient.invalidateQueries({ queryKey: getListProjectFilesQueryKey(projectId) });
          toast({ title: "File removed" });
        },
      }
    );
  };

  return (
    <div className="space-y-4">
      <div className="flex gap-2">
        <Input placeholder="File name (optional)" value={fileName} onChange={e => setFileName(e.target.value)} className="w-40" />
        <Input placeholder="File URL or link..." value={url} onChange={e => setUrl(e.target.value)} className="flex-1" />
        <Button onClick={handleAdd} disabled={addFile.isPending || !url.trim()} size="sm">
          <Plus className="h-4 w-4 mr-1" /> Add
        </Button>
      </div>
      {isLoading ? (
        <div className="space-y-2">{[1,2].map(i=><Skeleton key={i} className="h-10 w-full"/>)}</div>
      ) : !files?.length ? (
        <p className="text-sm text-muted-foreground text-center py-8">No files attached yet.</p>
      ) : (
        <div className="divide-y border rounded-lg overflow-hidden">
          {files.map(f => (
            <div key={f.id} className="flex items-center justify-between px-4 py-3">
              <div className="min-w-0">
                <p className="text-sm font-medium truncate">{f.fileName}</p>
                <p className="text-xs text-muted-foreground">{f.uploadedBy}</p>
              </div>
              <div className="flex items-center gap-2 ml-3">
                <a href={f.url} target="_blank" rel="noopener noreferrer" className="text-primary hover:underline">
                  <ExternalLink className="h-4 w-4" />
                </a>
                <button onClick={() => handleDelete(f.id)} className="text-muted-foreground hover:text-destructive transition-colors">
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

function PaymentsTab({ projectId }: { projectId: number }) {
  const { data: payments, isLoading } = useListProjectPayments(projectId);
  const createPayment = useCreateProjectPayment();
  const updatePayment = useUpdateProjectPayment();
  const deletePayment = useDeleteProjectPayment();
  const queryClient = useQueryClient();
  const { toast } = useToast();
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState({ amount: "", description: "", projectStage: "discovery" });

  const totalPaid = (payments ?? []).filter(p => p.status === "paid").reduce((s, p) => s + p.amount, 0);
  const totalPending = (payments ?? []).filter(p => p.status === "pending").reduce((s, p) => s + p.amount, 0);

  const handleCreate = () => {
    createPayment.mutate(
      { id: projectId, data: { amount: parseFloat(form.amount), description: form.description, projectStage: form.projectStage } },
      {
        onSuccess: () => {
          queryClient.invalidateQueries({ queryKey: getListProjectPaymentsQueryKey(projectId) });
          setShowForm(false);
          setForm({ amount: "", description: "", projectStage: "discovery" });
          toast({ title: "Payment record created" });
        },
        onError: () => toast({ title: "Failed to create payment", variant: "destructive" }),
      }
    );
  };

  const handleMarkPaid = (paymentId: number) => {
    updatePayment.mutate(
      { id: projectId, paymentId, data: { status: "paid" } },
      {
        onSuccess: () => {
          queryClient.invalidateQueries({ queryKey: getListProjectPaymentsQueryKey(projectId) });
          toast({ title: "Payment marked as paid" });
        },
      }
    );
  };

  const handleDelete = (paymentId: number) => {
    deletePayment.mutate(
      { id: projectId, paymentId },
      {
        onSuccess: () => {
          queryClient.invalidateQueries({ queryKey: getListProjectPaymentsQueryKey(projectId) });
          toast({ title: "Payment removed" });
        },
      }
    );
  };

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-2 gap-4">
        <Card><CardContent className="pt-4">
          <p className="text-xs text-muted-foreground">Total Paid</p>
          <p className="text-2xl font-bold text-green-600">${totalPaid.toLocaleString()}</p>
        </CardContent></Card>
        <Card><CardContent className="pt-4">
          <p className="text-xs text-muted-foreground">Outstanding</p>
          <p className="text-2xl font-bold text-orange-600">${totalPending.toLocaleString()}</p>
        </CardContent></Card>
      </div>

      <div>
        {showForm ? (
          <div className="border rounded-lg p-4 space-y-3 bg-muted/20">
            <p className="text-sm font-medium">New Payment Record</p>
            <div className="grid grid-cols-2 gap-3">
              <Input placeholder="Amount ($)" type="number" value={form.amount} onChange={e => setForm(f => ({...f, amount: e.target.value}))} />
              <Select value={form.projectStage} onValueChange={v => setForm(f => ({...f, projectStage: v}))}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="discovery">Discovery</SelectItem>
                  <SelectItem value="in_progress">In Progress</SelectItem>
                  <SelectItem value="review">Review</SelectItem>
                  <SelectItem value="completed">Completed</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <Input placeholder="Description (e.g. Design Execution)" value={form.description} onChange={e => setForm(f => ({...f, description: e.target.value}))} />
            <div className="flex gap-2">
              <Button size="sm" onClick={handleCreate} disabled={createPayment.isPending || !form.amount || !form.description}>
                {createPayment.isPending ? "Creating..." : "Create Payment"}
              </Button>
              <Button size="sm" variant="outline" onClick={() => setShowForm(false)}>Cancel</Button>
            </div>
          </div>
        ) : (
          <Button size="sm" variant="outline" onClick={() => setShowForm(true)}>
            <Plus className="h-4 w-4 mr-1" /> Add Payment
          </Button>
        )}
      </div>

      {isLoading ? (
        <div className="space-y-2">{[1,2].map(i=><Skeleton key={i} className="h-16 w-full"/>)}</div>
      ) : !payments?.length ? (
        <p className="text-sm text-muted-foreground text-center py-8">No payment records yet.</p>
      ) : (
        <div className="divide-y border rounded-lg overflow-hidden">
          {payments.map(p => (
            <div key={p.id} className="flex items-center justify-between px-4 py-3">
              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-2 mb-0.5">
                  <p className="text-sm font-semibold">${p.amount.toLocaleString()}</p>
                  <span className={`text-xs px-2 py-0.5 rounded-full font-medium ${PAYMENT_STATUS_COLORS[p.status] ?? ""}`}>
                    {p.status}
                  </span>
                </div>
                <p className="text-xs text-muted-foreground">{p.description} · {p.projectStage}</p>
              </div>
              <div className="flex items-center gap-2 ml-3 flex-shrink-0">
                {p.stripePaymentLinkUrl && (
                  <a href={p.stripePaymentLinkUrl} target="_blank" rel="noopener noreferrer">
                    <Button size="sm" variant="outline" className="text-xs h-7">
                      <ExternalLink className="h-3 w-3 mr-1" /> Pay
                    </Button>
                  </a>
                )}
                {p.status === "pending" && (
                  <Button size="sm" variant="ghost" className="text-green-600 h-7 text-xs" onClick={() => handleMarkPaid(p.id)}>
                    <CheckCircle className="h-3.5 w-3.5 mr-1" /> Mark Paid
                  </Button>
                )}
                <button onClick={() => handleDelete(p.id)} className="text-muted-foreground hover:text-destructive transition-colors">
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

export default function AdminProjectDetail() {
  const [, params] = useRoute("/admin/projects/:id");
  const projectId = parseInt(params?.id ?? "0");
  const { data: project, isLoading } = useGetProject(projectId);

  if (isLoading) {
    return (
      <div className="p-6 space-y-4">
        <Skeleton className="h-8 w-64" />
        <Skeleton className="h-4 w-40" />
        <Skeleton className="h-64 w-full" />
      </div>
    );
  }

  if (!project) return <div className="p-6 text-muted-foreground">Project not found.</div>;

  return (
    <div className="p-6 space-y-5">
      <div>
        <Link href="/admin/projects" className="flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground mb-2">
          <ArrowLeft className="h-4 w-4" /> Back to Projects
        </Link>
        <h1 className="text-2xl font-bold font-serif">{project.title}</h1>
        <p className="text-sm text-muted-foreground mt-0.5">{project.clientName} · {project.clientEmail}</p>
      </div>

      <Tabs defaultValue="overview">
        <TabsList>
          <TabsTrigger value="overview">Overview</TabsTrigger>
          <TabsTrigger value="chat">Chat</TabsTrigger>
          <TabsTrigger value="files">Files</TabsTrigger>
          <TabsTrigger value="payments">Payments</TabsTrigger>
        </TabsList>
        <TabsContent value="overview" className="mt-5"><OverviewTab projectId={projectId} /></TabsContent>
        <TabsContent value="chat" className="mt-5"><ChatTab projectId={projectId} /></TabsContent>
        <TabsContent value="files" className="mt-5"><FilesTab projectId={projectId} /></TabsContent>
        <TabsContent value="payments" className="mt-5"><PaymentsTab projectId={projectId} /></TabsContent>
      </Tabs>
    </div>
  );
}
