import { useState } from "react";
import { useRoute, Link } from "wouter";
import {
  useGetClient,
  useResetClientPassword,
  useListProjects,
} from "@workspace/api-client-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog";
import { useToast } from "@/hooks/use-toast";
import { ArrowLeft, CheckCircle, KeyRound } from "lucide-react";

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

export default function AdminClientDetail() {
  const [, params] = useRoute("/admin/clients/:id");
  const clientId = parseInt(params?.id ?? "0");
  const { data: client, isLoading } = useGetClient(clientId);
  const { data: allProjects } = useListProjects();
  const resetPassword = useResetClientPassword();
  const { toast } = useToast();
  const [showReset, setShowReset] = useState(false);
  const [newPassword, setNewPassword] = useState("");

  const clientProjects = (allProjects ?? []).filter(
    p => p.clientId === clientId || p.clientEmail === client?.email
  );

  const handleResetPassword = () => {
    if (!newPassword.trim()) return;
    resetPassword.mutate(
      { id: clientId, data: { newPassword } },
      {
        onSuccess: () => {
          toast({ title: "Password reset successfully" });
          setShowReset(false);
          setNewPassword("");
        },
        onError: () => toast({ title: "Failed to reset password", variant: "destructive" }),
      }
    );
  };

  if (isLoading) {
    return (
      <div className="p-6 space-y-4">
        <Skeleton className="h-8 w-48" />
        <Skeleton className="h-32 w-full" />
      </div>
    );
  }

  if (!client) return <div className="p-6 text-muted-foreground">Client not found.</div>;

  const initials = client.name
    .split(" ")
    .map(n => n[0])
    .join("")
    .toUpperCase()
    .slice(0, 2);

  return (
    <div className="p-6 space-y-6 max-w-2xl">
      <div>
        <Link
          href="/admin/clients"
          className="flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground mb-2"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to Clients
        </Link>
        <h1 className="text-2xl font-bold font-serif">{client.name}</h1>
      </div>

      <Card>
        <CardContent className="pt-6">
          <div className="flex items-start gap-5">
            {client.profilePictureUrl ? (
              <img
                src={client.profilePictureUrl}
                alt={client.name}
                className="w-16 h-16 rounded-full object-cover"
              />
            ) : (
              <div className="w-16 h-16 rounded-full bg-primary/20 flex items-center justify-center text-xl font-bold text-primary">
                {initials}
              </div>
            )}
            <div className="flex-1 space-y-2">
              <div>
                <p className="text-sm text-muted-foreground">Email</p>
                <p className="font-medium">{client.email}</p>
              </div>
              <div>
                <p className="text-sm text-muted-foreground">Verification</p>
                {client.isVerified ? (
                  <span className="flex items-center gap-1.5 text-green-600 text-sm font-medium">
                    <CheckCircle className="h-4 w-4" />
                    Verified (bio on file)
                  </span>
                ) : (
                  <span className="text-sm text-muted-foreground">Not verified — no bio submitted</span>
                )}
              </div>
              {client.bio && (
                <div>
                  <p className="text-sm text-muted-foreground">Bio</p>
                  <p className="text-sm">{client.bio}</p>
                </div>
              )}
              <div>
                <p className="text-sm text-muted-foreground">Member since</p>
                <p className="text-sm">{new Date(client.createdAt).toLocaleDateString()}</p>
              </div>
            </div>
          </div>
          <div className="mt-4 pt-4 border-t">
            <Button
              variant="outline"
              size="sm"
              onClick={() => setShowReset(true)}
              data-testid="button-reset-password"
            >
              <KeyRound className="h-4 w-4 mr-2" />
              Reset Password
            </Button>
          </div>
        </CardContent>
      </Card>

      <div>
        <h2 className="text-lg font-semibold mb-3">Project History ({clientProjects.length})</h2>
        {clientProjects.length === 0 ? (
          <p className="text-sm text-muted-foreground">No projects for this client yet.</p>
        ) : (
          <div className="divide-y border rounded-lg overflow-hidden">
            {clientProjects.map(p => (
              <Link
                key={p.id}
                href={`/admin/projects/${p.id}`}
                className="flex items-center justify-between px-4 py-3 hover:bg-muted/30 transition-colors"
              >
                <div>
                  <p className="text-sm font-medium">{p.title}</p>
                  <p className="text-xs text-muted-foreground">
                    {p.deadline ? `Due ${new Date(p.deadline).toLocaleDateString()}` : "No deadline"}
                    {p.budget != null ? ` · $${p.budget.toLocaleString()}` : ""}
                  </p>
                </div>
                <span className={`text-xs px-2 py-0.5 rounded-full font-medium ${STATUS_COLORS[p.status] ?? ""}`}>
                  {STATUS_LABELS[p.status] ?? p.status}
                </span>
              </Link>
            ))}
          </div>
        )}
      </div>

      <Dialog open={showReset} onOpenChange={setShowReset}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Reset Password for {client.name}</DialogTitle>
          </DialogHeader>
          <div className="py-2">
            <Label className="mb-1.5 block">New Password</Label>
            <Input
              type="password"
              placeholder="Enter new password..."
              value={newPassword}
              onChange={e => setNewPassword(e.target.value)}
              data-testid="input-new-password"
            />
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setShowReset(false)}>Cancel</Button>
            <Button
              onClick={handleResetPassword}
              disabled={resetPassword.isPending || !newPassword.trim()}
            >
              {resetPassword.isPending ? "Resetting..." : "Reset Password"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
