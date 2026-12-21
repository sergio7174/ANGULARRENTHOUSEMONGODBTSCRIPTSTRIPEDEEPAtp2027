// backend/controllers/admindashboardController.ts

import { Request, Response } from "express";
import User from "../models/user";
import Booking from "../models/booking";
import House from "../models/houses";

// Type for the aggregation result from the $group stage
interface UserCountAggregation {
  _id: string;
  count: number;
}

interface FundsAggregation {
  _id: null;
  totalFunds: number;
}

export const getDashboardStats = async (req: Request, res: Response): Promise<any> => {
  try {
    // 1. Get counts from USER collection using aggregation for efficiency
    const userCounts = await User.aggregate<UserCountAggregation>([
      {
        $group: {
          _id: "$role",
          count: { $sum: 1 }
        }
      }
    ]);

    // Map the aggregation result to a readable format
    const stats = {
      tenants: 0,
      admins: 0,
      owners: 0,
      activeContracts: 0,
      incomingFunds: 0,
      maintenanceRequests: 0,
      activeUsersCount: 0
    };

    stats.activeUsersCount = await User.countDocuments({
      role: { $in: ['Admin', 'Owner', 'Tenant'] }
    });

    userCounts.forEach(item => {
      if (item._id === 'Tenant') stats.tenants = item.count;
      if (item._id === 'Admin') stats.admins = item.count;
      if (item._id === 'Owner') stats.owners = item.count;
    });

    // 2. ACTIVE CONTRACTS: Counts where contract is true
    stats.activeContracts = await Booking.countDocuments({ contract: true });

    // 3. INCOMING FUNDS: Sum of RentPrice or initialAmountToPay where status is 'Paid' / 'Completed'
    const fundsResult = await Booking.aggregate<FundsAggregation>([
      { 
        $match: { 
          $or: [
            { initialAmountToPayStatus: 'Paid' },
            { lastPaymentStatus: 'Completed' }
          ]
        }
      },
      {
        $group: {
          _id: null,
          totalFunds: { $sum: "$RentPrice" }
        }
      }
    ]);
    stats.incomingFunds = fundsResult.length > 0 ? fundsResult[0].totalFunds : 0;

    // 4. NUMBER OF MAINTENANCE REQUESTS: Filter out 'None' statuses
    stats.maintenanceRequests = await Booking.countDocuments({
      maintenaceRequestStatus: { $in: ['Pending', 'In Progress'] }
    });

    console.log("Estoy en adminDashboardController - line 66 - stats.maintenanceRequests: " + stats.maintenanceRequests);
    console.log("Estoy en adminDashboardController - line 67 - stats.incomingFunds: " + stats.incomingFunds);
    console.log("Estoy en adminDashboardController - line 68 - stats.tenants: " + stats.tenants);
    console.log("Estoy en adminDashboardController - line 69 - stats.admins: " + stats.admins);
    console.log("Estoy en adminDashboardController - line 70 - stats.owners: " + stats.owners);
    console.log("Estoy en adminDashboardController - line 71 - stats.activeContracts: " + stats.activeContracts);
    console.log("Estoy en adminDashboardController - line 72 - stats.activeUsersCount: " + stats.activeUsersCount);

    return res.status(200).json({ success: true, data: stats });

  } catch (error: any) {
    return res.status(500).json({ 
      success: false, 
      message: "Error fetching dashboard data", 
      error: error.message 
    });
  }
};

// 1. Get 12 Latest Houses Created
export const getLatestCreatedHouses = async (req: Request, res: Response): Promise<any> => {
  try {
    const latestHouses = await House.find({})
      .sort({ createdAt: -1 }) // Sort by newest first
      .limit(12);              // Limit results to 12 documents

    return res.status(200).json({
      success: true,
      data: latestHouses
    });
  } catch (error: any) {
    return res.status(500).json({
      success: false,
      message: "Error fetching latest created houses",
      error: error.message
    });
  }
};

// 2. Get 12 Latest Houses Booked
export const getLatestBookedHouses = async (req: Request, res: Response): Promise<any> => {
  try {
    const latestBookings = await Booking.find({})
      .sort({ bookedAt: -1 }) // Sort by newest bookings first
      .limit(12);             // Limit results to 12 documents

    return res.status(200).json({
      success: true,
      data: latestBookings
    });
  } catch (error: any) {
    return res.status(500).json({
      success: false,
      message: "Error fetching latest booked houses",
      error: error.message
    });
  }
};

// function to get the latest maintenance requests
export const getLatestMaintenanceRequests = async (req: Request, res: Response): Promise<any> => {
  console.log("Im at admindashboardcontroller - line 128 - getLatestMaintenanceRequests ");
  try {
    const latestRequests = await Booking.find({
      maintenaceRequestStatus: { $ne: 'None' }
    })
    .sort({ updatedAt: -1 })
    .limit(12);

    return res.status(200).json({
      success: true,
      data: latestRequests
    });
  } catch (error: any) {
    return res.status(500).json({
      success: false,
      message: "Error fetching maintenance requests",
      error: error.message
    });
  }
};

// function to get the all maintenance requests
export const getallMaintenanceRequests = async (req: Request, res: Response): Promise<any> => {
  console.log("Im at admindashboardcontroller - line 152 - getalltMaintenanceRequests ");
  try {
    const latestRequests = await Booking.find({
      maintenaceRequestStatus: { $ne: 'None' }
    })
    .sort({ updatedAt: -1 });

    return res.status(200).json({
      success: true,
      data: latestRequests
    });
  } catch (error: any) {
    return res.status(500).json({
      success: false,
      message: "Error fetching maintenance requests",
      error: error.message
    });
  }
};