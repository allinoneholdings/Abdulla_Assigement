"use client";

import { useEffect, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { format } from "date-fns";
import api from "@/lib/axios";
import {
  Table, TableBody, TableCell, TableHead, TableHeader, TableRow,
} from "@/components/ui/table";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { cn } from "@/lib/utils";

export default function BookingsPage() {
  const [userRole, setUserRole] = useState<string | null>(null);

  useEffect(() => {
    const user = localStorage.getItem("user");
    if (user) setUserRole(JSON.parse(user).role);
  }, []);

  const { data: bookings, isLoading } = useQuery({
    queryKey: ["bookings"],
    queryFn: async () => (await api.get("/bookings")).data.data,
  });

  if (isLoading) {
    return (
      <div className="flex h-full items-center justify-center">
        <div className="h-8 w-8 animate-spin rounded-full border-4 border-indigo-600 border-t-transparent" />
      </div>
    );
  }

  return (
    <div className="space-y-6 animate-in fade-in slide-in-from-bottom-4 duration-500">
      <div>
        <h1 className="text-3xl font-bold tracking-tight text-zinc-900 dark:text-zinc-50">All Bookings</h1>
        <p className="text-zinc-500 dark:text-zinc-400 mt-2">
          {userRole === "ADMIN"
            ? "Read-only overview of all bookings across the system."
            : "All bookings in the system."}
        </p>
      </div>

      <Card className="border-zinc-200 dark:border-zinc-800 dark:bg-zinc-900 shadow-sm">
        <CardHeader>
          <CardTitle>Booking Records</CardTitle>
          <CardDescription>
            {bookings?.length || 0} total booking{bookings?.length !== 1 ? "s" : ""}
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="rounded-md border border-zinc-200 dark:border-zinc-800 overflow-x-auto">
            <Table>
              <TableHeader className="bg-zinc-50 dark:bg-zinc-900/50">
                <TableRow className="border-zinc-200 dark:border-zinc-800">
                  <TableHead>Booking Ref</TableHead>
                  <TableHead>Customer</TableHead>
                  <TableHead>Resource</TableHead>
                  <TableHead>Start</TableHead>
                  <TableHead>End</TableHead>
                  <TableHead>Booked By</TableHead>
                  <TableHead>Status</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {bookings?.map((booking: any) => (
                  <TableRow key={booking._id} className="border-zinc-200 dark:border-zinc-800">
                    <TableCell className="font-medium text-zinc-900 dark:text-zinc-100">
                      {booking.bookingNumber}
                    </TableCell>
                    <TableCell>
                      <div className="font-medium">{booking.customerId?.fullName || "—"}</div>
                      <div className="text-xs text-zinc-400">{booking.customerId?.email}</div>
                    </TableCell>
                    <TableCell>
                      <div>{booking.resourceId?.name || "—"}</div>
                      <div className="text-xs text-zinc-400 capitalize">{booking.resourceId?.type}</div>
                    </TableCell>
                    <TableCell className="whitespace-nowrap text-sm">
                      {format(new Date(booking.startDateTime), "MMM dd, yyyy HH:mm")}
                    </TableCell>
                    <TableCell className="whitespace-nowrap text-sm">
                      {format(new Date(booking.endDateTime), "MMM dd, yyyy HH:mm")}
                    </TableCell>
                    <TableCell className="text-sm text-zinc-500">
                      {booking.createdBy?.name || "—"}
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
                        <div className="text-xs text-red-500 mt-1 max-w-[160px] truncate" title={booking.cancellationReason}>
                          Reason: {booking.cancellationReason}
                        </div>
                      )}
                    </TableCell>
                  </TableRow>
                ))}
                {!bookings?.length && (
                  <TableRow>
                    <TableCell colSpan={7} className="h-24 text-center text-zinc-500">
                      No bookings found.
                    </TableCell>
                  </TableRow>
                )}
              </TableBody>
            </Table>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
