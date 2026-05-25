import mongoose, { Document } from 'mongoose';

export interface IBooking extends Document {
  bookingNumber: string;
  customerId: mongoose.Types.ObjectId;
  resourceId: mongoose.Types.ObjectId;
  startDateTime: Date;
  endDateTime: Date;
  createdBy: mongoose.Types.ObjectId;
  status: 'CONFIRMED' | 'CANCELLED';
  cancellationReason: string;
}

const bookingSchema = new mongoose.Schema<IBooking>(
  {
    bookingNumber: {
      type: String,
      required: true,
      unique: true,
      index: true,
    },
    customerId: {
      type: mongoose.Schema.Types.ObjectId,
      required: true,
      ref: 'Customer',
    },
    resourceId: {
      type: mongoose.Schema.Types.ObjectId,
      required: true,
      ref: 'Resource',
    },
    startDateTime: {
      type: Date,
      required: true,
    },
    endDateTime: {
      type: Date,
      required: true,
    },
    createdBy: {
      type: mongoose.Schema.Types.ObjectId,
      required: true,
      ref: 'User',
    },
    status: {
      type: String,
      enum: ['CONFIRMED', 'CANCELLED'],
      default: 'CONFIRMED',
    },
    cancellationReason: {
      type: String,
      trim: true,
      default: '',
    },
  },
  {
    timestamps: true,
  }
);

bookingSchema.pre('save', async function () {
  if (this.startDateTime >= this.endDateTime) {
    throw new Error('End date and time must be after the start date and time');
  }
});

const Booking = mongoose.model<IBooking>('Booking', bookingSchema);

export default Booking;
