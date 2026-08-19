import { Response } from "express";
import { Service } from "../models/Service";
import { ServiceRequest } from "../models/ServiceRequest";
import { Notification } from "../models/Notification";
import { asyncHandler, ApiError } from "../utils/asyncHandler";
import { AuthedRequest } from "../middleware/auth";

export const listServices = asyncHandler(async (_req: AuthedRequest, res: Response) => {
  const services = await Service.find({ isActive: true }).sort({ isFeatured: -1, createdAt: -1 });
  res.json({ success: true, data: { services } });
});

export const getService = asyncHandler(async (req: AuthedRequest, res: Response) => {
  const { idOrSlug } = req.params;
  const query = idOrSlug.match(/^[0-9a-fA-F]{24}$/) ? { _id: idOrSlug } : { slug: idOrSlug };

  const service = await Service.findOne({ ...query, isActive: true });
  if (!service) throw new ApiError(404, "That service isn't available.");

  res.json({ success: true, data: { service } });
});

export const requestService = asyncHandler(async (req: AuthedRequest, res: Response) => {
  const { message, budget } = req.body as { message: string; budget?: number };
  if (!message || !message.trim()) throw new ApiError(400, "Describe what you need built.");

  const service = await Service.findById(req.params.id);
  if (!service) throw new ApiError(404, "That service isn't available.");

  const request = await ServiceRequest.create({
    user: req.userId,
    service: service._id,
    message: message.trim(),
    budget,
  });

  await Notification.create({
    user: req.userId,
    title: "Request submitted",
    message: `We received your request for "${service.title}". Our team will follow up soon.`,
    type: "info",
  });

  res.status(201).json({ success: true, data: { request } });
});

export const listMyServiceRequests = asyncHandler(async (req: AuthedRequest, res: Response) => {
  const requests = await ServiceRequest.find({ user: req.userId }).sort({ createdAt: -1 }).populate("service");
  res.json({ success: true, data: { requests } });
});

// --- Admin -----------------------------------------------------------------

export const adminCreateService = asyncHandler(async (req: AuthedRequest, res: Response) => {
  const service = await Service.create(req.body);
  res.status(201).json({ success: true, data: { service } });
});

export const adminUpdateService = asyncHandler(async (req: AuthedRequest, res: Response) => {
  const service = await Service.findById(req.params.id);
  if (!service) throw new ApiError(404, "Service not found.");
  Object.assign(service, req.body);
  await service.save();
  res.json({ success: true, data: { service } });
});

export const adminDeleteService = asyncHandler(async (req: AuthedRequest, res: Response) => {
  const service = await Service.findByIdAndDelete(req.params.id);
  if (!service) throw new ApiError(404, "Service not found.");
  res.json({ success: true, message: "Service deleted." });
});

export const adminListServiceRequests = asyncHandler(async (_req: AuthedRequest, res: Response) => {
  const requests = await ServiceRequest.find()
    .sort({ createdAt: -1 })
    .limit(200)
    .populate("service")
    .populate("user", "username email");
  res.json({ success: true, data: { requests } });
});

export const adminUpdateServiceRequestStatus = asyncHandler(async (req: AuthedRequest, res: Response) => {
  const { status } = req.body;
  const valid = ["pending", "in_review", "accepted", "completed", "declined"];
  if (!valid.includes(status)) throw new ApiError(400, "Invalid status.");

  const request = await ServiceRequest.findById(req.params.id);
  if (!request) throw new ApiError(404, "Request not found.");

  request.status = status;
  await request.save();

  await Notification.create({
    user: request.user,
    title: "Service request updated",
    message: `Your service request is now "${status.replace("_", " ")}".`,
    type: "info",
  });

  res.json({ success: true, data: { request } });
});
