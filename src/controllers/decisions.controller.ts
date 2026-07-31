import { Response } from "express";
import { AuthenticatedRequest } from "../middleware/auth.middleware";
import { AppError } from "../middleware/error.middleware";
import * as decisionsService from "../services/decisions.service";

export async function create(req: AuthenticatedRequest, res: Response) {
  const decision = await decisionsService.createDecision(req.user.id, req.body);
  res.status(201).json(decision);
}

export async function list(req: AuthenticatedRequest, res: Response) {
  const decisions = await decisionsService.listDecisions(req.user.id);
  res.json(decisions);
}

export async function getById(req: AuthenticatedRequest, res: Response) {
  const decision = await decisionsService.getDecisionById(req.user.id, req.params.id);
  if (!decision) throw new AppError("Decision not found", 404);
  res.json(decision);
}
