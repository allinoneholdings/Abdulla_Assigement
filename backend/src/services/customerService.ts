import Customer from '../models/CustomerModel.js';
import { AppError } from '../utils/AppError.js';

export const createCustomerService = async (data: any) => {
  const { fullName, email } = data;

  if (!fullName || !email) {
    throw new AppError('Customer name and email are required', 400);
  }

  const existing = await Customer.findOne({ email: email.trim().toLowerCase() });
  if (existing) {
    throw new AppError('A customer with this email already exists', 400);
  }

  const customer = await Customer.create({
    fullName: fullName.trim(),
    email: email.trim().toLowerCase(),
  });

  return customer;
};

export const getCustomersService = async () => {
  return await Customer.find({}).sort({ createdAt: -1 });
};

export const getCustomerByIdService = async (id: string) => {
  const customer = await Customer.findById(id);

  if (!customer) {
    throw new AppError('Customer not found', 404);
  }

  return customer;
};

export const searchCustomerService = async (query: string) => {
  if (!query) {
    throw new AppError('Please provide a search query (q)', 400);
  }

  return await Customer.find({
    $or: [
      { email: { $regex: query, $options: 'i' } },
      { fullName: { $regex: query, $options: 'i' } },
    ],
  } as any);
};
