import { useRoute } from "wouter";
import { useEffect, useState } from "react";
import { trpc } from "@/lib/trpc";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Spinner } from "@/components/ui/spinner";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { AlertCircle, Lock, Download, Eye } from "lucide-react";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { toast } from "sonner";

export default function Vault() {
  const [match, params] = useRoute("/vault/:token");
  const token = params?.token || "";
  const [selectedAsset, setSelectedAsset] = useState<number | null>(null);
  const [showPreview, setShowPreview] = useState(false);

  const { data: vaultData, isLoading, error } = trpc.vault.getProject.useQuery(
    { token },
    { enabled: !!token }
  );

  if (!match) return null;

  if (isLoading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-slate-50 to-slate-100 dark:from-slate-950 dark:to-slate-900 flex items-center justify-center">
        <Spinner />
      </div>
    );
  }

  if (error || !vaultData) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-slate-50 to-slate-100 dark:from-slate-950 dark:to-slate-900 flex items-center justify-center p-4">
        <Card className="w-full max-w-md">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <AlertCircle className="w-5 h-5 text-destructive" />
              Access Denied
            </CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-muted-foreground">
              The vault link you're trying to access is invalid or has expired. Please check the link and try again.
            </p>
          </CardContent>
        </Card>
      </div>
    );
  }

  const { project, client, assets, isPaid } = vaultData;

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

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 to-slate-100 dark:from-slate-950 dark:to-slate-900 py-12 px-4">
      <div className="max-w-4xl mx-auto">
        {/* Header */}
        <div className="text-center mb-8">
          <h1 className="text-4xl font-bold mb-2">{project.title}</h1>
          <p className="text-muted-foreground">Project Vault • {client?.name}</p>
        </div>

        {/* Status Card */}
        <Card className="mb-6">
          <CardContent className="pt-6">
            <div className="flex flex-col md:flex-row items-center justify-between gap-4">
              <div>
                <p className="text-sm text-muted-foreground mb-2">Project Status</p>
                <Badge className={getStatusColor(project.status)}>
                  {project.status}
                </Badge>
              </div>
              <div>
                <p className="text-sm text-muted-foreground mb-2">Payment Status</p>
                {isPaid ? (
                  <Badge className="bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200">
                    ✓ Paid
                  </Badge>
                ) : (
                  <Badge className="bg-amber-100 text-amber-800 dark:bg-amber-900 dark:text-amber-200">
                    Pending Payment
                  </Badge>
                )}
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Payment Gate Alert */}
        {!isPaid && (
          <Alert className="mb-6 border-amber-200 bg-amber-50 dark:bg-amber-950 dark:border-amber-800">
            <Lock className="h-4 w-4 text-amber-600" />
            <AlertDescription className="text-amber-800 dark:text-amber-200">
              Payment is required to access project deliverables. Please complete payment to unlock your assets.
            </AlertDescription>
          </Alert>
        )}

        {/* Assets Grid */}
        <div className="space-y-6">
          <div>
            <h2 className="text-2xl font-bold mb-4">Project Assets</h2>
            
            {assets.length > 0 ? (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {assets.map((asset) => (
                  <Card key={asset.id} className="overflow-hidden hover:shadow-lg transition-shadow">
                    <CardContent className="p-0">
                      {/* Asset Preview */}
                      <div className="relative bg-muted aspect-video flex items-center justify-center overflow-hidden group">
                        {asset.mimeType?.startsWith("image/") ? (
                          <>
                            <img
                              src={asset.storageUrl}
                              alt={asset.fileName}
                              className="w-full h-full object-cover"
                              style={{ opacity: isPaid ? 1 : 0.3 }}
                            />
                            {/* Watermark Overlay */}
                            {!isPaid && (
                              <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
                                <div className="text-center">
                                  <Lock className="w-8 h-8 text-gray-400 mx-auto mb-2" />
                                  <p className="text-sm text-gray-500 font-semibold">Payment Required</p>
                                </div>
                              </div>
                            )}
                          </>
                        ) : (
                          <div className="text-center">
                            <AlertCircle className="w-8 h-8 text-muted-foreground mx-auto mb-2" />
                            <p className="text-sm text-muted-foreground">{asset.mimeType || "File"}</p>
                          </div>
                        )}

                        {/* Hover Actions */}
                        {isPaid && (
                          <div className="absolute inset-0 bg-black/50 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center gap-2">
                            <Button
                              size="sm"
                              variant="secondary"
                              onClick={() => {
                                setSelectedAsset(asset.id);
                                setShowPreview(true);
                              }}
                              className="gap-2"
                            >
                              <Eye className="w-4 h-4" />
                              Preview
                            </Button>
                            <a href={asset.storageUrl} download={asset.fileName}>
                              <Button size="sm" variant="secondary" className="gap-2">
                                <Download className="w-4 h-4" />
                                Download
                              </Button>
                            </a>
                          </div>
                        )}
                      </div>

                      {/* Asset Info */}
                      <div className="p-4">
                        <p className="font-semibold truncate">{asset.fileName}</p>
                        <p className="text-xs text-muted-foreground mt-1">
                          {new Date(asset.createdAt).toLocaleDateString()}
                        </p>
                        {!isPaid && (
                          <Button
                            size="sm"
                            variant="outline"
                            className="w-full mt-3 gap-2"
                            disabled
                          >
                            <Lock className="w-4 h-4" />
                            Locked
                          </Button>
                        )}
                        {isPaid && (
                          <a href={asset.storageUrl} download={asset.fileName}>
                            <Button size="sm" className="w-full mt-3 gap-2">
                              <Download className="w-4 h-4" />
                              Download
                            </Button>
                          </a>
                        )}
                      </div>
                    </CardContent>
                  </Card>
                ))}
              </div>
            ) : (
              <Alert>
                <AlertCircle className="h-4 w-4" />
                <AlertDescription>
                  No assets have been uploaded yet. Check back soon!
                </AlertDescription>
              </Alert>
            )}
          </div>

          {/* Project Description */}
          {project.description && (
            <Card>
              <CardHeader>
                <CardTitle>Project Brief</CardTitle>
              </CardHeader>
              <CardContent>
                <p className="whitespace-pre-wrap text-muted-foreground">{project.description}</p>
              </CardContent>
            </Card>
          )}

          {/* Contact Information */}
          <Card>
            <CardHeader>
              <CardTitle>Questions?</CardTitle>
              <CardDescription>Get in touch with us</CardDescription>
            </CardHeader>
            <CardContent>
              <p className="text-muted-foreground">
                If you have any questions about your project or need assistance, please reach out to us at{" "}
                <span className="font-semibold">support@example.com</span>
              </p>
            </CardContent>
          </Card>
        </div>
      </div>

      {/* Asset Preview Dialog */}
      <Dialog open={showPreview} onOpenChange={setShowPreview}>
        <DialogContent className="max-w-2xl">
          <DialogHeader>
            <DialogTitle>Asset Preview</DialogTitle>
          </DialogHeader>
          {selectedAsset && assets.find((a) => a.id === selectedAsset) && (
            <div className="space-y-4">
              <img
                src={assets.find((a) => a.id === selectedAsset)?.storageUrl}
                alt="Asset preview"
                className="w-full rounded-lg"
              />
              <div className="flex gap-2">
                <a
                  href={assets.find((a) => a.id === selectedAsset)?.storageUrl}
                  download={assets.find((a) => a.id === selectedAsset)?.fileName}
                  className="flex-1"
                >
                  <Button className="w-full gap-2">
                    <Download className="w-4 h-4" />
                    Download
                  </Button>
                </a>
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
