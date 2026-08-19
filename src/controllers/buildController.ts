import { Response } from "express";
import { Build } from "../models/Build";
import { asyncHandler, ApiError } from "../utils/asyncHandler";
import { AuthedRequest } from "../middleware/auth";

export const listMyBuilds = asyncHandler(async (req: AuthedRequest, res: Response) => {
  const builds = await Build.find({ user: req.userId }).sort({ updatedAt: -1 });
  res.json({ success: true, data: { builds } });
});

export const createBuild = asyncHandler(async (req: AuthedRequest, res: Response) => {
  const { name, description, status, version } = req.body;
  if (!name || !name.trim()) throw new ApiError(400, "Give your build a name.");

  const build = await Build.create({
    user: req.userId,
    name: name.trim(),
    description: description ?? "",
    status: status ?? "planning",
    version: version ?? "0.1.0",
  });

  res.status(201).json({ success: true, data: { build } });
});

export const getMyBuild = asyncHandler(async (req: AuthedRequest, res: Response) => {
  const build = await Build.findOne({ _id: req.params.id, user: req.userId });
  if (!build) throw new ApiError(404, "Build not found.");
  res.json({ success: true, data: { build } });
});

export const updateBuild = asyncHandler(async (req: AuthedRequest, res: Response) => {
  const build = await Build.findOne({ _id: req.params.id, user: req.userId });
  if (!build) throw new ApiError(404, "Build not found.");

  const { name, description, status, version } = req.body;
  if (name !== undefined) build.name = name;
  if (description !== undefined) build.description = description;
  if (status !== undefined) build.status = status;
  if (version !== undefined) build.version = version;

  await build.save();
  res.json({ success: true, data: { build } });
});

export const deleteBuild = asyncHandler(async (req: AuthedRequest, res: Response) => {
  const build = await Build.findOneAndDelete({ _id: req.params.id, user: req.userId });
  if (!build) throw new ApiError(404, "Build not found.");
  res.json({ success: true, message: "Build deleted." });
});
