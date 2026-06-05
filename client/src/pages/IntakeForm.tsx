import { useState } from "react";
import { useLocation } from "wouter";
import { trpc } from "@/lib/trpc";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Spinner } from "@/components/ui/spinner";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { CheckCircle, AlertCircle } from "lucide-react";
import { toast } from "sonner";

export default function IntakeForm() {
  const [, navigate] = useLocation();
  const [formData, setFormData] = useState({
    clientName: "",
    clientEmail: "",
    company: "",
    phone: "",
    projectType: "",
    projectBrief: "",
  });
  const [submitted, setSubmitted] = useState(false);
  const [vaultToken, setVaultToken] = useState("");

  const submitMutation = trpc.intake.submit.useMutation({
    onSuccess: (data) => {
      setSubmitted(true);
      setVaultToken(data.vaultToken);
      toast.success("Project intake submitted successfully!");
    },
    onError: (error) => {
      toast.error(error.message || "Failed to submit intake form");
    },
  });

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!formData.clientName || !formData.clientEmail || !formData.projectType || !formData.projectBrief) {
      toast.error("Please fill in all required fields");
      return;
    }

    submitMutation.mutate(formData);
  };

  if (submitted) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-slate-50 to-slate-100 dark:from-slate-950 dark:to-slate-900 flex items-center justify-center p-4">
        <Card className="w-full max-w-md">
          <CardHeader className="text-center">
            <div className="flex justify-center mb-4">
              <CheckCircle className="w-12 h-12 text-green-600" />
            </div>
            <CardTitle>Project Submitted!</CardTitle>
            <CardDescription>Your project intake has been received</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <Alert>
              <AlertCircle className="h-4 w-4" />
              <AlertDescription>
                Your project has been created and a confirmation email will be sent to <strong>{formData.clientEmail}</strong>
              </AlertDescription>
            </Alert>

            <div className="bg-muted p-4 rounded-lg">
              <p className="text-sm text-muted-foreground mb-2">Your Vault Token:</p>
              <p className="font-mono text-xs break-all bg-background p-2 rounded border">
                {vaultToken}
              </p>
              <Button
                variant="outline"
                size="sm"
                className="mt-2 w-full"
                onClick={() => {
                  navigator.clipboard.writeText(vaultToken);
                  toast.success("Token copied to clipboard");
                }}
              >
                Copy Token
              </Button>
            </div>

            <p className="text-sm text-muted-foreground">
              Our team will review your project and send you updates via email. You can access your project vault using the token above.
            </p>

            <Button className="w-full" onClick={() => navigate("/")}>
              Return Home
            </Button>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 to-slate-100 dark:from-slate-950 dark:to-slate-900 py-12 px-4">
      <div className="max-w-2xl mx-auto">
        {/* Header */}
        <div className="text-center mb-8">
          <h1 className="text-4xl font-bold mb-2">Project Intake</h1>
          <p className="text-muted-foreground">Tell us about your project and we'll get started right away</p>
        </div>

        {/* Form */}
        <Card>
          <CardHeader>
            <CardTitle>Project Details</CardTitle>
            <CardDescription>Please provide information about your project</CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleSubmit} className="space-y-6">
              {/* Client Information */}
              <div className="space-y-4">
                <h3 className="font-semibold">Your Information</h3>
                
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label htmlFor="clientName">Full Name *</Label>
                    <Input
                      id="clientName"
                      name="clientName"
                      placeholder="John Doe"
                      value={formData.clientName}
                      onChange={handleChange}
                      required
                    />
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="clientEmail">Email Address *</Label>
                    <Input
                      id="clientEmail"
                      name="clientEmail"
                      type="email"
                      placeholder="john@example.com"
                      value={formData.clientEmail}
                      onChange={handleChange}
                      required
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label htmlFor="company">Company</Label>
                    <Input
                      id="company"
                      name="company"
                      placeholder="Your Company"
                      value={formData.company}
                      onChange={handleChange}
                    />
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="phone">Phone Number</Label>
                    <Input
                      id="phone"
                      name="phone"
                      placeholder="+1 (555) 000-0000"
                      value={formData.phone}
                      onChange={handleChange}
                    />
                  </div>
                </div>
              </div>

              {/* Project Information */}
              <div className="space-y-4 border-t pt-6">
                <h3 className="font-semibold">Project Details</h3>

                <div className="space-y-2">
                  <Label htmlFor="projectType">Project Type *</Label>
                  <select
                    id="projectType"
                    name="projectType"
                    value={formData.projectType}
                    onChange={handleChange}
                    className="w-full px-3 py-2 border border-input rounded-md bg-background text-foreground"
                    required
                  >
                    <option value="">Select a project type</option>
                    <option value="Logo Design">Logo Design</option>
                    <option value="Brand Identity">Brand Identity</option>
                    <option value="Website Design">Website Design</option>
                    <option value="Packaging Design">Packaging Design</option>
                    <option value="Marketing Materials">Marketing Materials</option>
                    <option value="Social Media Design">Social Media Design</option>
                    <option value="Illustration">Illustration</option>
                    <option value="Photography">Photography</option>
                    <option value="Video Production">Video Production</option>
                    <option value="Other">Other</option>
                  </select>
                </div>

                <div className="space-y-2">
                  <Label htmlFor="projectBrief">Project Brief *</Label>
                  <Textarea
                    id="projectBrief"
                    name="projectBrief"
                    placeholder="Describe your project, goals, and any specific requirements..."
                    value={formData.projectBrief}
                    onChange={handleChange}
                    className="min-h-32"
                    required
                  />
                </div>
              </div>

              {/* Submit Button */}
              <Button
                type="submit"
                size="lg"
                className="w-full"
                disabled={submitMutation.isPending}
              >
                {submitMutation.isPending ? (
                  <>
                    <Spinner className="mr-2 h-4 w-4" />
                    Submitting...
                  </>
                ) : (
                  "Submit Project Intake"
                )}
              </Button>

              <p className="text-xs text-muted-foreground text-center">
                By submitting, you agree to our terms of service and privacy policy
              </p>
            </form>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
