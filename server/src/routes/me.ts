import { Router } from "express";
import { AddressCreateSchema, AddressUpdateSchema, ProfileUpdateSchema } from "@art-store/shared";
import { asyncHandler } from "../middleware/asyncHandler";
import { requireAuth } from "../middleware/auth";
import { validateBody } from "../middleware/validate";
import { addAddress, getProfile, removeAddress, updateAddress, updateProfile } from "../services/userService";

export const meRouter = Router();

meRouter.use(requireAuth);

meRouter.get(
  "/",
  asyncHandler(async (req, res) => {
    res.json({ data: await getProfile(req.user!) });
  })
);

meRouter.patch(
  "/",
  validateBody(ProfileUpdateSchema),
  asyncHandler(async (req, res) => {
    res.json({ data: await updateProfile(req.user!, req.body) });
  })
);

meRouter.post(
  "/addresses",
  validateBody(AddressCreateSchema),
  asyncHandler(async (req, res) => {
    res.status(201).json({ data: await addAddress(req.user!, req.body) });
  })
);

meRouter.patch(
  "/addresses/:id",
  validateBody(AddressUpdateSchema),
  asyncHandler(async (req, res) => {
    res.json({ data: await updateAddress(req.user!, req.params.id, req.body) });
  })
);

meRouter.delete(
  "/addresses/:id",
  asyncHandler(async (req, res) => {
    res.json({ data: await removeAddress(req.user!, req.params.id) });
  })
);
