import { useAuth } from "@/_core/hooks/useAuth";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { ArrowRight, FileText, Lock, BarChart3, Bell } from "lucide-react";
import { Link, useLocation } from "wouter";
import { getLoginUrl } from "@/const";

export default function Home() {
  const { user, loading, logout } = useAuth();
  const [, navigate] = useLocation();

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 to-slate-100 dark:from-slate-950 dark:to-slate-900">
      {/* Navigation */}
      <nav className="border-b bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60">
        <div className="container max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 bg-accent rounded-lg flex items-center justify-center">
              <span className="text-white font-bold text-sm">WO</span>
            </div>
            <span className="font-bold text-lg">Wiscode OS</span>
          </div>

          <div className="flex items-center gap-4">
            {loading ? (
              <div className="h-10 w-20 bg-muted rounded animate-pulse" />
            ) : user ? (
              <>
                <span className="text-sm text-muted-foreground">{user.name || user.email}</span>
                {user.role === "admin" && (
                  <Link href="/admin">
                    <Button variant="outline" size="sm">
                      Admin Panel
                    </Button>
                  </Link>
                )}
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => {
                    logout();
                    navigate("/");
                  }}
                >
                  Logout
                </Button>
              </>
            ) : (
              <a href={getLoginUrl()}>
                <Button size="sm">Sign In</Button>
              </a>
            )}
          </div>
        </div>
      </nav>

      {/* Hero Section */}
      <section className="container max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-20">
        <div className="text-center max-w-3xl mx-auto mb-12">
          <h1 className="text-5xl md:text-6xl font-bold mb-6">
            Project Management
            <span className="text-accent"> Made Simple</span>
          </h1>
          <p className="text-xl text-muted-foreground mb-8">
            Wiscode OS is a complete platform for managing creative projects, tracking payments, and delivering assets securely to your clients.
          </p>
          <div className="flex flex-col sm:flex-row gap-4 justify-center">
            <Link href="/intake">
              <Button size="lg" className="gap-2">
                Start a Project <ArrowRight className="w-4 h-4" />
              </Button>
            </Link>
            {user?.role === "admin" && (
              <Link href="/admin">
                <Button size="lg" variant="outline" className="gap-2">
                  Go to Admin Panel <ArrowRight className="w-4 h-4" />
                </Button>
              </Link>
            )}
          </div>
        </div>

        {/* Features Grid */}
        <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-6 mt-16">
          <Card>
            <CardHeader>
              <FileText className="w-8 h-8 text-accent mb-2" />
              <CardTitle>Project Intake</CardTitle>
            </CardHeader>
            <CardContent>
              <CardDescription>
                Simple intake forms to capture project briefs, client details, and requirements.
              </CardDescription>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <BarChart3 className="w-8 h-8 text-accent mb-2" />
              <CardTitle>Admin Dashboard</CardTitle>
            </CardHeader>
            <CardContent>
              <CardDescription>
                Manage all projects, track status, and monitor key metrics at a glance.
              </CardDescription>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <Lock className="w-8 h-8 text-accent mb-2" />
              <CardTitle>Secure Vault</CardTitle>
            </CardHeader>
            <CardContent>
              <CardDescription>
                Token-based access to client vaults with payment gates and watermarking.
              </CardDescription>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <Bell className="w-8 h-8 text-accent mb-2" />
              <CardTitle>Notifications</CardTitle>
            </CardHeader>
            <CardContent>
              <CardDescription>
                Automated email notifications for submissions, updates, and payments.
              </CardDescription>
            </CardContent>
          </Card>
        </div>

        {/* How It Works */}
        <div className="mt-20 max-w-3xl mx-auto">
          <h2 className="text-3xl font-bold text-center mb-12">How It Works</h2>
          <div className="space-y-8">
            <div className="flex gap-6">
              <div className="flex-shrink-0">
                <div className="flex items-center justify-center h-12 w-12 rounded-lg bg-accent text-white font-bold">
                  1
                </div>
              </div>
              <div>
                <h3 className="text-lg font-semibold mb-2">Client Submits Project</h3>
                <p className="text-muted-foreground">
                  Clients fill out a simple intake form with their project details and requirements.
                </p>
              </div>
            </div>

            <div className="flex gap-6">
              <div className="flex-shrink-0">
                <div className="flex items-center justify-center h-12 w-12 rounded-lg bg-accent text-white font-bold">
                  2
                </div>
              </div>
              <div>
                <h3 className="text-lg font-semibold mb-2">Admin Reviews & Manages</h3>
                <p className="text-muted-foreground">
                  Your team reviews the project, uploads assets, and manages the workflow from the admin dashboard.
                </p>
              </div>
            </div>

            <div className="flex gap-6">
              <div className="flex-shrink-0">
                <div className="flex items-center justify-center h-12 w-12 rounded-lg bg-accent text-white font-bold">
                  3
                </div>
              </div>
              <div>
                <h3 className="text-lg font-semibold mb-2">Payment Confirmation</h3>
                <p className="text-muted-foreground">
                  Once payment is confirmed, clients can access their secure vault with all deliverables.
                </p>
              </div>
            </div>

            <div className="flex gap-6">
              <div className="flex-shrink-0">
                <div className="flex items-center justify-center h-12 w-12 rounded-lg bg-accent text-white font-bold">
                  4
                </div>
              </div>
              <div>
                <h3 className="text-lg font-semibold mb-2">Client Downloads Assets</h3>
                <p className="text-muted-foreground">
                  Clients access their vault page using a secure token and download their final deliverables.
                </p>
              </div>
            </div>
          </div>
        </div>

        {/* CTA Section */}
        <div className="mt-20 bg-accent rounded-lg p-12 text-center text-white">
          <h2 className="text-3xl font-bold mb-4">Ready to Get Started?</h2>
          <p className="text-lg opacity-90 mb-8">
            Submit your project intake form and we'll get to work right away.
          </p>
          <Link href="/intake">
            <Button size="lg" variant="secondary" className="gap-2">
              Start Your Project <ArrowRight className="w-4 h-4" />
            </Button>
          </Link>
        </div>
      </section>

      {/* Footer */}
      <footer className="border-t mt-20 py-8">
        <div className="container max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col md:flex-row items-center justify-between">
            <div className="flex items-center gap-2 mb-4 md:mb-0">
              <div className="w-6 h-6 bg-accent rounded flex items-center justify-center">
                <span className="text-white font-bold text-xs">WO</span>
              </div>
              <span className="font-semibold">Wiscode OS</span>
            </div>
            <p className="text-sm text-muted-foreground">
              © 2026 Wiscode OS. All rights reserved.
            </p>
          </div>
        </div>
      </footer>
    </div>
  );
}
