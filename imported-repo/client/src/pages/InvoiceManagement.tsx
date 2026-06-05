import { useState } from "react";
import { trpc } from "@/lib/trpc";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Badge } from "@/components/ui/badge";
import { Spinner } from "@/components/ui/spinner";
import { Plus, Check, X } from "lucide-react";
import { toast } from "sonner";

interface InvoiceManagementProps {
  projectId: number;
}

export default function InvoiceManagement({ projectId }: InvoiceManagementProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [formData, setFormData] = useState({
    invoiceNumber: "",
    amount: "",
    dueDate: "",
  });

  const { data: invoices, isLoading } = trpc.invoices.getProjectInvoices.useQuery({ projectId });

  const utils = trpc.useUtils();

  const createMutation = trpc.invoices.create.useMutation({
    onSuccess: () => {
      toast.success("Invoice created successfully");
      setFormData({ invoiceNumber: "", amount: "", dueDate: "" });
      setIsOpen(false);
      utils.invoices.getProjectInvoices.invalidate({ projectId });
    },
    onError: (error) => {
      toast.error(error.message || "Failed to create invoice");
    },
  });

  const markPaidMutation = trpc.invoices.markAsPaid.useMutation({
    onSuccess: () => {
      toast.success("Invoice marked as paid");
      utils.invoices.getProjectInvoices.invalidate({ projectId });
    },
    onError: (error) => {
      toast.error(error.message || "Failed to mark invoice as paid");
    },
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!formData.invoiceNumber || !formData.amount || !formData.dueDate) {
      toast.error("Please fill in all fields");
      return;
    }

    createMutation.mutate({
      projectId,
      invoiceNumber: formData.invoiceNumber,
      amount: formData.amount,
      dueDate: new Date(formData.dueDate),
    });
  };

  const getStatusColor = (isPaid: boolean) => {
    return isPaid
      ? "bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200"
      : "bg-amber-100 text-amber-800 dark:bg-amber-900 dark:text-amber-200";
  };

  return (
    <Card>
      <CardHeader className="flex flex-row items-center justify-between">
        <div>
          <CardTitle>Invoices</CardTitle>
          <CardDescription>Manage project invoices and payments</CardDescription>
        </div>
        <Dialog open={isOpen} onOpenChange={setIsOpen}>
          <DialogTrigger asChild>
            <Button size="sm" className="gap-2">
              <Plus className="w-4 h-4" />
              New Invoice
            </Button>
          </DialogTrigger>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Create Invoice</DialogTitle>
              <DialogDescription>Add a new invoice for this project</DialogDescription>
            </DialogHeader>
            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="invoiceNumber">Invoice Number</Label>
                <Input
                  id="invoiceNumber"
                  placeholder="INV-001"
                  value={formData.invoiceNumber}
                  onChange={(e) => setFormData({ ...formData, invoiceNumber: e.target.value })}
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="amount">Amount</Label>
                <Input
                  id="amount"
                  type="number"
                  placeholder="1000.00"
                  step="0.01"
                  value={formData.amount}
                  onChange={(e) => setFormData({ ...formData, amount: e.target.value })}
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="dueDate">Due Date</Label>
                <Input
                  id="dueDate"
                  type="date"
                  value={formData.dueDate}
                  onChange={(e) => setFormData({ ...formData, dueDate: e.target.value })}
                />
              </div>

              <Button type="submit" className="w-full" disabled={createMutation.isPending}>
                {createMutation.isPending ? (
                  <>
                    <Spinner className="mr-2 h-4 w-4" />
                    Creating...
                  </>
                ) : (
                  "Create Invoice"
                )}
              </Button>
            </form>
          </DialogContent>
        </Dialog>
      </CardHeader>

      <CardContent>
        {isLoading ? (
          <div className="flex justify-center py-8">
            <Spinner />
          </div>
        ) : invoices && invoices.length > 0 ? (
          <div className="space-y-3">
            {invoices.map((invoice) => (
              <div
                key={invoice.id}
                className="flex items-center justify-between p-4 border rounded-lg hover:bg-muted/50 transition-colors"
              >
                <div className="flex-1">
                  <p className="font-semibold">{invoice.invoiceNumber}</p>
                  <div className="flex items-center gap-3 mt-2">
                    <span className="text-sm text-muted-foreground">
                      ${parseFloat(invoice.amount).toFixed(2)}
                    </span>
                    <Badge className={getStatusColor(invoice.status === "paid")}>
                      {invoice.status === "paid" ? "Paid" : "Pending"}
                    </Badge>
                    <span className="text-xs text-muted-foreground">
                      Due: {new Date(invoice.dueDate).toLocaleDateString()}
                    </span>
                  </div>
                </div>

                {invoice.status !== "paid" && (
                  <Button
                    size="sm"
                    variant="outline"
                    className="gap-2"
                    onClick={() => markPaidMutation.mutate({ invoiceId: invoice.id })}
                    disabled={markPaidMutation.isPending}
                  >
                    {markPaidMutation.isPending ? (
                      <Spinner className="h-4 w-4" />
                    ) : (
                      <>
                        <Check className="w-4 h-4" />
                        Mark Paid
                      </>
                    )}
                  </Button>
                )}
                {invoice.status === "paid" && (
                  <Badge className="bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200">
                    ✓ Paid
                  </Badge>
                )}
              </div>
            ))}
          </div>
        ) : (
          <p className="text-center text-muted-foreground py-8">No invoices yet</p>
        )}
      </CardContent>
    </Card>
  );
}
