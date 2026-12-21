import { Request, Response } from "express";
import House from "../models/houses";
import fs from "fs";


function readSingleParam(value: string | string[] | undefined): string {
  if (Array.isArray(value)) {
    return value[0] ?? "";
  }
  return value ?? "";
}

function escapeRegExp(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}


// function to create House
export const PostcreateHouse = async (req: Request, res: Response): Promise<any> => {
  const imagePath = req.file?.path || '/uploads/default-house.jpg';
  console.log('Estoy en HouseController - line 12 - imagePath: ' + imagePath);

  const houseCodeExists = await House.findOne({ houseCode: req.body.houseCode });
  if (houseCodeExists) {
    return res.status(401).json({ message: 'houseCode already exits' });
  }

  const NewHouse = new House({
    houseCode: req.body.houseCode,
    ownerId: req.body.ownerId,
    ownerfullname: req.body.ownerfullname,
    owneremail: req.body.owneremail,
    description: req.body.description,
    booked: req.body.booked ?? false,
    pincode: req.body.pincode,
    state: req.body.state,
    city: req.body.city,
    street: req.body.street,
    landmark: req.body.landmark,
    totalRooms: req.body.totalRooms,
    legalDocuments: req.body.legalDocuments,
    RentPrice: req.body.RentPrice,
    createdAt: new Date(),
    image: imagePath,
  });

  await NewHouse.save();
  return res.status(200).send({ NewHouse, message: 'House Created Successfully ..' });
};

// function to list all Houses booked=false
export const GetListAllHousesByOwnerBfalse = async (req: Request, res: Response): Promise<any> => {
  console.log("Estoy en HouseController - line 45 - GetListAllHousesBookedFalse");
  console.log("Im at house controller- GetListAllHousesByOwnerBfalse - line 46 - req.params.ownerId:  ", req.params.ownerId);
  
  try {
    const ownerId = req.params.ownerId;
    const booked = false;
    
    if (!ownerId) {
      return res.status(400).send({ message: 'ownerId is required to fetch houses by owner' });
    }
    
    const houses = await House.find({ ownerId, booked }).limit(12).sort({ createdAt: -1 });
    console.log("Estoy en HouseController - line 53 - GetListAllHousesBookedFalse: " + houses.length);
    
    res.status(200).send({ 
      message: 'All Houses fetched successfully for owner and booked: false', 
      total: houses.length, 
      availableHousesRaw: houses 
    });
  } catch (error: any) {
    console.log(error);
    res.status(401).send({ message: `get all Houses api issue : ${error.message}`, error });
  }
};

export const GetListAllHousesByOwnerBtrue = async (req: Request, res: Response): Promise<any> => {
  try {
    const ownerId = req.params.ownerId;
    const booked = true;

    if (!ownerId) {
      return res.status(400).send({ message: 'ownerId is required to fetch houses by owner' });
    }
    
    const houses = await House.find({ ownerId, booked }).limit(12).sort({ createdAt: -1 });

    return res.status(200).send({
      message: 'Houses fetched successfully for owner and booked: true',
      total: houses.length,
      houses
    });
  } catch (error: any) {
    console.error('Error fetching houses by owner:', error);
    return res.status(500).send({ message: `get houses by owner api issue : ${error.message}`, error });
  }
};

// function to delete a House Image from Uploads dir when House is erased
export const PostdeleteImageCtrl = async (req: Request, res: Response): Promise<any> => {
  const Image = req.body.image;
  const filePath = Image;

  fs.unlink(filePath, (err) => {
    if (err) {
      if (err.code === 'ENOENT') {
        return res.status(200).send({ message: 'File not found' });
      }
      return res.status(200).send({ message: 'Error deleting file', error: err });
    }
    res.status(200).json({ message: 'File deleted successfully' });
  });
};

// function to delete a House
export const deleteHouseCtrl = async (req: Request, res: Response): Promise<any> => {
  try {
    const housedeleted = await House.findByIdAndDelete(req.params.id);
    res.status(200).send({ message: 'House Deleted Successfully' });
  } catch (error: any) {
    console.log(error);
    res.status(401).send({ message: `delete House api issue : ${error.message}`, error });
  }
};

// function to Edit a Saved House
export const PutupdateHouseCtrl = async (req: Request, res: Response): Promise<any> => {
  if (req.params.id) {
    // console.log("Estoy en HouseController - line 123 - PutupdateHouseCtrl - req.params.id: "+req.params.id);
  }
  
  await House.findByIdAndUpdate(req.params.id, { 
    houseCode: req.body.houseCode,
    ownerId: req.body.ownerId,
    description: req.body.description,
    booked: req.body.booked,
    pincode: req.body.pincode,
    state: req.body.state,
    city: req.body.city,
    street: req.body.street,
    landmark: req.body.landmark,
    totalRooms: req.body.totalRooms,
    legalDocuments: req.body.legalDocuments,
    RentPrice: req.body.RentPrice,
    // Using optional chaining in case req.file is undefined
    image: req.file?.path,
  }, { new: true })
  .then(updatedHouse => {
    if (updatedHouse) {
      res.status(200).send({ message: 'House updated successfully', updatedHouse });
    } else {
      res.status(401).send({ message: 'House Not updated successfully' });
      console.log('House not found');
    }
  })
  .catch(error => {
    console.error('Error updating House:', error);
  });
};

// function to update a House keeping the old image
export const PutupdateHouseBookedCtrl = async (req: Request, res: Response): Promise<any> => {
  console.log("Estoy en HouseController - line 160 - PutupdateHouseBookedCtrl - : Here we go");
  console.log("Estoy en HouseController - line 161 - PutupdateHouseBookedCtrl - req.body.houseCode: " + req.body.houseCode);
  console.log("Estoy en HouseController - line 162 - PutupdateHouseBookedCtrl - req.params.id: " + req.params.id);

  await House.findByIdAndUpdate(req.params.id, { 
    booked: req.body.booked,
  }, { new: true })
  .then(updatedHousebooked => {
    if (updatedHousebooked) {
      console.log('House updated successfully - line 214:', updatedHousebooked);
      res.status(200).send({ message: 'House updated successfully', updatedHousebooked });
    } else {
      res.status(401).send({ message: 'House Not updated successfully' });
      console.log('House not found');
    }
  })
  .catch(error => {
    console.error('Error updating House:', error);
  });
};

// function to update a House keeping the old image
export const PutupdateHouseOldImageCtrl = async (req: Request, res: Response): Promise<any> => {
  try {
    if (!req.params.id) {
      return res.status(400).send({ message: 'House id is required' });
    }

    const updatedHouse = await House.findByIdAndUpdate(
      req.params.id,
      {
        houseCode: req.body.houseCode,
        ownerId: req.body.ownerId,
        description: req.body.description,
        booked: req.body.booked,
        pincode: req.body.pincode,
        state: req.body.state,
        city: req.body.city,
        street: req.body.street,
        landmark: req.body.landmark,
        totalRooms: req.body.totalRooms,
        legalDocuments: req.body.legalDocuments,
        RentPrice: req.body.RentPrice,
        image: req.body.image,
      },
      { new: true }
    );

    if (!updatedHouse) {
      return res.status(404).send({ message: 'House not found' });
    }
    res.status(200).send({ message: 'House updated successfully', updatedHouse });
  } catch (error: any) {
    console.error('Error updating House:', error);
    res.status(500).send({ message: `update House api issue: ${error.message}`, error });
  }
};

// function to get a simple House
export const GetSingleHouseCtrl = async (req: Request, res: Response): Promise<any> => {
  try {
    const house = await House.findById(req.params.id);
    if (!house) {
      return res.status(404).send({ message: 'House not found' });
    }
    res.status(200).send({ message: 'Single House Fetched Successfully', house: house });
  } catch (error: any) {
    console.log(error);
    res.status(500).send({ message: `get single House api issue : ${error.message}`, error });
  }
};

// function to list all Houses booked=false
export const GetListAllHouses = async (req: Request, res: Response): Promise<any> => {
  console.log("Estoy en HouseController - line 247 - GetListAllHouses");
  try {
    const houses = await House.find({}).limit(12).sort({ createdAt: -1 });
    
    if (houses.length > 0) {
      return res.status(200).json({
        success: true,
        data: houses 
      });
    }
    
    if (houses.length === 0) {
      return res.status(401).json({
        success: false,
      });
    }
  } catch (error: any) {
    console.log(error);
    res.status(401).send({ message: `get all Houses api issue : ${error.message}`, error });
  }
};

// function to list all Bookings by booked false
export const GetListAllHousesBookedFalse = async (req: Request, res: Response): Promise<any> => {
  console.log("Estoy en BookingController - GetListAllBookingsBookedfalse - line 272 - ");
  try {
    const houses = await House.find({ booked: false }).limit(12).sort({ createdAt: -1 });
    res.status(200).send({ message: 'All Bookings fetched successfully', total: houses.length, houses });
  } catch (error: any) {
    console.log(error);
    res.status(200).send({ message: `get all Bookings api issue : ${error.message}`, error });
  }
};

// function to list all Houses booked=false
export const GetListAllHousesByOwnerId = async (req: Request, res: Response): Promise<any> => {
  console.log("Estoy en HouseController - line 286 - GetListAllHousesyOwnerId");
  try {
    const houses = await House.find({ ownerId: req.params.ownerId }).limit(12).sort({ createdAt: -1 });
    console.log("Estoy en HouseController - line 290 - GetListAllHousesyOwnerId: " + houses);
    res.status(200).send({ message: 'All Houses fetched successfully for owner Id', total: houses.length, houses });
  } catch (error: any) {
    console.log(error);
    res.status(401).send({ message: `get all Houses api issue : ${error.message}`, error });
  }
};

export const Getavailablebycode = async (
  req: Request,
  res: Response
): Promise<any> => {
  console.log("Im at houseController - line 289 - availablebycode ")
  const rawCode = readSingleParam(req.params.house_code ?? req.params.houseCode);
  const cleanedCode = rawCode.trim();

  if (!cleanedCode) {
    return res.status(400).json({ message: "house_code is required." });
  }

  try {
    const house = await House.findOne({
      houseCode: {
        $regex: new RegExp(`^${escapeRegExp(cleanedCode)}$`, "i"),
      },
      booked: false,
    }).exec();

    if (!house) {
      return res.status(404).json({
        message: `No available house was found with house code '${cleanedCode}'.`,
      });
    }

    return res.status(200).json({ house });
  } catch (err: any) {
    return res.status(500).json({
      message: `Error finding house by code: ${err?.message || String(err)}`,
    });
  }
};