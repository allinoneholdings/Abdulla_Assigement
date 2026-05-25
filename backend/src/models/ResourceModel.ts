import mongoose, { Document } from 'mongoose';

export interface IResource extends Document {
  name: string;
  type: 'ROOM' | 'HALL' | 'BOARDROOM';
  capacity: number;
  location: string;
  isActive: boolean;
}

const resourceSchema = new mongoose.Schema<IResource>(
  {
    name: {
      type: String,
      required: true,
    },
    type: {
      type: String,
      enum: ['ROOM', 'HALL', 'BOARDROOM'],
      required: true,
    },
    capacity: {
      type: Number,
      default: 1,
    },
    location: {
      type: String,
      trim: true,
      default: '',
    },
    isActive: {
      type: Boolean,
      default: true,
    },
  },
  {
    timestamps: true,
  }
);

const Resource = mongoose.model<IResource>('Resource', resourceSchema);

export default Resource;
