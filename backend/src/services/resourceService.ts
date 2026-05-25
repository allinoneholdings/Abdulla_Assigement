import Resource from '../models/ResourceModel.js';
import { AppError } from '../utils/AppError.js';

export const createResourceService = async (data: any) => {
  const { name, type, capacity, location, isActive } = data;

  const resourceExists = await Resource.findOne({ name, location });

  if (resourceExists) {
    throw new AppError('A resource with this name and location already exists', 400);
  }

  const resource = await Resource.create({
    name,
    type,
    capacity,
    location,
    isActive,
  });

  if (!resource) {
    throw new AppError('Invalid resource data', 400);
  }

  return resource;
};

export const getResourcesService = async () => {
  return await Resource.find({});
};

export const updateResourceService = async (id: string, data: any) => {
  const resource = await Resource.findById(id);

  if (!resource) {
    throw new AppError('Resource not found', 404);
  }

  resource.name = data.name ?? resource.name;
  resource.type = data.type ?? resource.type;
  resource.capacity = data.capacity ?? resource.capacity;
  resource.location = data.location ?? resource.location;
  
  if (data.isActive !== undefined) {
    resource.isActive = data.isActive;
  }

  const updatedResource = await resource.save();
  return updatedResource;
};

