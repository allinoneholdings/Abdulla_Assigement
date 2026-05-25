import Booking from '../models/BookingModel.js';
import Resource from '../models/ResourceModel.js';
import { AppError } from '../utils/AppError.js';

const calculateAvailableSlots = (startOfDay: Date, endOfDay: Date, bookedSlots: any[]) => {
  bookedSlots.sort((a, b) => a.startDateTime - b.startDateTime);

  const availableSlots = [];
  let currentStart = startOfDay;

  for (const slot of bookedSlots) {
    const slotStart = new Date(Math.max(slot.startDateTime.getTime(), startOfDay.getTime()));
    const slotEnd = new Date(Math.min(slot.endDateTime.getTime(), endOfDay.getTime()));

    if (currentStart < slotStart) {
      availableSlots.push({
        start: currentStart,
        end: slotStart,
      });
    }
    if (currentStart < slotEnd) {
      currentStart = slotEnd;
    }
  }

  if (currentStart < endOfDay) {
    availableSlots.push({
      start: currentStart,
      end: endOfDay,
    });
  }

  return availableSlots;
};

export const checkAvailabilityService = async (date: string, resourceType?: string) => {
  if (!date) {
    throw new AppError('Please provide a date query parameter (YYYY-MM-DD)', 400);
  }

  // Create date boundaries for the given date (Local timezone assumed or UTC)
  const queryDate = new Date(date);
  if (isNaN(queryDate.getTime())) {
    throw new AppError('Invalid date format', 400);
  }

  const startOfDay = new Date(queryDate.setUTCHours(0, 0, 0, 0));
  const endOfDay = new Date(queryDate.setUTCHours(23, 59, 59, 999));

  // Build resource query
  const resourceQuery: any = { isActive: true };
  if (resourceType) {
    resourceQuery.type = resourceType;
  }

  // 1. Fetch active resources
  const resources = await Resource.find(resourceQuery);

  if (!resources || resources.length === 0) {
    return [];
  }

  const resourceIds = resources.map((r) => r._id);

  // 2. Fetch confirmed bookings overlapping with this day for these resources
  const bookings = await Booking.find({
    resourceId: { $in: resourceIds },
    status: 'CONFIRMED',
    startDateTime: { $lt: endOfDay },
    endDateTime: { $gt: startOfDay },
  });

  // Group bookings by resourceId
  const bookingsByResource: Record<string, any[]> = {};
  bookings.forEach((booking) => {
    const rId = booking.resourceId.toString();
    if (!bookingsByResource[rId]) {
      bookingsByResource[rId] = [];
    }
    bookingsByResource[rId].push({
      startDateTime: new Date(booking.startDateTime),
      endDateTime: new Date(booking.endDateTime),
      bookingNumber: booking.bookingNumber,
    });
  });

  // 3. Format the response for the calendar UI
  const availabilityData = resources.map((resource) => {
    const rId = resource._id.toString();
    const bookedSlots = bookingsByResource[rId] || [];
    
    const availableSlots = calculateAvailableSlots(startOfDay, endOfDay, bookedSlots);

    return {
      resource: {
        _id: resource._id,
        name: resource.name,
        type: resource.type,
        capacity: resource.capacity,
        location: resource.location,
      },
      bookedSlots: bookedSlots.map((slot) => ({
        start: slot.startDateTime,
        end: slot.endDateTime,
      })),
      availableSlots,
    };
  });

  return availabilityData;
};

// Day status: 'free' | 'partial' | 'full'
// tzOffset: JS Date.prototype.getTimezoneOffset() — negative for UTC+ zones (e.g. IST = -330)
const DAY_TOTAL_MINUTES = 24 * 60; // 1440

export const getMonthAvailabilityService = async (
  resourceId: string,
  year: number,
  month: number, // 1-indexed
  tzOffset: number = 0  // in minutes, JS convention (IST = -330)
) => {
  if (!resourceId || isNaN(year) || isNaN(month)) {
    throw new AppError('Please provide resourceId, year, and month', 400);
  }

  const resource = await Resource.findById(resourceId);
  if (!resource) throw new AppError('Resource not found', 404);

  // tzOffsetMs: JS getTimezoneOffset() is negative for UTC+ zones (IST = -330 min)
  // Local midnight in UTC = UTC midnight + tzOffsetMs
  // e.g. IST: tzOffset=-330 → tzOffsetMs=-19800000
  //   UTC midnight + (-19800000) = previous day 18:30 UTC = 00:00 IST ✓
  const tzOffsetMs = tzOffset * 60 * 1000;

  // Helper: local midnight of a given local calendar day → UTC Date
  const localMidnight = (y: number, m: number, d: number): Date => {
    // UTC 00:00 of that calendar day, shifted by tzOffset to get local midnight
    const utcMidnight = Date.UTC(y, m - 1, d, 0, 0, 0, 0) + tzOffsetMs;
    return new Date(utcMidnight);
  };

  const daysInMonth = new Date(year, month, 0).getDate();

  // Fetch bookings that overlap the entire month (using local-timezone month bounds)
  const monthStart = localMidnight(year, month, 1);
  const monthEnd   = new Date(localMidnight(year, month, daysInMonth).getTime() + DAY_TOTAL_MINUTES * 60 * 1000);

  const bookings = await Booking.find({
    resourceId,
    status: 'CONFIRMED',
    startDateTime: { $lt: monthEnd },
    endDateTime: { $gt: monthStart },
  });

  console.log(`[availability] resourceId=${resourceId} year=${year} month=${month} tzOffset=${tzOffset}`);
  console.log(`[availability] monthStart=${monthStart.toISOString()} monthEnd=${monthEnd.toISOString()}`);
  console.log(`[availability] bookings found: ${bookings.length}`);
  bookings.forEach(b => {
    console.log(`  booking: ${new Date(b.startDateTime as Date).toISOString()} → ${new Date(b.endDateTime as Date).toISOString()} status=${b.status}`);
  });

  const dayStatuses: Record<string, 'free' | 'partial' | 'full'> = {};

  for (let day = 1; day <= daysInMonth; day++) {
    const dayStart = localMidnight(year, month, day);
    const dayEnd   = new Date(dayStart.getTime() + DAY_TOTAL_MINUTES * 60 * 1000);

    // Sum overlap minutes for this local calendar day
    let bookedMinutes = 0;
    for (const booking of bookings) {
      const bStart = new Date(booking.startDateTime as Date);
      const bEnd   = new Date(booking.endDateTime   as Date);

      const overlapStart = Math.max(bStart.getTime(), dayStart.getTime());
      const overlapEnd   = Math.min(bEnd.getTime(),   dayEnd.getTime());

      if (overlapStart < overlapEnd) {
        bookedMinutes += (overlapEnd - overlapStart) / 60000;
      }
    }

    const dateKey = `${year}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
    let status: 'free' | 'partial' | 'full';
    if (bookedMinutes === 0) {
      status = 'free';
    } else if (bookedMinutes >= DAY_TOTAL_MINUTES) {
      status = 'full';
    } else {
      status = 'partial';
    }
    if (bookedMinutes > 0) {
      console.log(`  day ${dateKey}: bookedMinutes=${bookedMinutes} → ${status} | dayStart=${dayStart.toISOString()} dayEnd=${dayEnd.toISOString()}`);
    }
    dayStatuses[dateKey] = status;
  }

  return { resourceId, year, month, dayStatuses };
};


// Returns confirmed booked slots for a resource within a UTC time window
export const getDayAvailabilityService = async (
  resourceId: string,
  dayStart: string,
  dayEnd: string
) => {
  if (!resourceId || !dayStart || !dayEnd) {
    throw new AppError('resourceId, dayStart, and dayEnd are required', 400);
  }

  const dayStartDate = new Date(dayStart);
  const dayEndDate   = new Date(dayEnd);

  if (isNaN(dayStartDate.getTime()) || isNaN(dayEndDate.getTime())) {
    throw new AppError('Invalid date format', 400);
  }

  const resource = await Resource.findById(resourceId);
  if (!resource) throw new AppError('Resource not found', 404);

  const bookings = await Booking.find({
    resourceId,
    status: 'CONFIRMED',
    startDateTime: { $lt: dayEndDate },
    endDateTime:   { $gt: dayStartDate },
  }).sort({ startDateTime: 1 });

  return {
    resourceId,
    bookedSlots: bookings.map(b => ({
      start: (b.startDateTime as Date).toISOString(),
      end:   (b.endDateTime   as Date).toISOString(),
    })),
  };
};
