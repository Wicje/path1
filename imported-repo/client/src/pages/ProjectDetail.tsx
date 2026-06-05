import { useAuth } from "@/_core/hooks/useAuth";
import { useLocation, useRoute } from "wouter";
import { useEffect, useState } from "react";
import DashboardLayout from "@/components/DashboardLayout";
import { trpc } from "@/lib/trpc";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Spinner } from "@/components/ui/spinner";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { AlertCircle, ArrowLeft, Send } from "lucide-react";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Link } from "wouter";
import { toast } from "sonner";
import InvoiceManagement from "./InvoiceManagement";

export default function ProjectDetail() {
  const { user, loading: authLoading } = useAuth();
  const [, navigate] = useLocation();
  const [match, params] = useRoute("/admin/projects/:id");
  const projectId = params?.id ? parseInt(params.id) : null;

  const [newNote, setNewNote] = useState("");
  const [selectedStatus, setSelectedStatus] = useState<"In Progress" | "Review" | "Delivered" | null>(null);

  // Redirect non-admins
  useEffect(() => {
    if (!authLoading && user?.role !== "admin") {
      navigate("/");
    }
  }, [user, authLoading, navigate]);

  const { data: projectData, isLoading: projectLoading, refetch } = trpc.projects.getById.useQuery(
    { projectId: projectId! },
    { enabled: !!projectId && user?.role === "admin" }
  );

  const updateStatusMutation = trpc.projects.updateStatus.useMutation({
    onSuccess: () => {
      toast.success("Project status updated");
      refetch();
      setSelectedStatus(null);
    },
    onError: (error) => {
      toast.error(error.message || "Failed to update status");
    },
  });

  const addNoteMutation = trpc.projects.addNote.useMutation({
    onSuccess: () => {
      toast.success("Note added");
      setNewNote("");
      refetch();
    },
    onError: (error) => {
      toast.error(error.message || "Failed to add note");
    },
  });

  if (authLoading || projectLoading) {
    return (
      <DashboardLayout>
        <div className="flex justify-center py-12">
          <Spinner />
        </div>
      </DashboardLayout>
    );
  }

  if (!projectData) {
    return (
      <DashboardLayout>
        <Alert variant="destructive">
          <AlertCircle className="h-4 w-4" />
          <AlertDescription>Project not found</AlertDescription>
        </Alert>
      </DashboardLayout>
    );
  }

  const { project, client, notes, assets, invoices, isPaid } = projectData;

  const getStatusColor = (status: string) => {
    switch (status) {
      case "In Progress":
        return "bg-blue-100 text-blue-800 dark:bg-blue-900 dark:text-blue-200";
      case "Review":
        return "bg-amber-100 text-amber-800 dark:bg-amber-900 dark:text-amber-200";
      case "Delivered":
        return "bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200";
      default:
        return "bg-slate-100 text-slate-800 dark:bg-slate-800 dark:text-slate-200";
    }
  };

  const handleStatusChange = (status: "In Progress" | "Review" | "Delivered") => {
    updateStatusMutation.mutate({ projectId: project.id, status });
  };

  const handleAddNote = () => {
    if (newNote.trim()) {
      addNoteMutation.mutate({ projectId: project.id, content: newNote });
    }
  };

  return (
    <DashboardLayout>
      <div className="space-y-6">
        {/* Header */}
        <div className="flex items-center gap-4">
          <Link href="/admin">
            <Button variant="outline" size="sm">
              <ArrowLeft className="w-4 h-4" />
            </Button>
          </Link>
          <div className="flex-1">
            <h1 className="text-3xl font-bold">{project.title}</h1>
            <p className="text-muted-foreground mt-1">
              Client: <span className="font-medium">{client?.name}</span> • {client?.email}
            </p>
          </div>
        </div>

        {/* Status and Payment Overview */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-sm font-medium text-muted-foreground">Project Status</CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              <Badge className={getStatusColor(project.status)}>
                {project.status}
              </Badge>
              <Select value={selectedStatus || project.status} onValueChange={handleStatusChange}>
                <SelectTrigger size="sm">
                  <SelectValue placeholder="Change status" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="In Progress">In Progress</SelectItem>
                  <SelectItem value="Review">Review</SelectItem>
                  <SelectItem value="Delivered">Delivered</SelectItem>
                </SelectContent>
              </Select>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-sm font-medium text-muted-foreground">Payment Status</CardTitle>
            </CardHeader>
            <CardContent>
              {isPaid ? (
                <Badge className="bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200">
                  Paid
                </Badge>
              ) : (
                <Badge className="bg-amber-100 text-amber-800 dark:bg-amber-900 dark:text-amber-200">
                  Pending
                </Badge>
              )}
              <p className="text-xs text-muted-foreground mt-2">
                {invoices.length} invoice{invoices.length !== 1 ? "s" : ""}
              </p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-sm font-medium text-muted-foreground">Assets</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-3xl font-bold">{assets.length}</div>
              <p className="text-xs text-muted-foreground mt-1">Deliverables uploaded</p>
            </CardContent>
          </Card>
        </div>

        {/* Project Details and Notes */}
        <Tabs defaultValue="details" className="w-full">
          <TabsList>
            <TabsTrigger value="details">Details</TabsTrigger>
            <TabsTrigger value="notes">Notes ({notes.length})</TabsTrigger>
            <TabsTrigger value="assets">Assets ({assets.length})</TabsTrigger>
            <TabsTrigger value="invoices">Invoices ({invoices.length})</TabsTrigger>
          </TabsList>

          <TabsContent value="details" className="space-y-4">
            <Card>
              <CardHeader>
                <CardTitle>Project Information</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div>
                  <label className="text-sm font-medium text-muted-foreground">Project Type</label>
                  <p className="mt-1">{project.projectType || "Not specified"}</p>
                </div>
                <div>
                  <label className="text-sm font-medium text-muted-foreground">Description</label>
                  <p className="mt-1 whitespace-pre-wrap">{project.description || "No description"}</p>
                </div>
                <div>
                  <label className="text-sm font-medium text-muted-foreground">Vault Token</label>
                  <p className="mt-1 font-mono text-xs break-all">{project.vaultToken}</p>
                </div>
                <div>
                  <label className="text-sm font-medium text-muted-foreground">Created</label>
                  <p className="mt-1">{new Date(project.createdAt).toLocaleDateString()}</p>
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="notes" className="space-y-4">
            <Card>
              <CardHeader>
                <CardTitle>Add Internal Note</CardTitle>
              </CardHeader>
              <CardContent className="space-y-3">
                <Textarea
                  placeholder="Add a note about this project..."
                  value={newNote}
                  onChange={(e) => setNewNote(e.target.value)}
                  className="min-h-24"
                />
                <Button
                  onClick={handleAddNote}
                  disabled={!newNote.trim() || addNoteMutation.isPending}
                  className="gap-2"
                >
                  <Send className="w-4 h-4" />
                  {addNoteMutation.isPending ? "Adding..." : "Add Note"}
                </Button>
              </CardContent>
            </Card>

            {notes.length > 0 ? (
              <div className="space-y-3">
                {notes.map((note) => (
                  <Card key={note.id}>
                    <CardContent className="pt-6">
                      <p className="whitespace-pre-wrap">{note.content}</p>
                      <p className="text-xs text-muted-foreground mt-3">
                        {new Date(note.createdAt).toLocaleString()}
                      </p>
                    </CardContent>
                  </Card>
                ))}
              </div>
            ) : (
              <Alert>
                <AlertCircle className="h-4 w-4" />
                <AlertDescription>No notes yet</AlertDescription>
              </Alert>
            )}
          </TabsContent>

          <TabsContent value="assets" className="space-y-4">
            {assets.length > 0 ? (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {assets.map((asset) => (
                  <Card key={asset.id}>
                    <CardContent className="pt-6">
                      <div className="space-y-2">
                        <p className="font-medium">{asset.fileName}</p>
                        <Badge className="text-xs">{asset.assetType}</Badge>
                        <p className="text-xs text-muted-foreground">
                          {new Date(asset.createdAt).toLocaleDateString()}
                        </p>
                        <a
                          href={asset.storageUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="text-accent hover:underline text-sm"
                        >
                          View Asset →
                        </a>
                      </div>
                    </CardContent>
                  </Card>
                ))}
              </div>
            ) : (
              <Alert>
                <AlertCircle className="h-4 w-4" />
                <AlertDescription>No assets uploaded yet</AlertDescription>
              </Alert>
            )}
          </TabsContent>

          <TabsContent value="invoices" className="space-y-4">
            <InvoiceManagement projectId={project.id} />
          </TabsContent>
        </Tabs>
      </div>
    </DashboardLayout>
  );
}
