import { Request, Response } from "express";
import Booking from "../models/booking";
import User from "../models/user";
import House from "../models/houses";
import crypto from "crypto";
import mongoose from "mongoose";


interface AgentCreateBookingPayload {
  ownerId?: string;
  ownerfullname?: string;
  owneremail?: string;
  tenantId?: string;
  tenantfullname?: string;
  tenantemail?: string;
  houseId?: string;
  houseCode?: string;
  state?: string;
  city?: string;
  street?: string;
  image?: string;
  RentPrice?: number | string;
  checkIn?: string;
  checkOut?: string;
  approvalNote?: string;
}

function readHeaderString(req: Request, name: string): string | null {
  const raw = req.header(name);
  if (!raw) return null;
  const trimmed = raw.trim();
  return trimmed.length > 0 ? trimmed : null;
}

function verifyAgentInternalKey(providedKey: string | null): void {
  const expected = (
    process.env.AGENT_INTERNAL_API_KEY ||
    process.env.AGENT_INTERNAL_KEY ||
    ""
  ).trim();

  if (!expected) {
    const err = new Error("AGENT_INTERNAL_API_KEY is not configured");
    (err as any).statusCode = 503;
    throw err;
  }

  if (!providedKey) {
    const err = new Error("Invalid or missing X-Agent-Internal-Key");
    (err as any).statusCode = 401;
    throw err;
  }

  const a = Buffer.from(providedKey, "utf8");
  const b = Buffer.from(expected, "utf8");
  if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) {
    const err = new Error("Invalid or missing X-Agent-Internal-Key");
    (err as any).statusCode = 401;
    throw err;
  }
}

function parseObjectIdOrNull(value?: string | null): mongoose.Types.ObjectId | null {
  if (!value) return null;
  const trimmed = value.trim();
  if (!mongoose.Types.ObjectId.isValid(trimmed)) return null;
  return new mongoose.Types.ObjectId(trimmed);
}

function parseIsoDateOrDefault(value: string | undefined, fallback: Date): Date {
  if (!value) return fallback;
  const parsed = new Date(value);
  return Number.isNaN(parsed.getTime()) ? fallback : parsed;
}

function selectTenantId(
  headerUserId: string | null,
  payloadTenantId?: string
): string | null {
  const candidate = (headerUserId || payloadTenantId || "").trim();
  return candidate.length > 0 ? candidate : null;
}

async function resolveTenantIdentity(
  tenantIdStr: string | null,
  fallbackFullname?: string,
  fallbackEmail?: string
): Promise<{
  tenantId: mongoose.Types.ObjectId | string | null;
  tenantfullname: string;
  tenantemail: string;
}> {
  let fullname = (fallbackFullname || "").trim();
  let email = (fallbackEmail || "").trim();
  const objectId = parseObjectIdOrNull(tenantIdStr);

  if (objectId && User) {
    const userDoc: any = await User.findById(objectId).lean().exec();
    if (userDoc) {
      fullname = fullname || userDoc.fullname || userDoc.fullName || userDoc.name || "";
      email = email || userDoc.email || "";
      return { tenantId: objectId, tenantfullname: fullname, tenantemail: email };
    }
  }

  return {
    tenantId: objectId ?? tenantIdStr,
    tenantfullname: fullname,
    tenantemail: email,
  };
}


// function to create Booking
export const PostCreateBooking = async (req: Request, res: Response): Promise<any> => {
  console.log("Estoy en BookingController - line 10 - req.body.houseId:  " + req.body.houseId);
  
  const bookingData = {
    ownerId: req.body.ownerId,
    ownerfullname: req.body.ownerfullname,
    owneremail: req.body.owneremail,
    tenantId: req.body.tenantId,
    tenantfullname: req.body.tenantfullname,
    tenantemail: req.body.tenantemail,
    houseId: req.body.houseId,
    houseCode: req.body.houseCode,
    state: req.body.state,
    city: req.body.city,
    street: req.body.street,
    image: req.body.image,
    bookedAt: new Date(),
    ownerChecked: false,
    approvalStatus: 'notApplied', 
    leftdays: 0,
    ContractInitDay: new Date(),
    notification: '',
    RentPrice: req.body.RentPrice,
    contract: false,
    maintenaceRequest: '',
    maintenaceRequestStatus: 'None',
    lastPaymentDate: Date.now(),
  };

  const booking = new Booking(bookingData);
  const newBooking = await booking.save();
  
  return res.status(200).send({ newBooking, message: "Booking Created Successfully .." });
};

// function to list all Bookings
export const GetListAllBookings = async (req: Request, res: Response): Promise<any> => {
  try {
    const bookings = await Booking.find({}).limit(12).sort({ createdAt: -1 });
    return res.status(200).json({
      success: true,
      data: bookings,
    });
  } catch (error: any) {
    console.log(error);
    res.status(200).send({ message: `get all Bookings api issue : ${error.message}`, error });
  }     
};

// function to delete a Booking
export const GetDeleteBookingCtrl = async (req: Request, res: Response): Promise<any> => {
  try {
    await Booking.findByIdAndDelete(req.params.id);
    res.status(200).send({ message: 'Booking Deleted Successfully' });
  } catch (error: any) {
    console.log(error);
    res.status(200).send({ message: `delete Booking api issue : ${error.message}`, error });
  }
};

// function to Edit a Saved Booking
export const PutUpdateBookingCtrl = async (req: Request, res: Response): Promise<any> => {
  await Booking.findByIdAndUpdate(req.params.id, { 
    nameplan: req.body.nameplan,
    description: req.body.description,
    trialdays: req.body.trialdays,
    features: req.body.features,
    timedays: req.body.timedays,
    cost: req.body.cost,        
    code: req.body.code,
    status: req.body.status,
    createdAt: new Date(),
    // Using optional chaining in case req.file is undefined
    image: req.file?.path 
  }, { new: true })
  .then(updatedBooking => {
    if (updatedBooking) {
      res.status(200).send({ message: 'Booking updated successfully', updatedBooking });
    } else {
      res.status(200).send({ message: 'Booking Not updated successfully' });
      console.log('Booking not found');
    }
  })
  .catch(error => {
    console.error('Error updating Booking:', error);
  });
};   

// function to get a simple Booking
export const GetSingleBookingCtrl = async (req: Request, res: Response): Promise<any> => {
  try {
    // Renamed variable from 'Booking' to 'bookingDoc' to avoid conflict with the imported model
    const bookingDoc = await Booking.findById(req.params.id);
    console.log("Estoy en GetSingleBookingCrtl - line 139 - Booking: " + bookingDoc);
    res.status(200).send({ message: 'Single Booking Fetched Successfully', Booking: bookingDoc });
  } catch (error: any) {
    console.log(error); 
    res.status(500).send({ message: `get single Booking api issue : ${error.message}`, error });
  } 
};

// function to list all Bookings by Tenant
export const GetListAllBookingsByTenantId = async (req: Request, res: Response): Promise<any> => {
  const TenantId = req.params.tenantId;
  console.log("Estoy en BookingController -GetListAllBookingsByTenantId- line 130 - GetListAllBookingsByTenantId: " + TenantId);
  
  try {
    const Bookings = await Booking.find({ tenantId: TenantId }).limit(12).sort({ createdAt: -1 });
    
    if (Bookings.length === 0) {
      return res.status(404).send({ message: 'No bookings found for this tenant', total: 0, Bookings: [] });
    }

    console.log("Estoy en BookingController -GetListAllBookingsByTenantId-- line 158 - GetListAllBookings - Bookings[0].houseCode: " + Bookings[0].houseCode);
    
    return res.status(200).send({ message: 'All Bookings fetched successfully', total: Bookings.length, Bookings });

  } catch (error: any) {
    console.log(error);
    res.status(401).send({ message: `get all Bookings api issue : ${error.message}`, error });
  }     
};

// function to get all Bookings by ownerId
export const GetListAllBookingsByOwnerId = async (req: Request, res: Response): Promise<any> => {
  console.log("Im at booking controller- GetListAllHousesByOwnerBtrue - line 240 - req.body.ownerId:  ", req.params.ownerId);

  try {
    const ownerId = req.params.ownerId;
    console.log("Im at booking controller - GetListAllHousesByOwnerId- line 244 - req.body.ownerId:  ", req.params.ownerId);
    
    if (!ownerId) {
      return res.status(401).send({ message: 'ownerId is required to fetch houses by owner' });
    }
    
    const ownerbooking = await Booking.find({ ownerId: ownerId }).limit(12).sort({ createdAt: -1 });
    console.log("Im at booking controller - GetListAllHousesByOwnerId - line 251 - houses:  ", ownerbooking.length);

    if (ownerbooking.length > 0) {
      return res.status(200).send({
        message: 'Houses fetched successfully for owner and booked: true',
        total: ownerbooking.length,
        ownerbooking: ownerbooking
      });
    }
    if (ownerbooking.length === 0) {
      return res.status(401).send({
        message: 'get houses by owner api issue. Database Empty for this ownerId and booked: true',
      });
    }
  } catch (error: any) {
    console.error('Error fetching houses by owner:', error);
    return res.status(401).send({ message: `get houses by owner api issue : ${error.message}`, error });
  }
};

// function to update a Booking when the house is checked by the owner
export const PutUpdateBookingHouseCheckedCtrl = async (req: Request, res: Response): Promise<any> => {
  const monthlyPrice = req.body.RentPrice;
  console.log("Estoy en BookingController - line 203 - PutUpdateBookingHouseCheckedCtrl - monthlyPrice: " + monthlyPrice);
  
  /** Block to calculate the # of days to pay the rent of the house booked by the user */
  const today = new Date();
  const currentDay = today.getDate();
  const currentYear = today.getFullYear();
  const currentMonth = today.getMonth(); // 0 = Jan, 11 = Dec

  let rentStartDate;
  // 1. Determine official rent cycle start date
  if (currentDay > 15) {
    rentStartDate = new Date(currentYear, currentMonth + 1, 1);
  } else {
    rentStartDate = new Date(currentYear, currentMonth, 1);
  }

  // 2. Get total days in the current month to find the exact daily rate
  const totalDaysInMonth = new Date(currentYear, currentMonth + 1, 0).getDate();
  const dailyRate = monthlyPrice / totalDaysInMonth;

  // 3. Calculate remaining days left in the month (inclusive of today)
  const daysLeftInMonth = (totalDaysInMonth - currentDay) + 1;

  // 4. Calculate the prorated amount to pay for the rest of this month
  const initialAmountToPay = parseFloat((dailyRate * daysLeftInMonth).toFixed(2));
  /*** End of Block ***/

  await Booking.findByIdAndUpdate(req.params.id, { 
    ownerChecked: req.body.ownerChecked,
    approvalStatus: req.body.approvalStatus,
    leftdays: daysLeftInMonth,
    initialAmountToPay: initialAmountToPay,
    initialAmountToPayStatus: 'Not Paid',
    contract: true,
  }, { new: true })
  .then(updatedHousebookedownerChecked => {
    if (updatedHousebookedownerChecked) {
      res.status(200).send({ message: 'Booking updated successfully', updatedHousebookedownerChecked });
    } else {
      res.status(401).send({ message: 'Booking Not updated successfully' });
      console.log('House not found');
    }
  })
  .catch(error => {
    console.error('Error updating House:', error);
  });
}; 

// function to update a Booking creating a maintenance request by the Owner
export const PutbookinghousecreatemaintreqCtrl = async (req: Request, res: Response): Promise<any> => {
  await Booking.findByIdAndUpdate(req.params.id, { 
    maintenaceRequest: req.body.maintenaceRequest,
  }, { new: true })
  .then(maintenaceRequestUpdated => {
    if (maintenaceRequestUpdated) {
      console.log('House updated successfully - line 280 - PutbookinghousecreatemaintreqCtrl:', maintenaceRequestUpdated);
      res.status(200).send({ message: 'Booking updated successfully', maintenaceRequestUpdated });
    } else {
      res.status(401).send({ message: 'Booking Not updated successfully' });
      console.log('House not found');
    }
  })
  .catch(error => {
    console.error('Error updating House:', error);
  });
}; 

// function to update a Booking deleting a maintenance request by Admin
export const PutbookingupdatemaintreqCtrl = async (req: Request, res: Response): Promise<any> => {
  await Booking.findByIdAndUpdate(req.params.id, { 
    maintenaceRequest: req.body.maintenaceRequest,
    maintenaceRequestStatus: req.body.maintenaceRequestStatus,
  }, { new: true })
  .then(maintenaceRequestUpdated => {
    if (maintenaceRequestUpdated) {
      console.log('Booking Document updated successfully:', maintenaceRequestUpdated);
      res.status(200).send({ message: 'Booking updated successfully', maintenaceRequestUpdated });
    } else {
      res.status(401).send({ message: 'Booking Not updated successfully' });
      console.log('House not found');
    }
  })
  .catch(error => {
    console.error('Error updating Booking:', error);
  });
};

export const PostAgentCreateBookingCtrl = async (
  req: Request,
  res: Response
): Promise<any> => {
  const xAgentInternalKey = readHeaderString(req, "X-Agent-Internal-Key");
  const xRunId = readHeaderString(req, "X-Run-Id");
  const xUserId = readHeaderString(req, "X-User-Id");

  try {
    verifyAgentInternalKey(xAgentInternalKey);
  } catch (err: any) {
    return res
      .status(err?.statusCode || 401)
      .json({ message: err?.message || "Unauthorized" });
  }

  const payload = (req.body || {}) as AgentCreateBookingPayload;

  try {
    if (xRunId) {
      const existing = await Booking.findOne({ agentRunId: xRunId }).lean().exec();
      if (existing) {
        return res.status(200).json({
          booking: existing,
          bookingId: String(existing._id),
          message: "Agent booking already exists for this run.",
        });
      }
    }

    const now = new Date();
    const effectiveTenantId = selectTenantId(xUserId, payload.tenantId);
    const { tenantId, tenantfullname, tenantemail } = await resolveTenantIdentity(
      effectiveTenantId,
      payload.tenantfullname,
      payload.tenantemail
    );

    const checkIn = parseIsoDateOrDefault(payload.checkIn, now);
    const checkOut = parseIsoDateOrDefault(payload.checkOut, checkIn);
    const leftDays = Math.max(
      0,
      Math.round((checkOut.getTime() - checkIn.getTime()) / 86_400_000)
    );
    const nightlyRate = Number(payload.RentPrice ?? 0) || 0;

    const bookingData: Record<string, unknown> = {
      ownerId: parseObjectIdOrNull(payload.ownerId) ?? payload.ownerId,
      ownerfullname: payload.ownerfullname ?? "",
      owneremail: payload.owneremail ?? "",
      tenantId,
      tenantfullname,
      tenantemail,
      houseId: parseObjectIdOrNull(payload.houseId) ?? payload.houseId,
      houseCode: payload.houseCode ?? "",
      state: payload.state ?? "",
      city: payload.city ?? "",
      street: payload.street ?? "",
      image: payload.image ?? "",
      bookedAt: now,
      ownerChecked: false,
      approvalStatus: "approved_by_agent",
      approvalNote: payload.approvalNote ?? "",
      agentRunId: xRunId,
      leftdays: leftDays,
      ContractInitDay: checkIn,
      initialAmountToPay: Number((nightlyRate * Math.max(1, leftDays)).toFixed(2)),
      paymentStatus: "unpaid",
      notification: `Agent stay ${payload.checkIn || ""} to ${payload.checkOut || ""}`.slice(
        0,
        100
      ),
      contract: false,
      maintenaceRequest: "",
      maintenaceRequestStatus: "None",
      lastPaymentDate: now,
      createdAt: now,
      updatedAt: now,
    };

    const created = await Booking.create(bookingData);

    // Update houses collection booked flag -> true
    let houseBookedUpdated = false;
    let houseUpdateError: string | null = null;
    const houseIdStr = (payload.houseId || "").trim();

    if (houseIdStr) {
      try {
        const query = mongoose.Types.ObjectId.isValid(houseIdStr)
          ? { $or: [{ _id: houseIdStr }, { houseCode: houseIdStr }, { houseId: houseIdStr }] }
          : { $or: [{ houseCode: houseIdStr }, { houseId: houseIdStr }] };

        const updatedHouse = await House.findOneAndUpdate(
          query,
          { $set: { booked: true, updatedAt: new Date() } },
          { new: true }
        ).exec();

        houseBookedUpdated = Boolean(updatedHouse);
        if (!updatedHouse) {
          houseUpdateError = `House '${houseIdStr}' not found for booked=true update.`;
        }
      } catch (err: any) {
        houseUpdateError = err?.message || String(err);
      }
    }

    return res.status(201).json({
      booking: created,
      bookingId: String(created._id),
      houseBookedUpdated,
      houseUpdateError,
      message: "Agent booking created successfully.",
    });
  } catch (err: any) {
    return res.status(500).json({
      message: `Error creating agent booking: ${err?.message || String(err)}`,
    });
  }
};
