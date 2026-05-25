import { Model } from 'mongoose';
import { IBooking } from '../models/BookingModel.js';

export const generateBookingNumber = async (BookingModel: Model<IBooking>): Promise<string> => {
  const now = new Date();
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, '0');
  const day = String(now.getDate()).padStart(2, '0');

  const dateString = `${year}${month}${day}`;
  const prefix = `BK-${dateString}-`;

  const lastBooking = await BookingModel.findOne({
    bookingNumber: { $regex: `^${prefix}` },
  })
    .sort({ bookingNumber: -1 })
    .select('bookingNumber');

  let sequence = 1;

  if (lastBooking && lastBooking.bookingNumber) {
    const lastSequenceStr = lastBooking.bookingNumber.split('-')[2];
    const lastSequence = parseInt(lastSequenceStr, 10);

    if (!isNaN(lastSequence)) {
      sequence = lastSequence + 1;
    }
  }

  const paddedSequence = String(sequence).padStart(4, '0');

  return `${prefix}${paddedSequence}`;
};
