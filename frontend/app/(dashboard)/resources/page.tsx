"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { format } from "date-fns";
import api from "@/lib/axios";
import {
  Plus, Edit2, Users, MapPin, ChevronRight
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Table, TableBody, TableCell, TableHead, TableHeader, TableRow,
} from "@/components/ui/table";
import {
  Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle,
} from "@/components/ui/dialog";
import {
  Textarea
} from "@/components/ui/textarea";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { cn } from "@/lib/utils";

const TYPE_ICONS: Record<string, string> = {
  ROOM: "🛏️",
  HALL: "🏛️",
  BOARDROOM: "💼",
};

export default function ResourcesPage() {
  const router = useRouter();
  const queryClient = useQueryClient();
  const [userRole, setUserRole] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<"resources" | "bookings">("resources");

  // Admin resource modal state
  const [isResourceModalOpen, setIsResourceModalOpen] = useState(false);
  const [isEditMode, setIsEditMode] = useState(false);
  const [currentResourceId, setCurrentResourceId] = useState<string | null>(null);
  const [formData, setFormData] = useState({ name: "", type: "ROOM", capacity: 1, location: "" });

  // Cashier cancel modal state
  const [isCancelModalOpen, setIsCancelModalOpen] = useState(false);
  const [selectedBookingId, setSelectedBookingId] = useState<string | null>(null);
  const [cancelReason, setCancelReason] = useState("");

  useEffect(() => {
    const user = localStorage.getItem("user");
    if (user) setUserRole(JSON.parse(user).role);
  }, []);

  // ── Queries ──────────────────────────────────────────────────
  const { data: resources, isLoading: isLoadingResources } = useQuery({
    queryKey: ["resources"],
    queryFn: async () => (await api.get("/resources")).data.data,
  });

  const { data: bookings, isLoading: isLoadingBookings } = useQuery({
    queryKey: ["bookings"],
    queryFn: async () => (await api.get("/bookings")).data.data,
    enabled: activeTab === "bookings",
  });

  // ── Mutations ─────────────────────────────────────────────────
  const createMutation = useMutation({
    mutationFn: (payload: any) => api.post("/resources", payload),
    onSuccess: () => { queryClient.invalidateQueries({ queryKey: ["resources"] }); closeResourceModal(); },
    onError: (err: any) => alert(err.response?.data?.message || "Failed to create resource"),
  });

  const updateMutation = useMutation({
    mutationFn: ({ id, payload }: { id: string; payload: any }) => api.put(`/resources/${id}`, payload),
    onSuccess: () => { queryClient.invalidateQueries({ queryKey: ["resources"] }); closeResourceModal(); },
    onError: (err: any) => alert(err.response?.data?.message || "Failed to update resource"),
  });

  const cancelMutation = useMutation({
    mutationFn: ({ id, reason }: { id: string; reason: string }) =>
      api.delete(`/bookings/${id}`, { data: { reason } }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["bookings"] });
      setIsCancelModalOpen(false);
      setCancelReason("");
      setSelectedBookingId(null);
    },
    onError: (err: any) => alert(err.response?.data?.message || "Failed to cancel booking"),
  });

  // ── Handlers ─────────────────────────────────────────────────
  const openCreateModal = () => {
    setIsEditMode(false);
    setCurrentResourceId(null);
    setFormData({ name: "", type: "ROOM", capacity: 1, location: "" });
    setIsResourceModalOpen(true);
  };
  const openEditModal = (resource: any) => {
    setIsEditMode(true);
    setCurrentResourceId(resource._id);
    setFormData({ name: resource.name, type: resource.type, capacity: resource.capacity, location: resource.location || "" });
    setIsResourceModalOpen(true);
  };
  const closeResourceModal = () => setIsResourceModalOpen(false);

  const handleResourceSubmit = () => {
    if (!formData.name || !formData.capacity) return alert("Name and Capacity are required.");
    if (isEditMode && currentResourceId) {
      updateMutation.mutate({ id: currentResourceId, payload: formData });
    } else {
      createMutation.mutate(formData);
    }
  };

  const handleCancelClick = (id: string) => {
    setSelectedBookingId(id);
    setIsCancelModalOpen(true);
  };

  const submitCancellation = () => {
    if (!selectedBookingId || !cancelReason.trim()) return;
    cancelMutation.mutate({ id: selectedBookingId, reason: cancelReason });
  };

  // ── Tabs ─────────────────────────────────────────────────────
  const Tab = ({ id, label }: { id: "resources" | "bookings"; label: string }) => (
    <button
      onClick={() => setActiveTab(id)}
      className={cn(
        "px-5 py-2.5 text-sm font-medium rounded-lg transition-all",
        activeTab === id
          ? "bg-indigo-600 text-white shadow-sm"
          : "text-zinc-600 dark:text-zinc-400 hover:bg-zinc-100 dark:hover:bg-zinc-800"
      )}
    >
      {label}
    </button>
  );

  return (
    <div className="space-y-6 animate-in fade-in slide-in-from-bottom-4 duration-500">
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold tracking-tight text-zinc-900 dark:text-zinc-50">
            {userRole === "CASHIER" ? "Book a Room" : "Resources"}
          </h1>
          <p className="text-zinc-500 dark:text-zinc-400 mt-1">
            {userRole === "CASHIER"
              ? "Select a resource to book for a customer."
              : "Manage rooms, halls, and boardrooms available for booking."}
          </p>
        </div>
        <div className="flex items-center gap-2">
          {/* Tab switcher for cashier */}
          {userRole === "CASHIER" && (
            <div className="flex items-center gap-1 p-1 bg-zinc-100 dark:bg-zinc-800/60 rounded-lg">
              <Tab id="resources" label="Resources" />
              <Tab id="bookings" label="My Bookings" />
            </div>
          )}
          {/* Admin add button */}
          {userRole === "ADMIN" && (
            <Button onClick={openCreateModal} className="bg-indigo-600 hover:bg-indigo-700 text-white">
              <Plus className="mr-2 h-4 w-4" /> Add Resource
            </Button>
          )}
        </div>
      </div>

      {/* ── RESOURCES TAB ─────────────────────────────────────── */}
      {(userRole !== "CASHIER" || activeTab === "resources") && (
        userRole === "CASHIER" ? (
          /* Cashier card grid */
          isLoadingResources ? (
            <div className="flex h-32 items-center justify-center">
              <div className="h-8 w-8 animate-spin rounded-full border-4 border-indigo-600 border-t-transparent" />
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
              {resources?.filter((r: any) => r.isActive).map((resource: any) => (
                <button
                  key={resource._id}
                  onClick={() => router.push(`/resources/${resource._id}/book`)}
                  className="text-left group cursor-pointer"
                >
                  <Card className="h-full border-zinc-200 dark:border-zinc-800 dark:bg-zinc-900 shadow-sm hover:shadow-md hover:border-indigo-300 dark:hover:border-indigo-700 transition-all duration-200">
                    <CardHeader className="pb-3">
                      <div className="flex items-start justify-between">
                        <div className="text-3xl mb-2">{TYPE_ICONS[resource.type] || "🏠"}</div>
                        <span className={cn(
                          "text-xs font-semibold px-2.5 py-1 rounded-full",
                          resource.isActive
                            ? "bg-emerald-100 text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-400"
                            : "bg-zinc-100 text-zinc-500 dark:bg-zinc-800 dark:text-zinc-400"
                        )}>
                          {resource.isActive ? "Available" : "Inactive"}
                        </span>
                      </div>
                      <CardTitle className="text-base group-hover:text-indigo-600 dark:group-hover:text-indigo-400 transition-colors">
                        {resource.name}
                      </CardTitle>
                      <CardDescription className="capitalize">{resource.type}</CardDescription>
                    </CardHeader>
                    <CardContent className="pt-0 space-y-2">
                      <div className="flex items-center gap-2 text-sm text-zinc-500 dark:text-zinc-400">
                        <Users className="h-4 w-4" />
                        <span>Capacity: {resource.capacity} people</span>
                      </div>
                      {resource.location && (
                        <div className="flex items-center gap-2 text-sm text-zinc-500 dark:text-zinc-400">
                          <MapPin className="h-4 w-4" />
                          <span>{resource.location}</span>
                        </div>
                      )}
                      <div className="pt-2 flex items-center text-sm font-medium text-indigo-600 dark:text-indigo-400 group-hover:gap-2 gap-1 transition-all">
                        Book now <ChevronRight className="h-4 w-4" />
                      </div>
                    </CardContent>
                  </Card>
                </button>
              ))}
              {!resources?.filter((r: any) => r.isActive).length && (
                <div className="col-span-3 text-center text-zinc-500 py-10">No active resources found.</div>
              )}
            </div>
          )
        ) : (
          /* Admin table view */
          <Card className="border-zinc-200 dark:border-zinc-800 dark:bg-zinc-900 shadow-sm">
            <CardHeader>
              <CardTitle>All Resources</CardTitle>
              <CardDescription>A list of all bookable spaces in the system.</CardDescription>
            </CardHeader>
            <CardContent>
              {isLoadingResources ? (
                <div className="flex h-32 items-center justify-center">
                  <div className="h-8 w-8 animate-spin rounded-full border-4 border-indigo-600 border-t-transparent" />
                </div>
              ) : (
                <div className="rounded-md border border-zinc-200 dark:border-zinc-800 overflow-x-auto">
                  <Table>
                    <TableHeader className="bg-zinc-50 dark:bg-zinc-900/50">
                      <TableRow className="border-zinc-200 dark:border-zinc-800">
                        <TableHead>Name</TableHead>
                        <TableHead>Type</TableHead>
                        <TableHead>Capacity</TableHead>
                        <TableHead>Location</TableHead>
                        <TableHead>Status</TableHead>
                        <TableHead className="text-right">Actions</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {resources?.map((resource: any) => (
                        <TableRow key={resource._id} className="border-zinc-200 dark:border-zinc-800">
                          <TableCell className="font-medium">{resource.name}</TableCell>
                          <TableCell className="capitalize">{resource.type}</TableCell>
                          <TableCell>{resource.capacity} People</TableCell>
                          <TableCell>{resource.location || "N/A"}</TableCell>
                          <TableCell>
                            <span className={cn(
                              "inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-semibold",
                              resource.isActive
                                ? "bg-emerald-100 text-emerald-800 dark:bg-emerald-900/30 dark:text-emerald-400"
                                : "bg-zinc-100 text-zinc-800 dark:bg-zinc-800 dark:text-zinc-400"
                            )}>
                              {resource.isActive ? "Active" : "Inactive"}
                            </span>
                          </TableCell>
                          <TableCell className="text-right">
                            <Button variant="ghost" size="icon" onClick={() => openEditModal(resource)}>
                              <Edit2 className="h-4 w-4 text-zinc-500" />
                            </Button>
                          </TableCell>
                        </TableRow>
                      ))}
                      {!resources?.length && (
                        <TableRow>
                          <TableCell colSpan={6} className="h-24 text-center text-zinc-500">No resources found.</TableCell>
                        </TableRow>
                      )}
                    </TableBody>
                  </Table>
                </div>
              )}
            </CardContent>
          </Card>
        )
      )}

      {/* ── BOOKINGS TAB (Cashier only) ────────────────────────── */}
      {userRole === "CASHIER" && activeTab === "bookings" && (
        <Card className="border-zinc-200 dark:border-zinc-800 dark:bg-zinc-900 shadow-sm">
          <CardHeader>
            <CardTitle>My Bookings</CardTitle>
            <CardDescription>Bookings you have created. You can cancel confirmed ones.</CardDescription>
          </CardHeader>
          <CardContent>
            {isLoadingBookings ? (
              <div className="flex h-32 items-center justify-center">
                <div className="h-8 w-8 animate-spin rounded-full border-4 border-indigo-600 border-t-transparent" />
              </div>
            ) : (
              <div className="rounded-md border border-zinc-200 dark:border-zinc-800 overflow-x-auto">
                <Table>
                  <TableHeader className="bg-zinc-50 dark:bg-zinc-900/50">
                    <TableRow>
                      <TableHead>Booking Ref</TableHead>
                      <TableHead>Customer</TableHead>
                      <TableHead>Resource</TableHead>
                      <TableHead>From</TableHead>
                      <TableHead>To</TableHead>
                      <TableHead>Status</TableHead>
                      <TableHead className="text-right">Actions</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {bookings?.map((booking: any) => (
                      <TableRow key={booking._id} className="border-zinc-200 dark:border-zinc-800">
                        <TableCell className="font-medium">{booking.bookingNumber}</TableCell>
                        <TableCell>
                          <div className="font-medium text-zinc-800 dark:text-zinc-100">{booking.customerId?.fullName || "—"}</div>
                          <div className="text-xs text-zinc-400">{booking.customerId?.email}</div>
                        </TableCell>
                        <TableCell>
                          <div>{booking.resourceId?.name || "—"}</div>
                          <div className="text-xs text-zinc-400 capitalize">{booking.resourceId?.type}</div>
                        </TableCell>
                        <TableCell className="whitespace-nowrap text-sm">
                          {format(new Date(booking.startDateTime), "MMM dd, HH:mm")}
                        </TableCell>
                        <TableCell className="whitespace-nowrap text-sm">
                          {format(new Date(booking.endDateTime), "MMM dd, HH:mm")}
                        </TableCell>
                        <TableCell>
                          <span className={cn(
                            "inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-semibold",
                            booking.status === "CONFIRMED"
                              ? "bg-emerald-100 text-emerald-800 dark:bg-emerald-900/30 dark:text-emerald-400"
                              : "bg-red-100 text-red-800 dark:bg-red-900/30 dark:text-red-400"
                          )}>
                            {booking.status}
                          </span>
                          {booking.cancellationReason && (
                            <div className="text-xs text-red-500 mt-1 max-w-[140px] truncate" title={booking.cancellationReason}>
                              {booking.cancellationReason}
                            </div>
                          )}
                        </TableCell>
                        <TableCell className="text-right">
                          {booking.status === "CONFIRMED" && (
                            <Button variant="destructive" size="sm" onClick={() => handleCancelClick(booking._id)}>
                              Cancel
                            </Button>
                          )}
                        </TableCell>
                      </TableRow>
                    ))}
                    {!bookings?.length && (
                      <TableRow>
                        <TableCell colSpan={7} className="h-24 text-center text-zinc-500">No bookings found.</TableCell>
                      </TableRow>
                    )}
                  </TableBody>
                </Table>
              </div>
            )}
          </CardContent>
        </Card>
      )}

      {/* ── Admin Resource Modal ─────────────────────────────── */}
      <Dialog open={isResourceModalOpen} onOpenChange={setIsResourceModalOpen}>
        <DialogContent className="sm:max-w-[425px]">
          <DialogHeader>
            <DialogTitle>{isEditMode ? "Edit Resource" : "Add New Resource"}</DialogTitle>
            <DialogDescription>
              {isEditMode ? "Update the details of the selected resource." : "Fill in the details to add a new bookable space."}
            </DialogDescription>
          </DialogHeader>
          <div className="grid gap-4 py-4">
            <div className="grid gap-2">
              <label className="text-sm font-medium">Resource Name</label>
              <Input value={formData.name} onChange={(e) => setFormData({ ...formData, name: e.target.value })} placeholder="e.g. Conference Room A" />
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div className="grid gap-2">
                <label className="text-sm font-medium">Type</label>
                <Select value={formData.type} onValueChange={(val) => setFormData({ ...formData, type: val as string })}>
                  <SelectTrigger><SelectValue placeholder="Type" /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="ROOM">Room</SelectItem>
                    <SelectItem value="HALL">Hall</SelectItem>
                    <SelectItem value="BOARDROOM">Boardroom</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="grid gap-2">
                <label className="text-sm font-medium">Capacity</label>
                <Input type="number" min="1" value={formData.capacity} onChange={(e) => setFormData({ ...formData, capacity: parseInt(e.target.value) || 1 })} />
              </div>
            </div>
            <div className="grid gap-2">
              <label className="text-sm font-medium">Location</label>
              <Input value={formData.location} onChange={(e) => setFormData({ ...formData, location: e.target.value })} placeholder="e.g. Floor 2, Building C" />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={closeResourceModal}>Cancel</Button>
            <Button onClick={handleResourceSubmit} disabled={createMutation.isPending || updateMutation.isPending}>
              {isEditMode ? "Save Changes" : "Create Resource"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* ── Cancel Booking Modal ──────────────────────────────── */}
      <Dialog open={isCancelModalOpen} onOpenChange={setIsCancelModalOpen}>
        <DialogContent className="sm:max-w-[425px]">
          <DialogHeader>
            <DialogTitle>Cancel Booking</DialogTitle>
            <DialogDescription>Please provide a reason for this cancellation.</DialogDescription>
          </DialogHeader>
          <div className="py-4">
            <Textarea
              placeholder="e.g. Customer requested cancellation via phone"
              value={cancelReason}
              onChange={(e) => setCancelReason(e.target.value)}
              className="min-h-[100px]"
            />
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setIsCancelModalOpen(false)}>Close</Button>
            <Button
              variant="destructive"
              onClick={submitCancellation}
              disabled={!cancelReason.trim() || cancelMutation.isPending}
            >
              {cancelMutation.isPending ? "Cancelling..." : "Confirm Cancellation"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
