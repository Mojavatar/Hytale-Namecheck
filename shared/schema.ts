// shared/schema.ts
import mongoose, { Schema, Document, Types } from 'mongoose';

// Define TypeScript interfaces
export interface ICheck extends Document {
  query: string;
  results: NameResult[];
  createdAt: Date;
  updatedAt: Date;
}

export interface NameResult {
  name: string;
  status: 'available' | 'taken' | 'reserved' | 'error' | 'rate_limited';
  isOg: boolean;
  ogReason?: string;
  ogType: 'OG' | 'Semi OG' | 'Uncommon' | 'Common';
  points: number;
  checkedAt: string;
}

// Mongoose Schema for Check
const CheckSchema = new Schema<ICheck>(
  {
    query: {
      type: String,
      required: true,
      trim: true,
    },
    results: {
      type: [
        {
          name: { type: String, required: true },
          status: {
            type: String,
            enum: ['available', 'taken', 'reserved', 'error', 'rate_limited'],
            required: true,
          },
          isOg: { type: Boolean, required: true },
          ogReason: String,
          ogType: {
            type: String,
            enum: ['OG', 'Semi OG', 'Uncommon', 'Common'],
            required: true,
          },
          points: { type: Number, required: true },
          checkedAt: { type: String, required: true },
        },
      ],
      required: true,
      default: [],
    },
  },
  {
    timestamps: true, // Automatically adds createdAt and updatedAt
  }
);

// Create and export the Mongoose model
export const CheckModel = mongoose.model<ICheck>('Check', CheckSchema); // Changed from 'Check' to 'CheckModel'

// Export interfaces for use in other parts of the app
export type Check = ICheck;
export type InsertCheck = Omit<ICheck, '_id' | 'createdAt' | 'updatedAt'> & {
  _id?: Types.ObjectId;
};