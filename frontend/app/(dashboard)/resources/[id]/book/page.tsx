"use client";

import { useState } from "react";
import { useRouter, useParams } from "next/navigation";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import {
  format, parseISO, addMonths, subMonths, startOfMonth, endOfMonth,
  addMinutes, setHours, setMinutes, isAfter, isBefore, isSameDay, startOfDay,
} from "date-fns";
import { ChevronLeft, ChevronRight, ArrowLeft, Users, MapPin, Clock } from "lucide-react";
import api from "@/lib/axios";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";

// 30-min time slots 00:00 → 23:30 (full 24 hours)
const generateTimeSlots = () => {
  const slots: Date[] = [];
  let cur = setMinutes(setHours(new Date(), 0), 0);
  const end = setMinutes(setHours(new Date(), 23), 30);
  while (cur <= end) { slots.push(new Date(cur)); cur = addMinutes(cur, 30); }
  return slots;
};
const TIME_SLOTS = generateTimeSlots();

type DayStatus = "free" | "partial" | "full";

export default function BookResourcePage() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();
  const queryClient = useQueryClient();

  const [calendarMonth, setCalendarMonth] = useState(new Date());

  const [rangeStart, setRangeStart] = useState<Date | null>(null);
  const [rangeEnd, setRangeEnd] = useState<Date | null>(null);
  const [hoverDay, setHoverDay] = useState<Date | null>(null);
  const [form, setForm] = useState({ startTime: "", endTime: "" });
  const [customer, setCustomer] = useState({ name: "", email: "" });

  const { data: resourceData } = useQuery({
    queryKey: ["resource", id],
    queryFn: async () => {
      const res = await api.get("/resources");
      return (res.data.data as any[]).find((r) => r._id === id) || null;
    },
  });

  // ── Month availability ─────────────────────────────────────────
  const year = calendarMonth.getFullYear();
  const month = calendarMonth.getMonth() + 1;
  // Timezone offset in minutes (negative for UTC+, e.g. IST is -330)
  const tzOffset = new Date().getTimezoneOffset();

  const { data: monthData } = useQuery({
    queryKey: ["month-availability", id, year, month, tzOffset],
    queryFn: async () => {
      const res = await api.get(`/availability/month?resourceId=${id}&year=${year}&month=${month}&tzOffset=${tzOffset}`);
      return res.data.data as { dayStatuses: Record<string, DayStatus> };
    },
  });
  const dayStatuses = monthData?.dayStatuses || {};
  // Debug: log what statuses come back from API
  if (Object.keys(dayStatuses).length > 0) {
    const nonFree = Object.entries(dayStatuses).filter(([,v]) => v !== 'free');
    if (nonFree.length > 0) console.log('[calendar] non-free days:', nonFree);
  }

  // ── Day availability queries (for time slot filtering) ─────────
  const makeDayBounds = (d: Date) => {
    const s = new Date(d); s.setHours(0, 0, 0, 0);
    const e = new Date(d); e.setHours(23, 59, 59, 999);
    return { dayStart: s.toISOString(), dayEnd: e.toISOString() };
  };

  const { data: startDayData } = useQuery({
    queryKey: ["day-av", id, rangeStart ? format(rangeStart, "yyyy-MM-dd") : null],
    queryFn: async () => {
      const { dayStart, dayEnd } = makeDayBounds(rangeStart!);
      const res = await api.get(`/availability/day?resourceId=${id}&dayStart=${encodeURIComponent(dayStart)}&dayEnd=${encodeURIComponent(dayEnd)}`);
      return res.data.data as { bookedSlots: { start: string; end: string }[] };
    },
    enabled: !!rangeStart,
  });

  const { data: endDayData } = useQuery({
    queryKey: ["day-av", id, rangeEnd ? format(rangeEnd, "yyyy-MM-dd") : null],
    queryFn: async () => {
      const { dayStart, dayEnd } = makeDayBounds(rangeEnd!);
      const res = await api.get(`/availability/day?resourceId=${id}&dayStart=${encodeURIComponent(dayStart)}&dayEnd=${encodeURIComponent(dayEnd)}`);
      return res.data.data as { bookedSlots: { start: string; end: string }[] };
    },
    enabled: !!rangeEnd && !isSameDay(rangeEnd, rangeStart ?? new Date(0)),
  });

  const toBookedMins = (dayDate: Date, slots?: { start: string; end: string }[]) => {
    if (!slots?.length) return [];
    const midnight = new Date(dayDate);
    midnight.setHours(0, 0, 0, 0);
    return slots.map(s => ({
      start: Math.max(0,    (parseISO(s.start).getTime() - midnight.getTime()) / 60000),
      end:   Math.min(1440, (parseISO(s.end  ).getTime() - midnight.getTime()) / 60000),
    })).filter(w => w.end > w.start);
  };

  const slotMins = (d: Date) => d.getHours() * 60 + d.getMinutes();
  const strMins  = (t: string) => { const [h, m] = t.split(":").map(Number); return h * 60 + m; };

  // --- Start time rules ---
  const isSingleDay = !rangeEnd;
  const startDayBooked = toBookedMins(rangeStart ?? new Date(), startDayData?.bookedSlots);

  const validStartSlots = TIME_SLOTS.slice(0, -1).filter(s => {
    const m = slotMins(s);
    const notInside = startDayBooked.every(w => m < w.start || m >= w.end);
    if (!notInside) return false;
    if (!isSingleDay) {
      const restIsFree = startDayBooked.every(w => w.start <= m);
      return restIsFree;
    }
    return true;
  });

  // --- End time rules ---
  const effectiveEndDayBooked = rangeEnd
    ? toBookedMins(rangeEnd, endDayData?.bookedSlots)
    : startDayBooked;

  const getValidEndSlots = () => {
    if (!form.startTime) return TIME_SLOTS.slice(1);
    const startM = strMins(form.startTime);

    if (isSingleDay) {
      const cap = effectiveEndDayBooked
        .filter(w => w.start > startM)
        .reduce((min, w) => Math.min(min, w.start), 1440);
      return TIME_SLOTS.filter(s => { const m = slotMins(s); return m > startM && m <= cap; });
    } else {
      const cap = effectiveEndDayBooked
        .filter(w => w.start >= 0)
        .reduce((min, w) => Math.min(min, w.start), 1440);
      return TIME_SLOTS.filter(s => slotMins(s) <= cap && slotMins(s) > 0);
    }
  };
  const validEndSlots = getValidEndSlots();

  // ── Booking mutation ────────────────────────────────────────────
  const createCustomerAndBook = useMutation({
    mutationFn: async () => {
      if (!rangeStart) throw new Error("Please select a start date");
      if (!customer.name.trim() || !customer.email.trim()) throw new Error("Customer name and email are required");
      if (!form.startTime || !form.endTime) throw new Error("Please select start and end times");

      const end = rangeEnd || rangeStart;
      const [sh, sm] = form.startTime.split(":").map(Number);
      const [eh, em] = form.endTime.split(":").map(Number);

      const startDateTime = new Date(rangeStart);
      startDateTime.setHours(sh, sm, 0, 0);
      const endDateTime = new Date(end);
      endDateTime.setHours(eh, em, 0, 0);

      if (startDateTime >= endDateTime) throw new Error("End must be after start");

      return (await api.post("/bookings", {
        customerName: customer.name.trim(),
        customerEmail: customer.email.trim(),
        resourceId: id,
        startDateTime: startDateTime.toISOString(),
        endDateTime: endDateTime.toISOString(),
      })).data;
    },
    onSuccess: () => {
      // Use prefix match so year/month/tzOffset variants are all invalidated
      queryClient.invalidateQueries({ queryKey: ["month-availability", id], exact: false });
      queryClient.invalidateQueries({ queryKey: ["bookings"] });
      alert("Booking confirmed!");
      router.push("/resources");
    },
    onError: (err: any) => alert(err instanceof Error ? err.message : err.response?.data?.message || "Failed"),
  });

  // ── Calendar helpers ───────────────────────────────────────────
  const startPad = startOfMonth(calendarMonth).getDay();
  const daysInMonth = endOfMonth(calendarMonth).getDate();
  const calendarCells: (number | null)[] = [
    ...Array(startPad).fill(null),
    ...Array.from({ length: daysInMonth }, (_, i) => i + 1),
  ];
  const getDateKey = (day: number) =>
    `${year}-${String(month).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
  const toDate = (day: number) => new Date(year, month - 1, day);

  const today = startOfDay(new Date());
  
  // Safe string conversion for API data casing issues
  const getSafeStatus = (day: number) => {
    const raw = dayStatuses[getDateKey(day)];
    return (typeof raw === "string" ? raw.toLowerCase() : "free") as DayStatus;
  };
  
  const isPast = (day: number) => isBefore(toDate(day), today);

  // Range highlighting helpers
  const getRangeEffectiveEnd = () => hoverDay && rangeStart && !rangeEnd ? hoverDay : rangeEnd;

  const isRangeStart = (d: Date) => rangeStart ? isSameDay(d, rangeStart) : false;
  const isRangeEnd = (d: Date) => {
    const end = getRangeEffectiveEnd();
    return end ? isSameDay(d, end) : false;
  };
  const isInRange = (d: Date) => {
    const start = rangeStart;
    const end = getRangeEffectiveEnd();
    if (!start || !end) return false;
    const lo = isBefore(start, end) ? start : end;
    const hi = isAfter(start, end) ? start : end;
    return isAfter(d, lo) && isBefore(d, hi);
  };

  const handleDayClick = (day: number) => {
    const status = getSafeStatus(day);
    if (status === "full" || isPast(day)) return;
    
    const clicked = toDate(day);
    if (!rangeStart || (rangeStart && rangeEnd)) {
      setRangeStart(clicked);
      setRangeEnd(null);
      setForm({ startTime: "", endTime: "" });
    } else {
      if (isSameDay(clicked, rangeStart)) {
        setRangeEnd(null);
      } else if (isBefore(clicked, rangeStart)) {
        setRangeEnd(rangeStart);
        setRangeStart(clicked);
      } else {
        setRangeEnd(clicked);
      }
    }
  };

  const isFormValid =
    rangeStart &&
    form.startTime &&
    form.endTime &&
    customer.name.trim() &&
    customer.email.trim();

  const endLabel = rangeEnd ? format(rangeEnd, "MMM d, yyyy") : null;
  const selectedLabel = rangeStart
    ? isSingleDay
      ? format(rangeStart, "EEEE, MMMM d, yyyy")
      : `${format(rangeStart, "MMM d")} → ${endLabel}`
    : null;

  return (
    <div className="space-y-6 animate-in fade-in slide-in-from-bottom-4 duration-500 max-w-5xl mx-auto">
      {/* Back */}
      <button
        onClick={() => router.push("/resources")}
        className="flex items-center gap-2 text-sm text-zinc-500 hover:text-zinc-900 dark:hover:text-zinc-100 transition-colors"
      >
        <ArrowLeft className="h-4 w-4" /> Back to Resources
      </button>

      {/* Resource banner */}
      {resourceData && (
        <Card className="border-zinc-200 dark:border-zinc-800 dark:bg-zinc-900 shadow-sm">
          <CardContent className="flex flex-wrap items-center gap-6 py-5">
            <div className="text-4xl">
              {resourceData.type === "ROOM" ? "🛏️" : resourceData.type === "HALL" ? "🏛️" : "💼"}
            </div>
            <div>
              <h2 className="text-xl font-bold text-zinc-900 dark:text-zinc-50">{resourceData.name}</h2>
              <p className="text-sm text-zinc-500 capitalize">{resourceData.type}</p>
            </div>
            <div className="flex gap-4 ml-auto flex-wrap">
              <div className="flex items-center gap-1.5 text-sm text-zinc-500">
                <Users className="h-4 w-4" /> Capacity: {resourceData.capacity}
              </div>
              {resourceData.location && (
                <div className="flex items-center gap-1.5 text-sm text-zinc-500">
                  <MapPin className="h-4 w-4" /> {resourceData.location}
                </div>
              )}
              <div className="flex items-center gap-1.5 text-sm text-zinc-500">
                <Clock className="h-4 w-4" /> Available 24 hours
              </div>
            </div>
          </CardContent>
        </Card>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* ── Calendar ─────────────────────────────────────────── */}
        <Card className="border-zinc-200 dark:border-zinc-800 dark:bg-zinc-900 shadow-sm">
          <CardHeader className="pb-3">
            <div className="flex items-center justify-between">
              <div>
                <CardTitle className="text-base">Select Date Range</CardTitle>
                {rangeStart && (
                  <p className="text-xs text-indigo-500 mt-0.5">
                    {!rangeEnd ? "Click another date to set end" : selectedLabel}
                  </p>
                )}
              </div>
              <div className="flex items-center gap-1">
                <button
                  onClick={() => setCalendarMonth(m => subMonths(m, 1))}
                  disabled={startOfMonth(calendarMonth) <= startOfMonth(today)}
                  className="p-1.5 rounded hover:bg-zinc-100 dark:hover:bg-zinc-800 transition-colors disabled:opacity-30 disabled:cursor-not-allowed"
                >
                  <ChevronLeft className="h-4 w-4" />
                </button>
                <span className="text-sm font-semibold w-32 text-center">
                  {format(calendarMonth, "MMMM yyyy")}
                </span>
                <button
                  onClick={() => setCalendarMonth(m => addMonths(m, 1))}
                  className="p-1.5 rounded hover:bg-zinc-100 dark:hover:bg-zinc-800 transition-colors"
                >
                  <ChevronRight className="h-4 w-4" />
                </button>
              </div>
            </div>
          </CardHeader>
          <CardContent>
            {/* Day labels */}
            <div className="grid grid-cols-7 mb-1">
              {["Su", "Mo", "Tu", "We", "Th", "Fr", "Sa"].map(d => (
                <div key={d} className="text-center text-[11px] font-semibold text-zinc-400 py-1">{d}</div>
              ))}
            </div>
            {/* Cells */}
            <div className="grid grid-cols-7">
              {calendarCells.map((day, idx) => {
                if (!day) return <div key={`pad-${idx}`} />;
                const d = toDate(day);
                
                const status = getSafeStatus(day);
                const full = status === "full";
                const partial = status === "partial";
                const past = isPast(day);
                
                const start = isRangeStart(d);
                const endDay = isRangeEnd(d);
                const inRange = isInRange(d);
                const singleSelected = start && !rangeEnd && !hoverDay;
                const isSelected = start || endDay || singleSelected;

                  return (
                  <div key={day} className="relative flex items-center justify-center">
                    {/* Range background strip — only for free days inside range */}
                    {inRange && !full && !partial && (
                      <div className="absolute inset-y-1 inset-x-0 bg-indigo-100 dark:bg-indigo-900/30" />
                    )}
                    {start && (rangeEnd || (hoverDay && !isSameDay(hoverDay, rangeStart!))) && (
                      <div className="absolute inset-y-1 right-0 left-1/2 bg-indigo-100 dark:bg-indigo-900/30" />
                    )}
                    {endDay && rangeStart && !isSameDay(d, rangeStart) && (
                      <div className="absolute inset-y-1 left-0 right-1/2 bg-indigo-100 dark:bg-indigo-900/30" />
                    )}

                    <button
                      disabled={full || past}
                      onClick={() => handleDayClick(day)}
                      onMouseEnter={() => !(full || past) && rangeStart && !rangeEnd && setHoverDay(d)}
                      onMouseLeave={() => setHoverDay(null)}
                      className={cn(
                        "relative z-10 w-9 h-9 flex items-center justify-center text-sm rounded-full transition-all",
                        // Cursor
                        (full || past) ? "cursor-not-allowed" : "cursor-pointer",
                        // One clear colour source — highest priority first
                        isSelected
                          ? "bg-indigo-600 text-white font-bold shadow opacity-100"
                          : full
                          ? "bg-red-200 text-red-800 line-through opacity-60 dark:bg-red-900/60 dark:text-red-300"
                          : partial
                          ? "bg-yellow-200 text-yellow-900 font-semibold dark:bg-yellow-800/60 dark:text-yellow-200"
                          : past
                          ? "text-zinc-700 opacity-40 dark:text-zinc-600"
                          : inRange
                          ? "text-indigo-900 dark:text-indigo-100"
                          : "text-zinc-800 hover:bg-zinc-100 dark:text-zinc-200 dark:hover:bg-zinc-800"
                      )}
                      title={past ? "Past date" : full ? "Fully booked" : partial ? "Partially booked — some slots available" : "Available"}
                    >
                      {day}
                    </button>
                  </div>
                );
              })}
            </div>

            {/* Legend */}
            <div className="flex items-center gap-4 mt-4 pt-3 border-t border-zinc-100 dark:border-zinc-800 flex-wrap">
              <div className="flex items-center gap-1.5 text-xs text-zinc-500">
                <div className="w-3 h-3 rounded-full bg-yellow-200 dark:bg-yellow-700" /> Partial
              </div>
              <div className="flex items-center gap-1.5 text-xs text-zinc-500">
                <div className="w-3 h-3 rounded-full bg-red-200 dark:bg-red-800" /> Full
              </div>
              <div className="flex items-center gap-1.5 text-xs text-zinc-500">
                <div className="w-3 h-3 rounded-full bg-indigo-500" /> Selected range
              </div>
              <button
                onClick={() => { setRangeStart(null); setRangeEnd(null); setForm({ startTime: "", endTime: "" }); }}
                className="ml-auto text-xs text-zinc-400 hover:text-red-500 transition-colors"
              >
                Clear
              </button>
            </div>
          </CardContent>
        </Card>

        {/* ── Booking Form ──────────────────────────────────────── */}
        <Card className="border-zinc-200 dark:border-zinc-800 dark:bg-zinc-900 shadow-sm">
          <CardHeader className="pb-3">
            <CardTitle className="text-base">Booking Details</CardTitle>
            <CardDescription>
              {rangeStart
                ? rangeEnd
                  ? `${format(rangeStart, "MMM d")} → ${format(rangeEnd, "MMM d, yyyy")}`
                  : `${format(rangeStart, "EEEE, MMMM d, yyyy")} (single day)`
                : "Select a date range on the calendar first"}
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-5">

            {/* Times */}
            <div className="grid grid-cols-2 gap-3">
              <div className="grid gap-1.5">
                <label className="text-sm font-medium">
                  {rangeEnd ? "Start Time (day 1)" : "Start Time"}
                </label>
                <Select
                  disabled={!rangeStart}
                  value={form.startTime}
                  onValueChange={(val) => setForm(f => ({ ...f, startTime: val as string, endTime: "" }))}
                >
                  <SelectTrigger><SelectValue placeholder="Select time" /></SelectTrigger>
                  <SelectContent>
                    {validStartSlots.length === 0 ? (
                      <div className="py-2 px-3 text-sm text-zinc-500">No available start times</div>
                    ) : validStartSlots.map((s, i) => (
                      <SelectItem key={i} value={format(s, "HH:mm")}>{format(s, "HH:mm")}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="grid gap-1.5">
                <label className="text-sm font-medium">
                  {rangeEnd ? "End Time (last day)" : "End Time"}
                </label>
                <Select
                  disabled={!rangeStart || !form.startTime}
                  value={form.endTime}
                  onValueChange={(val) => setForm(f => ({ ...f, endTime: val as string }))}
                >
                  <SelectTrigger><SelectValue placeholder="Select time" /></SelectTrigger>
                  <SelectContent>
                    {validEndSlots.length === 0 ? (
                      <div className="py-2 px-3 text-sm text-zinc-500">No available end times</div>
                    ) : validEndSlots.map((s, i) => (
                      <SelectItem key={i} value={format(s, "HH:mm")}>{format(s, "HH:mm")}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>

            <div className="h-px bg-zinc-100 dark:bg-zinc-800" />

            {/* Customer fields */}
            <div className="space-y-3">
              <label className="text-sm font-medium">Customer</label>
              <Input
                placeholder="Full name *"
                value={customer.name}
                onChange={(e) => setCustomer(c => ({ ...c, name: e.target.value }))}
              />
              <Input
                placeholder="Email address *"
                type="email"
                value={customer.email}
                onChange={(e) => setCustomer(c => ({ ...c, email: e.target.value }))}
              />
            </div>

            {/* Submit */}
            <Button
              className="w-full bg-indigo-600 hover:bg-indigo-700 text-white"
              disabled={!isFormValid || createCustomerAndBook.isPending}
              onClick={() => createCustomerAndBook.mutate()}
            >
              {createCustomerAndBook.isPending ? "Confirming..." : "Confirm Booking"}
            </Button>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}