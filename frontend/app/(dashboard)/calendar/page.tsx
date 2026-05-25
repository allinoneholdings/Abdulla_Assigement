"use client";

import { useState, useMemo } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { format, addMinutes, setHours, setMinutes, parseISO, isSameDay } from "date-fns";
import { Calendar as CalendarIcon, Clock, Users } from "lucide-react";
import api from "@/lib/axios";

import { Button } from "@/components/ui/button";
import { Calendar } from "@/components/ui/calendar";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { cn } from "@/lib/utils";

// Generate 30-min slots from 08:00 to 20:00
const generateTimeSlots = () => {
  const slots = [];
  let current = setMinutes(setHours(new Date(), 8), 0);
  const end = setMinutes(setHours(new Date(), 20), 0);

  while (current < end) {
    slots.push(current);
    current = addMinutes(current, 30);
  }
  return slots;
};

const TIME_SLOTS = generateTimeSlots();

export default function CalendarPage() {
  const queryClient = useQueryClient();
  const [selectedDate, setSelectedDate] = useState<Date>(new Date());
  const [isBookingModalOpen, setIsBookingModalOpen] = useState(false);
  const [selectedResource, setSelectedResource] = useState<any>(null);
  const [bookingForm, setBookingForm] = useState({
    customerId: "",
    startTime: "",
    endTime: "",
  });

  const [userRole, setUserRole] = useState<string | null>(null);

  useState(() => {
    if (typeof window !== 'undefined') {
      const user = localStorage.getItem("user");
      if (user) {
        setUserRole(JSON.parse(user).role);
      }
    }
  });

  const dateString = format(selectedDate, "yyyy-MM-dd");

  const { data: availability, isLoading: isLoadingAvailability } = useQuery({
    queryKey: ["availability", dateString],
    queryFn: async () => {
      const response = await api.get(`/availability?date=${dateString}`);
      return response.data.data;
    },
  });

  const { data: customers } = useQuery({
    queryKey: ["customers"],
    queryFn: async () => {
      const response = await api.get("/customers");
      return response.data.data;
    },
    enabled: userRole === "CASHIER",
  });

  const createBookingMutation = useMutation({
    mutationFn: async (payload: any) => {
      const response = await api.post("/bookings", payload);
      return response.data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["availability"] });
      queryClient.invalidateQueries({ queryKey: ["bookings"] });
      setIsBookingModalOpen(false);
      setBookingForm({ customerId: "", startTime: "", endTime: "" });
    },
    onError: (error: any) => {
      alert(error.response?.data?.message || "Failed to create booking");
    }
  });

  // Check if a slot overlaps with any booked slots
  const isSlotBooked = (slotTime: Date, bookedSlots: any[]) => {
    const slotStart = new Date(selectedDate);
    slotStart.setHours(slotTime.getHours(), slotTime.getMinutes(), 0, 0);
    
    const slotEnd = addMinutes(slotStart, 30);

    return bookedSlots.some((booking) => {
      const bStart = new Date(booking.start);
      const bEnd = new Date(booking.end);
      // Overlap logic: StartA < EndB and EndA > StartB
      return slotStart < bEnd && slotEnd > bStart;
    });
  };

  const handleSlotClick = (resource: any, slotTime: Date) => {
    if (userRole !== "CASHIER") {
      alert("Only cashiers can make bookings.");
      return;
    }

    const slotStart = new Date(selectedDate);
    slotStart.setHours(slotTime.getHours(), slotTime.getMinutes(), 0, 0);
    
    const slotEnd = addMinutes(slotStart, 30);

    setSelectedResource(resource);
    setBookingForm({
      ...bookingForm,
      startTime: format(slotStart, "HH:mm"),
      endTime: format(slotEnd, "HH:mm"),
    });
    setIsBookingModalOpen(true);
  };

  const handleBookingSubmit = () => {
    if (!bookingForm.customerId || !bookingForm.startTime || !bookingForm.endTime) {
      alert("Please fill all fields");
      return;
    }

    const [startH, startM] = bookingForm.startTime.split(":").map(Number);
    const [endH, endM] = bookingForm.endTime.split(":").map(Number);

    const startDateTime = new Date(selectedDate);
    startDateTime.setHours(startH, startM, 0, 0);

    const endDateTime = new Date(selectedDate);
    endDateTime.setHours(endH, endM, 0, 0);

    if (startDateTime >= endDateTime) {
      alert("End time must be after start time");
      return;
    }

    createBookingMutation.mutate({
      customerId: bookingForm.customerId,
      resourceId: selectedResource._id,
      startDateTime: startDateTime.toISOString(),
      endDateTime: endDateTime.toISOString(),
    });
  };

  return (
    <div className="space-y-6 animate-in fade-in slide-in-from-bottom-4 duration-500">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold tracking-tight text-zinc-900 dark:text-zinc-50">Daily Calendar</h1>
          <p className="text-zinc-500 dark:text-zinc-400 mt-2">
            View resource availability and make bookings for specific time slots.
          </p>
        </div>

        <Popover>
          <PopoverTrigger render={
            <Button
              variant={"outline"}
              className={cn(
                "w-[240px] justify-start text-left font-normal border-zinc-200 dark:border-zinc-800",
                !selectedDate && "text-muted-foreground"
              )}
            />
          }>
            <CalendarIcon className="mr-2 h-4 w-4" />
            {selectedDate ? format(selectedDate, "PPP") : <span>Pick a date</span>}
          </PopoverTrigger>
          <PopoverContent className="w-auto p-0" align="end">
            <Calendar
              mode="single"
              selected={selectedDate}
              onSelect={(date) => date && setSelectedDate(date)}
            />
          </PopoverContent>
        </Popover>
      </div>

      <div className="space-y-6">
        {isLoadingAvailability ? (
          <div className="flex h-32 items-center justify-center">
            <div className="h-8 w-8 animate-spin rounded-full border-4 border-indigo-600 border-t-transparent"></div>
          </div>
        ) : availability?.length === 0 ? (
          <Card className="border-zinc-200 dark:border-zinc-800 dark:bg-zinc-900">
            <CardContent className="flex h-32 items-center justify-center text-zinc-500">
              No resources found for this date.
            </CardContent>
          </Card>
        ) : (
          availability?.map((item: any) => (
            <Card key={item.resource._id} className="border-zinc-200 dark:border-zinc-800 dark:bg-zinc-900 overflow-hidden shadow-sm">
              <CardHeader className="bg-zinc-50 dark:bg-zinc-900/50 pb-4 border-b border-zinc-200 dark:border-zinc-800">
                <div className="flex items-start justify-between">
                  <div>
                    <CardTitle className="text-lg">{item.resource.name}</CardTitle>
                    <CardDescription className="capitalize mt-1 flex items-center">
                      <span className="inline-block w-2 h-2 rounded-full bg-indigo-500 mr-2"></span>
                      {item.resource.type} • {item.resource.capacity} People
                    </CardDescription>
                  </div>
                </div>
              </CardHeader>
              <CardContent className="p-6 overflow-x-auto">
                <div className="min-w-[800px]">
                  <div className="grid gap-1 mb-2" style={{ gridTemplateColumns: 'repeat(24, minmax(0, 1fr))' }}>
                    {TIME_SLOTS.map((slot, i) => (
                      <div key={i} className="text-[10px] text-zinc-500 text-center font-medium">
                        {format(slot, "HH:mm")}
                      </div>
                    ))}
                  </div>
                  <div className="flex gap-1 h-12">
                    {TIME_SLOTS.map((slot, i) => {
                      const isBooked = isSlotBooked(slot, item.bookedSlots);
                      return (
                        <div
                          key={i}
                          onClick={() => !isBooked && handleSlotClick(item.resource, slot)}
                          className={cn(
                            "flex-1 rounded-sm border transition-all",
                            isBooked 
                              ? "bg-red-100 border-red-200 dark:bg-red-900/40 dark:border-red-800/50 cursor-not-allowed" 
                              : "bg-emerald-100 border-emerald-200 dark:bg-emerald-900/40 dark:border-emerald-800/50 cursor-pointer hover:bg-emerald-200 dark:hover:bg-emerald-800/60",
                          )}
                          title={isBooked ? "Booked" : "Available - Click to book"}
                        />
                      );
                    })}
                  </div>
                </div>
              </CardContent>
            </Card>
          ))
        )}
      </div>

      {/* New Booking Modal */}
      <Dialog open={isBookingModalOpen} onOpenChange={setIsBookingModalOpen}>
        <DialogContent className="sm:max-w-[425px]">
          <DialogHeader>
            <DialogTitle>New Booking</DialogTitle>
            <DialogDescription>
              Book <strong>{selectedResource?.name}</strong> for {format(selectedDate, "MMM dd, yyyy")}
            </DialogDescription>
          </DialogHeader>
          <div className="grid gap-4 py-4">
            <div className="grid gap-2">
              <label className="text-sm font-medium">Customer</label>
              <Select 
                value={bookingForm.customerId} 
                onValueChange={(val) => setBookingForm({...bookingForm, customerId: val as string})}
              >
                <SelectTrigger>
                  <SelectValue placeholder="Select a customer" />
                </SelectTrigger>
                <SelectContent>
                  {customers?.map((c: any) => (
                    <SelectItem key={c._id} value={c._id}>
                      {c.fullName} ({c.email})
                    </SelectItem>
                  ))}
                  {(!customers || customers.length === 0) && (
                    <SelectItem value="none" disabled>No customers available</SelectItem>
                  )}
                </SelectContent>
              </Select>
            </div>
            
            <div className="grid grid-cols-2 gap-4">
              <div className="grid gap-2">
                <label className="text-sm font-medium">Start Time</label>
                <Select 
                  value={bookingForm.startTime} 
                  onValueChange={(val) => setBookingForm({...bookingForm, startTime: val as string})}
                >
                  <SelectTrigger>
                    <SelectValue placeholder="Time" />
                  </SelectTrigger>
                  <SelectContent>
                    {TIME_SLOTS.map((s, i) => (
                      <SelectItem key={i} value={format(s, "HH:mm")}>
                        {format(s, "HH:mm")}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="grid gap-2">
                <label className="text-sm font-medium">End Time</label>
                <Select 
                  value={bookingForm.endTime} 
                  onValueChange={(val) => setBookingForm({...bookingForm, endTime: val as string})}
                >
                  <SelectTrigger>
                    <SelectValue placeholder="Time" />
                  </SelectTrigger>
                  <SelectContent>
                    {TIME_SLOTS.map((s, i) => (
                      <SelectItem key={i} value={format(s, "HH:mm")}>
                        {format(s, "HH:mm")}
                      </SelectItem>
                    ))}
                    <SelectItem value="20:30">20:30</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setIsBookingModalOpen(false)}>Cancel</Button>
            <Button onClick={handleBookingSubmit} disabled={createBookingMutation.isPending}>
              {createBookingMutation.isPending ? "Booking..." : "Confirm Booking"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
