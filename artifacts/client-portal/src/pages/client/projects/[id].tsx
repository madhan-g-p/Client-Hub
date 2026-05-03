import { useState, useRef, useEffect } from "react";
import { useRoute, Link } from "wouter";
import {
  useGetProject,
  useListProjectFiles,
  useAddProjectFile,
  useListProjectMessages,
  useCreateProjectMessage,
  useListProjectPayments,
  getListProjectFilesQueryKey,
  getListProjectMessagesQueryKey,
  getListProjectPaymentsQueryKey,
} from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useToast } from "@/hooks/use-toast";
import { useChatMessages } from "@/hooks/use-chat-messages";
import { ArrowLeft, Send, Plus, ExternalLink } from "lucide-react";
import { useAuth } from "@/contexts/auth-context";

const STATUS_COLORS: Record<string, string> = {
  discovery: "bg-blue-100 text-blue-800",
  in_progress: "bg-orange-100 text-orange-800",
  review: "bg-yellow-100 text-yellow-800",
  completed: "bg-green-100 text-green-800",
  cancelled: "bg-gray-100 text-gray-700",
};

const STATUS_LABELS: Record<string, string> = {
  discovery: "Discovery",
  in_progress: "In Progress",
  review: "Review",
  completed: "Completed",
  cancelled: "Cancelled",
};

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

function ClientChatTab({ projectId }: { projectId: number }) {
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
          <p className="text-sm text-muted-foreground text-center py-10">
            No messages yet. Ask your designer anything here.
          </p>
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
                  {msg.senderRole === "admin" ? "Studio" : "You"}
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
          placeholder="Message your designer..."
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

function ClientFilesTab({ projectId }: { projectId: number }) {
  const { user } = useAuth();
  const { data: files, isLoading } = useListProjectFiles(projectId);
  const addFile = useAddProjectFile();
  const queryClient = useQueryClient();
  const { toast } = useToast();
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
          uploadedBy: user?.name ?? "Client",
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
        <p className="text-sm text-muted-foreground text-center py-8">No files shared yet.</p>
      ) : (
        <div className="divide-y border rounded-lg overflow-hidden">
          {files.map(f => (
            <div key={f.id} className="flex items-center justify-between px-4 py-3">
              <div className="min-w-0">
                <p className="text-sm font-medium truncate">{f.fileName}</p>
                <p className="text-xs text-muted-foreground">{f.uploadedBy}</p>
              </div>
              <a href={f.url} target="_blank" rel="noopener noreferrer" className="text-primary hover:underline ml-3">
                <ExternalLink className="h-4 w-4" />
              </a>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

function ClientPaymentsTab({ projectId }: { projectId: number }) {
  const { data: payments, isLoading } = useListProjectPayments(projectId);

  const totalPaid = (payments ?? []).filter(p => p.status === "paid").reduce((s, p) => s + p.amount, 0);
  const totalPending = (payments ?? []).filter(p => p.status === "pending").reduce((s, p) => s + p.amount, 0);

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
                  <span className={`text-xs px-2 py-0.5 rounded-full font-medium ${PAYMENT_STATUS_COLORS[p.status] ?? ""}`}>{p.status}</span>
                </div>
                <p className="text-xs text-muted-foreground">{p.description} · {p.projectStage}</p>
              </div>
              {p.stripePaymentLinkUrl && p.status === "pending" && (
                <a href={p.stripePaymentLinkUrl} target="_blank" rel="noopener noreferrer">
                  <Button size="sm" className="ml-3 h-8 text-xs">
                    <ExternalLink className="h-3 w-3 mr-1.5" /> Pay Now
                  </Button>
                </a>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

export default function ClientProjectDetail() {
  const [, params] = useRoute("/client/projects/:id");
  const projectId = parseInt(params?.id ?? "0");
  const { data: project, isLoading } = useGetProject(projectId);

  if (isLoading) {
    return (
      <div className="p-6 space-y-4">
        <Skeleton className="h-8 w-64" /><Skeleton className="h-4 w-40" /><Skeleton className="h-64 w-full" />
      </div>
    );
  }

  if (!project) return <div className="p-6 text-muted-foreground">Project not found.</div>;

  return (
    <div className="p-6 space-y-5">
      <div>
        <Link href="/client/projects" className="flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground mb-2">
          <ArrowLeft className="h-4 w-4" /> Back to Projects
        </Link>
        <div className="flex items-start gap-3">
          <div className="flex-1">
            <h1 className="text-2xl font-bold font-serif">{project.title}</h1>
            <div className="flex items-center gap-2 mt-1.5 flex-wrap">
              <span className={`text-xs px-2 py-0.5 rounded-full font-medium ${STATUS_COLORS[project.status] ?? ""}`}>
                {STATUS_LABELS[project.status] ?? project.status}
              </span>
              <span className={`text-xs px-2 py-0.5 rounded-full font-medium capitalize ${PRIORITY_COLORS[project.priority] ?? ""}`}>
                {project.priority} priority
              </span>
            </div>
          </div>
        </div>
      </div>

      <Tabs defaultValue="overview">
        <TabsList>
          <TabsTrigger value="overview">Overview</TabsTrigger>
          <TabsTrigger value="chat">Chat</TabsTrigger>
          <TabsTrigger value="files">Files</TabsTrigger>
          <TabsTrigger value="payments">Payments</TabsTrigger>
        </TabsList>

        <TabsContent value="overview" className="mt-5 space-y-4">
          <div className="grid grid-cols-2 gap-3 text-sm">
            <div><p className="text-muted-foreground">Service</p><p className="font-medium">{SERVICE_LABELS[project.serviceType] ?? project.serviceType}</p></div>
            <div><p className="text-muted-foreground">Budget</p><p className="font-medium">{project.budget != null ? `$${project.budget.toLocaleString()}` : "—"}</p></div>
            <div><p className="text-muted-foreground">Deadline</p><p className="font-medium">{project.deadline ? new Date(project.deadline).toLocaleDateString() : "—"}</p></div>
            <div><p className="text-muted-foreground">Started</p><p className="font-medium">{new Date(project.createdAt).toLocaleDateString()}</p></div>
          </div>
          <div className="text-sm">
            <p className="text-muted-foreground mb-1">Description</p>
            <p className="leading-relaxed">{project.description}</p>
          </div>
        </TabsContent>

        <TabsContent value="chat" className="mt-5"><ClientChatTab projectId={projectId} /></TabsContent>
        <TabsContent value="files" className="mt-5"><ClientFilesTab projectId={projectId} /></TabsContent>
        <TabsContent value="payments" className="mt-5"><ClientPaymentsTab projectId={projectId} /></TabsContent>
      </Tabs>
    </div>
  );
}
