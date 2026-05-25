import Booking from '../models/BookingModel.js';
import Resource from '../models/ResourceModel.js';
import Customer from '../models/CustomerModel.js';

export const getDashboardStatsService = async () => {
  const totalBookings = await Booking.countDocuments();
  const cancelledBookings = await Booking.countDocuments({ status: 'CANCELLED' });

  const startOfToday = new Date();
  startOfToday.setHours(0, 0, 0, 0);
  
  const endOfToday = new Date();
  endOfToday.setHours(23, 59, 59, 999);

  const todayBookings = await Booking.countDocuments({
    createdAt: {
      $gte: startOfToday,
      $lte: endOfToday,
    },
  });

  const activeResources = await Resource.countDocuments({ isActive: true });
  const totalCustomers = await Customer.countDocuments();

  return {
    totalBookings,
    todayBookings,
    activeResources,
    cancelledBookings,
    totalCustomers,
  };
};

export const getBookingsOverviewService = async () => {
  const recentBookings = await Booking.find({})
    .sort({ createdAt: -1 })
    .limit(10)
    .populate('customerId', 'fullName email')
    .populate('resourceId', 'name type');

  const confirmedCount = await Booking.countDocuments({ status: 'CONFIRMED' });
  const cancelledCount = await Booking.countDocuments({ status: 'CANCELLED' });

  return {
    recentBookings,
    statusBreakdown: {
      confirmed: confirmedCount,
      cancelled: cancelledCount,
    },
  };
};
