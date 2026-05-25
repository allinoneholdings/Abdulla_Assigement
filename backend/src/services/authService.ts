import User from '../models/UserModel.js';
import generateToken from '../utils/generateToken.js';
import { AppError } from '../utils/AppError.js';

export const registerUserService = async (data: any) => {
  const { name, email, password, role } = data;

  const userExists = await User.findOne({ email });

  if (userExists) {
    throw new AppError('User already exists', 400);
  }

  const user = await User.create({
    name,
    email,
    password,
    role: role || 'CASHIER',
  });

  if (!user) {
    throw new AppError('Invalid user data', 400);
  }

  return {
    _id: user._id,
    name: user.name,
    email: user.email,
    role: user.role,
    token: generateToken(user._id),
  };
};

export const loginUserService = async (data: any) => {
  const { email, password } = data;

  const user = await User.findOne({ email }).select('+password');

  if (!user || !(await user.matchPassword(password))) {
    throw new AppError('Invalid email or password', 401);
  }

  return {
    _id: user._id,
    name: user.name,
    email: user.email,
    role: user.role,
    token: generateToken(user._id),
  };
};

export const getUserProfileService = async (userId: string) => {
  const user = await User.findById(userId);

  if (!user) {
    throw new AppError('User not found', 404);
  }

  return {
    _id: user._id,
    name: user.name,
    email: user.email,
    role: user.role,
  };
};

export const getUsersService = async () => {
  const users = await User.find({});
  return users;
};
