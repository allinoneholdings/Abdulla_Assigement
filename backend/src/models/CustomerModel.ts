import mongoose, { Document } from 'mongoose';

export interface ICustomer extends Document {
  fullName: string;
  email: string;
}

const customerSchema = new mongoose.Schema<ICustomer>(
  {
    fullName: {
      type: String,
      required: [true, 'Customer name is required'],
      trim: true,
    },
    email: {
      type: String,
      required: [true, 'Customer email is required'],
      unique: true,
      lowercase: true,
      trim: true,
    },
  },
  {
    timestamps: true,
  }
);

const Customer = mongoose.model<ICustomer>('Customer', customerSchema);

export default Customer;
