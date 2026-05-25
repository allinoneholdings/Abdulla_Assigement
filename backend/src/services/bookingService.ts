import Booking from '../models/BookingModel.js';
import Customer from '../models/CustomerModel.js';
import Resource from '../models/ResourceModel.js';
import { AppError } from '../utils/AppError.js';
import sendEmail from '../utils/sendEmail.js';
import { bookingConfirmationTemplate } from '../utils/emailTemplates.js';
import { generateBookingNumber } from '../utils/generateBookingNumber.js';

export const createBookingService = async (data: any, createdBy: string) => {
  const { customerName, customerEmail, resourceId, startDateTime, endDateTime } = data;

  // Validate required fields
  if (!customerName || !customerEmail) {
    throw new AppError('Customer name and email are required', 400);
  }
  if (!resourceId || !startDateTime || !endDateTime) {
    throw new AppError('Resource, start date/time, and end date/time are required', 400);
  }

  // Find or create the customer by email
  let customer = await Customer.findOne({ email: customerEmail.trim().toLowerCase() });
  if (!customer) {
    customer = await Customer.create({
      fullName: customerName.trim(),
      email: customerEmail.trim().toLowerCase(),
    });
  }

  // Validate resource exists and is active
  const resource = await Resource.findById(resourceId);
  if (!resource) {
    throw new AppError('Resource not found', 404);
  }
  if (!resource.isActive) {
    throw new AppError('Resource is currently inactive and cannot be booked', 400);
  }

  // Prevent double booking — check for any overlap
  const overlappingBooking = await Booking.findOne({
    resourceId,
    status: 'CONFIRMED',
    startDateTime: { $lt: endDateTime },
    endDateTime: { $gt: startDateTime },
  });

  if (overlappingBooking) {
    throw new AppError('This time slot overlaps with an existing booking. Please choose a different time.', 409);
  }

  const bookingNumber = await generateBookingNumber(Booking);

  const booking = await Booking.create({
    bookingNumber,
    customerId: customer._id,
    resourceId,
    startDateTime,
    endDateTime,
    createdBy,
    status: 'CONFIRMED',
  });

  if (!booking) {
    throw new AppError('Failed to create booking', 400);
  }

  // Send confirmation email (non-blocking)
  if (customer.email) {
    try {
      const { html, text } = bookingConfirmationTemplate({
        customerName: customer.fullName,
        bookingNumber: booking.bookingNumber,
        resourceName: resource.name,
        resourceType: resource.type,
        startDateTime,
        endDateTime,
        status: booking.status,
      });

      await sendEmail({
        email: customer.email,
        subject: `Booking Confirmed: ${booking.bookingNumber}`,
        message: text,
        html: html,
      });
    } catch (err) {
      console.error('Confirmation email could not be sent', err);
    }
  }

  return booking;
};

export const getBookingsService = async () => {
  return await Booking.find({})
    .populate('customerId', 'fullName email')
    .populate('resourceId', 'name type location')
    .populate('createdBy', 'name')
    .sort({ createdAt: -1 });
};

export const getBookingByIdService = async (id: string) => {
  const booking = await Booking.findById(id)
    .populate('customerId', 'fullName email')
    .populate('resourceId', 'name type location')
    .populate('createdBy', 'name');

  if (!booking) {
    throw new AppError('Booking not found', 404);
  }

  return booking;
};

export const cancelBookingService = async (id: string, reason: string) => {
  const booking = await Booking.findById(id);

  if (!booking) {
    throw new AppError('Booking not found', 404);
  }

  if (!reason) {
    throw new AppError('Please provide a reason for cancellation', 400);
  }

  booking.status = 'CANCELLED';
  booking.cancellationReason = reason;
  await booking.save();
  
  return booking;
};
